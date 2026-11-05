/* 第二幕地图：根下之火是中心，三条根脉任意顺序打。守根者和隐藏房后续接入 */
(function () {
  "use strict";

  var W = window.G.World;
  var ROOT_KEYS = ["sporemother_dead", "oldtree_dead", "lightqueen_dead"];

  function moss(id, name, w, h, floor, gaps, spec) {
    spec.area = "moss";
    spec.theme = "moss";
    W.addRoom(id, name, w, h, floor, gaps, spec);
  }

  // 入口
  moss("moss_mouth", "裂口根道", 40, 20, 17, { R: [13, 17] }, {
    map: [0, 3, 3, 2], tint: "#5a8a5a",
    solids: [[18, 11, 5, 6]],
    shrooms: [[15.5, 17]],
    foes: [["swarm", 30, 14]],
    objects: [{ kind: "rope", x: 5, y: 17, to: "camp", at: [3, 12], label: "攀回营地" }, { kind: "stele", x: 10, y: 17, talk: "stele_moss" }, { kind: "chest", id: "moss_ember", x: 26, y: 17, gives: { rune: "ember" } }],
    exits: [{ side: "R", to: "moss_hall", at: [3, 12] }]
  });

  moss("moss_hall", "苔廊", 48, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [3, 3, 4, 1], tint: "#4e7e62",
    solids: [[14, 10, 4, 2], [30, 9, 5, 3]],
    plats: [[22, 8, 5], [38, 8, 4]],
    foes: [["swarm", 12, 8], ["swarm", 26, 7], ["spider", 24, 8], ["wolf", 40, 12]],
    objects: [{ kind: "nameroot", id: "hall", x: 24, y: 12 }],
    exits: [{ side: "L", to: "moss_mouth", at: [37, 17] }, { side: "R", to: "moss_fire", at: [3, 21] }]
  });

  // 左右各两个出口：下层走地面，上层走平台
  moss("moss_fire", "根下之火", 36, 24, 21, { L: [5, 21], R: [5, 21], B: [14, 18], T: [30, 33] }, {
    map: [7, 1, 3, 3], tint: "#6a9a5a",
    solids: [[0, 9, 2, 8], [34, 9, 2, 8], [2, 9, 6, 1], [28, 9, 6, 1], [29, 2, 1, 5], [33, 2, 1, 5]],
    plats: [[10, 18, 5], [22, 18, 5], [16, 15, 4], [10, 12, 4], [22, 12, 4]],
    seals: [{ x: 14, y: 21, w: 4, h: 3, needs: ROOT_KEYS }],
    objects: [{ kind: "build", x: 21, y: 21 }, { kind: "fire", id: "moss", x: 26, y: 21 }, { kind: "npc", who: "refugee", v: 1, x: 30, y: 21, talk: "rootkeeper" }],
    exits: [
      { side: "L", rows: [17, 21], to: "moss_hall", at: [44, 12] }, { side: "R", rows: [17, 21], to: "moss_bog", at: [3, 13] },
      { side: "L", rows: [5, 9], to: "moss_canopy", at: [56, 13] }, { side: "R", rows: [5, 9], to: "moss_hollow", at: [3, 33] },
      { side: "B", to: "moss_ante", at: [4, 12] }, { side: "T", to: "moss_cache_w", at: [3, 9] }
    ]
  });

  // 孢子沼：雾和孢囊妖
  moss("moss_bog", "孢子沼", 54, 16, 13, { L: [9, 13], R: [9, 13] }, {
    map: [10, 3, 4, 1], tint: "#5e8a3e",
    solids: [[24, 11, 4, 2], [46, 10, 3, 3]],
    plats: [[14, 9, 5], [34, 9, 5]],
    fog: [[10, 6, 14, 7], [30, 6, 15, 7]],
    pools: [[31, 13, 12]],
    arena: { l: 29, r: 45, souls: 260, waves: [[["sporeling", 30], ["swarm", 42]], [["sporeling", 41], ["treant", 30]]] },
    foes: [["sporeling", 16, 13], ["slime", 20, 13, 1], ["swarm", 36, 8]],
    exits: [{ side: "L", to: "moss_fire", at: [33, 21] }, { side: "R", to: "moss_nursery", at: [3, 17] }]
  });

  moss("moss_nursery", "菌圃", 44, 20, 17, { L: [13, 17], R: [13, 17], B: [12, 34] }, {
    map: [14, 3, 3, 2], tint: "#7a8a48",
    solids: [[16, 15, 2, 5], [23, 13, 2, 7], [30, 15, 2, 5]],
    shrooms: [[17, 15], [24, 13], [31, 15]],
    spikes: [[12, 18, 22]],
    foes: [["swarm", 20, 10], ["swarm", 28, 9], ["sporeling", 38, 17]],
    objects: [{ kind: "nameroot", id: "nursery", x: 6, y: 17 }, { kind: "chest", id: "moss_nursery", x: 38, y: 17, gives: { gear: 1 } }],
    exits: [{ side: "L", to: "moss_bog", at: [50, 13] }, { side: "R", to: "moss_rot", at: [3, 12] }]
  });

  moss("moss_rot", "腐心窟", 30, 15, 12, { L: [8, 12] }, {
    map: [17, 3, 2, 1], tint: "#6e7a34",
    boss: "sporemother",
    fog: [[8, 7, 5, 5], [18, 7, 5, 5]],
    objects: [{ kind: "altar", x: 24, y: 12, grants: "sink", needs: "sporemother_dead" }, { kind: "fire", id: "rot", x: 14, y: 12, needs: "sporemother_dead" }],
    exits: [{ side: "L", to: "moss_nursery", at: [40, 17] }]
  });

  // 空心古树：先往上爬
  moss("moss_hollow", "空心古树", 26, 36, 33, { L: [29, 33], R: [4, 8] }, {
    map: [10, 0, 2, 3], tint: "#6a6a4a",
    solids: [[18, 8, 6, 1]],
    plats: [[6, 30, 5], [14, 27, 5], [6, 24, 5], [14, 21, 5], [6, 18, 5], [14, 15, 5], [7, 12, 5], [13, 10, 4]],
    foes: [["spider", 16, 27], ["swarm", 10, 22], ["swarm", 12, 14]],
    exits: [{ side: "L", to: "moss_fire", at: [33, 9] }, { side: "R", to: "moss_belly", at: [3, 12] }]
  });

  moss("moss_belly", "树腹", 44, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [12, 0, 4, 1], tint: "#7a5e3e",
    solids: [[12, 10, 4, 2], [26, 10, 5, 2]],
    plats: [[19, 8, 5], [34, 8, 5]],
    foes: [["treant", 20, 12], ["spider", 21, 8], ["treant", 36, 12, 1], ["sporeling", 28, 10]],
    exits: [{ side: "L", to: "moss_hollow", at: [22, 8] }, { side: "R", to: "moss_oldtree", at: [3, 12] }]
  });

  moss("moss_oldtree", "老树之间", 30, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [16, 0, 2, 2], tint: "#8a6a3e",
    boss: "oldtree",
    roots: [[27, 8, 1, 4]],
    objects: [{ kind: "altar", x: 22, y: 12, grants: "wall", needs: "oldtree_dead" }, { kind: "fire", id: "oldtree", x: 14, y: 12, needs: "oldtree_dead" }],
    exits: [{ side: "L", to: "moss_belly", at: [40, 12] }, { side: "R", to: "moss_cache_s", at: [3, 9] }]
  });

  // 树冠：掉下去回到火边，不扣血
  moss("moss_canopy", "树冠栈道", 60, 16, 13, { L: [9, 13], R: [9, 13], B: [16, 44] }, {
    map: [3, 1, 4, 1], tint: "#7ea85a", sky: true,
    plats: [[18, 12, 4], [25, 10, 4], [32, 12, 4], [39, 10, 4]],
    foes: [["swarm", 22, 8], ["swarm", 34, 8], ["swarm", 42, 7], ["spider", 10, 13]],
    exits: [{ side: "R", to: "moss_fire", at: [3, 9] }, { side: "L", to: "moss_wind", at: [36, 17] }, { side: "B", to: "moss_fire", at: [9, 21] }]
  });

  moss("moss_wind", "风巢", 40, 20, 17, { L: [4, 8], R: [13, 17], T: [20, 24] }, {
    map: [1, 1, 2, 2], tint: "#8aa86a", sky: true,
    plats: [[26, 14, 5], [18, 11, 5], [26, 8, 5], [19, 5, 5]],
    solids: [[2, 8, 5, 1]],
    hooks: [[13, 4]],
    foes: [["swarm", 14, 12], ["spider", 28, 14, 1], ["sporeling", 8, 17], ["swarm", 24, 6]],
    exits: [{ side: "R", to: "moss_canopy", at: [3, 13] }, { side: "T", to: "moss_nest", at: [3, 12] }, { side: "L", to: "moss_cache_h", at: [12, 9] }]
  });

  moss("moss_nest", "噬光巢", 30, 15, 12, { L: [8, 12] }, {
    map: [1, 0, 2, 1], tint: "#a89a4a", sky: true,
    boss: "lightqueen",
    objects: [{ kind: "altar", x: 24, y: 12, grants: "hook", needs: "lightqueen_dead" }, { kind: "fire", id: "nest", x: 14, y: 12, needs: "lightqueen_dead" }],
    exits: [{ side: "L", to: "moss_wind", at: [21, 5] }]
  });

  // 隐藏房：要拿到别的根脉的能力才进得来
  moss("moss_cache_w", "根顶树洞", 16, 12, 9, { L: [6, 9] }, {
    map: [8, 0, 1, 1], tint: "#7e9a5a",
    objects: [{ kind: "nameroot", id: "cache_w", x: 11, y: 9 }, { kind: "chest", id: "moss_cw", x: 7, y: 9, gives: { gear: 2 } }],
    exits: [{ side: "L", to: "moss_fire", at: [31, 9] }]
  });
  moss("moss_cache_h", "风蚀鸟巢", 16, 12, 9, { R: [6, 9] }, {
    map: [0, 1, 1, 1], tint: "#a8a86a", sky: true,
    objects: [{ kind: "nameroot", id: "cache_h", x: 5, y: 9 }, { kind: "chest", id: "moss_ch", x: 9, y: 9, gives: { rune: "keen" } }],
    exits: [{ side: "R", to: "moss_wind", at: [4, 8] }]
  });
  moss("moss_cache_s", "根内空腔", 16, 12, 9, { L: [6, 9] }, {
    map: [18, 0, 1, 1], tint: "#6a5a3e",
    objects: [{ kind: "nameroot", id: "cache_s", x: 11, y: 9 }, { kind: "chest", id: "moss_cs", x: 7, y: 9, gives: { gear: 3 } }],
    exits: [{ side: "L", to: "moss_oldtree", at: [24, 12] }]
  });

  // 终点：三位守根者都倒下，根下之火脚下的根才松开
  moss("moss_ante", "根王前厅", 30, 15, 12, { L: [8, 12], R: [8, 12] }, {
    map: [7, 4, 3, 1], tint: "#4e6e4a",
    arena: { l: 4, r: 27, souls: 500, waves: [[["treant", 8], ["swarm", 24]], [["sporeling", 7], ["sporeling", 25], ["treant", 16]]] },
    exits: [{ side: "L", to: "moss_fire", at: [12, 21] }, { side: "R", to: "moss_king", at: [3, 13] }]
  });

  moss("moss_king", "古王之座", 36, 16, 13, { L: [9, 13], R: [9, 13] }, {
    map: [7, 5, 4, 2], tint: "#3e6e4e",
    boss: "forestking",
    safe: [7, 29],
    torches: [[7, 10], [29, 10]],
    seals: [{ x: 34, y: 9, w: 2, h: 4, needs: ["forestking_dead"] }],
    exits: [{ side: "L", to: "moss_ante", at: [26, 12] }, { side: "R", to: "moss_end", at: [3, 12] }]
  });

  moss("moss_end", "根底", 20, 15, 12, { L: [8, 12] }, {
    map: [11, 5, 2, 1], tint: "#5a8a7a",
    objects: [{ kind: "npc", who: "atai", x: 12, y: 12, talk: "atai_root", ending: true }, { kind: "stele", x: 6, y: 12, talk: "stele_root" }],
    exits: [{ side: "L", to: "moss_king", at: [32, 13] }]
  });

  // 深根：挑战用的房间，不进地图
  function deep(id, name, tint, spec) {
    spec.area = "deep";
    spec.theme = "moss";
    spec.tint = tint;
    W.addRoom(id, name, 30, 15, 12, {}, spec);
  }
  deep("deep_a", "深根 · 须层", "#4e6e4a", { plats: [[7, 8, 5], [18, 8, 5]] });
  deep("deep_b", "深根 · 孢层", "#6e7a34", { plats: [[4, 9, 4], [22, 9, 4], [13, 7, 4]], fog: [[12, 7, 6, 5]] });
  deep("deep_c", "深根 · 心层", "#3e5a5e", { plats: [[12, 8, 6]], pools: [[4, 12, 8], [18, 12, 8]] });

  W.ROOT_KEYS = ROOT_KEYS;
  W.AREAS = { "": "灰烬堡垒", moss: "苔庭", deep: "深根" };
})();
