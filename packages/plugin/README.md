# luzzi-blockbench-mcp

Blockbench desktop plugin and stdio gateway for MCP clients. Edit cubes, UVs and pixel textures, measure texel density and capture native previews. The plugin provides 35 tools and runs inside the editor.

[Quick start / 中文说明](https://github.com/Chemiofitor4096/luzzi-blockbench#readme) · [Tool reference](https://github.com/Chemiofitor4096/luzzi-blockbench/blob/main/docs/tools.md) · [Elderbloom example](https://github.com/Chemiofitor4096/luzzi-blockbench/tree/main/examples/elderbloom)

## Install

Use Blockbench desktop 5.1.0+ and Node.js 18+ for the CLI.

```sh
npm install -g luzzi-blockbench-mcp
luzzi-blockbench-mcp --plugin-path
```

1. In Blockbench, disable any old MCP plugin using the same port. Choose **Load Plugin from File** and select the printed JS file. Keep the installation in place.
2. Open **Tools → Luzzi MCP Server Status / Token**. If stopped, choose **Luzzi Start MCP Server**. Keep Blockbench running.
3. Choose one connection below. Store the token locally. Never include a live token in an issue, screenshot or shared configuration.

### HTTP

Use the URL from `luzzi-blockbench-mcp --http-url` (default `http://127.0.0.1:39742/mcp`) and Bearer authentication. For Codex, set `BBMCP_TOKEN` in the client environment and add this block to its configuration.

```toml
[mcp_servers.blockbench]
url = "http://127.0.0.1:39742/mcp"
bearer_token_env_var = "BBMCP_TOKEN"
```

### stdio

Set `BBMCP_TOKEN` in the client environment. Set `BBMCP_URL` if you changed the local port. The command below starts a bridge to the running plugin.

```json
{
  "mcpServers": {
    "blockbench": { "command": "luzzi-blockbench-mcp", "args": [] }
  }
}
```

## First check

Call `health` and `list_projects`. With a model open, try `analyze_texel_density` with `{"detail":"summary"}` and `capture_views` with `{"views":["north","iso"]}`. Use the active `project_id` to guard edits. File operations require a directory approved in Blockbench.

The package contains the plugin, gateway, CLI, license and this guide. The optional [Minecraft modeling skill](https://github.com/Chemiofitor4096/luzzi-blockbench/tree/main/skills/mc-pixel-modeling) and sample models are available separately.

MIT. Derived from Blockbench MCP Pro. The plugin includes the Zod license.
