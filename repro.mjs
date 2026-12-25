// Usage: node repro.mjs <pid of the process listening on the port> [port]
// Opens and closes HMR sockets the way the browser client does, and prints memory.
import { execFileSync } from "node:child_process";
import WebSocket from "ws";
const [pid, port = "3000"] = process.argv.slice(2);
const origin = `http://localhost:${port}`;
const html = await (await fetch(origin)).text();
const chunks = [...new Set(html.match(/static\/chunks\/[^"'\\]+?\.js/g))].map(decodeURIComponent);
const memory = () => process.platform === "darwin"
  ? /Footprint:\s*([^(]+)/.exec(execFileSync("footprint", ["-p", pid], { encoding: "utf8" }))[1].trim()
  : execFileSync("ps", ["-o", "rss=", "-p", pid], { encoding: "utf8" }).trim() + " KB rss";
const cycle = (subscribe) => new Promise((done) => {
  const ws = new WebSocket(`ws://localhost:${port}/_next/hmr?id=repro`, { origin });
  ws.on("open", () => {
    if (subscribe) for (const path of chunks) ws.send(JSON.stringify({ type: "turbopack-subscribe", path }));
    setTimeout(() => ws.close(), 100);
  });
  ws.on("close", done); ws.on("error", () => {});
});
const round = async (n, subscribe) => { let left = n; await Promise.all(Array.from({ length: 5 }, async () => { while (left-- > 0) await cycle(subscribe); })); };
console.log(`${chunks.length} chunks; start: ${memory()}`);
await round(500, false); console.log(`500 sockets, no subscriptions: ${memory()}`);
for (let i = 1; i <= 6; i++) { await round(1500, true); console.log(`${i * 1500} sockets, subscribed: ${memory()}`); }
