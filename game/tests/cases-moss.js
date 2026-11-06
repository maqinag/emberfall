/* 第二幕用例。由 cases.js 在收尾前调用，共用它的场地工具 */
window.__mossCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var R = W.ROOMS, P = W.Physics, ids = Object.keys(R).filter(function (id) { return R[id].area === "moss"; });

  function stands(room, at) {
    P.compile(room, T);
    var x = at[0] * T + T / 2, y = at[1] * T;
    var inside = room.rects.some(function (r) { return !r.seal && P.overlap(x - 15, y - 60, 30, 59, r); });
    var ground = room.rects.concat(room.platRects).some(function (r) { return Math.abs(r.y - y) < 2 && x > r.x - 20 && x < r.x + r.w + 20; });
    return !inside && ground;
  }

  /* 地图 */
  var bad = [];
  ids.forEach(function (id) {
    R[id].exits.forEach(function (e) {
      if (!R[e.to]) bad.push(id + "→" + e.to + " 不存在");
      else if (!stands(R[e.to], e.at)) bad.push(id + "→" + e.to + " 落点 " + e.at);
    });
  });
  check("苔庭每个出口落点能站", bad.length === 0, bad.join("; "));
  var seen = { moss_mouth: 1 }, queue = ["moss_mouth"];
  while (queue.length) {
    R[queue.pop()].exits.forEach(function (e) {
      if (!seen[e.to]) { seen[e.to] = 1; queue.push(e.to); }
    });
  }
  check("苔庭房间全部连通", ids.every(function (id) { return seen[id]; }), ids.filter(function (id) { return !seen[id]; }));
  var oneWay = ids.filter(function (id) {
    return R[id].exits.some(function (e) { return e.side !== "B" && !R[e.to].exits.some(function (b) { return b.to === id; }); });
  });
  check("苔庭出口都能走回来", oneWay.length === 0, oneWay);
  var clash = {};
  ids.forEach(function (id) {
    var m = R[id].map;
    for (var x = m[0]; x < m[0] + m[2]; x++) for (var y = m[1]; y < m[1] + m[3]; y++) (clash[x + "," + y] = clash[x + "," + y] || []).push(id);
  });
  check("苔庭小地图不重叠", Object.keys(clash).every(function (c) { return clash[c].length === 1; }), Object.keys(clash).filter(function (c) { return clash[c].length > 1; }));

  /* 入口 */
  var p = arena("vanguard", "camp", [4, 12]);
  check("没通关看不到绳梯", !g.nearObject() || g.nearObject().kind !== "rope");
  g.flags.act1_done = true; tick(1);
  check("通关后绳梯出现", g.nearObject() && g.nearObject().kind === "rope");
  g.coop = true;
  check("联机时不能下苔庭", !g.nearObject() || g.nearObject().kind !== "rope");
  g.coop = false;
  g.interact(g.nearObject()); tick(60);
  check("顺绳下到苔庭", g.room.id === "moss_mouth", g.room.id);

  /* 同一面墙的两个出口 */
  p = arena("vanguard", "moss_fire", [3, 21]); p.x = 4; tick(40);
  check("火边下层左门回苔廊", g.room.id === "moss_hall", g.room.id);
  p = arena("vanguard", "moss_fire", [3, 9]); p.x = 4; tick(40);
  check("火边上层左门去树冠", g.room.id === "moss_canopy", g.room.id);

  /* 弹力菌 */
  p = arena("vanguard", "moss_mouth", [10, 17]); g.foes = [];
  var top = p.y, sx = 15.5 * T;
  p.x = sx; p.y = 17 * T; p.onGround = true; g.input = {};
  for (var i = 0; i < 90; i++) { tick(1); top = Math.min(top, p.y); }
  check("弹力菌不按跳也能过 6 格墙", 17 * T - top > 6 * T, (17 * T - top) / T);
  p = arena("vanguard", "moss_mouth", [10, 17]); g.foes = []; p.airJumps = 0;
  p.x = sx; p.y = 17 * T; p.onGround = true; tick(2);
  check("弹力菌补回空中跳", p.airJumps === p.maxAir() && p.vy < 0, p.airJumps);
  p = arena("vanguard", "moss_mouth", [10, 17]); g.foes = []; tick(10);
  check("离菌远不会被弹", p.onGround && p.vy >= 0, p.vy);

  /* 孢子雾 */
  p = arena("vanguard", "moss_bog", [16, 13]); g.foes = []; p.iframe = 99;
  var hp = p.hp; tick(60);
  check("雾里掉血", p.fogged && p.hp < hp, hp - p.hp);
  p.hp = 2; tick(600);
  check("雾不致死", p.hp >= 1 && !p.downed, p.hp);
  p = arena("vanguard", "moss_bog", [16, 13]); g.foes = []; p.stam = 0; p.stamWait = 0; tick(30);
  var slow = p.stam;
  p = arena("vanguard", "ante", [8, 12]); p.stam = 0; p.stamWait = 0; tick(30);
  check("雾里耐力回得慢", slow < p.stam * 0.7, slow + " / " + p.stam);
  p = arena("vanguard", "moss_bog", [16, 13]); g.foes = [];
  var n = W.Moss.burn(g, p.x, p.y - 40, 120); tick(2);
  check("火烧开雾", n > 0 && !p.fogged, n);
  for (var b = 0; b < 8.2 * 60; b++) { p.hp = p.maxHp; tick(1); }
  check("雾会合拢", p.fogged, g.fog.filter(function (c) { return c.burnT > 0; }).length);
  p = arena("mage", "moss_bog", [12, 13]); g.foes = []; p.flip = 1;
  var lit = g.fog.filter(function (c) { return c.burnT > 0; }).length;
  g.shoot({ x: p.x, y: p.y - 40, vx: 560, vy: 0, r: 12, dmg: 1, owner: "hero", kind: "orb", life: 1 }); tick(30);
  check("法球沿途烧雾", g.fog.filter(function (c) { return c.burnT > 0; }).length > lit);
  p = arena("vanguard", "ante", [8, 12]);
  check("没雾的房间不算中毒", !p.fogged && g.fog.length === 0);

  /* 根封 */
  p = arena("vanguard", "moss_fire", [12, 21]);
  var sealed = function () { return g.room.rects.some(function (r) { return r.seal; }); };
  check("根封默认关着", sealed());
  g.flags.sporemother_dead = g.flags.oldtree_dead = true; g.enter("moss_fire", [12, 21]);
  check("差一位守根者还关着", sealed());
  g.flags.lightqueen_dead = true; g.enter("moss_fire", [12, 21]);
  check("三位都倒下根封打开", !sealed());

  /* 敌人 */
  p = arena("vanguard", "moss_hall", [8, 12]); g.foes = [];
  var bug = foeAt("swarm", 180); bug.y = p.y - 120; bug.cd = 99; tick(90);
  check("虫群悬空不落地", !bug.onGround && bug.y < p.y - 40, p.y - bug.y);
  bug.cd = 0; bug.t = Object.assign({}, bug.t, { wind: 0.05 }); p.iframe = 0;
  hp = p.hp; for (i = 0; i < 90 && p.hp === hp; i++) { p.iframe = 0; tick(1); }
  check("虫群俯冲能打中人", p.hp < hp, hp - p.hp);
  p = arena("vanguard", "ante", [8, 12]); g.foes = [];
  var spore = foeAt("sporeling", 300); spore.cd = 0; g.fog = []; tick(240);
  check("孢囊妖落点留雾", g.fog.length > 0, g.fog.length);
  tick(60 * 6); spore.dead = true; g.foes = []; g.shots = []; tick(60 * 5);
  check("孢雾自己散掉", g.fog.length === 0, g.fog.length);
  var last = 0;
  ["swarm", "sporeling", "treant"].forEach(function (id) {
    arena("vanguard", "ante", [8, 12]); g.foes = [];
    var e = foeAt(id, 200); e.cd = 0; tick(120);
    if (isFinite(e.x) && isFinite(e.y)) last++;
  });
  check("三种新怪跑得起来", last === 3, last);
  g.foes = []; g.shots = []; g.fog = [];
  window.__mossCases2(k);
  window.__mossCases3(k);
  window.__reachCases(k);
  window.__gearCases(k);
  window.__jobCases(k);
  window.__loopCases(k);
  window.__wishCases(k);
  window.__aimCases(k);
  window.__perkCases(k);
  window.__mapCases(k);
  window.__arenaCases(k);
  window.__comboCases(k);
  window.__hordeCases(k);
  window.__lootCases(k);
  window.__riftCases(k);
  window.__statsCases(k);
  window.__hallCases(k);
  window.__chatCases(k);
  window.__expCases(k);
  window.__barCases(k);
  window.__artCases(k);
  window.__mouseCases(k);
  window.__webCases(k);
  window.__refineCases(k);
  window.__shopCases(k);
  window.__gemCases(k);
};
