/* 怪物骨骼：按 G.PUPPETS 的部件表做 IK 步态、抡臂、扑咬、扇翅和布料/果冻形变 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var TAU = Math.PI * 2;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(x) { return x * x * (3 - 2 * x); }

  // 两段 IK，sgn 决定关节弯向哪一侧（由静止姿态推出）
  function solve(hx, hy, fx, fy, l1, l2, sgn) {
    var dx = fx - hx, dy = fy - hy;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = (l1 + l2) * 0.995;
    if (d > max) {
      fx = hx + dx / d * max;
      fy = hy + dy / d * max;
      dx = fx - hx; dy = fy - hy; d = max;
    }
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return { kx: hx + dx / d * a - dy / d * h * sgn, ky: hy + dy / d * a + dx / d * h * sgn, fx: fx, fy: fy };
  }

  // 静止骨长与弯向只算一次
  function prep(limb) {
    if (limb.l1) return limb;
    var p = limb.pts;
    limb.l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
    limb.l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    var cr = (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]) - (p[2][1] - p[0][1]) * (p[1][0] - p[0][0]);
    limb.sgn = cr >= 0 ? 1 : -1;
    limb.a1 = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
    limb.a2 = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]);
    return limb;
  }

  function gait(q, stride, lift) {
    var S = 0.6;
    if (q < S) return { x: stride * (1 - 2 * q / S), y: 0 };
    var v = (q - S) / (1 - S);
    return { x: -stride + 2 * stride * ease(v), y: -lift * Math.sin(v * Math.PI) };
  }

  function img(ctx, c) { ctx.drawImage(c.canvas, c.x, c.y, c.w, c.h); }

  function spin(ctx, piv, rot) {
    ctx.translate(piv[0], piv[1]);
    ctx.rotate(rot);
    ctx.translate(-piv[0], -piv[1]);
  }

  function state(m, t) {
    var st = m._pup;
    if (!st) st = m._pup = { t: t, x: m.x, y: m.y, ph: (m.seed % 100) / 100, walk: 0, speed: 0 };
    return st;
  }

  // 整张图按横条形变：布料、果冻、虫群都走这一条
  function warp(ctx, art, kind, S, m, t, pose) {
    var c = art.parts.body;
    var rows = kind === "swarm" ? 14 : 22;
    var sw = c.canvas.width, sh = c.canvas.height;
    var seed = m.seed || 0;
    var sy = 1, sx = 1;
    if (kind === "blob") {
      var hop = Math.sin(S.ph * TAU) * 0.1 * S.walk + Math.sin(t * 2.4 + seed) * 0.022;
      sy = 1 + hop - pose.wind * 0.2 + pose.lunge * 0.16 + pose.hurt * 0.1;
      sx = 1 / sy;
    }
    for (var i = 0; i < rows; i++) {
      var v = (i + 0.5) / rows;
      var y0 = c.y + c.h * i / rows, rh = c.h / rows + 0.25;
      var dx = 0, wide = 1;
      if (kind === "robe") {
        dx = Math.sin(t * 2.5 + v * 5.2 + seed) * 2.6 * v * v - S.walk * 5 * v * v + pose.lunge * 5 * v * v;
        wide = 1 + Math.sin(t * 1.9 + v * 3.4 + seed) * 0.03 * v + pose.wind * 0.05 * v;
      } else if (kind === "blob") {
        dx = Math.sin(t * 3.1 + v * 4 + seed) * 1.3 * (1 - v) + pose.lunge * 6 * (1 - v);
        wide = 1 + Math.sin(t * 3.1 + v * 3 + seed) * 0.03 * (1 - v);
      } else {
        dx = Math.sin(t * 9 + i * 1.9 + seed) * 3.2 + Math.sin(t * 5.3 + i * 0.7) * 2;
        wide = 1 + Math.sin(t * 7 + i * 2.3) * 0.12;
      }
      var w = c.w * sx * wide;
      ctx.drawImage(c.canvas, 0, sh * i / rows, sw, sh / rows + 1, c.x * sx * wide + dx, y0 * sy + (kind === "swarm" ? Math.sin(t * 6 + i) * 1.6 : 0), w, rh * sy);
    }
  }

  G.Puppet = {
    draw: function (ctx, m, t, pose, art, k) {
      var P = G.PUPPETS[m.def.id];
      var S = state(m, t);
      var dt = Math.min(0.05, Math.max(0, t - S.t));
      S.t = t;
      var dx = m.x - S.x, dy = m.y - S.y;
      S.x = m.x; S.y = m.y;
      if (Math.abs(dx) > 50 || Math.abs(dy) > 50) { dx = 0; dy = 0; }
      var unit = (m.def.size / 48) * (m.boss ? 1.8 : 1.62) * k * (m.depthScale || 1);
      var meas = dt > 0 ? Math.sqrt(dx * dx + dy * dy) / dt / unit : 0;
      S.speed = lerp(S.speed, pose.dead ? 0 : meas, 1 - Math.pow(0.002, dt));
      var wT = pose.dead ? 0 : Math.min(1, S.speed / 14);
      S.walk = lerp(S.walk, wT, 1 - Math.pow(0.002, dt));
      var walk = S.walk;
      var cyc = P.cycle || 40;
      S.ph = (S.ph + Math.max(S.speed, 0) * dt / cyc) % 1;

      ctx.save();
      ctx.scale(-k, k);
      if (P.warp) {
        warp(ctx, art, P.warp, S, m, t, pose);
        ctx.restore();
        return;
      }

      var A = S.ph * TAU;
      var breath = Math.sin(t * 2 + (m.seed || 0));
      var bx = pose.lunge * 5 - pose.wind * 3 - pose.hurt * 5;
      var by = Math.abs(Math.sin(A)) * -(P.bob || 1) * walk + breath * 0.35 * (1 - walk) + pose.wind * 3.4 - pose.lunge * 1.2;
      var pitch = pose.lunge * 0.09 - pose.wind * 0.08 - pose.hurt * 0.1 + Math.sin(A * 2) * 0.018 * walk;
      var cx = P.center[0], cy = P.center[1];
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      function onBody(p) {
        var x = p[0] - cx, y = p[1] - cy;
        return [cx + x * cp - y * sp + bx, cy + x * sp + y * cp + by];
      }
      function bodyT() {
        ctx.translate(bx, by);
        spin(ctx, [cx, cy], pitch);
      }

      var names = P.parts;
      for (var i = 0; i < names.length; i++) {
        var n = names[i], part = art.parts[n];
        if (!part) continue;
        var limb = P.limbs && P.limbs[n];
        if (limb) {
          prep(limb);
          var r = limb.pts;
          var hip = onBody(r[0]);
          var fx = r[2][0], fy = r[2][1];
          if (limb.arm) {
            // 手臂：走路对摆；蓄力举过肩，出手砸向前下方
            var L = limb.l1 + limb.l2;
            var near = n === "armN" ? 1 : 0.45;
            fx = r[2][0] + Math.sin(A + limb.ph * TAU) * L * 0.1 * walk
              + (pose.wind * -0.25 + pose.lunge * 0.62) * L * near;
            fy = r[2][1] + (pose.wind * -0.72 - pose.lunge * 0.3) * L * near + breath * 0.3;
            fx += bx; fy += by;
          } else {
            var g = gait((S.ph + limb.ph) % 1, P.stride, P.lift);
            fx += g.x * walk + (n.indexOf("F") === n.length - 1 && n.length > 4 ? pose.lunge * 7 : 0);
            fy += g.y * walk;
          }
          if (pose.dead) { fy -= pose.death * 5; }
          var s = solve(hip[0], hip[1], fx, fy, limb.l1, limb.l2, limb.sgn);
          ctx.save();
          ctx.translate(hip[0], hip[1]);
          ctx.rotate(Math.atan2(s.ky - hip[1], s.kx - hip[0]) - limb.a1);
          ctx.translate(-r[0][0], -r[0][1]);
          img(ctx, part.upper);
          ctx.restore();
          ctx.save();
          ctx.translate(s.kx, s.ky);
          ctx.rotate(Math.atan2(s.fy - s.ky, s.fx - s.kx) - limb.a2);
          ctx.translate(-r[1][0], -r[1][1]);
          img(ctx, part.lower);
          ctx.restore();
          continue;
        }
        var rot = P.rots && P.rots[n];
        ctx.save();
        bodyT();
        if (rot) {
          var role = rot[0], piv = rot[1], a = 0;
          if (role === "head" || role === "jaw") {
            a = -pitch * 0.7 + Math.sin(t * 1.7 + (m.seed || 0)) * 0.025 + Math.sin(A * 2) * 0.03 * walk
              - pose.wind * 0.12 + pose.lunge * 0.14 - pose.hurt * 0.2;
            var head = P.rots.head;
            if (head) spin(ctx, head[1], a);
            if (role === "jaw") spin(ctx, piv, pose.lunge * 0.5 + pose.wind * 0.16 + (pose.dead ? 0.4 : 0) + Math.max(0, breath) * 0.03);
          } else {
            if (role === "tail") a = Math.sin(A) * 0.14 * walk + Math.sin(t * 2.2 + (m.seed || 0)) * 0.07 + pose.wind * 0.2 - pose.lunge * 0.25;
            else if (role === "wing") {
              var rate = m.def.flying ? 7 : 2.2;
              a = Math.sin(t * rate + (m.seed || 0) + (n === "wingF" ? 0.5 : 0)) * (m.def.flying ? 0.26 : 0.06) + pose.wind * 0.34 - pose.lunge * 0.42;
              if (n === "wingF") a *= -0.8;
            } else if (role === "leg") {
              a = Math.sin(A + rot[2] * TAU) * 0.17 * walk + Math.sin(t * 2 + rot[2] * 9) * 0.015 - pose.lunge * 0.1 + pose.wind * 0.08;
              if (pose.dead) a += pose.death * (piv[0] > -1 ? 0.5 : -0.5);
            } else if (role === "arm" || role === "wep") {
              a = Math.sin(A) * 0.08 * walk - pose.wind * 1.05 + pose.lunge * 0.9 + pose.atk * 0.5 * Math.sin(pose.atk * Math.PI);
            } else if (role === "armf") {
              a = -Math.sin(A) * 0.14 * walk + pose.wind * 0.25;
            }
            spin(ctx, piv, a);
          }
        }
        img(ctx, part);
        ctx.restore();
      }
      ctx.restore();
    }
  };
})();
