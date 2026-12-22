/** 工程生命周期 / 文件 / 作用域 */
import { CommandError } from "../errors.js";
import { createProject, refreshCanvas, showBlockingDialog, withUndo } from "../host.js";
import { requireProject } from "../bb.js";
import { fsApi, pathApi, session, readScopedFile, writeScopedFile } from "../session.js";
import type { ToolHandler } from "../dispatch.js";

function serialize(content: unknown): string | Uint8Array {
  if (typeof content === "string" || content instanceof Uint8Array) return content;
  // 二进制 codec(.glb 等)会返回 ArrayBuffer
  if (typeof ArrayBuffer !== "undefined" && content instanceof ArrayBuffer) return new Uint8Array(content);
  if (content === undefined || content === null)
    throw new CommandError("E_BLOCKBENCH_ERROR", "Codec returned no content.");
  if (typeof content === "object" && "then" in (content as object))
    // 真机踩过:Codecs.gltf.compile 是 async,不 await 会 JSON.stringify(Promise) → "{}" 两字节
    throw new CommandError(
      "E_BLOCKBENCH_ERROR",
      "Codec returned a Promise; it must be awaited before serializing.",
    );
  return JSON.stringify(content, null, 2);
}

const fileTools: Record<string, ToolHandler> = {
  propose_scoped_directory: async (args: { path: string; reason?: string; purpose?: string }) => {
    const paths = pathApi();
    if (!paths.isAbsolute(args?.path))
      throw new CommandError("E_INVALID_PARAM", "Scoped directory must be an absolute path.");
    const resolved = paths.resolve(args.path);
    if (!fsApi().existsSync(resolved) || !fsApi().statSync(resolved).isDirectory())
      throw new CommandError("E_NOT_FOUND", `Directory does not exist: ${resolved}`);
    // 同一目录本会话已批准过 → 直接用,不再弹框(否则每次文件操作都要用户点一次)
    if (session.scopedDirectory === resolved)
      return { scoped_directory: resolved, confirmed: true, already_approved: true };
    // 卡上必须写清楚"为什么要授权" —— 否则用户只能盲点 Allow
    const reason = (args?.reason ?? args?.purpose ?? "").trim();
    const scopeDialog = showBlockingDialog({
      id: "bbmcp_scope",
      title: "Luzzi Blockbench MCP — file access",
      message: `${reason ? `本次操作需要访问目录。用途为${reason}\n\n` : ""}Allow MCP file access for this session?\n\n${resolved}\n\nOnly this folder becomes readable/writable by AI tools; nothing outside it is reachable.`,
      buttons: ["Allow this folder", "Deny"],
    });
    const result = await scopeDialog.result;
    if (result.index !== 0) throw new CommandError("E_SCOPE_DENIED", "User denied scoped directory access.");
    session.scopedDirectory = resolved;
    return { scoped_directory: resolved, confirmed: true };
  },

  revoke_scope: () => {
    const previous = session.scopedDirectory;
    session.scopedDirectory = null;
    return {
      ok: true,
      revoked: previous,
      scoped_directory: null,
      note: "File access revoked for this session.",
    };
  },

  save_project: async (args: { path: string; overwrite?: boolean }) => {
    requireProject();
    const codec = Codecs?.project;
    const id = "project";
    if (!codec?.compile)
      throw new CommandError("E_UNSUPPORTED_FORMAT", "The .bbmodel project codec is unavailable.");
    const data = serialize(await codec.compile({ bitmaps: true }));
    const written = writeScopedFile(args.path, data, args.overwrite);
    return { ok: true, codec: id, ...written };
  },

  export_model: async (args: {
    path: string;
    overwrite?: boolean;
    codec?: string;
    format?: string;
    options?: Record<string, unknown>;
  }) => {
    requireProject();
    const { codec, id } = codecFor(args?.codec ?? "active");
    if (typeof codec.compile !== "function")
      throw new CommandError("E_UNSUPPORTED_FORMAT", `Codec "${id}" cannot compile.`);
    // 必须 await:Codecs.gltf.compile 是 async(真机实测:不 await 会写出 2 字节的 "{}")
    const data = serialize(await codec.compile(args?.options ?? {}));
    const written = writeScopedFile(args.path, data, args.overwrite);
    return {
      ok: true,
      codec: id,
      format: Format?.id ?? null,
      ...written,
    };
  },
};

function codecFor(name: string) {
  const codec: any =
    name === "active" ? Format?.codec : Object.hasOwn(Codecs, name) ? (Codecs as any)[name] : undefined;
  if (!codec) throw new CommandError("E_UNSUPPORTED_FORMAT", "Unavailable codec: " + name);
  return { codec, id: codec.id ?? name };
}

function invalid(message: string): never {
  throw new CommandError("E_INVALID_PARAM", message);
}

function parseJson(content: unknown) {
  if (typeof content === "string") {
    try {
      content = JSON.parse(content.replace(/^\uFEFF/, ""));
    } catch {
      invalid("Expected a JSON model. Compressed projects and binary codecs require file export.");
    }
  }
  if (
    !content ||
    typeof content !== "object" ||
    Array.isArray(content) ||
    content instanceof ArrayBuffer ||
    ArrayBuffer.isView(content)
  )
    invalid("Expected a JSON object.");
  return content as Record<string, any>;
}

