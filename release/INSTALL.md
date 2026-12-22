# 安装与连接

## 加载插件

1. 使用桌面版 Blockbench 5.1.0 或更高版本。开发验证使用 5.2.4。如果使用 ZIP，先解压到固定文件夹。
2. 如果已经安装 Blockbench MCP Pro，先停用它。同一端口只能启动一个服务。旧工程无需转换。
3. 打开 Blockbench 的插件管理器，选择 **从文件加载插件**（Load Plugin from File），选取 `luzzi_blockbench_mcp.js`。保留这个文件名，它和插件 ID 相同。
4. 若编辑器询问网络权限，允许本插件使用本机网络模块后即可启动。需要读写文件时，编辑器可能另行询问文件模块权限。
5. 在 **工具 → Luzzi MCP Server Status / Token** 确认版本、RUNNING 和 35 个工具。自动启动关闭时，从 **工具 → Luzzi Start MCP Server** 启动。停止时使用 **Luzzi Stop MCP Server**。

## 已有 MCP 客户端

新版沿用原插件的 `bbmcp_secret` 存储键和默认端口，通常可以沿用原连接地址及令牌。重新连接客户端以刷新缓存的工具。若仍显示 `get_guide`、`request_review` 或旧工具数量，检查是否有旧服务占用端口，再重启 MCP 连接或新建会话。服务名应是 `luzzi-blockbench-mcp`，客户端连接名称可继续使用 `blockbench`。

## 直接使用 HTTP

从状态窗口复制地址和 Authorization 头到客户端。下面的占位符只在本机替换。

```json
{
  "mcpServers": {
    "blockbench": {
      "url": "http://127.0.0.1:39742/mcp",
      "headers": { "Authorization": "Bearer <本机令牌>" }
    }
  }
}
```

如果客户端支持把令牌放在环境变量中，优先用变量引用。Codex 的 TOML 配置可写成下面这样，并让客户端进程在启动时读取 `BBMCP_TOKEN`。

```toml
[mcp_servers.blockbench]
url = "http://127.0.0.1:39742/mcp"
bearer_token_env_var = "BBMCP_TOKEN"
```

## 仅支持 stdio 的客户端

使用 Node.js 18 或更高版本，命令是 `node`，参数是解压后的 `gateway.mjs` 绝对路径。启动客户端前，为它或网关进程设置环境变量 `BBMCP_TOKEN`。端口有变化时同时设置 `BBMCP_URL`。网关只转发 JSON-RPC，Blockbench 和插件要保持运行。

```json
{
  "mcpServers": {
    "blockbench": {
      "command": "node",
      "args": ["C:/Projects/luzzi-blockbench/release/gateway.mjs"]
    }
  }
}
```

同一客户端选一种连接方式即可。不要把真实令牌放进仓库、截图、聊天或命令行历史中。

## 验证与排查

- 用 `GET http://127.0.0.1:39742/health` 确认服务名和版本。这个地址只报告服务状态。MCP 客户端连接 `/mcp`，通过 `health` 工具核对 `tool_count` 与编辑器版本，再试 `list_projects`。
- 连接失败时检查 RUNNING、端口及本机代理。401 表示需在本机核对令牌。修改设置中的端口或令牌后，停服再启动并更新客户端。
- 使用 `project_scope` 的 `request` 动作指定已有目录的绝对路径，并在编辑器内确认。授权适用于当前插件会话，所有连接共享，`revoke` 撤销。选择专用工程目录。保存和导出默认拒绝覆盖已有文件。
- 大型模型优先用分段 `get_elements`，或在授权目录里打开与保存文件。单次 HTTP 请求体上限 8 MiB。含 PNG 的模型 JSON 可能超过客户端返回长度限制。
- 临时预览 GUI 或手持槽需要格式支持 Display、单视口，并且当前在编辑或展示模式。可先用默认 `capture_views` 核对当前视口。
- 回退时停用新版，再启用原插件并刷新 MCP 连接。旧版工具调用参数与新版不完全相同。
