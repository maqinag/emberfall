/* 竞技场首领和难度曲线 */
window.__arenaCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var R = W.Run, A = W.TUNE.ARENA, D = W.TUNE.RUNS.arena;

  function at(f) { return { def: D, floor: f, uid: 0 }; }
  function near(a, b) { return Math.abs(a - b) < 1e-6; }
  function start(floor) {
    var p = arena("vanguard", "camp", [22, 12]);
    g.flags = { fire_camp: true }; g.foes = [];
    R.start(g, "arena");
    g.run.floor = floor - 1;
    R.advance(g);
    g.run.pause = 0;
    return g.player || p;
  }
  function clear() { g.foes.forEach(function (e) { e.dead = true; e.deathT = 0; }); }

  /* 出场顺序 */
  check("普通波没有首领", R.bossFor(at(4)) === null && R.bossFor(at(6)) === null);
  check("第 5 波断誓者", R.bossFor(at(5)) === "oath", R.bossFor(at(5)));
  check("第 10 波灰烬领主", R.bossFor(at(10)) === "ashlord");
  check("第 30 波林中古王", R.bossFor(at(30)) === "forestking");
  check("第 35 波循环回断誓者", R.bossFor(at(35)) === "oath");
  check("表里的首领都存在", A.bosses.every(function (id) { return !!W.TUNE.BOSSES[id]; }));
  check("爬塔不受影响", R.bossFor({ def: W.TUNE.RUNS.corridor1, floor: 2 }) === null);

  /* 强度 */
  check("第 1 波不加成", near(R.arenaPower(at(1)), 1));
  check("前 10 波按线性涨", near(R.arenaPower(at(10)), 1.72), R.arenaPower(at(10)));
  check("第 11 波开始复利", near(R.arenaPower(at(11)), 1.72 * 1.1), R.arenaPower(at(11)));
  var prev = 0, rising = true;
  for (var f = 1; f <= 80; f++) { var v = R.arenaPower(at(f)); rising = rising && v > prev; prev = v; }
  check("强度每波都上涨", rising);
  check("第二圈叠一层", near(R.arenaPower(at(31)) / R.arenaPower(at(30)), 1.1 * 1.35), R.arenaPower(at(31)) / R.arenaPower(at(30)));
  check("圈数从 31 波算起", R.lap(at(30)) === 0 && R.lap(at(31)) === 1 && R.lap(at(61)) === 2);
  g.coop = true;
  check("联机乘系数", near(R.power(g, at(1)), D.scale * W.TUNE.COOP_SCALE));
  g.coop = false;
  check("爬塔强度不变", near(R.power(g, { def: W.TUNE.RUNS.corridor1, floor: 3 }), 1.12));

  /* 怪量和精英 */
  check("前两波 2 只", R.waveSize(at(1)) === 2 && R.waveSize(at(2)) === 2);
  check("第 3 波 3 只", R.waveSize(at(3)) === 3);
  check("怪量封顶", R.waveSize(at(200)) === A.foesMax, R.waveSize(at(200)));
  check("精英概率封顶", near(R.eliteRate(at(500)), A.eliteMax));
  check("精英概率上涨", R.eliteRate(at(20)) > R.eliteRate(at(3)));
  check("词缀 14 波没有", R.affixCount(at(14)) === 0);
  check("词缀档位", R.affixCount(at(15)) === 1 && R.affixCount(at(30)) === 2 && R.affixCount(at(45)) === 3);
  check("20 波前一轮", R.waves(at(19)).length === 1);
  check("20 波起两轮", R.waves(at(20)).length === 2);
  var ids = {};
  for (var i = 0; i < 40; i++) R.waves(at(25))[0].forEach(function (x) { ids[x.id] = true; });
  check("后期出苔庭敌人", ids.treant || ids.sporeling, Object.keys(ids).join());
  check("后期怪都存在", Object.keys(ids).every(function (id) { return !!W.TUNE.FOES[id]; }), Object.keys(ids).join());

  /* 实打：每位首领在竞技场房间能出场和结束 */
  var bad = [];
  A.bosses.forEach(function (id, n) {
    var p = start((n + 1) * 5), flags = JSON.stringify(g.flags);
    try {
      tick(2);
      if (!g.boss || g.boss.key !== id) { bad.push(id + " 没出场"); return; }
      for (var q = 0; q < 300; q++) { p.iframe = 9; tick(1); }
      g.boss.hp = 1;
      g.boss.damage(99, 1, g, false);
      for (q = 0; q < 200 && g.boss; q++) { p.iframe = 9; g.foes.forEach(function (e) { if (!e.dead) e.damage(1e6, 1, g, false); }); tick(1); if (g.mode === "boon") { R.takeBoon(g, W.TUNE.BOONS[1]); } }
      if (g.run.floor !== (n + 1) * 5 + 1) bad.push(id + " 没进下一波 " + g.run.floor);
      if (g.boss) bad.push(id + " 血条没清");
      if (g.flags[id + "_dead"]) bad.push(id + " 写了主线标记");
      if (JSON.stringify(g.flags).indexOf("_oil") >= 0 && flags.indexOf("_oil") < 0) bad.push(id + " 发了灯油");
    } catch (err) { bad.push(id + " " + err.message); }
  });
  check("六位首领都能打完进下一波", !bad.length, bad.join("; "));

  /* 第二圈 */
  start(35); tick(2);
  check("第二圈首领带小怪", g.boss && g.foes.filter(function (e) { return !e.isBoss && !e.dead; }).length === A.escort, g.foes.length);
  start(5); tick(2);
  check("第一圈首领不带小怪", g.boss && g.foes.length === 1, g.foes.length);

  /* 词缀 */
  start(16); g.foes = [];
  R.spawn(g, [{ id: "wolf", x: 8, elite: true }, { id: "wolf", x: 20, elite: false }]);
  check("后期精英带词缀", g.foes[0].affix && g.foes[0].affix.length === 1, g.foes[0].affix);
  check("普通怪不带词缀", !g.foes[1].affix);
  start(6); g.foes = [];
  R.spawn(g, [{ id: "wolf", x: 8, elite: true }]);
  check("前期精英不带词缀", !g.foes[0].affix);

  /* 结算 */
  var p = start(12); p.souls = 0; g.foes = [];
  R.finish(g, false);
  check("结算算上首领", g.result.bosses === 2 && g.result.souls >= 11 * 60 + 2 * A.bossSouls, g.result.souls);
  W.Modes.runend && W.Modes.runend.draw(document.querySelector("canvas").getContext("2d"), g);
  check("结算记录最高波", g.flags.arena_best === 11, g.flags.arena_best);
  R.exit(g);
  g.mode = "play"; g.input = {}; g.foes = [];
  clear();
};
