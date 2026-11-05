/* 装备系统和焚度 */
window.__lootCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var L = W.Loot, GR = W.Gear, TR = W.Tier, C = W.TUNE.LOOT, TC = W.TUNE.TIER, p, e, i, ctx = document.querySelector("canvas").getContext("2d");

  function field(hero) {
    var q = arena(hero || "vanguard", "ante", [8, 12]);
    g.flags.act1_done = true; g.flags.elements = true; g.flags.arena_ante = true; g.foes = []; q.gear = {}; q.bag = [];
    return q;
  }
  function worn(q, stats, slot) { q.gear[slot || "ring"] = { id: "t" + Math.random(), slot: slot || "ring", rarity: 2, name: "测试", stats: stats }; q.recalc(); }
  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }

  /* 部位 */
  check("七个部位", GR.SLOTS.length === 7);
  check("每个部位都有名字", GR.SLOTS.every(function (s) { return !!W.TUNE.GEAR.names[s]; }));
  p = field(); var it = GR.roll(1, "hands"); p.bag = [it];
  check("新部位能穿", GR.equip(g, 0) && p.gear.hands === it);
  var bad = 0;
  for (i = 0; i < 400; i++) { var r = GR.roll(i % 4); if (GR.lines(r).length !== W.TUNE.GEAR.rarity[i % 4].lines) bad++; }
  check("新词缀都能显示", bad === 0, bad);

  /* 物品强度 */
  var fixed = function () { return 0.5; };
  var low = GR.statValue("atk", 2, fixed, 1), high = GR.statValue("atk", 2, fixed, 100);
  check("强度放大属性", high - 1 > (low - 1) * 2.5, low + "/" + high);
  check("没有强度字段按 1 算", GR.statValue("atk", 2, fixed) === low);
  check("减伤有下限", GR.statValue("taken", 3, fixed, 100) >= C.lessFloor, GR.statValue("taken", 3, fixed, 100));
  check("掉落带强度", GR.roll(1, "head", null, 40).ipow === 40);
  p = field(); g.flags = { act1_done: true, elements: true };
  var a = L.power(g, fixed);
  g.flags.act2_done = true; var b = L.power(g, fixed);
  g.flags.tierMax = 5; g.flags.tier = 5; var c = L.power(g, fixed);
  check("通关和焚度抬高强度", b > a && c === b + 4 * TC.ipow, [a, b, c].join());
  g.flags.tier = 1; g.run = { floor: 1000 };
  check("强度封顶", L.power(g, fixed) === C.max);
  g.run = null;
  var q = new W.Player("vanguard", { gear: { head: { id: "x", slot: "head", rarity: 1, name: "旧", stats: { atk: 1.05 } } } });
  check("旧装备照常生效", GR.mul(q, "atk") === 1.05);
  check("旧装备能比较", L.score(q.gear.head) > 0);

  /* 暴击 */
  p = field(); e = foeAt("wolf", 60, { hp: 1e6, maxHp: 1e6 });
  check("没词缀不暴击", L.crit(g, 100, e) === 100);
  worn(p, { crit: 2, critDmg: 2 });
  check("暴击按倍率", L.crit(g, 100, e) === 100 * C.critBase * 2, L.crit(g, 100, e));
  var keep = Math.random; Math.random = function () { return 0.99; };
  worn(p, { crit: 1.5 });
  check("没掷中不暴击", L.crit(g, 100, e) === 100);
  Math.random = keep;
  worn(p, { crit: 2 }); g.duel = { round: 1 };
  check("决斗不暴击", L.crit(g, 100, e) === 100);
  g.duel = null;
  var h0 = e.hp; g.hitFoe(e, 100, 1, false);
  check("实际打怪吃到暴击", h0 - e.hp > 140, h0 - e.hp);

  /* 其他词缀 */
  p = field(); e = foeAt("wolf", 60, { hp: 1e6, maxHp: 1e6 });
  worn(p, { speed: 2 }); p.startAttack(g, {});
  check("攻击速度缩短出手", Math.abs(p.atkAnimMax - p.wdef.time / 2) < 1e-6, p.atkAnimMax);
  g.duel = { round: 1 }; p.combo = 0; p.comboT = 0; p.startAttack(g, {});
  check("决斗不吃攻速", Math.abs(p.atkAnimMax - p.wdef.time) < 1e-6, p.atkAnimMax);
  g.duel = null;
  p = field(); worn(p, { leech: 1.5 }); p.hp = 10;
  L.leech(g, 1e6);
  check("吸血有上限", Math.abs(p.hp - 10 - p.maxHp * C.leechCap) < 1e-6, p.hp);
  p = field(); worn(p, { cost: 0.5 });
  check("余烬消耗生效", W.Skills.cost(p, 0) === W.Skills.list("vanguard")[0].cost * 0.5, W.Skills.cost(p, 0));
  p = field(); worn(p, { killHeal: 1.1 }); p.hp = 1; L.killHeal(g);
  check("击杀回血", p.hp > 1);
  p = field("mage"); worn(p, { elem: 2 }); e = foeAt("wolf", 60, { hp: 1e6, maxHp: 1e6 }); W.Status.add(g, e, "burn", 10);
  check("元素伤害放大状态", e.st.burn.p === 20, e.st && e.st.burn && e.st.burn.p);
  p = field(); worn(p, { skillDmg: 2 }); e = foeAt("wolf", 150, { hp: 1e6, maxHp: 1e6 }); h0 = e.hp; p.ember = 100; p.skills = ["quake", null, null, null]; W.Skills.cast(p, g, 0);
  var dbl = h0 - e.hp;
  p = field(); e = foeAt("wolf", 150, { hp: 1e6, maxHp: 1e6 }); h0 = e.hp; p.ember = 100; p.skills = ["quake", null, null, null]; W.Skills.cast(p, g, 0);
  check("技能伤害词缀", Math.abs(dbl / (h0 - e.hp) - 2) < 0.01, dbl + "/" + (h0 - e.hp));

  /* 附魔 */
  p = field(); p.dust = 1000;
  it = { id: "a", slot: "head", rarity: 2, name: "x", ipow: 10, stats: { atk: 1.1, hp: 1.1, stam: 1.1 } }; p.bag = [it];
  var d0 = p.dust, cost = L.enchantCost(it);
  check("附魔比重铸便宜", cost < GR.forgeCost(it));
  L.enchant(g, 0, 1, function () { return 0; });
  check("只改选中的一行", it.stats.atk === 1.1 && it.stats.stam === 1.1, JSON.stringify(it.stats));
  check("词缀数不变", Object.keys(it.stats).length === 3);
  check("扣残料", p.dust === d0 - cost);
  var locked = it.ench;
  L.enchant(g, 0, 0, function () { return 0.999; });
  check("附魔过只能改同一行", it.stats.atk === 1.1 && it.stats.stam === 1.1 && !it.stats[locked] || it.ench === locked, JSON.stringify(it.stats));
  p.dust = 0; var snap = JSON.stringify(it.stats);
  check("残料不够不能附魔", L.enchant(g, 0, 0) === false && JSON.stringify(it.stats) === snap);
  check("空词缀不崩", (function () { p.dust = 99; p.bag = [{ slot: "head", rarity: 0, name: "x", stats: {} }]; return L.enchant(g, 0, 0) === false; })());
  check("越界不崩", L.enchant(g, 9, 0) === false);
  p.dust = 1000; p.bag = [GR.roll(1, "head", null, 20)]; p.bag[0].ench = "atk"; GR.forge(g, 0);
  check("重铸解除附魔锁", !p.bag[0].ench);

  /* 对比和分解 */
  p = field(); worn(p, { atk: 1.05 }, "head");
  check("更好显示上升", L.compare(p, { slot: "head", stats: { atk: 1.2 } }) === 1);
  check("更差显示下降", L.compare(p, { slot: "head", stats: { atk: 1.01 } }) === -1);
  check("空部位都算更好", L.compare(p, { slot: "legs", stats: { atk: 1.01 } }) === 1);
  p.dust = 0; p.bag = [GR.roll(0), GR.roll(1), GR.roll(2), W.Legend.make("embercore")];
  var set = GR.roll(0); set.set = "x"; p.bag.push(set);
  var got = L.salvageBelow(g, 2);
  check("批量分解低档", p.bag.length === 3 && got === W.TUNE.GEAR.rarity[0].dust + W.TUNE.GEAR.rarity[1].dust, p.bag.length);
  check("批量分解不碰传奇和套装", p.bag.some(function (x) { return x.legend; }) && p.bag.some(function (x) { return x.set; }));
  check("没有可分解时不报错", L.salvageBelow(g, 2) === 0);

  /* 界面 */
  p = field(); p.dust = 500; p.bag = [GR.roll(3, "hands", null, 30)]; p.gear.hands = GR.roll(2, "hands", null, 10);
  g.mode = "gear"; g.gearTab = false; g.cursor = 0; W.Modes.gear.draw(ctx, g);
  press("skill3"); check("选词缀键", g.encLine >= 1);
  var before = p.dust; press("skill4"); check("附魔键", p.dust < before);
  p.bag = [GR.roll(0)]; g.cursor = 0; press("ult"); check("批量分解键", p.bag.length === 0);
  g.mode = "play"; g.encLine = 0;

  /* 焚度 */
  p = field(); g.flags = { act1_done: true, elements: true };
  check("没通关只有 1 档", TR.max(g) === 1 && TR.now(g) === 1);
  check("没通关不能调", TR.set(g, 5) === false && TR.now(g) === 1);
  g.flags.act2_done = true;
  check("通关开放 2 档", TR.max(g) === 2);
  check("不能超过解锁", (TR.set(g, 9), TR.now(g) === 2));
  g.flags.tier = 99; g.flags.tierMax = 99;
  check("改档也有上限", TR.max(g) === TC.max && TR.now(g) === TC.max);
  g.flags.tier = 1; g.flags.tierMax = 2;
  e = new W.Enemy("wolf", 0, 0, false); var hp0 = e.hp, dm0 = e.t.dmg; TR.dress(g, e);
  check("第 1 档数值不变", e.hp === hp0 && e.t.dmg === dm0);
  g.flags.tier = 2; e = new W.Enemy("wolf", 0, 0, false); TR.dress(g, e);
  check("第 2 档敌人变强", Math.abs(e.hp - hp0 * (1 + TC.hp)) < 1e-6 && e.t.dmg > dm0);
  var e2 = new W.Enemy("wolf", 0, 0, false);
  check("改数值不影响模板", e2.t.dmg === dm0);
  TR.dress(g, e); check("不重复加成", Math.abs(e.hp - hp0 * (1 + TC.hp)) < 1e-6);
  check("打当前最高档解锁下一档", TR.onBoss(g) === true && g.flags.tierMax === 3);
  g.flags.tier = 1; check("低档打首领不解锁", TR.onBoss(g) === false && g.flags.tierMax === 3);
  g.flags.tierMax = TC.max; g.flags.tier = TC.max;
  check("满档不再解锁", TR.onBoss(g) === false);
  check("焚度提高掉落", TR.extra(g) > 0 && TR.bossCount(g) > 0 && TR.legendMul(g) > 1);

  /* 焚度接入 */
  p = field(); g.flags.act2_done = true; g.flags.tierMax = 3; g.flags.tier = 3; g.killed = {};
  g.enter("hall", [8, 12]);
  e = g.foes.filter(function (f) { return !f.isBoss; })[0];
  check("主线敌人吃到焚度", e && e.tierDone, e && e.key);
  g.mode = "play"; p = g.player; g.loot = [];
  e = new W.Enemy("forestking", p.x + 80, p.y, true); e.active = true; g.foes = [e];
  GR.onKill(g, e);
  check("首领掉得更多", g.loot.length >= W.TUNE.GEAR.drop.bossCount + 1, g.loot.length);
  check("掉落带高强度", g.loot[0].item.ipow > 20, g.loot[0].item.ipow);
  g.loot = [];
  g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  var row = g.restItems.filter(function (x) { return x.label === "焚度"; })[0];
  check("篝火菜单有焚度", !!row && row.val() === "3 / 3", row && row.val());
  row.act(); W.Modes.tier.draw(ctx, g);
  press("left");
  check("左右调档", TR.now(g) === 2, TR.now(g));
  press("interact");
  check("确定回到菜单", g.mode === "rest" && g.restItems[g.cursor].label === "焚度", g.mode);
  g.mode = "play"; g.flags = {}; g.foes = []; g.input = {};
};
