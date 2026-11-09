/* 苔庭地形：弹力菌、孢子雾、根封。雾的烧开状态只活在当前房间，出门就重新长回来 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T;
  var SHROOM_HALF = 44, STEP_SLACK = 4;
  var FIRE_SHOTS = { orb: 1, meteor: 1 };
  var puffArt = null;

  function sealed(g, s) {
    return !s.needs.every(function (k) { return g.flags[k]; });
  }

  function fogCells(room) {
    var step = W.TUNE.MOSS.fogCell, list = [];
    (room.fog || []).forEach(function (f) {
      for (var y = f[1] * T + step / 2; y < (f[1] + f[3]) * T; y += step) {
        for (var x = f[0] * T + step / 2; x < (f[0] + f[2]) * T; x += step) list.push({ x: x, y: y, r: step * 0.75, burnT: 0, life: Infinity, seed: list.length });
      }
    });
    return list;
  }

  function covered(g, pl) {
    var cx = pl.x, cy = pl.y - pl.h / 2;
    return g.fog.some(function (c) { return c.burnT <= 0 && Math.abs(c.x - cx) < c.r && Math.abs(c.y - cy) < c.r + pl.h / 2; });
  }

  function bounce(g, pl) {
    var M = W.TUNE.MOSS;
    if (!pl.onGround || pl.downed) return;
    (g.room.shrooms || []).forEach(function (s, i) {
      if (Math.abs(pl.x - s[0] * T) > SHROOM_HALF || Math.abs(pl.y - s[1] * T) > STEP_SLACK) return;
      pl.vy = -M.bounce;
      pl.onGround = false;
      pl.sprung = true;
      pl.coyote = 0;
      pl.airJumps = pl.maxAir();
      g.shroomT[i] = 0.3;
      W.Feel.dust(g, pl.x, pl.y, 8);
      G.Sound.play("wind");
    });
  }

  function poison(g, pl, dt) {
    var M = W.TUNE.MOSS;
    pl.fogged = covered(g, pl) && !W.Herbs.active(pl, "antidote");
    if (!pl.fogged || pl.downed || g.dialog) return;
    // 只磨血不致死：死在雾里没有反应空间
    pl.hp = Math.max(1, pl.hp - pl.maxHp * M.fogDrain * dt);
  }

  function shroomArt(ctx, x, y, t, squash) {
    var frame = squash > 0 ? Math.min(6, 2 + Math.floor((0.3 - squash) / 0.3 * 5)) : 1;
    if (W.TerrainArt && W.TerrainArt.draw(ctx, "shroom_0" + frame, x - 48, y - 96, 96, 96)) return;
    var k = 1 - squash * 1.4, w = 42 * (1 + squash), h = 30 * k;
    ctx.fillStyle = "#c8c0a0";
    ctx.fillRect(x - 8, y - h * 0.6, 16, h * 0.6);
    var g = ctx.createLinearGradient(0, y - h - 8, 0, y - h * 0.4);
    g.addColorStop(0, "#e88a4a");
    g.addColorStop(1, "#8a3a3a");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.55, w, h * 0.6, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,232,170," + (0.6 + Math.sin(t * 3 + x) * 0.25) + ")";
    [-24, -6, 16].forEach(function (d, i) {
      ctx.beginPath();
      ctx.arc(x + d * (1 + squash), y - h * (0.72 + (i % 2) * 0.16), 4, 0, 7);
      ctx.fill();
    });
  }

  function sealArt(ctx, s, t, frame) {
    var x = s.x * T, y = s.y * T, w = s.w * T, h = s.h * T;
    if (W.TerrainArt && W.TerrainArt.draw(ctx, "root_seal_0" + (frame || 1), x, y, w, h)) return;
    ctx.fillStyle = "#2a2418";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#5a4a2e";
    ctx.lineWidth = 7;
    for (var i = 0; i < 7; i++) {
      var sx = x + (i / 6) * w, wob = Math.sin(t * 0.8 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.quadraticCurveTo(x + w - sx + x + wob, y + h / 2, sx, y + h);
      ctx.stroke();
    }
  }

  function stabArt(ctx, s, floor, t) {
    var B = W.TUNE.BOSS_MOSS;
    if (s.t > 0) {
      ctx.fillStyle = "rgba(200,240,120," + (0.35 + Math.sin(t * 24) * 0.15) + ")";
      ctx.fillRect(s.x - B.stabW / 2, floor - 6, B.stabW, 6);
      return;
    }
    var k = Math.min(1, (B.stabLife - s.up) * 10) * Math.min(1, s.up * 6), h = B.stabH * k;
    ctx.fillStyle = "#3e3522";
    [-20, 0, 20].forEach(function (d, i) {
      ctx.beginPath();
      ctx.moveTo(s.x + d - 16, floor);
      ctx.lineTo(s.x + d, floor - h * (i === 1 ? 1 : 0.7));
      ctx.lineTo(s.x + d + 16, floor);
      ctx.closePath();
      ctx.fill();
    });
  }

  function puffImage() {
    if (puffArt) return puffArt;
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, "rgba(176,214,104,0.5)");
    g.addColorStop(0.6, "rgba(130,176,84,0.24)");
    g.addColorStop(1, "rgba(100,150,70,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    puffArt = c;
    return c;
  }

  W.Moss = {
    prepare: function (g, room) {
      room.rects = room.rects.filter(function (r) { return !r.seal; });
      (room.seals || []).forEach(function (s) {
        if (sealed(g, s)) room.rects.push({ x: s.x * T, y: s.y * T, w: s.w * T, h: s.h * T, seal: s });
      });
      room.rects = room.rects.filter(function (r) { return !r.root; });
      (room.roots || []).forEach(function (r) { room.rects.push({ x: r[0] * T, y: r[1] * T, w: r[2] * T, h: r[3] * T, root: true }); });
      g.fog = fogCells(room);
      g.shroomT = {};
      g.openSeals = [];
      g.stabs = [];
    },

    update: function (g, dt) {
      var pl = g.player;
      bounce(g, pl);
      poison(g, pl, dt);
      for (var i = g.fog.length - 1; i >= 0; i--) {
        var c = g.fog[i];
        c.burnT = Math.max(0, c.burnT - dt);
        c.life -= dt;
        if (c.life <= 0) g.fog.splice(i, 1);
      }
      for (var k in g.shroomT) g.shroomT[k] = Math.max(0, g.shroomT[k] - dt);
      g.openSeals = (g.openSeals || []).filter(function (o) { o.t += dt; return o.t < 0.6; });
      this.tickStabs(g, dt);
    },

    // 首领倒下后马上开路，不用出门再进来
    unseal: function (g) {
      g.openSeals = g.openSeals || [];
      g.room.rects = g.room.rects.filter(function (r) {
        if (r.seal && !sealed(g, r.seal)) { g.openSeals.push({ seal: r.seal, t: 0 }); return false; }
        return true;
      });
    },

    // 根刺：先在地上亮出位置，再刺出来。躲开预警就不会被打
    stab: function (g, x, delay, dmg, src) {
      var w = g.room.w * T;
      g.stabs.push({ x: Math.max(3 * T, Math.min(w - 3 * T, x)), t: delay, dmg: dmg, src: src, up: 0 });
    },

    tickStabs: function (g, dt) {
      var B = W.TUNE.BOSS_MOSS, floor = g.room.floor * T;
      for (var i = g.stabs.length - 1; i >= 0; i--) {
        var s = g.stabs[i];
        if (s.t > 0) {
          s.t -= dt;
          if (s.t <= 0) {
            s.up = B.stabLife;
            if (s.src && !s.src.dead) s.src.strike(g, s.x - B.stabW / 2, floor - B.stabH, B.stabW, B.stabH, s.dmg);
            g.shake(4);
          }
        } else {
          s.up -= dt;
          if (s.up <= 0) g.stabs.splice(i, 1);
        }
      }
    },

    // 整间房涌雾，只有 safe 标出的火边不长
    bloom: function (g) {
      var M = W.TUNE.MOSS, B = W.TUNE.BOSS_MOSS, room = g.room, step = M.fogCell, floor = room.floor * T;
      for (var x = 3 * T; x < (room.w - 3) * T; x += step) {
        var safe = (room.safe || []).some(function (s) { return Math.abs(s * T - x) < B.safeR; });
        if (safe) continue;
        for (var y = floor - step / 2; y > floor - 3 * step; y -= step) g.fog.push({ x: x, y: y, r: step * 0.75, burnT: 0, life: B.bloomLife, seed: g.fog.length });
      }
    },

    // 孢囊妖的落点留一小团雾
    puff: function (g, x, y) {
      var M = W.TUNE.MOSS;
      g.fog.push({ x: x, y: y - 24, r: M.fogCell * 0.9, burnT: 0, life: M.puffLife, seed: g.fog.length });
    },

    burn: function (g, x, y, r) {
      var M = W.TUNE.MOSS, n = 0;
      g.fog.forEach(function (c) {
        if (c.burnT <= 0 && Math.hypot(c.x - x, c.y - y) < r + c.r) { c.burnT = M.fogBurn; n++; }
      });
      if (n) { g.burst(x, y, "#ffb04a", Math.min(24, 6 + n * 3)); G.Sound.play("fire"); }
      return n;
    },

    // 飞行中的火系弹道一路烧开雾
    shot: function (g, s) {
      if (g.fog.length && s.owner === "hero" && FIRE_SHOTS[s.kind]) this.burn(g, s.x, s.y, s.blast || 40);
    },

    draw: function (ctx, g, t) {
      (g.room.shrooms || []).forEach(function (s, i) { shroomArt(ctx, s[0] * T, s[1] * T, t, g.shroomT[i] || 0); });
      (g.stabs || []).forEach(function (s) { stabArt(ctx, s, g.room.floor * T, t); });
      g.room.rects.forEach(function (r) {
        if (r.seal) sealArt(ctx, r.seal, t);
        if (r.root) sealArt(ctx, { x: r.x / T, y: r.y / T, w: r.w / T, h: r.h / T }, t);
      });
      (g.openSeals || []).forEach(function (o) { sealArt(ctx, o.seal, t, Math.min(6, 1 + Math.floor(o.t * 10))); });
      (g.room.pools || []).forEach(function (w) {
        ctx.fillStyle = "rgba(90,150,150," + (0.42 + Math.sin(t * 1.5) * 0.06) + ")";
        ctx.fillRect(w[0] * T, w[1] * T - 5, w[2] * T, 7);
      });
    },

    // 雾盖在角色上面，人在雾里才看得出“被包住”
    drawFog: function (ctx, g, t) {
      if (!g.fog.length) return;
      var img = puffImage();
      g.fog.forEach(function (c) {
        if (c.burnT > 0) return;
        var a = Math.min(1, c.life) * (0.72 + Math.sin(t * 0.9 + c.seed) * 0.16), d = c.r * 2.5;
        ctx.globalAlpha = a;
        var px = c.x - d / 2 + Math.sin(t * 0.4 + c.seed * 1.7) * 12;
        if (!(W.TerrainArt && W.TerrainArt.draw(ctx, "fog_" + (1 + c.seed % 3) + "_0" + (1 + (Math.floor(t * 5) + c.seed) % 6), px, c.y - d / 2, d, d))) ctx.drawImage(img, px, c.y - d / 2, d, d);
      });
      ctx.globalAlpha = 1;
    },

    sealed: sealed
  };
})();
