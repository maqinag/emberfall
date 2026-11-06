/* 蛛网天赋树的结构：按 tuning-web.js 的内容算出每位英雄的网。节点、连线、位置都是确定的，存档只记 id */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var cache = {};

  function polar(deg, r) { var a = deg * Math.PI / 180; return { x: Math.round(Math.cos(a) * r * 10) / 10, y: Math.round(Math.sin(a) * r * 10) / 10 }; }

  function build(heroId) {
    var C = W.TUNE.WEB, L = C.layout, nodes = [], byId = {}, legacy = W.Talents.LEGACY;
    var spec = legacy.spec[heroId];

    function add(n) { n.links = []; nodes.push(n); byId[n.id] = n; return n; }
    function link(a, b) { if (a === b || byId[a].links.indexOf(b) >= 0) return; byId[a].links.push(b); byId[b].links.push(a); }
    function cell(s, j, l) { return "w" + s + "_" + j + l; }

    add({ id: "start", name: "起点", desc: "天赋从这里向外生长", mods: {}, kind: "start", sector: -1, x: 0, y: 0 });

    for (var s = 0; s < 6; s++) {
      var base = s * L.sector - 90;
      var legacyList = s === 0 ? legacy.shared[0].nodes : s === 1 ? legacy.shared[1].nodes : s === 5 ? spec.nodes : null;
      var cells = legacyList ? C.legacyCells : C.newCells, named = {};
      cells.forEach(function (c, i) { named[c[0] + "," + c[1]] = legacyList ? legacyList[i] : C.notables[C.sectors[s].id][i]; });
      var minors = s === 5 ? C.specMinors[heroId] : C.minors[s], n = 0;
      for (var j = 0; j < L.arms; j++) {
        for (var l = 0; l < L.levels.length; l++) {
          var pos = polar(base + (j - (L.arms - 1) / 2) * L.armGap, L.levels[l]), def = named[j + "," + l];
          if (def) add({ id: def.id || cell(s, j, l), name: def.name, desc: def.desc, mods: def.mods, kind: "notable", sector: s, x: pos.x, y: pos.y });
          else { var m = minors[n++ % minors.length]; add({ id: cell(s, j, l), name: m.name, desc: m.desc, mods: m.mods, kind: "minor", sector: s, x: pos.x, y: pos.y }); }
        }
      }
    }
    // 旧版节点的 id 要保留，这里按位置建表，下面连线用格子名找
    var idAt = {};
    nodes.forEach(function (n) { if (n.kind !== "start") idAt[n.x + "," + n.y] = n.id; });
    function at(s, j, l) { var p = polar(s * L.sector - 90 + (j - (L.arms - 1) / 2) * L.armGap, L.levels[l]); return idAt[p.x + "," + p.y]; }

    for (s = 0; s < 6; s++) {
      for (j = 0; j < L.arms; j++) for (l = 0; l < L.levels.length - 1; l++) link(at(s, j, l), at(s, j, l + 1));
      // 环线：扇区里的 1、3 层，扇区之间的 0、2、4 层，交错起来才像网
      [1, 3].forEach(function (lv) { for (var q = 0; q < L.arms - 1; q++) link(at(s, q, lv), at(s, q + 1, lv)); });
      [0, 2, 4].forEach(function (lv) { link(at(s, L.arms - 1, lv), at((s + 1) % 6, 0, lv)); });
      link("start", at(s, 1, 0)); link("start", at(s, 2, 0));
      var key = C.keystones[s], kp = polar(s * L.sector - 90, L.outer);
      add({ id: key.id, name: key.name, desc: key.desc, mods: key.mods, kind: "keystone", sector: s, x: kp.x, y: kp.y });
      link(key.id, at(s, 1, 4)); link(key.id, at(s, 2, 4));
    }
    [[6, 0], [7, 180]].forEach(function (k) {
      var key = C.keystones[k[0]], kp = polar(k[1], L.inner);
      add({ id: key.id, name: key.name, desc: key.desc, mods: key.mods, kind: "keystone", sector: -1, x: kp.x, y: kp.y });
      link(key.id, "start");
    });
    return { id: heroId, nodes: nodes, byId: byId, count: nodes.length - 1 };
  }

  W.TalentWeb = {
    get: function (heroId) { return cache[heroId] || (cache[heroId] = build(heroId)); },
    sectorName: function (heroId, s) { return s === 5 ? W.Talents.LEGACY.spec[heroId].name : s >= 0 ? W.TUNE.WEB.sectors[s].name : "起点"; },
    sectorColor: function (s) { return s >= 0 ? W.TUNE.WEB.sectors[s].col : "#e8d6a8"; }
  };
})();
