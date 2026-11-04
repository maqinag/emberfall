/* 特效：粒子、飘字、刀光、闪电、震屏、闪光 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;

  function FX() {
    this.particles = [];
    this.numbers = [];
    this.rings = [];
    this.telegraphs = [];
    this.slashes = [];
    this.beams = [];
    this.zones = [];
    this.shake = 0;
    this.shakeMax = 1;
    this.kickX = 0;
    this.kickY = 0;
    this.flashCol = null;
    this.flashA = 0;
    this.flashDecay = 0;
  }

  FX.prototype.burst = function (x, y, color, count, opt) {
    opt = opt || {};
    var cap = G.CONFIG.particleCap;
    for (var i = 0; i < count; i++) {
      if (this.particles.length >= cap) this.particles.shift();
      var ang = opt.angle != null ? opt.angle + U.rand(-opt.spread, opt.spread) : U.rand(0, Math.PI * 2);
      var spd = U.rand(opt.speedMin || 40, opt.speedMax || 190);
      var life = U.rand(opt.lifeMin || 0.28, opt.lifeMax || 0.72);
      this.particles.push({
        x: x + U.rand(-4, 4),
        y: y + U.rand(-4, 4),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (opt.lift || 0),
        life: life, max: life,
        size: U.rand(opt.sizeMin || 1.4, opt.sizeMax || 3.6),
        color: color,
        gravity: opt.gravity != null ? opt.gravity : 260,
        drag: opt.drag != null ? opt.drag : 2.2,
        glow: opt.glow !== false,
        shape: opt.shape || "dot",
        spin: U.rand(-6, 6)
      });
    }
  };

  FX.prototype.embers = function (x, y, color, count, spread, rise) {
    spread = spread || 18;
    rise = rise || 30;
    var cap = G.CONFIG.particleCap;
    for (var i = 0; i < count; i++) {
      if (this.particles.length >= cap) this.particles.shift();
      var life = U.rand(0.5, 1.3);
      this.particles.push({
        x: x + U.rand(-spread, spread),
        y: y + U.rand(-spread * 0.4, spread * 0.4),
        vx: U.rand(-12, 12),
        vy: -U.rand(rise * 0.4, rise),
        life: life, max: life,
        size: U.rand(1, 2.6),
        color: color,
        gravity: -12,
        drag: 0.4,
        glow: true,
        shape: "dot",
        spin: 0
      });
    }
  };

  FX.prototype.text = function (x, y, text, color, opt) {
    opt = opt || {};
    if (this.numbers.length >= G.CONFIG.numberCap) this.numbers.shift();
    var life = opt.life || 0.85;
    this.numbers.push({
      x: x + U.rand(-6, 6),
      y: y,
      vy: opt.vy != null ? opt.vy : -58,
      vx: U.rand(-9, 9),
      text: String(text),
      color: color || "#f3e8d2",
      size: opt.size || 14,
      life: life, max: life,
      crit: !!opt.crit,
      shadow: opt.shadow || null
    });
  };

  FX.prototype.ring = function (x, y, color, r1, dur, width, opt) {
    opt = opt || {};
    this.rings.push({
      x: x, y: y, color: color,
      r0: opt.r0 || 6, r1: r1,
      life: dur, max: dur,
      width: width || 3,
      fill: !!opt.fill,
      flat: !!opt.flat
    });
  };

  FX.prototype.telegraph = function (x, y, radius, dur, color) {
    this.telegraphs.push({
      x: x, y: y, radius: radius, life: dur, max: dur,
      color: color || "rgba(226,96,90,0.9)"
    });
  };

  FX.prototype.slash = function (x, y, angle, color, scale, flip, opt) {
    opt = opt || {};
    var s = scale || 1;
    var life = opt.life || 0.22;
    this.slashes.push({
      x: x, y: y, angle: angle, color: color, scale: s,
      radius: opt.radius != null ? opt.radius : 27 * s,
      span: opt.span != null ? opt.span : Math.PI,
      width: opt.width != null ? opt.width : 4.5 * s,
      life: life, max: life, flip: !!flip,
      kind: opt.kind || "arc",
      core: opt.core || "#ffffff"
    });
  };

  FX.prototype.thrust = function (x, y, angle, color, len, width, opt) {
    opt = opt || {};
    var life = opt.life || 0.18;
    this.slashes.push({
      x: x, y: y, angle: angle, color: color, scale: 1,
      radius: len || 140, span: 0, width: width || 6,
      life: life, max: life, flip: false,
      kind: "thrust", core: opt.core || "#ffffff"
    });
  };

  FX.prototype.slam = function (x, y, angle, color, size, opt) {
    opt = opt || {};
    var life = opt.life || 0.3;
    this.slashes.push({
      x: x, y: y, angle: angle, color: color, scale: 1,
      radius: size || 100, span: 0, width: opt.width || 12,
      life: life, max: life, flip: Math.cos(angle) < 0,
      kind: "slam", core: opt.core || "#ffffff"
    });
  };

  FX.prototype.crack = function (x, y, angle, color, len) {
    var pts = [[x, y]];
    var steps = 5;
    for (var i = 1; i <= steps; i++) {
      var t = i / steps;
      pts.push([
        x + Math.cos(angle) * len * t + U.rand(-7, 7),
        y + Math.sin(angle) * len * t * 0.26 + U.rand(-4, 4)
      ]);
    }
    var col = color || "#ffcf8a";
    this.beams.push({ points: pts, color: col, life: 0.38, max: 0.38, width: 2.2, kind: "crack" });
    var mid = pts[2];
    this.beams.push({
      points: [
        [mid[0], mid[1]],
        [mid[0] + U.rand(-26, 26), mid[1] + U.rand(8, 18)],
        [mid[0] + U.rand(-44, 44), mid[1] + U.rand(14, 26)]
      ],
      color: col, life: 0.3, max: 0.3, width: 1.5, kind: "crack"
    });
  };

  FX.prototype.zone = function (x, y, radius, color, dur) {
    this.zones.push({
      x: x, y: y, radius: radius, color: color || "#b58cff",
      life: dur || 1.2, max: dur || 1.2,
      spin: U.rand(0, Math.PI * 2)
    });
  };

  FX.prototype.muzzle = function (x, y, angle, color, kind) {
    var col = color || "#ffd9a0";
    var heavy = kind === "fireball";
    this.ring(x, y, col, heavy ? 24 : 17, heavy ? 0.28 : 0.2, heavy ? 2.6 : 1.8);
    this.burst(x, y, col, heavy ? 9 : 5, {
      angle: angle, spread: 0.55,
      speedMin: 60, speedMax: heavy ? 260 : 180,
      lifeMin: 0.12, lifeMax: heavy ? 0.42 : 0.26,
      sizeMin: 1, sizeMax: heavy ? 2.8 : 2.1,
      gravity: heavy ? -30 : 40, drag: 2.6, shape: "spark"
    });
    if (kind === "ice") {
      this.burst(x, y, "#eaffff", 4, {
        angle: angle, spread: 0.7, speedMin: 40, speedMax: 150,
        lifeMin: 0.15, lifeMax: 0.3, sizeMin: 1.2, sizeMax: 2.2,
        gravity: 90, shape: "shard"
      });
    }
  };

  FX.prototype.hitSpark = function (x, y, angle, color, power) {
    power = power || 1;
    var col = color || "#ffd9b0";
    this.impact(x, y, col, 0.75 * power);
    // 垂直于攻击方向的短亮痕：命中瞬间的“切口”
    var nx = -Math.sin(angle);
    var ny = Math.cos(angle);
    var cut = 9 + power * 7;
    this.beams.push({
      points: [[x - nx * cut, y - ny * cut], [x + nx * cut, y + ny * cut]],
      color: "#ffffff", life: 0.1, max: 0.1, width: 1.5 + power * 0.3, kind: "cut"
    });
    this.burst(x, y, col, Math.round(4 + 4 * power), {
      angle: angle, spread: 0.55,
      speedMin: 160, speedMax: 440 * Math.min(1.6, power),
      lifeMin: 0.12, lifeMax: 0.3, sizeMin: 1.2, sizeMax: 2.4,
      gravity: 180, drag: 3.4, glow: true, shape: "spark"
    });
    this.burst(x, y, "#ffffff", power > 1.2 ? 4 : 2, {
      angle: angle, spread: 0.9,
      speedMin: 60, speedMax: 200,
      lifeMin: 0.08, lifeMax: 0.18, sizeMin: 1, sizeMax: 2,
      gravity: 60, drag: 4, glow: true
    });
    if (power >= 1.2) this.ring(x, y, col, 26 * power, 0.24, 2.4);
  };

  FX.prototype.lightning = function (points, color, dur, width) {
    // 在折线基础上加抖动，形成细碎电弧
    var jittered = [];
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1];
      var steps = 5;
      for (var s = 0; s < steps; s++) {
        var t = s / steps;
        var jx = (s === 0 ? 0 : U.rand(-9, 9));
        var jy = (s === 0 ? 0 : U.rand(-9, 9));
        jittered.push([U.lerp(a[0], b[0], t) + jx, U.lerp(a[1], b[1], t) + jy]);
      }
    }
    jittered.push(points[points.length - 1]);
    this.beams.push({
      points: jittered, color: color || "#bfe8ff",
      life: dur || 0.26, max: dur || 0.26, width: width || 2.2
    });
  };

  FX.prototype.impact = function (x, y, color, power) {
    power = power || 1;
    this.burst(x, y, color, Math.round(5 * power), {
      speedMin: 50, speedMax: 170 * power, sizeMin: 1, sizeMax: 2.6, lifeMin: 0.16, lifeMax: 0.4
    });
    this.burst(x, y, "#ffffff", 2, {
      speedMin: 30, speedMax: 90, sizeMin: 1, sizeMax: 1.8, lifeMin: 0.1, lifeMax: 0.22
    });
  };

  FX.prototype.shakeScreen = function (amount) {
    this.shake = Math.max(this.shake, amount);
    this.shakeMax = Math.max(this.shakeMax, this.shake);
  };

  // 有方向的镜头冲击：命中时把画面往攻击方向推一下，比纯抖动更有重量
  FX.prototype.kick = function (amount, angle) {
    this.kickX += Math.cos(angle) * amount;
    this.kickY += Math.sin(angle) * amount * 0.55;
  };

  FX.prototype.flash = function (color, alpha, dur) {
    this.flashCol = color;
    this.flashA = Math.max(this.flashA, alpha);
    this.flashDecay = alpha / Math.max(0.05, dur);
  };

  FX.prototype.update = function (dt) {
    var i, p;
    for (i = this.particles.length - 1; i >= 0; i--) {
      p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      var drag = Math.exp(-p.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += dt * 3;
    }

    for (i = this.numbers.length - 1; i >= 0; i--) {
      p = this.numbers[i];
      p.life -= dt;
      if (p.life <= 0) { this.numbers.splice(i, 1); continue; }
      p.vy += 42 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (i = this.rings.length - 1; i >= 0; i--) {
      p = this.rings[i];
      p.life -= dt;
      if (p.life <= 0) this.rings.splice(i, 1);
    }

    for (i = this.telegraphs.length - 1; i >= 0; i--) {
      p = this.telegraphs[i];
      p.life -= dt;
      if (p.life <= 0) this.telegraphs.splice(i, 1);
    }

    for (i = this.slashes.length - 1; i >= 0; i--) {
      p = this.slashes[i];
      p.life -= dt;
      if (p.life <= 0) this.slashes.splice(i, 1);
    }

    for (i = this.beams.length - 1; i >= 0; i--) {
      p = this.beams[i];
      p.life -= dt;
      if (p.life <= 0) this.beams.splice(i, 1);
    }

    for (i = this.zones.length - 1; i >= 0; i--) {
      p = this.zones[i];
      p.life -= dt;
      if (p.life <= 0) this.zones.splice(i, 1);
    }

    this.shake = Math.max(0, this.shake - dt * 26);
    if (this.shake > 0) this.shake = Math.min(this.shake, 9);
    var kd = Math.exp(-16 * dt);
    this.kickX *= kd;
    this.kickY *= kd;
    if (Math.abs(this.kickX) < 0.02) this.kickX = 0;
    if (Math.abs(this.kickY) < 0.02) this.kickY = 0;
    if (this.flashA > 0) {
      this.flashA = Math.max(0, this.flashA - this.flashDecay * dt);
    }
  };

  FX.prototype.drawUnder = function (ctx) {
    var i, t, prog, alpha, r;

    // 领域：噬渊 / 持续法术场
    for (i = 0; i < this.zones.length; i++) {
      t = this.zones[i];
      prog = 1 - t.life / t.max;
      var fade = Math.min(1, t.life / 0.22) * Math.min(1, prog * 6 + 0.15);
      var breath = 0.9 + Math.sin(prog * Math.PI * 7) * 0.05;
      ctx.save();
      var zg = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, t.radius);
      zg.addColorStop(0, U.rgba("#150a24", 0.6 * fade));
      zg.addColorStop(0.62, U.rgba(t.color, 0.14 * fade));
      zg.addColorStop(1, U.rgba(t.color, 0));
      U.ellipse(ctx, t.x, t.y, t.radius * breath, t.radius * 0.33 * breath);
      ctx.fillStyle = zg;
      ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      for (var za = 0; za < 3; za++) {
        r = t.radius * (0.34 + za * 0.22) * breath;
        var rot = t.spin + prog * (za % 2 === 0 ? 6.5 : -5.5) + za * 1.1;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, r, r * 0.33, 0, rot, rot + 1.55);
        ctx.lineWidth = Math.max(1, 2.6 - za * 0.55);
        ctx.strokeStyle = U.rgba(t.color, (0.62 - za * 0.14) * fade);
        ctx.stroke();
      }
      ctx.setLineDash([6, 10]);
      ctx.lineDashOffset = -prog * 52;
      U.ellipse(ctx, t.x, t.y, t.radius * 0.98, t.radius * 0.323);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = U.rgba(t.color, 0.55 * fade);
      ctx.stroke();
      ctx.restore();
    }

    for (i = 0; i < this.telegraphs.length; i++) {
      t = this.telegraphs[i];
      prog = 1 - t.life / t.max;
      alpha = 0.18 + prog * 0.25;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      U.ellipse(ctx, t.x, t.y, t.radius, t.radius * 0.34);
      ctx.fillStyle = "rgba(226,70,60," + alpha * 0.55 + ")";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,130,110," + (0.5 + prog * 0.4) + ")";
      ctx.stroke();
      U.ellipse(ctx, t.x, t.y, t.radius * (0.35 + prog * 0.65), t.radius * 0.34 * (0.35 + prog * 0.65));
      ctx.strokeStyle = "rgba(255,190,150," + (1 - prog) * 0.55 + ")";
      ctx.stroke();
      ctx.restore();
    }

    for (i = 0; i < this.rings.length; i++) {
      t = this.rings[i];
      prog = 1 - t.life / t.max;
      r = U.lerp(t.r0, t.r1, U.easeOutCubic(prog));
      alpha = (1 - prog) * 0.85;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (t.fill) {
        U.ellipse(ctx, t.x, t.y, r, r * (t.flat ? 0.34 : 1));
        ctx.fillStyle = U.rgba(t.color, alpha * 0.12);
        ctx.fill();
      }
      U.ellipse(ctx, t.x, t.y, r, r * (t.flat ? 0.34 : 1));
      ctx.lineWidth = Math.max(0.5, t.width * (1 - prog * 0.5));
      ctx.strokeStyle = U.rgba(t.color, alpha);
      ctx.stroke();
      ctx.restore();
    }
  };

  FX.prototype.drawOver = function (ctx) {
    var i, p, prog, alpha;

    // 刀光 / 突刺
    for (i = 0; i < this.slashes.length; i++) {
      p = this.slashes[i];
      prog = 1 - p.life / p.max;
      alpha = 1 - prog;
      if (p.kind === "thrust") {
        var reach = p.radius * (0.45 + U.easeOutCubic(Math.min(1, prog * 2.2)) * 0.6);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalCompositeOperation = "lighter";
        var tg = ctx.createLinearGradient(0, 0, reach, 0);
        tg.addColorStop(0, U.rgba(p.color, 0));
        tg.addColorStop(0.28, U.rgba(p.color, 0.35 * alpha));
        tg.addColorStop(0.82, U.rgba(p.color, 0.85 * alpha));
        tg.addColorStop(1, U.rgba(p.color, 0));
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(0, -p.width * 0.6);
        ctx.quadraticCurveTo(reach * 0.65, -p.width * 0.55, reach, 0);
        ctx.quadraticCurveTo(reach * 0.65, p.width * 0.55, 0, p.width * 0.6);
        ctx.closePath();
        ctx.fill();
        var cg = ctx.createLinearGradient(0, 0, reach, 0);
        cg.addColorStop(0, U.rgba(p.core, 0));
        cg.addColorStop(0.55, U.rgba(p.core, 0.55 * alpha));
        cg.addColorStop(1, U.rgba(p.core, 0));
        ctx.strokeStyle = cg;
        ctx.lineWidth = Math.max(1, p.width * 0.22);
        ctx.beginPath();
        ctx.moveTo(reach * 0.04, 0);
        ctx.lineTo(reach * 0.98, 0);
        ctx.stroke();
        ctx.save();
        ctx.translate(reach, 0);
        ctx.rotate(prog * 2.4);
        ctx.fillStyle = U.rgba(p.core, alpha * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(2.2, -2.2);
        ctx.lineTo(9, 0);
        ctx.lineTo(2.2, 2.2);
        ctx.lineTo(0, 9);
        ctx.lineTo(-2.2, 2.2);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-2.2, -2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.restore();
        continue;
      }

      if (p.kind === "slam") {
        var sk = U.easeOutCubic(Math.min(1, prog * 2.4));
        var H = p.radius * (0.86 + sk * 0.26);
        var w = p.width;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.flip ? -1 : 1) * 0.14);
        ctx.globalCompositeOperation = "lighter";
        var lg = ctx.createLinearGradient(0, -H, 0, 0);
        lg.addColorStop(0, U.rgba(p.color, 0));
        lg.addColorStop(0.46, U.rgba(p.color, alpha * 0.26));
        lg.addColorStop(0.9, U.rgba(p.color, alpha * 0.8));
        lg.addColorStop(1, U.rgba(p.core, alpha * 0.95));
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(-w * 0.28, -H);
        ctx.quadraticCurveTo(-w * 1.1, -H * 0.3, -w * 2.1, 0);
        ctx.lineTo(w * 2.1, 0);
        ctx.quadraticCurveTo(w * 1.1, -H * 0.3, w * 0.28, -H);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = U.rgba(p.core, alpha * 0.9);
        ctx.lineWidth = Math.max(1, w * 0.16);
        ctx.beginPath();
        ctx.moveTo(0, -H * 0.96);
        ctx.lineTo(0, -w * 0.4);
        ctx.stroke();
        var sw = w * (3.2 + prog * 2.4);
        var sgrad = ctx.createLinearGradient(-sw, 0, sw, 0);
        sgrad.addColorStop(0, U.rgba(p.color, 0));
        sgrad.addColorStop(0.5, U.rgba(p.core, alpha * 0.85));
        sgrad.addColorStop(1, U.rgba(p.color, 0));
        ctx.strokeStyle = sgrad;
        ctx.lineWidth = Math.max(1.4, w * 0.24);
        ctx.beginPath();
        ctx.moveTo(-sw, 0);
        ctx.lineTo(sw, 0);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      var half = p.span / 2;
      var a0 = -half;
      var a1 = half;
      var rad = p.radius * (1 + U.easeOutCubic(prog) * 0.16);
      var segs = 14;
      // 刀光按真实挥砍方向扫出：先露尾段，再在 0.07s 内扫到刀锋，而不是整张弧一次出现
      var lead = p.flip ? a0 : a1;
      var tail = p.flip ? a1 : a0;
      var grow = U.easeOutCubic(Math.min(1, prog * 2.8));
      var scanEnd = tail + (lead - tail) * grow;
      var ccw = scanEnd < tail;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      // 外圈柔光
      ctx.beginPath();
      ctx.arc(0, 0, rad, tail, scanEnd, ccw);
      ctx.lineWidth = p.width * 2.6 * alpha + 0.8;
      ctx.strokeStyle = U.rgba(p.color, alpha * 0.16);
      ctx.stroke();

      // 主体分段，越靠近正在推进的刀锋越亮
      for (var s = 0; s < segs; s++) {
        var t0 = s / segs;
        var t1 = (s + 1) / segs;
        var bright = 0.12 + Math.pow(t1, 0.78) * 0.88;
        var aa = tail + (scanEnd - tail) * t0;
        var ab = tail + (scanEnd - tail) * t1;
        ctx.beginPath();
        ctx.arc(0, 0, rad, aa, ab, ccw);
        ctx.lineWidth = p.width * (0.32 + bright * 0.9) * (1 - prog * 0.3);
        ctx.strokeStyle = U.rgba(p.color, alpha * bright * 0.92);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, rad - p.width * 0.32, aa, ab, ccw);
        ctx.lineWidth = Math.max(0.8, p.width * 0.26 * bright);
        ctx.strokeStyle = U.rgba(p.core, alpha * bright * 0.82);
        ctx.stroke();
      }

      // 刀锋亮星
      ctx.save();
      ctx.translate(Math.cos(scanEnd) * rad, Math.sin(scanEnd) * rad);
      ctx.rotate(scanEnd + (p.flip ? -Math.PI * 0.5 : Math.PI * 0.5));
      ctx.fillStyle = U.rgba(p.core, alpha * 0.95);
      var gl = 5 + p.width * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, -gl);
      ctx.lineTo(1.6, -1.6);
      ctx.lineTo(gl, 0);
      ctx.lineTo(1.6, 1.6);
      ctx.lineTo(0, gl);
      ctx.lineTo(-1.6, 1.6);
      ctx.lineTo(-gl, 0);
      ctx.lineTo(-1.6, -1.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    // 闪电
    for (i = 0; i < this.beams.length; i++) {
      p = this.beams[i];
      prog = 1 - p.life / p.max;
      alpha = 1 - prog;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(p.points[0][0], p.points[0][1]);
      for (var k = 1; k < p.points.length; k++) ctx.lineTo(p.points[k][0], p.points[k][1]);
      ctx.lineWidth = p.width * 3.2;
      ctx.strokeStyle = U.rgba(p.color, alpha * 0.22);
      ctx.stroke();
      ctx.lineWidth = p.width;
      ctx.strokeStyle = U.rgba(p.color, alpha * 0.9);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.6, p.width * 0.4);
      ctx.strokeStyle = "rgba(255,255,255," + alpha * 0.9 + ")";
      ctx.stroke();
      ctx.restore();
    }

    // 粒子（发光通道）
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < this.particles.length; i++) {
      p = this.particles[i];
      if (!p.glow) continue;
      prog = p.life / p.max;
      alpha = Math.min(1, prog * 1.6);
      if (p.shape === "spark") {
        ctx.strokeStyle = U.rgba(p.color, alpha);
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
        ctx.stroke();
      } else if (p.shape === "shard") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.fillStyle = U.rgba(p.color, alpha);
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 2.2);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size * 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = U.rgba(p.color, alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + prog * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 非发光粒子（烟尘）
    for (i = 0; i < this.particles.length; i++) {
      p = this.particles[i];
      if (p.glow) continue;
      prog = p.life / p.max;
      ctx.fillStyle = U.rgba(p.color, prog * 0.28);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - prog * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    // 飘字（命中瞬间放大再回落）
    for (i = 0; i < this.numbers.length; i++) {
      p = this.numbers[i];
      prog = p.life / p.max;
      alpha = prog > 0.7 ? 1 : prog / 0.7;
      var age = 1 - prog;
      var pop = 1 + Math.max(0, (p.crit ? 0.5 : 0.26) - age * (p.crit ? 4.2 : 3.4));
      var fsize = Math.round(p.size * (p.crit ? 1.3 : 1) * pop);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = (p.crit ? "700 " : "600 ") + fsize + "px 'Noto Sans SC','Microsoft YaHei',sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (p.crit) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = alpha * 0.5;
        U.outlined(ctx, p.text, p.x, p.y, "rgba(255,190,90,0.55)", "rgba(0,0,0,0)", fsize * 0.3);
        ctx.restore();
      }
      U.outlined(ctx, p.text, p.x, p.y, p.color, "rgba(0,0,0,0.72)", 3.5);
      ctx.restore();
    }
  };

  FX.prototype.drawFlash = function (ctx, w, h) {
    if (this.flashA <= 0 || !this.flashCol) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.75, this.flashA);
    ctx.fillStyle = this.flashCol;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  G.FX = FX;
})();
