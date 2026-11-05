/* 深根：通关第二幕后的无尽爬层。复用 run.js 的层和祝福流程，这里只放深根自己的规则 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;
  var ROOMS = ["deep_a", "deep_b", "deep_c"];
  var POOLS = [
    ["swarm", "spider", "wolf"],
    ["swarm", "sporeling", "spider", "cinderhound"],
    ["sporeling", "treant", "dragonspawn", "swarm"],
    ["treant", "golem", "sporeling", "scaleguard"]
  ];

  function D() { return W.TUNE.DEEP; }

  W.Deep = {
    best: function (g) { return g.flags.deep_best || 0; },

    // 每过 5 层留一个检查点，不用每次从第 1 层爬
    startFloor: function (g) {
      // 联机时双方检查点不同，统一从头打
      if (g.coop) return 1;
      var step = D().check;
      return Math.floor(this.best(g) / step) * step + 1;
    },

    boss: function (r) {
      if (r.floor % D().bossEvery) return null;
      return D().bosses[(r.floor / D().bossEvery - 1) % D().bosses.length];
    },

    room: function (r) { return ROOMS[(r.floor - 1) % ROOMS.length]; },

    power: function (g, r) {
      return (1 + D().perFloor * (r.floor - 1)) * W.Rotate.week().hp * (g.coop ? W.TUNE.COOP_SCALE : 1);
    },

    waves: function (r) {
      var tier = Math.min(POOLS.length - 1, Math.floor((r.floor - 1) / D().tierEvery)), out = [];
      var elite = Math.min(D().eliteMax, D().elite + D().eliteStep * r.floor) * W.Rotate.week().elite;
      for (var i = 0; i < 2; i++) {
        var list = [], n = 2 + i + (r.floor > 3 ? 1 : 0);
        for (var k = 0; k < n; k++) {
          var pool = POOLS[tier];
          list.push({ id: pool[U.randInt(0, pool.length - 1)], x: k % 2 ? U.rand(20, 26) : U.rand(4, 10), elite: Math.random() < elite });
        }
        out.push(list);
      }
      return out;
    },

    // 越深词缀越多
    dress: function (g, e, r) {
      if (!e.elite || e.isBoss) return;
      var n = Math.min(D().affixMax, 1 + Math.floor(r.floor / D().affixEvery));
      W.Affix.dress(g, e, n);
      var forced = W.Rotate.week().affix;
      if (forced && e.affix && e.affix.indexOf(forced) < 0) W.Affix.give(e, e.affix.concat(forced).slice(-n));
    },

    // 结算。今天第一次通过深根时奖励翻倍，不来也不吃亏
    settle: function (g, r) {
      var cleared = r.floor - 1, first = W.Rotate.claimAnomaly(g, cleared), k = (first ? 2 : 1) * W.Rotate.week().souls;
      var souls = Math.round(cleared * D().souls * k * W.Build.soulMul(g.player));
      var wicks = Math.floor(cleared / D().wickEvery) * (first ? 2 : 1);
      g.flags.deep_best = Math.max(this.best(g), cleared);
      g.player.oil += Math.floor(cleared / D().check) * W.TUNE.WISH.oil.deep;
      W.Roster.deep(g.player.id, cleared);
      W.Quests.event(g, "deep", null, cleared);
      return { souls: souls, wicks: wicks, anomaly: first };
    }
  };
})();
