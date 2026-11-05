/* 每日和每周轮换。日期算出种子，不用服务器。只给额外奖励，没有漏签惩罚，也没有错过就没的东西 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var DAY = 86400000, SLOTS = 3;

  function C() { return W.TUNE.ROTATE; }

  function localDay(t) {
    var d = new Date(t);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  }

  function pickFrom(list, n, seed) {
    var rnd = G.U.seeded(seed >>> 0 || 7), pool = list.slice(), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }

  W.Rotate = {
    now: function () { return Date.now(); },
    day: function () { return localDay(this.now()); },
    weekNo: function () { return Math.floor((this.day() + 3) / 7); },

    week: function () {
      var list = C().weeks;
      return list[this.weekNo() % list.length];
    },

    // 换天时清掉昨天的委托进度，今天换一批
    refresh: function (g) {
      var day = this.day(), Q = W.Quests.LIST;
      pickFrom(C().daily, SLOTS, day * 2654435761).forEach(function (d, i) {
        Object.assign(Q["daily_" + i], { title: "今日 · " + d.title, desc: d.desc, goal: d.goal, reward: Object.assign({ oil: W.TUNE.WISH.oil.daily }, d.reward) });
      });
      if (g.flags.daily_day === day) return;
      g.flags.daily_day = day;
      for (var i = 0; i < SLOTS; i++) delete g.flags["q_daily_" + i];
    },

    dailyLeft: function (g) {
      var n = 0;
      for (var i = 0; i < SLOTS; i++) {
        var s = g.flags["q_daily_" + i];
        if (!s || !s.done) n++;
      }
      return n;
    },

    anomalyOpen: function (g) { return g.flags.anomaly_day !== this.day(); },

    // 今天第一次打到至少 1 层才算用掉
    claimAnomaly: function (g, cleared) {
      if (cleared < 1 || !this.anomalyOpen(g)) return false;
      g.flags.anomaly_day = this.day();
      return true;
    }
  };

  for (var i = 0; i < SLOTS; i++) {
    W.Quests.LIST["daily_" + i] = { giver: "board", who: "委托板", after: "act2_done", title: "今日委托", desc: "", goal: { ev: "none", n: 1 }, reward: { souls: 1 } };
  }
})();
