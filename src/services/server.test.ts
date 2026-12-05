import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";

test("FE server disables legacy paid routes and streams API status/body from the gateway", async () => {
  const upstream = createServer((req, res) => {
    res.writeHead(403, { "Content-Type": "application/problem+json" });
    res.end(JSON.stringify({ status: 403, title: "Access denied", path: req.url }));
  });
  upstream.listen(0, "127.0.0.1");
  await once(upstream, "listening");
  const backendPort = (upstream.address() as { port: number }).port;
  const portProbe = createServer();
  portProbe.listen(0, "127.0.0.1");
  await once(portProbe, "listening");
  const port = (portProbe.address() as { port: number }).port;
  await new Promise<void>((r) => portProbe.close(() => r()));
  const child = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "production",
      PORT: String(port),
      BANDUP_GATEWAY_URL: `http://127.0.0.1:${backendPort}`,
    },
    stdio: "ignore",
  });
  try {
    const base = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 50; i++) {
      try {
        await fetch(base);
        ready = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    assert.ok(ready, "FE server did not start");
    for (const endpoint of ["coach", "writing-check", "speaking-reply", "revision-check"]) {
      const response = await fetch(`${base}/api/ai/${endpoint}`, { method: "POST" });
      assert.equal(response.status, 410);
    }
    const denied = await fetch(`${base}/api/v1/profile/me`);
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).path, "/api/v1/profile/me");
    await new Promise<void>((r) => upstream.close(() => r()));
    const failed = await fetch(`${base}/api/v1/profile/me`);
    assert.equal(failed.status, 503);
    const unavailable = await failed.json();
    assert.equal(unavailable.title, "Backend unavailable");
    assert.equal(unavailable.code, "SERVICE_TEMPORARILY_UNAVAILABLE");
    assert.ok(unavailable.traceId);
    assert.equal(unavailable.retryable, true);
    const mutation = await fetch(`${base}/api/v1/profile/preferences`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(mutation.status, 503);
    const uncertain = await mutation.json();
    assert.equal(uncertain.action, "CHECK_CURRENT_STATE");
    assert.equal(uncertain.retryable, false);
  } finally {
    child.kill("SIGTERM");
    await new Promise<void>((r) => upstream.close(() => r()));
  }
});
