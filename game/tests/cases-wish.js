/* 祈火抽奖 */
window.__wishCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var WI = W.Wish, C = W.TUNE.WISH, p, i, realSay = g.say;

  function fresh() {
    localStorage.removeItem(W.Slots.ACCOUNT);
    var q = arena("vanguard", "ante", [8, 12]);
    g.foes = []; g.flags.elements = true; g.loot = []; q.oil = 9999;
    return q;
  }
  function always(v) { return function () { return v; }; }
  function seq(list) { var i = 0; return function () { return list[i++ % list.length]; }; }

  /* 概率 */
  var n = [0, 0, 0, 0], N = 100000, rnd = G.U.seeded(12345);
  for (i = 0; i < N; i++) n[WI.tier(rnd)]++;
  check("概率总和是 1", Math.abs(C.tiers.reduce(function (s, t) { return s + t.rate; }, 0) - 1) < 1e-9);
  check("十万次分布接近公示", C.tiers.every(function (t, j) { return Math.abs(n[j] / N - t.rate) < 0.006; }), n.join());
  check("随机数接近 1 不出界", WI.tier(always(0.9999999)) === 3);

  /* 价格 */
  p = fresh(); p.oil = 4;
  check("灯油不够不能抽", WI.draw(g, 1) === null && p.oil === 4 && p.wishN === 0);
  p.oil = 44;
  check("十连灯油不够", WI.draw(g, 10) === null && p.oil === 44);
  check("只有单抽和十连", WI.draw(g, 3) === null && WI.draw(g, -1) === null);
  p.oil = 5;
  check("单抽扣灯油", WI.draw(g, 1).length === 1 && p.oil === 0);
  p.oil = 45;
  check("十连扣灯油", WI.draw(g, 10).length === 10 && p.oil === 0);

  /* 保底 */
  p = fresh();
  var out = WI.draw(g, 10, always(0.1));
  check("全普通时十连最后一件抬到史诗", out[9].tier === 2 && out.slice(0, 9).every(function (r) { return r.tier === 0; }), out.map(function (r) { return r.tier; }).join());
  p = fresh();
  out = WI.draw(g, 10, seq([0.95, 0.1, 0.1, 0.1]));
  check("十连已出史诗不再抬", out.filter(function (r) { return r.tier >= 2; }).length >= 1);
  p = fresh();
  for (i = 0; i < C.pity - 1; i++) WI.draw(g, 1, always(0.1));
  check("49 抽没出传奇", p.wishN === C.pity - 1, p.wishN);
  out = WI.draw(g, 1, always(0.1));
  check("第 50 抽必出传奇", out[0].tier === 3, out[0].tier);
  check("出传奇后保底清零", p.wishN === 0);
  p = fresh(); p.wishN = 30; WI.draw(g, 1, always(0.995));
  check("提前出传奇也清零", p.wishN === 0);

  /* 奖励 */
  p = fresh(); var got = {};
  for (i = 0; i < 300; i++) { var r = WI.pull(g, Math.random, 0); got[r.tier] = 1; p.wishN = 0; p.bag = []; }
  check("各档都能发放不崩", got[0] && got[1], Object.keys(got).join());
  p = fresh(); p.bag = []; for (i = 0; i < W.TUNE.GEAR.bag; i++) p.bag.push(W.Gear.roll(0));
  var d0 = p.dust, pulled = WI.pull(g, always(0.1), 2);
  check("背包满时史诗不丢", p.bag.length === W.TUNE.GEAR.bag && p.dust > d0, pulled.text);
  p = fresh();
  var seen = {};
  for (i = 0; i < 40; i++) { seen[WI.pull(g, Math.random, 3).text] = 1; p.bag = []; }
  check("大奖不重复直到拿齐", Object.keys(p.looks).length === 3 && Object.keys(p.decor).length === 3 && W.Legend.ids("vanguard").every(function (id) { return W.Roster.has("legends", id); }), Object.keys(seen).length);
  var dd = p.dust, last = WI.pull(g, Math.random, 3);
  check("全拿齐后换残料", p.dust === dd + C.legendDust && last.text.indexOf("残料") >= 0, last.text);
  p = fresh(); var hp = p.atk; p.bag = [];
  check("外观不改数值", (p.looks.frost = 1, p.petLook = "frost", p.recalc(), p.atk === hp));

  /* 外观 */
  p = fresh(); p.looks = { frost: 1, dusk: 1 }; p.petLook = null;
  WI.nextLook(g); var a = p.petLook; WI.nextLook(g); var b = p.petLook; WI.nextLook(g);
  check("外观循环切换", a === "frost" && b === "dusk" && p.petLook === null, [a, b, p.petLook].join());
  p.looks = {}; WI.nextLook(g);
  check("没有外观时切换不崩", p.petLook === null);
  var ctx = document.querySelector("canvas").getContext("2d");
  p.looks = { frost: 1 }; p.petLook = "frost"; ctx.save(); WI.tint(ctx, p);
  check("外观生效", ctx.filter.indexOf("hue-rotate") >= 0, ctx.filter);
  ctx.restore();
  p.decor = { lanterns: 1, pennants: 1, fireflies: 1 }; WI.scene(ctx, g, 1); ctx.globalAlpha = 1;

  /* 灯油来源 */
  g.say = function () {};
  p = fresh(); p.oil = 0; var b2 = new W.Enemy("oldtree", p.x + 200, p.y, true); g.foes.push(b2); b2.damage(99999, 1, g); g.mode = "play"; g.slowT = 0;
  check("首次击败首领给灯油", p.oil === C.oil.boss, p.oil);
  p.oil = 0; b2 = new W.Enemy("oldtree", p.x + 200, p.y, true); g.foes.push(b2); b2.damage(99999, 1, g); g.mode = "play"; g.slowT = 0;
  check("再次击败不给", p.oil === 0, p.oil);
  p = fresh(); p.oil = 0; g.flags.act2_done = true; W.Run.start(g, "deep"); g.run.floor = 13; W.Deep.settle(g, g.run);
  check("深根每 5 层给灯油", p.oil === C.oil.deep * 2, p.oil);
  g.run.over = true; W.Run.exit(g);
  p = fresh(); p.oil = 0; W.Names.finish(g);
  check("通关第二幕给灯油", p.oil === C.oil.act2, p.oil);
  p.oil = 0; W.Names.finish(g);
  check("第二幕奖励只给一次", p.oil === 0, p.oil);
  g.mode = "play"; g.dialog = null;
  p = fresh(); p.oil = 0; g.flags.act2_done = true; W.Rotate.refresh(g);
  check("今日委托带灯油", W.Quests.LIST.daily_0.reward.oil === C.oil.daily);
  g.grant(W.Quests.LIST.daily_0.reward);
  check("发放今日委托灯油", p.oil === C.oil.daily, p.oil);
  g.say = realSay;

  /* 存档 */
  p = fresh(); p.oil = 77; p.wishN = 12; p.looks = { moss: 1 }; p.petLook = "moss"; p.decor = { pennants: 1 }; g.writeSave();
  var q = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("祈火存档读回", q.oil === 77 && q.wishN === 12 && q.petLook === "moss" && q.decor.pennants && q.looks.moss);
  q = new W.Player("vanguard", { level: 2, up: { hp: 0, atk: 0, stam: 0 } });
  check("旧存档灯油为 0", q.oil === 0 && !q.petLook);

  /* 界面和入口 */
  arena("vanguard", "camp", [33, 12]); g.foes = []; g.flags = { arena_ante: true };
  check("没进苔庭看不到灯", !g.nearObject() || g.nearObject().kind !== "wishlamp");
  g.flags.elements = true;
  var o = g.nearObject();
  check("进过苔庭能祈火", o && o.kind === "wishlamp", o && o.kind);
  g.player.oil = 5; g.interact(o);
  check("打开祈火", g.mode === "wish");
  W.Modes.wish.draw(ctx, g);
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("抽完显示结果", g.wishOut && g.wishOut.length === 1 && g.player.oil === 0);
  W.Modes.wish.draw(ctx, g);
  g.input = { interactPress: true }; tick(1); g.input = {}; // 第一次跳过动画
  check("第一次按键只跳过动画", !!g.wishOut);
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("结果关闭回菜单", !g.wishOut && g.mode === "wish");
  g.wishOut = null; g.input = { interactPress: true }; tick(1); g.input = {};
  check("灯油不够不显示结果", !g.wishOut && g.mode === "wish");
  g.input = { pausePress: true }; tick(1); g.input = {};
  check("Esc 离开", g.mode === "play", g.mode);
  g.foes = []; g.loot = []; g.flags = {}; g.input = {};
  localStorage.removeItem(W.Slots.ACCOUNT);
};
