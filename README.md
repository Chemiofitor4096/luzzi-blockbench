# luzzi-blockbench-mcp

在 Blockbench 桌面版内运行的本地 MCP。它读写真实的工程、Cube、UV 与像素，返回测量数据和原生截图。配套的 `mc-pixel-modeling` Skill 负责设计判断、构造案例和视觉复核。没有强制建模步骤、复杂度评分、审查卡片或脚本执行入口。

**[直接加载插件](release/luzzi_blockbench_mcp.js)** · [下载 ZIP](release/luzzi-blockbench-mcp-2.0.0.zip) · [安装与迁移连接](release/INSTALL.md) · [35 个工具](docs/tools.md) · [调用示例](docs/examples.md) · [手动试用与实测截图](docs/validation.md)

## 开始使用

1. 在 Blockbench 插件管理器停用旧版 **Blockbench MCP**，从文件加载 `release/luzzi_blockbench_mcp.js`，保留文件名。
2. 在工具菜单的 **Luzzi MCP Server Status / Token** 查看端口和本机令牌。默认地址为 `http://127.0.0.1:39742/mcp`。只使用 stdio 时，运行 `node release/gateway.mjs` 并为进程设置 `BBMCP_TOKEN`。
3. 在 MCP 客户端刷新连接。调用 `health` 确认 `server` 是 `luzzi-blockbench-mcp` 且 `tool_count` 是 35。调用 `list_projects` 确认活动工程。写入时可附上 `project_id`，防止编辑期间切错标签页。

## 工具范围

| 分类 | 数量 | 主要能力 |
|---|---:|---|
| 工程和文件 | 14 | 多标签页、后台摘要与元素读取、完整工程与 Java JSON、目录授权、导入导出 |
| 几何 | 4 | 批量创建与修改、子树变换、镜像与阵列、体积和包围盒 |
| 分析 | 2 | 图案面纹素密度、相邻格点相位、可配置技术检查 |
| UV | 2 | 逐贴图布局与复用、打包、自动展开、变换 |
| 贴图 | 8 | RGBA 网格与笔画、按面采样、区域复制、修订校验、调色板、PNG |
| 视口与参考图 | 3 | 当前视口、正交多视图、展示槽、渲染模式、相机和剪影比较 |
| 历史 | 2 | 当前工程原生撤销、重做 |

`analyze_texel_density` 区分有图案、纯色、完全透明和无法取样的面。它分别报告几何尺寸、实际纹素跨度、密度、非整数边界和共面接缝错位。零厚度、反向外壳、局部小数厚度和共享 UV 可保留。参阅[计算方法和检查规则](docs/analysis.md)。

`capture_views` 无参数时截图当前原生视口。传入 `views` 后使用独立相机取景，`slot` 用于查看 GUI 或手持等展示效果。编辑器截图与游戏内的材质和渲染效果可能有差异。

## 数据和兼容性

- 插件元数据最低版本为 Blockbench 5.1.0。5.2.4 的验证范围见[测试记录](docs/validation.md)。项目格式由编辑器实际安装的 Codec 决定。
- 精确编辑与测量聚焦 Cube 和 Group。完整工程通过原生 Codec 读写。内存导入会移除编辑器状态、历史和外部文件路径。Java 模型的 PNG 通过独立映射传输。
- 一批几何或像素写入对应一次撤销。撤销作用于整个编辑器的当前工程历史，也会包含手动操作。文件写入不能通过编辑器撤销。
- 文件操作要求显式授权已有目录。默认拒绝覆盖，单次 HTTP 请求体最多 8 MiB。大工程可先分页读元素，再将完整工程保存到授权目录。
- [旧工具迁移表](docs/migration.md) 说明 96 项旧接口的去向。历史代码和示例位于 [archive/v1](archive/v1/README.md)，不参与构建与发布。

## 开发

开发环境使用 Node.js 24 和 pnpm 10.14.0。仅运行 HTTP 插件无需单独安装 Node.js。

```sh
pnpm install --frozen-lockfile
npm run verify
npm run pack:check
npm run release
```

- `packages/shared/src` 包含工具参数、JSON Schema 生成、几何、纹素和技术分析。修改契约后运行 `npm run tools:docs` 刷新 [Markdown](docs/tools.md) 与 [JSON](docs/tools.json)。
- `packages/plugin/src` 包含插件生命周期、回环 HTTP、串行分发、Blockbench 数据适配、工具实现和原生撤销。
- `gateway/index.mjs` 是 stdio 到 HTTP 的可选桥接器。全部工具实现均在插件中。
- `npm run test:editor` 使用隔离的官方编辑器和本地资源。准备步骤见[测试记录](docs/validation.md)。`npm run smoke:live` 在显式设置令牌后只读检查当前桌面服务。
- `npm run release` 先运行验证，再生成插件、网关、ZIP 和 SHA256SUMS。Windows 使用系统 tar，其他平台需 zip 和 unzip。该命令不发布到 npm。

## 许可

[MIT](LICENSE)。基于 Blockbench MCP Pro 开发，保留原项目版权声明和随包依赖许可。插件注册参考 [Blockbench 插件文档](https://www.blockbench.net/wiki/docs/plugin/)，截图行为对照 [Blockbench 5.2.4 Screencam](https://github.com/JannisX11/blockbench/blob/v5.2.4/js/preview/screenshot.js)。
