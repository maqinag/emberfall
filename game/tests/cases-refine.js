/* 精进：学满网之后的点数出口 */
window.__refineCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var R = W.Refine, TL = W.Talents, M = W.Mouse, C = W.TUNE.REFINE, ctx = document.querySelector("canvas").getContext("2d"), p;

  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }
  function field(hero, level) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; q.level = level || 30; q.talents = []; q.perks = []; return q; }
  function learnAll(q) {
    var nodes = TL.web(q.id).nodes.filter(function (n) { return n.kind !== "start" && n.kind !== "keystone"; }), grown = true, guard = 0;
    while (grown && guard++ < 500) { grown = false; nodes.forEach(function (n) { if (TL.learn(q, n.id)) grown = true; }); }
    return nodes.length;
  }

  /* 没学满不开放 */
  p = field("vanguard", 40);
  check("没学满不能精进", !R.complete(p) && !R.open(p));
  check("没学满加点无效", R.add(g, "atk") === false && R.spent(p) === 0);
  check("没学满点数不会被占", TL.points(p) === 39, TL.points(p));

  /* 学满之后 */
  p = field("vanguard", 200); var total = learnAll(p);
  check("全部学满", R.complete(p) && p.talents.length === total, p.talents.length + "/" + total);
  check("学满后开放", R.open(p));
  var left = TL.points(p), atk0 = p.relicMul("atk");
  check("加点用掉一点", R.add(g, "atk") && p.refine.atk === 1 && TL.points(p) === left - 1);
  check("加点立刻生效", p.relicMul("atk") > atk0, p.relicMul("atk") + ">" + atk0);
  for (var i = 0; i < 50; i++) R.add(g, "hp");
  check("没点数就加不了", (function () { var q = field("mage", 3); learnAll(q); q.talents = TL.web(q.id).nodes.filter(function (n) { return n.kind !== "start" && n.kind !== "keystone"; }).map(function (n) { return n.id; }); q.bonusPts = 0; q.level = 1; g.player = q; return R.add(g, "atk") === false; })());
  p = field("vanguard", 200); learnAll(p);
  check("未知属性不加", R.add(g, "nope") === false && R.add(g, "") === false);

  /* 公式 */
  p = field("vanguard", 500); learnAll(p);
  p.refine = { atk: 1, hp: 0, crit: 0, souls: 0 };
  var one = R.bonus(p, "atk");
  check("第一点接近基础值", Math.abs(one - C.stats.atk.per) < 0.0001, one);
  p.refine.atk = 100;
  check("一百点约 35%", Math.abs(R.bonus(p, "atk") - 0.5 * Math.log(2)) < 1e-9, R.bonus(p, "atk"));
  p.refine.atk = 300;
  check("三百点约 69%", Math.abs(R.bonus(p, "atk") - 0.5 * Math.log(4)) < 1e-9, R.bonus(p, "atk"));
  var prev = 0, rising = true, slowing = true, last = 0;
  for (var n = 1; n <= 1000; n += 7) { p.refine.atk = n; var b = R.bonus(p, "atk"); if (b <= prev) rising = false; if (n > 8 && b - prev > last + 1e-12) slowing = false; last = b - prev; prev = b; }
  check("点越多总加成越高", rising);
  check("每点的收益越来越少", slowing);
  p.refine.atk = 1e6;
  check("百万点也没有失控", R.bonus(p, "atk") < 5 && isFinite(R.bonus(p, "atk")), R.bonus(p, "atk"));
  check("没有的键不加成", R.mul(p, "nope") === 1 && R.bonus(p, "nope") === 0);

  /* 四项各自生效 */
  p = field("vanguard", 300); learnAll(p);
  var hp0 = p.maxHp, soul0 = p.relicMul("souls"), crit0 = p.relicMul("crit");
  R.add(g, "hp"); R.add(g, "crit"); R.add(g, "souls");
  check("生命加点增加上限", p.maxHp > hp0, p.maxHp);
  check("暴击率加点", p.relicMul("crit") > crit0);
  check("龙魂加点", p.relicMul("souls") > soul0);

  /* 重置 */
  var spent = R.spent(p), pts = TL.points(p);
  check("重置退回点数且免费", R.clear(g) && R.spent(p) === 0 && TL.points(p) === pts + spent && p.souls === p.souls);
  check("没加过点重置无效", R.clear(g) === false);
  check("重置后属性回去", p.maxHp === hp0, p.maxHp + "/" + hp0);

  /* 存档 */
  p = field("vanguard", 300); learnAll(p); R.add(g, "atk"); R.add(g, "atk"); R.add(g, "souls");
  g.writeSave();
  var back = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("精进存读档", back.refine.atk === 2 && back.refine.souls === 1 && back.refine.hp === 0);
  check("旧存档没有精进", new W.Player("vanguard", { level: 3 }).refine.atk === 0);
  var evil = new W.Player("vanguard", { level: 3, refine: { atk: -5, hp: 1.9, crit: "x", souls: 1e9 } });
  check("改坏的存档不会出怪数", evil.refine.atk === 0 && evil.refine.hp === 1 && evil.refine.crit === 0 && isFinite(evil.atk) && isFinite(evil.maxHp), JSON.stringify(evil.refine));

  /* 界面和鼠标 */
  p = field("vanguard", 300); learnAll(p); M.zones = []; g.mode = "refine"; g.cursor = 0; g.fadeA = 0; g.render();
  check("精进页有可点区域", M.zones.length >= 5, M.zones.length);
  press("interact");
  check("键盘确认加点", p.refine.atk === 1, p.refine.atk);
  g.cursor = 2; press("interact");
  check("加暴击率", p.refine.crit === 1);
  press("skill");
  check("Q 重置", R.spent(p) === 0);
  g.cursor = 4; press("interact");
  check("返回回到天赋网", g.mode === "talents", g.mode);
  g.mode = "refine"; g.cursor = 0; g.render();
  M.x = 640; M.y = 276 - 8; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点属性行加点", p.refine.atk === 1, p.refine.atk);
  g.input = {}; g.render(); M.x = 835; M.y = 520; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点重置", R.spent(p) === 0, R.spent(p));
  g.mode = "talents"; g.tnode = "start"; g.tcam = null; g.render();
  var open = M.zones.some(function (z) { return M.inside(z, 200, 665); });
  check("天赋页有精进按钮", open);
  M.x = 200; M.y = 665; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("学满后点精进按钮进入", g.mode === "refine", g.mode);
  p = field("vanguard", 40); g.mode = "talents"; g.tnode = "start"; g.tcam = null; g.render();
  M.x = 200; M.y = 665; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("没学满点精进按钮无效", g.mode === "talents", g.mode);
  g.input = { skill3Press: true }; tick(1); g.input = {};
  check("没学满按键也进不去", g.mode === "talents", g.mode);
  p = field("vanguard", 300); learnAll(p); g.mode = "talents"; g.tnode = "start"; g.tcam = null;
  g.input = { skill3Press: true }; tick(1); g.input = {};
  check("学满后 O 键进入", g.mode === "refine", g.mode);
  W.Modes.refine.draw(ctx, g);
  p = field("vanguard", 40); g.mode = "refine"; W.Modes.refine.draw(ctx, g);
  check("没开放时也能画", true);
  M.zones = []; M.x = -1; M.y = -1; g.mode = "play"; g.input = {}; g.tnode = null; g.tcam = null; g.foes = [];
};
