// 局域网联机：托管游戏文件，并在两名玩家之间转发消息。零依赖，房主电脑上 node lan.mjs
// 服务器不跑游戏逻辑，只认 2 个连接。账号在 accounts.mjs；局域网是明文 HTTP，只该在信任的网络里开
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createAccounts } from "./accounts.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT) || 5181;
// 账号数据放在游戏目录外面，静态文件接口怎么绕都读不到，也不会进 git
const DATA = process.env.EMBERFALL_DATA || path.join(os.homedir(), ".emberfall", "accounts");
const accounts = createAccounts({ dir: DATA });
const PUBLIC = new Set(["index.html", "js", "assets", "css"]);
const MAX_FRAME = 256 * 1024;
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2"
};

function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === "IPv4" && !a.internal) out.push(a.address);
  }
  return out;
}

// 防 DNS 重绑定：恶意域名解析到本机时 Host 还是那个域名，这里直接拒
function hostAllowed(req) {
  const host = (req.headers.host || "").replace(/:\d+$/, "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || lanIps().includes(host);
}

async function serve(req, res) {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/net/info") {
    // 双击打开的文件页面 Origin 是 null，只放行它来探测服务器；普通网站读不到局域网地址
    const cors = req.headers.origin === "null" ? { "Access-Control-Allow-Origin": "null" } : {};
    res.writeHead(200, { "Content-Type": "application/json", ...cors });
    res.end(JSON.stringify({ lan: true, port: PORT, ips: lanIps() }));
    return;
  }
  if (url.pathname.startsWith("/api/")) {
    if (!hostAllowed(req)) { res.writeHead(403).end(); return; }
    await accounts.handle(req, res, url);
    return;
  }
  let rel;
  try { rel = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname); } catch { res.writeHead(400).end(); return; }
  const file = path.resolve(ROOT, "." + rel);
  // 白名单：Windows 有大小写、末尾点和空格、冒号数据流这些别名，黑名单挡不全
  const top = path.relative(ROOT, file).split(path.sep)[0];
  if (!file.startsWith(ROOT + path.sep) || rel.includes(":") || !PUBLIC.has(top)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(body);
  } catch (err) {
    res.writeHead(err.code === "ENOENT" ? 404 : 500).end();
  }
}

function frame(text) {
  const body = Buffer.from(text);
  const n = body.length;
  const head = n < 126 ? Buffer.from([0x81, n])
    : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255])
      : Buffer.concat([Buffer.from([0x81, 127, 0, 0, 0, 0]), (() => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; })()]);
  return Buffer.concat([head, body]);
}

const peers = [];

function send(peer, obj) {
  if (!peer.socket.destroyed) peer.socket.write(frame(JSON.stringify(obj)));
}

function other(peer) { return peers.find((p) => p !== peer); }

function drop(peer) {
  const i = peers.indexOf(peer);
  if (i < 0) return;
  peers.splice(i, 1);
  peer.socket.destroy();
  const left = peers[0];
  if (!left) return;
  left.role = "host";
  send(left, { t: "peer", on: false, role: "host" });
}

// 解析客户端帧。规范要求客户端必须加掩码，没有掩码的直接断开
function pump(peer) {
  for (;;) {
    const b = peer.buf;
    if (b.length < 2) return;
    const op = b[0] & 15, masked = b[1] & 128;
    let len = b[1] & 127, off = 2;
    if (!masked) { drop(peer); return; }
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
    if (len > MAX_FRAME) { drop(peer); return; }
    if (b.length < off + 4 + len) return;
    const mask = b.subarray(off, off + 4), body = Buffer.from(b.subarray(off + 4, off + 4 + len));
    for (let i = 0; i < len; i++) body[i] ^= mask[i & 3];
    peer.buf = b.subarray(off + 4 + len);
    if (op === 8) { drop(peer); return; }
    if (op === 9) { peer.socket.write(Buffer.concat([Buffer.from([0x8a, len]), body])); continue; }
    if (op !== 1) continue;
    const to = other(peer);
    if (to && !to.socket.destroyed) to.socket.write(frame(body.toString()));
  }
}

function upgrade(req, socket) {
  const key = req.headers["sec-websocket-key"];
  let origin = "", path0 = "";
  // 请求头是外部输入，解析失败不能把进程带崩
  try {
    origin = req.headers.origin ? new URL(req.headers.origin).host : "";
    path0 = new URL(req.url, "http://x").pathname;
  } catch { socket.destroy(); return; }
  // 别的网站不能借玩家浏览器连进来
  if (path0 !== "/ws" || !key || origin !== req.headers.host || !hostAllowed(req)) { socket.destroy(); return; }
  const accept = createHash("sha1").update(key + WS_GUID).digest("base64");
  socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
  const peer = { socket, buf: Buffer.alloc(0), role: peers.length ? "guest" : "host" };
  if (peers.length >= 2) {
    socket.write(frame(JSON.stringify({ t: "full" })));
    socket.end();
    return;
  }
  peers.push(peer);
  socket.setNoDelay(true);
  socket.on("data", (d) => {
    peer.buf = Buffer.concat([peer.buf, d]);
    if (peer.buf.length > MAX_FRAME * 2) { drop(peer); return; }
    pump(peer);
  });
  socket.on("close", () => drop(peer));
  socket.on("error", () => drop(peer));
  send(peer, { t: "hello", role: peer.role, peer: peers.length === 2 });
  const mate = other(peer);
  if (mate) send(mate, { t: "peer", on: true });
}

const server = http.createServer((req, res) => {
  serve(req, res).catch((err) => { console.error("[lan]", err); res.destroy(); });
});
server.on("upgrade", upgrade);
server.on("clientError", (err, socket) => socket.destroy());
server.on("error", (err) => {
  console.error(err.code === "EADDRINUSE" ? "Port " + PORT + " is in use. Is another server running?" : err);
  process.exit(1);
});
server.listen(PORT, "0.0.0.0", () => {
  console.log("Emberfall LAN server is running.");
  console.log("  You:     http://localhost:" + PORT);
  for (const ip of lanIps()) console.log("  Friend:  http://" + ip + ":" + PORT);
  console.log("Close this window to stop.");
});
