#!/usr/bin/env node
import process from "node:process";
import { pathToFileURL } from "node:url";
//#region ../../gateway/index.mjs
const DEFAULT_GATEWAY_URL = "http://127.0.0.1:39742/mcp";
function resolveGatewayConfig(env = process.env) {
	return {
		url: env.BBMCP_URL || "http://127.0.0.1:39742/mcp",
		token: env.BBMCP_TOKEN || "",
		timeoutMs: Number(env.BBMCP_TIMEOUT_MS || 18e4),
		quiet: env.BBMCP_QUIET === "1"
	};
}
function startGateway(config = resolveGatewayConfig(), streams = {}) {
	const out = streams.stdout ?? process.stdout;
	const err = streams.stderr ?? process.stderr;
	const input = streams.stdin ?? process.stdin;
	const log = (...args) => {
		if (!config.quiet) err.write(`[bbmcp-gateway] ${args.join(" ")}\n`);
	};
	const write = (message) => out.write(`${JSON.stringify(message)}\n`);
	const forward = async (message) => {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), config.timeoutMs);
		try {
			const response = await fetch(config.url, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					...config.token ? { Authorization: `Bearer ${config.token}` } : {}
				},
				body: JSON.stringify(message),
				signal: controller.signal
			});
			if (response.status === 202 || response.status === 204) return null;
			const text = await response.text();
			if (!text) return null;
			let parsed;
			try {
				parsed = JSON.parse(text);
			} catch {
				return {
					jsonrpc: "2.0",
					id: message?.id ?? null,
					error: {
						code: -32603,
						message: `Bad gateway response: ${text.slice(0, 200)}`
					}
				};
			}
			if (!parsed || typeof parsed !== "object" || parsed.jsonrpc === void 0) {
				const detail = parsed && typeof parsed === "object" && parsed.error || `HTTP ${response.status}`;
				return {
					jsonrpc: "2.0",
					id: message?.id ?? null,
					error: {
						code: -32e3,
						message: String(detail)
					}
				};
			}
			return parsed;
		} catch (error) {
			const reason = error?.name === "AbortError" ? `timed out after ${config.timeoutMs}ms` : `${error?.message ?? error}`;
			return {
				jsonrpc: "2.0",
				id: message?.id ?? null,
				error: {
					code: -32e3,
					message: `Cannot reach Blockbench on ${config.url} (${reason}). Is Blockbench open with the Blockbench MCP plugin running?`
				}
			};
		} finally {
			clearTimeout(timer);
		}
	};
	const healthCheck = async () => {
		try {
			const body = await (await fetch(config.url.replace(/\/mcp$/, "/health"))).json();
			log(`connected: ${body.server} ${body.version} → ${body.mcp ?? config.url}`);
			if (!config.token) log("WARNING: BBMCP_TOKEN is not set — the plugin will answer 401.");
		} catch {
			log(`not reachable yet: ${config.url} (starting anyway; each call retries)`);
		}
	};
	let buffer = "";
	input.setEncoding?.("utf8");
	input.on("data", (chunk) => {
		buffer += chunk;
		let index = buffer.indexOf("\n");
		while (index >= 0) {
			const line = buffer.slice(0, index).trim();
			buffer = buffer.slice(index + 1);
			index = buffer.indexOf("\n");
			if (!line) continue;
			let message;
			try {
				message = JSON.parse(line);
			} catch {
				write({
					jsonrpc: "2.0",
					id: null,
					error: {
						code: -32700,
						message: "Parse error"
					}
				});
				continue;
			}
			forward(message).then((result) => {
				if (result) write(result);
			});
		}
	});
	input.on("end", () => process.exit(0));
	healthCheck();
	return {
		forward,
		write,
		config
	};
}
if (Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href) startGateway();
//#endregion
export { DEFAULT_GATEWAY_URL, resolveGatewayConfig, startGateway };
