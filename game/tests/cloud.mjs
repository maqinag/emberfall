// 云存档端到端：真服务器加两个独立的浏览器配置，模拟两台设备。运行：node game/tests/cloud.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const PORT = 5198, base = "http://localhost:" + PORT + "/";
const data = mkdtempSync(join(tmpdir(), "emberfall-cloud-"));
const chromePath = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
let passed = 0, failed = 0;
function check(name, ok, info) {
  if (ok) passed++; else failed++;
  console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  -> " + info));
}
function server() {
  return spawn(process.execPath, [join(here, "..", "server", "lan.mjs")], { env: { ...process.env, PORT: String(PORT), EMBERFALL_DATA: data }, stdio: "ignore" });
}

async function browser(port) {
  const prof = mkdtempSync(join(tmpdir(), "emberfall-cb-"));
  const c = spawn(chromePath, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  procs.push(c);
  let t;
  for (let i = 0; i < 40 && !t; i++) { await sleep(250); try { t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json(); } catch { /* 还没起来 */ } }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((ok) => { ws.onopen = ok; });
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => {
    const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || e);
    return r.result.result?.value;
  };
  await send("Page.enable");
  const open = async () => {
    await send("Page.navigate", { url: base + "?x=" + Date.now() });
    for (let i = 0; i < 200; i++) { if ((await ev("typeof __game").catch(() => "")) === "object") break; await sleep(100); }
    await until(() => ev("G.World.Cloud.seen"));
  };
  return { ev, open };
}
async function until(fn, ms = 6000) {
  for (let t = 0; t < ms; t += 100) { if (await fn()) return true; await sleep(100); }
  return false;
}
const SEED = (hero, souls) => `(function(){var g=__game,s={hero:'${hero}',level:5,up:{hp:0,atk:0,stam:0},souls:${souls},flags:{},visited:{},fire:{room:'gate',at:[4,12]},savedAt:Date.now()};localStorage.setItem(G.World.Net.SAVE_KEY,JSON.stringify(s));g.save=s;g.refreshTitle();G.World.Cloud.dirty=G.World.Cloud.signedIn();return 1})()`;
const login = (path, name, pw) => `G.World.Cloud.enter(__game,'/api/${path}','${name}','${pw}')`;
const souls = "(JSON.parse(localStorage.getItem(G.World.Net.SAVE_KEY))||{}).souls";

