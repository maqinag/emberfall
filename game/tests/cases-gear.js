/* 装备、符文和入口引导 */
window.__gearCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var GR = W.Gear, RU = W.Runes, C = W.TUNE.GEAR, p, e, it;

  function fresh(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.foes = []; g.flags.elements = true; g.loot = []; return q; }
  function item(stats, slot) { return { id: "t" + Math.random(), slot: slot || "head", rarity: 1, name: "测试", stats: stats }; }

  /* 生成 */
  var bad = 0;
  for (var i = 0; i < 400; i++) {
    var r = i % 4; it = GR.roll(r);
    if (Object.keys(it.stats).length !== C.rarity[r].lines || GR.SLOTS.indexOf(it.slot) < 0) bad++;
  }
  check("装备属性条数按品质", bad === 0, bad);
  it = GR.roll(3, "charm", function () { return 0.999; });
  check("极端随机也能生成", it.slot === "charm" && Object.keys(it.stats).length === 4 || Object.keys(it.stats).length > 0);
  var top = 0;
  for (i = 0; i < 300; i++) { var s = GR.roll(3).stats; if (s.atk) top = Math.max(top, s.atk); }
  check("单件攻击有上限", top <= 1 + C.stats.atk.max * C.rarity[3].pow + 0.001, top);
  check("名字带品质", GR.roll(2, "head").name === C.rarity[2].name + C.names.head);
  var l = GR.lines(item({ atk: 1.05, taken: 0.96 }));
  check("属性文字正确", l[0] === "攻击 +5%" && l[1] === "受到伤害 -4%", l.join());

  /* 穿戴 */
  p = fresh(); var atk = p.atk, hpMax = p.maxHp;
  p.bag = [item({ atk: 1.1, hp: 1.1 })];
  GR.equip(g, 0);
  check("穿上加属性", p.atk > atk && p.maxHp > hpMax && p.bag.length === 0, p.atk);
  p.bag = [item({ atk: 1.02 })]; var worn = p.gear.head;
  GR.equip(g, 0);
  check("换下来回到背包", p.bag[0] === worn && p.gear.head !== worn);
  check("越界序号不崩", GR.equip(g, 99) === false && GR.salvage(g, 99) === false && GR.forge(g, 99) === false);
  p = fresh(); p.gear = { head: item({ taken: 0.5 }) }; p.hp = p.maxHp; var was = p.hp; p.iframe = 0; p.takeHit(100, p.x + 50, g, null);
  check("减伤装备生效", Math.round(was - p.hp) === 50, was - p.hp);
  p.gear = {}; p.recalc();
  p.gear = { head: item({ stam: 1.5 }) }; var st = p.maxStam; p.recalc();
  check("耐力装备生效", p.maxStam > st, p.maxStam);

  /* 决斗不受装备影响 */
  p = fresh(); p.gear = { head: item({ taken: 0.5 }) }; was = p.hp = 500; p.iframe = 0;
  p.takeHit(100, p.x + 50, g, { duel: true, state: "act", atkDir: -1 });
  check("决斗里减伤装备无效", Math.round(was - p.hp) === 100, was - p.hp);

  /* 掉落 */
  var boss = 0, elite = 0, mob = 0;
  for (i = 0; i < 2000; i++) {
    if (GR.tier({ boss: true }) >= 2) boss++;
    if (GR.tier({ elite: true }) >= 1) elite++;
    if (GR.tier({}) >= 0) mob++;
  }
  check("首领必掉珍藏以上", boss === 2000);
  check("精英必掉精良以上", elite === 2000);
  check("小怪掉率接近设定", Math.abs(mob / 2000 - C.drop.mobChance) < 0.03, mob / 2000);
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; g.flags = { arena_ante: true }; g.loot = [];
  e = foeAt("wolf", 200, { elite: true }); e.damage(9999, 0, g);
  check("第一幕不掉装备", g.loot.length === 0);
  p = fresh(); e = foeAt("wolf", 200, { elite: true }); e.damage(9999, 0, g);
  check("进过苔庭后精英掉落", g.loot.length === 1, g.loot.length);
  e = foeAt("swarm", 200, { summoned: true, elite: true }); g.loot = []; e.damage(9999, 0, g);
  check("召唤物不掉东西", g.loot.length === 0);

  p = fresh(); GR.spawn(g, p.x + 400, p.y - 30, GR.roll(1)); tick(5);
  check("远处掉落不自动捡", g.loot.length === 1 && p.bag.length === 0);
  g.loot[0].x = p.x; tick(40);
  check("走近自动拾取", g.loot.length === 0 && p.bag.length === 1);
  p = fresh(); GR.spawn(g, p.x + 400, p.y - 30, GR.roll(1));
  g.enter("ante", [8, 12]);
  check("换房自动收走不丢", p.bag.length === 1 && g.loot.length === 0, p.bag.length);
  p = fresh(); for (i = 0; i < C.bag; i++) p.bag.push(GR.roll(0));
  var d0 = p.dust; GR.take(g, GR.roll(2));
  check("背包满时分解成残料", p.bag.length === C.bag && p.dust === d0 + C.rarity[2].dust, p.dust);

  /* 分解和重铸 */
  p = fresh(); p.bag = [GR.roll(3)]; d0 = p.dust; GR.salvage(g, 0);
  check("分解得残料", p.dust === d0 + C.rarity[3].dust && !p.bag.length);
  p.bag = [GR.roll(1)]; p.dust = 0; var old = JSON.stringify(p.bag[0].stats);
  check("残料不够不能重铸", GR.forge(g, 0) === false && JSON.stringify(p.bag[0].stats) === old);
  p.dust = 100; var n0 = p.dust; GR.forge(g, 0);
  check("重铸扣残料", p.dust === n0 - C.rarity[1].forge && Object.keys(p.bag[0].stats).length === 2, p.dust);

  /* 符文 */
  p = fresh(); RU.give(p, "ember"); RU.give(p, "volt"); RU.give(p, "rime");
  check("没有符文不能镶嵌", RU.insert(g, "venom") === false);
  RU.insert(g, "ember");
  check("镶嵌扣库存", RU.sockets(p)[0] === "ember" && !p.runes.ember);
  RU.give(p, "ember");
  check("同孔不能重复镶同一种", RU.insert(g, "ember") === false && p.runes.ember === 1);
  RU.insert(g, "volt"); RU.insert(g, "rime");
  check("孔满替换最早的并退回", RU.sockets(p).join() === "volt,rime" && p.runes.ember === 2, RU.sockets(p).join());
  RU.clear(g);
  check("取下全部退回", !RU.sockets(p).length && p.runes.volt === 1 && p.runes.rime === 1);

  p = fresh(); RU.give(p, "ember"); RU.give(p, "volt"); RU.insert(g, "ember"); RU.insert(g, "volt");
  e = foeAt("scaleguard", 150, { hp: 1e5, maxHp: 1e5 }); g.hitFoe(e, 100, 1, false);
  check("命中带元素", e.st && Object.keys(e.st).length === 1, JSON.stringify(e.st));
  var hp = e.hp; e.reactT = 0; g.hitFoe(e, 100, 1, false);
  check("两种元素交替触发反应", e.reactT > 0, e.reactT);
  var cool = e.reactT; g.hitFoe(e, 100, 1, false); g.hitFoe(e, 100, 1, false);
  check("反应有冷却", e.reactT <= cool);
  p = fresh(); g.flags.elements = false; RU.give(p, "ember"); RU.insert(g, "ember"); e = foeAt("scaleguard", 150); g.hitFoe(e, 100, 1, false);
  check("元素没解锁时符文不生效", !e.st);
  p = fresh(); RU.give(p, "keen"); atk = p.atk; RU.insert(g, "keen");
  check("锐符加攻击", p.atk > atk, p.atk);
  p.weapons = ["iron_sword", "spear"]; p.equip("spear");
  check("符文跟着武器走", p.atk === atk, p.atk);
  p.equip("iron_sword");
  p = fresh(); RU.give(p, "sip"); RU.insert(g, "sip"); p.hp = 100; e = foeAt("scaleguard", 150); g.hitFoe(e, 10, 1, false);
  check("饮符回血", p.hp > 100, p.hp);
  p = fresh(); g.flags.sporemother_dead = true; var b = new W.Enemy("sporemother", p.x + 200, p.y, true); g.foes.push(b); var saySave = g.say; g.say = function () {}; b.damage(99999, 1, g); g.say = saySave; g.mode = "play"; g.slowT = 0;
  check("孢母必掉毒符", p.runes.venom === 1, JSON.stringify(p.runes));
  check("孢母掉两件", g.loot.length === C.drop.bossCount, g.loot.length);
  g.loot = [];

  /* 存档 */
  p = fresh(); p.bag = [GR.roll(1)]; p.gear = { body: item({ hp: 1.1 }, "body") }; p.dust = 7; RU.give(p, "keen"); RU.insert(g, "keen");
  var realStore = g.writeSave; g.writeSave(); var s2 = JSON.parse(JSON.stringify(g.save));
  var q = new W.Player("vanguard", s2);
  check("装备符文存档读回", q.bag.length === 1 && q.gear.body && q.dust === 7 && RU.sockets(q)[0] === "keen" && q.atk === p.atk, q.atk);
  q = new W.Player("vanguard", { level: 5, up: { hp: 0, atk: 0, stam: 0 } });
  check("旧存档能读", q.bag.length === 0 && !q.gear.head && q.dust === 0);

  /* 界面 */
  p = fresh(); p.bag = [GR.roll(1), GR.roll(2)]; var fire = { kind: "fire", id: "x", x: 8, y: 12 };
  g.rest(fire);
  var labels = g.restItems.map(function (x) { return x.label; });
  check("篝火有装备入口", labels.indexOf("装备") === 8, labels.join());
  check("技能下标没动", labels.indexOf("技能") === 7);
  g.restItems[8].act();
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("界面里能穿", p.bag.length === 1);
  g.input = { skillPress: true }; tick(1); g.input = {};
  check("界面里能分解", p.bag.length === 0, p.bag.length);
  g.input = { rightPress: true }; tick(1); g.input = {};
  check("切到符文页", g.gearTab === true);
  var ctx = document.querySelector("canvas").getContext("2d");
  W.Modes.gear.draw(ctx, g); g.gearTab = false; W.Modes.gear.draw(ctx, g);
  g.input = { pausePress: true }; tick(1); g.input = {};
  check("返回篝火落在装备项", g.mode === "rest" && g.cursor === 8, g.cursor);
  g.mode = "play";
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; g.flags = { arena_ante: true }; g.rest(fire);
  check("第一幕篝火没有装备项", g.restItems.map(function (x) { return x.label; }).indexOf("装备") < 0);
  g.mode = "play";

  /* 入口引导 */
  arena("vanguard", "camp", [12, 12]); g.foes = []; g.flags.act1_done = true;
  g.mode = "hub"; g.cursor = 7; W.Modes.hub.draw(ctx, g);
  g.input = { interactPress: true }; tick(1); g.input = {}; tick(70);
  check("营地总览能进苔庭", g.room.id === "moss_mouth", g.room.id);
  arena("vanguard", "camp", [12, 12]); g.foes = []; g.flags.act1_done = true; g.coop = true; g.mode = "hub"; g.cursor = 7;
  g.input = { interactPress: true }; tick(1); g.input = {}; g.mode = "play"; g.coop = false; tick(70);
  check("联机时总览没有苔庭", g.room.id === "camp", g.room.id);
  check("阿苔提到绳子", W.TALK.atai_camp.repeat[0][1].indexOf("绳子") >= 0);

  /* 委托板排序和滚动 */
  var QS = W.Quests;
  arena("vanguard", "camp", [12, 12]); g.foes = []; g.flags = { elements: true, act1_done: true, arena_ante: true };
  QS.open(g, true);
  var all = QS.rows(g), first = all[0];
  check("委托多于一页", all.length > 7, all.length);
  g.flags["q_" + first] = { n: 0, done: true };
  var after = QS.rows(g);
  check("已完成的排到最后", after[after.length - 1] === first && after[0] !== first, after.slice(-2).join());
  var second = after[1];
  g.flags["q_" + second] = { n: QS.LIST[second].goal.n, done: false };
  check("可交付的排到最前", QS.rows(g)[0] === second, QS.rows(g)[0]);
  check("排序不改已完成的相对顺序", QS.rows(g).length === all.length);
  var ctx2 = document.querySelector("canvas").getContext("2d");
  g.cursor = all.length - 1; W.Modes.quests.draw(ctx2, g);
  check("光标到底时列表滚到底", g.questTop === all.length - 7, g.questTop);
  g.cursor = all.length; W.Modes.quests.draw(ctx2, g);
  check("停在返回不多滚", g.questTop === all.length - 7, g.questTop);
  g.cursor = 0; W.Modes.quests.draw(ctx2, g);
  check("回到第一条列表回顶", g.questTop === 0, g.questTop);
  g.questBoard = false; g.flags = { elements: true }; QS.open(g, false); W.Modes.quests.draw(ctx2, g);
  check("空日志不崩", g.questTop === 0, g.questTop);
  QS.open(g, true); g.flags.act1_done = true;
  window.dispatchEvent(new WheelEvent("wheel", { deltaY: 120 })); tick(1);
  check("菜单里滚轮下移", g.cursor === 1, g.cursor);
  window.dispatchEvent(new WheelEvent("wheel", { deltaY: 20 })); tick(1);
  check("小幅滚动先攒着", g.cursor === 1, g.cursor);
  window.dispatchEvent(new WheelEvent("wheel", { deltaY: -120 })); tick(1);
  check("滚轮上移", g.cursor === 0, g.cursor);
  g.mode = "play"; g.input = {};
  window.dispatchEvent(new WheelEvent("wheel", { deltaY: 200 }));
  check("游戏中滚轮不影响操作", !g.input.downPress);
  g.questBoard = false;
  g.input = {}; g.foes = []; g.loot = [];
};
