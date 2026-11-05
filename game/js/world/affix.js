/* 精英词缀：苔庭开始，精英随机带词缀。词缀只改这只怪的数值副本和几个钩子 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;

  function A() { return W.TUNE.AFFIX; }

  var LIST = {
    swift: { name: "迅捷", col: "#8fd8ff", dress: function (e) { e.t.speed *= A().swift; e.t.wind *= 1 / A().swift; } },
    armored: { name: "坚甲", col: "#c8c0a0", dress: function (e) { e.poiseMax *= 1.4; } },
    thorns: { name: "荆棘", col: "#d8705a" },
    leech: { name: "吸血", col: "#e05a7a" },
    split: { name: "分裂", col: "#b8e070" },
    volatile: { name: "爆裂", col: "#ffb04a" }
  };

  W.Affix = {
    LIST: LIST,

    // 只有带 area 的房间才给，第一幕的精英保持教学用的样子
    dress: function (g, e, count, force) {
      if (!e.elite || (!g.room.area && !force) || e.affix) return;
      var keys = Object.keys(LIST), n = count || A().count, picked = [];
      while (picked.length < n) {
        var k = keys[U.randInt(0, keys.length - 1)];
        if (picked.indexOf(k) < 0) picked.push(k);
      }
      this.give(e, picked);
    },

    give: function (e, keys) {
      e.affix = keys;
      e.t = Object.assign({}, e.t, { souls: e.t.souls * A().souls });
      keys.forEach(function (k) { if (LIST[k].dress) LIST[k].dress(e); });
    },

    has: function (e, k) { return !!e.affix && e.affix.indexOf(k) >= 0; },

    // 打到带词缀的怪时：减伤和反伤
    hurt: function (e, dmg, g, ranged) {
      if (!e.affix) return dmg;
      if (this.has(e, "armored")) dmg *= A().armored;
      if (this.has(e, "thorns") && !ranged && !g.player.downed) {
        // 反伤不走 takeHit：不打断玩家，也不会被格挡吃掉
        g.player.hp = Math.max(1, g.player.hp - dmg * A().thorns);
        g.player.hitFlash = 0.4;
      }
      return dmg;
    },

    landed: function (e, dmg) {
      if (this.has(e, "leech")) e.hp = Math.min(e.maxHp, e.hp + dmg * A().leech);
    },

    died: function (e, g) {
      if (this.has(e, "split")) {
        [-1, 1].forEach(function (d) {
          var s = new W.Enemy("swarm", e.x + d * 50, e.y - 70, false, false);
          s.slot = 300 + g.foes.length;
          s.hunt = true;
          g.foes.push(s);
        });
      }
      if (this.has(e, "volatile")) g.rocks.push({ x: e.x, t: A().volatileWarn, dmg: e.t.dmg * 0.8 });
    },

    marks: function (ctx, e) {
      if (!e.affix) return;
      ctx.font = "600 14px serif";
      ctx.textAlign = "center";
      ctx.fillStyle = LIST[e.affix[0]].col;
      ctx.fillText(e.affix.map(function (k) { return LIST[k].name; }).join(" · "), e.x, e.y - e.h - 22);
    }
  };
})();
