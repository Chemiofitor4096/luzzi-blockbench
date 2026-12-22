# luzzi-blockbench-mcp 2.0.0

Blockbench 桌面插件，提供 35 个 MCP 工具。可读写工程和 Java 方块 JSON、批量编辑 Cube 与贴图、分析纹素密度、按技术规则检查模型，并通过 Blockbench 原生预览截图。插件不会要求设计评分、建模顺序或人工审查。

## 文件

| 文件 | 用途 |
|---|---|
| [luzzi_blockbench_mcp.js](luzzi_blockbench_mcp.js) | 在 Blockbench 里从文件加载。请保留文件名 |
| [gateway.mjs](gateway.mjs) | 仅支持 stdio 的客户端可用 Node.js 运行 |
| [INSTALL.md](INSTALL.md) | 安装、升级、连接、权限和故障排查 |
| [LICENSE](LICENSE) | MIT 许可。单文件插件另内嵌 Zod 的许可文本 |

HTTP 客户端只需要插件文件。源码仓库的 release 目录还包含同版本 ZIP 和 SHA256SUMS。解压 ZIP 后将插件放在固定位置，以便编辑器以后重新加载。

默认监听 `http://127.0.0.1:39742/mcp`。在 Blockbench 的工具菜单中选择 **Luzzi MCP Server Status / Token** 查看状态。请将令牌仅保存到本机的 MCP 客户端配置中。