const png = /^data:image\/png;base64,/;
function asPng(data: Uint8Array) {
  if (data[0] !== 137 || data[1] !== 80 || data[2] !== 78 || data[3] !== 71)
    invalid("An external texture is not a PNG.");
  let b = "";
  for (let i = 0; i < data.length; i += 32768) b += String.fromCharCode(...data.subarray(i, i + 32768));
  return "data:image/png;base64," + btoa(b);
}

// Pass no source path to native codecs. Resolve bitmap dependencies inside the
// granted directory ourselves. An in-memory model cannot request local files.
function prepare(model: any, project: boolean, file?: string, bitmaps?: Record<string, string>) {
  const resources = new Map<string, string>();
  const notes: string[] = [];
  if (project) {
    if (bitmaps) invalid("For projects supply embedded textures in model.textures[].source.");
    if (!model.meta?.model_format || !model.meta?.format_version || !Array.isArray(model.elements))
      invalid("A project needs meta.model_format, meta.format_version and elements.");
    if (model.textures && !Array.isArray(model.textures)) invalid("Expected project textures array.");
    delete model.editor_state;
    delete model.history;
    delete model.history_index;
    delete model.backgrounds;
    if (model.reference_images)
      model.reference_images = model.reference_images.filter((r: any) => png.test(r.source));
    for (const t of model.textures ?? []) {
      if (!png.test(t.source) && file && (t.relative_path || t.path)) {
        const path = pathApi().resolve(pathApi().dirname(file), t.relative_path || t.path);
        t.source = asPng(readScopedFile(path));
      }
      delete t.path;
      delete t.relative_path;
      if (!png.test(t.source))
        invalid("Provide an embedded PNG for texture " + t.name + " or open a scoped project file.");
      t.internal = true;
    }
  } else {
    if (model.textures && (typeof model.textures !== "object" || Array.isArray(model.textures)))
      invalid("Java textures must be a resource map.");
    if (!Array.isArray(model.elements) && !model.parent) invalid("A Java model needs elements or a parent.");
    for (const [key, item] of Object.entries(model.textures ?? {}) as [string, any][]) {
      const link = typeof item === "string" ? item : item?.sprite;
      if (!link || typeof link !== "string") invalid("Invalid Java texture reference " + key);
      if (png.test(link) || link.startsWith("#")) continue;
      if (!/^(?:[a-z0-9_.-]+:)?[a-z0-9_./-]+$/i.test(link) || link.includes("..") || link.startsWith("/"))
        invalid("Expected a resource location or embedded PNG: " + key);
      const match = file?.match(/^(.*[\\/]assets[\\/])[^\\/]+[\\/]models[\\/]/i);
      const [ns, resource] = link.includes(":") ? link.split(":") : ["minecraft", link];
      let source = bitmaps && Object.hasOwn(bitmaps, link) ? bitmaps[link] : undefined;
      if (source && !png.test(source)) invalid("Expected a PNG data URL for " + link);
      if (!source && match) {
        const path = pathApi().resolve(match[1], ns, "textures", resource + ".png");
        try {
          source = asPng(readScopedFile(path));
        } catch (e) {
          if (!(e instanceof CommandError && e.code === "E_NOT_FOUND")) throw e;
        }
      }
      if (!source) {
        notes.push("Unresolved texture: " + link);
        continue;
      }
      resources.set(key, link);
      if (typeof item === "string") model.textures[key] = source;
      else item.sprite = source;
    }
  }
  for (const element of model.elements ?? []) {
    if (project && element.type && element.type !== "cube") continue;
    for (const key of ["from", "to"]) {
      const v = element?.[key];
      if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) invalid("Invalid element " + key);
    }
  }
  return { notes, resources };
}

