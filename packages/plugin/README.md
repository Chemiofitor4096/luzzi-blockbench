# luzzi-blockbench-mcp

Blockbench 桌面插件和可选 stdio 网关。安装包包含独立的 `dist/luzzi_blockbench_mcp.js`、`dist/gateway.mjs` 和 CLI。插件在 Blockbench 内运行，网关需要 Node.js 18+。

1. 在已安装这个包的环境中执行 `luzzi-blockbench-mcp --plugin-path` 获取插件绝对路径。
2. 停用占用同一端口的旧版 MCP，在 Blockbench 插件管理器中从文件加载该 JS，按需允许网络权限。
3. 从工具菜单 **Luzzi MCP Server Status / Token** 获取地址和本机访问令牌。HTTP 客户端连接 `http://127.0.0.1:39742/mcp`，使用 Bearer 认证。stdio 客户端运行 `luzzi-blockbench-mcp`，由环境变量 `BBMCP_TOKEN` 提供令牌，`BBMCP_URL` 可覆盖默认地址。

`--http-url` 输出连接地址，`--help` 显示用法。使用 `health` 和 `list_projects` 确认连接与目标工程。完整的 35 个工具和字段由 `tools/list` 提供，主要包含工程 JSON、批量编辑、纹理像素操作、纹素密度分析、可配置检查和原生截图。

项目文件读写需要用户在编辑器内授权目录。现有文件默认不会被覆盖。请勿公开本机令牌。

MIT 许可。原项目 Blockbench MCP Pro 的版权声明保留在 LICENSE。插件文件包含 Zod 的许可声明。
