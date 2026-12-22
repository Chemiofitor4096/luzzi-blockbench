/** Only the operator supplies connection parameters, through the environment. */
export function connection(env = process.env) {
  const token = env.BBMCP_TOKEN?.trim();
  if (!token) throw Error("Set BBMCP_TOKEN for this process using the Blockbench status dialog.");
  const url = new URL(env.BBMCP_URL || "http://127.0.0.1:39742/mcp");
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.pathname !== "/mcp" ||
    url.search ||
    url.hash
  )
    throw Error("Expected a loopback HTTP URL ending in /mcp.");
  let id = 0,
    session;
  return async (method, params, notification = false) => {
    const requestId = notification ? undefined : ++id;
    const r = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: "Bearer " + token,
        ...(session ? { "Mcp-Session-Id": session } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: requestId, method, params }),
    });
    if (!r.ok) throw Error(method + " returned HTTP " + r.status);
    if (method === "initialize") session = r.headers.get("mcp-session-id");
    if (notification) return;
    const data = await r.json();
    if (data.id !== requestId || data.jsonrpc !== "2.0" || data.error)
      throw Error("RPC request failed: " + method);
    return data.result;
  };
}
