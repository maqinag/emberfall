/* 世界地图和篝火传送 */
window.__mapCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var M = W.WorldMap, CP = W.Camp, ctx = document.querySelector("canvas").getContext("2d");
  var ALL = ["gate", "fire1", "oath", "fire2", "camp", "moss", "rot", "oldtree", "nest"];

  function press(key) { var i = {}; i[key + "Press"] = true; g.input = i; tick(1); g.input = {}; }
  function lightAll() { ALL.forEach(function (id) { g.flags["fire_" + id] = true; }); }

  /* 看图 */
  arena("vanguard", "ante", [8, 12]); g.visited = { ante: true };
  check("只显示走过的房间", M.ids(g, "").join() === "ante", M.ids(g, "").join());
  check("没去过的区域不列出", M.areas(g).join() === "", M.areas(g).join());
  press("map");
  check("M 打开地图", g.mode === "map", g.mode);
  W.Modes.map.draw(ctx, g);
  press("left");
  check("只有一个区域时切换不崩", g.mode === "map" && g.cursor === 0, g.cursor);
  press("map");
  check("再按 M 关闭", g.mode === "play", g.mode);

  g.visited = { ante: true, moss_fire: true, moss_rot: true };
  check("两个区域都列出", M.areas(g).length === 2, M.areas(g).join());
  g.mode = "map"; g.cursor = 0;
  check("打开时落在当前区域", M.view(g) === "", M.view(g));
  press("right");
  check("右键切到苔庭", M.view(g) === "moss", M.view(g));
  W.Modes.map.draw(ctx, g);
  press("pause");
  check("Esc 关闭地图", g.mode === "play", g.mode);

  /* 在挑战房按 M 也不崩 */
  var deep = g.room; g.room = W.ROOMS.deep_a; g.mode = "map"; g.cursor = 0;
  check("深根里地图回到已知区域", M.view(g) === "", M.view(g));
  W.Modes.map.draw(ctx, g); g.room = deep; g.mode = "play";

  /* 全部房间都能算出位置 */
  var bad = [];
  Object.keys(W.ROOMS).forEach(function (id) {
    if (!W.ROOMS[id].map) return;
    M.links(id).forEach(function (to) { if (!W.ROOMS[to]) bad.push(id + ">" + to); });
  });
  check("出口都指向存在的房间", !bad.length, bad.join());
  check("相邻房间算出门", !!M.door([0, 2, 3, 1], [3, 2, 4, 1]), "");
  check("竖向相邻算出门", !!M.door([7, 2, 3, 2], [7, 4, 4, 1]), "");
  check("不相邻没有门", M.door([0, 0, 1, 1], [5, 5, 1, 1]) === null, "");
  check("只碰到角不算门", M.door([0, 0, 1, 1], [1, 1, 1, 1]) === null, "");

  /* 传送 */
  var p = arena("vanguard", "fire1", [5, 17]); g.foes = [];
  lightAll(); p.hp = 1;
  check("9 处篝火都能选", CP.fires(g).length === 9, CP.fires(g).length);
  g.rest({ kind: "fire", id: "fire1", x: 5, y: 17 });
  g.restItems.filter(function (x) { return x.label === "传送"; })[0].act();
  check("打开时停在脚下的火", CP.fires(g)[g.cursor].room === "fire1", g.cursor);
  W.Modes.travel.draw(ctx, g);
  for (var i = 0, seen = {}; i < 9; i++) { seen[CP.fires(g)[g.cursor].room] = true; W.Modes.travel.draw(ctx, g); press("right"); }
  check("方向键能走遍所有火", Object.keys(seen).length === 9, Object.keys(seen).length);
  var was = g.cursor; press("left"); press("right");
  check("左右互逆", g.cursor === was, g.cursor);
  press("pause");
  check("Esc 回到篝火菜单的传送项", g.mode === "rest" && g.restItems[g.cursor].label === "传送", g.mode);

  g.restItems.filter(function (x) { return x.label === "传送"; })[0].act();
  g.cursor = CP.fires(g).map(function (f) { return f.room; }).indexOf("moss_fire");
  press("interact"); tick(2);
  check("跨区域传送", g.room.id === "moss_fire" && g.mode === "play" && g.fire.room === "moss_fire", g.room.id);

  /* 没点过的火 */
  p = arena("vanguard", "fire1", [5, 17]); g.flags.fire_fire1 = true; g.mode = "travel"; g.cursor = 0;
  check("没点过的火不在列表", CP.fires(g).length === 1, CP.fires(g).length);
  g.cursor = 5; press("interact");
  check("光标越界不传送", g.room.id === "fire1", g.room.id);
  g.flags = {}; g.mode = "travel"; g.cursor = 0; press("interact");
  check("一处火都没有时退回菜单", g.mode === "rest", g.mode);
  g.mode = "play"; g.input = {};
};
