/* 战士技能特效：只画图不结算。原点在 f.x f.y，已经由 CombatArt.effect 平移好，淡出也由外层做 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, TAU = Math.PI * 2;
  var GOLD = "#ffd27a", HOT = "#ff8a3d", WHITE = "#fff4ce", STEEL = "#dfe6ee";

  function hash(i) { var s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }

  function glow(ctx, x, y, r, col, a) {
    var g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, U.rgba(col, a));
    g.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function ring(ctx, x, y, rx, ry, col, width) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.stroke();
  }

  function shard(ctx, x, base, w, h, lean, lit) {
    ctx.fillStyle = "#5a4a3e";
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.lineTo(x + lean, base - h);
    ctx.lineTo(x + w, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.moveTo(x + lean, base - h);
    ctx.lineTo(x + w, base);
    ctx.lineTo(x + w * 0.2, base);
    ctx.closePath();
    ctx.fill();
  }

  function sparks(ctx, n, p, reach, seed, col) {
    ctx.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var a = hash(seed + i) * TAU, d = reach * (0.2 + hash(seed + i + 40) * 0.8) * p;
      var x = Math.cos(a) * d, y = Math.sin(a) * d * 0.6 - p * p * -40 * hash(i);
      ctx.fillRect(x, y, 3, 3);
    }
  }

  function flame(ctx, x, base, w, h, sway, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * 0.7 + sway, base - h * 0.55, x + sway * 1.6, base - h);
    ctx.quadraticCurveTo(x + w * 0.8 + sway, base - h * 0.45, x + w, base);
    ctx.closePath();
    ctx.fill();
  }

  var FX = {
    // 裂地：落点爆光，冲击环贴地扩散，岩刺顺着方向依次顶出来
    // 挑空：所有近战共用，从地面向上的一道弧
    uplift: function (ctx, f, p) {
      var h = f.r * (0.45 + p * 0.75), d = f.dir || 1;
      glow(ctx, 0, -h * 0.5, 70, f.col, 0.5 * (1 - p));
      ctx.strokeStyle = U.rgba(WHITE, 1 - p);
      ctx.lineWidth = 3 + 12 * (1 - p);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-d * 26, 0);
      ctx.quadraticCurveTo(d * 62, -h * 0.4, d * 14, -h);
      ctx.stroke();
    },

    quake: function (ctx, f, p) {
      var dir = f.dir || 1, r = f.r || 170, hit = Math.min(1, p * 4);
      ctx.translate(dir * 90, 0);
      glow(ctx, 0, -10, 150 * (1 - p * 0.5), HOT, 0.75 * (1 - hit * 0.5));
      ring(ctx, 0, 2, r * (0.2 + p), r * (0.2 + p) * 0.2, U.rgba(WHITE, 0.9), 5 * (1 - p) + 1);
      ring(ctx, 0, 2, r * (0.1 + p * 0.7), r * (0.1 + p * 0.7) * 0.2, U.rgba(HOT, 0.8), 3);
      for (var i = 0; i < 9; i++) {
        var q = i / 8, side = q * 2 - 1, wave = Math.max(0, Math.min(1, (p * 2.2 - Math.abs(side) * 0.7)));
        var rise = Math.sin(wave * Math.PI);
        if (rise > 0) shard(ctx, side * r, 4, 13 + hash(i) * 8, (46 + hash(i + 9) * 58) * rise, (hash(i + 3) - 0.5) * 22, "#c9a878");
      }
      sparks(ctx, 18, Math.min(1, p * 1.6), r * 1.1, 3, GOLD);
    },

    // 盾冲：盾形冲击波压在前面，身后拖一串残影
    bash: function (ctx, f, p) {
      var dir = f.dir || 1, reach = f.reach || 210, front = reach * Math.min(1, p * 2.4);
      ctx.scale(dir, 1);
      for (var i = 0; i < 7; i++) {
        var y = -74 + i * 12, len = front * (0.55 + hash(i) * 0.45);
        ctx.strokeStyle = U.rgba(i % 2 ? GOLD : STEEL, 0.65);
        ctx.lineWidth = i % 3 ? 1.5 : 3;
        ctx.beginPath();
        ctx.moveTo(front - len, y);
        ctx.lineTo(front - 8, y);
        ctx.stroke();
      }
      for (var k = 3; k >= 0; k--) {
        var x = front - k * 22, a = 0.85 - k * 0.2, s = 1 + (3 - k) * 0.08;
        ctx.strokeStyle = U.rgba(k ? GOLD : WHITE, a);
        ctx.lineWidth = k ? 2 : 5;
        ctx.beginPath();
        ctx.ellipse(x, -42, 20 * s, 50 * s, 0, -1.35, 1.35);
        ctx.stroke();
      }
      glow(ctx, front + 8, -42, 76, WHITE, 0.6 * (1 - p));
      if (p > 0.35) sparks(ctx, 14, (p - 0.35) * 1.6, 110, 11, GOLD);
    },

    // 战吼：火舌从脚下卷起，两道声浪向外推
    cry: function (ctx, f, p) {
      var r = f.r || 120;
      glow(ctx, 0, -46, 120, HOT, 0.55 * (1 - p));
      ring(ctx, 0, -40, r * (0.3 + p * 1.1), r * (0.3 + p * 1.1) * 0.62, U.rgba(WHITE, 0.85), 4 * (1 - p) + 1);
      ring(ctx, 0, -40, r * (0.1 + p), r * (0.1 + p) * 0.62, U.rgba(HOT, 0.8), 3);
      for (var i = 0; i < 9; i++) {
        var x = (i - 4) * 13, h = (70 + hash(i) * 56) * Math.sin(Math.min(1, p * 1.5) * Math.PI);
        if (h > 0) flame(ctx, x, 4, 11, h, Math.sin(p * 9 + i) * 8, i % 2 ? HOT : GOLD);
      }
      for (var k = 0; k < 12; k++) {
        var a = k * TAU / 12, d1 = 44 + p * 70, d2 = d1 + 26 * (1 - p);
        ctx.strokeStyle = U.rgba(GOLD, 0.7);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d1, -42 + Math.sin(a) * d1 * 0.62);
        ctx.lineTo(Math.cos(a) * d2, -42 + Math.sin(a) * d2 * 0.62);
        ctx.stroke();
      }
    },

    // 旋斩：整圈剑轮带着火星转，脚下扫出尘环
    whirl: function (ctx, f, p) {
      var r = f.r || 150, turn = (f.dir || 1) * p * TAU * 1.4;
      ctx.translate(0, -42);
      ctx.scale(1, 0.5);
      glow(ctx, 0, 0, r * 1.1, GOLD, 0.3);
      for (var i = 0; i < 3; i++) {
        var a = turn + i * TAU / 3;
        ctx.strokeStyle = U.rgba(i ? GOLD : WHITE, 0.95);
        ctx.lineWidth = i ? 12 : 20;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.86 - i * 0.05), a, a + 1.5);
        ctx.stroke();
        ctx.strokeStyle = U.rgba(HOT, 0.5);
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.66 - i * 0.05), a - 0.3, a + 1.1);
        ctx.stroke();
      }
      ctx.lineCap = "butt";
      sparks(ctx, 16, p, r * 1.25, 21, WHITE);
      ring(ctx, 0, 84, r * (0.5 + p * 0.7), r * (0.5 + p * 0.7) * 0.5, U.rgba("#c9a878", 0.6), 4);
    },

    // 终极 · 焚天斩：两道交叉的火刃
    pyre: function (ctx, f, p) {
      var r = f.r || 240, open = Math.min(1, p * 3);
      glow(ctx, 0, -60, r * 1.1, HOT, 0.7);
      [-0.8, 0.8].forEach(function (a) {
        ctx.save();
        ctx.translate(0, -70);
        ctx.rotate(a);
        ctx.fillStyle = U.rgba(WHITE, 0.95);
        ctx.beginPath();
        ctx.moveTo(-r * open, 0);
        ctx.lineTo(0, -12);
        ctx.lineTo(r * open, 0);
        ctx.lineTo(0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
      ring(ctx, 0, 2, r * (0.3 + p * 0.8), r * (0.3 + p * 0.8) * 0.2, U.rgba(HOT, 0.9), 5);
      for (var i = 0; i < 12; i++) {
        var x = (i / 11 * 2 - 1) * r, h = (60 + hash(i) * 90) * Math.sin(p * Math.PI);
        flame(ctx, x, 4, 16, h, Math.sin(p * 8 + i) * 10, i % 2 ? HOT : GOLD);
      }
    },

    // 终极 · 誓约壁垒：展开时的金色盾穹
    bulwark: function (ctx, f, p) {
      var r = 118 * Math.min(1, p * 3);
      glow(ctx, 0, -46, 150, GOLD, 0.45);
      ctx.strokeStyle = U.rgba(WHITE, 0.9);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -8, r, r * 1.05, 0, Math.PI, 0);
      ctx.stroke();
      for (var i = 1; i < 6; i++) {
        var a = Math.PI + i * Math.PI / 6;
        ctx.strokeStyle = U.rgba(GOLD, 0.6);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(Math.cos(a) * r, -8 + Math.sin(a) * r * 1.05);
        ctx.stroke();
      }
    }
  };

  W.VanguardFx = {
    has: function (kind) { return !!FX[kind]; },
    draw: function (ctx, f, p) { FX[f.kind](ctx, f, p); },

    // 持续状态：战吼和壁垒期间身上一直看得出来
    aura: function (ctx, p, t) {
      if (p.cryT > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.translate(p.x, p.y);
        glow(ctx, 0, -36, 58, HOT, 0.22 + Math.sin(t * 7) * 0.05);
        for (var i = 0; i < 5; i++) flame(ctx, (i - 2) * 11, 2, 7, 26 + Math.sin(t * 9 + i * 2) * 11, Math.sin(t * 6 + i) * 4, U.rgba(i % 2 ? HOT : GOLD, 0.55));
        ctx.restore();
      }
      if (p.bulwarkT > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = U.rgba(GOLD, 0.45 + Math.sin(t * 5) * 0.15);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 8, 60, 76, 0, Math.PI, 0);
        ctx.stroke();
        ctx.restore();
      }
    },

    // 终极技能的画面，联机时对方也走这里
    ult: function (g, id, x, y, dir, r) {
      if (!FX[id]) { W.Feel.ring(g, x, y - 40, r || 170, GOLD); return; }
      g.fx.push({ kind: id, x: x, y: y, col: GOLD, t: 0, life: id === "pyre" ? 0.62 : 0.5, dir: dir || 1, r: r });
      g.shake(id === "pyre" ? 14 : 6);
    }
  };
})();
