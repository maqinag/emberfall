/* 暗黑式打法：怪群、四格技能、清场技能、连杀、可破坏物、血球、烬门 */
window.__hordeCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var H = W.Horde, S = W.Skills, PT = W.Portal, C = W.TUNE.HORDE, p, i, ctx = document.querySelector("canvas").getContext("2d");

  function field(hero, room, at) {
    var q = arena(hero || "vanguard", room || "ante", at || [8, 12]);
    g.flags.act1_done = true; g.flags.arena_ante = true; g.flags.elements = true;
    return q;
  }
  function moss(room, at) {
    var q = arena("vanguard", "ante", [8, 12]);
    g.flags = { act1_done: true, elements: true }; g.killed = {};
    g.enter(room, at); g.mode = "play"; g.dialog = null;
    return q;
  }

  /* 怪群 */
  p = moss("moss_bog", [9, 13]);
  var base = W.ROOMS.moss_bog.foes.length, minions = g.foes.filter(function (e) { return e.key === C.minion; });
  check("苔庭成群", minions.length >= base * C.pack[0] - base, minions.length + "/" + base);
  check("小怪用现成美术", minions[0] && !!minions[0].def);
  check("小怪都在场内", minions.every(function (e) { return e.x > 0 && e.x < g.room.w * T; }));
  check("每只小怪槽位不同", new Set(minions.map(function (e) { return e.slot; })).size === minions.length);
  tick(30);
  var fell = minions.filter(function (e) { return e.y > g.room.h * T; }).length;
  check("小怪不掉出地图", fell === 0, fell);
  var slot = minions[0].slot; minions[0].damage(1e6, 1, g, false);
  check("杀过的小怪记录", g.killed.moss_bog[slot] === 1);
  var n0 = g.foes.filter(function (e) { return !e.dead; }).length;
  g.enter("moss_bog", [9, 13]); g.mode = "play";
  check("回来不重复刷", g.foes.filter(function (e) { return e.slot === slot; }).length === 0);
  check("离开再回来数量对", g.foes.length === n0, g.foes.length + "/" + n0);
  p = arena("vanguard", "hall", [8, 12]); g.flags = {}; g.enter("hall", [8, 12]);
  check("第一幕不成群", g.foes.every(function (e) { return e.key !== C.minion; }));
  W.ROOMS.moss_rot.boss && moss("moss_rot", [8, 12]);
  check("首领房不给首领带小怪", g.foes.every(function (e) { return e.key !== C.minion; }));

  /* 四格技能 */
  p = field("vanguard");
  check("四个技能槽", p.skills.length === 4);
  var q = new W.Player("vanguard", { skills: ["bash", "quake"] });
  check("旧存档技能保留", q.skills[0] === "bash" && q.skills[1] === "quake" && q.skills[2] === null && q.skills[3] === null, q.skills.join());
  check("存档被改也不崩", new W.Player("mage", { skills: ["quake", "nope", 3, null, "x"] }).skills.length === 4);
  p.level = 20; g.mode = "skills"; g.cursor = 3;
  var pick = function (key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; };
  pick("skill2");
  check("第三槽能装", p.skills[2] === "whirl", p.skills.join());
  g.cursor = 5; pick("skill3");
  check("第四槽能装", p.skills[3] === "sweep", p.skills.join());
  g.cursor = 5; pick("skill2");
  check("同一技能不重复", p.skills.filter(function (x) { return x === "sweep"; }).length === 1, p.skills.join());
  W.Modes.skills.draw(ctx, g);
  g.mode = "play"; W.ActionBar.draw(ctx, g);
  p.ember = 100; p.skills = ["quake", "bash", "cry", "sweep"]; g.input = { skill4Press: true }; tick(1); g.input = {};
  check("第四个键能放技能", p.ember < 100 && p.atkAnim > 0, p.ember);
  check("等级不够装不上", (function () { var a = field("mage"); a.level = 5; return S.equip(g, "inferno", 2) === false; })());
  check("键位有默认值", W.Settings.data.keys.skill3 === "o" && W.Settings.data.keys.skill4 === "p" && W.Settings.data.keys.portal === "b");
  check("按键页有新动作", W.Settings.ACTIONS.some(function (a) { return a[0] === "portal"; }));

  /* 清场技能 */
  var cases = { vanguard: ["ripple", "sweep"], ranger: ["fan", "burst"], mage: ["blizzard", "inferno"] }, bad = [];
  Object.keys(cases).forEach(function (hero) {
    cases[hero].forEach(function (id) {
      var a = field(hero); g.foes = []; g.shots = [];
      var e1 = foeAt("wolf", 200, { hp: 1e6, maxHp: 1e6 }), e2 = foeAt("wolf", 320, { hp: 1e6, maxHp: 1e6 });
      a.level = 30; a.flip = 1; a.skills = [id, null, null, null]; a.ember = 100;
      try {
        S.cast(a, g, 0);
        for (var n = 0; n < 200; n++) { a.iframe = 9; tick(1); }
        if (e1.hp >= 1e6 && e2.hp >= 1e6) bad.push(id + " 没打中");
        if (id === "sweep" || id === "inferno" || id === "ripple") if (e2.hp >= 1e6) bad.push(id + " 范围不够");
      } catch (err) { bad.push(id + " " + err.message); }
    });
  });
  check("六招清场技能都打得中", !bad.length, bad.join("; "));
  check("技能定义都有实现", Object.keys(W.TUNE.SKILLS).every(function (h) { return S.list(h).length === 6; }));
  g.fx = []; S.show(g, "sweep", 100, 100, 1, { area: 300 });
  check("联机能看到清场特效", g.fx.length > 0);

  /* 余烬 */
  p = field("vanguard"); var e = foeAt("wolf", 60, { hp: 1e6, maxHp: 1e6 }); p.ember = 0;
  g.hitFoe(e, 1, 1, false); var after = p.ember;
  g.flags.act1_done = false; p.ember = 0; g.hitFoe(e, 1, 1, false);
  check("通关第一幕后余烬攒得快", Math.abs(after / p.ember - C.ember) < 1e-6, after + "/" + p.ember);

  /* 按住连打 */
  p = field("vanguard"); e = foeAt("wolf", 70, { hp: 1e6, maxHp: 1e6, cd: 99 }); var swings = 0, s0 = W.Moveset.begin;
  W.Moveset.begin = function () { swings++; s0.apply(this, arguments); };
  for (i = 0; i < 90; i++) { p.stam = 100; e.x = p.x + 70; e.cd = 99; g.input = { attack: true }; tick(1); }
  g.input = {}; W.Moveset.begin = s0;
  check("按住攻击能连打", swings >= 3, swings);
  p = field("vanguard"); g.foes = [];
  for (i = 0; i < 40; i++) { g.input = { attack: true }; tick(1); }
  check("身边没怪时按住是蓄力", p.chargeT > 0 && p.atkAnim === 0, p.chargeT);
  g.input = {}; tick(2);
  p = arena("vanguard", "ante", [8, 12]); g.flags = { arena_ante: true }; e = foeAt("wolf", 70);
  check("第一幕不连打", H.autoAttack(g, p) === false);
  g.flags.act1_done = true; g.duel = { round: 1 };
  check("决斗不连打", H.autoAttack(g, p) === false);
  g.duel = null;

  /* 连杀 */
  p = field("vanguard"); p.souls = 0;
  for (i = 0; i < 6; i++) H.onKill(g, { x: p.x, y: p.y });
  check("连杀计数", g.streak.n === 6);
  g.streak.t = 0.001; tick(2);
  check("连杀结算龙魂", p.souls === 6 * C.streakSouls && !g.streak, p.souls);
  for (i = 0; i < 3; i++) H.onKill(g, { x: p.x, y: p.y });
  p.souls = 0; g.streak.t = 0.001; tick(2);
  check("连杀不够不给", p.souls === 0, p.souls);
  for (i = 0; i < 6; i++) H.onKill(g, { x: p.x, y: p.y });
  p.souls = 0; g.enter("ante", [8, 12]); g.mode = "play";
  check("换房间先结算连杀", p.souls === 6 * C.streakSouls, p.souls);
  H.onKill(g, { x: p.x, y: p.y, summoned: true });
  check("召唤物不算连杀", !g.streak);

  /* 血球 */
  p = field("vanguard"); g.foes = []; p.hp = 10; H.orb(g, p.x + 20, p.y - 30);
  for (i = 0; i < 40 && g.orbs.length; i++) tick(1);
  check("血球回血", p.hp > 10 && !g.orbs.length, p.hp);
  p.hp = p.maxHp; H.orb(g, p.x + 500, p.y - 30); tick(30);
  check("远处血球不吸", g.orbs.length === 1);
  g.orbs[0].t = C.orbLife; tick(2);
  check("血球会消失", g.orbs.length === 0);

  /* 可破坏物 */
  p = moss("moss_bog", [9, 13]); g.foes = [];
  check("苔庭有可破坏物", g.props.length > 0, g.props.length);
  var o = g.props[0], left = g.props.length, keep = Math.random; Math.random = function () { return 0.9; };
  var s1 = p.souls;
  g.hitArea(o.x - 30, o.y - 40, 60, 40, 1, 1, false);
  Math.random = keep;
  check("打碎给龙魂", p.souls > s1 && g.props.length === left - 1, p.souls - s1);
  H.draw(ctx, g, 1);
  g.enter("moss_bog", [9, 13]); g.mode = "play";
  check("打碎的不回来", g.props.length === left - 1, g.props.length);
  check("第一幕没有可破坏物", (function () { arena("vanguard", "ante", [8, 12]); return g.props.length === 0; })());

  /* 烬门 */
  p = moss("moss_hall", [8, 12]); g.foes = []; tick(10);
  var from = g.room.id;
  g.input = { portalPress: true }; tick(1); g.input = {};
  check("开始读条", p.portalT > 0, p.portalT);
  p.vx = 200; tick(1);
  check("移动打断读条", !(p.portalT > 0), p.portalT);
  p.vx = 0; tick(5);
  g.input = { portalPress: true }; tick(1); g.input = {};
  W.Moveset.hud(ctx, p);
  for (i = 0; i < 220 && g.room.id !== "camp"; i++) tick(1);
  check("读条完回到营地", g.room.id === "camp", g.room.id);
  check("位置记下了", g.flags.portal && g.flags.portal.room === from);
  check("门在营地出现", g.nearObject() && g.nearObject().kind === "emberdoor", g.nearObject() && g.nearObject().kind);
  check("提示穿过烬门", g.promptFor(g.nearObject()) === "穿过烬门");
  g.writeSave();
  check("门存进存档", JSON.parse(JSON.stringify(g.save)).flags.portal.room === from);
  g.interact(g.nearObject());
  for (i = 0; i < 120 && g.room.id === "camp"; i++) tick(1);
  check("穿门回到原地", g.room.id === from && !g.flags.portal, g.room.id);
  g.mode = "play"; g.pending = null;
  p = arena("vanguard", "camp", [16, 12]); g.foes = [];
  check("没开门时看不到门", !g.nearObject() || g.nearObject().kind !== "emberdoor");
  check("第一幕不能开门", PT.can(g) === false);
  g.flags.act1_done = true;
  check("营地里不能开门", PT.can(g) === false);
  p = field("vanguard"); g.run = { def: W.TUNE.RUNS.arena };
  check("挑战里不能开门", PT.can(g) === false);
  g.run = null; g.coop = true;
  check("联机不能开门", PT.can(g) === false);
  g.coop = false; g.boss = { active: true, dead: false };
  check("打首领时不能开门", PT.can(g) === false);
  g.boss = null;

  g.foes = []; g.shots = []; g.orbs = []; g.props = []; g.streak = null; g.input = {}; g.mode = "play";
};
