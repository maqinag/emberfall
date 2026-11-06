// 联机端到端测试：起真实服务器，开两个独立的无头 Chrome，走完整的联机流程
// 用法：node game/tests/coop.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = 5199;
const URL_ = "http://localhost:" + PORT + "/";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;

function check(name, ok, detail) {
  if (ok) { passed++; console.log("ok   " + name + (process.env.SHOW_INFO && detail !== undefined ? "  -> " + detail : "")); } else { failed++; console.log("FAIL " + name + "  -> " + JSON.stringify(detail)); }
}

async function browser(port) {
  const dir = mkdtempSync(path.join(tmpdir(), "coop-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + dir, "--window-size=1280,720",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json(); } catch { /* Chrome 还没起来 */ }
  }
  if (!target) throw new Error("chrome did not start on " + port);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pend = new Map(), errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
    if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  // 页面跳转时上下文被销毁，evaluate 可能永远不回，超时当作“这次没拿到”
  const send = (method, params = {}) => new Promise((r) => {
    const i = ++id;
    pend.set(i, r);
    setTimeout(() => { if (pend.delete(i)) r({}); }, 8000);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Page.navigate", { url: URL_ });
  const ev = async (js) => {
    const r = await send("Runtime.evaluate", { expression: js, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) {
      const why = r.result.exceptionDetails.exception?.description || "";
      // 跳转途中新页面脚本还没跑完，等下一轮
      if (why.indexOf("is not defined") >= 0 || why.indexOf("of undefined") >= 0) return undefined;
      throw new Error(js.slice(0, 60) + " :: " + why);
    }
    return r.result?.result?.value;
  };
  // 素材烘焙耗时随机器负载变化，固定等待在忙的时候不够
  for (let i = 0; i < 200; i++) {
    const r = await send("Runtime.evaluate", { expression: "typeof __game", returnByValue: true });
    if (r.result?.result?.value === "object") break;
    await sleep(100);
  }
  const shot = async (file) => {
    const r = await send("Page.captureScreenshot", { format: "png" });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(file, Buffer.from(r.result.data, "base64"));
  };
  const nav = async (url) => {
    await send("Page.navigate", { url });
    await sleep(400);
    for (let i = 0; i < 200; i++) {
      const r = await send("Runtime.evaluate", { expression: "typeof __game", returnByValue: true });
      if (r.result?.result?.value === "object") break;
      await sleep(100);
    }
  };
  return { ev, nav, shot, errors, stop() { ws.close(); proc.kill(); setTimeout(() => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome 退出慢时留给系统清理 */ } }, 1500); } };
}

async function until(fn, ms = 6000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v || Date.now() > end) return v;
    await sleep(60);
  }
}

