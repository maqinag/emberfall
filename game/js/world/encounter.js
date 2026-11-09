/* 遭遇战：走进区域后两侧落闸，打完所有波次才开门。清过的不再触发 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T;

  W.Encounter = {
    // 进入区域内部才触发，避免在门口被关在外面
    check: function (g) {
      var a = g.room.arena, pl = g.player;
      if (!a || g.arena || g.flags["arena_" + g.room.id]) return;
      if (pl.onGround && pl.x > (a.l + 2) * T && pl.x < (a.r - 2) * T) this.start(g, a);
    },

    start: function (g, a) {
      var r = g.room, h = r.floor * T;
      r.rects.push({ x: a.l * T, y: 0, w: 20, h: h, gate: true, bars: true });
      r.rects.push({ x: a.r * T, y: 0, w: 20, h: h, gate: true, bars: true });
      g.arena = { def: a, wave: 0, foes: [], pause: 0.5 };
      g.toast = "遭遇战";
      g.toastT = 2;
      g.shake(6);
      G.Sound.play("boss");
    },

    spawn: function (g) {
      var A = g.arena, list = A.def.waves[A.wave], fl = g.room.floor * T;
      list.forEach(function (f, i) {
        var e = new W.Enemy(f[0], f[1] * T, fl, false, false);
        e.slot = 200 + A.wave * 10 + i;
        e.hunt = true;
        g.foes.push(e);
        A.foes.push(e);
        g.burst(e.x, e.y - 20, "#ff9a52", 16);
      });
      A.wave++;
    },

    update: function (g, dt) {
      this.check(g);
      var A = g.arena;
      if (!A) return;
      this.contain(A);
      if (A.foes.some(function (e) { return !e.dead; })) return;
      A.pause -= dt;
      if (A.pause > 0) return;
      if (A.wave < A.def.waves.length) {
        A.pause = 1;
        this.spawn(g);
        return;
      }
      this.finish(g);
    },

    // 波次靠敌人全灭推进，漏到闸门外就永远开不了门，必须拉回来
    contain: function (A) {
      var lo = A.def.l * T + 40, hi = A.def.r * T - 20;
      A.foes.forEach(function (e) {
        if (e.dead) return;
        if (e.x < lo) { e.x = lo; e.vx = 0; }
        if (e.x > hi) { e.x = hi; e.vx = 0; }
      });
    },

    finish: function (g) {
      var pl = g.player;
      g.flags["arena_" + g.room.id] = true;
      g.room.rects = g.room.rects.filter(function (r) { return !r.bars; });
      g.arena = null;
      pl.souls += g.room.arena.souls;
      pl.flasks = Math.min(pl.flaskMax, pl.flasks + 1);
      g.toast = "遭遇战胜利：+" + g.room.arena.souls + " 龙魂，药瓶 +1";
      g.toastT = 4;
      g.shake(5);
      G.Sound.play("level");
      g.writeSave();
    },

    drawGates: function (ctx, g) {
      if (g.room.boss && g.flags[g.room.boss + "_dead"] && W.TerrainArt) {
        W.TerrainArt.draw(ctx, "boss_gate_open", 0, 7 * T, 2 * T, 7 * T);
        if (g.room.id === "throne") W.TerrainArt.draw(ctx, "boss_gate_open", (g.room.w - 2) * T, 9 * T, 2 * T, 4 * T);
      }
      g.room.rects.forEach(function (r) {
        if (!r.gate || r.bars) return;
        if (!(W.TerrainArt && W.TerrainArt.draw(ctx, "boss_gate_closed", r.x, r.y, r.w, r.h))) {
          ctx.fillStyle = "#37313b"; ctx.fillRect(r.x, r.y, r.w, r.h);
        }
      });
      if (!g.arena) return;
      var a = g.arena.def, h = g.room.floor * T;
      [a.l * T, a.r * T].forEach(function (x) {
        var i, y, gx = x - 12, gw = 44;
        // 铁闸：竖栏到底收成尖头，横梁压在上面，脚下一圈余烬光
        var glow = ctx.createRadialGradient(x + 10, h, 4, x + 10, h, 96);
        glow.addColorStop(0, "rgba(255,110,50,0.42)");
        glow.addColorStop(1, "rgba(255,110,50,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - 86, h - 96, 192, 96);
        for (i = 0; i < 4; i++) {
          var bx = gx + 3 + i * 12;
          ctx.fillStyle = "#1c1a22";
          ctx.fillRect(bx, 0, 7, h - 12);
          ctx.fillStyle = "#57525e";
          ctx.fillRect(bx + 1, 0, 2, h - 12);
          ctx.fillStyle = "#2a2730";
          ctx.beginPath();
          ctx.moveTo(bx, h - 12);
          ctx.lineTo(bx + 7, h - 12);
          ctx.lineTo(bx + 3.5, h);
          ctx.fill();
        }
        for (y = h - 60; y > 0; y -= 92) {
          ctx.fillStyle = "#26232c";
          ctx.fillRect(gx - 3, y, gw + 6, 11);
          ctx.fillStyle = "#6a6470";
          ctx.fillRect(gx - 3, y, gw + 6, 2);
        }
      });
    }
  };
})();
