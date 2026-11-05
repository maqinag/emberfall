/* 裂隙的单人和匹配入口、大厅。单机页面里跑，真实联机在 coop.mjs */
window.__hallCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var N = W.Net, H = W.Hall, RP = W.Modes.runpick, ctx = document.querySelector("canvas").getContext("2d");

  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }
  function camp() {
    var p = arena("vanguard", "camp", [22, 12]);
    g.flags = { act1_done: true, fire_camp: true }; g.foes = [];
    return p;
  }
  function row(id) { return W.Run.list(g).concat(W.Run.extra(g)).map(function (r) { return r.id; }).indexOf(id); }
  function pickRun(id) { g.mode = "challenge"; g.cursor = row(id); press("interact"); }

  /* 同火石删掉了 */
  check("营地没有同火石", W.ROOMS.camp.objects.every(function (o) { return o.kind !== "netstone"; }));
  check("没有旧大厅", !W.Modes.netlobby);
  camp(); g.mode = "hub"; W.Modes.hub.draw(ctx, g);

  /* 选择页 */
  camp(); pickRun("corridor1");
  check("普通挑战先选方式", g.mode === "runpick" && g.pick.id === "corridor1", g.mode);
  W.Modes.runpick.draw(ctx, g);
  check("两种方式", RP.rows(g).map(function (r) { return r.id; }).join() === "solo,online");
  g.cursor = 0; press("interact"); tick(2);
  check("单人开局", !!g.run && g.mode === "play" && !g.coop, g.mode);
  W.Run.exit(g); g.mode = "play";

  camp(); pickRun("arena"); press("pause");
  check("Esc 回到列表原位", g.mode === "challenge" && g.cursor === row("arena"), g.cursor);
  camp(); pickRun("arena"); g.cursor = RP.rows(g).length; press("interact");
  check("返回项回列表", g.mode === "challenge", g.mode);

  /* 单机启动 */
  camp(); N.lan = false; pickRun("arena"); g.cursor = 1; press("interact");
  check("单机时联机不可用", g.mode === "runpick" && RP.rows(g)[1].off, g.mode);
  check("单机时排不了队", N.queue(g, "arena") === false);
  g.mode = "play";

  /* 决斗和烬渊 */
  camp(); pickRun("duel");
  check("决斗只有匹配", RP.rows(g).length === 1 && RP.rows(g)[0].id === "online", RP.rows(g).length);
  W.Modes.runpick.draw(ctx, g); g.mode = "play";
  camp(); g.flags.act2_done = true; g.flags.rift_keys = 2; g.flags.rift_seed = true; pickRun("rift"); tick(2);
  check("烬渊直接单人开", !!g.run && g.run.def.kind === "rift" && g.mode === "play", g.mode);
  W.Run.finish(g, false); W.Run.exit(g); g.mode = "play";
  camp(); g.flags.act2_done = false; pickRun("deep");
  check("没解锁的挑战进不去", g.mode === "challenge", g.mode);
  g.mode = "play";

  /* 排队条件和等待页（假服务器） */
  var sent = [], send = N.send, ws = N.ws, status = N.status, lan = N.lan;
  N.send = function (m) { sent.push(m); }; N.lan = true; N.status = "on"; N.ws = { readyState: 1, close: function () {} };
  camp(); g.flags = {};
  check("没通关不能排队", N.queue(g, "arena") === false);
  p = arena("vanguard", "ante", [8, 12]); g.flags = { act1_done: true };
  check("不在营地不能排队", N.queue(g, "arena") === false);
  var p = camp();
  check("排队发给服务器", N.queue(g, "arena") === true && sent[sent.length - 1].t === "queue" && sent[sent.length - 1].run === "arena");
  check("进入等待页", g.mode === "queue");
  N.queues = { arena: 2 }; W.Modes.queue.draw(ctx, g);
  tick(30);
  check("等待计时", N.waitT > 0.3, N.waitT);
  g.pickCursor = 3; press("pause");
  check("Esc 取消回列表", g.mode === "challenge" && g.cursor === 3 && sent[sent.length - 1].t === "unqueue" && !N.want, g.mode);
  N.queue(g, "duel"); W.Modes.queue.draw(ctx, g);
  N.queueLost(g, "和服务器断开了");
  check("排队断线回到游戏", g.mode === "play" && !N.want);

  /* 配对 */
  N.queue(g, "arena");
  N.on.match.call(N, g, { role: "guest", run: "arena", hero: "mage" });
  check("队友等开局", g.mode === "queue" && N.peer && N.peerHero === "mage");
  W.Modes.queue.draw(ctx, g);
  N.on.peer.call(N, g, {});
  check("开局前房主掉线回到游戏", g.mode === "play" && !N.peer && !N.role, g.mode);

  /* 大厅 */
  camp(); H.clear(); sent.length = 0;
  check("营地算大厅", H.active(g));
  H.sendT = 0; tick(1);
  check("发送位置", sent.some(function (m) { return m.t === "hall" && m.hero === "vanguard"; }));
  H.update({ id: 7, name: "阿火", hero: "mage", ts: performance.now(), x: 600, y: 576, vx: 0, vy: 0, flip: 1, air: false, onGround: true });
  check("收到别的玩家", H.count() === 1 && H.others[7].netName === "阿火");
  H.draw(ctx, g, 1);
  H.update({ id: 7, name: "阿火", hero: "ranger", ts: performance.now(), x: 620, y: 576, vx: 0, vy: 0, flip: 1, air: false, onGround: true });
  check("换英雄更新模型", H.others[7].id === "ranger");
  H.others[7].seen = performance.now() - 9000; H.draw(ctx, g, 1);
  check("太久没消息就消失", H.count() === 0);
  H.update({ id: 8, name: "", hero: "mage", ts: 1, x: 600, y: 576, vx: 0, vy: 0, flip: -1, air: false, onGround: true });
  N.on.gone.call(N, g, { id: 8 });
  check("离开的玩家消失", H.count() === 0);
  sent.length = 0; H.joined = true; g.enter("ante", [8, 12]); g.mode = "play"; tick(1);
  check("离开营地发 leave", sent.some(function (m) { return m.t === "leave"; }) && !H.joined);
  check("离开营地不算大厅", !H.active(g));
  camp(); g.flags = {};
  check("没通关不进大厅", !H.active(g));
  camp(); g.run = { def: W.TUNE.RUNS.arena };
  check("挑战里不进大厅", !H.active(g));
  g.run = null; g.coop = true;
  check("联机里不进大厅", !H.active(g));
  g.coop = false;

  N.send = send; N.ws = ws; N.status = status; N.lan = lan; N.role = null; N.peer = false; N.want = null; N.peerHero = null;
  g.mode = "play"; g.input = {}; g.flags = {}; g.pickCursor = 0;
};
