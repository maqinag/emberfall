/* 烬渊、套装、余火 */
window.__riftCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var R = W.Rift, RN = W.Run, ST = W.Sets, PA = W.Para, C = W.TUNE.RIFT, p, i, e, ctx = document.querySelector("canvas").getContext("2d");

  function camp() {
    var q = arena("vanguard", "camp", [22, 12]);
    g.flags = { fire_camp: true, act1_done: true, elements: true, act2_done: true }; g.foes = []; q.gear = {}; q.bag = [];
    return q;
  }
  function start() { camp(); return RN.start(g, "rift"); }
  function step(n) { for (var j = 0; j < n; j++) { g.player.iframe = 9; tick(1); } }
  function kills(n) { for (var j = 0; j < n; j++) R.onKill(g, { elite: false }); }
  function piece(set, slot) { return { id: "s" + slot, slot: slot, rarity: 3, name: "x", set: set, stats: {} }; }

  /* 钥匙 */
  camp();
  check("通关发第一批钥匙", (R.grant(g), R.keys(g) === C.firstKeys), R.keys(g));
  R.grant(g);
  check("只发一次", R.keys(g) === C.firstKeys);
  g.flags.rift_keys = 0; g.flags.rift_seed = true;
  check("没钥匙开不了", RN.start(g, "rift") === false && !g.run);
  check("烬渊在挑战列表", RN.list(g).some(function (r) { return r.id === "rift" && !r.locked; }));
  g.flags.act2_done = false;
  check("没通关锁着", RN.list(g).filter(function (r) { return r.id === "rift"; })[0].locked);

  /* 进程 */
  start();
  check("开局扣钥匙", R.keys(g) === C.firstKeys - 1, R.keys(g));
  check("开局进烬渊房", g.run && g.run.def.kind === "rift" && /^deep_/.test(g.room.id), g.room.id);
  check("开局 1 层", g.run.riftLv === 1 && g.run.time === C.time);
  step(30);
  check("怪物涌来", g.foes.filter(function (f) { return !f.dead; }).length >= C.batch, g.foes.length);
  check("时间在走", g.run.time < C.time);
  step(600);
  check("怪物数量有上限", g.foes.filter(function (f) { return !f.dead; }).length <= C.cap + C.batch, g.foes.length);
  R.hud(ctx, g);
  var before = g.run.progress; kills(1);
  check("杀怪涨进度", Math.abs(g.run.progress - before - C.gain) < 1e-9);
  before = g.run.progress; R.onKill(g, { elite: true });
  check("精英涨得多", Math.abs(g.run.progress - before - C.eliteGain) < 1e-9);
  g.foes[0].damage(1e9, 1, g, false);
  check("真实击杀涨进度", g.run.progress > before + C.eliteGain - 1e-9, g.run.progress);

  g.run.progress = 1; step(2);
  check("满进度召唤首领", g.run.bossUp && g.boss && !g.boss.dead, g.boss && g.boss.key);
  check("小怪清场", g.foes.filter(function (f) { return !f.dead && !f.isBoss; }).length === 0);
  check("首领阶段不再刷怪", (step(120), g.foes.filter(function (f) { return !f.dead && !f.isBoss; }).length === 0));
  check("首领不涨进度", (R.onKill(g, g.boss), g.run.progress === 1));
  var flagsBefore = Object.keys(g.flags).filter(function (x) { return /_dead$/.test(x); }).length;
  g.run.time = C.time * 0.6; p = g.player; var bag0 = p.bag.length, keys0 = R.keys(g);
  g.boss.damage(1e9, 1, g, false); step(2);
  check("打倒首领通关", g.mode === "runend" && g.result.win && g.result.rift, g.mode);
  check("时间充裕升 3 级", g.result.rift.up === 3 && R.level(g) === 4, g.result.rift.up);
  check("通关爆装", p.bag.length >= bag0 + C.drops, p.bag.length);
  check("通关给钥匙", R.keys(g) >= keys0 + 1);
  check("记录最高层", R.best(g) === 1);
  check("不写主线标记", Object.keys(g.flags).filter(function (x) { return /_dead$/.test(x); }).length === flagsBefore);
  W.Modes.runend.draw(ctx, g);
  RN.exit(g); g.mode = "play";

  /* 升级规则 */
  var run = function (left, win) { camp(); g.player.bag = []; return R.settle(g, { riftLv: 5, time: C.time * left, floor: 1 }, win); };
  check("时间过半升 3", run(0.6, true).up === 3);
  check("时间 30% 升 2", run(0.4, true).up === 2);
  check("勉强通关升 1", run(0.1, true).up === 1);
  var out = run(0, true);
  check("超时不升级", out.up === 0 && g.flags.rift_lv === 5, out.up);
  check("超时也算通关给奖励", out.drops > 0);
  out = run(0.6, false);
  check("失败没有奖励", out.up === 0 && out.drops === 0 && out.souls === 0);
  check("失败不掉层", g.flags.rift_lv === 5);

  /* 失败流程 */
  start(); p = g.player; p.iframe = 0; p.takeHit(9e9, p.x + 1, g, null);
  check("烬渊里倒下结算", g.mode === "runend" && !g.result.win, g.mode);
  W.Modes.runend.draw(ctx, g); RN.exit(g); g.mode = "play";

  check("联机大厅没有烬渊", (function () { var g2 = W.Modes.netlobby; return !!g2 && String(g2.update).indexOf("coopRuns") >= 0; })());

  /* 精英群 */
  start(); g.foes = [];
  W.Run.spawn(g, [{ id: "wolf", x: 10, elite: true }]);
  check("精英带小队", g.foes.length === 1 + W.TUNE.HORDE.squad, g.foes.length);
  RN.finish(g, false); RN.exit(g); g.mode = "play";

  /* 强度 */
  check("层数越高越强", R.power(g, { riftLv: 10 }) > R.power(g, { riftLv: 2 }));
  check("怪池都存在", C.pools.every(function (l) { return l.every(function (id) { return !!W.TUNE.FOES[id]; }); }));
  check("首领都存在", C.bosses.every(function (id) { return !!W.TUNE.BOSSES[id]; }));
  camp(); g.flags.rift_lv = 40; g.flags.rift_keys = 2; g.flags.rift_seed = true; RN.start(g, "rift"); step(30);
  check("高层不崩", g.foes.length > 0);
  RN.finish(g, false); RN.exit(g); g.mode = "play";

  /* 套装 */
  p = camp();
  check("每位英雄两套", ["vanguard", "ranger", "mage"].every(function (h) { return ST.forHero(h).length === 2; }));
  check("套装效果都有实现", Object.keys(ST.list()).every(function (id) { return !!ST.def(id).effect; }));
  p.gear = { head: piece("bloodwave", "head") }; p.recalc();
  check("1 件没效果", ST.mul(p, "atk") === 1);
  p.gear.body = piece("bloodwave", "body");
  check("2 件生效", ST.mul(p, "atk") === 1.1);
  check("套装算进总倍率", Math.abs(W.Gear.mul(p, "atk") - 1.1) < 1e-9);
  p.gear.hands = piece("bloodwave", "hands"); p.gear.legs = piece("bloodwave", "legs");
  check("4 件生效", ST.mul(p, "critDmg") === 1.4 && ST.mul(p, "atk") === 1.1);
  p.gear.ring = piece("oathguard", "ring");
  check("混穿分开算", ST.count(p, "bloodwave") === 4 && ST.count(p, "oathguard") === 1);
  var q0 = 0, quake = g.quake; g.quake = function () { q0++; };
  ST.fire(g, p, "hit", { heavy: true, dmg: 10 });
  check("4 件不触发终极效果", q0 === 0);
  p.gear.ring = piece("bloodwave", "ring"); p.gear.sigil = piece("bloodwave", "sigil");
  ST.fire(g, p, "hit", { heavy: true, dmg: 10 });
  check("6 件触发", q0 === 1);
  ST.fire(g, p, "hit", { heavy: false, dmg: 10 });
  check("条件不满足不触发", q0 === 1);
  g.quake = quake;
  p.gear = {};
  check("卸下失效", ST.mul(p, "atk") === 1 && ST.worn(p).length === 0);
  p.gear = { head: piece("nope", "head"), body: piece("nope", "body") };
  check("未知套装不崩", ST.mul(p, "atk") === 1 && (ST.fire(g, p, "hit", {}), true));
  p.gear = {};
  var it = W.Gear.roll(3, "head");
  ST.bless(it, "vanguard", function () { return 0; });
  check("高稀有度能成套装", !!it.set && ST.def(it.set).hero === "vanguard", it.set);
  check("套装有说明", ST.desc(it).length === 3);
  it = W.Gear.roll(1, "head"); ST.bless(it, "vanguard", function () { return 0; });
  check("低稀有度不成套", !it.set);
  it = W.Gear.roll(3, "head"); ST.bless(it, "vanguard", function () { return 0.99; });
  check("没掷中不成套", !it.set);
  it = W.Legend.make("embercore"); ST.bless(it, "vanguard", function () { return 0; });
  check("传奇不成套", !it.set);

  /* 余火 */
  p = camp();
  check("初始 0 级", p.para.lv === 0 && PA.free(p) === 0);
  check("旧存档有默认值", new W.Player("mage", { level: 3 }).para.lv === 0);
  g.flags.act2_done = false; PA.gain(g, { elite: true });
  check("通关前不涨", p.para.xp === 0);
  g.flags.act2_done = true;
  for (i = 0; i < 100; i++) PA.gain(g, { isBoss: true });
  check("打怪升余火", p.para.lv > 5, p.para.lv);
  var n = PA.free(p), atk0 = p.atk;
  check("加点", PA.add(g, "atk") && PA.free(p) === n - 1);
  check("加点生效", PA.mul(p, "atk") > 1);
  for (i = 0; i < 40; i++) PA.add(g, "atk");
  check("加点影响攻击", p.atk > atk0, p.atk);
  check("未知属性不加", PA.add(g, "nope") === false);
  p.para.lv = PA.spent(p);
  check("没点不能加", PA.add(g, "hp") === false);
  p.para.lv = 1e5;
  check("后期经验有上限", isFinite(PA.need(p)));
  p.para.lv = PA.spent(p); g.writeSave();
  var back = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("余火存档读回", back.para.pts.atk === p.para.pts.atk && back.para.lv === p.para.lv);
  g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  var row = g.restItems.filter(function (x) { return x.label === "余火"; })[0];
  check("篝火菜单有余火", !!row);
  row.act(); W.Modes.paragon.draw(ctx, g);
  p.para.lv = PA.spent(p) + 1; g.cursor = 1; g.input = { interactPress: true }; tick(1); g.input = {};
  check("界面加点", p.para.pts.hp === 1, p.para.pts.hp);
  g.input = { pausePress: true }; tick(1); g.input = {};
  check("返回菜单", g.mode === "rest" && g.restItems[g.cursor].label === "余火", g.mode);
  g.mode = "play"; g.flags = {}; g.foes = []; g.input = {};
};