async function importModel(args: any, file?: string) {
  const model = parseJson(JSON.parse(JSON.stringify(args.model)));
  const project = args.codec === "project";
  const { notes, resources } = prepare(model, project, file, args.bitmaps);
  const format = project ? model.meta.model_format : "java_block";
  if (!Object.hasOwn(Formats, format))
    throw new CommandError("E_UNSUPPORTED_FORMAT", "Missing format: " + format);
  const { codec } = codecFor(args.codec);
  const merge = args.mode === "merge";
  if (merge && (!Project || Format.id !== format))
    invalid("Merge requires an active project with the same format.");
  if (merge && project && !model.resolution) invalid("Merge requires project resolution.");
  const method = merge && project ? "merge" : "parse";
  if (typeof codec[method] !== "function")
    throw new CommandError("E_UNSUPPORTED_FORMAT", "Codec cannot " + method + " JSON.");
  const info = { codec: args.codec, format, mode: merge ? "merge" : "new", notes };
  if (args.dry_run) return { ...info, dry_run: true, elements: model.elements?.length ?? 0 };
  const previous: any = Project;
  if (previous && (previous.locked || (Undo as any).current_save)) invalid("The current tab is busy.");
  let tab: any;
  try {
    if (!merge) {
      const setup = typeof setupProject === "function" ? setupProject : newProject;
      if (setup(Formats[format]) === false || !Project || previous === Project)
        throw new CommandError("E_BLOCKBENCH_ERROR", "Cannot create an import tab.");
    }
    tab = Project;
    const before = new Set(tab.textures ?? []);
    await codec[method](model, "", { resolve_parent: false, import_to_current_project: merge });
    const imported = (tab.textures ?? []).filter((t: any) => !before.has(t));
    for (const t of imported) {
      const link = resources.get(t.id) ?? resources.get(String(t.id).replace(/^\d+_/, ""));
      if (link) {
        const [ns, path] = link.includes(":") ? link.split(":") : ["minecraft", link];
        const parts = path.split("/");
        t.name = parts.pop() + ".png";
        t.folder = parts.join("/");
        t.namespace = ns;
      }
    }
    // Wait for PNG decoding, so a capture/density read immediately following import
    // sees the real texture, not the editor's temporary placeholder.
    await Promise.all(
      imported
        .filter((t: any) => png.test(t.source) && t.img?.decode)
        .map(async (t: any) => {
          try {
            await t.img.decode();
          } catch {
            notes.push("PNG not ready: " + t.name);
          }
        }),
    );
    if (!merge && args.name) tab.name = args.name;
    return { ...info, project_id: tab.uuid, name: tab.name, undoable: merge };
  } catch (error) {
    if (merge && tab === Project && (Undo as any).current_save) Undo.cancelEdit(true);
    if (!merge && tab && tab !== previous) {
      await tab.close?.(true);
      previous?.select?.();
    }
    throw error;
  }
}

export const projectTools: Record<string, ToolHandler> = {
  create_project: (args) => ({ ...createProject(args), project_id: Project.uuid }),
  open_project: (args) => {
    const codec = args.codec ?? (/\.bbmodel$/i.test(args.path) ? "project" : "java_block");
    const model = parseJson(new TextDecoder().decode(readScopedFile(args.path)));
    const name = args.path
      .split(/[\\/]/)
      .pop()
      .replace(/\.(bbmodel|json)$/i, "");
    return importModel({ model, codec, name }, args.path);
  },
  apply_model_json: (args) => importModel(args),
  get_model_json: async (args) => {
    requireProject();
    const { codec, id } = codecFor(args.codec ?? "project");
    const project_id = Project.uuid;
    if (!codec.compile) throw new CommandError("E_UNSUPPORTED_FORMAT", "Codec cannot compile JSON.");
    const model = parseJson(
      await codec.compile({ raw: true, bitmaps: args.bitmaps !== false, prevent_dialog: true }),
    );
    if (Project?.uuid !== project_id) invalid("Project changed during JSON compilation.");
    const bitmaps: Record<string, string> = {};
    if (id === "java_block" && args.bitmaps) {
      const used = new Set<string>(
        Object.values(model.textures ?? {}).map((v: any) => (typeof v === "string" ? v : v.sprite)),
      );
      for (const t of Texture.all as any[]) {
        const link = t.javaTextureLink?.();
        if (link && used.has(link) && !t.error) bitmaps[link] = t.getDataURL();
      }
    }
    return {
      project_id,
      codec: id,
      model: JSON.parse(JSON.stringify(model)),
      ...(id === "java_block" && args.bitmaps ? { bitmaps } : {}),
    };
  },
  set_project_meta: (args) => {
    requireProject();
    const w = args.texture_width ?? Project.texture_width,
      h = args.texture_height ?? Project.texture_height;
    const sx = w / Project.texture_width,
      sy = h / Project.texture_height;
    const resizing = sx !== 1 || sy !== 1;
    if (resizing && (Format.per_texture_uv_size || Cube.all.some((c) => c.box_uv)))
      invalid("Canvas scaling requires a shared face-UV project.");
    return withUndo(
      { elements: resizing ? [...Cube.all] : [], uv_mode: true, luzzi_meta: true },
      "Edit project metadata",
      () => {
        if (args.name !== undefined) Project.name = args.name;
        if (args.geometry_name !== undefined) Project.geometry_name = args.geometry_name;
        if (resizing) {
          for (const cube of Cube.all)
            for (const f of Object.values(cube.faces))
              f.uv = [f.uv[0] * sx, f.uv[1] * sy, f.uv[2] * sx, f.uv[3] * sy];
          Project.texture_width = w;
          Project.texture_height = h;
          refreshCanvas();
        }
        return {
          project_id: Project.uuid,
          name: Project.name,
          texture_size: [w, h],
          uv_scaled: resizing ? [sx, sy] : null,
        };
      },
    );
  },
  project_scope: (args) => {
    if (args.action === "get") return { scoped_directory: session.scopedDirectory };
    if (args.action === "revoke") return fileTools.revoke_scope(args);
    if (!args.path) invalid("Directory request needs path.");
    return fileTools.propose_scoped_directory(args);
  },
  save_project: fileTools.save_project,
  export_model: fileTools.export_model,
};
