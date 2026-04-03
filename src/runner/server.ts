/**
 * HTTP server for running Wistfare functions inside containers.
 * Uses Node.js built-in http module (no external dependencies).
 */

import * as http from "node:http";
import type { Context, Handler, OnStartHook } from "../types.js";

const DEFAULT_PORT = 8080;

export interface RunnerOptions {
  /** Handler function to invoke on requests. */
  handler: Handler;
  /** Optional on-start hook that runs once on boot. */
  onStart?: OnStartHook | null;
  /** Port to listen on. Defaults to PORT env var or 8080. */
  port?: number;
}

/**
 * Start the function runner HTTP server.
 *
 * - POST /       : invoke the handler with JSON body
 * - GET  /health : health check (returns 200)
 */
export async function startServer(options: RunnerOptions): Promise<http.Server> {
  const { handler, onStart } = options;
  const port = options.port ?? parseInt(process.env.PORT ?? String(DEFAULT_PORT), 10);

  // Run on-start hook once before accepting traffic.
  let onStartResult: unknown = undefined;
  if (onStart) {
    try {
      onStartResult = await onStart();
    } catch (err) {
      console.error("[wistfare] on_start hook failed:", err);
      process.exit(1);
    }
  }

  const server = http.createServer(async (req, res) => {
    // Health check
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    // Function invocation
    if (req.method === "POST" && (req.url === "/" || req.url === "/invoke")) {
      try {
        const body = await readBody(req);
        const payload = body ? JSON.parse(body) : {};

        const ctx: Context = {
          onStartResult,
          functionId: payload.function_id ?? process.env.WISTFARE_FUNCTION_ID ?? "",
          invocationId: payload.invocation_id ?? crypto.randomUUID(),
          containerId: process.env.WISTFARE_CONTAINER_ID ?? "",
          timeout: payload.timeout ?? 300,
          env: Object.fromEntries(
            Object.entries(process.env).filter(
              ([, v]) => v !== undefined,
            ) as [string, string][],
          ),
        };

        const result = await handler(ctx, payload.input);

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ result }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[wistfare] handler error:", message);
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: message }));
      }
      return;
    }

    // Unknown route
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  return new Promise((resolve) => {
    server.listen(port, () => {
      console.log(`[wistfare] runner listening on port ${port}`);
      resolve(server);
    });
  });
}

/** Read the full request body as a string. */
function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}
