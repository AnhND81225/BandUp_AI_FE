import express from "express";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const backend = new URL(process.env.BANDUP_GATEWAY_URL ?? "http://127.0.0.1:8080");
if (backend.protocol !== "http:") throw new Error("Local gateway proxy requires HTTP; terminate staging TLS at the reverse proxy.");

// ponytail: native HTTP streaming proxy; no extra proxy dependency or provider secrets in FE.
app.use((req, res, next) => {
  if (!["/api/v1/", "/oauth2/", "/login/"].some(prefix => req.path.startsWith(prefix))) return next();
  const headers = { ...req.headers, host: backend.host };
  const upstream = http.request(new URL(req.originalUrl, backend), { method: req.method, headers, timeout: 10000 }, response => {
    res.writeHead(response.statusCode ?? 502, response.headers);
    response.pipe(res);
  });
  upstream.on("timeout", () => upstream.destroy(new Error("Gateway timeout")));
  upstream.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.status(503).type("application/problem+json").json({ type: "about:blank", title: "Backend unavailable", status: 503 });
  });
  req.on("aborted", () => upstream.destroy());
  req.pipe(upstream);
});
app.all("/api/ai/*", (_req, res) => res.status(410).type("application/problem+json").json({ type: "about:blank", title: "Legacy AI endpoint disabled", status: 410 }));

async function start() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(root, "dist")));
    app.get("*", (_req, res) => res.sendFile(path.join(root, "dist/index.html")));
  }
  app.listen(Number(process.env.PORT) || 3000, "127.0.0.1");
}
void start();
