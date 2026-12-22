# luzzi-blockbench-mcp 工具表

共 35 个工具。由 `npm run tools:docs` 从运行时契约生成。完整类型、枚举、范围和嵌套结构见 [tools.json](tools.json)。调用例子见 [操作示例](examples.md)。

“可改动”包括编辑工程、写文件、切换页签或改变会话状态。支持预检的写工具可通过 `dry_run: true` 只验证参数与引用。

可选的 `project_id` 是当前工程 UUID 保护条件。`get_project_summary` 和 `get_elements` 允许读取非活动页。需要切换时调用 `switch_project`。

## 工程和文件（14）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `health` | 读取 | — | — |
| `list_formats` | 读取 | — | — |
| `list_projects` | 读取 | — | — |
| `switch_project` | 可改动 | `project_id` | — |
| `create_project` | 可改动 | `format` | `uv_mode`、`name`、`geometry_name`、`texture_width`、`texture_height` |
| `open_project` | 可改动 | `path` | `codec` |
| `get_project_summary` | 读取 | — | `project_id`、`outliner` |
| `set_project_meta` | 可改动 | — | `project_id`、`name`、`geometry_name`、`texture_width`、`texture_height` |
| `get_elements` | 读取 | — | `project_id`、`refs`、`offset`、`limit` |
| `get_model_json` | 读取 | — | `project_id`、`codec`、`bitmaps` |
| `apply_model_json` | 可改动 | `codec`、`model` | `project_id`、`mode`、`bitmaps`、`name`、`dry_run` |
| `save_project` | 可改动 | `path` | `project_id`、`overwrite` |
| `export_model` | 可改动 | `path` | `project_id`、`overwrite`、`codec`、`options` |
| `project_scope` | 可改动 | `action` | `path`、`reason` |

- `health` Server, Blockbench version, active project and supported operations.
- `list_formats` Installed model formats, codecs and UV capabilities.
- `list_projects` Open tabs with stable UUIDs, format, name and active state.
- `switch_project` Select an existing tab by UUID.
- `create_project` Create a new tab. Texture dimensions are UV canvas units.
- `open_project` Read a scoped .bbmodel or Java block JSON into a new tab. No overwrite.
- `get_project_summary` Project metadata, counts and optional outliner. Does not switch tabs.
- `set_project_meta` Edit metadata or resize the UV coordinate system while keeping atlas pixels.
- `get_elements` Groups and cubes with signed coordinates, pivots, per-face UVs, rotations and texture UUIDs. Optional paging.
- `get_model_json` Compile a project (.bbmodel), Java block or active JSON codec in memory. The project includes PNGs by default. Java bitmaps=true adds a separate resource-to-PNG map.
- `apply_model_json` Import project or Java JSON into a new tab (default), or merge via native undo in the active tab. External images require a scoped file.
- `save_project` Save a .bbmodel copy including textures in the approved directory.
- `export_model` Write a scoped export using an installed codec (defaults to active format).
- `project_scope` Inspect, request or revoke the user-approved file directory for this session.

## 几何（4）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `apply_operations` | 可改动 | `operations` | `project_id`、`undo_label`、`dry_run` |
| `transform_elements` | 可改动 | `refs` | `project_id`、`translate`、`rotate`、`scale`、`pivot`、`mirror`、`dry_run` |
| `duplicate_elements` | 可改动 | `refs` | `project_id`、`count`、`offset`、`rotate`、`pivot`、`mirror`、`parent`、`suffix`、`dry_run` |
| `measure_model` | 读取 | — | `project_id`、`refs` |

- `apply_operations` Ordered create_group, create_cube, update, set_face and delete operations in one undo. Reference UUIDs, unique names or earlier local ids. Parent root detaches. texture=null disables a face, false clears its assignment. dry_run validates without writing.
- `transform_elements` Transform subtrees in parent space. Angles in degrees. A mirror reflects in place about pivot along the named axis.
- `duplicate_elements` Copy entire cube/group subtrees, preserving face data. count counts copies. offset and rotate are per-copy steps around pivot. Optional mirror.
- `measure_model` World bounds, dimensions and volume statistics, optionally restricted to named subtrees.

