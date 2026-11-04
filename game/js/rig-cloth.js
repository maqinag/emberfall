/* 布料物理：披风、羽饰用 Verlet 链解算，再蒙成一条有宽度的飘带 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});

  function lerp(a, b, t) { return a + (b - a) * t; }

  function makeChain(n, x, y, seg) {
    var pts = [];
    for (var i = 0; i < n; i++) pts.push({ x: x - i * seg * 0.3, y: y + i * seg, px: x - i * seg * 0.3, py: y + i * seg });
    return pts;
  }

  // 在角色朝向空间里解算：frameDx 是身体这一帧的位移，甩到链条上形成拖尾
  function stepChain(c, ax, ay, seg, dt, frameDx, frameDy, grav, wind, floor) {
    var damp = Math.pow(0.012, dt);
    for (var i = 1; i < c.length; i++) {
      var p = c[i];
      var vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      p.px = p.x;
      p.py = p.y;
      p.x += vx - frameDx + wind * dt * dt * (1 + i * 0.12);
      p.y += vy - frameDy + grav * dt * dt;
    }
    c[0].x = ax; c[0].y = ay;
    for (var it = 0; it < 4; it++) {
      for (var k = 1; k < c.length; k++) {
        var a = c[k - 1], b = c[k];
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        var f = (d - seg) / d;
        if (k === 1) { b.x -= dx * f; b.y -= dy * f; } else {
          a.x += dx * f * 0.5; a.y += dy * f * 0.5;
          b.x -= dx * f * 0.5; b.y -= dy * f * 0.5;
        }
        if (b.y > floor) b.y = floor;
      }
    }
  }

  function ribbon(ctx, c, w0, w1, fill, stroke, hem) {
    var n = c.length, L = [], R = [];
    for (var i = 0; i < n; i++) {
      var p = c[i], q = c[Math.min(n - 1, i + 1)], o = c[Math.max(0, i - 1)];
      var tx = q.x - o.x, ty = q.y - o.y;
      var d = Math.sqrt(tx * tx + ty * ty) || 1;
      var w = lerp(w0, w1, i / (n - 1));
      L.push([p.x - ty / d * w, p.y + tx / d * w]);
      R.push([p.x + ty / d * w, p.y - tx / d * w]);
    }
    function curve(pts) {
      for (var j = 1; j < pts.length - 1; j++) {
        ctx.quadraticCurveTo(pts[j][0], pts[j][1], (pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2);
      }
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    curve(L);
    var last = c[n - 1];
    ctx.quadraticCurveTo(last.x, last.y + 1.8, R[n - 1][0], R[n - 1][1]);
    curve(R.slice().reverse());
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.6;
    ctx.lineJoin = "round";
    ctx.stroke();
    if (hem) {
      ctx.beginPath();
      ctx.moveTo(L[n - 1][0], L[n - 1][1] - 1);
      ctx.quadraticCurveTo(last.x, last.y + 0.8, R[n - 1][0], R[n - 1][1] - 1);
      ctx.strokeStyle = hem;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    return { L: L, R: R };
  }

  G.RigCloth = { makeChain: makeChain, stepChain: stepChain, ribbon: ribbon };
})();
