/* 宝石：孔数、镶嵌、摘下、合成、坏数据 */
window.__gemCases = function (k) {
  var g = k.g, W = k.W, check = k.check, arena = k.arena;
  var GM = W.Gems, T = W.TUNE.GEMS, p;

  function field() { var q = arena("vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.flags.elements = true; g.foes = []; q.gems = {}; q.dust = 1000; q.gear = {}; return q; }
  function wear(q, slot, rarity) { var it = W.Gear.roll(rarity, slot); q.gear[slot] = it; it.gems = []; return it; }

  /* 数据 */
  check("六种宝石五个品阶", Object.keys(T.list).length === 6 && T.tiers.length === 5 && T.mul.length === 5);
  check("每种宝石的效果键有人读", Object.keys(T.list).every(function (c) { return ["atk", "critDmg", "leech", "skillDmg", "elem", "hp"].indexOf(T.list[c].key) >= 0; }));
  check("品阶越高数值越大", T.mul.every(function (m, i) { return i === 0 || m > T.mul[i - 1]; }));
  check("id 解析", GM.parse("red:3").tier === 3 && GM.parse("red:9") === null && GM.parse("x:1") === null && GM.parse(null) === null && GM.parse("red:0") === null);
  check("皇家红玉 +8%", Math.abs(GM.value("red:5") - 1.08) < 1e-9, GM.value("red:5"));

  /* 孔数 */
  p = field();
  check("孔数按品质", [0, 1, 2, 3, 4].map(function (r) { return GM.holes({ rarity: r }); }).join() === T.holes.join());
  check("没有的装备没有孔", GM.holes(null) === 0 && GM.holes({ rarity: 99 }) === 0);

  /* 镶嵌 */
  var it = wear(p, "ring", 3); it.stats = {};
  GM.give(p, "red:2", 5);
  var atk0 = p.relicMul("atk");
  check("镶嵌成功并扣库存", GM.socket(g, "ring", "red:2") && GM.have(p, "red:2") === 4 && GM.on(it).length === 1);
  check("镶嵌后属性生效", Math.abs(p.relicMul("atk") / atk0 - GM.value("red:2")) < 1e-9, p.relicMul("atk") / atk0);
  check("第二孔也能镶", GM.socket(g, "ring", "red:2") && GM.on(it).length === 2);
  var st = GM.have(p, "red:2");
  check("孔满不能再镶也不扣", !GM.socket(g, "ring", "red:2") && GM.have(p, "red:2") === st);
  check("没有库存不能镶", !GM.socket(g, "ring", "blue:1") && GM.on(it).length === 2);
  var plain = wear(p, "head", 0); plain.stats = {};
  check("粗制装备没有孔", !GM.socket(g, "head", "red:2") && GM.on(plain).length === 0);
  check("空槽不能镶", !GM.socket(g, "legs", "red:2"));
  check("坏的宝石 id 不能镶", !GM.socket(g, "ring", "nope") && !GM.socket(g, "ring", undefined));

  /* 效果叠加 */
  GM.give(p, "white:1", 1);
  var it2 = wear(p, "body", 3); it2.stats = {}; var hp0 = p.relicMul("hp"); GM.socket(g, "body", "white:1");
  check("生命宝石加生命", Math.abs(p.relicMul("hp") / hp0 - GM.value("white:1")) < 1e-9);
  check("宝石不影响别的属性", Math.abs(p.relicMul("atk") / atk0 - GM.value("red:2") * GM.value("red:2")) < 1e-9);

  /* 摘下 */
  var cost = GM.cost("red:2"), dust0 = p.dust, have0 = GM.have(p, "red:2");
  check("摘下的花费是品阶乘五", cost === 2 * T.unsocket, cost);
  check("摘下退回宝石扣残料", GM.unsocket(g, "ring", 0) && p.dust === dust0 - cost && GM.have(p, "red:2") === have0 + 1 && GM.on(it).length === 1);
  p.dust = 0; var left = GM.on(it).length;
  check("残料不够摘不下", !GM.unsocket(g, "ring", 0) && GM.on(it).length === left && GM.have(p, "red:2") === have0 + 1);
  check("没有的孔位摘不下", !GM.unsocket(g, "ring", 9) && !GM.unsocket(g, "legs", 0));

  /* 合成 */
  GM.give(p, "blue:1", 7);
  var up = GM.fuse(g, "blue:1");
  check("三合一", up === "blue:2" && GM.have(p, "blue:1") === 4 && GM.have(p, "blue:2") === 1, up);
  GM.give(p, "jade:1", 2);
  check("不够三颗不合", GM.fuse(g, "jade:1") === null && GM.have(p, "jade:1") === 2);
  GM.give(p, "red:5", 9);
  check("皇家不能再合", GM.fuse(g, "red:5") === null && GM.have(p, "red:5") === 9);
  check("坏 id 不能合", GM.fuse(g, "zzz") === null);

  /* 坏数据 */
  var q2 = new W.Player("vanguard", { level: 3, gems: { "red:1": -4, "red:2": "x", "red:3": 2.9, "zzz:1": 5, "blue:4": 1e12, "jade:1": NaN }, gear: { ring: { slot: "ring", rarity: 1, stats: {}, gems: ["red:1", "red:2", "nope", "blue:1"] } } });
  check("坏库存被清掉", Object.keys(q2.gems).sort().join() === "blue:4,red:3", JSON.stringify(q2.gems));
  check("库存有上限", q2.gems["blue:4"] === T.max && q2.gems["red:3"] === 2);
  check("坏宝石和超孔的被清掉", q2.gear.ring.gems.join() === "red:1", q2.gear.ring.gems.join());
  var q3 = new W.Player("vanguard", { level: 3, gear: { ring: { slot: "ring", rarity: 2, stats: {} } } });
  check("旧装备没有 gems 字段也不崩", Array.isArray(q3.gear.ring.gems) && q3.relicMul("atk") === 1 && isFinite(q3.relicMul("hp")));
  check("旧存档没有宝石库存", new W.Player("vanguard", { level: 1 }).gems && Object.keys(new W.Player("vanguard", { level: 1 }).gems).length === 0);

  /* 存读档 */
  p = field(); wear(p, "ring", 4); GM.give(p, "amber:3", 2); GM.give(p, "violet:2", 1);
  GM.socket(g, "ring", "amber:3"); g.writeSave();
  var back = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("宝石存读档", back.gems["amber:3"] === 1 && back.gems["violet:2"] === 1 && GM.on(back.gear.ring).join() === "amber:3", JSON.stringify(back.gems));

  /* 掉落 */
  p = field(); var seen = 0;
  for (var i = 0; i < 40; i++) GM.onKill(g, { isBoss: true, x: 0, y: 0, h: 60 });
  var tot = Object.keys(p.gems).reduce(function (a, id) { return a + p.gems[id]; }, 0);
  check("BOSS 固定掉宝石", tot === 40 * T.drop.boss, tot);
  p.gems = {}; for (i = 0; i < 400; i++) GM.onKill(g, { elite: true, x: 0, y: 0, h: 60 });
  tot = Object.keys(p.gems).reduce(function (a, id) { return a + p.gems[id]; }, 0);
  check("精英偶尔掉", tot > 20 && tot < 140, tot);
  p.gems = {}; for (i = 0; i < 50; i++) GM.onKill(g, { x: 0, y: 0, h: 60 }); GM.onKill(g, { elite: true, summoned: true, x: 0, y: 0, h: 60 });
  check("小怪和召唤物不掉", Object.keys(p.gems).length === 0);
  check("掉的都是合法宝石", (function () { p.gems = {}; for (var j = 0; j < 60; j++) GM.onKill(g, { isBoss: true, x: 0, y: 0, h: 60 }); return Object.keys(p.gems).every(function (id) { return !!GM.parse(id); }); })());

  /* 商店 */
  p = field(); p.souls = 1e6; var gp = W.TUNE.SHOP.filter(function (s) { return s.id === "gempack"; })[0];
  W.Camp.buy(g, gp);
  check("宝石袋给一颗宝石", Object.keys(p.gems).length === 1 && Object.keys(p.gems).every(function (id) { return !!GM.parse(id); }), JSON.stringify(p.gems));

  /* 界面：键盘和鼠标 */
  var M = W.Mouse, ctx = document.querySelector("canvas").getContext("2d");
  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; k.tick(1); g.input = {}; }
  p = field(); var ring = wear(p, "ring", 3); ring.stats = {}; GM.give(p, "red:1", 4); GM.give(p, "blue:2", 3);
  g.mode = "gear"; g.gearFrom = "play"; g.gearTab = 2; g.cursor = 0; g.gemSlot = 4; g.fadeA = 0; M.zones = []; g.render();
  check("宝石页有可点区域", M.zones.length >= 10, M.zones.length);
  press("interact");
  check("键盘确认镶嵌", GM.on(ring).join() === "red:1" && GM.have(p, "red:1") === 3, GM.on(ring).join());
  press("skill");
  check("Q 合成", GM.have(p, "red:2") === 1 && GM.have(p, "red:1") === 0, GM.have(p, "red:2"));
  press("skill2");
  check("U 摘下最后一颗", GM.on(ring).length === 0 && GM.have(p, "red:1") === 1);
  press("skill3");
  check("O 换装备", g.gemSlot === 5, g.gemSlot);
  g.gemSlot = 4; g.cursor = 0; M.zones = []; g.render();
  var list = W.GemUI.stacks(p);
  M.x = 700; M.y = 177 + 18; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点宝石行选中并镶嵌", g.cursor === 0 && list.length >= 2 && GM.on(ring).length === 1, g.cursor);
  M.zones = []; g.render(); M.x = 570; M.y = 645; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点镶嵌按钮", GM.on(ring).length === 2, GM.on(ring).length);
  M.zones = []; g.render(); M.x = 316; M.y = 178 + 4 * 58 + 25; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点孔位摘下", GM.on(ring).length === 1, GM.on(ring).length);
  p.gems = {}; g.cursor = 0; M.zones = []; g.render();
  check("空库存也能画", true);
  g.mode = "play"; g.input = {}; g.gearFrom = null; g.gearTab = 0; M.zones = []; M.x = -1; M.y = -1; g.foes = [];
};
