/* 第一幕地图：房间单位是瓦片（T 像素），floor 指地面顶部所在行 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var T = 48;

  // 四周外墙，gaps 留出出口：L/R 是行区间，T/B 是列区间
  function frame(w, h, floor, gaps) {
    gaps = gaps || {};
    var s = [];
    function vert(x, gw, gap) {
      if (!gap) { s.push([x, 0, gw, h]); return; }
      s.push([x, 0, gw, gap[0]]);
      s.push([x, gap[1], gw, h - gap[1]]);
    }
    function horiz(y, gh, gap) {
      if (!gap) { s.push([0, y, w, gh]); return; }
      s.push([0, y, gap[0], gh]);
      s.push([gap[1], y, w - gap[1], gh]);
    }
    vert(0, 2, gaps.L);
    vert(w - 2, 2, gaps.R);
    horiz(0, 2, gaps.T);
    horiz(floor, h - floor, gaps.B);
    return s;
  }

  function room(id, name, w, h, floor, gaps, spec) {
    spec.id = id; spec.name = name; spec.w = w; spec.h = h; spec.floor = floor;
    spec.solids = frame(w, h, floor, gaps).concat(spec.solids || []);
    spec.plats = spec.plats || [];
    spec.exits = spec.exits || [];
    spec.foes = spec.foes || [];
    spec.objects = spec.objects || [];
    spec.torches = spec.torches || [];
    spec.spikes = spec.spikes || [];
    return spec;
  }

  var ROOMS = {};
  function add(r) { ROOMS[r.id] = r; }

  add(room("gate", "城门废墟", 40, 15, 12, { R: [8, 12] }, {
    map: [0, 2, 3, 1], tint: "#6a7ea8",
    solids: [[12, 10, 5, 2], [22, 11, 4, 1]],
    plats: [[17, 8, 4]],
    torches: [[5, 7], [20, 6], [33, 7]],
    objects: [{ kind: "fire", id: "gate", x: 6, y: 12 }, { kind: "stele", x: 8, y: 12, talk: "stele_gate" }, { kind: "chest", id: "gate", x: 19, y: 8, gives: { souls: 40 } }],
    exits: [{ side: "R", to: "hall", at: [3, 12] }]
  }));

  add(room("hall", "外城回廊", 50, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [3, 2, 4, 1], tint: "#8a6a58",
    solids: [[14, 10, 8, 2], [30, 10, 6, 2]],
    plats: [[23, 8, 4], [38, 8, 5]],
    torches: [[9, 7], [26, 6], [44, 7]],
    foes: [["rat", 11, 12], ["rat", 26, 12], ["wolf", 42, 12]],
    objects: [{ kind: "chest", id: "hall", x: 41, y: 8, gives: { relic: "wind_boots" } }],
    exits: [{ side: "L", to: "gate", at: [36, 12] }, { side: "R", to: "fire1", at: [3, 17] }]
  }));

  add(room("fire1", "守灯人的火", 32, 20, 17, { L: [13, 17], R: [4, 8], B: [24, 28] }, {
    map: [7, 2, 3, 2], tint: "#c9804a",
    solids: [[8, 15, 5, 2], [22, 8, 8, 1]],
    plats: [[15, 11, 4]],
    torches: [[18, 6], [28, 13]],
    objects: [{ kind: "fire", id: "fire1", x: 5, y: 17 }, { kind: "npc", who: "atai", x: 3, y: 17, talk: "atai_first" },
      { kind: "shop", x: 15, y: 17 },
      { kind: "chest", id: "fire1", x: 24, y: 8, gives: { relic: "soul_cup" } }],
    exits: [{ side: "L", to: "hall", at: [46, 12] }, { side: "R", to: "belfry", at: [3, 31] },
      { side: "B", to: "cellar", at: [41, 13] }]
  }));

  add(room("cellar", "酒窖", 46, 16, 13, { L: [10, 13], R: [9, 13], T: [6, 10] }, {
    map: [7, 4, 4, 1], tint: "#5a6a4a",
    arena: { l: 14, r: 34, souls: 80, waves: [[["slime", 17], ["rat", 31]], [["spider", 16], ["slime", 31]]] },
    fake: [[0, 10, 2, 3]],
    plats: [[10, 11, 4], [5, 9, 4], [10, 7, 4], [6, 5, 4], [6, 3, 3]],
    torches: [[22, 8], [36, 8]],
    foes: [["slime", 17, 13], ["rat", 25, 13], ["slime", 32, 13], ["spider", 38, 13]],
    exits: [{ side: "T", to: "fire1", at: [21, 17] }, { side: "L", to: "scribe", at: [12, 9] },
      { side: "R", to: "crypt", at: [3, 15] }]
  }));

  add(room("scribe", "书记密室", 16, 12, 9, { L: [6, 9], R: [6, 9] }, {
    map: [6, 4, 1, 1], tint: "#b89a5a",
    cracks: [{ id: "archive", x: 0, y: 6, w: 2, h: 3 }],
    torches: [[4, 5]],
    objects: [{ kind: "npc", who: "wenqiu", x: 7, y: 9, talk: "wenqiu" }, { kind: "chest", id: "scribe", x: 4, y: 9, gives: { relic: "ember_ring" } }],
    exits: [{ side: "R", to: "cellar", at: [3, 13] }, { side: "L", to: "archive", at: [12, 9] }]
  }));

  add(room("archive", "焚余书库", 16, 12, 9, { R: [6, 9] }, {
    map: [5, 4, 1, 1], tint: "#b89a5a",
    torches: [[8, 5]],
    objects: [{ kind: "stele", x: 8, y: 9, talk: "stele_archive" }, { kind: "chest", id: "archive", x: 4, y: 9, gives: { relic: "breaker" } }],
    exits: [{ side: "R", to: "scribe", at: [3, 9] }]
  }));

  add(room("crypt", "地牢回廊", 46, 18, 15, { L: [11, 15], R: [8, 15], B: [16, 22] }, {
    map: [11, 4, 4, 2], tint: "#5a5e7e",
    solids: [[16, 17, 6, 1], [30, 13, 5, 2]],
    plats: [[18, 13, 2]],
    spikes: [[16, 16, 6]],
    torches: [[10, 9], [27, 9], [40, 8]],
    foes: [["imp", 11, 15], ["scaleguard", 27, 15], ["wolf", 39, 15, 1]],
    objects: [{ kind: "chest", id: "crypt", x: 32, y: 13, gives: { flask: 1 } }],
    exits: [{ side: "L", to: "cellar", at: [42, 13] }, { side: "R", to: "oath", at: [3, 12] }]
  }));

  add(room("oath", "断誓者的囚室", 30, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [15, 4, 2, 2], tint: "#7e4a5a",
    boss: "oath",
    cracks: [{ id: "vault", x: 28, y: 8, w: 2, h: 4 }],
    torches: [[8, 6], [21, 6]],
    objects: [{ kind: "altar", x: 26, y: 12, grants: "djump", needs: "oath_dead" }, { kind: "fire", id: "oath", x: 14, y: 12, needs: "oath_dead" }],
    exits: [{ side: "L", to: "crypt", at: [42, 15] }, { side: "R", to: "vault", at: [3, 12] }]
  }));

  add(room("vault", "誓约宝库", 18, 15, 12, { L: [8, 12] }, {
    map: [17, 4, 1, 1], tint: "#7e4a5a",
    torches: [[9, 6]],
    objects: [{ kind: "chest", id: "vault", x: 13, y: 12, gives: { flask: 1 } }, { kind: "chest", id: "vault2", x: 9, y: 12, gives: { souls: 600 } }],
    exits: [{ side: "L", to: "oath", at: [26, 12] }]
  }));

  var bellPlats = [];
  [[6, 28], [14, 25], [6, 22], [14, 19], [6, 16], [14, 13], [8, 10]].forEach(function (p) { bellPlats.push([p[0], p[1], 6]); });
  add(room("belfry", "钟楼", 24, 34, 31, { L: [27, 31], R: [3, 7] }, {
    map: [10, 0, 2, 2], tint: "#6a7ea8",
    lifts: [{ id: "belfry", x: 3, w: 3, top: 10, bottom: 31, speed: 170 }],
    solids: [[17, 7, 5, 1]],
    plats: bellPlats,
    torches: [[12, 26], [12, 14]],
    foes: [["imp", 8, 22], ["wolf", 16, 19], ["imp", 16, 13]],
    objects: [{ kind: "npc", who: "atai", x: 19, y: 31, talk: "atai_belfry", once: "belfry_seen" }, { kind: "chest", id: "belfry", x: 9, y: 10, gives: { relic: "iron_heart" } },
      { kind: "lever", id: "belfry", x: 19, y: 7, text: "塔下传来铁链声。西侧的升降梯动了" }],
    exits: [{ side: "L", to: "fire1", at: [27, 8] }, { side: "R", to: "wall", at: [3, 12] }]
  }));

  add(room("wall", "高墙走道", 56, 15, 12, { L: [8, 12], R: [8, 12], B: [20, 24] }, {
    map: [12, 0, 5, 1], tint: "#7a88b0", open: true,
    arena: { l: 41, r: 54, souls: 160, waves: [[["cinderhound", 43], ["imp", 52]], [["dragonspawn", 43], ["spider", 52]]] },
    solids: [[34, 10, 6, 2]],
    plats: [[20, 9, 4], [45, 8, 4]],
    torches: [[12, 8], [50, 8]],
    foes: [["cinderhound", 13, 12], ["cinderhound", 30, 12], ["dragonspawn", 43, 12], ["imp", 47, 12]],
    objects: [{ kind: "chest", id: "wall", x: 47, y: 8, gives: { relic: "hunter_fang" } }],
    exits: [{ side: "L", to: "belfry", at: [20, 7] }, { side: "R", to: "fire2", at: [3, 12] },
      { side: "B", to: "fire1", at: [26, 8] }]
  }));

  add(room("fire2", "第二堆火", 26, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [17, 0, 2, 1], tint: "#c9804a",
    torches: [[6, 7], [20, 7]],
    objects: [{ kind: "fire", id: "fire2", x: 12, y: 12 }],
    exits: [{ side: "L", to: "wall", at: [52, 12] }, { side: "R", to: "keep", at: [3, 17] }]
  }));

  add(room("keep", "内庭", 46, 20, 17, { L: [13, 17], R: [13, 17] }, {
    map: [19, 0, 4, 2], tint: "#8a5a4a",
    arena: { l: 29, r: 44, souls: 240, waves: [[["scaleguard", 31], ["imp", 42]], [["dragonspawn", 31], ["spider", 42], ["imp", 37]]] },
    solids: [[20, 15, 8, 2]],
    plats: [[10, 13, 5], [31, 12, 5], [22, 11, 4]],
    torches: [[6, 9], [23, 6], [40, 9]],
    foes: [["scaleguard", 15, 17], ["imp", 33, 12], ["golem", 36, 17, 1], ["spider", 41, 17]],
    objects: [{ kind: "chest", id: "keep", x: 24, y: 11, gives: { flask: 1 } },
      { kind: "chest", id: "keep2", x: 12, y: 13, gives: { weaponSlot: 2, souls: 300 } }],
    exits: [{ side: "L", to: "fire2", at: [22, 12] }, { side: "R", to: "ante", at: [3, 12] }]
  }));

  add(room("ante", "王座前厅", 30, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [23, 0, 2, 1], tint: "#a8583a",
    arena: { l: 4, r: 27, souls: 300, waves: [[["cinderhound", 7], ["cinderhound", 25]], [["imp", 6], ["imp", 25], ["scaleguard", 12]]] },
    torches: [[7, 6], [15, 6], [23, 6]],
    foes: [["dragonspawn", 21, 12, 1]],
    objects: [{ kind: "stele", x: 15, y: 12, talk: "stele_ante" }],
    exits: [{ side: "L", to: "keep", at: [42, 17] }, { side: "R", to: "throne", at: [3, 13] }]
  }));

  add(room("throne", "焚烬王座", 36, 16, 13, { L: [9, 13], R: [9, 13] }, {
    map: [25, 0, 3, 2], tint: "#d8602a",
    boss: "ashlord",
    torches: [[8, 6], [18, 5], [28, 6]],
    exits: [{ side: "L", to: "ante", at: [26, 12] }, { side: "R", to: "rift", at: [3, 12], needs: "ashlord_dead" }]
  }));

  add(room("rift", "崖心裂口", 20, 15, 12, { L: [8, 12] }, {
    map: [28, 0, 1, 2], tint: "#5a8a6a",
    objects: [{ kind: "npc", who: "atai", x: 12, y: 12, talk: "atai_end", ending: true }],
    exits: [{ side: "L", to: "throne", at: [32, 13] }]
  }));

  // 大厅和挑战房：不进地图（没有 map 字段）。末灯营地在崖顶，没有天花板
  add(room("camp", "末灯营地", 52, 15, 12, { T: [0, 52] }, {
    tint: "#c9804a", open: true, camUp: 46,
    glow: [[26, 5.4, 700], [12.6, 10, 240], [30.4, 10, 240], [43.4, 10, 240], [36, 10, 300]],
    objects: [{ kind: "rope", x: 3.5, y: 12, needs: "act1_done", to: "moss_mouth", at: [5, 17], label: "顺绳下到苔庭" }, { kind: "npc", who: "atai", x: 7, y: 12, talk: "atai_camp" }, { kind: "fire", id: "camp", x: 10, y: 12 }, { kind: "emberdoor", x: 16, y: 12 },
      { kind: "npc", who: "refugee", v: 0, x: 14, y: 12, talk: "refugee_a" }, { kind: "shop", x: 18, y: 12 }, { kind: "board", x: 22, y: 12 },
      { kind: "npc", who: "wenqiu", x: 24, y: 12, talk: "wenqiu_camp" }, { kind: "build", x: 27.5, y: 12 }, { kind: "npc", who: "refugee", v: 1, x: 31, y: 12, talk: "refugee_b" },
      { kind: "wishlamp", x: 33.5, y: 12, needs: "elements" }, { kind: "portal", x: 36, y: 12 }, { kind: "nest", x: 39.5, y: 12 }, { kind: "npc", who: "refugee", v: 2, x: 42, y: 12, talk: "refugee_c" }, { kind: "netstone", x: 47, y: 12 }]
  }));
  add(room("rift_a", "裂隙 · 囚道", 30, 15, 12, {}, {
    tint: "#5a5e7e", plats: [[7, 8, 5], [18, 8, 5]], torches: [[6, 6], [15, 5], [24, 6]]
  }));
  add(room("rift_b", "裂隙 · 残庭", 30, 15, 12, {}, {
    tint: "#8a5a4a", plats: [[4, 9, 4], [22, 9, 4], [13, 7, 4]], torches: [[9, 6], [21, 6]]
  }));
  add(room("rift_c", "裂隙 · 灰座", 30, 15, 12, {}, {
    tint: "#d8602a", torches: [[6, 5], [15, 5], [24, 5]]
  }));

  G.World = G.World || {};
  G.World.T = T;
  G.World.ROOMS = ROOMS;
  G.World.addRoom = function (id, name, w, h, floor, gaps, spec) { add(room(id, name, w, h, floor, gaps, spec)); };
  G.World.START = { room: "gate", at: [4, 12] };
})();