const server = spawn(process.execPath, [path.join(here, "..", "server", "lan.mjs")], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
await sleep(500);
const A = await browser(9341), B = await browser(9342);

try {
  /* 服务器安全边界 */
  const raw = async (p) => (await fetch("http://localhost:" + PORT + p)).status;
  check("静态文件可访问", (await raw("/js/world/net.js")) === 200);
  check("服务器脚本不外露", (await raw("/server/lan.mjs")) === 403);
  check("不能跳出游戏目录", (await raw("/..%2f..%2fCLAUDE.md")) === 403);
  const bad = await new Promise((r) => { const w = new WebSocket("ws://localhost:" + PORT + "/nope"); w.onerror = () => r(true); w.onopen = () => r(false); });
  check("非 /ws 路径拒绝升级", bad);

  /* 入口：只有通关第一幕后在营地才能联机 */
  const camp = (who, hero, setup = "") => who.ev("(function(){var g=__game,W=G.World;if(g.run)W.Run.exit(g);W.Net.close();g.newGame('" + hero + "');g.mode='play';g.enter('gate',[4,12]);W.Run.unlockCamp(g);" + setup + "return 1})()");
  const queue = (who, run) => who.ev("G.World.Net.queue(__game, '" + run + "'); 1");
  const unqueue = (who) => who.ev("G.World.Net.unqueue(__game); __game.mode = 'play'; 1");
  // A 先排队，所以 A 是房主
  const match = async (run) => {
    await queue(A, run);
    await until(() => A.ev("__game.mode === 'queue'"));
    await until(() => A.ev("(G.World.Net.queues['" + run + "'] || 0) >= 1 || G.World.Net.peer"));
    await queue(B, run);
  };
  check("房主页面识别到局域网", await until(() => A.ev("G.World.Net.lan")));
  check("服务器方式下素材全部加载", await until(() => A.ev("(function(){var s=G.World.ArtPack.stats();return s.waiting===0&&s.failed===0&&s.loaded===s.total})()"), 20000), JSON.stringify(await A.ev("G.World.ArtPack.stats()")));
  check("标题没有联机入口", await A.ev("__game.refreshTitle(); __game.titleItems.join().indexOf('联机') < 0"));
  await A.ev("(function(){var g=__game,W=G.World;g.newGame('vanguard');g.mode='play';g.enter('gate',[4,12]);W.Net.queue(g,'arena');return 1})()");
  check("没通关不能匹配", await A.ev("__game.mode === 'play' && !G.World.Net.want && !G.World.Hall.joined"));
  check("没有同火石", await A.ev("Object.keys(G.World.ROOMS).every(function(id){return G.World.ROOMS[id].objects.every(function(o){return o.kind!=='netstone'})})"));
  /* 大厅：三个真实浏览器 */
  await camp(A, "vanguard");
  check("通关后进营地自动上线", await until(() => A.ev("G.World.Net.id > 0 && G.World.Hall.joined")));
  check("队友页面识别到局域网", await until(() => B.ev("G.World.Net.lan")));
  await camp(B, "ranger");
  await until(() => B.ev("G.World.Net.id > 0"));
  const D = await browser(9345);
  try {
    await until(() => D.ev("G.World.Net.lan"));
    await camp(D, "mage");
    const sees = (who, n) => until(() => who.ev("G.World.Hall.count() === " + n), 8000);
    check("三人互相看见 A", await sees(A, 2), await A.ev("G.World.Hall.count()"));
    check("三人互相看见 B", await sees(B, 2));
    check("三人互相看见 D", await sees(D, 2));
    check("看到别人的英雄", await A.ev("Object.values(G.World.Hall.others).map(function(o){return o.id}).sort().join() === 'mage,ranger'"));
    await D.ev("__game.player.x = 900; 1");
    check("看到别人走动", await until(() => A.ev("Object.values(G.World.Hall.others).some(function(o){return o.id==='mage' && Math.abs(o.x-900)<60})")));
    await A.shot("coop-hall.png");
    await D.ev("__game.enter('moss_mouth',[5,17]); __game.mode='play'; 1");
    check("离开营地别人看不到", await sees(A, 1));
    await D.ev("__game.enter('camp',[22,12]); __game.mode='play'; 1");
    check("回到营地又看到", await sees(A, 2));

    /* 非法消息不能让服务器出事 */
    await D.ev("(function(){var N=G.World.Net;G.World.Hall.sendT=99;N.ws.send('not json');N.ws.send('[1,2]');N.ws.send('null');N.send({t:'queue',run:'nope'});N.send({t:'queue'});N.send({t:'hall',name:'x'.repeat(500),hero:'evil',x:'a',y:null,ts:{}});return 1})()");
    check("超长名字被截断", await until(() => A.ev("Object.values(G.World.Hall.others).some(function(o){return (o.netName||'').length===16})")));
    await D.ev("G.World.Hall.sendT = 0; 1");
    check("未知挑战不进队列", await D.ev("Object.keys(G.World.Net.queues).length === 0"));
    check("服务器还活着", (await raw("/js/world/net.js")) === 200);

    /* 聊天 */
    const heard = (who, js) => until(() => who.ev("(function(){var l=G.World.Chat.log,e=l[l.length-1];return !!e&&(" + js + ")})()"));
    const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    check("聊天可用", await A.ev("G.World.Chat.ready(__game)"));
    await A.ev("G.World.Chat.say(__game, '你好') ; 1");
    check("大厅 B 收到文字", await heard(B, "e.text==='你好'"));
    check("大厅 D 收到文字", await heard(D, "e.text==='你好'"));
    check("气泡挂在说话的人身上", await B.ev("(function(){var C=G.World.Chat,k=Object.keys(C.bubbles)[0];return !!C.actor(__game,+k)})()"));
    await B.ev("G.World.Chat.emote(__game, 8); 1");
    check("收到表情", await heard(A, "e.emo===8"));
    await D.ev("G.World.Chat.image(__game, '" + PNG + "'); 1");
    check("收到图片并解码", await heard(A, "!!e.img && e.img.naturalWidth===1"));
    const logN = () => A.ev("G.World.Chat.log.length");
    await sleep(1100);
    let n0 = await logN();
    await D.ev("(function(){var N=G.World.Net;N.send({t:'chat',img:'data:image/svg+xml;base64,PHN2Zz4='});N.send({t:'chat',img:'data:image/png;base64,####'});N.send({t:'chat',img:'data:image/png;base64,'+'A'.repeat(200000)});N.send({t:'chat',emo:99});N.send({t:'chat',emo:1.5});N.send({t:'chat',text:'   '});return 1})()");
    await sleep(500);
    check("服务器拦住非法图片和表情", (await logN()) === n0, await logN());
    await D.ev("G.World.Net.send({t:'chat',text:'冒充',id:999,name:'管理员'}); 1");
    check("名字不能冒充", await heard(A, "e.text==='冒充' && e.name!=='管理员' && e.key!==999"));
    n0 = await logN();
    await D.ev("(function(){var N=G.World.Net;N.send({t:'chat',text:'一'});N.send({t:'chat',text:'二'});N.send({t:'chat',text:'三'});return 1})()");
    await sleep(500);
    check("服务器限频", (await logN()) === n0, (await logN()) - n0);
    await sleep(1100);
    await D.ev("G.World.Net.send({t:'chat',text:'<img src=x onerror=window.__xss=1>'}); 1");
    check("标签只当文字", await heard(A, "e.text.indexOf('<img')===0") && await A.ev("!window.__xss && !document.querySelector('img[src=x]')"));
    await sleep(1100);
    await D.ev("G.World.Net.send({t:'chat',text:'字'.repeat(500)}); 1");
    check("超长文字被截断", await heard(A, "e.text.length===120"));
    await A.shot("coop-chat.png");

    /* 匹配 */
    await queue(A, "arena");
    check("别人看到排队人数", await until(() => B.ev("G.World.Net.queues.arena === 1")));
    await queue(B, "rush");
    await sleep(500);
    check("不同挑战不配对", await A.ev("__game.mode === 'queue' && !G.World.Net.peer") && await B.ev("__game.mode === 'queue' && !G.World.Net.peer"));
    await A.shot("coop-queue.png");
    await unqueue(A); await unqueue(B);
    await queue(A, "arena");
    await until(() => D.ev("G.World.Net.queues.arena === 1"));
    await unqueue(A);
    await until(() => D.ev("!G.World.Net.queues.arena"));
    await queue(B, "arena");
    await sleep(500);
    check("取消后不会被配上", await B.ev("__game.mode === 'queue' && !G.World.Net.peer") && await A.ev("__game.mode === 'play' && !G.World.Net.peer"));
    await unqueue(B);
    await queue(A, "arena");
    await until(() => B.ev("G.World.Net.queues.arena === 1"));
    await A.ev("G.World.Net.close(); __game.mode = 'play'; 1");
    await until(() => B.ev("!G.World.Net.queues.arena"));
    await queue(B, "arena");
    await sleep(500);
    check("排队掉线不会被配上", await B.ev("__game.mode === 'queue' && !G.World.Net.peer"));
    await unqueue(B);
    check("掉线后自动重连", await until(() => A.ev("G.World.Net.id > 0 && G.World.Hall.joined"), 8000));

    await match("corridor1");
    check("先排队的是房主", (await until(() => A.ev("G.World.Net.role"))) === "host");
    check("后排队的是队友", (await until(() => B.ev("G.World.Net.role"))) === "guest");
    check("房主看到队友的角色", await until(() => A.ev("G.World.Net.peerHero === 'ranger'")));
    check("第三人留在大厅", await until(() => D.ev("G.World.Hall.count() === 0 && __game.mode === 'play' && !G.World.Net.peer")));
    await sleep(1100);
    await until(() => A.ev("__game.coop"));
    await until(() => B.ev("__game.coop"));
    const dLog = await D.ev("G.World.Chat.log.length");
    await A.ev("G.World.Chat.say(__game, '队友看得到'); 1");
    check("对局消息发给队友", await heard(B, "e.text==='队友看得到'"));
    await sleep(300);
    check("第三人收不到对局消息", (await D.ev("G.World.Chat.log.length")) === dLog);
    check("气泡挂在队友身上", await B.ev("!!G.World.Chat.actor(__game, Object.keys(G.World.Chat.bubbles).filter(function(k){return k!=='me'})[0])"));
    check("第三人页面没有报错", D.errors.length === 0, D.errors.slice(0, 3));
  } finally { D.stop(); } // 软件渲染的 Chrome 同时开太多会慢

  /* 开局 */
  check("房主进入副本", await until(() => A.ev("__game.run && __game.room.id === 'rift_a'")));
  check("队友同步进入", await until(() => B.ev("__game.run && __game.room.id === 'rift_a'")));
  check("队友是非权威端", await B.ev("__game.netGuest === true && __game.coop === true"));
  await A.ev("__game.player.iframe = 999; 1");
  await B.ev("__game.player.iframe = 999; 1");

  /* 同步 */
  await A.ev("__game.player.x = 400; 1");
  check("队友看到房主移动", await until(() => B.ev("Math.abs(__game.ghost.x - 400) < 80")));
  await B.ev("__game.player.x = 900; 1");
  check("房主看到队友移动", await until(() => A.ev("Math.abs(__game.ghost.x - 900) < 80")));
  check("敌人刷出", await until(() => A.ev("__game.foes.filter(function(e){return !e.dead}).length >= 2")));
  check("敌人同步到队友", await until(() => B.ev("__game.foes.length >= 2 && __game.foes[0].remote === true")));

  /* 技能同步 */
  await A.ev("window.__fx=0;(function(){var S=G.World.Skills,o=S.show;S.show=function(){window.__fx++;return o.apply(this,arguments)}})();1");
  await B.ev("(function(){var g=__game,p=g.player;p.level=9;p.skills=['smoke',null];p.ember=100;G.World.Skills.cast(p,g,0);return 1})()");
  check("对方看得到技能特效", await until(() => A.ev("window.__fx > 0")));
  await B.ev("(function(){var g=__game;g.chillFoe(g.foes[0],3,0);return 1})()");
  check("客机的减速在房主生效", await until(() => A.ev("__game.foes.some(function(e){return e.chillT>0})")));
  check("房主的减速同步回客机", await until(() => B.ev("__game.foes.some(function(e){return e.freeze>0})")));
  check("延迟数字有值", await until(() => B.ev("G.World.Net.rtt > 0")));

  /* 人为加 80±15ms 单程延迟，保持发送顺序，看队友走路是否连续 */
  const lag = "(function(){var s=WebSocket.prototype.send,last=0;window.__send=s;WebSocket.prototype.send=function(d){var w=this,at=Math.max(last,performance.now()+65+Math.random()*30);last=at;setTimeout(function(){if(w.readyState===1)s.call(w,d)},at-performance.now())};return 1})()";
  await A.ev(lag); await B.ev(lag);
  await sleep(700);
  await A.ev("(function(){var g=__game;g.player.x=200;g.input.right=true;return 1})()");
  await sleep(300);
  await B.ev("window.__walk=[];(function f(){window.__walk.push(__game.ghost.x);if(window.__walk.length<100)requestAnimationFrame(f)})();1");
  await until(() => B.ev("window.__walk.length >= 100"));
  await A.ev("__game.input.right=false;1");
  const walk = await B.ev("JSON.stringify(window.__walk)").then(JSON.parse);
  const steps = walk.slice(1).map((v, i) => Math.abs(v - walk[i]));
  const stalls = steps.filter((s) => s < 0.2).length;
  check("80ms 延迟下队友走路连续", walk[99] - walk[0] > 120 && Math.max(...steps) < 40 && stalls < 5, "总位移 " + Math.round(walk[99] - walk[0]) + " 最大步长 " + Math.max(...steps).toFixed(1) + " 停顿帧 " + stalls);
  check("延迟数字反映网络", await until(() => B.ev("G.World.Net.rtt > 100")), await B.ev("Math.round(G.World.Net.rtt)"));
  await A.ev("WebSocket.prototype.send=window.__send;1"); await B.ev("WebSocket.prototype.send=window.__send;1");
  await sleep(300);
  check("联机敌人血量翻倍", await A.ev("(function(){var e=__game.foes[0];return e.maxHp >= G.World.TUNE.FOES[e.key].hp * 1.5})()"));

  /* 队友打敌人，房主结算 */
  const before = await A.ev("__game.foes[0].hp");
  const fid = await A.ev("__game.foes[0].netId");
  await B.ev("(function(){var g=__game,e=g.foes.filter(function(f){return f.netId===" + fid + "})[0];e.damage(7,1,g);return 1})()");
  check("队友的攻击在房主扣血", await until(() => A.ev("__game.foes[0].hp < " + before)));
  check("血量同步回队友", await until(() => B.ev("(function(){var e=__game.foes.filter(function(f){return f.netId===" + fid + "})[0];return e && e.hp < " + before + "})()")));

  /* 敌人打队友：判定在队友本地 */
  await B.ev("__game.player.iframe = 0; window.__hp = __game.player.hp; 1");
  await A.ev("(function(){var g=__game,e=g.foes[0];e.state='act';e.atkDir=1;e.unblock=false;g.ghost.hitCd=0;g.ghost.takeHit(30,e.x,g,e);return 1})()");
  check("房主敌人能打到队友", await until(() => B.ev("__game.player.hp < window.__hp")));
  await B.ev("__game.player.iframe = 999; 1");

  /* 清层、祝福同步 */
  await A.ev("window.__clear = setInterval(function(){var g=__game;if(g.mode==='play')g.foes.slice().forEach(function(f){if(!f.dead)f.damage(9e9,1,g)})},100); 1");
  check("房主进入祝福", await until(() => A.ev("__game.mode === 'boon'"), 12000));
  check("队友也选祝福", await until(() => B.ev("__game.mode === 'boon'")));
  await A.ev("G.World.Run.takeBoon(__game, __game.boonList[0]); 1");
  await sleep(300);
  check("等队友选完才进下一层", await A.ev("__game.run.floor === 1"));
  await B.ev("G.World.Run.takeBoon(__game, __game.boonList[0]); 1");
  check("两人都选后进第 2 层", await until(() => A.ev("__game.run.floor === 2")));
  check("队友同步到第 2 层", await until(() => B.ev("__game.run.floor === 2 && __game.room.id === 'rift_b'")));

  /* 倒地与救援 */
  await A.ev("clearInterval(window.__clear); 1");
  await B.ev("var g=__game;g.player.iframe=0;g.player.takeHit(9e9,g.player.x+1,g,null);1");
  check("队友倒地不算失败", await until(() => A.ev("__game.ghost.downed === true && __game.mode === 'play'")));
  check("队友本地没有结算", await B.ev("__game.player.downed === true && __game.mode === 'play'"));
  await A.ev("window.__follow = setInterval(function(){var g=__game;g.player.x=g.ghost.x;g.player.y=g.ghost.y;g.player.iframe=999},60); 1");
  await sleep(200);
  await A.shot("coop-revive.png");
  check("队友被救起", await until(() => B.ev("__game.player.downed === false && __game.player.hp > 0"), 5000));
  await A.ev("clearInterval(window.__follow); 1");
  await B.ev("__game.player.iframe = 999; 1");

  /* 打通 */
  await A.ev("window.__clear = setInterval(function(){var g=__game;if(g.mode==='boon')G.World.Run.takeBoon(g,g.boonList[0]);if(g.mode==='play')g.foes.slice().forEach(function(f){if(!f.dead)f.damage(9e9,1,g)});g.player.iframe=999},100); 1");
  await B.ev("window.__pick = setInterval(function(){var g=__game;if(g.mode==='boon')G.World.Run.takeBoon(g,g.boonList[0]);g.player.iframe=999},100); 1");
  check("首领同步到队友", await until(() => B.ev("!!__game.boss || __game.mode === 'runend'"), 20000));
  check("房主打完结算", await until(() => A.ev("__game.mode === 'runend' && __game.result.win"), 20000));
  check("队友同时结算", await until(() => B.ev("__game.mode === 'runend' && __game.result.win")));
  await A.ev("clearInterval(window.__clear); 1");
  await B.ev("clearInterval(window.__pick); 1");
  await A.ev("__game.input.interactPress = true; 1");
  await B.ev("__game.input.interactPress = true; 1");
  check("打完房主回到营地", await until(() => A.ev("__game.room.id === 'camp' && __game.mode === 'play' && !__game.coop")));
  check("打完队友回到营地", await until(() => B.ev("__game.room.id === 'camp' && __game.mode === 'play' && !__game.coop")));

  /* 掉线 */
  await sleep(300);
  await match("arena");
  await until(() => B.ev("!!__game.run"));
  await B.ev("G.World.Net.close(); 1");
  check("队友掉线后房主继续", await until(() => A.ev("__game.ghost === null && __game.mode === 'play' && !!__game.run")));
  await A.ev("__game.player.iframe = 0; __game.player.takeHit(9e9, __game.player.x + 1, __game, null); 1");
  check("只剩一人倒地就结算", await until(() => A.ev("__game.mode === 'runend'")));

  /* 用自己的角色，奖励写回存档 */
  await A.ev("__game.input.interactPress = true; 1");
  await until(() => A.ev("__game.room.id === 'camp' && __game.mode === 'play'"));
  await camp(A, "mage", "g.player.souls=777;g.player.up.atk=2;g.player.recalc();W.Quests.start(g,'together');");
  await until(() => A.ev("G.World.Net.id > 0"));
  await camp(B, "ranger", "g.player.souls=100;g.writeSave();");
  await until(() => B.ev("G.World.Net.id > 0"));
  await match("corridor1");
  check("匹配用存档角色", await until(() => A.ev("G.World.Net.peerHero === 'ranger' && G.World.Net.hero === 'mage'")));
  check("房主用存档角色开局", await until(() => A.ev("__game.coop === true && __game.player.id === 'mage' && __game.player.up.atk === 2")));
  check("队友用存档角色开局", await until(() => B.ev("__game.coop === true && __game.player.id === 'ranger' && !!__game.run")));
  await A.ev("window.__clear = setInterval(function(){var g=__game;if(g.mode==='boon')G.World.Run.takeBoon(g,g.boonList[0]);if(g.mode==='play')g.foes.slice().forEach(function(f){if(!f.dead)f.damage(9e9,1,g)});g.player.iframe=999},100); 1");
  await B.ev("window.__pick = setInterval(function(){var g=__game;if(g.mode==='boon')G.World.Run.takeBoon(g,g.boonList[0]);g.player.iframe=999},100); 1");
  check("存档角色打完副本", await until(() => A.ev("__game.mode === 'runend' && __game.result.win"), 25000));
  check("队友结算", await until(() => B.ev("__game.mode === 'runend' && __game.result.win")));
  await A.ev("clearInterval(window.__clear); 1");
  await B.ev("clearInterval(window.__pick); 1");
  check("房主拿到通关奖励", await A.ev("__game.player.souls >= 777 + 800 && __game.flags.run_corridor1 === true"), await A.ev("__game.player.souls"));
  check("队友拿到通关奖励和击杀龙魂", await B.ev("__game.player.souls > 100 + 800 && __game.flags.run_corridor1 === true"), await B.ev("__game.player.souls"));
  await A.ev("__game.input.interactPress = true; 1");
  await B.ev("__game.input.interactPress = true; 1");
  check("房主回到营地", await until(() => A.ev("__game.room.id === 'camp' && !__game.coop && __game.player.boons.length === 0 && __game.mode === 'play'")));
  check("队友回到营地", await until(() => B.ev("__game.room.id === 'camp' && !__game.coop && __game.mode === 'play'")));
  check("联机通关计入任务", await A.ev("G.World.Quests.ready(__game, 'together')"));
  const saved = (who) => who.ev("JSON.parse(localStorage.getItem('emberfall.rpg.v1'))");
  const sa = await saved(A), sb = await saved(B);
  check("房主存档写入奖励", sa.hero === "mage" && sa.souls >= 1577 && sa.flags.run_corridor1 && sa.up.atk === 2, sa.souls);
  check("队友存档写入奖励", sb.hero === "ranger" && sb.souls > 900 && sb.flags.run_corridor1, sb.souls);

  /* 中途放弃：角色保留，队友被结算 */
  await A.ev("window.__s0 = __game.player.souls; 1");
  await match("arena");
  await until(() => B.ev("!!__game.run"));
  await A.ev("__game.player.iframe = 999; __game.mode = 'pause'; __game.cursor = 4; __game.input.interactPress = true; 1");
  check("放弃后回营地，龙魂保留", await until(() => A.ev("__game.room.id === 'camp' && __game.player.id === 'mage' && __game.player.souls >= window.__s0 && !__game.coop")));
  check("房主退出后队友被结算", await until(() => B.ev("__game.mode === 'runend'")));

  /* 决斗 */
  await B.ev("__game.input.interactPress = true; 1");
  await until(() => B.ev("__game.mode === 'play' && !__game.coop"));
  await A.ev("(function(){var g=__game;g.player.pets={fox:1};g.player.pet='fox';window.__maxHp=g.player.maxHp;window.__s1=g.player.souls;return 1})()");
  await match("duel");
  check("房主进入决斗", await until(() => A.ev("!!__game.duel && __game.room.id === 'rift_c'")));
  check("对手同步进入", await until(() => B.ev("!!__game.duel && __game.room.id === 'rift_c'")));
  check("双方血量统一", await A.ev("Math.round(__game.player.maxHp) === G.World.TUNE.DUEL.hp") && await B.ev("Math.round(__game.player.maxHp) === G.World.TUNE.DUEL.hp"));
  check("决斗不能喝药", await A.ev("__game.player.flasks === 0"));
  check("决斗里灯灵同步给对手看", await until(() => B.ev("__game.ghost.pet === 'fox'")));
  await A.shot("duel-count.png");
  const swing = "(function(){var g=__game,h=g.ghost;g.hitArea(h.x-30,h.y-80,60,80,g.player.power(),1,false);return 1})()";
  await A.ev("window.__c0 = __game.duel.count; " + swing);
  await sleep(250);
  check("倒计时内打不到人", await B.ev("__game.player.hp === __game.player.maxHp"));
  await until(() => A.ev("__game.duel.count <= 0") , 5000);
  await until(() => B.ev("__game.duel.count <= 0"), 5000);
  await B.ev("__game.player.iframe = 0; 1");
  await A.ev(swing);
  check("攻击在对手本地扣血", await until(() => B.ev("__game.player.hp < __game.player.maxHp")));
  check("伤害用统一基数", await B.ev("Math.abs(__game.player.maxHp - __game.player.hp - G.World.TUNE.DUEL.base) < 1"), await B.ev("__game.player.maxHp - __game.player.hp"));
  await B.ev("(function(){var p=__game.player;p.iframe=0;p.guardT=1;p.guard=true;p.perfectT=9;p.flip=-1;window.__hp=p.hp;__game.input.special=true;return 1})()");
  await A.ev("window.__keep = setInterval(function(){}, 1000); __game.player.stun = 0; " + swing);
  check("完美格挡弹反攻击者", await until(() => A.ev("__game.player.stun > 0.3"), 3000), await A.ev("__game.player.stun"));
  check("弹反不掉血", await B.ev("__game.player.hp === window.__hp"));
  await B.ev("__game.input.special = false; 1");
  await A.shot("duel-fight.png");
  await B.ev("var g=__game;g.player.iframe=0;g.player.takeHit(9e9,g.player.x+1,g,null);1");
  check("第一局比分同步", await until(() => A.ev("__game.duel.me === 1 && __game.duel.round === 2")));
  check("败方也记比分", await B.ev("__game.duel.them === 1 && __game.duel.round === 2 && __game.player.hp === __game.player.maxHp"));
  await until(() => B.ev("__game.duel.count <= 0"), 5000);
  await B.ev("var g=__game;g.player.iframe=0;g.player.takeHit(9e9,g.player.x+1,g,null);1");
  check("两胜结束", await until(() => A.ev("__game.mode === 'runend' && __game.result.win && __game.result.duel")));
  check("败方结算", await until(() => B.ev("__game.mode === 'runend' && !__game.result.win")));
  check("胜者拿奖励和记录", await A.ev("__game.player.souls === window.__s1 + G.World.TUNE.DUEL.reward && __game.flags.duel_wins === 1"));
  await A.ev("__game.input.interactPress = true; 1");
  await B.ev("__game.input.interactPress = true; 1");
  check("决斗结束回营地，血量恢复", await until(() => A.ev("__game.room.id === 'camp' && !__game.duel && !__game.coop && __game.player.maxHp === window.__maxHp")));
  await until(() => B.ev("__game.room.id === 'camp'"));
  await match("duel");
  await until(() => B.ev("!!__game.duel"));
  await B.ev("G.World.Run.exit(__game); 1");
  check("对手掉线算你赢", await until(() => A.ev("__game.mode === 'runend' && __game.result.win && __game.result.duel")));

  check("房主页面没有报错", A.errors.length === 0, A.errors.slice(0, 3));
  check("队友页面没有报错", B.errors.length === 0, B.errors.slice(0, 3));
  A.stop(); B.stop(); // 三个软件渲染的 Chrome 同时跑太慢

  /* 存档迁移：双击打开的文件页面把存档带到 localhost */
  const C = await browser(9343);
  try {
    const file = pathToFileURL(path.join(here, "..", "index.html")).href;
    await C.nav(file + "?local");
    await C.ev("localStorage.setItem('emberfall.rpg.v1', JSON.stringify({hero:'mage',fire:{room:'gate',at:[4,12]},souls:4321,level:9,up:{hp:1,atk:2,stam:0},flags:{act1_done:true},savedAt:1000})); localStorage.setItem(G.World.Settings.KEY, JSON.stringify({master:0.3})); 1");
    await C.nav(file + "?lan=" + PORT);
    check("文件页面自动跳到服务器", await until(() => C.ev("location.protocol === 'http:' && !!window.__game && location.hash === ''"), 25000), await C.ev("location.href"));
    check("老存档搬过来了", await until(() => C.ev("(function(){var s=__game.save;return !!s&&s.souls===4321&&s.flags.act1_done===true})()")));
    check("设置也搬过来了", await C.ev("G.World.Settings.data.master === 0.3"));
    await C.ev("__game.cursor = 0; __game.input.interactPress = true; 1");
    check("服务器页面能继续这份存档", await until(() => C.ev("__game.mode === 'play' && __game.player.id === 'mage'")));
    await C.ev("__game.player.souls = 5000; __game.writeSave(); 1");
    await C.nav(file + "?local");
    check("文件页面旧存档还在", await C.ev("JSON.parse(localStorage.getItem('emberfall.rpg.v1')).souls === 4321"));
    await C.nav(file + "?lan=" + PORT);
    check("旧存档不覆盖新进度", await until(() => C.ev("location.protocol === 'http:' && !!__game.save && __game.save.souls === 5000"), 25000), await C.ev("__game.save && __game.save.souls"));
    const bogus = encodeURIComponent(JSON.stringify({ save: JSON.stringify({ hero: "nobody", savedAt: 9e15 }) }));
    await C.nav(URL_ + "#import=" + bogus);
    await sleep(300);
    await C.ev("location.reload(); 1");
    await sleep(400);
    await C.nav(URL_);
    check("非法存档被拒绝", await C.ev("__game.save.hero === 'mage'"));
  } finally { C.stop(); }
} catch (err) {
  failed++;
  console.log("FAIL 测试中断 -> " + err.message);
} finally {
  A.stop(); B.stop(); server.kill();
}

console.log("\n" + passed + " passed, " + failed + " failed");
setTimeout(() => process.exit(failed ? 1 : 0), 300);
