/* 经验和等级 */
window.__expCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var E = W.Exp, C = W.TUNE.EXP, ctx = document.querySelector("canvas").getContext("2d"), p, i, e;

  function field() { var q = arena("vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; g.levelT = 0; return q; }
  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }

  /* 曲线 */
  check("每级需要的经验递增", E.need(2) > E.need(1) && E.need(50) > E.need(49));
  check("第 1 级需要 25", E.need(1) === 25);

  /* 杀怪 */
  p = field(); e = foeAt("wolf", 60, { hp: 1, maxHp: 1 });
  e.damage(99, 1, g, false);
  check("杀怪涨经验", p.xp > 0 || p.level > 1, p.xp);
  p = field(); p.level = 1; p.xp = 0; p.hp = 1; p.stam = 0;
  check("经验够了自动升级", E.add(g, E.need(1)) === 1 && p.level === 2 && p.xp === 0);
  check("升级回满", p.hp === p.maxHp && p.stam === p.maxStam);
  check("升级给属性点", p.pts === C.points);
  check("升级给天赋点", W.Talents.points(p) === 1);
  check("有升级横幅", g.levelT > 0);
  E.hud(ctx, g);
  p = field(); E.add(g, E.need(1) + E.need(2) + E.need(3));
  check("一次连升", p.level === 4 && p.pts === C.points * 3, p.level);
  p = field(); E.add(g, 1);
  check("不够不升", p.level === 1 && p.xp === 1);
  E.hud(ctx, g);

  /* 没有上限 */
  p = field(); p.level = 250; p.xp = 0;
  check("250 级还能升", E.add(g, E.need(250)) === 1 && p.level === 251, p.level);
  p.level = 100000; p.xp = 0;
  check("超高等级不崩", isFinite(E.need(p.level)) && E.add(g, E.need(p.level)) === 1, E.need(p.level));

  /* 新技能 */
  p = field(); p.level = 2; p.xp = 0; g.toast = "";
  E.add(g, E.need(2));
  check("到等级提示新技能", p.level === 3 && g.toast.indexOf("盾冲") >= 0, g.toast);

  /* 压制 */
  check("同等级经验正常", E.mul(20, 20) === 1);
  check("高 5 级经验更多", E.mul(20, 25) === C.highMul);
  check("低 9 级经验正常", E.mul(20, 11) === 1);
  check("低 10 级打折", E.mul(20, 10) === C.lowMul);
  check("低 20 级几乎没有", E.mul(30, 10) === C.farMul);
  p = field(); p.level = 60;
  e = foeAt("wolf", 60);
  var x = E.gain(g, e);
  check("高等级刷低级怪经验少", x === e.t.souls * C.farMul, x);

  /* 敌人等级 */
  p = field();
  var base = E.foeLevel(g, { }), r0 = g.room;
  check("首领更高", E.foeLevel(g, { isBoss: true }) === base + C.boss);
  check("精英更高", E.foeLevel(g, { elite: true }) === base + C.elite);
  g.room = W.ROOMS.moss_king;
  check("苔庭 10 级起", E.foeLevel(g, {}) >= 10 && E.foeLevel(g, {}) < 20, E.foeLevel(g, {}));
  g.room = W.ROOMS.gate;
  check("开头 1 级", E.foeLevel(g, {}) === 1);
  g.room = W.ROOMS.throne;
  check("第一幕末约 10 级", E.foeLevel(g, {}) >= 8 && E.foeLevel(g, {}) <= 10, E.foeLevel(g, {}));
  g.room = r0;
  g.flags.act2_done = true; g.flags.tierMax = 5; g.flags.tier = 5;
  check("焚度抬高等级", E.foeLevel(g, {}) === base + 4 * C.perTier);
  g.flags.tier = 1;
  g.run = { def: W.TUNE.RUNS.rift, riftLv: 20, floor: 1 };
  var deepest = E.foeLevel(g, {});
  g.run = { def: W.TUNE.RUNS.rift, riftLv: 1, floor: 1 };
  check("烬渊层数抬高等级", deepest > E.foeLevel(g, {}));
  g.run = { def: W.TUNE.RUNS.deep, floor: 30 };
  check("深根层数抬高等级", E.foeLevel(g, {}) === C.deep + 30);
  g.run = null;

  /* 不算经验的情况 */
  p = field(); e = foeAt("wolf", 60); g.duel = { round: 1 };
  check("决斗不涨", E.gain(g, e) === 0 && p.xp === 0);
  g.duel = null;
  check("召唤物不涨", E.gain(g, { summoned: true, t: { souls: 99 } }) === 0);

  /* 加点 */
  p = field(); p.pts = 2; var hp0 = p.maxHp, atk0 = p.atk, st0 = p.maxStam;
  check("加生命", E.addPoint(g, "hp") && p.maxHp === hp0 + 8, p.maxHp);
  check("加耐力", E.addPoint(g, "stam") && p.maxStam > st0);
  check("没点不能加", E.addPoint(g, "atk") === false && p.atk === atk0);
  p.pts = 1;
  check("未知属性不加", E.addPoint(g, "nope") === false && p.pts === 1);
  p = field(); p.pts = 3; E.addPoint(g, "atk"); E.addPoint(g, "atk"); E.addPoint(g, "atk");
  check("三点攻击等于旧版一级", p.atk === atk0 + 4, p.atk);

  /* 界面 */
  p = field(); p.pts = 2; p.level = 5;
  g.mode = "gear"; g.gearFrom = "play"; g.gearTab = 3; g.cursor = 1;
  W.Modes.gear.draw(ctx, g);
  press("interact");
  check("属性页加点", p.pts === 1 && p.up.atk === 1, p.pts);
  g.cursor = 3; press("interact");
  check("属性页返回", g.mode === "play", g.mode);
  p = field(); p.pts = 1; p.souls = 0;
  g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  W.HUD.rest(ctx, g);
  g.restItems[0].act();
  check("篝火花属性点", p.pts === 0 && p.up.hp === 1);
  var lv = p.level; p.souls = 1e7; g.restItems[0].act();
  check("龙魂买不了等级", p.level === lv && p.souls === 1e7);
  g.mode = "play";

  /* 旧存档 */
  var old = { level: 20, up: { hp: 7, atk: 9, stam: 3 } };
  p = new W.Player("vanguard", JSON.parse(JSON.stringify(old)));
  var c = p.cls;
  check("迁移后生命不变", p.maxHp === c.hp + 7 * 24, p.maxHp);
  check("迁移后攻击不变", p.atk === c.atk + 9 * 4, p.atk);
  check("迁移后耐力不变", Math.abs(p.maxStam - (c.stam + 3 * 14)) < 1e-6, p.maxStam);
  check("等级保留", p.level === 20);
  check("迁移不多给点", p.pts === 0 && p.xp === 0);
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; p.up = { hp: 21, atk: 27, stam: 9 }; p.level = 20; p.xp = 33; p.pts = 4; p.recalc(); g.writeSave();
  var back = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("新存档不重复迁移", back.up.atk === 27 && back.up.hp === 21, JSON.stringify(back.up));
  check("经验和点数存读档", back.xp === 33 && back.pts === 4 && back.level === 20);
  check("新角色从零开始", (function () { var q = new W.Player("mage"); return q.xp === 0 && q.pts === 0 && q.level === 1 && q.up.hp === 0; })());

  /* 余火 */
  p = field(); p.para.lv = 0;
  check("没有余火不显示", !W.Para.open(g));
  p.para.lv = 3;
  check("老玩家还能看到余火", W.Para.open(g));
  check("余火不再增长", !W.Para.gain);

  /* 联机 */
  p = field(); W.Net.on.kill.call(W.Net, g, { key: "wolf", elite: false, souls: 10 });
  check("队友击杀也涨经验", p.xp === 10 || p.level > 1, p.xp);
  g.mode = "play"; g.input = {}; g.foes = []; g.levelT = 0; g.gearFrom = null; g.gearTab = 0;
};
