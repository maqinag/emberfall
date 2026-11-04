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

  G.Art = Art;
})();

