/* 主线可达性：用真实的玩家物理搜索，从房间入口只靠跳跃和二段跳能不能走到出口 */
window.__reachCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, P = W.Physics, DT = 1 / 60;
  var ACTIONS = [];
  [-1, 0, 1].forEach(function (d) {
    if (d) ACTIONS.push({ d: d, walk: 14 });
    [0, 12, 22].forEach(function (dj) { ACTIONS.push({ d: d, jump: true, dj: dj }); });
  });

  function exitOf(p, r) {
    var pw = r.w * T, ph = r.h * T;
    var side = p.x < 10 ? "L" : p.x > pw - 10 ? "R" : p.y - p.h < 6 ? "T" : p.y > ph + 40 ? "B" : null;
    if (!side) return null;
    var row = p.y / T;
    return r.exits.filter(function (x) { return x.side === side && (!x.rows || (row > x.rows[0] && row <= x.rows[1] + 0.1)); })[0] || { dead: true };
  }

  function play(p, r, a, s) {
    p.x = s.x; p.y = s.y; p.vx = 0; p.vy = 0; p.onGround = true; p.coyote = 0.1; p.airJumps = p.maxAir(); p.jumpBuf = 0; p.sprung = false; p.rollT = 0; p.wallT = 0;
    for (var f = 0; f < 200; f++) {
      g.input = { left: a.d < 0, right: a.d > 0, jump: !!a.jump, jumpPress: !!a.jump && (f === 0 || (a.dj && f === a.dj)) };
      p.update(DT, g);
      W.Moss.update(g, DT);
      var ex = exitOf(p, r);
      if (ex) return { exit: ex };
      if (r.spikeRects.some(function (q) { return P.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, q); })) return null;
      if (a.walk && f >= a.walk) { if (p.onGround) return { x: p.x, y: p.y }; g.input = {}; }
      else if (!a.walk && f > 3 && p.onGround) return { x: p.x, y: p.y };
    }
    return null;
  }

  function reach(from, at, to, abilities) {
    g.enter(from, at);
    g.foes = []; g.boss = null; g.mode = "play";
    var r = g.room, p = g.player;
    p.abilities = abilities; p.iframe = 1e9;
    var open = [{ x: at[0] * T + T / 2, y: at[1] * T }], seen = {}, n = 0;
    while (open.length && n < 2500) {
      var s = open.pop();
      for (var i = 0; i < ACTIONS.length; i++) {
        n++;
        var res = play(p, r, ACTIONS[i], s);
        if (!res) continue;
        if (res.exit) { if (res.exit.to === to) return true; continue; }
        var key = Math.round(res.x / 24) + "," + Math.round(res.y / 24);
        if (!seen[key]) { seen[key] = 1; open.push(res); }
      }
    }
    return false;
  }

  var dead = { arena_ante: true, elements: true, arena_moss_bog: true, arena_moss_ante: true };
  W.ROOT_KEYS.concat(["forestking_dead"]).forEach(function (f) { dead[f] = true; });
  var ROUTE = [
    ["moss_mouth", [5, 17], "moss_hall"], ["moss_hall", [3, 12], "moss_fire"],
    ["moss_fire", [3, 21], "moss_bog"], ["moss_fire", [26, 21], "moss_canopy"], ["moss_fire", [26, 21], "moss_hollow"], ["moss_fire", [3, 21], "moss_ante"],
    ["moss_bog", [3, 13], "moss_nursery"], ["moss_nursery", [3, 17], "moss_rot"],
    ["moss_hollow", [3, 33], "moss_belly"], ["moss_belly", [3, 12], "moss_oldtree"],
    ["moss_canopy", [56, 13], "moss_wind"], ["moss_wind", [36, 17], "moss_nest"],
    ["moss_ante", [4, 12], "moss_king"], ["moss_king", [3, 13], "moss_end"],
    ["moss_hall", [44, 12], "moss_mouth"], ["moss_bog", [50, 13], "moss_fire"], ["moss_wind", [21, 5], "moss_canopy"], ["moss_hollow", [22, 8], "moss_fire"], ["moss_canopy", [3, 13], "moss_fire"]
  ];
  k.arena("vanguard", "ante", [8, 12]);
  g.flags = dead;
  ROUTE.forEach(function (r) {
    var t0 = performance.now(), ok = reach(r[0], r[1], r[2], { djump: true });
    check("能走到 " + r[0] + " → " + r[2], ok, Math.round(performance.now() - t0) + "ms");
  });
  [["moss_fire", [31, 9], "moss_cache_w", "壁跳"], ["moss_wind", [19, 11], "moss_cache_h", "藤钩"], ["moss_oldtree", [24, 12], "moss_cache_s", "潜根"]].forEach(function (r) {
    check("没有" + r[3] + "到不了 " + r[2], !reach(r[0], r[1], r[2], { djump: true }));
  });
  g.input = {};
};
