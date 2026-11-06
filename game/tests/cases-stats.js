/* 随时打开背包和属性面板 */
window.__statsCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var ST = W.Stats, ctx = document.querySelector("canvas").getContext("2d"), p;

  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }
  function field() { var q = arena("vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; return q; }
  function row(rows, name) { return rows.filter(function (r) { return r[0] === name; })[0][1]; }

  /* 打开和关闭 */
  p = field();
  press("bag");
  check("按键打开背包", g.mode === "gear" && g.gearFrom === "play", g.mode);
  check("默认装备页", g.gearTab === 0);
  W.Modes.gear.draw(ctx, g);
  press("bag");
  check("再按关闭回到游戏", g.mode === "play", g.mode);
  press("bag"); press("pause");
  check("Esc 关闭回到游戏", g.mode === "play", g.mode);
  press("bag"); g.cursor = p.bag.length; press("interact");
  check("返回项回到游戏", g.mode === "play", g.mode);

  /* 切页 */
  press("bag"); press("right");
  check("右键到符文", g.gearTab === 1);
  W.Modes.gear.draw(ctx, g);
  press("right");
  check("再右到宝石", g.gearTab === 2);
  W.Modes.gear.draw(ctx, g); press("right");
  check("再右到属性", g.gearTab === 3);
  W.Modes.gear.draw(ctx, g);
  press("right");
  check("循环回装备", g.gearTab === 0);
  press("left");
  check("左键到属性", g.gearTab === 3);
  g.cursor = W.Exp.KEYS.length; press("interact");
  check("属性页确定是返回", g.mode === "play", g.mode);

  /* 第一幕也能开，篝火打开仍回菜单 */
  p = field(); g.flags = {};
  press("bag");
  check("第一幕也能开", g.mode === "gear");
  W.Modes.gear.draw(ctx, g); press("bag");
  p = field(); g.flags.elements = true; g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  g.restItems.filter(function (x) { return x.label === "装备"; })[0].act();
  check("篝火打开不算外面", !g.gearFrom);
  press("bag");
  check("篝火打开时背包键不关", g.mode === "gear", g.mode);
  press("pause");
  check("篝火打开回菜单", g.mode === "rest", g.mode);
  g.mode = "play";

  /* 不能开的时候 */
  p = field(); g.duel = { round: 1 };
  check("决斗不能开", ST.open(g) === false && g.mode === "play");
  g.duel = null;
  g.mode = "pause"; g.input = { bagPress: true }; tick(1); g.input = {};
  check("暂停时按键无效", g.mode === "pause", g.mode);
  g.mode = "play";

  /* 背包里能换装 */
  p = field(); g.flags.elements = true; p.bag = [W.Gear.roll(2, "hands", null, 20)];
  press("bag"); press("interact");
  check("外面也能穿装备", !!p.gear.hands && g.mode === "gear", g.mode);
  press("pause");

  /* 属性 */
  p = field(); p.gear = {}; p.recalc();
  var c = ST.combat(p);
  check("没装备暴击 0", row(c, "暴击率") === "0%", row(c, "暴击率"));
  check("基础暴伤", row(c, "暴击伤害") === "×1.5", row(c, "暴击伤害"));
  check("基础攻速", row(c, "攻击速度") === "+0%", row(c, "攻击速度"));
  p.gear.ring = { slot: "ring", rarity: 2, name: "x", stats: { crit: 1.15, critDmg: 2, speed: 1.1, taken: 0.9 } }; p.recalc();
  c = ST.combat(p);
  check("暴击跟着装备变", row(c, "暴击率") === "15%", row(c, "暴击率"));
  check("暴伤跟着装备变", row(c, "暴击伤害") === "×3", row(c, "暴击伤害"));
  check("攻速跟着装备变", row(c, "攻击速度") === "+10%", row(c, "攻击速度"));
  check("减伤显示为负", row(c, "受到伤害") === "-10%", row(c, "受到伤害"));
  var b = ST.base(p);
  check("基础面板有生命和攻击", row(b, "攻击") === p.atk && String(row(b, "生命")).indexOf(String(p.maxHp)) >= 0);
  check("武器等级显示", (p.wlevels[p.weaponId] = 2, row(ST.base(p), "武器").indexOf("+2") > 0));
  p.gear = { head: { slot: "head", rarity: 3, name: "x", set: "bloodwave", stats: {} }, body: { slot: "body", rarity: 3, name: "x", set: "bloodwave", stats: {} } };
  check("显示套装件数", ST.sets(p)[0] === "血潮 2 件", ST.sets(p).join());
  p.gear = { head: { slot: "head", rarity: 3, name: "x", set: "nope", stats: {} } };
  check("未知套装不崩", ST.sets(p).length === 0);
  p.gear = {};
  ["ranger", "mage"].forEach(function (h) { var q = arena(h, "ante", [8, 12]); g.foes = []; g.mode = "gear"; g.gearTab = 3; g.cursor = 0; W.Modes.gear.draw(ctx, g); check(h + " 属性页能画", ST.combat(q).length === 12); });
  /* 所有词缀在任何符文、遗物、祝福组合下都得是数字：elem 曾和符文字段同名，把首领血量算成 NaN */
  var q = field(), keys = Object.keys(W.TUNE.GEAR.stats), bad = [];
  W.Runes.ids().forEach(function (a) {
    W.Runes.ids().forEach(function (b) {
      q.socket = {}; q.socket[q.weaponId] = [a, b];
      keys.forEach(function (k) { if (!isFinite(q.relicMul(k))) bad.push(a + "+" + b + " " + k); });
    });
  });
  q.socket = {}; q.worn = Object.keys(W.TUNE.RELICS); q.boons = W.TUNE.BOONS.slice();
  keys.forEach(function (k) { if (!isFinite(q.relicMul(k))) bad.push("遗物祝福 " + k); });
  q.worn = []; q.boons = [];
  check("词缀倍率都是数字", !bad.length, bad.slice(0, 4).join());

  /* 走实战：元素符文加技能打首领，血量不能变 NaN，打得死 */
  ["ember", "venom", "rime", "volt"].forEach(function (rune) {
    var m = arena("mage", "ante", [8, 12]); g.flags = { arena_ante: true, act1_done: true, elements: true }; g.foes = [];
    m.socket = {}; m.socket[m.weaponId] = [rune]; m.level = 30; m.skills = ["nova", "blizzard", "chain", "inferno"];
    var boss = new W.Enemy("sporemother", m.x + 200, m.y, true); boss.active = true; boss.cd = 99; g.foes.push(boss); g.boss = boss;
    for (var n = 0; n < 1200 && !boss.dead; n++) {
      m.iframe = 9; m.ember = 100;
      g.input = n % 30 === 0 ? { skillPress: n % 60 === 0, skill4Press: n % 60 !== 0 } : {};
      tick(1);
    }
    g.input = {};
    check(rune + " 符文打首领血量正常", isFinite(boss.hp), boss.hp);
    check(rune + " 符文首领打得死", boss.dead, boss.hp);
    g.boss = null;
  });
  g.mode = "play"; g.foes = [];

  check("键位有默认值", W.Settings.data.keys.bag === "c");
  check("按键页放得下", W.Settings.ACTIONS.length <= 22, W.Settings.ACTIONS.length);
  g.mode = "play"; g.input = {}; g.gearFrom = null; g.gearTab = 0;
};
