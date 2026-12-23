# Luzzi Blockbench MCP 使用要点

适用范围为 `health.server` 返回 `luzzi-blockbench-mcp` 的插件。2.0.0 版提供 35 个工具，已在桌面版 Blockbench 5.2.4 实测。根据当次任务选工具。仅研究、分析和评审时不写入源工程。

## 找到目标

- 看 `list_projects` 的 `active_id`、名称和格式，记录目标 `project_id`。同名标签和同名 Cube 使用 UUID 区分。`get_project_summary`、`get_elements` 可加 `project_id` 读取非活动标签。大型项目先取 `outliner:false` 或分段读取，按 `next_offset` 翻页。
- 测量、截图和完整 JSON 操作针对活动工程。用户明确指定另一个标签时用 `switch_project`。写入时传目标 `project_id`，如果用户已切换，先重查，避免编辑错项目。
- 需要完整原生结构时读 `get_model_json`，默认 `codec:"project"` 含内嵌 PNG。只看结构可传 `bitmaps:false`。Java 导出可用 `codec:"java_block", bitmaps:true` 同时取 `model` 和 `bitmaps` 资源映射。回写时将两者传入 `apply_model_json`，默认新建标签。只在明确需要合并时用 `mode:"merge"`。
- 聊天出现旧版提示或工具缺失时，先核对 `health` 和实际工具列表，必要时刷新 MCP 连接。旧版替代方式是读元素、逐面 UV 与贴图实际尺寸，手算密度。工具缺失时不要声称已完成测量或截图。

## 构造与绘制

- 用 `apply_operations` 批量提交 `create_group`、`create_cube`、`update`、`set_face`、`delete`。同批局部 ID 可作后续 `ref` 或 `parent`。`dry_run:true` 只预检。一次正式提交对应一次原生撤销。下一次操作用返回的 UUID。涉及已有的人工编辑时，先核对当前工程与历史，避免盲目撤销。
- 零厚度贴片可以先设 `texture:null` 关闭全部面，再通过 `faces` 为朝外的两面指定纹理和 UV。反向壳保留 `from > to` 的有符号尺寸，保留枢轴和旋转。用 `transform_elements`、`duplicate_elements` 组合镜像和阵列。
- 有图案的贴图优先逐面定位 UV。`get_uv_layout` 返回 UV 单位，`edit_uv` 的打包只移动取样位置，已有像素留在原处。不要对研究样本自动重排。多材质工程显式指定 `texture`。
- `get_texture` 支持 `output:"pixels"`、`"image"`、`"revision"`。`edit_texture` 把多个面、矩形或全图的有序笔画合成一次撤销。面局部坐标从左上角开始，`rect` 是像素 `[x,y,宽,高]`，`uv` 是 `[u0,v0,u1,v1]`。可用 `expected_revision` 保护已有画面。

## 判读密度

- 先用 `analyze_texel_density({detail:"summary"})` 查看主密度、各类面数量、相邻边的 `seams` 和是否截断。已有设计密度时显式传 `expected`。按部件使用 `refs` 会重估主密度，核对局部时传整件的基准。用 `detail:"issues"` 定位 UUID 和面。
- `density` 是两轴实际纹素跨度除以局部长度，已计入贴图画布、动画帧、翻转、旋转、膨胀和拉伸。默认按图案面面积估计，容差 5%。纯色面和完全透明面不决定主密度。`unknown` 说明证据不足，`dominant_density:null` 时检查图案覆盖和并列尺度。无像素数据可用 `sample:false` 仅核对几何映射。
- `max_grid_offset` 是 UV 边界距最近整数纹素的最大距离，`fractional_boundaries` 是此类面的数量。不能用它们直接断定混素。检查 `density_deviation`、`anisotropic` 与 `seams[].offset_texels` 后，再看目标尺寸下的花纹频率、材质接缝和轮廓。即使 `summary.issues` 为 0 也要单独看接缝。
- `check_model` 的 `minecraft` 配置把有用的零厚度面、反向尺寸、薄层、共享 UV 与描边候选列为信息。需要排查共面闪烁时可传 `rules:{INTERSECTION:"off",COPLANAR:"warn"}`。这些规则只提供证据，不要求添加或删除零件。

## 实际预览

- `capture_views({})` 走当前原生视口。传 `views:["north","iso"]` 使用独立正交取景。用 `mode:"solid"` 看剪影，`mode:"unlit"` 看贴图，`mode:"wireframe"` 查几何。
- 支持展示模式的格式可临时传 `slot:"gui"` 或 `slot:"thirdperson_righthand"`。需要单视口，且在编辑或展示模式。展示槽忠实保留实际取景，画面出框时先核对显示变换。不要为截图改变原模型。
- 只把编辑器观察描述为编辑器效果。资源包、游戏内材质、发光和透明排序需要对应环境另验。参阅 [热能量刃复盘](review.md)。
