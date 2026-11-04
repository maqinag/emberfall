/* 程序化美术 · 日系赛璐璐：渲染内核、地牢场景、道具、投射物 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var W = 1280, H = 720, TAU = Math.PI * 2;
  var INK = "#0a0710";
  var RES = 2;
  var SERIF = '"Noto Serif SC","Songti SC","STSong",serif';

  var Art = {};
  var K = (Art.core = {});
  K.INK = INK; K.RES = RES; K.W = W; K.H = H; K.TAU = TAU; K.SERIF = SERIF;

  function makeCanvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  K.makeCanvas = makeCanvas;

  /* ------------------------------ 赛璐璐内核 ------------------------------ */

  function grad(x, x0, y0, x1, y1, stops) {
    var g = x.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  K.grad = grad;

  // 亮部 / 固有色 / 暗部 三段硬切
  function cel(x, x0, y0, x1, y1, hi, base, shade, hp, sp) {
    hp = hp == null ? 0.22 : hp;
    sp = sp == null ? 0.68 : sp;
    var g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, hi);
    g.addColorStop(hp, hi);
    g.addColorStop(hp + 0.001, base);
    g.addColorStop(sp, base);
    g.addColorStop(sp + 0.001, shade);
    g.addColorStop(1, shade);
    return g;
  }
  K.cel = cel;

  function ink(x, w, color) {
    x.strokeStyle = color || INK;
    x.lineWidth = w == null ? 1.8 : w;
    x.lineJoin = "round";
    x.lineCap = "round";
    return x;
  }
  K.ink = ink;

  function path(x, pts, close) {
    x.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) x.moveTo(pts[i][0], pts[i][1]);
      else x.lineTo(pts[i][0], pts[i][1]);
    }
    if (close !== false) x.closePath();
  }
  K.path = path;

  function ellipsePath(x, cx, cy, rx, ry, rot) {
    x.beginPath();
    x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  }
  K.ellipsePath = ellipsePath;

  function limbPath(x, ax, ay, bx, by, aw, bw) {
    var dx = bx - ax, dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    var mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
    var bulge = (aw + bw) * 0.6;
    x.beginPath();
    x.moveTo(ax + nx * aw, ay + ny * aw);
    x.quadraticCurveTo(mx + nx * bulge, my + ny * bulge, bx + nx * bw, by + ny * bw);
    x.lineTo(bx - nx * bw, by - ny * bw);
    x.quadraticCurveTo(mx - nx * bulge, my - ny * bulge, ax - nx * aw, ay - ny * aw);
    x.closePath();
  }
  K.limbPath = limbPath;

  function limb(x, ax, ay, bx, by, aw, bw, hi, base, shade, inkW) {
    limbPath(x, ax, ay, bx, by, aw, bw);
    var dx = bx - ax, dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    x.fillStyle = cel(x, ax - nx * aw, ay - ny * aw, ax + nx * aw, ay + ny * aw, hi, base, shade, 0.34, 0.74);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  }
  K.limb = limb;

  function celEllipse(x, cx, cy, rx, ry, hi, base, shade, rot, inkW) {
    ellipsePath(x, cx, cy, rx, ry, rot);
    x.fillStyle = cel(x, cx - rx, cy - ry, cx + rx * 0.9, cy + ry, hi, base, shade, 0.24, 0.7);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  }
  K.celEllipse = celEllipse;

  function glow(x, cx, cy, r, color, a, squash) {
    x.save();
    x.globalCompositeOperation = "lighter";
    var g = x.createRadialGradient(cx, cy, Math.max(1, r * 0.04), cx, cy, Math.max(2, r));
    g.addColorStop(0, U.rgba(color, a));
    g.addColorStop(0.36, U.rgba(color, a * 0.52));
    g.addColorStop(1, U.rgba(color, 0));
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy, Math.max(1, r), Math.max(1, r * (squash || 1)), 0, 0, TAU);
    x.fill();
    x.restore();
  }
  K.glow = glow;

  function tongue(x, h, w, lean, col) {
    x.beginPath();
    x.moveTo(-w * 0.5, 0);
    x.bezierCurveTo(-w * 1.02, -h * 0.26, -w * 0.52 + lean * 0.7, -h * 0.66, lean, -h);
    x.bezierCurveTo(w * 0.56 + lean * 0.7, -h * 0.6, w * 0.95, -h * 0.24, w * 0.5, 0);
    x.closePath();
    x.fillStyle = col;
    x.fill();
  }

  // 分层平涂火焰
  function flame(x, cx, cy, s, t, seed, hot, mid, outer, glowCol) {
    s = s || 1;
    var sw = Math.sin(t * 4.6 + seed * 2.3);
    var sw2 = Math.sin(t * 7.1 + seed * 1.7);
    glow(x, cx, cy - 26 * s, 82 * s, glowCol || mid, 0.34);
    x.save();
    x.translate(cx, cy + Math.sin(t * 3.1 + seed) * 1.2 * s);
    tongue(x, (62 + sw * 4) * s, 27 * s, sw * 8 * s, outer);
    tongue(x, (47 + sw2 * 5) * s, 18 * s, sw2 * 7 * s, mid);
    tongue(x, (30 + sw * 4) * s, 10 * s, sw * 4 * s, hot);
    x.restore();
  }
  K.flame = flame;

  function star(x, cx, cy, r, inner, n, rot) {
    x.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = (rot || 0) + (i / (n * 2)) * TAU - Math.PI / 2;
      var rr = i % 2 === 0 ? r : (inner == null ? r * 0.42 : inner);
      var px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath();
  }
  K.star = star;

  function sparkle(x, cx, cy, r, color, a) {
    x.save();
    x.globalCompositeOperation = "lighter";
    x.fillStyle = U.rgba(color, a == null ? 0.85 : a);
    star(x, cx, cy, r, r * 0.16, 4, 0);
    x.fill();
    x.globalAlpha = 0.5;
    star(x, cx, cy, r * 0.55, r * 0.12, 4, Math.PI / 4);
    x.fill();
    x.restore();
  }
  K.sparkle = sparkle;

  function runeRing(x, cx, cy, r, color, t, n, alpha) {
    n = n || 8;
    x.save();
    x.globalCompositeOperation = "lighter";
    x.strokeStyle = U.rgba(color, alpha == null ? 0.5 : alpha);
    x.lineWidth = 1.6;
    x.beginPath();
    x.arc(cx, cy, r, 0, TAU);
    x.stroke();
    for (var i = 0; i < n; i++) {
      var a = t * 0.6 + (i / n) * TAU;
      var px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      x.save();
      x.translate(px, py);
      x.rotate(a + Math.PI / 2);
      x.beginPath();
      x.moveTo(-4, -3); x.lineTo(0, 3); x.lineTo(4, -3);
      x.stroke();
      x.restore();
    }
    x.restore();
  }
  K.runeRing = runeRing;

  function groundShadow(x, cx, cy, rx, ry, a) {
    x.save();
    var g = x.createRadialGradient(cx, cy, 1, cx, cy, rx);
    g.addColorStop(0, "rgba(0,0,0," + (a == null ? 0.42 : a) + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    x.fill();
    x.restore();
  }
  K.groundShadow = groundShadow;

  /* ------------------------------ 场景基调 ------------------------------ */

  function pal(biome) {
    var s = biome.stone;
    var f = biome.floor;
    return {
      deep: U.mix(s[0], "#05040a", 0.88),
      dark: U.mix(s[0], "#08060d", 0.68),
      mid: U.mix(s[1], "#0a0710", 0.4),
      lit: U.mix(s[2], "#0a0710", 0.24),
      hi: U.mix(s[2], "#ffe4c8", 0.55),
      trim: biome.trim,
      trimLo: U.mix(biome.trim, "#160d14", 0.55),
      trimHi: U.mix(biome.trim, "#fff6e2", 0.5),
      accent: biome.accent,
      glow: biome.glow,
      floor: [U.mix(f[0], "#0a0710", 0.26), U.mix(f[1], "#0a0710", 0.34), U.mix(f[2], "#0a0710", 0.44)],
      mote: biome.mote
    };
  }

  // 哥特尖拱
  function gothicPath(x, cx, hw, bottom, spring) {
    var R = hw * 2;
    var rise = Math.sqrt(R * R - hw * hw);
    var apex = spring - rise;
    x.beginPath();
    x.moveTo(cx - hw, bottom);
    x.lineTo(cx - hw, spring);
    x.arc(cx + hw, spring, R, Math.PI, Math.PI * 4 / 3, false);
    x.arc(cx - hw, spring, R, Math.PI * 5 / 3, Math.PI * 2, false);
    x.lineTo(cx + hw, bottom);
    x.closePath();
    return apex;
  }

  function masonry(x, p, rng) {
    var bw = 94, bh = 46;
    var wall = grad(x, 0, 0, 0, 470, [[0, p.deep], [0.34, p.dark], [1, U.mix(p.mid, "#100b14", 0.3)]]);
    x.fillStyle = wall;
    x.fillRect(0, 0, W, 472);

    for (var row = -1; row < 12; row++) {
      var y = 6 + row * bh;
      if (y > 470) break;
      var off = (row & 1) ? bw * 0.5 : 0;
      for (var bx = -bw; bx < W + bw; bx += bw) {
        var px = bx + off + (rng() - 0.5) * 4;
        var tone = U.mix(p.mid, p.lit, rng() * 0.62 - 0.06);
        x.fillStyle = tone;
        x.fillRect(px + 1.4, y + 1.4, bw - 2.8, bh - 2.8);

        x.fillStyle = grad(x, 0, y, 0, y + bh,
          [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.16)"]]);
        x.fillRect(px + 1.4, y + 1.4, bw - 2.8, bh - 2.8);

        x.fillStyle = U.rgba(p.hi, 0.16 + rng() * 0.12);
        x.fillRect(px + 1.4, y + 1.4, bw - 2.8, 2);
        x.fillStyle = U.rgba(p.hi, 0.09);
        x.fillRect(px + 1.4, y + 1.4, 1.6, bh - 2.8);
        x.fillStyle = "rgba(0,0,0,0.36)";
        x.fillRect(px + 1.4, y + bh - 4.8, bw - 2.8, 3.4);
        x.fillStyle = "rgba(0,0,0,0.24)";
        x.fillRect(px + bw - 3.2, y + 1.4, 1.8, bh - 2.8);

        for (var sp = 0; sp < 5; sp++) {
          x.fillStyle = rng() > 0.52 ? "rgba(0,0,0,0.16)" : U.rgba(p.hi, 0.08);
          x.fillRect(px + 4 + rng() * (bw - 12), y + 4 + rng() * (bh - 12),
            1.2 + rng() * 2.8, 1 + rng() * 1.8);
        }

        if (rng() > 0.78) {
          var chx = rng() > 0.5 ? px + 2 : px + bw - 12;
          var chy = y + 2;
          x.fillStyle = "rgba(4,3,8,0.5)";
          x.beginPath();
          x.moveTo(chx, chy);
          x.lineTo(chx + 7 + rng() * 5, chy);
          x.lineTo(chx, chy + 6 + rng() * 5);
          x.closePath();
          x.fill();
        }

        if (rng() > 0.84) {
          x.strokeStyle = "rgba(0,0,0,0.34)";
          x.lineWidth = 1.3;
          x.beginPath();
          var c0 = px + 16 + rng() * (bw - 40);
          x.moveTo(c0, y + 8);
          x.lineTo(c0 + 7, y + 20);
          x.lineTo(c0 + 2, y + 31);
          x.moveTo(c0 + 7, y + 20);
          x.lineTo(c0 + 14, y + 25);
          x.stroke();
        }

        if (y > 300 && rng() > 0.5) {
          x.fillStyle = "rgba(52,74,50," + (0.08 + rng() * 0.1).toFixed(3) + ")";
          x.beginPath();
          x.ellipse(px + 6 + rng() * (bw - 12), y + bh - 8 - rng() * 8,
            6 + rng() * 14, 3 + rng() * 5, 0, 0, TAU);
          x.fill();
        }

        if (rng() > 0.68) {
          var gx0 = px + 8 + rng() * (bw - 20);
          var gm = grad(x, 0, y + bh, 0, y + bh + 26,
            [[0, "rgba(6,4,10,0.22)"], [1, "rgba(6,4,10,0)"]]);
          x.fillStyle = gm;
          x.fillRect(gx0, y + bh - 2, 5 + rng() * 9, 26);
        }

        if (rng() > 0.9) {
          x.fillStyle = U.rgba(p.trim, 0.13);
          x.beginPath();
          x.arc(px + 22 + rng() * (bw - 44), y + 14 + rng() * 18, 2 + rng() * 3, 0, TAU);
          x.fill();
        }
      }
    }

    for (var r2 = 0; r2 < 12; r2++) {
      var yy = 6 + r2 * bh;
      if (yy > 470) break;
      x.fillStyle = "rgba(255,235,210,0.05)";
      x.fillRect(0, yy - 1, W, 1);
      x.fillStyle = "rgba(6,4,10,0.6)";
      x.fillRect(0, yy + 0.6, W, 1.6);
    }

    x.save();
    x.globalCompositeOperation = "lighter";
    var halo = x.createRadialGradient(640, 250, 20, 640, 260, 520);
    halo.addColorStop(0, U.rgba(p.accent, 0.05));
    halo.addColorStop(0.5, U.rgba(p.accent, 0.016));
    halo.addColorStop(1, U.rgba(p.accent, 0));
    x.fillStyle = halo;
    x.fillRect(0, 0, W, 500);
    x.restore();

    x.fillStyle = grad(x, 0, 0, 0, 120, [[0, "rgba(2,2,6,0.52)"], [1, "rgba(2,2,6,0)"]]);
    x.fillRect(0, 0, W, 120);
  }

  function dado(x, p) {
    x.fillStyle = p.deep;
    x.fillRect(0, 430, W, 42);
    x.fillStyle = cel(x, 0, 430, 0, 450, p.lit, p.mid, p.dark, 0.3, 0.72);
    x.fillRect(0, 430, W, 20);
    ink(x, 2); x.beginPath(); x.moveTo(0, 430.5); x.lineTo(W, 430.5); x.stroke();
    x.fillStyle = "rgba(0,0,0,0.34)";
    x.fillRect(0, 449, W, 8);
    ink(x, 1.4);
    x.beginPath(); x.moveTo(0, 471); x.lineTo(W, 471); x.stroke();

    for (var ix = 32; ix < W; ix += 76) {
      x.strokeStyle = U.rgba(p.trim, 0.3);
      x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(ix - 7, 438);
      x.lineTo(ix, 447);
      x.lineTo(ix + 7, 438);
      x.stroke();
      x.fillStyle = U.rgba(p.trimLo, 0.5);
      x.fillRect(ix - 2.4, 437, 4.8, 4.8);
    }
  }

  function pillar(x, p, cx, top, base, litRight) {
    var w = 54;
    var shaftTop = top + 40, shaftBot = base - 34;

    var g = litRight
      ? cel(x, cx - w / 2, 0, cx + w / 2, 0, p.hi, p.mid, p.dark, 0.3, 0.72)
      : cel(x, cx + w / 2, 0, cx - w / 2, 0, p.hi, p.mid, p.dark, 0.3, 0.72);
    x.fillStyle = g;
    x.fillRect(cx - w / 2, shaftTop, w, shaftBot - shaftTop);
    ink(x, 2.4);
    x.strokeRect(cx - w / 2, shaftTop, w, shaftBot - shaftTop);

    x.strokeStyle = "rgba(8,5,12,0.42)";
    x.lineWidth = 1.6;
    for (var f = -1; f <= 1; f++) {
      x.beginPath();
      x.moveTo(cx + f * 15, shaftTop + 8);
      x.lineTo(cx + f * 15, shaftBot - 8);
      x.stroke();
    }

    x.save();
    x.globalCompositeOperation = "lighter";
    var lx = litRight ? cx + w / 2 - 3 : cx - w / 2 + 3;
    x.strokeStyle = U.rgba(p.trim, 0.42);
    x.lineWidth = 2.2;
    x.beginPath(); x.moveTo(lx, shaftTop + 6); x.lineTo(lx, shaftBot - 6); x.stroke();
    x.restore();

    x.fillStyle = cel(x, 0, top + 8, 0, top + 42, p.hi, p.mid, p.dark, 0.26, 0.7);
    x.fillRect(cx - 40, top + 26, 80, 16);
    ink(x, 2); x.strokeRect(cx - 40, top + 26, 80, 16);
    x.fillStyle = cel(x, 0, top, 0, top + 26, p.hi, p.mid, p.dark, 0.3, 0.74);
    x.fillRect(cx - 32, top + 6, 64, 22);
    ink(x, 2); x.strokeRect(cx - 32, top + 6, 64, 22);

    x.strokeStyle = "rgba(10,7,16,0.7)";
    x.lineWidth = 1.6;
    x.beginPath();
    x.arc(cx - 13, top + 18, 8, Math.PI * 0.2, Math.PI * 1.25);
    x.arc(cx + 13, top + 18, 8, Math.PI * 1.75, Math.PI * 0.8);
    x.stroke();

    x.fillStyle = cel(x, 0, base - 34, 0, base, p.hi, p.mid, p.dark, 0.28, 0.7);
    x.fillRect(cx - 36, base - 34, 72, 14);
    ink(x, 2); x.strokeRect(cx - 36, base - 34, 72, 14);
    x.fillStyle = cel(x, 0, base - 20, 0, base, p.lit, p.mid, p.deep, 0.3, 0.7);
    x.fillRect(cx - 44, base - 20, 88, 20);
    ink(x, 2.2); x.strokeRect(cx - 44, base - 20, 88, 20);
  }

  function banner(x, p, cx, yTop, yBot) {
    var w = 60;
    var hi = "#9e3446";
    var base = "#5e1b26";
    var shade = "#1c0a10";

    function clothPath() {
      x.beginPath();
      x.moveTo(cx - w / 2, yTop);
      x.lineTo(cx + w / 2, yTop);
      x.lineTo(cx + w / 2, yBot - 18);
      x.lineTo(cx + w * 0.28, yBot - 4);
      x.lineTo(cx, yBot - 18);
      x.lineTo(cx - w * 0.28, yBot - 4);
      x.lineTo(cx - w / 2, yBot - 18);
      x.closePath();
    }

    x.fillStyle = "#241d2a";
    x.fillRect(cx - w / 2 - 10, yTop - 7, w + 20, 8);
    ink(x, 1.8);
    x.strokeRect(cx - w / 2 - 10, yTop - 7, w + 20, 8);
    x.fillStyle = U.rgba(p.trim, 0.6);
    x.beginPath(); x.arc(cx - w / 2 - 10, yTop - 3, 3.8, 0, TAU); x.fill();
    x.beginPath(); x.arc(cx + w / 2 + 10, yTop - 3, 3.8, 0, TAU); x.fill();

    clothPath();
    x.fillStyle = cel(x, cx - w / 2, 0, cx + w / 2, 0, hi, base, shade, 0.26, 0.68);
    x.fill();

    x.save();
    clothPath();
    x.clip();
    var f1 = x.createLinearGradient(cx - 18, 0, cx - 8, 0);
    f1.addColorStop(0, "rgba(0,0,0,0)");
    f1.addColorStop(0.65, "rgba(10,4,10,0.4)");
    f1.addColorStop(1, "rgba(255,232,190,0.1)");
    x.fillStyle = f1;
    x.fillRect(cx - 24, yTop, 20, yBot - yTop);
    var f2 = x.createLinearGradient(cx + 8, 0, cx + 18, 0);
    f2.addColorStop(0, "rgba(0,0,0,0)");
    f2.addColorStop(0.55, "rgba(10,4,10,0.34)");
    f2.addColorStop(1, "rgba(255,232,190,0.08)");
    x.fillStyle = f2;
    x.fillRect(cx + 4, yTop, 22, yBot - yTop);
    x.fillStyle = "rgba(10,5,12,0.28)";
    x.fillRect(cx - w / 2, yTop + 46, w, 9);
    x.fillRect(cx - w / 2, yTop + 132, w, 7);
    x.restore();

    clothPath();
    ink(x, 2.4);
    x.stroke();

    x.strokeStyle = U.rgba(p.trim, 0.6);
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(cx - w / 2 + 6, yTop + 8);
    x.lineTo(cx + w / 2 - 6, yTop + 8);
    x.lineTo(cx + w / 2 - 6, yBot - 26);
    x.stroke();
    x.beginPath();
    x.moveTo(cx - w / 2 + 6, yTop + 8);
    x.lineTo(cx - w / 2 + 6, yBot - 26);
    x.stroke();

    var my = yTop + (yBot - yTop) * 0.44;
    x.save();
    x.translate(cx, my);
    x.fillStyle = U.rgba(p.trimLo, 0.7);
    x.strokeStyle = U.rgba(p.trimHi, 0.9);
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(0, -24); x.lineTo(17, 0); x.lineTo(0, 24); x.lineTo(-17, 0);
    x.closePath();
    x.fill(); x.stroke();
    x.fillStyle = U.rgba(p.trimHi, 0.95);
    x.beginPath();
    x.moveTo(0, -14);
    x.bezierCurveTo(8, -5, 9, 4, 0, 11);
    x.bezierCurveTo(-9, 4, -8, -5, 0, -14);
    x.fill();
    x.restore();

    x.fillStyle = U.rgba(p.trimHi, 0.8);
    x.beginPath();
    x.moveTo(cx + w * 0.28, yBot - 9);
    x.lineTo(cx + w * 0.28 + 2.4, yBot - 4.5);
    x.lineTo(cx + w * 0.28, yBot);
    x.lineTo(cx + w * 0.28 - 2.4, yBot - 4.5);
    x.closePath(); x.fill();
    x.beginPath();
    x.moveTo(cx - w * 0.28, yBot - 9);
    x.lineTo(cx - w * 0.28 + 2.4, yBot - 4.5);
    x.lineTo(cx - w * 0.28, yBot);
    x.lineTo(cx - w * 0.28 - 2.4, yBot - 4.5);
    x.closePath(); x.fill();
  }

  function windowArt(x, p, rng) {
    var cx = 640, hw = 118, bottom = 440, spring = 330;
    var apex = spring - Math.sqrt(3) * hw;

    gothicPath(x, cx, hw + 74, bottom + 6, spring + 42);
    x.fillStyle = "rgba(4,3,8,0.42)";
    x.fill();
    ink(x, 2.4, "rgba(4,3,8,0.6)");
    x.stroke();

    gothicPath(x, cx, hw + 26, bottom + 12, spring + 4);
    x.fillStyle = cel(x, cx - hw - 26, 0, cx + hw + 26, 0, p.lit, p.mid, p.dark, 0.3, 0.72);
    x.fill();
    ink(x, 3.2);
    x.stroke();
    gothicPath(x, cx, hw + 22, bottom + 8, spring + 1);
    x.strokeStyle = U.rgba(p.accent, 0.22);
    x.lineWidth = 1.6;
    x.stroke();

    gothicPath(x, cx, hw + 9, bottom + 4, spring + 1);
    x.fillStyle = grad(x, 0, apex - 12, 0, bottom, [[0, "#0e0b18"], [0.55, "#08060e"], [1, "#05040a"]]);
    x.fill();
    ink(x, 2);
    x.stroke();

    gothicPath(x, cx, hw - 8, bottom - 12, spring - 2);
    x.save();
    x.clip();
    var bg = x.createLinearGradient(0, apex, 0, bottom);
    bg.addColorStop(0, "#20224a");
    bg.addColorStop(0.5, "#141126");
    bg.addColorStop(1, "#0b0914");
    x.fillStyle = bg;
    x.fillRect(cx - hw, apex - 20, hw * 2, bottom - apex + 40);

    var jewel = ["#20328a", "#4a2478", "#8a1c42", "#0d5a6a", "#8a5f1a", "#33246e"];
    var cols = 8, rows = 16;
    var gw = (hw * 2 - 20) / cols;
    var gh = (bottom - 22 - apex - 6) / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var px = cx - hw + 10 + c * gw;
        var py = apex + 6 + r * gh;
        var col = jewel[(r * 7 + c * 3 + Math.floor(rng() * 3)) % jewel.length];
        col = U.mix(col, p.accent, 0.04 + rng() * 0.08);
        var pg = x.createLinearGradient(px, py, px, py + gh);
        pg.addColorStop(0, U.mix(col, "#cbb8e8", 0.06 + (1 - r / rows) * 0.08));
        pg.addColorStop(0.45, col);
        pg.addColorStop(1, U.mix(col, "#06040b", 0.6));
        x.fillStyle = pg;
        x.fillRect(px + 1, py + 1, gw - 2, gh - 2);
        x.fillStyle = "rgba(255,255,255,0.06)";
        x.fillRect(px + 1, py + 1, gw - 2, 1);
      }
    }

    // 玻璃整体压暗 + 尘污
    var dirt = x.createLinearGradient(cx, apex, cx, bottom);
    dirt.addColorStop(0, "rgba(10,6,18,0.5)");
    dirt.addColorStop(0.42, "rgba(10,6,18,0.12)");
    dirt.addColorStop(0.78, "rgba(10,6,18,0.2)");
    dirt.addColorStop(1, "rgba(6,4,10,0.62)");
    x.fillStyle = dirt;
    x.fillRect(cx - hw, apex - 20, hw * 2, bottom - apex + 40);
    x.save();
    x.globalAlpha = 0.07;
    x.fillStyle = "#070410";
    for (var st = 0; st < 5; st++) {
      var sx0 = cx - hw + rng() * hw * 2;
      var sw0 = 6 + rng() * 16;
      x.beginPath();
      x.moveTo(sx0, apex);
      x.lineTo(sx0 + sw0, apex);
      x.lineTo(sx0 + sw0 - 26, bottom);
      x.lineTo(sx0 - 26, bottom);
      x.closePath();
      x.fill();
    }
    x.restore();
    x.save();
    x.globalCompositeOperation = "lighter";
    var inner = x.createRadialGradient(cx, 300, 10, cx, 300, 150);
    inner.addColorStop(0, U.rgba(p.accent, 0.12));
    inner.addColorStop(0.55, U.rgba(p.glow, 0.045));
    inner.addColorStop(1, U.rgba(p.glow, 0));
    x.fillStyle = inner;
    x.fillRect(cx - hw, apex, hw * 2, bottom - apex);
    x.restore();
    x.strokeStyle = "#0d0a15";
    x.lineWidth = 2.4;
    for (var c2 = 0; c2 <= cols; c2++) {
      var lx = cx - hw + 10 + c2 * gw;
      x.beginPath(); x.moveTo(lx, apex); x.lineTo(lx, bottom); x.stroke();
    }
    for (var r2 = 0; r2 <= rows; r2++) {
      var ly = apex + 6 + r2 * gh;
      x.beginPath(); x.moveTo(cx - hw, ly); x.lineTo(cx + hw, ly); x.stroke();
    }
    x.fillStyle = "rgba(255,255,255,0.05)";
    x.beginPath();
    x.moveTo(cx - hw, 200); x.lineTo(cx - hw + 66, 178); x.lineTo(cx - hw + 30, bottom); x.lineTo(cx - hw, bottom);
    x.closePath(); x.fill();
    x.restore();

    var mull = function (mx) {
      x.fillStyle = cel(x, mx - 7, 0, mx + 7, 0, p.lit, p.mid, p.dark, 0.34, 0.74);
      x.fillRect(mx - 7, 268, 14, 160);
      ink(x, 2);
      x.strokeRect(mx - 7, 268, 14, 160);
      x.fillStyle = U.rgba(p.hi, 0.22);
      x.fillRect(mx - 5, 270, 2.2, 156);
    };
    mull(cx - 46);
    mull(cx + 46);

    x.fillStyle = cel(x, 0, 334, 0, 348, p.lit, p.mid, p.dark, 0.3, 0.7);
    x.fillRect(cx - 104, 334, 208, 14);
    ink(x, 2);
    x.strokeRect(cx - 104, 334, 208, 14);

    x.beginPath(); x.arc(cx, 214, 48, 0, TAU);
    x.fillStyle = cel(x, cx - 48, 166, cx + 48, 262, p.lit, p.mid, p.dark, 0.3, 0.72);
    x.fill();
    ink(x, 3);
    x.stroke();
    x.beginPath(); x.arc(cx, 214, 37, 0, TAU);
    x.fillStyle = "#0c0914";
    x.fill();
    ink(x, 2);
    x.stroke();

    x.save();
    x.beginPath(); x.arc(cx, 214, 36, 0, TAU); x.clip();
    var eg = x.createRadialGradient(cx, 214, 2, cx, 214, 36);
    eg.addColorStop(0, "rgba(255,246,214,0.95)");
    eg.addColorStop(0.5, U.rgba(p.trim, 0.72));
    eg.addColorStop(1, "rgba(24,12,18,0)");
    x.fillStyle = eg;
    x.fillRect(cx - 36, 178, 72, 72);
    x.fillStyle = "rgba(255,250,226,0.96)";
    x.beginPath();
    x.moveTo(cx, 191);
    x.bezierCurveTo(cx + 13, 203, cx + 15, 220, cx, 234);
    x.bezierCurveTo(cx - 15, 220, cx - 13, 203, cx, 191);
    x.fill();
    x.restore();
    x.strokeStyle = U.rgba(p.trim, 0.5);
    x.lineWidth = 1.6;
    x.beginPath(); x.arc(cx, 214, 42, 0, TAU); x.stroke();

    x.fillStyle = cel(x, 0, 434, 0, 452, p.hi, p.mid, p.dark, 0.26, 0.68);
    x.fillRect(cx - 142, 434, 284, 18);
    ink(x, 2.4);
    x.strokeRect(cx - 142, 434, 284, 18);
    x.fillStyle = "rgba(0,0,0,0.4)";
    x.fillRect(cx - 142, 447, 284, 5);
  }

  function niche(x, p, cx) {
    gothicPath(x, cx, 46, 440, 400);
    x.fillStyle = "#06050b";
    x.fill();
    ink(x, 2.6);
    x.stroke();

    gothicPath(x, cx, 38, 434, 398);
    x.strokeStyle = U.rgba(p.trim, 0.22);
    x.lineWidth = 1.4;
    x.stroke();

    x.fillStyle = cel(x, 0, 410, 0, 436, p.lit, p.mid, p.dark, 0.3, 0.72);
    x.fillRect(cx - 34, 412, 68, 22);
    ink(x, 1.8);
    x.strokeRect(cx - 34, 412, 68, 22);

    x.fillStyle = cel(x, cx - 24, 0, cx + 24, 0, p.lit, p.mid, p.dark, 0.3, 0.7);
    x.beginPath();
    x.moveTo(cx - 21, 414);
    x.lineTo(cx - 13, 372);
    x.quadraticCurveTo(cx - 13, 356, cx, 352);
    x.quadraticCurveTo(cx + 13, 356, cx + 13, 372);
    x.lineTo(cx + 21, 414);
    x.closePath();
    x.fill();
    ink(x, 1.8);
    x.stroke();

    x.fillStyle = "#0a0810";
    x.beginPath();
    x.ellipse(cx, 366, 9, 12, 0, 0, TAU);
    x.fill();

    x.fillStyle = U.rgba(p.accent, 0.55);
    x.beginPath(); x.arc(cx - 3.6, 367, 1.5, 0, TAU); x.fill();
    x.beginPath(); x.arc(cx + 3.6, 367, 1.5, 0, TAU); x.fill();
  }

  function chain(x, cx, y0, len) {
    x.save();
    x.translate(cx, y0);
    for (var i = 0; i < len; i++) {
      var y = i * 15;
      var vert = i % 2 === 0;
      x.beginPath();
      x.ellipse(0, y, vert ? 4.6 : 7.4, vert ? 8.4 : 5.6, 0, 0, TAU);
      x.strokeStyle = "#1c1722";
      x.lineWidth = 4.6;
      x.stroke();
      x.strokeStyle = U.rgba("#8a8098", 0.5);
      x.lineWidth = 1.2;
      x.stroke();
    }
    x.strokeStyle = "#1c1722";
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, len * 15 + 6, 8, -Math.PI * 0.4, Math.PI * 1.2);
    x.stroke();
    x.strokeStyle = U.rgba("#8a8098", 0.4);
    x.lineWidth = 1.2;
    x.stroke();
    x.restore();
  }

  function torchBracket(x, p, tx) {
    x.fillStyle = "#241e2a";
    x.beginPath();
    x.moveTo(tx - 11, 316); x.lineTo(tx + 11, 316);
    x.lineTo(tx + 8, 342); x.lineTo(tx - 8, 342);
    x.closePath(); x.fill();
    ink(x, 1.6); x.stroke();

    x.strokeStyle = "#241e2a";
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(tx, 330);
    x.quadraticCurveTo(tx + 20, 322, tx + 15, 300);
    x.stroke();
    x.strokeStyle = U.rgba("#9a8fa8", 0.35);
    x.lineWidth = 1.4;
    x.stroke();

    x.fillStyle = "#2c2432";
    x.beginPath();
    x.moveTo(tx + 6, 296);
    x.lineTo(tx + 24, 296);
    x.lineTo(tx + 20, 310);
    x.quadraticCurveTo(tx + 15, 316, tx + 10, 310);
    x.closePath();
    x.fill();
    ink(x, 1.6); x.stroke();
    x.fillStyle = U.rgba(p.trim, 0.35);
    x.fillRect(tx + 7.5, 296, 15, 2.2);
  }

  function floorArt(x, p, rng) {
    var vx = 640, vy = 300, fy = 720;

    x.fillStyle = grad(x, 0, 470, 0, 720, [[0, p.floor[0]], [0.5, p.floor[1]], [1, p.floor[2]]]);
    x.fillRect(0, 470, W, 252);

    var rows = [470, 487, 507, 531, 559, 592, 631, 675, 720];
    var cols = [];
    for (var cb = -760; cb <= 2040; cb += 112) cols.push(cb);

    function px(xb, y) {
      var t = (y - vy) / (fy - vy);
      return vx + (xb - vx) * t;
    }

    for (var r = 0; r < rows.length - 1; r++) {
      var y0 = rows[r], y1 = rows[r + 1];
      var stagger = (r & 1) ? 56 : 0;
      for (var c = 0; c < cols.length - 1; c++) {
        var xa = cols[c] + stagger, xb = cols[c + 1] + stagger;
        x.beginPath();
        x.moveTo(px(xa, y0), y0);
        x.lineTo(px(xb, y0), y0);
        x.lineTo(px(xb, y1), y1);
        x.lineTo(px(xa, y1), y1);
        x.closePath();
        var tone = U.shade(p.floor[r % 3], (rng() - 0.5) * 0.16 + (r & 1 ? -0.02 : 0.03));
        x.fillStyle = tone;
        x.fill();

        x.strokeStyle = "rgba(255,236,210,0.055)";
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(px(xa, y0) + 1, y0 + 0.8);
        x.lineTo(px(xb, y0) - 1, y0 + 0.8);
        x.stroke();

        x.strokeStyle = "rgba(5,3,8,0.6)";
        x.lineWidth = 1.5;
        x.stroke();

        x.strokeStyle = "rgba(3,2,6,0.3)";
        x.lineWidth = 0.9;
        x.beginPath();
        x.moveTo(px(xb, y0) - 0.8, y0 + 1.5);
        x.lineTo(px(xb, y1) - 0.8, y1 - 1.5);
        x.stroke();

        if (rng() > 0.8) {
          x.strokeStyle = "rgba(4,3,7,0.4)";
          x.lineWidth = 1.1;
          var crx = U.lerp(px(xa, y0), px(xb, y0), 0.24 + rng() * 0.5);
          x.beginPath();
          x.moveTo(crx, y0 + 2);
          x.lineTo(crx + (rng() - 0.5) * 12, (y0 + y1) * 0.5);
          x.lineTo(crx + (rng() - 0.5) * 18, y1 - 2);
          x.stroke();
        }

        if (rng() > 0.86) {
          x.fillStyle = "rgba(255,238,214,0.05)";
          x.beginPath();
          x.ellipse(U.lerp(px(xa, y0), px(xb, y0), rng()), (y0 + y1) * 0.5,
            Math.max(3, Math.abs(px(xb, y0) - px(xa, y0)) * 0.18), Math.max(1.2, (y1 - y0) * 0.2), 0, 0, TAU);
          x.fill();
        }
      }
    }

    x.strokeStyle = "rgba(255,240,220,0.07)";
    x.lineWidth = 1.2;
    for (var r2 = 1; r2 < rows.length - 1; r2++) {
      x.beginPath();
      x.moveTo(0, rows[r2] + 1);
      x.lineTo(W, rows[r2] + 1);
      x.stroke();
    }

    for (var k = 0; k < 9; k++) {
      var cxp = 120 + rng() * 1040, cyp = 492 + rng() * 200;
      x.strokeStyle = "rgba(4,3,7,0.44)";
      x.lineWidth = 1.3;
      x.beginPath();
      x.moveTo(cxp, cyp);
      x.lineTo(cxp + (rng() - 0.5) * 30, cyp + 5 + rng() * 10);
      x.lineTo(cxp + (rng() - 0.5) * 46, cyp + 12 + rng() * 14);
      x.stroke();
    }

    var puddles = [[338, 664, 30, 7], [946, 650, 24, 6], [598, 700, 38, 8]];
    for (var pd = 0; pd < puddles.length; pd++) {
      var q = puddles[pd];
      x.fillStyle = "rgba(10,10,22,0.55)";
      x.beginPath();
      x.ellipse(q[0], q[1], q[2], q[3], 0, 0, TAU);
      x.fill();
      x.strokeStyle = U.rgba(p.trim, 0.2);
      x.lineWidth = 1;
      x.beginPath();
      x.ellipse(q[0], q[1] - 0.6, q[2] * 0.82, q[3] * 0.62, 0, Math.PI * 1.08, Math.PI * 1.92);
      x.stroke();
      x.save();
      x.globalCompositeOperation = "lighter";
      var refl = grad(x, 0, q[1] - q[3] * 2.4, 0, q[1] + q[3],
        [[0, U.rgba(p.accent, 0.0)], [0.55, U.rgba(p.accent, 0.1)], [1, U.rgba(p.accent, 0.02)]]);
      x.fillStyle = refl;
      x.fillRect(q[0] - q[2] * 0.3, q[1] - q[3] * 2.4, q[2] * 0.6, q[3] * 3.4);
      x.restore();
    }

    for (var i = 0; i < 19; i++) {
      var rx = i < 8 ? 30 + rng() * 220 : (i < 15 ? 1030 + rng() * 220 : 380 + rng() * 520);
      var ry = 496 + rng() * 210;
      var rw = 5 + rng() * 15;
      x.beginPath();
      x.moveTo(rx - rw, ry);
      x.lineTo(rx - rw * 0.4, ry - rw * 0.8);
      x.lineTo(rx + rw * 0.5, ry - rw * 0.55);
      x.lineTo(rx + rw, ry);
      x.closePath();
      x.fillStyle = p.floor[2];
      x.fill();
      x.strokeStyle = "rgba(8,6,12,0.6)";
      x.lineWidth = 1.1;
      x.stroke();
      x.strokeStyle = U.rgba(p.trim, 0.14);
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(rx - rw * 0.4, ry - rw * 0.8);
      x.lineTo(rx + rw * 0.5, ry - rw * 0.55);
      x.stroke();
    }

    x.fillStyle = grad(x, 0, 470, 0, 512, [[0, "rgba(3,2,6,0.62)"], [1, "rgba(3,2,6,0)"]]);
    x.fillRect(0, 470, W, 46);

    x.fillStyle = grad(x, 0, 640, 0, 720, [[0, "rgba(3,2,6,0)"], [1, "rgba(3,2,6,0.58)"]]);
    x.fillRect(0, 640, W, 80);
  }

  function vignette(x) {
    var vg = x.createRadialGradient(640, 350, 240, 640, 390, 800);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(0.6, "rgba(0,0,0,0.05)");
    vg.addColorStop(1, "rgba(0,0,0,0.42)");
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);

    var side = x.createLinearGradient(0, 0, 140, 0);
    side.addColorStop(0, "rgba(0,0,0,0.26)");
    side.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = side;
    x.fillRect(0, 0, 140, H);
    var side2 = x.createLinearGradient(W, 0, W - 140, 0);
    side2.addColorStop(0, "rgba(0,0,0,0.26)");
    side2.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = side2;
    x.fillRect(W - 140, 0, 140, H);
  }

  /* ------------------------------ 房间构建 ------------------------------ */

  Art.buildRoom = function (biome, roomType, opts) {
    var c = makeCanvas(W * RES, H * RES);
    var x = c.getContext("2d");
    x.setTransform(RES, 0, 0, RES, 0, 0);
    var p = pal(biome);
    var rng = U.seeded((U.hash(biome.id + ":" + roomType + ":cel") || 17) >>> 0);

    masonry(x, p, rng);
    dado(x, p);
    if (opts && opts.hall) {
      // 连续长厅：不要中央大门，改成一整段可重复的墙身
      pillar(x, p, 300, 108, 470, true);
      pillar(x, p, 980, 108, 470, false);
      niche(x, p, 458);
      niche(x, p, 822);
      banner(x, p, 300, 196, 424);
      banner(x, p, 980, 196, 424);
      chain(x, 250, -8, 11);
      chain(x, 1030, -8, 11);
      torchBracket(x, p, 230);
      torchBracket(x, p, 1050);
      x.save();
      var rx = 640, ry = 316;
      x.fillStyle = cel(x, rx - 64, ry - 64, rx + 64, ry + 64, "#5a4d68", "#332838", "#150f1c", 0.3, 0.7);
      x.beginPath();
      x.arc(rx, ry, 58, 0, TAU);
      x.fill();
      ink(x, 2.2);
      x.stroke();
      x.strokeStyle = "rgba(233,201,139,0.2)";
      x.lineWidth = 1.2;
      x.beginPath();
      x.arc(rx, ry, 46, 0, TAU);
      x.stroke();
      x.strokeStyle = "rgba(12,8,16,0.55)";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(rx - 8, ry - 44);
      x.lineTo(rx + 4, ry - 2);
      x.lineTo(rx - 5, ry + 16);
      x.lineTo(rx + 7, ry + 44);
      x.stroke();
      x.font = "600 34px " + SERIF;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillStyle = "rgba(233,201,139,0.28)";
      x.fillText("烬", rx, ry + 2);
      x.restore();
      floorArt(x, p, rng);
    } else {
      pillar(x, p, 430, 108, 470, true);
      pillar(x, p, 850, 108, 470, false);
      windowArt(x, p, rng);
      niche(x, p, 318);
      niche(x, p, 962);
      banner(x, p, 430, 196, 424);
      banner(x, p, 850, 196, 424);
      chain(x, 250, -8, 11);
      chain(x, 1030, -8, 11);
      torchBracket(x, p, 230);
      torchBracket(x, p, 1050);
      floorArt(x, p, rng);
    }
    if (!(opts && opts.plain)) vignette(x);

    return { canvas: c, torches: [230, 1050], kind: "room" };
  };

  Art.drawRoom = function (ctx, bg, t, biome) {
    if (!bg || !bg.canvas) return;
    if (!bg.graded) {
      var gc = document.createElement("canvas");
      gc.width = bg.canvas.width;
      gc.height = bg.canvas.height;
      var gx = gc.getContext("2d");
      if (gx.filter !== undefined) gx.filter = "saturate(0.66) brightness(0.8) contrast(1.08)";
      gx.drawImage(bg.canvas, 0, 0);
      gx.filter = "none";
      bg.graded = gc;
    }
    ctx.drawImage(bg.graded, 0, 0, W, H);

    var topShade = ctx.createLinearGradient(0, 0, 0, 420);
    topShade.addColorStop(0, "rgba(3,5,11,0.44)");
    topShade.addColorStop(0.55, "rgba(3,5,11,0.16)");
    topShade.addColorStop(1, "rgba(3,5,11,0)");
    ctx.fillStyle = topShade;
    ctx.fillRect(0, 0, W, 430);

    var glowCol = biome.glow;
    var accent = biome.accent;
    var breathe = 0.62 + Math.sin(t * 0.8) * 0.07 + Math.sin(t * 2.7) * 0.03;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var shafts = [[-118, -52, 0.055], [-34, 40, 0.07], [52, 118, 0.052]];
    for (var sh = 0; sh < shafts.length; sh++) {
      var s0 = shafts[sh][0], s1 = shafts[sh][1];
      var sa = shafts[sh][2] * breathe * (0.85 + Math.sin(t * 0.55 + sh * 1.9) * 0.15);
      var beam = ctx.createLinearGradient(0, 200, 0, 700);
      beam.addColorStop(0, U.rgba(accent, sa));
      beam.addColorStop(0.55, U.rgba(glowCol, sa * 0.55));
      beam.addColorStop(1, U.rgba(glowCol, 0));
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(640 + s0, 190);
      ctx.lineTo(640 + s1, 190);
      ctx.lineTo(640 + s1 * 2.1, 718);
      ctx.lineTo(640 + s0 * 2.1, 718);
      ctx.closePath();
      ctx.fill();
    }

    var wg = ctx.createRadialGradient(640, 250, 12, 640, 250, 360);
    wg.addColorStop(0, U.rgba(accent, 0.12 * breathe));
    wg.addColorStop(0.4, U.rgba(glowCol, 0.04 * breathe));
    wg.addColorStop(1, U.rgba(glowCol, 0));
    ctx.fillStyle = wg;
    ctx.fillRect(270, 20, 740, 490);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var pool = ctx.createRadialGradient(640, 616, 8, 640, 616, 320);
    pool.addColorStop(0, U.rgba(accent, 0.1 * breathe));
    pool.addColorStop(0.5, U.rgba(glowCol, 0.034 * breathe));
    pool.addColorStop(1, U.rgba(glowCol, 0));
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(640, 618, 320, 82, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    var torches = bg.torches || [230, 1050];
    for (var i = 0; i < torches.length; i++) {
      var tx = torches[i] + 15;
      var flick = 1 + Math.sin(t * 8.4 + i * 2.3) * 0.07 + Math.sin(t * 15.7 + i) * 0.035;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var wpool = ctx.createRadialGradient(tx, 300, 10, tx, 306, 210 * flick);
      wpool.addColorStop(0, U.rgba(glowCol, 0.2 * flick));
      wpool.addColorStop(0.35, U.rgba(U.mix(glowCol, "#ff9a4a", 0.4), 0.1 * flick));
      wpool.addColorStop(1, U.rgba(glowCol, 0));
      ctx.fillStyle = wpool;
      ctx.beginPath();
      ctx.ellipse(tx, 308, 190 * flick, 168 * flick, 0, 0, TAU);
      ctx.fill();

      var fpool = ctx.createRadialGradient(tx, 648, 6, tx, 648, 190 * flick);
      fpool.addColorStop(0, U.rgba(U.mix(glowCol, "#ffb060", 0.35), 0.16 * flick));
      fpool.addColorStop(0.45, U.rgba(glowCol, 0.06 * flick));
      fpool.addColorStop(1, U.rgba(glowCol, 0));
      ctx.fillStyle = fpool;
      ctx.beginPath();
      ctx.ellipse(tx, 652, 178 * flick, 48 * flick, 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      glow(ctx, tx, 286, 190 * flick, glowCol, 0.17);
      glow(ctx, tx, 560, 120 * flick, glowCol, 0.042, 0.4);
      flame(ctx, tx, 300, 0.95 * flick, t, i * 3.1 + 1,
        "#fff8de", U.mix(glowCol, "#ffe6b0", 0.35),
        U.mix(glowCol, "#a02f14", 0.42), glowCol);
    }

    // 火把在湿地面上的倒影
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var rf = 0; rf < torches.length; rf++) {
      var rtx = torches[rf] + 15;
      var rflick = 1 + Math.sin(t * 8.4 + rf * 2.3) * 0.07;
      var refl = ctx.createLinearGradient(0, 474, 0, 718);
      refl.addColorStop(0, U.rgba(glowCol, 0.1 * rflick));
      refl.addColorStop(0.5, U.rgba(glowCol, 0.045 * rflick));
      refl.addColorStop(1, U.rgba(glowCol, 0));
      ctx.fillStyle = refl;
      ctx.beginPath();
      ctx.moveTo(rtx - 10, 474);
      ctx.lineTo(rtx + 10, 474);
      ctx.lineTo(rtx + 32, 718);
      ctx.lineTo(rtx - 32, 718);
      ctx.closePath();
      ctx.fill();

      var core = ctx.createLinearGradient(0, 500, 0, 718);
      core.addColorStop(0, U.rgba("#ffd9a0", 0.09 * rflick));
      core.addColorStop(1, U.rgba("#ffd9a0", 0));
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.moveTo(rtx - 3.5, 500);
      ctx.lineTo(rtx + 3.5, 500);
      ctx.lineTo(rtx + 9, 718);
      ctx.lineTo(rtx - 9, 718);
      ctx.closePath();
      ctx.fill();
    }
    // 彩窗投在地上的冷光
    var wref = ctx.createLinearGradient(0, 470, 0, 718);
    wref.addColorStop(0, U.rgba(accent, 0.07 * breathe));
    wref.addColorStop(0.55, U.rgba(accent, 0.028 * breathe));
    wref.addColorStop(1, U.rgba(accent, 0));
    ctx.fillStyle = wref;
    ctx.beginPath();
    ctx.moveTo(548, 470);
    ctx.lineTo(732, 470);
    ctx.lineTo(812, 718);
    ctx.lineTo(468, 718);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var i2 = 0; i2 < torches.length; i2++) {
      var etx = torches[i2] + 15;
      for (var em = 0; em < 9; em++) {
        var es = U.seeded(em * 97 + i2 * 31 + 7)();
        var period = 1.7 + es * 1.6;
        var ph = ((t / period) + es) % 1;
        var ex = etx + Math.sin(t * 1.7 + es * 9) * (5 + es * 13);
        var ey = 300 - ph * (96 + es * 96);
        var ea = Math.sin(ph * Math.PI) * (0.3 + es * 0.32);
        var er = 0.7 + es * 1.7;
        ctx.fillStyle = U.rgba("#ffc98a", ea);
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, TAU);
        ctx.fill();
      }
    }
    for (var m = 0; m < 30; m++) {
      var s = U.seeded(m * 733 + 29)();
      var mx = (s * W + t * (3 + s * 10)) % W;
      var my = 120 + ((s * 619 + t * (4 + s * 6)) % 480);
      var inBeam = mx > 400 && mx < 880 && my > 200;
      var a = (inBeam ? 0.16 : 0.07) + Math.sin(t * 1.4 + m) * 0.035;
      ctx.fillStyle = U.rgba(inBeam ? accent : biome.mote, a);
      ctx.beginPath();
      ctx.arc(mx, my, 0.8 + s * 1.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.66;
    for (var f = 0; f < 3; f++) {
      var fy = 512 + f * 58;
      var xoff = Math.sin(t * (0.07 + f * 0.025) + f * 1.7) * (74 + f * 26);
      var fg = ctx.createLinearGradient(0, fy - 34, 0, fy + 56);
      fg.addColorStop(0, "rgba(0,0,0,0)");
      fg.addColorStop(0.5, biome.fog);
      fg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(640 + xoff, fy, 700 + f * 40, 38 + f * 9, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /* ------------------------------ 门 ------------------------------ */

  Art.drawDoor = function (ctx, door, t) {
    var x = door.x, y = door.y;
    var col = door.color;
    var boss = door.type === "boss";
    var hw = boss ? 46 : 38;
    var bottom = y;
    var spring = boss ? 502 : 512;
    var pulse = 0.7 + Math.sin(t * 3.2 + x * 0.013) * 0.22;

    var stoneHi = "#463c50", stoneMid = "#2b2435", stoneLo = "#15101d";

    ctx.save();

    groundShadow(ctx, x, y + 4, hw + 34, 18, 0.5);
    glow(ctx, x, y - 66, boss ? 150 : 120, col, 0.15 * pulse, 1.15);

    gothicPath(ctx, x, hw + 16, bottom + 8, spring + 4);
    ctx.fillStyle = cel(ctx, x - hw - 16, 0, x + hw + 16, 0, stoneHi, stoneMid, stoneLo, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();

    gothicPath(ctx, x, hw + 10, bottom + 5, spring + 3);
    ink(ctx, 1.3, "rgba(8,5,12,0.6)");
    ctx.stroke();
    ctx.strokeStyle = U.rgba(U.mix(stoneHi, "#ffffff", 0.3), 0.16);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - hw - 13, spring + 8);
    ctx.lineTo(x - hw - 13, bottom + 5);
    ctx.moveTo(x + hw + 13, spring + 8);
    ctx.lineTo(x + hw + 13, bottom + 5);
    ctx.stroke();

    gothicPath(ctx, x, hw, bottom + 2, spring);
    ctx.fillStyle = grad(ctx, 0, spring - 70, 0, bottom, [[0, "#05040a"], [0.6, "#080610"], [1, "#0d0814"]]);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    gothicPath(ctx, x, hw - 7, bottom - 3, spring + 2);
    ctx.save();
    ctx.clip();
    var wood = U.mix(col, "#241722", 0.87);
    ctx.fillStyle = cel(ctx, x - hw, 0, x + hw, 0, U.mix(wood, "#ffeedd", 0.09), wood, U.mix(wood, "#000000", 0.5), 0.3, 0.72);
    ctx.fillRect(x - hw, spring - 80, hw * 2, bottom - spring + 90);

    ctx.strokeStyle = "rgba(6,4,9,0.55)";
    ctx.lineWidth = 1.6;
    for (var i = 0; i < 3; i++) {
      var lx = x - hw + 17 + i * ((hw * 2 - 34) / 2);
      ctx.beginPath();
      ctx.moveTo(lx, spring - 60);
      ctx.lineTo(lx, bottom);
      ctx.stroke();
    }
    for (var b = 0; b < 2; b++) {
      var by = y - 44 - b * 52;
      ctx.fillStyle = "#242230";
      ctx.fillRect(x - hw, by, hw * 2, 7);
      ink(ctx, 1.2, "#0a0710");
      ctx.strokeRect(x - hw, by, hw * 2, 7);
      ctx.fillStyle = "rgba(190,180,215,0.2)";
      ctx.fillRect(x - hw, by, hw * 2, 1.6);
      ctx.fillStyle = "#5b5568";
      for (var rv = 0; rv < 4; rv++) {
        ctx.beginPath();
        ctx.arc(x - hw + 10 + rv * ((hw * 2 - 20) / 3), by + 3.5, 1.5, 0, TAU);
        ctx.fill();
      }
    }
    ctx.strokeStyle = U.rgba(col, 0.45);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(x + hw * 0.42, y - 52, 7, 0, TAU);
    ctx.stroke();
    ctx.restore();

    gothicPath(ctx, x, hw - 7, bottom - 3, spring + 2);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = U.rgba(col, 0.6 * pulse);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = U.rgba(col, 0.2 * pulse);
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.restore();

    var cy = y - 96;
    ctx.save();
    ctx.translate(x, cy);
    ctx.rotate(Math.PI / 4);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = U.rgba(col, 0.5 + Math.sin(t * 4.4 + x) * 0.18);
    ctx.lineWidth = 2;
    ctx.strokeRect(-7.5, -7.5, 15, 15);
    ctx.strokeRect(-3.8, -3.8, 7.6, 7.6);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, x, cy, 22, col, 0.18 * pulse);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var spill = ctx.createRadialGradient(x, y + 2, 2, x, y + 2, hw + 38);
    spill.addColorStop(0, U.rgba(col, 0.26 * pulse));
    spill.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, hw + 38, 18, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    var label = door.label || "";
    var sub = !boss && door.reward ? "收益 · " + door.reward : "";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 15px " + SERIF;
    var tw = ctx.measureText(label).width + 30;
    if (sub) {
      ctx.font = "500 8.5px 'Microsoft YaHei',sans-serif";
      tw = Math.max(tw, ctx.measureText(sub).width + 26);
    }
    var top = spring - Math.sqrt(3) * hw;
    var plateH = sub ? 38 : 26;
    var plateY = top - (sub ? 52 : 40);
    U.roundRect(ctx, x - tw / 2, plateY, tw, plateH, 3);
    ctx.fillStyle = "rgba(7,6,12,0.84)";
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = "600 15px " + SERIF;
    ctx.fillText(label, x, plateY + 13);
    if (sub) {
      ctx.font = "500 8.5px 'Microsoft YaHei',sans-serif";
      ctx.fillStyle = door.grade === "danger" ? "rgba(255,150,150,0.86)"
        : door.grade === "risk" ? "rgba(255,198,140,0.82)"
          : "rgba(190,210,190,0.7)";
      ctx.fillText(sub, x, plateY + 27);
    }

    if (boss) {
      ctx.fillStyle = U.rgba(col, 0.55);
      ctx.beginPath();
      ctx.moveTo(x - 22, top - 50);
      ctx.lineTo(x - 12, top - 62);
      ctx.lineTo(x - 4, top - 52);
      ctx.lineTo(x, top - 66);
      ctx.lineTo(x + 4, top - 52);
      ctx.lineTo(x + 12, top - 62);
      ctx.lineTo(x + 22, top - 50);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  /* ------------------------------ 挑战裂隙 ------------------------------ */

  Art.drawRift = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var col = obj.color || "#ff8a9a";
    var pulse = 0.68 + Math.sin(t * 2.6 + 0.7) * 0.24;
    var H = 186;
    var topY = y - H;

    ctx.save();

    groundShadow(ctx, x, y + 4, 92, 18, 0.55);

    // 地面法阵
    ctx.save();
    ctx.translate(x, y + 2);
    ctx.scale(1, 0.26);
    ctx.globalCompositeOperation = "lighter";
    var ring = ctx.createRadialGradient(0, 0, 8, 0, 0, 96);
    ring.addColorStop(0, U.rgba(col, 0.3 * pulse));
    ring.addColorStop(0.55, U.rgba(col, 0.12 * pulse));
    ring.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = U.rgba(col, 0.28);
    ctx.lineWidth = 1;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -t * 22;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    for (var r = 0; r < 8; r++) {
      var ra = t * 0.5 + r * (TAU / 8);
      var rx1 = Math.cos(ra) * 62, ry1 = Math.sin(ra) * 62;
      var rx2 = Math.cos(ra) * 70, ry2 = Math.sin(ra) * 70;
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.stroke();
    }
    ctx.restore();

    // 两侧碎岩
    for (var s = -1; s <= 1; s += 2) {
      var bx = x + s * 58;
      ctx.beginPath();
      ctx.moveTo(bx - s * 22, y + 4);
      ctx.lineTo(bx - s * 8, y - 62);
      ctx.lineTo(bx + s * 6, y - 24);
      ctx.lineTo(bx + s * 20, y + 4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, bx - 24, 0, bx + 24, 0, "#4a3f5a", "#2c2438", "#141020", 0.3, 0.72);
      ctx.fill();
      ink(ctx, 1.6, "rgba(8,5,12,0.7)");
      ctx.stroke();
      ctx.strokeStyle = U.rgba(col, 0.42);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - s * 8, y - 58);
      ctx.lineTo(bx + s * 4, y - 26);
      ctx.stroke();
    }

    // 裂隙外辉光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var halo = ctx.createRadialGradient(x, y - 88, 6, x, y - 88, 132);
    halo.addColorStop(0, U.rgba(col, 0.34 * pulse));
    halo.addColorStop(0.5, U.rgba(col, 0.12 * pulse));
    halo.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(x - 150, topY - 90, 300, H + 130);
    ctx.restore();

    // 裂隙本体
    var lx = [], rx = [];
    for (var i = 0; i <= 12; i++) {
      var k = i / 12;
      var w = 27 * Math.pow(1 - k, 0.62) + 2.5;
      var wob = Math.sin(i * 2.35 + 1.2) * 3.2 + Math.sin(i * 5.1) * 1.4;
      lx.push([x - w + wob, y - k * H]);
      rx.push([x + w + wob * 0.6, y - k * H]);
    }
    ctx.beginPath();
    ctx.moveTo(lx[0][0], lx[0][1]);
    for (var l = 1; l < lx.length; l++) ctx.lineTo(lx[l][0], lx[l][1]);
    for (var rr = rx.length - 1; rr >= 0; rr--) ctx.lineTo(rx[rr][0], rx[rr][1]);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, 0, topY, 0, y, [[0, "#040208"], [0.5, "#0a0511"], [1, "#140818"]]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    var inner = ctx.createRadialGradient(x, y - 60, 4, x, y - 60, 120);
    inner.addColorStop(0, U.rgba(col, 0.32));
    inner.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = inner;
    ctx.fillRect(x - 60, topY, 120, H);
    for (var st = 0; st < 5; st++) {
      var sy = y - 18 - st * 36 - (t * 24 % 36);
      ctx.strokeStyle = U.rgba(col, 0.24);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 30, sy);
      ctx.lineTo(x + 30, sy + 10);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = U.rgba(col, 0.8 * pulse);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(lx[0][0], lx[0][1]);
    for (var a = 1; a < lx.length; a++) ctx.lineTo(lx[a][0], lx[a][1]);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx[0][0], rx[0][1]);
    for (var b2 = 1; b2 < rx.length; b2++) ctx.lineTo(rx[b2][0], rx[b2][1]);
    ctx.stroke();
    ctx.restore();

    // 悬浮符文
    var runeY = y - 96 + Math.sin(t * 1.8) * 6;
    ctx.save();
    ctx.translate(x, runeY);
    ctx.rotate(t * 1.2);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = U.rgba(col, 0.72 + Math.sin(t * 4) * 0.16);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();

    // 上升灰烬
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var p = 0; p < 14; p++) {
      var ph = (t * 0.28 + p * 0.113) % 1;
      var px = x + Math.sin(p * 2.3 + t * 1.5) * (10 + ph * 16);
      var py = y - 6 - ph * (H + 20);
      ctx.fillStyle = U.rgba(col, (1 - ph) * 0.7);
      ctx.beginPath();
      ctx.arc(px, py, 0.9 + (1 - ph) * 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 标牌
    var label = obj.label || "挑战裂隙";
    var sub = obj.reward ? "收益 · " + obj.reward : "";
    ctx.font = "600 14px " + SERIF;
    var tw = ctx.measureText(label).width + 34;
    if (sub) {
      ctx.font = "500 8.5px 'Microsoft YaHei',sans-serif";
      tw = Math.max(tw, ctx.measureText(sub).width + 26);
    }
    var plateY = topY - 48;
    U.roundRect(ctx, x - tw / 2, plateY, tw, sub ? 38 : 26, 4);
    ctx.fillStyle = "rgba(7,6,12,0.84)";
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.58);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 14px " + SERIF;
    ctx.fillStyle = col;
    ctx.fillText(label, x, plateY + 13);
    if (sub) {
      ctx.font = "500 8.5px 'Microsoft YaHei',sans-serif";
      ctx.fillStyle = "rgba(255,196,168,0.86)";
      ctx.fillText(sub, x, plateY + 27);
    }

    ctx.restore();
  };

  /* ------------------------------ 场景道具 ------------------------------ */

  Art.drawChest = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var cursed = obj.kind === "cursed";
    var bob = obj.opened ? 0 : Math.sin(t * 2.2 + 1.3) * 1.6;
    ctx.save();
    ctx.translate(x, y + bob);
    groundShadow(ctx, 0, 6, 62, 12, 0.5);

    var woodHi = cursed ? "#b07096" : "#c98a52";
    var wood = cursed ? "#5a3350" : "#7d4c2c";
    var woodLo = cursed ? "#281626" : "#3c2315";
    var ironHi = cursed ? "#c0a0d8" : "#9aa0b8";
    var iron = cursed ? "#5a4468" : "#4b4a5c";

    if (!obj.opened) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var g = ctx.createRadialGradient(0, -30, 2, 0, -30, 74);
      g.addColorStop(0, cursed ? "rgba(255,110,170,0.2)" : "rgba(255,214,138,0.17)");
      g.addColorStop(1, cursed ? "rgba(255,110,170,0)" : "rgba(255,214,138,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -30, 74, 0, TAU); ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = cel(ctx, -42, 0, 42, 0, woodHi, wood, woodLo, 0.28, 0.7);
    U.roundRect(ctx, -42, -40, 84, 40, 3);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(30,16,10,0.6)";
    ctx.lineWidth = 1.4;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 20, -36);
      ctx.lineTo(i * 20, -3);
      ctx.stroke();
    }

    ctx.fillStyle = iron;
    ctx.fillRect(-42, -25, 84, 6);
    ctx.fillRect(-33, -40, 6, 40);
    ctx.fillRect(27, -40, 6, 40);
    ctx.fillStyle = U.rgba(ironHi, 0.45);
    ctx.fillRect(-42, -25, 84, 1.4);
    ctx.fillRect(-33, -40, 1.4, 40);
    ctx.fillRect(27, -40, 1.4, 40);

    ctx.save();
    if (obj.opened) {
      ctx.translate(0, -40);
      ctx.rotate(-0.9);
      ctx.translate(0, 40);
    }
    ctx.fillStyle = cel(ctx, 0, -62, 0, -38, woodHi, wood, woodLo, 0.3, 0.72);
    ctx.beginPath();
    ctx.moveTo(-44, -38);
    ctx.lineTo(-44, -52);
    ctx.quadraticCurveTo(-44, -64, -24, -64);
    ctx.lineTo(24, -64);
    ctx.quadraticCurveTo(44, -64, 44, -52);
    ctx.lineTo(44, -38);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();
    ctx.fillStyle = iron;
    ctx.fillRect(-44, -48, 88, 5);
    ctx.fillStyle = U.rgba(ironHi, 0.4);
    ctx.fillRect(-44, -48, 88, 1.2);
    ctx.restore();

    if (!obj.opened) {
      ctx.fillStyle = cel(ctx, -8, -40, 8, -18, U.mix("#ffd88a", "#fff", 0.3), "#e0b45c", "#8a6420", 0.3, 0.7);
      U.roundRect(ctx, -7, -30, 14, 16, 2);
      ctx.fill();
      ink(ctx, 1.6);
      ctx.stroke();
      ctx.fillStyle = "#241a12";
      ctx.beginPath(); ctx.arc(0, -23, 2.6, 0, TAU); ctx.fill();
      ctx.fillRect(-1, -23, 2, 6);
      if (cursed) {
        glow(ctx, 0, -52, 44, "#ff7a9a", 0.22 + Math.sin(t * 3.4) * 0.06);
        ctx.strokeStyle = U.rgba("#ffb0c8", 0.7);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-10, -54); ctx.lineTo(0, -64); ctx.lineTo(10, -54); ctx.lineTo(0, -44); ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -60); ctx.lineTo(0, -48);
        ctx.stroke();
      }
    } else {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var g2 = ctx.createLinearGradient(0, -44, 0, -66);
      g2.addColorStop(0, cursed ? "rgba(255,154,196,0.5)" : "rgba(255,226,150,0.55)");
      g2.addColorStop(1, cursed ? "rgba(255,154,196,0)" : "rgba(255,226,150,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(-38, -68, 76, 26);
      ctx.restore();
      sparkle(ctx, 0, -58, 8 + Math.sin(t * 3) * 2, cursed ? "#ffc0d8" : "#ffe6a8", 0.7);
    }

    ctx.strokeStyle = "rgba(255,240,210,0.18)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-38, -36);
    ctx.lineTo(20, -36);
    ctx.stroke();
    ctx.restore();
  };

  Art.drawCampfire = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var lit = !obj.used;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 2, 74, 16, 0.55);

    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * TAU;
      var sx = Math.cos(a) * 46, sy = Math.sin(a) * 13 - 2;
      celEllipse(ctx, sx, sy, 11, 7, "#7b6a72", "#4e3f48", "#241b22", 0, 1.4);
    }

    ctx.strokeStyle = "#2a1a14";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(24, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -26); ctx.lineTo(26, -10); ctx.stroke();
    ctx.strokeStyle = "#5a3826";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(24, -26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, -26); ctx.lineTo(26, -10); ctx.stroke();

    if (lit) {
      flame(ctx, 0, -20, 1.5, t, 2.2, "#fff6d2", "#ffc46a", "#e06a28", "#ffb066");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var s = 0; s < 6; s++) {
        var sd = U.seeded(s * 97 + 5)();
        var tt = (t * (0.7 + sd * 0.5) + sd * 10) % 1;
        var ex = Math.sin(t * 2 + s) * (10 + tt * 18);
        var ey = -26 - tt * 84;
        ctx.fillStyle = U.rgba("#ffc46a", (1 - tt) * 0.7);
        ctx.beginPath();
        ctx.arc(ex, ey, 1.5 + sd * 1.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    } else {
      glow(ctx, 0, -14, 46, "#ff8a4a", 0.16, 0.5);
      ctx.fillStyle = "rgba(255,120,60,0.5)";
      ctx.beginPath(); ctx.arc(-4, -12, 3.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -15, 2.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  Art.drawShrine = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 2, 78, 16, 0.5);

    var stoneHi = "#8f8496", stoneMid = "#584e60", stoneLo = "#2a2433";
    var goldHi = "#ffe9b0", gold = "#d8ac5e", goldLo = "#7a5520";

    ctx.fillStyle = cel(ctx, -50, -18, 50, -18, stoneHi, stoneMid, stoneLo, 0.28, 0.7);
    U.roundRect(ctx, -50, -20, 100, 20, 2);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();
    ctx.fillStyle = cel(ctx, -40, 0, 40, 0, stoneHi, stoneMid, stoneLo, 0.3, 0.7);
    U.roundRect(ctx, -40, -44, 80, 26, 2);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    ctx.strokeStyle = U.rgba(gold, 0.85);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-30, -28);
    ctx.lineTo(-20, -34);
    ctx.lineTo(-10, -28);
    ctx.lineTo(0, -34);
    ctx.lineTo(10, -28);
    ctx.lineTo(20, -34);
    ctx.lineTo(30, -28);
    ctx.stroke();

    gothicPath(ctx, 0, 34, -40, -52);
    ctx.fillStyle = "rgba(6,5,11,0.7)";
    ctx.fill();
    ink(ctx, 1.8);
    ctx.stroke();

    var fy = -92 + Math.sin(t * 1.8) * 4;
    glow(ctx, 0, fy, 62, "#8fe6d8", 0.22);
    ctx.save();
    ctx.translate(0, fy);
    ctx.rotate(Math.sin(t * 1.1) * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, -18, 13, 18, "#e6fffa", "#7fe0d0", "#247a78", 0.3, 0.72);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
    sparkle(ctx, -20, fy - 16, 4, "#bff8ec", 0.7);
    sparkle(ctx, 22, fy + 8, 3, "#bff8ec", 0.6);

    for (var i = -1; i <= 1; i += 2) {
      var cx = i * 26;
      ctx.fillStyle = "#c9bda6";
      ctx.fillRect(cx - 2.6, -70, 5.2, 26);
      ctx.fillStyle = cel(ctx, cx - 5, -78, cx + 5, -78, goldHi, gold, goldLo, 0.3, 0.7);
      ctx.beginPath(); ctx.ellipse(cx, -70, 6, 3, 0, 0, TAU); ctx.fill();
      ink(ctx, 1.2); ctx.stroke();
      flame(ctx, cx, -78, 0.26, t, i * 2.1, "#fffbe8", "#ffe0a0", "#e09a4a", "#ffd08a");
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(143,230,216,0.4)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -60, 30, 0, TAU);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  Art.drawAltar = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var used = !!obj.used;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 4, 78, 16, 0.52);

    var stoneHi = "#7c7388", stoneMid = "#4a4254", stoneLo = "#231d2b";
    celEllipse(ctx, 0, 0, 62, 17, "#8a8096", "#554c60", "#2a2433", 0, 2);
    ctx.fillStyle = cel(ctx, -38, -46, 38, -46, stoneHi, stoneMid, stoneLo, 0.3, 0.72);
    U.roundRect(ctx, -38, -52, 76, 52, 3);
    ctx.fill();
    ink(ctx, 2.1);
    ctx.stroke();

    ctx.fillStyle = cel(ctx, -34, -60, 34, -60, "#9c92a8", "#6a6076", "#332c3e", 0.3, 0.7);
    U.roundRect(ctx, -34, -66, 68, 16, 4);
    ctx.fill();
    ink(ctx, 1.8);
    ctx.stroke();

    ctx.strokeStyle = U.rgba("#c8a8ff", 0.55);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-24, -26); ctx.lineTo(-12, -34); ctx.lineTo(0, -26);
    ctx.lineTo(12, -34); ctx.lineTo(24, -26);
    ctx.stroke();

    if (!used) {
      flame(ctx, 0, -74, 0.7, t, 1.7, "#f6efff", "#d8c0ff", "#7a5cc0", "#b9a6ff");
      ctx.save();
      ctx.translate(0, -108 + Math.sin(t * 2.1) * 5);
      ctx.rotate(t * 0.8);
      ctx.strokeStyle = U.rgba("#d8c8ff", 0.75);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(9, 0); ctx.lineTo(0, 11); ctx.lineTo(-9, 0); ctx.closePath();
      ctx.stroke();
      ctx.restore();
      sparkle(ctx, -26, -96, 4, "#dbc8ff", 0.7);
      sparkle(ctx, 28, -82, 3, "#dbc8ff", 0.6);
    } else {
      glow(ctx, 0, -72, 36, "#6a5a90", 0.12);
      ctx.fillStyle = "rgba(160,140,200,0.25)";
      ctx.beginPath(); ctx.arc(-5, -72, 2.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -78, 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  Art.drawCache = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var opened = !!obj.opened;
    var seed = obj.seed || 0;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 2, 36, 9, 0.48);

    // 灰烬堆
    ctx.beginPath();
    ctx.moveTo(-32, 1);
    ctx.quadraticCurveTo(-19, -10, 0, -8);
    ctx.quadraticCurveTo(19, -10, 32, 1);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -32, -10, 32, 1, "#71687a", "#4b4454", "#282232", 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();

    var jugHi = opened ? "#8c8172" : "#a89478";
    var jugMid = opened ? "#5d5346" : "#77644c";
    var jugLo = opened ? "#2c2620" : "#3a2f23";

    // 罐体
    ctx.beginPath();
    ctx.moveTo(-13, -9);
    ctx.bezierCurveTo(-27, -20, -24, -46, -11, -51);
    ctx.lineTo(11, -51);
    ctx.bezierCurveTo(24, -46, 27, -20, 13, -9);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -24, -51, 22, -9, jugHi, jugMid, jugLo, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.8);
    ctx.stroke();

    // 铜箍
    ctx.strokeStyle = U.rgba("#c99a58", opened ? 0.32 : 0.62);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-21, -30);
    ctx.quadraticCurveTo(0, -25, 21, -30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -17);
    ctx.quadraticCurveTo(0, -13, 16, -17);
    ctx.stroke();

    // 裂纹
    ctx.strokeStyle = "rgba(10,7,14,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4 + seed * 0.4, -46);
    ctx.lineTo(1, -36);
    ctx.lineTo(-2, -27);
    ctx.stroke();

    // 罐口
    celEllipse(ctx, 0, -51, 13, 4.6, "#97846a", "#61503c", "#2f261c", 0, 1.5);
    if (opened) {
      ctx.fillStyle = "rgba(6,4,9,0.85)";
      ctx.beginPath();
      ctx.ellipse(0, -51, 8.5, 2.8, 0, 0, TAU);
      ctx.fill();
      // 掉落的盖子
      ctx.save();
      ctx.translate(25, -6);
      ctx.rotate(-0.35);
      celEllipse(ctx, 0, 0, 8, 3, "#8d7a62", "#5b4b39", "#2c231b", 0, 1.3);
      ctx.restore();
    } else {
      celEllipse(ctx, 0, -53, 9, 3.2, "#c4b18e", "#8a7454", "#453626", 0, 1.2);
      var pulse = 0.5 + Math.sin(t * 3 + seed) * 0.5;
      glow(ctx, 0, -34, 32 + pulse * 6, "#ffb066", 0.1 + pulse * 0.05, 0.9);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var i = 0; i < 5; i++) {
        var ph = (t * 0.5 + i * 0.19 + seed * 0.1) % 1;
        var ex = Math.sin(t * 1.7 + i * 2.1) * (5 + ph * 9);
        var ey = -48 - ph * 34;
        ctx.fillStyle = U.rgba("#ffc07a", (1 - ph) * 0.65);
        ctx.beginPath();
        ctx.arc(ex, ey, 0.9 + (1 - ph) * 1.3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      sparkle(ctx, 0, -60, 2.4, "#ffd9a0", 0.35 + pulse * 0.3);
    }
    ctx.restore();
  };

  Art.drawExtract = function (ctx, obj, t) {
    var x = obj.x, y = obj.y;
    var col = "#ffd98a";
    var pulse = 0.6 + Math.sin(t * 2.1 + 0.9) * 0.24;
    var H = 118;
    var topY = y - H;
    ctx.save();

    groundShadow(ctx, x, y + 3, 64, 14, 0.5);

    // 地面法阵
    ctx.save();
    ctx.translate(x, y + 2);
    ctx.scale(1, 0.32);
    ctx.globalCompositeOperation = "lighter";
    var ring = ctx.createRadialGradient(0, 0, 6, 0, 0, 76);
    ring.addColorStop(0, U.rgba(col, 0.32 * pulse));
    ring.addColorStop(0.6, U.rgba(col, 0.1 * pulse));
    ring.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.45);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = t * 18;
    ctx.strokeStyle = U.rgba(col, 0.26);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 66, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 石门框
    var stoneHi = "#6b6072", stoneMid = "#433a4c", stoneLo = "#221b2b";
    for (var s = -1; s <= 1; s += 2) {
      ctx.fillStyle = cel(ctx, x + s * 30, topY, x + s * 30, y, stoneHi, stoneMid, stoneLo, 0.3, 0.72);
      U.roundRect(ctx, x + (s > 0 ? 21 : -34), topY + 8, 13, H - 8, 2);
      ctx.fill();
      ink(ctx, 1.7);
      ctx.stroke();
    }
    ctx.fillStyle = cel(ctx, x - 40, topY, x + 40, topY + 14, stoneHi, stoneMid, stoneLo, 0.3, 0.7);
    U.roundRect(ctx, x - 40, topY - 2, 80, 14, 3);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();
    // 门楣金饰
    ctx.strokeStyle = U.rgba(col, 0.7);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 26, topY + 8);
    ctx.lineTo(x - 12, topY + 3);
    ctx.lineTo(x, topY + 8);
    ctx.lineTo(x + 12, topY + 3);
    ctx.lineTo(x + 26, topY + 8);
    ctx.stroke();

    // 中央光柱
    var beam = ctx.createLinearGradient(x, topY, x, y);
    beam.addColorStop(0, U.rgba(col, 0));
    beam.addColorStop(0.35, U.rgba(col, 0.16 * pulse));
    beam.addColorStop(1, U.rgba(col, 0.3 * pulse));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x - 7, topY + 12);
    ctx.lineTo(x + 7, topY + 12);
    ctx.lineTo(x + 14, y);
    ctx.closePath();
    ctx.fill();

    // 引导符文
    ctx.translate(x, y - 62 + Math.sin(t * 1.6) * 4);
    ctx.rotate(t * 0.9);
    ctx.strokeStyle = U.rgba(col, 0.55 + Math.sin(t * 3.4) * 0.18);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.strokeStyle = U.rgba(col, 0.4);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();

    // 上升余烬
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var p = 0; p < 12; p++) {
      var ph = (t * 0.34 + p * 0.131) % 1;
      var px = x + Math.sin(p * 2.7 + t * 1.3) * (6 + ph * 20);
      var py = y - 8 - ph * (H + 22);
      ctx.fillStyle = U.rgba(col, (1 - ph) * 0.7);
      ctx.beginPath();
      ctx.arc(px, py, 0.9 + (1 - ph) * 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    sparkle(ctx, x - 26, topY + 16, 3, "#fff0c8", 0.5);
    sparkle(ctx, x + 24, topY + 30, 2.4, "#fff0c8", 0.4);

    // 标牌
    var label = obj.label || "撤离祭坛";
    ctx.font = "600 13px " + SERIF;
    var tw = ctx.measureText(label).width + 30;
    var plateY = topY - 42;
    U.roundRect(ctx, x - tw / 2, plateY, tw, 26, 4);
    ctx.fillStyle = "rgba(7,6,12,0.84)";
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.55);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = col;
    ctx.fillText(label, x, plateY + 14);

    ctx.restore();
  };

  Art.drawHazards = function (ctx, hazards, t) {
    for (var i = 0; i < hazards.length; i++) {
      var h = hazards[i];
      var pulse = 0.5 + Math.sin(t * 3.2 + h.seed) * 0.5;

      if (h.kind === "ice") {
        ctx.save();
        ellipsePath(ctx, h.x, h.y, h.r, h.r * 0.34);
        var ig = ctx.createLinearGradient(h.x - h.r, h.y - h.r * 0.3, h.x + h.r, h.y + h.r * 0.3);
        ig.addColorStop(0, "rgba(168,232,255,0.2)");
        ig.addColorStop(0.5, "rgba(226,250,255,0.1)");
        ig.addColorStop(1, "rgba(120,190,230,0.22)");
        ctx.fillStyle = ig;
        ctx.fill();
        ctx.strokeStyle = "rgba(210,245,255,0.3)";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.strokeStyle = "rgba(240,255,255,0.35)";
        ctx.lineWidth = 1.1;
        for (var c = 0; c < 3; c++) {
          var a = h.seed + c * 2.1;
          var sx = h.x + Math.cos(a) * h.r * 0.4;
          var sy = h.y + Math.sin(a) * h.r * 0.12;
          ctx.beginPath();
          ctx.moveTo(sx - 18, sy + 2);
          ctx.lineTo(sx, sy - 5);
          ctx.lineTo(sx + 22, sy + 3);
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === "thorn") {
        ctx.save();
        ellipsePath(ctx, h.x, h.y, h.r, h.r * 0.32);
        ctx.fillStyle = "rgba(28,56,34,0.42)";
        ctx.fill();
        ctx.strokeStyle = "rgba(130,220,130,0.26)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        var n = 7;
        for (var s = 0; s < n; s++) {
          var ang = (s / n) * Math.PI * 2 + h.seed;
          var bx = h.x + Math.cos(ang) * h.r * 0.72;
          var by = h.y + Math.sin(ang) * h.r * 0.22;
          var hgt = 13 + Math.sin(t * 2.4 + s + h.seed) * 3;
          ctx.fillStyle = s % 2 ? "#5d9e5a" : "#7dbb72";
          ctx.beginPath();
          ctx.moveTo(bx - 3.4, by);
          ctx.lineTo(bx, by - hgt);
          ctx.lineTo(bx + 3.4, by);
          ctx.closePath();
          ctx.fill();
          ink(ctx, 1.1);
          ctx.stroke();
        }
        ctx.restore();
      } else if (h.kind === "breath") {
        ctx.save();
        var active = h.phase === "active";
        var warn = h.phase === "warn";
        var alpha = active ? 0.42 : warn ? 0.1 + pulse * 0.08 : 0.035;
        var bg = ctx.createLinearGradient(110, h.y - 58, 110, h.y + 58);
        bg.addColorStop(0, U.rgba(h.color, 0));
        bg.addColorStop(0.32, U.rgba(h.color, alpha * 0.55));
        bg.addColorStop(0.5, U.rgba(h.color, alpha));
        bg.addColorStop(0.68, U.rgba(h.color, alpha * 0.55));
        bg.addColorStop(1, U.rgba(h.color, 0));
        ctx.fillStyle = bg;
        ctx.fillRect(110, h.y - 58, 1060, 116);
        if (active) {
          ctx.strokeStyle = U.rgba("#fff2e8", 0.35);
          ctx.lineWidth = 1.6;
          for (var l = 0; l < 4; l++) {
            var ly = h.y - 30 + l * 20;
            ctx.beginPath();
            for (var px = 110; px <= 1170; px += 40) {
              var wy = ly + Math.sin(px * 0.02 + t * 9 + l) * 4;
              if (px === 110) ctx.moveTo(px, wy);
              else ctx.lineTo(px, wy);
            }
            ctx.stroke();
          }
        } else if (warn) {
          ctx.strokeStyle = U.rgba(h.color, 0.3 + pulse * 0.3);
          ctx.lineWidth = 1.4;
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.moveTo(110, h.y - 54);
          ctx.lineTo(1170, h.y - 54);
          ctx.moveTo(110, h.y + 54);
          ctx.lineTo(1170, h.y + 54);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      } else {
        ctx.save();
        ellipsePath(ctx, h.x, h.y, h.r, h.r * 0.34);
        ctx.fillStyle = "rgba(18,10,12,0.4)";
        ctx.fill();
        ctx.strokeStyle = U.rgba(h.color, 0.24);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (h.phase === "warn") {
          var wr = h.r * (0.55 + pulse * 0.45);
          ellipsePath(ctx, h.x, h.y, wr, wr * 0.34);
          ctx.fillStyle = U.rgba(h.color, 0.1 + pulse * 0.1);
          ctx.fill();
          ctx.strokeStyle = U.rgba(h.color, 0.35 + pulse * 0.4);
          ctx.lineWidth = 2;
          ctx.stroke();
          glow(ctx, h.x, h.y - 12, h.r * 0.65, h.color, 0.12 + pulse * 0.1, 0.5);
        } else if (h.phase === "active") {
          var ag = ctx.createRadialGradient(h.x, h.y, 3, h.x, h.y, h.r);
          ag.addColorStop(0, U.rgba("#fff1d0", 0.6));
          ag.addColorStop(0.45, U.rgba(h.color, 0.42));
          ag.addColorStop(1, U.rgba(h.color, 0.08));
          ellipsePath(ctx, h.x, h.y, h.r, h.r * 0.36);
          ctx.fillStyle = ag;
          ctx.fill();
          flame(ctx, h.x, h.y - 6, 0.8, t, h.seed, "#fff4da", h.color, "#a03a20", h.color);
        } else {
          glow(ctx, h.x, h.y - 8, h.r * 0.6, h.color, 0.05 + pulse * 0.04, 0.5);
        }
        ctx.restore();
      }
    }
  };

  Art.drawPickup = function (ctx, obj, t) {
    var x = obj.x;
    var y = obj.y - 30 + Math.sin(t * 2.6 + obj.seed) * 5;
    var col = obj.weapon.color;
    ctx.save();
    ctx.translate(x, y);

    groundShadow(ctx, 0, 34, 30, 7, 0.36);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var beam = ctx.createLinearGradient(0, -60, 0, 40);
    beam.addColorStop(0, U.rgba(col, 0));
    beam.addColorStop(0.5, U.rgba(col, 0.12));
    beam.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = beam;
    ctx.fillRect(-20, -60, 40, 100);
    glow(ctx, 0, -12, 56, col, 0.25);
    ctx.restore();

    ctx.save();
    ctx.rotate(Math.sin(t * 1.4 + obj.seed) * 0.1);
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(16, -18);
    ctx.lineTo(0, 4);
    ctx.lineTo(-16, -18);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -16, -40, 16, 4, U.mix(col, "#ffffff", 0.55), col, U.mix(col, "#100b18", 0.5), 0.32, 0.7);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#0d0a12";
    ctx.font = "700 14px " + SERIF;
    ctx.fillText(obj.weapon.glyph, 0, -18);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 15px " + SERIF;
    var name = obj.weapon.name;
    var tw = ctx.measureText(name).width + 26;
    U.roundRect(ctx, -tw / 2, -80, tw, 24, 3);
    ctx.fillStyle = "rgba(7,6,12,0.82)";
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(name, 0, -67);

    sparkle(ctx, -14, -34, 5 + Math.sin(t * 4 + obj.seed) * 1.6, U.mix(col, "#ffffff", 0.3), 0.75);
    ctx.restore();
  };

  /* ------------------------------ 投射物 ------------------------------ */

  Art.drawProjectile = function (ctx, p, t) {
    var col = p.color;
    var size = p.size || 10;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.delay > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var a = 0.25 + Math.sin(t * 18) * 0.12;
      ctx.strokeStyle = U.rgba(col, a);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, size + 6, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = U.rgba(col, a * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    if (p.kind === "arrow") {
      ctx.rotate(p.angle);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var tg = ctx.createLinearGradient(-34, 0, 4, 0);
      tg.addColorStop(0, U.rgba(col, 0));
      tg.addColorStop(1, U.rgba(col, 0.4));
      ctx.strokeStyle = tg;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = "#e8ddc8";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(11, 0);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(8, -4.6);
      ctx.lineTo(10, 0);
      ctx.lineTo(8, 4.6);
      ctx.closePath();
      ctx.fillStyle = U.mix(col, "#ffffff", 0.45);
      ctx.fill();
      ink(ctx, 1.2);
      ctx.stroke();

      ctx.fillStyle = U.mix(col, "#ffffff", 0.2);
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(-22, -5);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-22, 5);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1);
      ctx.stroke();
    } else if (p.kind === "fireball") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var fg = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 2.6);
      fg.addColorStop(0, "rgba(255,244,206,0.95)");
      fg.addColorStop(0.34, U.rgba(col, 0.7));
      fg.addColorStop(1, U.rgba(col, 0));
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, size * 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.rotate(p.angle);
      flame(ctx, -6, 4, 0.5, t, p.age * 3, "#fff8d8", "#ffd08a", U.mix(col, "#b0330f", 0.4), col);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.72, 0, TAU);
      ctx.fillStyle = "#fff2c4";
      ctx.fill();
    } else if (p.kind === "ice") {
      ctx.rotate(p.angle);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var ig = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2.4);
      ig.addColorStop(0, U.rgba(col, 0.6));
      ig.addColorStop(1, U.rgba(col, 0));
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(0, 0, size * 2.4, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(3, -8);
      ctx.lineTo(-12, -4);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-12, 4);
      ctx.lineTo(3, 8);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -12, -8, 16, 8, "#ffffff", U.mix(col, "#ffffff", 0.4), U.mix(col, "#1c3a56", 0.5), 0.34, 0.7);
      ctx.fill();
      ink(ctx, 1.4, "#153248");
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === "wind") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var wg = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2.4);
      wg.addColorStop(0, "rgba(240,255,246,0.85)");
      wg.addColorStop(0.4, U.rgba(col, 0.42));
      wg.addColorStop(1, U.rgba(col, 0));
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(0, 0, size * 2.4, 0, TAU);
      ctx.fill();
      var wtail = ctx.createLinearGradient(-48, 0, 6, 0);
      wtail.addColorStop(0, U.rgba(col, 0));
      wtail.addColorStop(0.7, U.rgba(col, 0.28));
      wtail.addColorStop(1, U.rgba(col, 0.55));
      ctx.strokeStyle = wtail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.restore();

      ctx.rotate(p.age * 13);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.98, -0.98, 0.98);
      ctx.arc(0, 0, size * 0.52, 0.66, -0.66, true);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -size, -size, size, size, "#f4fff8", U.mix(col, "#ffffff", 0.42), U.mix(col, "#12352a", 0.5), 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.3, "#0d2a21");
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.74, -0.92, 0.92);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var og = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2.8);
      og.addColorStop(0, U.rgba(U.mix(col, "#ffffff", 0.5), 0.7));
      og.addColorStop(0.4, U.rgba(col, 0.45));
      og.addColorStop(1, U.rgba(col, 0));
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, 0, size * 2.8, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, size * 0.8, 0, TAU);
      ctx.fillStyle = cel(ctx, -size, -size, size, size, U.mix(col, "#ffffff", 0.65), col, U.mix(col, "#1a0f22", 0.45), 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.4, "#150b1e");
      ctx.stroke();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = U.rgba(col, 0.5);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.5, p.age * 3, p.age * 3 + Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
    }

    if (p.isRain) {
      ctx.save();
      ctx.rotate(p.angle - Math.PI / 2);
      ctx.globalCompositeOperation = "lighter";
      var rg = ctx.createLinearGradient(0, -60, 0, 10);
      rg.addColorStop(0, U.rgba(col, 0));
      rg.addColorStop(1, U.rgba(col, 0.5));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-size * 0.8, 0);
      ctx.lineTo(0, -64);
      ctx.lineTo(size * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  };

  /* ------------------------------ 连续远征场景件 ------------------------------ */

  Art.drawSeam = function (ctx, x, t, biome) {
    var accent = (biome && biome.accent) || "#e9c98b";
    var glowCol = (biome && biome.glow) || "#ff9a5c";
    ctx.save();

    var sh = ctx.createLinearGradient(x - 78, 0, x - 8, 0);
    sh.addColorStop(0, "rgba(4,3,8,0)");
    sh.addColorStop(1, "rgba(4,3,8,0.36)");
    ctx.fillStyle = sh;
    ctx.fillRect(x - 78, 84, 70, 388);
    var sh2 = ctx.createLinearGradient(x + 8, 0, x + 78, 0);
    sh2.addColorStop(0, "rgba(4,3,8,0.36)");
    sh2.addColorStop(1, "rgba(4,3,8,0)");
    ctx.fillStyle = sh2;
    ctx.fillRect(x + 8, 84, 70, 388);

    ctx.fillStyle = grad(ctx, x - 21, 0, x + 21, 0, [
      [0, "#241c2c"], [0.28, "#5a4d68"], [0.55, "#3c3246"], [1, "#171220"]
    ]);
    ctx.fillRect(x - 21, 100, 42, 370);
    ink(ctx, 1.6, "#0b0811");
    ctx.strokeRect(x - 21, 100, 42, 370);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(x - 16, 104, 3, 362);

    ctx.fillStyle = cel(ctx, x - 32, 86, x + 32, 112, "#6b5c78", "#3a3046", "#18121f", 0.3, 0.72);
    U.roundRect(ctx, x - 32, 86, 64, 18, 2);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();
    ctx.fillStyle = cel(ctx, x - 27, 104, x + 27, 114, "#5d5069", "#332a3e", "#15101b", 0.3, 0.72);
    ctx.fillRect(x - 27, 104, 54, 9);
    ink(ctx, 1.2);
    ctx.strokeRect(x - 27, 104, 54, 9);

    ctx.fillStyle = cel(ctx, x - 29, 446, x + 29, 470, "#5d5069", "#332a3e", "#15101b", 0.3, 0.72);
    ctx.fillRect(x - 29, 446, 58, 16);
    ctx.fillRect(x - 25, 462, 50, 8);
    ink(ctx, 1.3);
    ctx.strokeRect(x - 29, 446, 58, 16);

    ctx.strokeStyle = "rgba(10,7,14,0.75)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.quadraticCurveTo(x + Math.sin(t * 0.7) * 2, 210, x, 262);
    ctx.stroke();

    var lp = 0.62 + Math.sin(t * 2.3 + x * 0.01) * 0.16;
    glow(ctx, x, 284, 54, accent, 0.09 * lp, 1.05);
    ctx.fillStyle = "rgba(12,9,16,0.9)";
    U.roundRect(ctx, x - 9, 268, 18, 26, 3);
    ctx.fill();
    ink(ctx, 1.2, "rgba(8,5,12,0.9)");
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var lg = ctx.createRadialGradient(x, 282, 1, x, 282, 16);
    lg.addColorStop(0, U.rgba(accent, 0.5 * lp));
    lg.addColorStop(1, U.rgba(glowCol, 0));
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(x, 282, 16, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = U.rgba(accent, 0.12);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 64, 470);
    ctx.lineTo(x + 64, 470);
    ctx.stroke();
    ctx.fillStyle = "rgba(3,2,6,0.2)";
    ctx.beginPath();
    ctx.ellipse(x, 604, 66, 11, 0, 0, TAU);
    ctx.fill();

    ctx.restore();
  };

  Art.drawCampMarker = function (ctx, camp, t, biome) {
    var x = camp.x;
    var y = 606;
    var awake = !!camp.awake && !camp.cleared;
    var cleared = !!camp.cleared;
    var col = cleared ? "#6f6675" : awake ? "#ff6a5c" : "#9aa6b8";
    var pulse = 0.55 + Math.sin(t * (awake ? 4.4 : 1.5) + x * 0.013) * 0.28;

    ctx.save();

    ctx.save();
    ctx.translate(x, y + 2);
    ctx.scale(1, 0.3);
    ctx.globalCompositeOperation = "lighter";
    var ring = ctx.createRadialGradient(0, 0, 8, 0, 0, 108);
    ring.addColorStop(0, U.rgba(col, (awake ? 0.22 : 0.1) * pulse));
    ring.addColorStop(0.7, U.rgba(col, 0.04 * pulse));
    ring.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, awake ? 0.4 : 0.16);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 14]);
    ctx.lineDashOffset = t * (awake ? 26 : 8);
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    var topY = y - 158;
    var sway = Math.sin(t * 1.4 + x * 0.02) * 4;
    ctx.strokeStyle = "#171019";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x - 46, y);
    ctx.lineTo(x - 46 + (cleared ? 10 : 0), cleared ? y - 66 : topY);
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,104,140,0.32)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 47.4, y - 8);
    ctx.lineTo(x - 47.4 + (cleared ? 9 : 0), cleared ? y - 70 : topY + 6);
    ctx.stroke();

    var clothTop = cleared ? y - 62 : topY + 6;
    var clothH = cleared ? 34 : 62;
    ctx.beginPath();
    ctx.moveTo(x - 44, clothTop);
    ctx.quadraticCurveTo(x + 6 + sway, clothTop + 6, x + 40 + sway, clothTop + clothH * 0.22);
    ctx.lineTo(x + 34 + sway, clothTop + clothH * 0.62);
    ctx.quadraticCurveTo(x - 6 + sway, clothTop + clothH * 0.48, x - 44, clothTop + clothH * 0.78);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, x - 44, clothTop, x + 40, clothTop + clothH,
      U.mix(col, "#ffd9c0", awake ? 0.34 : 0.16),
      U.mix(col, "#2a1620", 0.66),
      U.mix(col, "#120a12", 0.84), 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.5, "#120b16");
    ctx.stroke();

    if (!cleared) {
      ctx.font = "700 15px " + SERIF;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = awake ? "rgba(255,226,200,0.92)" : "rgba(226,222,240,0.5)";
      ctx.fillText("营", x - 2 + sway * 0.4, clothTop + clothH * 0.38);
    }

    ctx.fillStyle = "rgba(22,15,26,0.9)";
    for (var i = 0; i < 4; i++) {
      var sx = x - 34 + i * 22;
      var sh = 10 + (i % 2) * 6;
      ctx.beginPath();
      ctx.ellipse(sx, y - 4, 8, 5.5, 0, Math.PI, TAU);
      ctx.fill();
    }

    if (awake) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var e = 0; e < 7; e++) {
        var ph = (t * 0.5 + e * 0.173) % 1;
        ctx.fillStyle = U.rgba("#ff9a6a", (1 - ph) * 0.55);
        ctx.beginPath();
        ctx.arc(x - 30 + ((e * 37) % 64), y - 14 - ph * 92, 1 + (1 - ph) * 1.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.font = "800 12px 'Microsoft YaHei',sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,150,120," + (0.55 + pulse * 0.3).toFixed(2) + ")";
      ctx.fillText("!", x, topY - 14);
    }

    ctx.restore();
  };

  Art.drawBossGate = function (ctx, obj, t) {
    var x = obj.x;
    var y = obj.y;
    var started = !!obj.started;
    var col = started ? "#ff6a5c" : "#e2605a";
    var pulse = 0.6 + Math.sin(t * (started ? 5 : 1.8) + 0.7) * 0.26;
    var topY = y - 238;

    ctx.save();
    groundShadow(ctx, x, y + 5, 132, 24, 0.55);
    glow(ctx, x, y - 130, started ? 250 : 160, col, (started ? 0.2 : 0.1) * pulse, 1.15);

    for (var s = -1; s <= 1; s += 2) {
      var px = x + s * 82;
      ctx.fillStyle = cel(ctx, px - 26, topY, px + 26, y, "#5a4b62", "#332838", "#150f1c", 0.28, 0.7);
      ctx.fillRect(px - 26, topY + 26, 52, y - topY - 26);
      ink(ctx, 2.4);
      ctx.strokeRect(px - 26, topY + 26, 52, y - topY - 26);
      ctx.fillStyle = cel(ctx, px - 34, topY, px + 34, topY + 30, "#6a5974", "#3c3048", "#1a1322", 0.3, 0.7);
      ctx.fillRect(px - 34, topY, 68, 28);
      ink(ctx, 2);
      ctx.strokeRect(px - 34, topY, 68, 28);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(px + 12, topY + 34, 12, y - topY - 40);
      ctx.fillStyle = U.rgba(col, 0.2);
      ctx.fillRect(px - 22, topY + 40, 3, y - topY - 64);
    }

    ctx.fillStyle = cel(ctx, x - 130, topY - 4, x + 130, topY + 34, "#6a5974", "#3a2e45", "#171020", 0.3, 0.7);
    ctx.beginPath();
    ctx.moveTo(x - 128, topY + 34);
    ctx.lineTo(x - 108, topY + 2);
    ctx.quadraticCurveTo(x, topY - 26, x + 108, topY + 2);
    ctx.lineTo(x + 128, topY + 34);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 2.6);
    ctx.stroke();

    var gateTop = topY + 30;
    ctx.fillStyle = grad(ctx, 0, gateTop, 0, y, [[0, "rgba(8,5,12,0.94)"], [1, "rgba(16,8,14,0.98)"]]);
    ctx.fillRect(x - 82, gateTop, 164, y - gateTop);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 82, gateTop, 164, y - gateTop);
    ctx.clip();
    ctx.strokeStyle = "rgba(90,78,102,0.85)";
    ctx.lineWidth = 5;
    for (var b = -70; b <= 70; b += 23) {
      ctx.beginPath();
      ctx.moveTo(x + b, gateTop - 4);
      ctx.lineTo(x + b, y);
      ctx.stroke();
    }
    ctx.lineWidth = 3.2;
    for (var r = 0; r < 4; r++) {
      var ry = gateTop + 34 + r * 52;
      ctx.beginPath();
      ctx.moveTo(x - 82, ry);
      ctx.lineTo(x + 82, ry);
      ctx.stroke();
    }
    ctx.restore();
    ink(ctx, 2.4);
    ctx.strokeRect(x - 82, gateTop, 164, y - gateTop);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var sear = ctx.createLinearGradient(0, y, 0, gateTop);
    sear.addColorStop(0, U.rgba(col, 0.3 * pulse));
    sear.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = sear;
    ctx.fillRect(x - 76, gateTop, 152, y - gateTop);
    ctx.restore();

    ctx.save();
    ctx.translate(x, gateTop + 58);
    ctx.fillStyle = "rgba(214,206,228,0.68)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 15, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(14,9,16,0.92)";
    ctx.beginPath();
    ctx.ellipse(-7, -2, 4.6, 5.4, 0.2, 0, TAU);
    ctx.ellipse(7, -2, 4.6, 5.4, -0.2, 0, TAU);
    ctx.fill();
    ctx.fillRect(-2, 8, 4, 7);
    for (var h = -1; h <= 1; h += 2) {
      ctx.save();
      ctx.rotate(h * 0.5);
      ctx.fillRect(h * 13 - 1.6, 14, 3.2, 18);
      ctx.restore();
    }
    ctx.restore();

    var label = obj.label || "首领门";
    ctx.font = "600 13px " + SERIF;
    var tw = ctx.measureText(label).width + 34;
    U.roundRect(ctx, x - tw / 2, topY - 42, tw, 26, 4);
    ctx.fillStyle = "rgba(9,6,12,0.9)";
    ctx.fill();
    ctx.strokeStyle = U.rgba(col, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = started ? "#ffb0a0" : "#e8c6be";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, topY - 28);

    ctx.restore();
  };

  Art.drawWaySign = function (ctx, x, dist, t) {
    var y = 622;
    var sway = Math.sin(t * 0.9 + x * 0.01) * 0.6;
    ctx.save();
    groundShadow(ctx, x, y + 2, 30, 9, 0.4);
    ctx.strokeStyle = "#231a1c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y - 92);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 2, y - 92);
    ctx.rotate(-0.035 + sway * 0.01);
    var w = 116;
    var h = 34;
    ctx.fillStyle = cel(ctx, -w / 2, 0, w / 2, h, "#6a5540", "#3a2b25", "#17100e", 0.3, 0.72);
    U.roundRect(ctx, -w / 2, 0, w, h, 3);
    ctx.fill();
    ink(ctx, 1.6, "#120c0b");
    ctx.stroke();
    ctx.fillStyle = "rgba(233,201,139,0.78)";
    ctx.font = "600 13px 'Microsoft YaHei',sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⇒ 首领门", 6, 12);
    ctx.font = "500 9px 'Microsoft YaHei',sans-serif";
    ctx.fillStyle = "rgba(206,190,168,0.55)";
    ctx.fillText(dist + " m", 6, 26);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(-w / 2 + 4, 3, w - 8, 1);
    ctx.restore();
    ctx.restore();
  };

  /* 长厅分段陈设：每 1280 一段，四种主题轮换，让滚动时每屏都不一样 */
  Art.drawHallSection = function (ctx, idx, t, biome) {
    var chunk = (G.CONFIG.world && G.CONFIG.world.chunk) || 1280;
    var ox = idx * chunk;
    var variant = ((idx % 4) + 4) % 4;
    var p = pal(biome);
    var rng = U.seeded((U.hash("hallsec:" + idx) >>> 0) || 9);
    var lx = [330, 600, 300, 810][variant];

    ctx.save();
    ctx.translate(ox, 0);

    // 分段色调：暖 / 冷 / 病绿 / 血red，一屏一个气氛
    ctx.fillStyle = [
      "rgba(255,150,80,0.05)",
      "rgba(90,140,205,0.06)",
      "rgba(80,205,140,0.055)",
      "rgba(255,80,60,0.06)"
    ][variant];
    ctx.fillRect(0, 0, chunk, 486);

    // 地坪段落刻印：Ⅰ Ⅱ Ⅲ Ⅳ
    ctx.save();
    ctx.font = "700 40px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(233,201,139,0.22)";
    ctx.strokeText(["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ"][variant], 168, 545);
    ctx.strokeStyle = "rgba(233,201,139,0.13)";
    ctx.beginPath();
    ctx.ellipse(168, 545, 56, 20, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // 地面裂纹：每段位置固定，滚动时能看到脚下路在变
    ctx.strokeStyle = "rgba(8,5,12,0.46)";
    ctx.lineWidth = 1.5;
    for (var k = 0; k < 3; k++) {
      var xx = 430 + rng() * 480;
      var yy = 566 + rng() * 54;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      for (var s = 0; s < 3; s++) {
        xx += (rng() - 0.5) * 48;
        yy += 8 + rng() * 14;
        ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }

    if (variant === 0) {
      // 倾覆的行商货车
      var y0 = 642;
      groundShadow(ctx, lx, y0 + 2, 92, 17, 0.42);
      ctx.save();
      ctx.translate(lx, y0 - 30);
      ctx.rotate(-0.14);
      ctx.fillStyle = cel(ctx, -58, -26, 58, 24, "#6d5a48", "#3c2f28", "#171010", 0.3, 0.7);
      ctx.fillRect(-58, -26, 116, 48);
      ink(ctx, 2);
      ctx.strokeRect(-58, -26, 116, 48);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      for (var b = -1; b <= 1; b++) ctx.fillRect(b * 32 - 4, -24, 8, 44);
      ctx.strokeStyle = "#241a16";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(58, 6);
      ctx.lineTo(104, 26);
      ctx.stroke();
      ctx.restore();
      // 车轮（一只翻倒）
      var wheel = function (wx, wy, rot) {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot);
        ctx.strokeStyle = "#221812";
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.stroke();
        ctx.strokeStyle = "rgba(160,138,110,0.35)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.stroke();
        ctx.strokeStyle = "#2c2018";
        ctx.lineWidth = 3;
        for (var sp = 0; sp < 4; sp++) {
          var an = sp * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(an) * -16, Math.sin(an) * -16);
          ctx.lineTo(Math.cos(an) * 16, Math.sin(an) * 16);
          ctx.stroke();
        }
        ctx.restore();
      };
      wheel(lx + 58, y0 - 20, 0.2);
      wheel(lx - 90, y0 - 12, 1.35);
      // 货箱与麻袋
      ctx.fillStyle = cel(ctx, lx + 84, y0 - 34, lx + 122, y0, "#7a5f42", "#463526", "#1b130d", 0.3, 0.72);
      ctx.fillRect(lx + 84, y0 - 34, 38, 34);
      ink(ctx, 1.8);
      ctx.strokeRect(lx + 84, y0 - 34, 38, 34);
      ctx.beginPath();
      ctx.moveTo(lx + 84, y0 - 17);
      ctx.lineTo(lx + 122, y0 - 17);
      ctx.stroke();
      var sack = function (sx, sy, rx) {
        ctx.fillStyle = cel(ctx, sx - rx, sy - rx * 1.2, sx + rx, sy, "#9a835c", "#5f4c36", "#241a12", 0.34, 0.7);
        ctx.beginPath();
        ctx.ellipse(sx, sy - rx * 0.55, rx, rx * 0.62, 0, 0, TAU);
        ctx.fill();
        ink(ctx, 1.4);
        ctx.stroke();
        ctx.strokeStyle = "rgba(30,20,14,0.7)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(sx - rx * 0.4, sy - rx * 1.25, rx * 0.8, 4);
      };
      sack(lx + 132, y0, 15);
      sack(lx + 154, y0, 11);
    } else if (variant === 1) {
      // 崩塌的立柱
      var y1 = 646;
      groundShadow(ctx, lx, y1 + 2, 96, 18, 0.42);
      ctx.fillStyle = cel(ctx, lx - 38, y1 - 118, lx + 38, y1, "#5e5068", "#382e42", "#171020", 0.3, 0.7);
      ctx.beginPath();
      ctx.moveTo(lx - 38, y1);
      ctx.lineTo(lx - 34, y1 - 96);
      ctx.lineTo(lx - 20, y1 - 112);
      ctx.lineTo(lx - 6, y1 - 92);
      ctx.lineTo(lx + 8, y1 - 118);
      ctx.lineTo(lx + 24, y1 - 96);
      ctx.lineTo(lx + 38, y1 - 108);
      ctx.lineTo(lx + 38, y1);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(10,7,16,0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx - 12, y1 - 88);
      ctx.lineTo(lx - 6, y1 - 48);
      ctx.lineTo(lx - 14, y1 - 20);
      ctx.lineTo(lx - 10, y1 - 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.beginPath();
      ctx.moveTo(lx + 14, y1 - 100);
      ctx.lineTo(lx + 14, y1 - 8);
      ctx.stroke();
      for (var rb = 0; rb < 6; rb++) {
        var rx0 = lx - 90 + rng() * 180;
        var ry0 = y1 - 2 + rng() * 12;
        var rr = 4 + rng() * 9;
        ctx.fillStyle = cel(ctx, rx0 - rr, ry0 - rr, rx0 + rr, ry0 + rr, "#665873", "#3a3046", "#181220", 0.3, 0.7);
        ctx.beginPath();
        ctx.moveTo(rx0 - rr, ry0);
        ctx.lineTo(rx0 - rr * 0.2, ry0 - rr);
        ctx.lineTo(rx0 + rr, ry0 - rr * 0.3);
        ctx.lineTo(rx0 + rr * 0.3, ry0);
        ctx.closePath();
        ctx.fill();
        ink(ctx, 1.2);
        ctx.stroke();
      }
      // 断柱砸出的墙面裂缝
      ctx.strokeStyle = "rgba(8,5,12,0.5)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lx + 6, 452);
      ctx.lineTo(lx + 22, 396);
      ctx.lineTo(lx + 10, 340);
      ctx.lineTo(lx + 26, 292);
      ctx.stroke();
    } else if (variant === 2) {
      // 悬吊的铁笼
      var cx = lx;
      chain(ctx, cx - 26, 16, 9);
      chain(ctx, cx + 26, 16, 9);
      var cy0 = 148, ch = 138;
      var fl = 0.55 + Math.sin(t * 1.4 + ox * 0.01) * 0.2;
      glow(ctx, cx, cy0 + ch * 0.5, 86, "#7fe0a8", 0.05 * fl, 1.2);
      ctx.fillStyle = cel(ctx, cx - 34, cy0, cx + 34, cy0 + ch, "#4c4458", "#2c2636", "#120e19", 0.3, 0.7);
      U.roundRect(ctx, cx - 34, cy0, 68, ch, 7);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      ctx.fillStyle = "#07050b";
      U.roundRect(ctx, cx - 27, cy0 + 8, 54, ch - 16, 4);
      ctx.fill();
      // 笼骨与骷髅
      ctx.strokeStyle = "#241c2c";
      ctx.lineWidth = 4;
      for (var bar = -2; bar <= 2; bar++) {
        ctx.beginPath();
        ctx.moveTo(cx + bar * 11, cy0 + 4);
        ctx.lineTo(cx + bar * 11, cy0 + ch - 4);
        ctx.stroke();
        ctx.strokeStyle = "rgba(150,138,165,0.28)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + bar * 11 - 1, cy0 + 6);
        ctx.lineTo(cx + bar * 11 - 1, cy0 + ch - 6);
        ctx.stroke();
        ctx.strokeStyle = "#241c2c";
        ctx.lineWidth = 4;
      }
      ctx.strokeStyle = "#2a2234";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 30, cy0 + 38); ctx.lineTo(cx + 30, cy0 + 38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 30, cy0 + 96); ctx.lineTo(cx + 30, cy0 + 96); ctx.stroke();
      var skullY = cy0 + 66;
      ctx.fillStyle = "#c9bda6";
      ctx.beginPath(); ctx.arc(cx, skullY, 11, 0, TAU); ctx.fill();
      ctx.fillRect(cx - 7, skullY + 6, 14, 6);
      ctx.fillStyle = "#0a0810";
      ctx.beginPath(); ctx.arc(cx - 4, skullY - 1, 2.6, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 4, skullY - 1, 2.6, 0, TAU); ctx.fill();
      ctx.fillRect(cx - 3, skullY + 8, 6, 1.6);
      ctx.strokeStyle = "rgba(206,196,178,0.7)";
      ctx.lineWidth = 2;
      for (var rib = 0; rib < 3; rib++) {
        ctx.beginPath();
        ctx.arc(cx, cy0 + 96 + rib * 6, 13, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      // 笼下血迹
      ctx.fillStyle = "rgba(96,22,26,0.32)";
      ctx.beginPath();
      ctx.ellipse(cx + 6, 640, 34, 8, 0.08, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(96,22,26,0.24)";
      ctx.beginPath();
      ctx.ellipse(cx - 22, 634, 12, 5, -0.2, 0, TAU);
      ctx.fill();
    } else {
      // 军械堆与火盆
      var y3 = 644;
      groundShadow(ctx, lx, y3 + 2, 58, 13, 0.4);
      // 靠墙的长矛
      for (var sp2 = 0; sp2 < 3; sp2++) {
        var sx2 = lx - 26 + sp2 * 20;
        ctx.strokeStyle = "#2a2018";
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(sx2, y3);
        ctx.lineTo(sx2 + 12, y3 - 96 + sp2 * 6);
        ctx.stroke();
        ctx.strokeStyle = "rgba(190,170,140,0.3)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = cel(ctx, sx2 + 8, y3 - 110, sx2 + 18, y3 - 86, "#9aa4b2", "#5a606e", "#20242c", 0.3, 0.7);
        ctx.beginPath();
        ctx.moveTo(sx2 + 12, y3 - 112 + sp2 * 6);
        ctx.lineTo(sx2 + 18, y3 - 94 + sp2 * 6);
        ctx.lineTo(sx2 + 8, y3 - 88 + sp2 * 6);
        ctx.closePath();
        ctx.fill();
        ink(ctx, 1);
        ctx.stroke();
      }
      // 蒙尘的圆盾
      ctx.fillStyle = cel(ctx, lx - 66, y3 - 40, lx - 16, y3, "#6a5c74", "#3c3248", "#171020", 0.3, 0.7);
      ctx.beginPath(); ctx.arc(lx - 41, y3 - 20, 21, 0, TAU); ctx.fill();
      ink(ctx, 2); ctx.stroke();
      ctx.strokeStyle = "rgba(233,201,139,0.3)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(lx - 41, y3 - 20, 13, 0, TAU); ctx.stroke();
      ctx.fillStyle = "#241c2c";
      ctx.beginPath(); ctx.arc(lx - 41, y3 - 20, 5, 0, TAU); ctx.fill();
      // 火盆
      var bx = lx + 52;
      var fb = 0.7 + Math.sin(t * 6.4 + ox * 0.01) * 0.3;
      glow(ctx, bx, y3 - 58, 74, "#ff9a5c", 0.16 * fb, 1.1);
      ctx.fillStyle = "#211a20";
      ctx.beginPath();
      ctx.moveTo(bx - 26, y3 - 32);
      ctx.lineTo(bx + 26, y3 - 32);
      ctx.lineTo(bx + 17, y3);
      ctx.lineTo(bx - 17, y3);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1.8);
      ctx.stroke();
      U.roundRect(ctx, bx - 30, y3 - 40, 60, 10, 3);
      ctx.fillStyle = cel(ctx, bx - 30, y3 - 40, bx + 30, y3 - 30, "#6a5a48", "#3a2f26", "#171110", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.6);
      ctx.stroke();
      // 火焰
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = U.rgba("#ff6a3c", 0.55 * fb);
      ctx.beginPath();
      ctx.moveTo(bx - 15, y3 - 42);
      ctx.quadraticCurveTo(bx - 8, y3 - 72 - fb * 8, bx + 1, y3 - 46);
      ctx.quadraticCurveTo(bx + 8, y3 - 76 - fb * 6, bx + 15, y3 - 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = U.rgba("#ffd280", 0.7 * fb);
      ctx.beginPath();
      ctx.moveTo(bx - 7, y3 - 42);
      ctx.quadraticCurveTo(bx - 2, y3 - 62 - fb * 6, bx + 6, y3 - 42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // 头盔
      ctx.fillStyle = cel(ctx, lx + 84, y3 - 16, lx + 112, y3, "#7a8290", "#454c58", "#181c24", 0.3, 0.7);
      ctx.beginPath();
      ctx.arc(lx + 98, y3 - 12, 12, Math.PI, 0);
      ctx.lineTo(lx + 110, y3);
      ctx.lineTo(lx + 86, y3);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1.5);
      ctx.stroke();
    }

    ctx.restore();
  };

  G.Art = Art;
})();