## 测量与检查（2）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `check_model` | 读取 | — | `project_id`、`profile`、`rules`、`offset`、`limit` |
| `analyze_texel_density` | 读取 | — | `project_id`、`refs`、`expected`、`tolerance`、`frame`、`include_hidden`、`seams`、`sample`、`detail`、`offset`、`limit` |

- `check_model` Technical findings with severity and evidence. auto follows project format. Profiles and per-code severity overrides never change geometry.
- `analyze_texel_density` Measure actual per-face texels per local model unit. Separates patterned, solid, transparent and unknown samples. Optional expected density, relative tolerance, seam phase and frame index.

## UV（2）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `get_uv_layout` | 读取 | — | `project_id`、`offset`、`limit`、`cubes`、`include_overlaps`、`image`、`texture`、`max_edge`、`labels` |
| `edit_uv` | 可改动 | `action` | `project_id`、`cubes`、`mode`、`texture`、`padding`、`auto_resize`、`preserve_others`、`power_of_two`、`max_size`、`faces`、`translate`、`scale`、`pivot`、`rotate`、`clamp_to_texture` |

- `get_uv_layout` UV units, shared regions and partial overlap by texture. Specify texture for a multi-atlas PNG.
- `edit_uv` Auto-map or pack cubes, or transform explicit faces. Texture filters existing faces. Packing repositions UVs without moving pixels.

## 贴图（8）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `list_textures` | 读取 | — | `project_id` |
| `ensure_texture` | 可改动 | `name` | `project_id`、`width`、`height`、`fill` |
| `assign_texture` | 可改动 | `texture`、`cubes` | `project_id`、`faces` |
| `get_texture` | 读取 | — | `project_id`、`texture`、`face`、`rect`、`output`、`max_edge`、`frame` |
| `edit_texture` | 可改动 | `edits` | `project_id`、`texture`、`expected_revision`、`frame` |
| `analyze_texture` | 读取 | — | `project_id`、`texture`、`face`、`rect`、`max_colors`、`frame` |
| `resize_texture` | 可改动 | `width`、`height` | `project_id`、`texture`、`rescale_uvs` |
| `texture_png` | 可改动 | `path`、`action` | `project_id`、`overwrite`、`texture`、`name`、`expected_revision` |

- `list_textures` Texture IDs, bitmap and UV sizes and animation frame information.
- `ensure_texture` Find or create a texture by name without replacing its pixels.
- `assign_texture` Assign a texture to cubes or selected faces.
- `get_texture` Read an atlas PNG, face, or [x,y,width,height] pixel region. Output as image, RGBA hex rows or revision only.
- `edit_texture` Apply ordered pixel edits to a single bitmap in one undo step. Each edit targets the atlas, a face or a [x,y,width,height] region. Coordinates are local pixel indices. null clears a pixel.
- `analyze_texture` Color counts, transparency and revision of an atlas or face.
- `resize_texture` Nearest-neighbor bitmap resize. Optionally rescale the project UV canvas and coordinates.
- `texture_png` Import or export a scoped PNG. Import leaves UV coordinates unchanged by default.

## 视口与参考图（3）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `capture_views` | 读取 | — | `project_id`、`mode`、`slot`、`views`、`max_edge`、`format`、`quality`、`silhouette` |
| `set_camera_angle` | 可改动 | — | `project_id`、`preset`、`position`、`target` |
| `reference_images` | 可改动 | `action` | `project_id`、`name`、`path`、`data_url`、`id`、`view`、`alpha_threshold` |

- `capture_views` Native selected viewport by default. Set views for framed orthographic shots. display uses an active slot or temporarily previews a specified slot. Optional unlit, solid or wireframe render.
- `set_camera_angle` Change only the selected preview camera, by preset or by position and target.
- `reference_images` Manage session reference images. Compare returns silhouette overlap and a composite image.

## 历史记录（2）

| 工具 | 访问 | 必填 | 可选 |
|---|---|---|---|
| `undo` | 可改动 | — | `project_id` |
| `redo` | 可改动 | — | `project_id` |

- `undo` Undo one editor edit in the active tab.
- `redo` Redo one editor edit in the active tab.