let srv = server();
try {
  await sleep(600);
  const A = await browser(9391), B = await browser(9392);
  await A.open(); await B.open();

  check("局域网方式有账号入口", await A.ev("__game.titleItems.indexOf('账号') >= 0"));
  check("未登录标签", (await A.ev("G.World.Cloud.label()")) === "云存档未登录");
  check("未登录不发同步", await A.ev("(G.World.Cloud.note(), !G.World.Cloud.dirty)"));

  /* 登录界面 */
  await A.ev("__game.cursor = __game.titleItems.indexOf('账号'); __game.input.interactPress = true; 1");
  check("打开登录框", await until(() => A.ev("!!document.querySelector('input[type=password]')")));
  await A.ev("document.querySelector('input[type=password]').dispatchEvent(new KeyboardEvent('keydown',{key:'j',bubbles:true})); 1");
  check("打字不触发游戏按键", await A.ev("!__game.input.attackPress"));
  await A.ev("document.querySelector('input[type=text]').value = '<img src=x onerror=window.pwn=1>'; document.querySelector('input[type=password]').value='secret12'; [...document.querySelectorAll('button')].find(b=>b.textContent==='注册').click(); 1");
  await until(() => A.ev("/用户名要/.test(document.body.innerText)"));
  check("错误提示不执行输入内容", await A.ev("!window.pwn && !document.querySelector('img')"));
  await A.ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='返回').click(); 1");
  check("返回后关闭", await A.ev("!document.querySelector('input') && __game.mode === 'title'"));
  const t0 = await A.ev("__game.time"); await sleep(500);
  check("开关账号框后主循环还在跑", (await A.ev("__game.time")) > t0);

  /* 首次上传和第二台设备拉取 */
  await A.ev(SEED("mage", 500));
  check("注册成功", (await A.ev(login("register", "云端甲", "secret-pass-1"))) === "");
  check("注册后自动上传本地存档", await until(() => A.ev("G.World.Cloud.status === 'idle' && G.World.Cloud.state.rev === 1")), await A.ev("G.World.Cloud.status"));
  check("密码没有存到本地", !(await A.ev("JSON.stringify(localStorage)")).includes("secret-pass-1"));
  check("第二台设备登录", (await B.ev(login("login", "云端甲", "secret-pass-1"))) === "");
  check("空设备自动拉到存档", await until(async () => (await B.ev(souls)) === 500), await B.ev(souls));
  check("标题出现继续", await B.ev("__game.titleItems[0] === '继续'"));

  /* 进度同步 */
  await A.ev(SEED("mage", 900) + "; G.World.Cloud.flush(); 1");
  check("改动自动上传", await until(() => A.ev("G.World.Cloud.state.rev === 2 && !G.World.Cloud.dirty")), await A.ev("JSON.stringify([G.World.Cloud.state.rev,G.World.Cloud.dirty,G.World.Cloud.wait,G.World.Cloud.busy,G.World.Cloud.status,__game.time,document.visibilityState])"));
  await B.open();
  check("重开页面自动拉最新", await until(async () => (await B.ev(souls)) === 900), await B.ev(souls));
  check("重开后保持登录", await B.ev("G.World.Cloud.signedIn()"));

  /* 冲突 */
  await A.ev(SEED("mage", 1111) + "; G.World.Cloud.flush(); 1");
  await until(() => A.ev("G.World.Cloud.state.rev === 3"));
  await B.ev(SEED("mage", 2222) + "; G.World.Cloud.flush(); 1");
  check("两边都改弹冲突", await until(() => B.ev("!!G.World.Cloud.conflict && /两边的存档/.test(document.body.innerText)")), await B.ev("G.World.Cloud.status"));
  check("冲突时本地没被动", (await B.ev(souls)) === 2222);
  await B.ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='用云端').click(); 1");
  check("选云端后换档", await until(async () => (await B.ev(souls)) === 1111), await B.ev(souls));
  check("被换掉的留了备份", (await B.ev("JSON.parse(JSON.parse(localStorage.getItem('emberfall.cloud.bak')).active).souls")) === 2222);
  await B.ev(SEED("mage", 3333) + "; G.World.Cloud.flush(); 1");
  await until(() => B.ev("G.World.Cloud.state.rev === 4"));
  await A.ev(SEED("mage", 4444) + "; G.World.Cloud.flush(); 1");
  await until(() => A.ev("!!G.World.Cloud.conflict"));
  await A.ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='用这台设备').click(); 1");
  check("选本机后覆盖云端", await until(() => A.ev("G.World.Cloud.state.rev === 5 && !G.World.Cloud.conflict")), await A.ev("G.World.Cloud.state.rev"));
  await B.open();
  check("另一边拿到选定的版本", await until(async () => (await B.ev(souls)) === 4444), await B.ev(souls));

  /* 断线 */
  srv.kill();
  await sleep(400);
  await A.ev(SEED("mage", 5555) + "; G.World.Cloud.flush(); 1");
  check("断线显示离线", await until(() => A.ev("G.World.Cloud.status === 'offline'")), await A.ev("G.World.Cloud.status"));
  check("断线本地进度还在", (await A.ev(souls)) === 5555);
  srv = server();
  await sleep(600);
  await A.ev("G.World.Cloud.flush(); 1");
  check("恢复后补传", await until(() => A.ev("G.World.Cloud.status === 'idle' && !G.World.Cloud.dirty")), await A.ev("G.World.Cloud.status"));

  /* 退出 */
  await A.ev("G.World.Cloud.logout(__game)");
  check("退出后本地存档保留", (await A.ev(souls)) === 5555);
  check("退出后令牌清掉", !(await A.ev("localStorage.getItem('emberfall.cloud.v1')")));
  check("服务器也作废", await A.ev("G.World.Cloud.state === null"));
  await A.open();
  check("重开页面还是未登录", (await A.ev("G.World.Cloud.label()")) === "云存档未登录");
} catch (err) {
  failed++;
  console.log("FAIL 测试中断 -> " + err.message);
} finally {
  procs.forEach((c) => c.kill());
  srv.kill();
  await sleep(300);
  rmSync(data, { recursive: true, force: true });
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
}
