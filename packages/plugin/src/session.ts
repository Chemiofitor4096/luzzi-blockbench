/** Session file grant, reference images and activity log. */
import { CommandError } from "./errors.js";
import { requireNodeModule } from "./host.js";

export type ReferenceImage = {
  id: string;
  name: string;
  data_url: string;
  width: number;
  height: number;
  source: string;
  addedAt: number;
};

export type ActivityEntry = { at: number; tool: string; ok: boolean; ms: number; note?: string };

export const session = {
  scopedDirectory: null as string | null,
  references: [] as ReferenceImage[],
  activity: [] as ActivityEntry[],
  referenceSeq: 0,
};

export function logActivity(entry: ActivityEntry): void {
  session.activity.push(entry);
  if (session.activity.length > 200) session.activity.splice(0, session.activity.length - 200);
}

/* ------------------------------------------------------------------ scoping */

type FsApi = {
  realpathSync: (path: string) => string;
  statSync: (path: string) => { isDirectory(): boolean };
  existsSync: (p: string) => boolean;
  readFileSync: (p: string) => Uint8Array;
  writeFileSync: (p: string, data: string | Uint8Array) => void;
  mkdirSync?: (p: string, opts?: { recursive?: boolean }) => void;
};
type PathApi = {
  isAbsolute: (p: string) => boolean;
  resolve: (...p: string[]) => string;
  relative: (from: string, to: string) => string;
  dirname: (p: string) => string;
};

export function fsApi(): FsApi {
  const fs = requireNodeModule<Partial<FsApi>>("fs");
  if (!fs?.existsSync || !fs.readFileSync || !fs.writeFileSync)
    throw new CommandError("E_BLOCKBENCH_ERROR", "Filesystem not available (use the desktop app).");
  return fs as FsApi;
}

export function pathApi(): PathApi {
  const path = requireNodeModule<Partial<PathApi>>("path");
  if (!path?.resolve || !path.relative)
    throw new CommandError("E_BLOCKBENCH_ERROR", "path module unavailable (use the desktop app).");
  return path as PathApi;
}

/**
 * 所有文件读写都必须落在这个用户批准过的目录里。
 * 这修正了"保存到任意路径"的弱点:AI 拿不到目录外的任何东西。
 */
export function scopedPath(target: string): string {
  if (!session.scopedDirectory)
    throw new CommandError("E_SCOPE_DENIED", "Request access via project_scope action=request.");
  const paths = pathApi();
  if (!paths.isAbsolute(target)) throw new CommandError("E_SCOPE_DENIED", "Destination path must be absolute.");
  const root = paths.resolve(session.scopedDirectory);
  const resolved = paths.resolve(target);
  const relative = paths.relative(root, resolved);
  if (
    relative === ".." ||
    relative.startsWith("..\\") ||
    relative.startsWith("../") ||
    paths.isAbsolute(relative)
  )
    throw new CommandError("E_SCOPE_DENIED", `Path must stay inside the approved directory: ${root}`);
  const fs = fsApi();
  const canonical = fs.realpathSync(fs.existsSync(resolved) ? resolved : paths.dirname(resolved));
  const physical = paths.relative(fs.realpathSync(root), canonical);
  if (physical === ".." || /^\.\.[\\/]/.test(physical) || paths.isAbsolute(physical))
    throw new CommandError("E_SCOPE_DENIED", "The resolved file is outside the approved folder.");
  return resolved;
}

export function readScopedFile(target: string): Uint8Array {
  const resolved = scopedPath(target);
  const fs = fsApi();
  if (!fs.existsSync(resolved)) throw new CommandError("E_NOT_FOUND", `File not found: ${resolved}`);
  return fs.readFileSync(resolved);
}

export function writeScopedFile(
  target: string,
  data: string | Uint8Array,
  overwrite?: boolean,
): { path: string; bytes: number } {
  const resolved = scopedPath(target);
  const fs = fsApi();
  if (fs.existsSync(resolved) && overwrite !== true)
    throw new CommandError("E_SCOPE_DENIED", `File exists; pass overwrite:true — ${resolved}`);
  fs.writeFileSync(resolved, data);
  return {
    path: resolved,
    bytes: typeof data === "string" ? new TextEncoder().encode(data).byteLength : data.byteLength,
  };
}
