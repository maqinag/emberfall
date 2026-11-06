// 回归测试：用无头 Chrome 打开游戏，注入 cases.js，失败时退出码为 1。
// 运行：node game/tests/run.mjs
import { spawn } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const page = pathToFileURL(join(here, "..", "index.html")).href + "?local"; // 别被开着的联机服务器接走
const chromePath = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9344;
const profile = mkdtempSync(join(tmpdir(), "emberfall-test-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(chromePath, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
let code = 1, ws;
try {
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(); } catch { /* Chrome 还没起来 */ }
  }
  if (!target) throw new Error("Chrome 没有启动");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable");
  await send("Page.navigate", { url: page });
  // 素材烘焙耗时随机器负载变化，固定等待在忙的时候不够
  for (let i = 0; i < 200; i++) {
    const r = await send("Runtime.evaluate", { expression: "typeof __game", returnByValue: true });
    if (r.result?.result?.value === "object") break;
    await sleep(100);
  }
  for (const f of ["cases-moss.js", "cases-moss2.js", "cases-moss3.js", "cases-reach.js", "cases-gear.js", "cases-jobs.js", "cases-loop.js", "cases-wish.js", "cases-aim.js", "cases-perk.js", "cases-map.js", "cases-arena.js", "cases-combo.js", "cases-horde.js", "cases-loot.js", "cases-rift.js", "cases-stats.js", "cases-hall.js", "cases-chat.js", "cases-exp.js", "cases-bar.js", "cases-artpack.js", "cases-mouse.js", "cases-web.js", "cases-refine.js", "cases-shop.js", "cases-gems.js"]) await send("Runtime.evaluate", { expression: readFileSync(join(here, f), "utf8") });
  const res = await send("Runtime.evaluate", { expression: readFileSync(join(here, "cases.js"), "utf8"), returnByValue: true });
  const ex = res.result?.exceptionDetails;
  if (ex) throw new Error(ex.exception?.description || ex.text);
  const rows = res.result.result.value;
  const bad = rows.filter((r) => !r.pass);
  for (const r of rows) console.log(`${r.pass ? "ok  " : "FAIL"} ${r.name}${r.pass && !process.env.SHOW_INFO ? "" : "  -> " + r.info}`);
  console.log(`\n${rows.length - bad.length} passed, ${bad.length} failed`);
  code = bad.length ? 1 : 0;
} catch (e) {
  console.error("测试没有跑完：", e.message);
} finally {
  try { ws?.close(); } catch { /* 已关闭 */ }
  chrome.kill();
  process.exit(code);
}
