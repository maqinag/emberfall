/* 打击感特效：刀光、火花、尘土。全部是短命粒子，世界坐标 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;

  W.Feel = {
    slash: function (g, x, y, dir, combo) {
      g.fx.push({ kind: "slash", x: x, y: y, dir: dir, up: combo === 1, big: combo === 2, t: 0, life: 0.17 });
    },

    thrust: function (g, x, y, dir, reach) {
      g.fx.push({ kind: "thrust", x: x, y: y, dir: dir, reach: reach, t: 0, life: 0.12 });
    },

    spark: function (g, x, y, dir, col) {
      g.fx.push({ kind: "star", x: x, y: y, t: 0, life: 0.13, col: col || "#fff3c4", r: 34 });
      for (var i = 0; i < 9; i++) {
        var a = U.rand(-0.9, 0.9) + (dir < 0 ? Math.PI : 0), v = U.rand(160, 460);
        g.fx.push({ kind: "ray", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: U.rand(0.12, 0.26), col: col || "#ffd27a" });
      }
    },

    dust: function (g, x, y, n, dir) {
      for (var i = 0; i < n; i++) {
        g.fx.push({
          kind: "dust", x: x + U.rand(-8, 8), y: y - 2, vx: (dir || U.rand(-1, 1)) * U.rand(20, 90), vy: U.rand(-46, -8),
          t: 0, life: U.rand(0.22, 0.42), r: U.rand(3, 7)
        });
      }
    },

    ring: function (g, x, y, r, col) { g.fx.push({ kind: "ring", x: x, y: y, r: r, col: col, t: 0, life: 0.32 }); },

    bolt: function (g, x, y, x2, y2) {
      var pts = [[x, y]];
      for (var i = 1; i < 6; i++) pts.push([x + (x2 - x) * i / 6 + U.rand(-16, 16), y + (y2 - y) * i / 6 + U.rand(-16, 16)]);
      pts.push([x2, y2]);
      g.fx.push({ kind: "bolt", x: x, y: y, pts: pts, t: 0, life: 0.2 });
    },

    update: function (g, dt) {
      for (var i = g.fx.length - 1; i >= 0; i--) {
        var f = g.fx[i];
        f.t += dt;
        if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; }
        if (f.t >= f.life) g.fx.splice(i, 1);
      }
    },

    draw: function (ctx, g) {
      for (var i = 0; i < g.fx.length; i++) {
        var f = g.fx[i], p = f.t / f.life;
        if (f.kind === "dust") {
          ctx.fillStyle = "rgba(170,150,130," + (0.32 * (1 - p)).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (1 + p), 0, 7);
          ctx.fill();
          continue;
        }
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        if (f.kind === "thrust") {
          var ln = f.reach * Math.min(1, p * 2.4), gt = ctx.createLinearGradient(f.x, 0, f.x + f.dir * ln, 0);
          gt.addColorStop(0, "rgba(200,225,255,0)");
          gt.addColorStop(1, "rgba(255,255,255," + (0.9 * (1 - p)).toFixed(3) + ")");
          ctx.fillStyle = gt;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y - 7);
          ctx.lineTo(f.x + f.dir * ln, f.y);
          ctx.lineTo(f.x, f.y + 7);
          ctx.closePath();
          ctx.fill();
        } else if (f.kind === "slash") {
          var R = f.big ? 92 : 74, a0 = f.up ? 1.15 : -1.15, a1 = -a0;
          ctx.translate(f.x, f.y);
          ctx.scale(f.dir, 1);
          var g2 = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R);
          g2.addColorStop(0, "rgba(255,255,255,0)");
          g2.addColorStop(0.8, "rgba(190,220,255," + (0.8 * (1 - p)).toFixed(3) + ")");
          g2.addColorStop(1, "rgba(255,255,255," + (1 - p).toFixed(3) + ")");
          ctx.fillStyle = g2;
          var sweep = a0 + (a1 - a0) * Math.min(1, p * 2.2);
          ctx.beginPath();
          ctx.arc(0, 0, R, a0, sweep, !f.up ? false : true);
          ctx.arc(R * 0.16, 0, R * 0.8, sweep, a0, !f.up ? true : false);
          ctx.closePath();
          ctx.fill();
        } else if (f.kind === "ring") {
          ctx.strokeStyle = U.rgba(f.col, 1 - p);
          ctx.lineWidth = 6 * (1 - p) + 1;
          ctx.beginPath();
          ctx.ellipse(f.x, f.y + 34, f.r * (0.3 + p * 0.7), f.r * (0.3 + p * 0.7) * 0.35, 0, 0, 7);
          ctx.stroke();
        } else if (f.kind === "bolt") {
          ctx.strokeStyle = U.rgba("#d8b8ff", 1 - p);
          ctx.lineWidth = 3;
          ctx.beginPath();
          f.pts.forEach(function (q, k) { if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
          ctx.stroke();
        } else if (f.kind === "star") {
          var r = f.r * (0.6 + p * 0.8);
          ctx.fillStyle = U.rgba(f.col, 1 - p);
          ctx.translate(f.x, f.y);
          ctx.rotate(0.5);
          for (var k = 0; k < 2; k++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(-r, 0); ctx.lineTo(0, -r * 0.09); ctx.lineTo(r, 0); ctx.lineTo(0, r * 0.09);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          ctx.strokeStyle = U.rgba(f.col, 1 - p);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x - f.vx * 0.03, f.y - f.vy * 0.03);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  };
})();
