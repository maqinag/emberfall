/* 烬渊：用烬钥开启的限时秘境。怪物不断涌来，杀怪涨进度，满了召唤守渊首领。流程挂在 run.js 上 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T;
  var ROOMS = ["deep_a", "deep_b", "deep_c"];

  function C() { return W.TUNE.RIFT; }

  W.Rift = {
    keys: function (g) { return g.flags.rift_keys || 0; },
    level: function (g) { return Math.max(1, g.flags.rift_lv || 1); },
    best: function (g) { return g.flags.rift_best || 0; },

    // 通关第二幕时发第一批钥匙，老存档第一次打开时补
    grant: function (g) {
      if (!g.flags.act2_done || g.flags.rift_seed) return;
      g.flags.rift_seed = true;
      g.flags.rift_keys = this.keys(g) + C().firstKeys;
    },

    addKey: function (g, n) {
      g.flags.rift_keys = this.keys(g) + (n || 1);
      g.toast = "获得烬钥 ×" + (n || 1);
      g.toastT = 3;
    },

    // 开局时扣钥匙。没有钥匙不能开
    begin: function (g, r) {
      this.grant(g);
      if (this.keys(g) <= 0) return false;
      g.flags.rift_keys--;
      r.riftLv = this.level(g);
      r.progress = 0; r.time = C().time; r.spawnT = 0; r.bossUp = false; r.boss = null;
      return true;
    },

    room: function (r) { return ROOMS[(r.riftLv + r.floor) % ROOMS.length]; },

    power: function (g, r) {
      return Math.pow(C().growth, r.riftLv - 1) * (g.coop ? W.TUNE.COOP_SCALE : 1);
    },

    pick: function (r) {
      var pools = C().pools, list = pools[Math.min(pools.length - 1, Math.floor((r.riftLv - 1) / C().poolEvery))];
      return list[Math.floor(Math.random() * list.length)];
    },

    spawn: function (g, r) {
      var c = C(), list = [], left = 3 * T, right = (g.room.w - 3) * T;
      for (var i = 0; i < c.batch; i++) {
        var side = i % 2, id = this.pick(r);
        list.push({ id: id, x: (side ? right - U.rand(0, 5 * T) : left + U.rand(0, 5 * T)) / T, elite: Math.random() < c.elite });
      }
      W.Run.spawn(g, list);
    },

    update: function (g, dt) {
      var r = g.run, c = C();
      if (r.time > 0) r.time = Math.max(0, r.time - dt);
      if (r.bossUp) {
        if (g.boss && g.boss.dead) W.Run.finish(g, true);
        return;
      }
      if (r.progress >= 1) {
        r.bossUp = true;
        g.foes.forEach(function (e) { if (!e.dead) { e.dead = true; e.deathT = e.deathMax; } });
        W.Run.spawnBoss(g, c.bosses[r.riftLv % c.bosses.length]);
        return;
      }
      r.spawnT -= dt;
      var alive = g.foes.filter(function (e) { return !e.dead; }).length;
      if (r.spawnT <= 0 && alive < c.cap) { r.spawnT = c.gap; this.spawn(g, r); }
    },

    onKill: function (g, e) {
      var r = g.run;
      if (!r || r.def.kind !== "rift" || r.bossUp || e.isBoss) return;
      r.progress = Math.min(1, r.progress + (e.elite ? C().eliteGain : C().gain));
    },

    // 限时通关升级，时间剩得越多升得越多
    settle: function (g, r, win) {
      var c = C(), up = 0, left = r.time / c.time;
      if (win && r.time > 0) up = left >= c.fast[1] ? 3 : left >= c.fast[0] ? 2 : 1;
      g.flags.rift_lv = r.riftLv + up;
      if (win) g.flags.rift_best = Math.max(this.best(g), r.riftLv);
      if (win) W.Roster.rift(g.player.id, r.riftLv);
      var n = win ? c.drops + Math.floor(r.riftLv / c.dropEvery) : 0, souls = win ? c.souls * r.riftLv : 0;
      for (var i = 0; i < n; i++) W.Gear.take(g, W.Gear.roll(Math.min(3, 1 + Math.floor(Math.random() * 3)), null, null, W.Loot.power(g)));
      if (win) this.addKey(g, 1);
      if (win) g.player.dust += c.dust * r.riftLv;
      return { souls: Math.round(souls * W.Build.soulMul(g.player)), up: up, drops: n, timeUp: win && r.time <= 0 };
    },

    hud: function (ctx, g) {
      var r = g.run;
      if (!r || r.def.kind !== "rift") return;
      var K = W.HUD.kit, m = Math.floor(r.time / 60), s = Math.floor(r.time % 60);
      K.text(ctx, "烬渊 " + r.riftLv + " 层    " + m + ":" + (s < 10 ? "0" : "") + s, 1246, 76, "600 19px " + K.SERIF, r.time > 0 ? "#efe2c4" : "#e05a5a", "right");
      ctx.fillStyle = "#2e2a30";
      ctx.fillRect(966, 86, 280, 9);
      ctx.fillStyle = "#ff9a3a";
      ctx.fillRect(966, 86, 280 * r.progress, 9);
    }
  };
})();
