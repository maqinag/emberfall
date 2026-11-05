/* 采集和炼药。草药在篝火休息后长回来，和怪物复活一个节奏；药效是 30 秒的短增益 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, K = null;

  function C() { return W.TUNE.HERBS; }

  // 采集点集中在这张表，调位置不用翻地图文件
  var SPOTS = {
    moss_hall: [["leaf", 18, 12], ["leaf", 34, 9]],
    moss_bog: [["cap", 12, 13], ["leaf", 22, 13], ["cap", 44, 13]],
    moss_nursery: [["cap", 9, 17], ["cap", 37, 17]],
    moss_hollow: [["root", 8, 18], ["leaf", 16, 21]],
    moss_belly: [["root", 8, 12], ["root", 40, 12]],
    moss_canopy: [["leaf", 8, 13], ["cap", 50, 13]],
    moss_wind: [["root", 28, 8]]
  };

  Object.keys(SPOTS).forEach(function (room) {
    SPOTS[room].forEach(function (s, i) {
      W.ROOMS[room].objects.push({ kind: "herb", id: room + "_" + i, herb: s[0], x: s[1], y: s[2] });
    });
  });

  function drawLeaf(ctx, x, y, col, t) {
    var sway = Math.sin(t * 2 + x) * 3;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    [-12, 0, 12].forEach(function (d) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + d * 0.4, y - 16, x + d + sway, y - 26 - Math.abs(12 - Math.abs(d)));
      ctx.stroke();
    });
  }

  W.Herbs = {
    SPOTS: SPOTS,

    load: function (p, save) {
      var s = save || {};
      p.herbs = s.herbs || {};
      p.kit = s.kit || {};
      p.kitSel = s.kitSel || null;
      p.potT = {};
    },

    cut: function (g, o) { return !!(g.killed.herbs && g.killed.herbs[o.id]); },

    pick: function (g, o) {
      var p = g.player, d = C().list[o.herb];
      if (this.cut(g, o)) return false;
      (g.killed.herbs = g.killed.herbs || {})[o.id] = 1;
      p.herbs[o.herb] = (p.herbs[o.herb] || 0) + 1;
      g.toast = "采到 " + d.name;
      g.toastT = 2;
      g.burst(o.x * T, o.y * T - 20, d.col, 12);
      G.Sound.play("coin");
      g.writeSave();
      return true;
    },

    // 药圃：休息是免费的，所以一天只给一次
    garden: function (g) {
      var p = g.player, lv = W.Build.level(p, "garden"), day = W.Rotate.day();
      if (!lv || g.flags.garden_day === day) return 0;
      g.flags.garden_day = day;
      var keys = Object.keys(C().list), n = lv * W.TUNE.BUILD.garden.herbs;
      for (var i = 0; i < n; i++) { var k = keys[i % keys.length]; p.herbs[k] = (p.herbs[k] || 0) + 1; }
      g.toast = "药圃收了 " + n + " 份草药";
      g.toastT = 3;
      return n;
    },

    canBrew: function (p, id) {
      var d = C().potions[id];
      if ((p.kit[id] || 0) >= C().carry) return false;
      return Object.keys(d.cost).every(function (k) { return (p.herbs[k] || 0) >= d.cost[k]; });
    },

    brew: function (g, id) {
      var p = g.player, d = C().potions[id];
      if (!d || !this.canBrew(p, id)) { G.Sound.play("click"); return false; }
      Object.keys(d.cost).forEach(function (k) { p.herbs[k] -= d.cost[k]; });
      p.kit[id] = (p.kit[id] || 0) + 1;
      if (!p.kitSel) p.kitSel = id;
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    // 决斗要公平，不让用
    use: function (p, g) {
      var id = p.kitSel, d = id && C().potions[id];
      if (!d || !p.kit[id] || g.duel) return false;
      p.kit[id]--;
      if (d.heal) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * d.heal);
      else p.potT[id] = C().time;
      g.toast = d.name + "：" + d.desc;
      g.toastT = 2.5;
      g.burst(p.x, p.y - 40, "#b8e070", 14);
      G.Sound.play("heal");
      return true;
    },

    active: function (p, id) { return !!(p.potT && p.potT[id] > 0); },

    tick: function (p, dt) {
      for (var k in p.potT) p.potT[k] = Math.max(0, p.potT[k] - dt);
    },

    art: function (ctx, g, o, t) {
      if (this.cut(g, o)) return;
      var col = C().list[o.herb].col, x = o.x * T, y = o.y * T;
      if (o.herb === "cap") {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x, y - 16, 15, 11, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x - 3, y - 16, 6, 16);
      } else drawLeaf(ctx, x, y, col, t);
    },

    hud: function (ctx, p) {
      K = K || W.HUD.kit;
      var id = p.kitSel, d = id && C().potions[id];
      if (!d) return;
      K.text(ctx, K.key("item") + " " + d.name + " ×" + (p.kit[id] || 0), 406, 92, "700 13px " + K.SANS, p.kit[id] ? "#b8e070" : "#6e6450");
    }
  };

})();
