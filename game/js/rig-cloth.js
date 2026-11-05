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

  // 将透明布料贴到四边形上。两片仿射三角形保留画好的褶皱和金边，顶点由布料骨骼驱动。
  function quad(ctx, image, q, sy, sh) {
    var w = image.width, h = sh || image.height;
    function tri(i0, i1, i2, a, b, c, d, e, f) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(q[i0][0], q[i0][1]); ctx.lineTo(q[i1][0], q[i1][1]); ctx.lineTo(q[i2][0], q[i2][1]);
      ctx.closePath(); ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(image, 0, sy || 0, w, h, 0, 0, w, h);
      ctx.restore();
    }
    tri(0, 1, 2, (q[1][0] - q[0][0]) / w, (q[1][1] - q[0][1]) / w,
      (q[2][0] - q[1][0]) / h, (q[2][1] - q[1][1]) / h, q[0][0], q[0][1]);
    tri(0, 2, 3, (q[2][0] - q[3][0]) / w, (q[2][1] - q[3][1]) / w,
      (q[3][0] - q[0][0]) / h, (q[3][1] - q[0][1]) / h, q[0][0], q[0][1]);
  }

  function texturedRibbon(ctx, c, part) {
    var edges = c.map(function (p, i) {
      var a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var half = part.w / 2;
      return [[p.x - dy / len * half, p.y + dx / len * half], [p.x + dy / len * half, p.y - dx / len * half]];
    });
    var image = part.canvas;
    for (var i = 0; i < c.length - 1; i++) {
      var y0 = image.height * i / (c.length - 1), y1 = image.height * (i + 1) / (c.length - 1);
      quad(ctx, image, [edges[i][0], edges[i][1], edges[i + 1][1], edges[i + 1][0]], y0, y1 - y0);
    }
  }

  G.RigCloth = { makeChain: makeChain, stepChain: stepChain, ribbon: ribbon, quad: quad, texturedRibbon: texturedRibbon };
})();
