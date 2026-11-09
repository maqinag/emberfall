/* 英雄骨骼动画：IK 解算四肢，步态按实际位移推进，披风/羽饰/法袍走物理 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var TAU = Math.PI * 2;
  var makeChain = G.RigCloth.makeChain, stepChain = G.RigCloth.stepChain, ribbon = G.RigCloth.ribbon;

  var THIGH = 19, SHIN = 18.5, ANKLE = 3.8;
  var UPPER = 12.5, FORE = 11;
  var HIP_Y = -40.7;
  var TORSO_H = 6.5; // 胯关节到腰（躯干图原点）的距离
  var SHOULDER_N = [8.2, -20], SHOULDER_F = [-8.4, -20], NECK = [1, -24];
  var HIP_N = [3.6, 1], HIP_F = [-3.6, 1];
  var STANCE_N = 7.5, STANCE_F = -6.5;
  var CYCLE = 62; // 一个完整步态走过的本地距离

  var LOOK = {
    vanguard: { cape: ["#c5333a", "#7e1a22", "#57111a"], hem: "#e3b23c", capeLen: 8.6, plume: true },
    ranger: { cape: ["#3c6e3e", "#24502c", "#163220"], hem: "#c9b05a", capeLen: 7.4, plume: false },
    mage: { cape: null, robe: ["#8a48c8", "#572a94", "#3f1f70"], hem: "#e3b23c", plume: false }
  };

  function ease(x) { return x * x * (3 - 2 * x); }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // 骨骼图默认沿 +y，算出让 +y 指向 (dx,dy) 的旋转角
  function boneAngle(dx, dy) { return Math.atan2(-dx, dy); }

  // 两段 IK：bend>0 时关节偏向 +x（膝盖向前），<0 偏向 -x（手肘向后）
  function ik(ax, ay, bx, by, l1, l2, bend) {
    var dx = bx - ax, dy = by - ay;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = l1 + l2 - 0.05;
    if (d > max) {
      bx = ax + dx / d * max;
      by = ay + dy / d * max;
      dx = bx - ax; dy = by - ay; d = max;
    }
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var mx = ax + dx / d * a, my = ay + dy / d * a;
    var s = bend > 0 ? 1 : -1;
    // 取垂线上 x 更偏向 bend 方向的一侧；手脚越过身体时也不会反关节
    var side = (dy >= 0 ? 1 : -1) * s;
    return { jx: mx + (dy / d) * h * side, jy: my - (dx / d) * h * side, ex: bx, ey: by };
  }

  /* ------------------------------ 武器动作 ------------------------------ */

  // 手位用肩的极坐标：th=0 正上，π/2 正前，π 正下。极坐标插值出来的就是挥臂弧线
  var MOVES = {
    slash: [
      { ready: [17, 2.2, 0.62], wind: [15, -0.35, -1.25], hit: [22, 2.15, 2.1], lean: [0.03, -0.1, 0.2], hip: [0, -2.4, 6] },
      { ready: [17, 2.2, 0.62], wind: [16, 2.95, 3.5], hit: [21, 0.75, 0.55], lean: [0.03, 0.08, 0.14], hip: [0, 1.4, 5] }
    ],
    slam: [{ ready: [15, 2.15, 0.45], wind: [15, -0.15, -1.5], hit: [21, 2.3, 2.35], lean: [0.02, -0.16, 0.3], hip: [0, -3, 7] }],
    pierce: [{ ready: [14, 2, 1.32], wind: [7, 1.9, 1.42], hit: [24, 1.62, 1.52], lean: [0.05, -0.12, 0.24], hip: [0, -4, 9] }],
    flurry: [
      { ready: [15, 2.1, 1.15], wind: [9, 1.8, 1.3], hit: [23, 1.62, 1.55], lean: [0.08, -0.04, 0.2], hip: [0, -1.4, 6] },
      { ready: [15, 2.1, 1.15], wind: [13, 2.4, 1.1], hit: [18, 2, 1.3], lean: [0.08, 0, 0.14], hip: [0, -0.6, 4] }
    ],
    bow: [{ ready: [15, 2.25, 0.2], wind: [22, 1.68, 0], hit: [22, 1.68, 0], lean: [0, -0.04, -0.02], hip: [0, -1, -1.6] }],
    staff: [{ ready: [17, 2.35, 0.14], wind: [18, 0.85, -0.42], hit: [23, 1.6, 0.75], lean: [0, -0.12, 0.17], hip: [0, -2, 4] }]
  };

  function styleOf(base) {
    if (base === "greatsword") return "slam";
    if (base === "spear") return "pierce";
    if (base === "twin_daggers") return "flurry";
    if (base === "bow") return "bow";
    if (base === "staff" || base === "frost_wand") return "staff";
    return "slash";
  }

  // 返回出招曲线 k：0 待机 → 1 蓄力 → 2 命中 → 0 回待机，用三段权重表示
  function strikePhase(h, style) {
    if (h.chargeT > 0) return { w: Math.min(1, h.chargeT / 0.25), s: 0, back: 0, active: true, striking: false };
    var timing = (G.ATTACK_TIMING && G.ATTACK_TIMING[style]) || { wind: 0.3, hit: 0.56 };
    if (!(h.atkAnim > 0)) return { w: 0, s: 0, back: 0, active: false, striking: false };
    var a = clamp01(1 - h.atkAnim / (h.atkAnimMax || 0.3));
    if (a < timing.wind) return { w: ease(a / timing.wind), s: 0, back: 0, active: true, striking: false };
    if (a < timing.hit) {
      return { w: 1, s: easeOut((a - timing.wind) / (timing.hit - timing.wind)), back: 0, active: true, striking: true };
    }
    return { w: 1, s: 1, back: ease((a - timing.hit) / (1 - timing.hit)), active: true, striking: false };
  }

  function track(key, ph) {
    var v = lerp(key[0], key[1], ph.w);
    v = lerp(v, key[2], ph.s);
    return lerp(v, key[0], ph.back);
  }

  /* ------------------------------ 姿态解算 ------------------------------ */

  function gait(q, stride, lift) {
    // q=0 脚落在最前；前 58% 贴地后划，后 42% 抬脚前摆
    var S = 0.58;
    if (q < S) {
      var u = q / S;
      return { x: stride * (1 - 2 * u), y: 0, rot: u > 0.62 ? (u - 0.62) * 1.5 : 0 };
    }
    var v = (q - S) / (1 - S);
    return {
      x: -stride + 2 * stride * ease(v),
      y: -lift * Math.sin(v * Math.PI) * (1 - v * 0.25),
      rot: lerp(0.62, -0.32, ease(v))
    };
  }

  function state(h, t) {
    var st = h._rig;
    if (!st) {
      st = h._rig = {
        t: t, x: h.x, y: h.y, phase: h.phase ? (h.phase / TAU) % 1 : 0, run: 0, speed: 0, flinch: 0, flinchV: 0,
        lean: 0, cape: null, plume: null, trail: [], dir: 1
      };
    }
    return st;
  }

  function solve(h, t, base, S) {
    var st = state(h, t);
    var dt = Math.min(0.05, Math.max(0, t - st.t));
    st.t = t;
    var dir = h.downed ? 1 : (h.flip || 1);
    var wdx = h.x - st.x, wdy = h.y - st.y;
    st.x = h.x; st.y = h.y;
    if (Math.abs(wdx) > 60 || Math.abs(wdy) > 60) { wdx = 0; wdy = 0; } // 传送/换房不算速度
    var measured = dt > 0 ? Math.sqrt(wdx * wdx + wdy * wdy) / dt / S : 0;
    var speed = Math.max(measured, Math.abs(h.vx || 0) / S);
    st.speed = lerp(st.speed, speed, 1 - Math.pow(0.0005, dt));
    var runT = h.downed ? 0 : clamp01((st.speed - 6) / 30);
    st.run = lerp(st.run, runT, 1 - Math.pow(0.0006, dt));
    var run = st.run;
    var backward = (h.vx || wdx) * dir < -1 ? -1 : 1;
    st.phase = (st.phase + backward * st.speed * dt / CYCLE + 1) % 1;
    if (dt === 0 && h.vx) st.phase = (t * 1.7) % 1; // 静态预览

    // 受击：弹簧把身子打向后方再回正
    if (h.hitFlash > 0.1 && st.flinch < 0.3) st.flinchV += dt * 16;
    st.flinchV += (-st.flinch * 120 - st.flinchV * 15) * dt;
    st.flinch += st.flinchV * dt;

    var style = styleOf(base);
    var moves = MOVES[style];
    var mv = moves[(h.swingSide || 0) % moves.length];
    var ph = strikePhase(h, style);
    var ready = run * 0.75; // 跑动时持械手略收

    var idleB = Math.sin(t * 2.1 + (h.phase || 0));
    var idleS = Math.sin(t * 1.05 + (h.phase || 0));
    var stepA = st.phase * TAU;

    var stride = lerp(0, Math.min(15.5, 8 + st.speed * 0.05), run);
    var nearF = gait(st.phase, stride, 7.5);
    var farF = gait((st.phase + 0.5) % 1, stride, 7.5);

    var hipOff = track(mv.hip, ph);
    var lean = track(mv.lean, ph) + run * (0.1 + Math.min(0.08, st.speed * 0.0005)) * backward + idleS * 0.008;
    if (h.dashT > 0) lean += 0.34;
    if (h.rollT > 0) lean += 0.46; // 闪避是压低身子冲出去，不转圈
    lean -= st.flinch * 0.9;
    st.lean = lerp(st.lean, lean, 1 - Math.pow(0.00001, dt || 0.016));

    var bob = run * (Math.cos(stepA * 2) * 1.2 + 2) + (1 - run) * (0.3 + idleB * 0.22);
    var crouch = (ph.active ? track([0, 1.8, 2.6], ph) : 0) + (h.landT || 0) * 8 + (h.rollT > 0 ? 9 : 0);
    var hipX = hipOff * (1 - run * 0.6) + idleS * 0.5 * (1 - run) - st.flinch * 7;
    var hipY = HIP_Y + bob + crouch;

    // 脚：站姿锚定不动，只有出招时前脚才踏出，重心自然压过去
    var stepOut = ph.active ? Math.max(0, hipOff) * 1.15 : 0;
    var fN = { x: lerp(STANCE_N + stepOut, nearF.x + 3, run), y: nearF.y * run, rot: nearF.rot * run };
    var fF = { x: lerp(STANCE_F - Math.max(0, hipOff) * 0.25, farF.x - 3, run), y: farF.y * run, rot: farF.rot * run };

    if (h.air) {
      // 空中收腿：上升屈膝，下落伸腿找地
      var fall = clamp01(((h.vy || 0) + 300) / 700);
      fN = { x: lerp(9, 6, fall), y: lerp(-13, -4, fall), rot: -0.25 };
      fF = { x: lerp(-5, -7, fall), y: lerp(-6, -1, fall), rot: 0.35 };
      hipY = HIP_Y;
    }
    var hipTilt = run * Math.sin(stepA) * 0.05 + st.lean * 0.3;
    var twist = run * Math.sin(stepA) * 1.5;

    // 躯干
    var waistX = hipX + Math.sin(hipTilt) * -TORSO_H, waistY = hipY - TORSO_H;
    var bodyRot = st.lean;
    var breath = (1 - run) * idleB * 0.012;
    function onTorso(p, dx) {
      var c = Math.cos(bodyRot), s = Math.sin(bodyRot);
      var x = p[0] + (dx || 0), y = p[1] * (1 + breath);
      return [waistX + x * c - y * s, waistY + x * s + y * c];
    }
    var shN = onTorso(SHOULDER_N, twist), shF = onTorso(SHOULDER_F, -twist), neck = onTorso(NECK);

    // 主手
    var r = track(mv.ready.map ? [mv.ready[0], mv.wind[0], mv.hit[0]] : [0, 0, 0], ph);
    var th = track([mv.ready[1], mv.wind[1], mv.hit[1]], ph);
    var ang = track([mv.ready[2], mv.wind[2], mv.hit[2]], ph);
    if (!ph.active) {
      th += ready * 0.25 + Math.sin(stepA) * 0.2 * run;
      r -= ready * 2;
      ang += ready * 0.2 + idleB * 0.015;
    }
    var hand = [shN[0] + Math.sin(th) * r, shN[1] - Math.cos(th) * r];
    if (h.downed) { hand = [shN[0] + 7, shN[1] + 19]; ang = 2.5; }

    // 副手
    var off;
    var pull = 0, twoHand = style === "slam" || style === "pierce";
    if (twoHand) {
      var span = style === "slam" ? 9 : 15;
      off = [hand[0] - Math.sin(ang) * span, hand[1] + Math.cos(ang) * span];
    } else if (style === "bow") {
      pull = ph.active ? (ph.back > 0 ? 1 - ph.back : ph.w) : 0;
      if (ph.s > 0 && ph.back === 0) pull = 1 - ph.s; // 撒放后弦归位
      var rest = [shF[0] - 3 + Math.sin(stepA + Math.PI) * 4 * run, shF[1] + 19];
      off = [lerp(rest[0], hand[0] - 3 - 22 * pull, Math.min(1, pull * 3)), lerp(rest[1], hand[1], Math.min(1, pull * 3))];
    } else if (style === "flurry") {
      var fl = ph.active && (h.swingSide || 0) % 2 === 1 ? ph.s * (1 - ph.back) : 0;
      off = [shF[0] + 8 + fl * 22 + Math.sin(stepA + Math.PI) * 5 * run, shF[1] + 17 - fl * 7];
    } else if (style === "staff") {
      off = [shF[0] - 4 - Math.sin(stepA) * 5 * run, shF[1] + 20 - track([0, 3, 7], ph)];
    } else {
      // 持盾：盾护在身前，挥剑时往前顶
      off = [shF[0] - 3 + track([0, -2, 7], ph) + Math.sin(stepA + Math.PI) * 3 * run, shF[1] + 20 - track([0, 2, 1], ph)];
      if (h.guard) off = [shN[0] + 11, shN[1] + 10]; // 举盾：盾推到身前
    }

    return {
      st: st, dt: dt, dir: dir, run: run, style: style, ph: ph, pull: pull, twoHand: twoHand,
      hipX: hipX, hipY: hipY, hipTilt: hipTilt, waistX: waistX, waistY: waistY, bodyRot: bodyRot,
      headRot: -st.lean * 0.55 + idleS * 0.012 + Math.sin(stepA * 2) * 0.012 * run, neck: neck,
      shN: shN, shF: shF, hand: hand, off: off, ang: ang, fN: fN, fF: fF,
      wdx: wdx * dir / S, wdy: wdy / S, stepA: stepA
    };
  }

  /* ------------------------------ 绘制 ------------------------------ */

  function put(ctx, art, name, x, y, rot, far) {
    var p = art.parts[name];
    if (!p) return;
    var c = far ? p.dark : p.canvas;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(c, p.x, p.y, p.w, p.h);
    ctx.restore();
  }

  function drawLeg(ctx, art, P, side, far) {
    var isN = side === "n";
    var joint = isN ? HIP_N : HIP_F;
    var c = Math.cos(P.hipTilt), s = Math.sin(P.hipTilt);
    var hx = P.hipX + joint[0] * c - joint[1] * s, hy = P.hipY + joint[0] * s + joint[1] * c;
    var f = isN ? P.fN : P.fF;
    var ax = f.x, ay = f.y - ANKLE;
    var k = ik(hx, hy, ax, ay, THIGH, SHIN, 1);
    put(ctx, art, "thigh", hx, hy, boneAngle(k.jx - hx, k.jy - hy), far);
    put(ctx, art, "shin", k.jx, k.jy, boneAngle(k.ex - k.jx, k.ey - k.jy), far);
    put(ctx, art, "foot", k.ex, k.ey, f.rot, far);
  }

  function drawArm(ctx, art, sh, hand, far, wristRot) {
    var e = ik(sh[0], sh[1], hand[0], hand[1], UPPER, FORE, -1);
    put(ctx, art, "upper", sh[0], sh[1], boneAngle(e.jx - sh[0], e.jy - sh[1]), far);
    put(ctx, art, "fore", e.jx, e.jy, boneAngle(e.ex - e.jx, e.ey - e.jy), far);
    put(ctx, art, "hand", e.ex, e.ey, wristRot == null ? boneAngle(e.ex - e.jx, e.ey - e.jy) : wristRot, far);
    return e;
  }

  function drawCape(ctx, P, look, art) {
    var st = P.st;
    var ax = P.shF[0] + 3, ay = P.shF[1] - 2;
    var capeLen = art.quality === "poster-v2" && art.parts.cape ? art.parts.cape.h / 5 : look.capeLen;
    if (!st.cape) st.cape = makeChain(6, ax, ay, capeLen);
    var sway = Math.sin(P.st.t * 1.3) * 90;
    stepChain(st.cape, ax, ay, capeLen, Math.max(P.dt, 0.001), P.wdx * 0.07, P.wdy * 0.1, 2400, sway - P.run * 520, -1.2);
    if (art.quality === "poster-v2" && art.parts.cape) {
      G.RigCloth.texturedRibbon(ctx, st.cape, art.parts.cape);
      return;
    }
    var g = ctx.createLinearGradient(0, ay, 0, 0);
    g.addColorStop(0, look.cape[0]);
    g.addColorStop(0.6, look.cape[1]);
    g.addColorStop(1, look.cape[2]);
    var edge = ribbon(ctx, st.cape, 7, 15.5, g, "#3a2418", look.hem);
    ctx.strokeStyle = U.rgba(look.cape[2], 0.8);
    ctx.lineWidth = 1.1;
    for (var f = 0.3; f < 0.8; f += 0.22) {
      ctx.beginPath();
      for (var i = 1; i < edge.L.length; i++) {
        var x = lerp(edge.L[i][0], edge.R[i][0], f), y = lerp(edge.L[i][1], edge.R[i][1], f) - 1;
        if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function drawPlume(ctx, P, art) {
    var st = P.st;
    // 头盔顶在头部骨骼里的位置，随头摆动
    var c = Math.cos(P.bodyRot + P.headRot), s = Math.sin(P.bodyRot + P.headRot);
    var hx = -1, hy = -25;
    var ax = P.neck[0] + hx * c - hy * s, ay = P.neck[1] + hx * s + hy * c;
    if (!st.plume) {
      st.plume = makeChain(5, ax, ay, 5.4);
      for (var i = 0; i < 5; i++) { st.plume[i].x = ax - i * 4.2; st.plume[i].y = ay - 2 + i * 0.6; st.plume[i].px = st.plume[i].x; st.plume[i].py = st.plume[i].y; }
    }
    stepChain(st.plume, ax, ay, 5.4, Math.max(P.dt, 0.001), P.wdx * 0.1, P.wdy * 0.2, 760, -520 - P.run * 420, 0);
    if (art.quality === "poster-v2" && art.parts.plume) {
      var end = st.plume[st.plume.length - 1];
      put(ctx, art, "plume", ax, ay, Math.max(-0.3, Math.min(0.3, (end.y - ay) / 35)));
      return;
    }
    var g = ctx.createLinearGradient(ax, ay, ax - 18, ay);
    g.addColorStop(0, "#c5333a");
    g.addColorStop(1, "#7e1a22");
    ribbon(ctx, st.plume, 3.4, 0.6, g, "#3a2418", null);
  }

  function drawRobe(ctx, P, look, art) {
    var c = Math.cos(P.bodyRot), s = Math.sin(P.bodyRot);
    var wx = P.waistX + 2 * s, wy = P.waistY + 3;
    var hemX = (P.fN.x + P.fF.x) * 0.32 - P.st.lean * 12;
    var half = 19 + Math.abs(P.fN.x - P.fF.x) * 0.16;
    var hemY = -2.6 + Math.sin(P.stepA * 2) * 0.5 * P.run;
    var trail = -P.run * 5;
    var lx = hemX - half + trail, rx = hemX + half * 0.92;
    if (art.quality === "poster-v2" && art.parts.robe) {
      // 图集自带梯形剪影；上沿固定腰部，下沿随脚步和身体前倾错动。
      var robe = art.parts.robe;
      G.RigCloth.quad(ctx, robe.canvas, [[wx - 22, wy], [wx + 22, wy], [rx + 2, hemY + 1], [lx - 2, hemY + 1]]);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(wx - 9 * c, wy);
    ctx.quadraticCurveTo(lerp(wx, lx, 0.4) - 7, lerp(wy, hemY, 0.55), lx, hemY);
    ctx.quadraticCurveTo(hemX, hemY + 3.4, rx, hemY);
    ctx.quadraticCurveTo(lerp(wx, rx, 0.4) + 7, lerp(wy, hemY, 0.55), wx + 9.6 * c, wy);
    ctx.closePath();
    var g = ctx.createLinearGradient(lx, 0, rx, 0);
    g.addColorStop(0, look.robe[2]);
    g.addColorStop(0.55, look.robe[0]);
    g.addColorStop(1, look.robe[1]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#3a2418";
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.strokeStyle = U.rgba(look.robe[2], 0.75);
    ctx.lineWidth = 1;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(wx + i * 4.4, wy + 3);
      ctx.quadraticCurveTo(lerp(wx, hemX, .5) + i * 8, lerp(wy, hemY, .55), hemX + i * half * 0.62 + trail * .4, hemY + 1);
      ctx.stroke();
    }
    ctx.strokeStyle = look.hem;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx + 0.8, hemY - 1.4);
    ctx.quadraticCurveTo(hemX, hemY + 2, rx - 0.8, hemY - 1.4);
    ctx.stroke();
  }

  function drawWeapon(ctx, P, base, t, d) {
    var W = G.RigWeapons;
    ctx.save();
    ctx.translate(P.hand[0], P.hand[1]);
    ctx.rotate(P.ang);
    var oldSkin = ctx._skinWeapon; ctx._skinWeapon = P.weaponSkin; ctx.filter = P.weaponFilter;
    if (P.style === "slash") W.sword(ctx);
    else if (P.style === "slam") W.greatsword(ctx);
    else if (P.style === "pierce") W.spear(ctx);
    else if (P.style === "flurry") W.dagger(ctx);
    else if (P.style === "staff") W.staff(ctx, base, t, P.ph.w * (1 - P.ph.s));
    else if (P.style === "bow") W.bow(ctx, P.pull, 22);
    if (W.finish) W.finish(ctx, base, t, P.upgrade || 0);
    ctx._skinWeapon = oldSkin;
    ctx.restore();
    if (P.style === "flurry") {
      ctx.save();
      ctx.translate(P.off[0], P.off[1]);
      ctx.rotate(1.2);
      oldSkin = ctx._skinWeapon; ctx._skinWeapon = P.weaponSkin; ctx.filter = P.weaponFilter;
      W.dagger(ctx);
      ctx._skinWeapon = oldSkin;
      ctx.restore();
    }
  }

  function tipOf(P) {
    var reach = G.RigWeapons.reach[P.style] || 0;
    return [P.hand[0] + Math.sin(P.ang) * reach, P.hand[1] - Math.cos(P.ang) * reach];
  }

  function drawTrail(ctx, P, tip, hero, base) {
    var tr = P.st.trail;
    if (P.st.trailStyle !== P.style || P.st.trailDir !== P.dir) tr.length = 0;
    P.st.trailStyle = P.style; P.st.trailDir = P.dir;
    while (tr.length && P.st.t - tr[0][2] > 0.085) tr.shift();
    if (P.ph.striking && P.style !== "bow") {
      if (!tr.length || tr[tr.length - 1][2] !== P.st.t) tr.push([tip[0], tip[1], P.st.t]);
      if (tr.length > 8) tr.shift();
    } else if (tr.length) {
      tr.shift();
    }
    if (tr.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    var art = G.World && G.World.CombatArt;
    var col = art ? art.palette(base === "frost_wand" ? "ice" : hero).body : "#e7c98e";
    for (var i = 1; i < tr.length; i++) {
      ctx.strokeStyle = U.rgba(col, 0.48 * i / tr.length);
      ctx.lineWidth = 0.6 + 2.4 * i / tr.length;
      ctx.beginPath();
      ctx.moveTo(tr[i - 1][0], tr[i - 1][1]);
      ctx.lineTo(tr[i][0], tr[i][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBody(ctx, art, P, look, base, t, d) {
    var shieldOn = P.style === "slash";
    if (look.cape) drawCape(ctx, P, look, art);
    if (look.plume) drawPlume(ctx, P, art);

    // 远侧手臂在身体后面；双手武器和拉弓时才绕到身前
    var offFront = P.twoHand || P.style === "bow" && P.pull > 0 || P.style === "flurry";
    if (!offFront) drawArm(ctx, art, P.shF, P.off, true);

    if (look.robe) {
      put(ctx, art, "foot", P.fF.x, P.fF.y - ANKLE, P.fF.rot, true);
      put(ctx, art, "foot", P.fN.x, P.fN.y - ANKLE, P.fN.rot, false);
      drawRobe(ctx, P, look, art);
    } else {
      drawLeg(ctx, art, P, "f", true);
      drawLeg(ctx, art, P, "n", false);
    }
    put(ctx, art, "back", P.waistX, P.waistY, P.bodyRot);
    put(ctx, art, "pauld", P.shF[0], P.shF[1], P.bodyRot - 0.1, true);
    put(ctx, art, "torso", P.waistX, P.waistY, P.bodyRot);
    put(ctx, art, "pelvis", P.hipX, P.hipY, P.hipTilt);
    put(ctx, art, "head", P.neck[0], P.neck[1], P.bodyRot + P.headRot);

    if (offFront) drawArm(ctx, art, P.shF, P.off, true, P.style === "bow" ? 1.4 : P.ang + Math.PI);
    if (shieldOn) {
      ctx.save();
      ctx.translate(P.off[0] - 2, P.off[1] + 2);
      ctx.rotate(-0.08 + P.bodyRot * 0.5);
      ctx.scale(0.84, 0.84);
      G.RigWeapons.shield(ctx);
      ctx.restore();
    }

    var e = ik(P.shN[0], P.shN[1], P.hand[0], P.hand[1], UPPER, FORE, -1);
    put(ctx, art, "upper", P.shN[0], P.shN[1], boneAngle(e.jx - P.shN[0], e.jy - P.shN[1]));
    put(ctx, art, "fore", e.jx, e.jy, boneAngle(e.ex - e.jx, e.ey - e.jy));
    drawWeapon(ctx, P, base, t, d);
    put(ctx, art, "hand", e.ex, e.ey, P.ang + Math.PI);
    put(ctx, art, "pauld", P.shN[0], P.shN[1], boneAngle(e.jx - P.shN[0], e.jy - P.shN[1]) * 0.4 + P.bodyRot * 0.5);
  }

  function overlays(ctx, h, d, t) {
    var K = G.Art.core;
    if (h.shield > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = U.rgba(d.accent, 0.5 + Math.sin(t * 5) * 0.14);
      ctx.fillStyle = U.rgba(d.accent, 0.05);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (var sp = 0; sp < 6; sp++) {
        var a = Math.PI / 3 * sp + t * 0.5;
        var px = Math.cos(a) * 34, py = -44 + Math.sin(a) * 41;
        if (sp === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    var rings = { atk: ["rgba(255,120,80,0.42)", 24, 6.4], haste: ["rgba(120,230,220,0.4)", 28, 8], thorns: ["rgba(255,210,122,0.48)", 31, 9] };
    var seen = {};
    for (var b = 0; b < (h.buffs || []).length; b++) {
      var ty = h.buffs[b].type;
      if (!rings[ty] || seen[ty]) continue;
      seen[ty] = 1;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rings[ty][0];
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 1, rings[ty][1], rings[ty][2], 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    if (K && h.isPlayer && !h.downed && !h.noRing) {
      ctx.save();
      ctx.translate(0, 2);
      ctx.scale(1, 0.28);
      ctx.globalCompositeOperation = "lighter";
      K.runeRing(ctx, 0, 0, 33, d.accent, t, 6, 0.14);
      ctx.restore();
    }
  }

  G.Rig = {
    baseOf: function (h) {
      var wb = h.weapon ? h.weapon.base : null;
      return typeof wb === "string" ? wb : (wb && wb.id) || (h.def.id === "ranger" ? "bow" : h.def.id === "mage" ? "staff" : "iron_sword");
    },

    draw: function (ctx, h, t) {
      var d = h.def;
      var skins = G.World && G.World.Skins, skin = skins && skins.valid(h.heroSkin, "hero", d.id) && skins.LIST[h.heroSkin];
      var art = skin && skin.src && skins.heroArt(skin) || G.Sprites.artOf("hero_" + d.id);
      if (art && skin && typeof skin.hue === "number") art = skins.tintArt(art, skin);
      var s = (h.scale || 1) * 1.3;
      var K = G.Art.core;
      if (!h.air) K.groundShadow(ctx, h.x, h.y + 2, 27 * s, 7.5 * s, 0.5);
      if (!art) return;
      var base = G.Rig.baseOf(h);
      var P = solve(h, t, base, s);
      P.upgrade = h.wlevels && h.wlevels[base] || 0;
      var weaponId = h.weaponSkins && h.weaponSkins[base];
      P.weaponSkin = skins && skins.valid(weaponId, "weapon", base) ? skins.LIST[weaponId] : null;
      P.weaponFilter = h.hitFlash > 0.05 ? "brightness(2.2) saturate(0.6)" : "none";
      var look = LOOK[d.id] || LOOK.vanguard;
      var combatArt = G.World && G.World.CombatArt;

      ctx.save();
      ctx.translate(h.x, h.y);
      if (combatArt) combatArt.echoes(ctx, h, t);
      ctx.save();
      if (h.downed) {
        // 倒地：绕脚底侧翻，头朝身后
        ctx.translate(38 * s, -13 * s);
        ctx.rotate(-Math.PI / 2 * 0.96);
        ctx.globalAlpha = 0.75;
      }
      ctx.scale(P.dir * s, s);
      function paint(target) {
        target.save();
        target.filter = P.weaponFilter;
        drawBody(target, art, P, look, base, t, d);
        target.restore();
      }
      if (combatArt) combatArt.actor(ctx, h, t, s, P.dir, paint);
      else paint(ctx);
      ctx.filter = "none";
      var tip = tipOf(P);
      drawTrail(ctx, P, tip, d.id, base);
      ctx.restore();

      ctx.save();
      ctx.scale(s, s);
      overlays(ctx, h, d, t);
      ctx.restore();
      ctx.restore();

      // 弹道出手点：游戏逻辑读这两个世界坐标
      if (h.isPlayer) {
        h._handWorld = [h.x + P.hand[0] * s * P.dir, h.y + P.hand[1] * s];
        h._handBase = base;
        if (P.style === "staff") {
          h._castTip = [h.x + tip[0] * s * P.dir, h.y + tip[1] * s];
          h._castTipBase = base;
        }
      }
    },

    drawPortrait: function (canvas, def) {
      var size = 192;
      canvas.width = size;
      canvas.height = size;
      var ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, size, size);
      var bg = ctx.createRadialGradient(96, 68, 8, 96, 112, 156);
      bg.addColorStop(0, U.rgba(def.color, 0.5));
      bg.addColorStop(0.45, "#141020");
      bg.addColorStop(1, "#06050b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      var art = G.Sprites.artOf("hero_" + def.id);
      if (!art) {
        G.Sprites.whenArt("hero_" + def.id, function () { G.Rig.drawPortrait(canvas, def); });
        return;
      }
      ctx.save();
      ctx.translate(92, 150);
      ctx.scale(3.5, 3.5);
      put(ctx, art, "back", 0, 24, 0);
      put(ctx, art, "torso", 0, 24, 0);
      put(ctx, art, "pauld", 7.2, 4, 0);
      if (art.quality === "poster-v2") put(ctx, art, "plume", 0, -25, 0);
      put(ctx, art, "head", 1, 0, 0);
      ctx.restore();
    }
  };
})();
