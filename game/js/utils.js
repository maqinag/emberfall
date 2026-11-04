/* 工具函数：数学、随机、颜色、绘制辅助 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = {};

  U.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  U.chance = function (p) { return Math.random() < p; };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  U.shuffle = function (arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  };

  U.weighted = function (items, weightFn) {
    var total = 0, i, w;
    for (i = 0; i < items.length; i++) {
      w = weightFn(items[i]);
      if (w > 0) total += w;
    }
    if (total <= 0) return items[0];
    var roll = Math.random() * total;
    for (i = 0; i < items.length; i++) {
      w = weightFn(items[i]);
      if (w <= 0) continue;
      roll -= w;
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  };

  U.dist = function (ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  };

  U.dist2 = function (ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  };

  U.easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
  U.easeInCubic = function (t) { return t * t * t; };
  U.easeInOut = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  U.easeOutBack = function (t) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  U.fmt = function (n) {
    n = Math.floor(n);
    if (n >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, "") + "亿";
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, "") + "万";
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  U.pct = function (v) { return Math.round(v * 100) + "%"; };
  U.fixed = function (v, d) { return Number(v).toFixed(d == null ? 1 : d); };

  U.hexToRgb = function (hex) {
    if (typeof hex === "string" && hex.indexOf("rgb") === 0) {
      var m = hex.match(/rgba?\(([^)]+)\)/);
      if (m) {
        var parts = m[1].split(",");
        return { r: parseInt(parts[0], 10) || 0, g: parseInt(parts[1], 10) || 0, b: parseInt(parts[2], 10) || 0 };
      }
    }
    hex = hex.replace("#", "");
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var num = parseInt(hex, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  };

  U.rgba = function (hex, a) {
    var c = U.hexToRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
  };

  U.mix = function (hexA, hexB, t) {
    var a = U.hexToRgb(hexA), b = U.hexToRgb(hexB);
    var r = Math.round(U.lerp(a.r, b.r, t));
    var g = Math.round(U.lerp(a.g, b.g, t));
    var bl = Math.round(U.lerp(a.b, b.b, t));
    return "rgb(" + r + "," + g + "," + bl + ")";
  };

  U.shade = function (hex, amt) {
    var c = U.hexToRgb(hex);
    var r = U.clamp(Math.round(c.r + 255 * amt), 0, 255);
    var g = U.clamp(Math.round(c.g + 255 * amt), 0, 255);
    var b = U.clamp(Math.round(c.b + 255 * amt), 0, 255);
    return "rgb(" + r + "," + g + "," + b + ")";
  };

  U.hash = function (n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = n + (n << 3);
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    n = n ^ (n >>> 15);
    return n >>> 0;
  };

  U.seeded = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.roundRect = function (ctx, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  U.ellipse = function (ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
  };

  U.polygon = function (ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };

  U.outlined = function (ctx, text, x, y, fill, stroke, width) {
    ctx.lineJoin = "round";
    ctx.lineWidth = width || 3;
    ctx.strokeStyle = stroke || "rgba(0,0,0,0.7)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };

  U.now = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };

  U.deepCopy = function (obj) { return JSON.parse(JSON.stringify(obj)); };

  U.mulberry = U.seeded;

  G.U = U;
})();
