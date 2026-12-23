# Luzzi Blockbench MCP

让 AI 在 Blockbench 桌面版里直接编辑模型、逐像素绘制贴图，并用原生视口检查结果。**35 个工具**覆盖工程、几何、纹素分析、UV、贴图、预览和撤销。可选的 [Minecraft 像素建模 Skill](skills/README.md) 提供造型与材质案例。

[下载桌面 ZIP](release/luzzi-blockbench-mcp-2.0.0.zip) · [单文件插件](release/luzzi_blockbench_mcp.js) · [安装指南](release/INSTALL.md) · [工具表](docs/tools.md) · [调用示例](docs/examples.md) · [开发与发布](docs/publishing.md)

<p align="center">
  <img src="examples/elderbloom/previews/preview-III.png" alt="古藤弩第三版，反曲木臂上缠着藤蔓，箭头使用冷色高光" width="580">
</p>

## 三轮做出一把古藤弩

> 帮我生成一个简约风的弩，视觉上要有藤蔓和古木。

在一次全新会话中，用户用上面这句话定形，第二轮要求丰富结构并处理深度冲突，第三轮只说了「优化一下光影设计」。下图对比后两轮。两版共用完全相同的 73 个 Cube 和 UV，能直接观察木纹、叶尖与金属高光的变化。

| 第二轮 · 结构调整 | 第三轮 · 像素光影 |
|:---:|:---:|
| ![古藤弩 V2](examples/elderbloom/previews/preview-II.png) | ![古藤弩 V3](examples/elderbloom/previews/preview-III.png) |

[查看完整案例和第四轮变体](examples/elderbloom/README.md) · [下载 V3 工程](examples/elderbloom/models/Elderbloom-III.bbmodel) · [查看 256 × 256 贴图](examples/elderbloom/textures/elder-sun.png)

## 快速开始

**桌面插件** · Blockbench 5.1.0+。直接使用 HTTP 无需安装 Node.js。

1. 下载上方 ZIP 并解压到固定目录。在插件管理器停用占用同一端口的旧版 MCP，选择 **从文件加载插件**，打开 `luzzi_blockbench_mcp.js`。保留文件名。
2. 进入 **工具 → Luzzi MCP Server Status / Token** 查看地址和令牌。若服务未运行，选择 **Luzzi Start MCP Server**。连接期间保持 Blockbench 打开。
3. 将令牌放入客户端进程的 `BBMCP_TOKEN` 环境变量。以 Codex 为例，在配置中添加下面的内容，然后刷新连接。其他客户端可参考 [HTTP 与 stdio 示例](release/INSTALL.md)。

```toml
[mcp_servers.blockbench]
url = "http://127.0.0.1:39742/mcp"
bearer_token_env_var = "BBMCP_TOKEN"
```

**首次验证** · 在 Blockbench 打开模型后，试着发送以下请求。

> 用 Blockbench MCP 调用 health 和 list_projects，确认当前工程。检查纹素密度与共面冲突，截正面和斜视图，不修改模型。

`health` 应返回 `server: luzzi-blockbench-mcp` 和 `tool_count: 35`。编辑时可附上 `project_id`，避免用户切换标签后写错工程。不要公开本机令牌。

**stdio 与 npm** · 仅支持 stdio 的客户端可用 Node.js 18+ 运行 ZIP 中的 `gateway.mjs`。npm 包发布前可在源码根目录安装依赖并执行 `npm run build`，再运行 `node packages/plugin/bin/luzzi-blockbench-mcp.mjs --plugin-path` 查询本地插件路径。[npm 包说明](packages/plugin/README.md)包含发布后的全局安装方法。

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

[维护与发布清单](docs/publishing.md) · [编辑器验证记录](docs/validation.md) · [公开 Skill](skills/README.md) · [示例与复核脚本](examples/elderbloom/README.md)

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
