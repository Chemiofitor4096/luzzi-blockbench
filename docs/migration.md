# 从 Blockbench MCP Pro 迁移

旧版 1.0.3 在源码中注册了 96 个工具。本次开发开始时，现有 Codex 会话能看到其中 77 个。未显示的 19 个都使用了元组参数。新版用固定长度的同类型数组声明向量，每个 `items` 是单个 schema，同时给出 `minItems` 和 `maxItems`。真实服务返回的 35 份参数契约已逐项核对。旧会话可能继续显示缓存的名称，需要刷新 MCP 连接。

## 切换服务

请先停用 **Blockbench MCP**，再加载 **Luzzi Blockbench MCP**。如果两者同时启用过，停用旧版后在插件管理器内重新加载新版，确保 `/health` 显示 `luzzi-blockbench-mcp`。两者沿用 `39742` 和原令牌存储键，详见 [安装说明](../release/INSTALL.md)。

## 旧工具去向

同名工具也可能改变了输入或结果。下表覆盖原目录的全部接口。新版从 [tools/list 对应的 JSON](tools.json) 读取参数，旧名称没有隐藏别名。

| 旧版 | 新版 |
|---|---|
| `health`、`list_formats`、`get_project_summary`、`get_elements`、`list_textures` | 同名保留，增加 UUID、UV 画布与动画帧等信息 |
| `create_project`、`set_project_meta`、`save_project`、`export_model` | 同名保留，工程保存与 Codec 导出分离 |
| `propose_scoped_directory`、`revoke_scope` | `project_scope` 的 `request`、`revoke`，另有 `get` |
| `apply_geometry_batch`、`update_elements`、`delete_elements`、`set_face_uv` | `apply_operations`，支持局部 ID、按序预检、逐面修改与整批撤销 |
| `transform_elements`、`mirror_elements` | `transform_elements`，镜像用 `mirror` 指定轴 |
| `array_cubes`、`radial_array_cubes`、`duplicate_hierarchy`、`generate_array` | `duplicate_elements`，通过 `offset`、`rotate`、`pivot` 组合线性与旋转阵列 |
| `measure_model` | 同名保留，统计子树、包围盒和体积 |
| `auto_uv_cubes`、`pack_box_uv`、`transform_uv_islands` | `edit_uv` 的 `auto`、`pack`、`transform` |
| `get_uv_layout`、`get_uv_map` | `get_uv_layout`，可传 `image:true`，按贴图区分共享与部分重叠 |
| `ensure_texture`、`assign_texture`、`resize_texture` | 同名保留，指定位图与 UV 是否联动 |
| `get_texture`、`get_texture_revision`、`get_face_grid`、`get_texture_region` | `get_texture`，用 `output`、`face`、`rect` 组合读取 |
| `paint_pixel_batch`、`paint_face_grid`、`edit_texture_pixels`、`replace_texture_color`、`copy_face_pixels`、`flood_fill_texture`、`transform_texture_region` | `edit_texture` 的有序 `edits[].ops[]`，可附 `expected_revision` |
| `analyze_texture_palette`、`audit_texture_quality` | 颜色与透明度用 `analyze_texture`，几何与密度分别用 `check_model`、`analyze_texel_density`。旧评分已归档 |
| `import_texture_png`、`export_texture_png` | `texture_png` 的 `import`、`export` |
| `check_model` | 同名保留，采用检查配置和逐项级别覆盖 |
| `capture_views`、`analyze_view_silhouette` | `capture_views`，可传 `silhouette:true`。无参数使用当前视口 |
| `set_camera_angle` | 同名保留。仅在明确要求改变用户相机时使用 |
| `load_reference`、`list_references`、`get_reference`、`clear_references`、`compare_reference` | `reference_images` 的 `load`、`list`、`get`、`clear`、`compare` |
| `undo`、`redo` | 同名保留，一次操作对应编辑器历史中的一步 |

新增的 `list_projects`、`switch_project`、`open_project`、`get_model_json`、`apply_model_json` 支持多标签页和完整模型交换。技术测量从旧审查逻辑中拆出，`analyze_texel_density` 独立提供逐面数据与相位检查。

## 已归档的工具

| 类型 | 原名称 |
|---|---|
| 内建提示与人工审批 | `get_guide`、`ask_user`、`request_review`、`wait_review` |
| 方向推断与设计评价 | `get_orientation`、`which_side`、`check_sides`、`audit_symmetry`、`audit_complexity`、`check_rig` |
| 专用几何生成器 | `create_limb`、`scaffold_biped`、`voxelize_matrix`、`add_hollow_volume`、`extrude_chain`、`add_wing` |
| 预设绘制与材质生成 | `shade_model_base`、`paint_face_features`、`ensure_material_set`、`audit_material_set` |
| 动画与时间轴 | `list_animations`、`upsert_animation`、`generate_animation`、`inspect_animation`、`transform_animation_keys`、`delete_animation`、`set_timeline_time` |
| 编辑器通用控制 | `list_actions`、`get_action`、`run_action`、`select_action`、`list_modes`、`set_mode`、`list_settings`、`get_setting`、`set_setting`、`list_plugins`、`install_plugin`、`uninstall_plugin`、`execute_script` |

归档目录为 [archive/v1](../archive/v1/README.md)。模型和材质设计原则由配套 Skill 维护。初始化仅声明 MCP 能力，`prompts/list` 为空，保留一项记录调用名称、耗时和状态的活动资源。
