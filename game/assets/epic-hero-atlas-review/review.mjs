// 本地美术验证：真实 file:// 页面，独立浏览器档案；不触碰玩家存档。
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = join(dirname(fileURLToPath(import.meta.url)), "../../tests");
const root = join(here, "../..");
const profile = mkdtempSync(join(tmpdir(), "emberfall-art-"));
const chrome = spawn(process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=19580", "--user-data-dir=" + profile, "--window-size=1280,720", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, seq = 0, exit = 1;
const pending = new Map(), errors = [];
try {
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    await sleep(150);
    try { target = await (await fetch("http://127.0.0.1:19580/json/new?about:blank", { method: "PUT" })).json(); } catch {}
  }
  if (!target) throw Error("Chrome 没有启动");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(Error("CDP 超时: " + method)); }, 25000);
    pending.set(id, m => { clearTimeout(timer); resolve(m); });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const ev = async expression => {
    const m = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (m.result?.exceptionDetails) throw Error(m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text);
    return m.result?.result?.value;
  };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: pathToFileURL(join(root, "game/index.html")).href + "?local" });
  for (let i = 0; i < 300; i++) {
    if (await ev("!!window.__game && ['vanguard','ranger','mage','weapons'].every(function(id){return !!G.Sprites.artOf('hero_'+id)})")) break;
    await sleep(100);
  }
  const review = join(root, "game/assets/epic-hero-atlas-review");
  const variant = process.argv.includes("--second") ? 1 : 0;
  for (const [hero, skin] of (variant ? [["vanguard","sun"],["ranger","raven"],["mage","ember"]] : [["vanguard","ice"],["ranger","forest"],["mage","astral"]])) {
    const src = "data:image/png;base64," + readFileSync(join(review, `${hero}-${skin}-atlas.png`)).toString("base64");
    await ev(`G.HERO_ART.heroes[${JSON.stringify(hero)}].src=${JSON.stringify(src)}`);
  }
  await ev(`Promise.all(["vanguard","ranger","mage"].map(id => new Promise((resolve,reject) => G.HeroArt.load(id, art => { window.__reviewArt=window.__reviewArt||{};window.__reviewArt[id]=art;resolve() }, reject)))).then(() => { const original=G.Sprites.artOf;G.Sprites.artOf=function(id){ return window.__reviewArt[id.replace(/^hero_/, "")] || original(id); };return true; })`);
  const rows = [];

  rows.push({ name: "游戏页面无运行时异常", pass: errors.length === 0, info: errors.join("\n") });
  rows.forEach(r => console.log((r.pass ? "ok   " : "FAIL ") + r.name + (r.pass ? "" : " " + r.info)));
  console.log(`${rows.filter(r => r.pass).length} passed, ${rows.filter(r => !r.pass).length} failed`);
  const out = join(root, "game/assets/epic-hero-atlas-review"); mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `verification-${variant}.json`), JSON.stringify({ rows, errors }, null, 2));
  if (process.argv.includes("--preview")) {
    const preview = await ev(readFileSync(join(here, "hero-art-preview.js"), "utf8"));
    writeFileSync(join(out, `animation-contact-sheet-${variant}.png`), Buffer.from(preview.split(",")[1], "base64"));
    /* no standalone weapon preview */
    /* const weapons = await ev(readFileSync(join(here, "hero-weapon-preview.js"), "utf8"));
    writeFileSync(join(out, "weapons-in-game.png"), Buffer.from(weapons.split(",")[1], "base64"));
    for (const hero of ["vanguard", "ranger", "mage"]) {
      await ev(`(function(){var g=__game;g.newGame('${hero}');g.enter('gate',[7,12]);g.mode='play';g.player.iframe=999;g.toastT=0;g.areaT=0;g.input={};return 1})()`);
      await sleep(350);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(out, "in-game-" + hero + ".png"), Buffer.from(shot.result.data, "base64"));
    }
  */ }
  exit = rows.every(r => r.pass) ? 0 : 1;
} catch (err) { console.error(err); }
finally { ws?.close(); chrome.kill(); process.exit(exit); }
