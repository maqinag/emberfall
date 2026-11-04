/* 程序化美术 · 日系赛璐璐：英雄、怪物、选人立绘 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var K = (G.Art && G.Art.core) || {};
  var TAU = Math.PI * 2, INK = "#0a0710", SERIF = '"Noto Serif SC","Songti SC","STSong",serif';
  var cel = K.cel, grad = K.grad, ink = K.ink, limb = K.limb, celEllipse = K.celEllipse,
      glow = K.glow, sparkle = K.sparkle, star = K.star, runeRing = K.runeRing,
      groundShadow = K.groundShadow, ellipsePath = K.ellipsePath;

  var Art = G.Art;
  // 厚涂质感：描边细而偏暖褐、半透明，只勾形不压形；明暗用连续渐变而不是三段硬切
  var inkBase = ink;
  ink = function (x, w, color) {
    return inkBase(x, (w == null ? 1.8 : w) * 0.5, color || "rgba(24,14,16,0.82)");
  };
  var celBase = cel;
  cel = function (x, x0, y0, x1, y1, hi, base, shade, hp, sp) {
    hp = hp == null ? 0.22 : hp;
    sp = sp == null ? 0.68 : sp;
    var g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, mix(hi, "#fff4e0", 0.12));
    g.addColorStop(hp * 0.6, hi);
    g.addColorStop(Math.min(0.98, (hp + sp) * 0.5), base);
    g.addColorStop(Math.min(0.99, sp + 0.08), mix(base, shade, 0.7));
    g.addColorStop(1, mix(shade, "#06040a", 0.25));
    return g;
  };
  // art.js 的 limb / celEllipse 闭包里用的是硬切明暗和粗描边，角色这边换成上面的厚涂版本
  var limbPath = K.limbPath;
  limb = function (x, ax, ay, bx, by, aw, bw, hi, base, shade, inkW) {
    limbPath(x, ax, ay, bx, by, aw, bw);
    var dx = bx - ax, dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    x.fillStyle = cel(x, ax - nx * aw, ay - ny * aw, ax + nx * aw, ay + ny * aw, hi, base, shade, 0.34, 0.74);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  };
  celEllipse = function (x, cx, cy, rx, ry, hi, base, shade, rot, inkW) {
    ellipsePath(x, cx, cy, rx, ry, rot);
    x.fillStyle = cel(x, cx - rx, cy - ry, cx + rx * 0.9, cy + ry, hi, base, shade, 0.24, 0.7);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  };

  function rgba(c, a) { return U.rgba(c, a); }
  function mix(a, b, t) { return U.mix(a, b, t); }

  /* ================================ 英雄 ================================ */

  function heroPal(d) {
    if (d.id === "vanguard") {
      return {
        // 设定图：亮钢板甲 + 红披风 + 金发金边
        skin: "#ffe2c4", skinShade: "#f2b98f",
        hair: "#e0a23a", hairHi: "#ffe08c",
        cloth: "#8a2329", clothHi: "#c5333a", clothLo: "#57111a",
        armorHi: "#d5d9e0", armor: "#979ea9", armorLo: "#565c68",
        trim: "#e3b23c", trimLo: "#a8741c",
        eye: "#3f8fe0", cape: "#a8242c", capeLo: "#6b141c",
        arm: { up: ["#c5333a", "#8a2329", "#57111a"], fore: ["#d5d9e0", "#979ea9", "#565c68"], upW: [4, 3.4], foreW: [3.4, 2.9] }
      };
    }
    if (d.id === "ranger") {
      return {
        skin: "#f0c49b", skinShade: "#c1855f",
        hair: "#985427", hairHi: "#c47b3c",
        cloth: "#3b6341", clothHi: "#679d65", clothLo: "#22382a",
        armorHi: "#b39b70", armor: "#74603f", armorLo: "#3a2c1a",
        trim: "#dbe9b4", trimLo: "#6e7f45",
        eye: "#6fe0a0", cape: "#2d5236", capeLo: "#152a1a",
        arm: { up: ["#5c9a4e", "#3f7038", "#25472a"], fore: ["#a9713f", "#7a4f2c", "#452a16"], upW: [3.6, 3], foreW: [3, 2.6] }
      };
    }
    return {
      skin: "#f3cfae", skinShade: "#c99074",
      hair: "#8f84b4", hairHi: "#cfc6ec",
      cloth: "#5b3f96", clothHi: "#9169d2", clothLo: "#2c2050",
      armorHi: "#c3adeb", armor: "#7a5fb0", armorLo: "#3d2c63",
      trim: "#e9d08c", trimLo: "#8a6a2f",
      eye: "#9fe8ff", cape: "#3c2a68", capeLo: "#1d1338",
      arm: { up: ["#8a48c8", "#6a35a6", "#3f1f70"], fore: ["#8a48c8", "#6a35a6", "#3f1f70"], upW: [4.4, 4.6], foreW: [4.6, 5.2] }
    };
  }

  function heroCape(ctx, P, t, phase, moving, surge) {
    surge = surge || 0;
    var sway = Math.sin(t * 2.4 + phase) * 3.2 + (moving ? 5.2 : 0) + surge * 4.2;
    var lift = Math.max(0, surge) * 5 + (moving ? 1.4 : 0);
    var flutter = Math.sin(t * 3.4 + phase * 1.7) * 1.5 + (moving ? Math.sin(t * 9.5 + phase) * 1.3 : 0);

    // 内衬：比外摆低半拍，翻出来的暗面让披风有厚度
    ctx.beginPath();
    ctx.moveTo(-10.4, -55);
    ctx.quadraticCurveTo(-19.5 - sway * 0.5, -34, -23.8 - sway, -9.5 - lift);
    ctx.quadraticCurveTo(-21 - sway * 0.99, -4.4 - lift + flutter, -17.8 - sway * 0.94, -6.6 - lift);
    ctx.quadraticCurveTo(-15.8 - sway * 0.9, -3.6 - lift * 0.7, -13.2 - sway * 0.85, -7.4 - lift);
    ctx.quadraticCurveTo(-16 - sway * 0.6, -30, -7.2, -53);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -23, -56, -10, -4, mix(P.capeLo, "#3a2030", 0.35), mix(P.capeLo, "#1a1018", 0.35), "#080609", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.2, "rgba(10,7,16,0.9)");
    ctx.stroke();

    // 外层
    ctx.beginPath();
    ctx.moveTo(1.2, -65.2);
    ctx.quadraticCurveTo(-3.6, -66.6, -8.4, -63.6);
    ctx.quadraticCurveTo(-13 - sway * 0.2, -51, -17.2 - sway * 0.45, -34);
    ctx.quadraticCurveTo(-21 - sway * 0.8, -20, -22.6 - sway, -7.6 - lift);
    ctx.quadraticCurveTo(-20.2 - sway * 0.98, -4.4 - lift + flutter, -17.6 - sway * 0.94, -6.6 - lift);
    ctx.quadraticCurveTo(-15.4 - sway * 0.9, -4 - lift * 0.7, -12.8 - sway * 0.85, -7 - lift);
    ctx.quadraticCurveTo(-11 - sway * 0.6, -22, -8.2 - sway * 0.25, -38);
    ctx.quadraticCurveTo(-5.6, -52, -2.2, -60.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -23, -65, 2, -3, mix(P.cape, "#ffffff", 0.15), P.cape, P.capeLo, 0.26, 0.7);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();

    // 布褶压在披风内部
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgba(mix(P.cape, "#ffffff", 0.3), 0.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.4, -61);
    ctx.quadraticCurveTo(-11.4 - sway * 0.3, -42, -15.4 - sway * 0.62, -12 - lift);
    ctx.moveTo(-3.6, -57);
    ctx.quadraticCurveTo(-6.4, -38, -8.4 - sway * 0.3, -14 - lift);
    ctx.stroke();
    ctx.strokeStyle = rgba(P.capeLo, 0.75);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-9.6, -60);
    ctx.quadraticCurveTo(-14.6 - sway * 0.45, -40, -19.4 - sway * 0.85, -11 - lift);
    ctx.moveTo(-5.4, -54);
    ctx.quadraticCurveTo(-8.4, -32, -11.2 - sway * 0.5, -10 - lift);
    ctx.stroke();
    ctx.restore();

    // 金边下摆
    ctx.strokeStyle = rgba(P.trim, 0.62);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-22.4 - sway, -8.2 - lift);
    ctx.quadraticCurveTo(-20.2 - sway * 0.98, -5.2 - lift + flutter, -17.6 - sway * 0.94, -7.3 - lift);
    ctx.quadraticCurveTo(-15.4 - sway * 0.9, -4.8 - lift * 0.7, -12.9 - sway * 0.85, -7.6 - lift);
    ctx.stroke();

    // 肩扣与披风领
    ctx.beginPath();
    ctx.moveTo(0.8, -65.4);
    ctx.quadraticCurveTo(-4.4, -67, -9, -63.8);
    ctx.lineTo(-7.6, -60.4);
    ctx.quadraticCurveTo(-3.4, -63.4, 1, -62.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -9, -67, 1, -61, mix(P.cape, "#ffffff", 0.22), P.cape, P.capeLo, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.fillStyle = P.trim;
    ctx.beginPath();
    ctx.arc(-5.6, -63.4, 1.5, 0, TAU);
    ctx.fill();
    ink(ctx, 0.9, "#2a1c10");
    ctx.stroke();
  }

  function heroLeg(ctx, P, hipX, hipY, sw, back, armored) {
    var lift = Math.max(0, sw) * 3.6;
    // 站立时也留一点屈膝，腿不能是两根直棍
    var kneeX = hipX + sw * 6.2 + (back ? -1 : 1.7);
    var kneeY = hipY + 20.4 - Math.abs(sw) * 1.2 - lift * 0.4;
    var footX = hipX + sw * 10.4 + (back ? -1 : 1.6);
    var footY = -3.4 - lift;
    var hi = back ? mix(P.cloth, "#000000", 0.08) : mix(P.clothHi, P.cloth, 0.35);
    var base = back ? mix(P.cloth, "#0a0c14", 0.34) : mix(P.cloth, "#0a0c14", 0.04);
    var shade = back ? mix(P.clothLo, "#000000", 0.28) : P.clothLo;

    // 大腿：上粗下细，前缘一条受光
    limb(ctx, hipX, hipY + 1.2, kneeX, kneeY, 5.5, 4.2, hi, base, shade, 1.25);
    ctx.strokeStyle = rgba(mix(hi, "#ffffff", 0.4), back ? 0.14 : 0.34);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hipX + 4.2, hipY + 2.4);
    ctx.quadraticCurveTo(kneeX + 3.2, hipY + 11, kneeX + 3.4, kneeY - 0.8);
    ctx.stroke();

    // 护膝：上宽下尖的甲片，不是一颗球
    var kHi = armored ? mix(P.armor, "#ffffff", 0.2) : mix(hi, "#ffffff", 0.08);
    var kBase = armored ? P.armor : base;
    var kLo = armored ? P.armorLo : shade;
    ctx.beginPath();
    ctx.moveTo(kneeX - 2.9, kneeY - 1.8);
    ctx.quadraticCurveTo(kneeX + 0.4, kneeY - 3.8, kneeX + 3, kneeY - 1.6);
    ctx.lineTo(kneeX + 2.2, kneeY + 1.7);
    ctx.quadraticCurveTo(kneeX + 0.2, kneeY + 3, kneeX - 1.9, kneeY + 1.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, kneeX - 3, kneeY - 3, kneeX + 3, kneeY + 2, kHi, kBase, kLo, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.05, armored ? "#161726" : "#101018");
    ctx.stroke();
    if (armored) {
      ctx.strokeStyle = rgba("#fff7e0", 0.4);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(kneeX - 1.8, kneeY - 1.4);
      ctx.quadraticCurveTo(kneeX + 0.4, kneeY - 2.4, kneeX + 2, kneeY - 1.2);
      ctx.stroke();
    }

    // 小腿
    if (armored) {
      limb(ctx, kneeX, kneeY, footX, footY - 4.4, 3.7, 2.7, mix(P.armor, "#ffffff", 0.12), P.armor, P.armorLo, 1.15);
      ctx.strokeStyle = rgba(P.armorHi, 0.75);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(kneeX + 1.6, kneeY + 1.4);
      ctx.lineTo(footX + 1.7, footY - 5);
      ctx.stroke();
      ctx.strokeStyle = rgba("#1b2233", 0.5);
      ctx.beginPath();
      ctx.moveTo(kneeX - 0.4, kneeY + 1.6);
      ctx.lineTo(footX - 0.7, footY - 4.8);
      ctx.stroke();
    } else {
      limb(ctx, kneeX, kneeY, footX, footY - 4.4, 3.5, 2.6, hi, base, shade, 1.1);
      // 绑腿
      var tx0 = U.lerp(kneeX, footX, 0.34), ty0 = U.lerp(kneeY, footY, 0.34);
      var tx1 = U.lerp(kneeX, footX, 0.58), ty1 = U.lerp(kneeY, footY, 0.58);
      ctx.strokeStyle = rgba(P.clothLo, 0.8);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(tx0 - 2.6, ty0);
      ctx.lineTo(tx0 + 2.9, ty0 + 0.6);
      ctx.moveTo(tx1 - 2.4, ty1);
      ctx.lineTo(tx1 + 2.7, ty1 + 0.6);
      ctx.stroke();
    }

    // 靴：后跟 / 前掌 / 金属包头
    var bootHi = armored ? mix(P.armorLo, "#8fa2c4", 0.45) : mix(P.armor, "#d8c096", 0.28);
    var bootBase = armored ? P.armorLo : P.armor;
    var bootLo = armored ? "#1b1a2a" : mix(P.armorLo, "#2a1d12", 0.2);
    ctx.beginPath();
    ctx.moveTo(footX - 4.4, footY - 6.4);
    ctx.lineTo(footX + 2.9, footY - 6);
    ctx.quadraticCurveTo(footX + 4, footY - 4, footX + 5.8, footY - 3.1);
    ctx.quadraticCurveTo(footX + 8.4, footY - 2.5, footX + 8.6, footY - 0.9);
    ctx.quadraticCurveTo(footX + 8.6, footY + 0.55, footX + 7, footY + 0.65);
    ctx.lineTo(footX - 4.9, footY + 0.65);
    ctx.quadraticCurveTo(footX - 6, footY - 0.5, footX - 5.2, footY - 2.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, footX - 4.6, footY - 6.6, footX + 8.4, footY + 0.7, bootHi, bootBase, bootLo, 0.26, 0.7);
    ctx.fill();
    ink(ctx, 1.25);
    ctx.stroke();

    // 鞋底
    ctx.beginPath();
    ctx.moveTo(footX - 4.9, footY + 0.1);
    ctx.quadraticCurveTo(footX + 2, footY + 1.35, footX + 8.4, footY + 0.1);
    ctx.lineTo(footX + 7.9, footY + 0.7);
    ctx.lineTo(footX - 4.7, footY + 0.7);
    ctx.closePath();
    ctx.fillStyle = "rgba(14,10,18,0.85)";
    ctx.fill();

    // 靴口与绑带
    ctx.strokeStyle = rgba(armored ? mix(P.armor, "#ffffff", 0.25) : bootLo, 0.9);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(footX - 4, footY - 5.2);
    ctx.quadraticCurveTo(footX + 1.4, footY - 4.3, footX + 3.8, footY - 4);
    ctx.stroke();
    ctx.strokeStyle = rgba(armored ? P.trim : mix(P.trim, "#8a6a3a", 0.5), 0.7);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(footX + 0.4, footY - 5.3);
    ctx.lineTo(footX + 1, footY - 4);
    ctx.stroke();

    if (armored) {
      // 金属包头
      ctx.beginPath();
      ctx.moveTo(footX + 4.8, footY - 3.3);
      ctx.quadraticCurveTo(footX + 8.4, footY - 2.8, footX + 8.6, footY - 0.9);
      ctx.quadraticCurveTo(footX + 8.6, footY + 0.4, footX + 7.1, footY + 0.45);
      ctx.lineTo(footX + 4.6, footY + 0.1);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, footX + 4.6, footY - 3.4, footX + 8.8, footY + 0.5, mix(P.armor, "#ffffff", 0.18), P.armor, P.armorLo, 0.3, 0.72);
      ctx.fill();
      ink(ctx, 1, "#1a1926");
      ctx.stroke();
    }
  }

  function heroRobe(ctx, P, t, moving) {
    var sway = Math.sin(t * 3.1 + 1) * 1.9 + (moving ? 3.2 : 0);
    var flutter = Math.sin(t * 8.6 + 0.4) * (moving ? 1.5 : 0.4);
    var hemY = -1.6;

    // 内衬：从下摆翻出来的一圈暗面
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.quadraticCurveTo(-17, -18, -20.4 - sway, hemY + 0.6);
    ctx.quadraticCurveTo(-12 - sway * 0.6, hemY + 2.2, -4, hemY + 0.4);
    ctx.quadraticCurveTo(6 + sway * 0.4, hemY + 2, 15 + sway * 0.8, hemY + 0.8);
    ctx.quadraticCurveTo(13, -16, 9, -34);
    ctx.closePath();
    ctx.fillStyle = mix(P.clothLo, "#100a18", 0.45);
    ctx.fill();

    // 外层
    ctx.beginPath();
    ctx.moveTo(-8.6, -46.6);
    ctx.quadraticCurveTo(-13.6, -30, -19 - sway, hemY + 0.2);
    ctx.quadraticCurveTo(-14.4 - sway * 0.8, hemY - 1.4 + flutter, -9.4 - sway * 0.5, hemY + 0.1);
    ctx.quadraticCurveTo(-4.6, hemY - 1.1, 0.4, hemY + 0.3);
    ctx.quadraticCurveTo(6.4, hemY - 1.3 - flutter, 11.4 + sway * 0.4, hemY + 0.1);
    ctx.quadraticCurveTo(14.6 + sway * 0.7, hemY - 1.6, 18.4 + sway, hemY + 0.6);
    ctx.quadraticCurveTo(14.2, -28, 8.8, -46.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -19, -46, 18, 1, P.clothHi, P.cloth, P.clothLo, 0.24, 0.7);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    ctx.save();
    ctx.clip();
    // 中缝
    ctx.strokeStyle = rgba(P.clothLo, 0.85);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-0.4, -40);
    ctx.quadraticCurveTo(-1.4 + sway * 0.15, -20, -0.8 + sway * 0.3, 0);
    ctx.stroke();
    // 受光褶
    ctx.strokeStyle = rgba(mix(P.clothHi, "#ffffff", 0.25), 0.3);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.2, -40);
    ctx.quadraticCurveTo(6.4, -22, 5.8 + sway * 0.35, -1);
    ctx.moveTo(-5.2, -38);
    ctx.quadraticCurveTo(-8.4, -20, -9 - sway * 0.4, -1.4);
    ctx.stroke();
    // 暗褶
    ctx.strokeStyle = rgba(P.clothLo, 0.7);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(8.4, -36);
    ctx.quadraticCurveTo(11.4, -18, 12.6 + sway * 0.5, -1.6);
    ctx.moveTo(-9, -34);
    ctx.quadraticCurveTo(-13.4, -16, -14.6 - sway * 0.6, -1.2);
    ctx.stroke();
    ctx.restore();

    // 下摆金边 + 内侧描金
    ctx.strokeStyle = rgba(P.trim, 0.85);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18.6 - sway, hemY + 0.2);
    ctx.quadraticCurveTo(-14.4 - sway * 0.8, hemY - 1.4 + flutter, -9.4 - sway * 0.5, hemY + 0.1);
    ctx.quadraticCurveTo(-4.6, hemY - 1.1, 0.4, hemY + 0.3);
    ctx.quadraticCurveTo(6.4, hemY - 1.3 - flutter, 11.4 + sway * 0.4, hemY + 0.1);
    ctx.stroke();
    ctx.strokeStyle = rgba(P.trim, 0.32);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-17.4 - sway, -5.6);
    ctx.quadraticCurveTo(-6, -10.4, 0.2, -7.4);
    ctx.quadraticCurveTo(7.2, -10.8, 16.6 + sway * 0.6, -5.2);
    ctx.stroke();
  }

  function heroTorso(ctx, P, d) {
    // 躯干底：收腰、胸廓略前挺
    ctx.beginPath();
    ctx.moveTo(-8.4, -43.6);
    ctx.quadraticCurveTo(-10.8, -50, -10.2, -56.4);
    ctx.quadraticCurveTo(-9.6, -62.6, -6.2, -65.2);
    ctx.quadraticCurveTo(0, -67.2, 6.4, -65);
    ctx.quadraticCurveTo(9.8, -62.4, 10.2, -56.2);
    ctx.quadraticCurveTo(10.6, -49.6, 8.4, -43.6);
    ctx.quadraticCurveTo(0, -40.4, -8.4, -43.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -10, -66, 10, -41, P.clothHi, P.cloth, P.clothLo, 0.24, 0.66);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();

    if (d.id === "vanguard") {
      // 胸甲：斜面高光 + 中脊 + 腹甲
      ctx.beginPath();
      ctx.moveTo(-8.2, -62.2);
      ctx.quadraticCurveTo(-9.8, -55.4, -7.8, -49.8);
      ctx.quadraticCurveTo(0, -46.2, 7.8, -50);
      ctx.quadraticCurveTo(9.8, -55.6, 8.2, -62.4);
      ctx.quadraticCurveTo(0, -65.4, -8.2, -62.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -65, 0, -47, mix(P.armorHi, "#ffffff", 0.08), P.armor, P.armorLo, 0.24, 0.8);
      ctx.fill();
      ink(ctx, 1.25, "#141522");
      ctx.stroke();

      // 左胸受光面：只在斜面上提亮，避免整块胸甲发白
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-8.0, -62.2);
      ctx.quadraticCurveTo(-9.7, -55.4, -7.7, -49.9);
      ctx.quadraticCurveTo(-3.8, -48.2, -1.6, -49.4);
      ctx.quadraticCurveTo(-4.6, -56.0, -4.2, -62.6);
      ctx.quadraticCurveTo(-6.2, -63.2, -8.0, -62.2);
      ctx.closePath();
      ctx.fillStyle = "rgba(255,253,244,0.28)";
      ctx.fill();
      ctx.restore();

      // 胸口交界与中脊
      ctx.strokeStyle = rgba(P.armorLo, 0.9);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0.4, -63.6);
      ctx.quadraticCurveTo(0, -56, 0.4, -47.4);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.armorHi, 0.55);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(1.8, -61.8);
      ctx.quadraticCurveTo(1.4, -56, 1.8, -49.4);
      ctx.stroke();
      // 锁骨斜面高光
      ctx.strokeStyle = "rgba(255,250,236,0.32)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-7.2, -61.8);
      ctx.quadraticCurveTo(0, -64.6, 7.2, -62);
      ctx.stroke();

      // 护颈：把脖子和胸甲之间的空档收住
      ctx.beginPath();
      ctx.moveTo(-5.4, -65.6);
      ctx.quadraticCurveTo(0, -63.0, 5.4, -65.6);
      ctx.lineTo(4.9, -63.4);
      ctx.quadraticCurveTo(0, -61.0, -4.9, -63.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -66, 0, -61, P.armor, P.armorLo, mix(P.armorLo, "#000000", 0.35), 0.3, 0.75);
      ctx.fill();
      ink(ctx, 1.05, "#171724");
      ctx.stroke();
      ctx.strokeStyle = rgba(P.trim, 0.55);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-4.8, -63.6);
      ctx.quadraticCurveTo(0, -61.4, 4.8, -63.6);
      ctx.stroke();
      // 胸下暗面
      ctx.fillStyle = rgba(P.armorLo, 0.35);
      ctx.beginPath();
      ctx.moveTo(-6.8, -51.2);
      ctx.quadraticCurveTo(0, -48.4, 6.9, -51.4);
      ctx.quadraticCurveTo(0, -52.6, -6.8, -51.2);
      ctx.fill();
      // 腹甲
      ctx.beginPath();
      ctx.moveTo(-6.6, -49.6);
      ctx.quadraticCurveTo(0, -46.6, 6.6, -49.8);
      ctx.lineTo(6.1, -47.1);
      ctx.quadraticCurveTo(0, -44.2, -6.1, -47.3);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -6, -50, 6, -44, P.armor, P.armor, P.armorLo, 0.4, 0.75);
      ctx.fill();
      ink(ctx, 1, "#161726");
      ctx.stroke();
      // 铆钉
      ctx.fillStyle = P.trim;
      ctx.beginPath();
      ctx.arc(-6.2, -60.6, 0.9, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(6.4, -60.8, 0.9, 0, TAU);
      ctx.fill();
    } else if (d.id === "ranger") {
      // 皮甲背心
      ctx.beginPath();
      ctx.moveTo(-8, -63);
      ctx.lineTo(-2.8, -59.4);
      ctx.lineTo(0, -57.2);
      ctx.lineTo(2.8, -59.4);
      ctx.lineTo(8, -63);
      ctx.quadraticCurveTo(9.6, -54, 7.6, -46.4);
      ctx.quadraticCurveTo(0, -43.4, -7.6, -46.4);
      ctx.quadraticCurveTo(-9.6, -54, -8, -63);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -63, 8, -44, P.armorHi, P.armor, P.armorLo, 0.26, 0.7);
      ctx.fill();
      ink(ctx, 1.3, "#1c150e");
      ctx.stroke();
      // 敞开前襟
      ctx.strokeStyle = rgba(P.armorLo, 0.9);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.8, -59.4);
      ctx.lineTo(-1.8, -49);
      ctx.moveTo(2.8, -59.4);
      ctx.lineTo(2.2, -49);
      ctx.stroke();
      // 缝线
      ctx.save();
      ctx.setLineDash([1.6, 1.8]);
      ctx.strokeStyle = rgba(P.trim, 0.5);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-7.4, -62);
      ctx.quadraticCurveTo(-8.8, -54, -7, -47);
      ctx.moveTo(7.4, -62);
      ctx.quadraticCurveTo(8.8, -54, 7, -47);
      ctx.stroke();
      ctx.restore();
      // 斜挎带
      ctx.beginPath();
      ctx.moveTo(-7.4, -62.6);
      ctx.lineTo(6.2, -49.2);
      ctx.lineTo(7.6, -51.2);
      ctx.lineTo(-6.2, -64);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -7, -64, 8, -49, "#6a4a2e", "#3e2a1a", "#1c120a", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.1, "#180f0a");
      ctx.stroke();
      ctx.fillStyle = P.trim;
      ctx.fillRect(0.6, -56.2, 2.6, 2.2);
      // 立领
      ctx.beginPath();
      ctx.moveTo(-7.2, -64.6);
      ctx.quadraticCurveTo(0, -67.8, 7.2, -64.6);
      ctx.lineTo(6, -62.6);
      ctx.quadraticCurveTo(0, -65.2, -6, -62.6);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -7, -68, 7, -62, P.clothHi, P.cloth, P.clothLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.1);
      ctx.stroke();
    } else {
      // 法师交叠衣襟
      ctx.beginPath();
      ctx.moveTo(-8.6, -64.2);
      ctx.quadraticCurveTo(-2.4, -58.4, 1.2, -45.2);
      ctx.lineTo(8.4, -44.6);
      ctx.lineTo(8.8, -63.4);
      ctx.quadraticCurveTo(2, -66.6, -8.6, -64.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -66, 9, -44, mix(P.clothHi, "#ffffff", 0.12), P.clothHi, P.cloth, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.25);
      ctx.stroke();
      // 上层衣襟
      ctx.beginPath();
      ctx.moveTo(-8.4, -64.4);
      ctx.quadraticCurveTo(-2, -57, 0.2, -44.8);
      ctx.quadraticCurveTo(-4.6, -43.8, -8.2, -46.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -64, 0, -44, P.clothHi, P.cloth, P.clothLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.15);
      ctx.stroke();
      // 领缘金线
      ctx.strokeStyle = rgba(P.trim, 0.9);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-7.6, -63.4);
      ctx.quadraticCurveTo(-1.8, -57.6, 0.4, -46.4);
      ctx.stroke();
      // 喉部宝石
      ctx.beginPath();
      ctx.moveTo(0.8, -62.6);
      ctx.lineTo(2.4, -60.9);
      ctx.lineTo(0.8, -59.2);
      ctx.lineTo(-0.8, -60.9);
      ctx.closePath();
      ctx.fillStyle = P.trim;
      ctx.fill();
      ctx.strokeStyle = rgba(P.eye, 0.9);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // 袍身褶皱
      ctx.strokeStyle = rgba(P.clothLo, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4.6, -59);
      ctx.quadraticCurveTo(6.2, -52, 5.4, -46);
      ctx.moveTo(-5.4, -58);
      ctx.quadraticCurveTo(-6.4, -51, -5.6, -46.1);
      ctx.stroke();
    }

    // 腰带：比躯干略宽，压住衣摆
    ctx.beginPath();
    ctx.moveTo(-8.8, -46.2);
    ctx.quadraticCurveTo(0, -44.8, 8.8, -46.2);
    ctx.lineTo(8.5, -42.4);
    ctx.quadraticCurveTo(0, -41, -8.5, -42.4);
    ctx.closePath();
    var beltHi = d.id === "mage" ? mix(P.trimLo, "#ffffff", 0.25) : "#6a4a2e";
    var belt = d.id === "mage" ? P.trimLo : "#3a2818";
    ctx.fillStyle = cel(ctx, -9, -46, 9, -41, beltHi, belt, "#1a1008", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.2, "#160e08");
    ctx.stroke();
    // 带扣
    ctx.beginPath();
    ctx.moveTo(0.4, -45.6);
    ctx.lineTo(4.2, -45.6);
    ctx.lineTo(4.2, -42.6);
    ctx.lineTo(0.4, -42.6);
    ctx.closePath();
    ctx.fillStyle = P.trim;
    ctx.fill();
    ctx.strokeStyle = "#5a4018";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = d.id === "mage" ? P.eye : "#2a2018";
    ctx.fillRect(1.9, -45, 0.9, 1.8);

    // 垂下的腰带尾
    if (d.id !== "vanguard") {
      ctx.beginPath();
      ctx.moveTo(-7.8, -43.4);
      ctx.quadraticCurveTo(-9.6, -40, -8.8, -35.4);
      ctx.lineTo(-6.8, -36);
      ctx.quadraticCurveTo(-7.2, -40, -6.2, -43.2);
      ctx.closePath();
      ctx.fillStyle = d.id === "mage" ? P.clothLo : "#4a3420";
      ctx.fill();
      ink(ctx, 1, "#1a1008");
      ctx.stroke();
    }

    // 先锋腿甲垂片
    if (d.id === "vanguard") {
      for (var ts = 0; ts < 2; ts++) {
        var tx = ts === 0 ? -5.4 : 2.6;
        ctx.beginPath();
        ctx.moveTo(tx, -42.8);
        ctx.lineTo(tx + 4.6, -42.6);
        ctx.lineTo(tx + 4.1, -37.4);
        ctx.quadraticCurveTo(tx + 2.2, -36.2, tx + 0.4, -37.6);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, tx, -43, tx + 5, -37, P.armorHi, P.armor, P.armorLo, 0.3, 0.72);
        ctx.fill();
        ink(ctx, 1.05, "#161726");
        ctx.stroke();
        ctx.strokeStyle = rgba(P.trim, 0.55);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(tx + 0.6, -41.8);
        ctx.lineTo(tx + 4, -41.6);
        ctx.stroke();
      }
    }

    // 颈部环境影
    ctx.fillStyle = "rgba(12,7,20,0.35)";
    ctx.beginPath();
    ctx.ellipse(0.6, -65.1, 5.2, 2.2, 0.02, 0, TAU);
    ctx.fill();
  }

  function heroPauldron(ctx, P, x, y, side, far, kind) {
    var o = function (dx) { return x + dx * side; };

    if (kind === "ranger") {
      // 皮革肩甲：两层裁片 + 缝线，别做成金属圆壳
      var lHi = far ? mix(P.armorHi, "#000000", 0.3) : P.armorHi;
      var lBase = far ? mix(P.armor, "#000000", 0.34) : P.armor;
      var lLo = far ? mix(P.armorLo, "#000000", 0.3) : P.armorLo;
      ctx.beginPath();
      ctx.moveTo(o(-5.4), y - 2.2);
      ctx.quadraticCurveTo(o(0.2), y - 6.4, o(5.4), y - 2.4);
      ctx.quadraticCurveTo(o(6.0), y + 1.4, o(3.0), y + 3.2);
      ctx.quadraticCurveTo(o(-2.6), y + 4.0, o(-5.5), y + 1.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, x - 6, y - 6, x + 6, y + 4, lHi, lBase, lLo, 0.34, 0.76);
      ctx.fill();
      ink(ctx, 1.05, "#1c140c");
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o(-5.0), y + 1.2);
      ctx.quadraticCurveTo(o(0.4), y + 5.2, o(5.2), y + 1.2);
      ctx.quadraticCurveTo(o(2.2), y + 6.0, o(-4.6), y + 3.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, x - 5, y + 1, x + 5, y + 6, lBase, mix(lBase, lLo, 0.5), lLo, 0.3, 0.72);
      ctx.fill();
      ink(ctx, 0.9, "#1c140c");
      ctx.stroke();
      if (!far) {
        ctx.strokeStyle = "rgba(255,240,206,0.35)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(o(-4.0), y - 2.4);
        ctx.quadraticCurveTo(o(0.2), y - 5.0, o(4.2), y - 2.6);
        ctx.stroke();
      }
      ctx.save();
      ctx.setLineDash([1.2, 1.4]);
      ctx.strokeStyle = rgba(P.trim, far ? 0.22 : 0.5);
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(o(-4.4), y + 2.2);
      ctx.quadraticCurveTo(o(0.4), y + 5.4, o(4.6), y + 2.2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = far ? mix(P.trim, "#000000", 0.35) : P.trim;
      ctx.beginPath();
      ctx.arc(o(-3.6), y - 1.2, 0.65, 0, TAU);
      ctx.fill();
      return;
    }

    // 先锋：金属肩甲，主甲片 + 下层护片，金边只留一条细线
    var hi = far ? mix(P.armor, "#000000", 0.22) : mix(P.armorHi, "#ffffff", 0.08);
    var base = far ? mix(P.armor, "#000000", 0.38) : P.armor;
    var lo = far ? mix(P.armorLo, "#000000", 0.3) : P.armorLo;
    ctx.beginPath();
    ctx.moveTo(o(-5.6), y - 0.2);
    ctx.quadraticCurveTo(o(-4.8), y - 4.6, o(0.2), y - 4.8);
    ctx.quadraticCurveTo(o(5.0), y - 4.4, o(5.6), y - 0.4);
    ctx.quadraticCurveTo(o(3.0), y + 2.2, o(-2.6), y + 2.6);
    ctx.quadraticCurveTo(o(-5.2), y + 2.2, o(-5.6), y - 0.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, x - 6, y - 5, x + 6, y + 2, hi, base, lo, 0.28, 0.78);
    ctx.fill();
    ink(ctx, 1.15, "#141522");
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o(-5.3), y + 0.8);
    ctx.quadraticCurveTo(o(0.4), y + 5.8, o(5.4), y + 0.8);
    ctx.quadraticCurveTo(o(1.6), y + 6.8, o(-5.0), y + 3.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, x - 6, y + 1, x + 6, y + 7, base, mix(base, lo, 0.55), lo, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.0, "#141522");
    ctx.stroke();
    // 甲片接缝
    ctx.strokeStyle = "rgba(14,18,30,0.82)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(o(-5.3), y + 0.7);
    ctx.quadraticCurveTo(o(0.4), y + 3.4, o(5.3), y + 0.7);
    ctx.stroke();
    // 金边只留在下层护片下缘
    ctx.strokeStyle = rgba(P.trim, far ? 0.2 : 0.55);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(o(-4.8), y + 3.4);
    ctx.quadraticCurveTo(o(0.6), y + 6.2, o(4.9), y + 3.2);
    ctx.stroke();
    if (!far) {
      // 折面高光 + 铆钉
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(o(-1.2), y - 4.4);
      ctx.quadraticCurveTo(o(0.2), y - 1.6, o(1.5), y + 1.6);
      ctx.stroke();
      ctx.fillStyle = P.trim;
      ctx.beginPath();
      ctx.arc(o(-3.8), y - 1.8, 0.6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,250,240,0.4)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(o(-4.4), y - 0.6);
      ctx.quadraticCurveTo(o(-1.6), y - 3.4, o(2.6), y - 2.4);
      ctx.stroke();
    }
  }

  function heroHead(ctx, P, d, t, phase) {
    var faceInk = mix(P.skinShade, "#1c0f18", 0.62);
    var hairLo = mix(P.hair, "#120c1a", 0.5);

    // 脖子：短、略前倾，喉下压暗
    ctx.beginPath();
    ctx.moveTo(-2.6, -69.2);
    ctx.lineTo(3.4, -69.2);
    ctx.quadraticCurveTo(3.0, -66.2, 3.6, -64.4);
    ctx.lineTo(-2.4, -64.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -3, -69, 4, -64, P.skin, P.skinShade, mix(P.skinShade, "#1a0e18", 0.28), 0.3, 0.8);
    ctx.fill();
    ink(ctx, 1.05, faceInk);
    ctx.stroke();
    ctx.fillStyle = "rgba(40,18,24,0.2)";
    ctx.beginPath();
    ctx.ellipse(0.4, -68.8, 3.0, 1.1, 0.02, 0, Math.PI);
    ctx.fill();

    // 后发 / 兜帽后片
    if (d.id === "vanguard") {
      ctx.beginPath();
      ctx.moveTo(-5.8, -80.2);
      ctx.quadraticCurveTo(-8.8, -87.6, 0.6, -88.8);
      ctx.quadraticCurveTo(8.6, -87.0, 7.7, -79.2);
      ctx.quadraticCurveTo(3.8, -81.6, 1.2, -80.8);
      ctx.quadraticCurveTo(-2.4, -79.8, -5.8, -80.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -88, 9, -78, P.hairHi, P.hair, hairLo, 0.28, 0.7);
      ctx.fill();
      ink(ctx, 1.15, "#120e18");
      ctx.stroke();
    } else {
      // 兜帽后片：把头的后半圈包住
      ctx.beginPath();
      ctx.moveTo(-6.8, -67.4);
      ctx.quadraticCurveTo(-12.4, -83.0, -0.6, -88.9);
      ctx.quadraticCurveTo(10.8, -87.2, 10.8, -72.4);
      ctx.quadraticCurveTo(7.2, -80.2, 1.6, -82.2);
      ctx.quadraticCurveTo(-4.0, -83.8, -6.8, -67.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -12, -88, 11, -68, P.clothHi, P.cloth, P.clothLo, 0.26, 0.72);
      ctx.fill();
      ink(ctx, 1.2, "#161220");
      ctx.stroke();

      // 马尾：从兜帽后下方垂到肩后
      ctx.beginPath();
      if (d.id === "ranger") {
        ctx.moveTo(-5.2, -78.0);
        ctx.quadraticCurveTo(-13.2, -73.6, -14.4 - Math.sin(t * 2 + phase) * 1.8, -55.6);
        ctx.quadraticCurveTo(-9.6, -60.8, -6.4, -70.2);
      } else {
        ctx.moveTo(-5.6, -77.4);
        ctx.quadraticCurveTo(-13.4, -68.8, -12.4 - Math.sin(t * 1.8) * 1.8, -50.2);
        ctx.quadraticCurveTo(-7.2, -56.8, -4.4, -68.8);
      }
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -15, -78, -4, -50, P.hairHi, P.hair, hairLo, 0.18, 0.62);
      ctx.fill();
      ink(ctx, 1.1, "#171018");
      ctx.stroke();
      ctx.strokeStyle = rgba(mix(P.hairHi, "#ffffff", 0.25), 0.45);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      if (d.id === "ranger") {
        ctx.moveTo(-7.2, -73.6);
        ctx.quadraticCurveTo(-11.2, -68.4, -12.6 - Math.sin(t * 2 + phase) * 1.4, -58.4);
      } else {
        ctx.moveTo(-7.0, -73.0);
        ctx.quadraticCurveTo(-10.6, -65.4, -11.0 - Math.sin(t * 1.8) * 1.4, -53.2);
      }
      ctx.stroke();
      if (d.id === "mage") {
        // 发绺分隔：银发不能是一整块缎带
        ctx.strokeStyle = rgba(hairLo, 0.62);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-6.2, -70.6);
        ctx.quadraticCurveTo(-9.4, -62.0, -10.2 - Math.sin(t * 1.8) * 1.4, -52.2);
        ctx.stroke();
      }
    }

    // 脸：颧骨到下巴收窄，下颌不能藏进头发里
    ctx.beginPath();
    ctx.moveTo(-4.8, -82.8);
    ctx.quadraticCurveTo(-6.3, -79.4, -5.6, -75.6);
    ctx.quadraticCurveTo(-4.9, -71.8, -1.2, -69.6);
    ctx.quadraticCurveTo(3.0, -68.4, 6.6, -71.0);
    ctx.quadraticCurveTo(8.6, -73.2, 8.8, -76.8);
    ctx.quadraticCurveTo(8.9, -81.0, 7.0, -82.8);
    ctx.quadraticCurveTo(1.0, -84.2, -4.8, -82.8);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, -83.4, 0, -68.8,
      mix(P.skin, "#fffbe8", 0.28), P.skin, mix(P.skinShade, P.skin, 0.2), 0.3, 0.8);
    ctx.fill();
    ink(ctx, 1.1, faceInk);
    ctx.stroke();

    // 面颊与下颌环境影
    ctx.fillStyle = rgba(P.skinShade, 0.16);
    ctx.beginPath();
    ctx.ellipse(-4.2, -73.0, 1.9, 2.8, -0.16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,250,235,0.1)";
    ctx.beginPath();
    ctx.ellipse(4.8, -73.4, 2.2, 1.6, 0.2, 0, TAU);
    ctx.fill();

    // 耳
    ctx.beginPath();
    ctx.ellipse(-4.0, -76.4, 1.2, 1.85, 0.12, 0, TAU);
    ctx.fillStyle = P.skinShade;
    ctx.fill();
    ink(ctx, 0.8, faceInk);
    ctx.stroke();
    ctx.strokeStyle = rgba(P.skinShade, 0.85);
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.arc(-4.1, -76.4, 0.68, -1.15, 1.15);
    ctx.stroke();

    // 远眼：窄眼裂，不画成小黑洞
    ctx.beginPath();
    ctx.moveTo(-2.6, -78.0);
    ctx.quadraticCurveTo(-1.7, -79.3, -0.3, -78.9);
    ctx.quadraticCurveTo(0.6, -78.5, 0.4, -77.9);
    ctx.quadraticCurveTo(-0.9, -77.4, -2.6, -78.0);
    ctx.closePath();
    ctx.fillStyle = "#302438";
    ctx.fill();
    ctx.strokeStyle = rgba(P.eye, 0.9);
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-1.7, -78.3);
    ctx.quadraticCurveTo(-0.9, -78.7, -0.2, -78.3);
    ctx.stroke();
    ctx.strokeStyle = "#241a28";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.6, -78.0);
    ctx.quadraticCurveTo(-1.7, -79.3, -0.3, -78.9);
    ctx.stroke();

    // 近眼：小一号的杏眼，虹膜占主体，眼白只留两侧
    ctx.beginPath();
    ctx.moveTo(3.0, -78.4);
    ctx.quadraticCurveTo(5.1, -80.2, 7.5, -78.5);
    ctx.quadraticCurveTo(8.3, -78.0, 7.9, -77.6);
    ctx.quadraticCurveTo(5.9, -76.3, 4.2, -77.0);
    ctx.quadraticCurveTo(3.2, -77.5, 3.0, -78.4);
    ctx.closePath();
    ctx.fillStyle = "#f7ece4";
    ctx.fill();

    // 虹膜：上暗下亮
    ctx.beginPath();
    ctx.ellipse(5.7, -78.0, 1.12, 1.5, 0.02, 0, TAU);
    ctx.fillStyle = mix(P.eye, "#1e2030", 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5.7, -77.4, 0.95, 0.82, 0.02, 0, TAU);
    ctx.fillStyle = rgba(mix(P.eye, "#ffffff", 0.35), 0.85);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5.7, -78.0, 0.46, 0.92, 0.02, 0, TAU);
    ctx.fillStyle = "#14101e";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(6.25, -78.75, 0.42, 0, TAU);
    ctx.fill();

    // 上眼线 + 外眼角
    ctx.strokeStyle = "#241a28";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(3.0, -78.4);
    ctx.quadraticCurveTo(5.1, -80.2, 7.5, -78.5);
    ctx.stroke();
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(7.5, -78.5);
    ctx.lineTo(8.6, -79.2);
    ctx.stroke();
    // 下眼睑
    ctx.strokeStyle = "rgba(120,72,78,0.34)";
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(4.4, -76.9);
    ctx.quadraticCurveTo(5.9, -76.2, 7.4, -77.0);
    ctx.stroke();

    // 眉：细、留出皮肤间隙
    ctx.strokeStyle = d.id === "mage" ? "#5a4f7c" : mix(P.hair, "#1a1420", 0.35);
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(3.2, -81.0);
    ctx.quadraticCurveTo(5.2, -81.9, 7.4, -80.8);
    ctx.stroke();

    // 鼻
    ctx.strokeStyle = rgba(P.skinShade, 0.5);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(7.75, -75.4);
    ctx.quadraticCurveTo(7.3, -74.9, 7.55, -74.5);
    ctx.stroke();

    // 嘴：短、暗，不要粉色高光
    ctx.strokeStyle = mix(P.skinShade, "#4a1c28", 0.6);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(4.7, -71.9);
    ctx.quadraticCurveTo(5.4, -71.5, 6.2, -71.9);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,236,220,0.32)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(5.0, -71.4);
    ctx.quadraticCurveTo(5.5, -71.2, 5.9, -71.4);
    ctx.stroke();

    // 鬓发：两缕从护具下漏出的发梢
    ctx.fillStyle = cel(ctx, -7, -83, 9, -77, P.hairHi, P.hair, hairLo, 0.3, 0.72);
    ctx.beginPath();
    ctx.moveTo(-5.2, -83.2);
    ctx.quadraticCurveTo(-6.4, -80.0, -5.2, -77.2);
    ctx.quadraticCurveTo(-4.4, -79.6, -4.4, -82.4);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 0.8, "#171018");
    ctx.stroke();
    if (d.id !== "vanguard") {
      ctx.beginPath();
      ctx.moveTo(8.2, -83.0);
      ctx.quadraticCurveTo(9.6, -80.6, 9.0, -78.2);
      ctx.quadraticCurveTo(8.2, -80.2, 7.8, -82.2);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 0.8, "#171018");
      ctx.stroke();
    }

    if (d.id === "vanguard") {
      // 头盔：穹顶压在眉骨上，后面接盔缨
      ctx.beginPath();
      ctx.moveTo(-6.5, -82.6);
      ctx.quadraticCurveTo(-7.7, -88.8, 0.6, -90.0);
      ctx.quadraticCurveTo(9.0, -88.6, 9.6, -82.8);
      ctx.quadraticCurveTo(7.8, -82.2, 5.8, -82.4);
      ctx.lineTo(-4.2, -82.4);
      ctx.quadraticCurveTo(-5.6, -82.4, -6.5, -82.6);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -1, -90, -1, -82, mix(P.armorHi, "#ffffff", 0.12), P.armor, P.armorLo, 0.3, 0.82);
      ctx.fill();
      ink(ctx, 1.25, "#171724");
      ctx.stroke();

      // 中脊
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(1.0, -89.7);
      ctx.quadraticCurveTo(0.4, -86.4, 0.8, -82.8);
      ctx.stroke();
      ctx.strokeStyle = "rgba(38,44,64,0.55)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(2.2, -89.4);
      ctx.quadraticCurveTo(1.6, -86.4, 1.9, -82.9);
      ctx.stroke();

      // 眉带：贴着头盔下缘，不横切额头
      ctx.beginPath();
      ctx.moveTo(-6.4, -82.9);
      ctx.quadraticCurveTo(1.2, -84.8, 9.4, -83.0);
      ctx.lineTo(9.3, -82.0);
      ctx.quadraticCurveTo(1.2, -83.6, -6.3, -81.9);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -6, -84, 9, -82, mix(P.trim, "#ffffff", 0.3), P.trim, P.trimLo, 0.3, 0.72);
      ctx.fill();
      ink(ctx, 0.85, "#3a2a12");
      ctx.stroke();
      ctx.fillStyle = P.trim;
      ctx.beginPath();
      ctx.arc(-3.6, -83.1, 0.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(6.6, -83.4, 0.5, 0, TAU);
      ctx.fill();

      // 颊甲
      ctx.beginPath();
      ctx.moveTo(-6.3, -82.2);
      ctx.lineTo(-4.7, -82.0);
      ctx.lineTo(-5.0, -76.4);
      ctx.quadraticCurveTo(-5.7, -75.6, -6.5, -76.8);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -6.5, -82, -4.5, -76, P.armor, P.armorLo, mix(P.armorLo, "#000000", 0.3), 0.3, 0.72);
      ctx.fill();
      ink(ctx, 0.95, "#171724");
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9.1, -82.4);
      ctx.lineTo(10.0, -82.0);
      ctx.lineTo(9.5, -76.8);
      ctx.quadraticCurveTo(8.6, -76.4, 8.5, -77.8);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 8.4, -82, 10, -76, P.armor, P.armorLo, mix(P.armorLo, "#000000", 0.3), 0.3, 0.72);
      ctx.fill();
      ink(ctx, 0.95, "#171724");
      ctx.stroke();

      // 盔缨：三片羽状，随呼吸轻摆
      var sway = Math.sin(t * 2 + phase) * 2;
      for (var f = 0; f < 3; f++) {
        ctx.beginPath();
        ctx.moveTo(-3.6, -88.2 - f * 0.5);
        ctx.quadraticCurveTo(-13 - f * 2, -92 + f * 2.6 + sway, -19.5 - f * 2.4, -80.5 + f * 3.6 + sway * 0.5);
        ctx.quadraticCurveTo(-12.6, -84 + f * 2.8, -4.8, -86.2 - f * 0.8);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, -20, -92, -3, -80, P.clothHi, P.cloth, P.clothLo, 0.3, 0.72);
        ctx.fill();
        ink(ctx, 1.0, "#14101e");
        ctx.stroke();
      }
    } else {
      // 兜帽前缘：只压额头与两鬓，末端在太阳穴收圆，不垂成黑面罩
      ctx.beginPath();
      ctx.moveTo(-7.2, -68.2);
      ctx.quadraticCurveTo(-11.6, -81.8, -0.4, -87.7);
      ctx.quadraticCurveTo(8.2, -86.8, 9.9, -76.6);
      ctx.quadraticCurveTo(9.0, -79.2, 6.8, -80.6);
      ctx.quadraticCurveTo(3.4, -82.6, 0.2, -82.7);
      ctx.quadraticCurveTo(-4.4, -82.1, -6.3, -74.4);
      ctx.quadraticCurveTo(-6.8, -70.8, -7.2, -68.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -12, -88, 10, -68, P.clothHi, P.cloth, P.clothLo, 0.26, 0.72);
      ctx.fill();
      ink(ctx, 1.15, "#171220");
      ctx.stroke();

      // 内衬：贴脸一圈暗边，再压一道受光
      ctx.strokeStyle = rgba(P.clothLo, 0.95);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6.4, -73.6);
      ctx.quadraticCurveTo(-4.9, -81.3, 0.2, -82.5);
      ctx.quadraticCurveTo(3.4, -82.3, 6.6, -80.3);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.clothHi, 0.45);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-7.0, -73.8);
      ctx.quadraticCurveTo(-5.4, -82.0, 0.2, -83.2);
      ctx.quadraticCurveTo(3.6, -83.0, 6.8, -81.0);
      ctx.stroke();

      // 兜帽在额头上投下的影
      ctx.fillStyle = "rgba(14,8,22,0.22)";
      ctx.beginPath();
      ctx.moveTo(-4.8, -82.1);
      ctx.quadraticCurveTo(0.4, -83.0, 6.2, -81.2);
      ctx.quadraticCurveTo(1.2, -81.9, -4.8, -82.1);
      ctx.fill();

      if (d.id === "mage") {
        // 额饰：压在兜帽上，不挡眉
        ctx.beginPath();
        ctx.moveTo(1.0, -85.3);
        ctx.lineTo(2.1, -83.9);
        ctx.lineTo(1.0, -82.5);
        ctx.lineTo(-0.1, -83.9);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, -0.1, -85.3, 2.1, -82.5, mix(P.trim, "#ffffff", 0.4), P.trim, P.trimLo, 0.3, 0.72);
        ctx.fill();
        ink(ctx, 0.8, "#3a2a12");
        ctx.stroke();
        ctx.fillStyle = rgba(P.eye, 0.95);
        ctx.beginPath();
        ctx.moveTo(1.0, -84.6);
        ctx.lineTo(1.55, -83.9);
        ctx.lineTo(1.0, -83.2);
        ctx.lineTo(0.45, -83.9);
        ctx.closePath();
        ctx.fill();
      } else {
        // 兜帽扣针
        ctx.fillStyle = P.trim;
        ctx.beginPath();
        ctx.arc(-4.8, -68.9, 1.35, 0, TAU);
        ctx.fill();
        ink(ctx, 0.85, "#2a1c10");
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(-5.2, -69.3, 0.45, 0, TAU);
        ctx.fill();
      }
    }
  }

  // 原点必须是握柄中段，否则手会抓在剑格上、护手和剑首垂到腰以下
  var SWORD_GRIP = 11;

  function swordLocal(ctx, P, len, wid, glowCol) {
    var ec = glowCol || P.eye;
    ctx.save();
    ctx.translate(0, -SWORD_GRIP);
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(wid, -len * 0.8);
    ctx.lineTo(wid * 0.62, 3);
    ctx.lineTo(-wid * 0.62, 3);
    ctx.lineTo(-wid, -len * 0.8);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -wid, -len, wid, 3, "#f6fbff", "#c6d6e8", "#5d718c", 0.32, 0.7);
    ctx.fill();
    ink(ctx, 1.6, "#10101c");
    ctx.stroke();

    // 长刃压一道暗钢背：巨剑不能是一整片死白
    if (len >= 30) {
      ctx.fillStyle = "rgba(72,94,128,0.44)";
      ctx.beginPath();
      ctx.moveTo(-wid * 0.9, -len * 0.79);
      ctx.lineTo(-wid * 0.56, -len * 0.76);
      ctx.lineTo(-wid * 0.4, 2.4);
      ctx.lineTo(-wid * 0.58, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(230,245,255,0.5)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-wid * 0.66, -len * 0.74);
      ctx.lineTo(-wid * 0.46, 1.6);
      ctx.stroke();
    }

    // 刃面高光
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-wid * 0.42, -len * 0.78);
    ctx.lineTo(-wid * 0.3, -3);
    ctx.stroke();

    ctx.strokeStyle = "rgba(80,100,130,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -len + 5);
    ctx.lineTo(0, 0);
    ctx.stroke();

    // 刃口辉光（长兵器更亮）
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(ec, len >= 30 ? 0.09 : 0.05);
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(wid * 0.74, -len * 0.82);
    ctx.lineTo(wid * 0.44, 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(ec, len >= 30 ? 0.4 : 0.18);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wid * 0.74, -len * 0.82);
    ctx.lineTo(wid * 0.44, 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(ec, 0.36);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-wid * 0.5, -len * 0.8);
    ctx.lineTo(-wid * 0.34, 1);
    ctx.stroke();
    if (len >= 30) glow(ctx, 0, -len, 7, ec, 0.16);
    ctx.restore();

    // 护手
    ctx.fillStyle = cel(ctx, -wid * 1.45, 3, wid * 1.45, 8, mix(P.trim, "#fff", 0.4), P.trim, P.trimLo, 0.3, 0.7);
    ctx.beginPath();
    ctx.moveTo(-wid * 1.55, 4.4);
    ctx.quadraticCurveTo(0, 1.6, wid * 1.55, 4.4);
    ctx.lineTo(wid * 1.35, 7.4);
    ctx.quadraticCurveTo(0, 5.6, -wid * 1.35, 7.4);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1.2, "#2a1c14");
    ctx.stroke();

    // 柄
    ctx.fillStyle = "#3a2430";
    ctx.fillRect(-1.5, 7, 3, 8);
    ctx.fillStyle = P.trim;
    ctx.beginPath();
    ctx.arc(0, 16, 2, 0, TAU);
    ctx.fill();
    ink(ctx, 1, "#20140e");
    ctx.stroke();

    if (glowCol) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rgba(glowCol, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -len + 4);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 匕首：短叶刃、窄护手、缠绳柄，不能直接缩一把长剑当匕首
  function daggerLocal(ctx, P, len, wid) {
    ctx.save();
    ctx.translate(0, -SWORD_GRIP + 3.5);
    // 刃
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(wid * 1.15, -len * 0.72, wid * 0.86, -2.6);
    ctx.lineTo(0, 0.6);
    ctx.lineTo(-wid * 0.86, -2.6);
    ctx.quadraticCurveTo(-wid * 1.15, -len * 0.72, 0, -len);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -wid, -len, wid, 0.6, "#f6fbff", "#c6d6e8", "#5d718c", 0.32, 0.7);
    ctx.fill();
    ink(ctx, 1.25, "#10101c");
    ctx.stroke();
    // 中脊与刃口
    ctx.strokeStyle = "rgba(80,100,130,0.6)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, -len + 3.2);
    ctx.lineTo(0, -1.4);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-wid * 0.5, -len * 0.72);
    ctx.lineTo(-wid * 0.36, -4);
    ctx.stroke();
    // 小护手
    ctx.beginPath();
    ctx.moveTo(-wid * 1.7, 1.9);
    ctx.quadraticCurveTo(0, -0.4, wid * 1.7, 1.9);
    ctx.lineTo(wid * 1.45, 4);
    ctx.quadraticCurveTo(0, 2.2, -wid * 1.45, 4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -wid * 1.7, 1.9, wid * 1.7, 4, mix(P.trim, "#fff", 0.35), P.trim, P.trimLo, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1, "#2a1c14");
    ctx.stroke();
    // 缠绳柄：匕首柄只有一掌长，不能拖到腰带上
    ctx.fillStyle = "#3a2430";
    ctx.fillRect(-1.25, 4, 2.5, 4.6);
    ctx.strokeStyle = "rgba(210,170,120,0.5)";
    ctx.lineWidth = 0.55;
    for (var w = 0; w < 3; w++) {
      ctx.beginPath();
      ctx.moveTo(-1.2, 4.9 + w * 1.4);
      ctx.lineTo(1.2, 5.7 + w * 1.4);
      ctx.stroke();
    }
    ctx.fillStyle = P.trim;
    ctx.beginPath();
    ctx.arc(0, 9.3, 1.4, 0, TAU);
    ctx.fill();
    ink(ctx, 0.85, "#20140e");
    ctx.stroke();
    ctx.restore();
  }

  // 握拳压在握柄上：武器有明确的“被手抓住”的点，不会像从身体里长出来
  function gripFist(ctx, P, kind) {
    ctx.save();
    var gaunt = kind === "vanguard";
    var glove = kind === "ranger";
    var base = gaunt ? mix(P.armor, "#0d111c", 0.22) : glove ? "#5a4028" : mix(P.skin, "#ffffff", 0.08);
    var hi = gaunt ? mix(P.armorHi, "#ffffff", 0.12) : glove ? "#7a5834" : mix(P.skin, "#fffbe8", 0.24);
    var lo = gaunt ? mix(P.armorLo, "#000000", 0.25) : glove ? "#2a1a0c" : mix(P.skinShade, "#3a1c1e", 0.3);
    var line = gaunt ? "#151724" : glove ? "#241608" : "rgba(60,32,26,0.75)";

    // 手背压扁成握拳，不是一颗圆球
    ctx.beginPath();
    ctx.moveTo(-2.5, -1.9);
    ctx.quadraticCurveTo(0.2, -3.3, 2.8, -1.7);
    ctx.quadraticCurveTo(3.7, 0.5, 2.9, 2.6);
    ctx.quadraticCurveTo(0.4, 4.0, -2.3, 2.8);
    ctx.quadraticCurveTo(-3.5, 0.6, -2.5, -1.9);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, -3.4, 0.4, 3.6, hi, base, lo, 0.3, 0.78);
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (gaunt) {
      // 指节甲片
      ctx.strokeStyle = "rgba(255,252,238,0.4)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(0.1, 0.9, 2.2, Math.PI * 0.08, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = "rgba(20,22,36,0.6)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(0.1, 1.35, 2.0, Math.PI * 0.1, Math.PI * 0.42);
      ctx.stroke();
    } else {
      // 指缝
      ctx.strokeStyle = glove ? "rgba(255,230,190,0.32)" : "rgba(120,70,54,0.5)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(0.1, 0.8, 2.35, Math.PI * 0.08, Math.PI * 0.44);
      ctx.moveTo(-0.9, 1.7);
      ctx.quadraticCurveTo(0.4, 2.6, 1.8, 1.6);
      ctx.stroke();
    }

    // 拇指
    ctx.fillStyle = gaunt ? mix(P.armorHi, "#ffffff", 0.2) : mix(hi, "#fffbe8", glove ? 0.1 : 0.28);
    ctx.beginPath();
    ctx.ellipse(1.5, -0.9, 1.55, 1.05, -0.55, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = gaunt ? "#1a1c2a" : "rgba(38,22,18,0.45)";
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  var BOW_GRIP = 11;
  var BOW_DRAW = 20;

  function bowLocal(ctx, P, pull, glowCol) {
    pull = pull || 0;
    ctx.save();
    var tipX = -BOW_GRIP;

    // 弓臂：弓把顶在手心，两梢向身后勾；弓臂分上下两段，粗细有收分
    function limb(sign) {
      ctx.beginPath();
      ctx.moveTo(tipX, sign * 31);
      ctx.quadraticCurveTo(8, sign * 17, 2.6, sign * 9);
      ctx.quadraticCurveTo(1.2, sign * 4, 0, 0);
      ctx.strokeStyle = "#3a2418";
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.strokeStyle = cel(ctx, tipX, sign * 31, 8, 0, "#d8ab6a", "#8a5c30", "#3a2418", 0.3, 0.72);
      ctx.lineWidth = 2.0;
      ctx.stroke();
      // 弓梢缠头
      ctx.strokeStyle = "rgba(58,36,24,0.9)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tipX - 1.2, sign * 29.2);
      ctx.lineTo(tipX + 2.4, sign * 32.4);
      ctx.stroke();
    }
    limb(-1); limb(1);

    // 弓把：木胎 + 缠绳 + 箭台，手握的位置有明确的厚度
    ctx.beginPath();
    ctx.moveTo(-2.6, -9.5);
    ctx.quadraticCurveTo(4.4, -7.5, 4.8, 0);
    ctx.quadraticCurveTo(4.4, 7.5, -2.6, 9.5);
    ctx.quadraticCurveTo(-4.2, 0, -2.6, -9.5);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -4.2, -9.5, 4.8, 9.5, "#d8ab6a", "#8a5c30", "#3a2418", 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.1, "#2a1a10");
    ctx.stroke();
    ctx.strokeStyle = "rgba(46,28,16,0.85)";
    ctx.lineWidth = 1.3;
    for (var w = 0; w < 4; w++) {
      ctx.beginPath();
      ctx.moveTo(-3.6, -6 + w * 3.8);
      ctx.lineTo(3.4, -4.6 + w * 3.8);
      ctx.stroke();
    }
    // 箭台
    ctx.fillStyle = cel(ctx, 2, -8, 7, -4, P.trim, mix(P.trim, "#000", 0.2), P.trimLo, 0.3, 0.7);
    ctx.beginPath();
    ctx.moveTo(3.4, -7.4);
    ctx.lineTo(7.2, -6.2);
    ctx.lineTo(6.8, -4.6);
    ctx.lineTo(3.2, -5.4);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 0.7, "#2a1c14");
    ctx.stroke();

    // 弓弦：拉满蓄力，命中帧后回弹；搭箭点在弦上
    var stringX = tipX - pull * BOW_DRAW;
    ctx.strokeStyle = "rgba(242,238,224,0.9)";
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(tipX, -31);
    ctx.lineTo(stringX, 0);
    ctx.lineTo(tipX, 31);
    ctx.stroke();
    // 弦上缠扣
    ctx.fillStyle = "#d8c9a8";
    ctx.fillRect(stringX - 0.8, -1.5, 1.6, 3);

    // 搭箭
    if (pull > 0.02) {
      ctx.strokeStyle = "#e8dcc0";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(stringX, 0);
      ctx.lineTo(25, 0);
      ctx.stroke();
      // 箭羽
      ctx.fillStyle = "#cfd9c8";
      ctx.beginPath();
      ctx.moveTo(stringX + 1.5, 0);
      ctx.lineTo(stringX + 8, -3.4);
      ctx.lineTo(stringX + 9.5, 0);
      ctx.closePath();
      ctx.moveTo(stringX + 1.5, 0);
      ctx.lineTo(stringX + 8, 3.4);
      ctx.lineTo(stringX + 9.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(30,40,30,0.55)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
      // 箭头
      ctx.fillStyle = mix(glowCol || "#b8f5c8", "#ffffff", 0.4);
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(21.5, -4.6);
      ctx.lineTo(23.6, 0);
      ctx.lineTo(21.5, 4.6);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  function staffLocal(ctx, P, d, t, charge, glowCol) {
    charge = charge || 0;
    var base = d.id === "mage" ? "frost_wand" : "staff";
    var col = base === "frost_wand" ? "#9fe8ff" : "#ffb066";
    // 杆从手下方 34 伸到头顶：杖尾整段落在腿前，不会在腰带处凭空断掉
    ctx.strokeStyle = "#2a1a12";
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(-2.2, 2, 0, -46);
    ctx.stroke();
    ctx.strokeStyle = cel(ctx, -2.2, 34, 2.2, -46, "#b98a56", "#75502e", "#2a1a12", 0.3, 0.72);
    ctx.lineWidth = 2.9;
    ctx.stroke();
    // 木纹与缠绳
    ctx.strokeStyle = "rgba(52,30,18,0.55)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-0.6, 30);
    ctx.quadraticCurveTo(-2.6, 2, -0.8, -40);
    ctx.stroke();
    ctx.strokeStyle = "rgba(46,28,16,0.9)";
    ctx.lineWidth = 1.4;
    for (var w = 0; w < 3; w++) {
      ctx.beginPath();
      ctx.moveTo(-2.6, 6 + w * 3.4);
      ctx.lineTo(2.4, 7.6 + w * 3.4);
      ctx.stroke();
    }
    // 杖尾金属包头
    ctx.beginPath();
    ctx.moveTo(-2.7, 27);
    ctx.lineTo(2.7, 27);
    ctx.lineTo(2.1, 34.5);
    ctx.lineTo(-2.1, 34.5);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -2.7, 27, 2.7, 34.5, mix(P.trim, "#fff", 0.3), P.trim, P.trimLo, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1, "#2a1c10");
    ctx.stroke();

    // 枝杈
    var flare = 1 + charge * 0.55;
    ctx.strokeStyle = "#6a4628";
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.quadraticCurveTo(-8, -45, -4.4, -55);
    ctx.moveTo(0, -40);
    ctx.quadraticCurveTo(8, -46, 5.2, -56);
    ctx.stroke();
    ctx.strokeStyle = "rgba(201,154,94,0.55)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-0.4, -38);
    ctx.quadraticCurveTo(-7.2, -45, -4.0, -54);
    ctx.stroke();

    // 晶体底座
    ctx.fillStyle = cel(ctx, -4.6, -57, 4.6, -50, "#d8b078", "#8a5c30", "#3a2418", 0.3, 0.7);
    ctx.beginPath();
    ctx.moveTo(-4.4, -56.5);
    ctx.lineTo(4.4, -56.5);
    ctx.lineTo(3.2, -50.5);
    ctx.lineTo(-3.2, -50.5);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1, "#2a1c14");
    ctx.stroke();

    // 晶体
    var cy = -62;
    glow(ctx, 0, cy, 26 * flare, col, 0.34);
    ctx.save();
    ctx.translate(0, cy);
    ctx.rotate(Math.sin(t * 1.4) * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -6, -9, 6, 9, "#ffffff", col, mix(col, "#243a56", 0.45), 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.4, "#14202e");
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-2.4, -4.6);
    ctx.lineTo(0, -7.4);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(col, 0.45 + Math.sin(t * 3) * 0.15);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, cy, 12 + Math.sin(t * 2.4) * 1.6, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // 按最近几帧的刀刃位置画锥形拖尾：尾端细而暗，刀锋一端宽而亮
  function bladeTrail(ctx, pts, color, wide, alpha) {
    if (!pts || pts.length < 2) return;
    if (alpha == null) alpha = 1;
    if (alpha <= 0) return;
    var n = pts.length;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var i = 1; i < n; i++) {
      var q = i / (n - 1);
      var a = Math.pow(q, 1.55);
      ctx.strokeStyle = rgba(color, ((wide ? 0.07 : 0.1) + a * (wide ? 0.22 : 0.34)) * alpha);
      ctx.lineWidth = (wide ? 3.6 : 1.6) + a * (wide ? 10 : 6);
      ctx.beginPath();
      ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
      ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    // 刃口高光
    ctx.strokeStyle = rgba("#ffffff", 0.4 * alpha);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var k = 1; k < n; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.stroke();
    ctx.restore();
  }

  Art.drawHero = function (ctx, h, t) {
    var d = h.def;
    var P = heroPal(d);
    var s = (h.scale || 1) * 1.3;
    var dir = h.downed ? 1 : (h.flip || 1);
    var atkDur = h.atkAnimMax || 0.3;
    var atkActive = h.atkAnim > 0;
    var atk = atkActive ? Math.max(0, Math.min(1, 1 - h.atkAnim / atkDur)) : 0;
    var swingSide = h.swingSide || 0;
    var wb = h.weapon ? h.weapon.base : null;
    var base = typeof wb === "string" ? wb : (wb && wb.id) || "iron_sword";
    var styleKey = base === "greatsword" ? "slam" : base === "spear" ? "pierce"
      : base === "twin_daggers" ? "flurry" : base === "bow" ? "bow"
      : (base === "staff" || base === "frost_wand") ? "staff" : "slash";
    var heroSprite = G.Sprites ? G.Sprites.pick("hero_" + d.id, {
      atk: h.atkAnim > 0 ? 1 : 0, hurt: Math.min(1, (h.recoilT || 0) / 0.14)
    }) : null;
    var timing = (G.ATTACK_TIMING && G.ATTACK_TIMING[styleKey]) || { wind: 0.3, hit: 0.56 };
    var W1 = timing.wind, W2 = timing.hit;
    var windP = 0, strikeP = 0, settleP = 0, drive = 0;
    if (atkActive) {
      if (atk < W1) {
        windP = atk / Math.max(0.001, W1);
        drive = -U.easeInOut(windP);
      } else if (atk < W2) {
        strikeP = (atk - W1) / Math.max(0.001, W2 - W1);
        drive = -1 + 2 * U.easeOutCubic(strikeP);
      } else {
        settleP = (atk - W2) / Math.max(0.001, 1 - W2);
        drive = 1 - U.easeInOut(settleP);
        windP = 1; strikeP = 1;
      }
    }
    var push = Math.max(0, drive);
    var pull = Math.max(0, -drive);
    // 弓：蓄力后半段就拉满并停住，否则“满弦”只存在于命中那一瞬，画面上永远看不到拉弓
    if (base === "bow" && pull > 0) pull = Math.min(1, pull * 2.1);
    var recoil = Math.min(1, (h.recoilT || 0) / 0.14);
    var lungeAmp = base === "spear" ? 13 : base === "twin_daggers" ? 12
      : base === "greatsword" ? 7 : (base === "bow" || base === "staff" || base === "frost_wand") ? 4 : 9;
    var lunge = atkActive ? drive * lungeAmp : 0;
    var speed = Math.abs(h.vx || 0);
    var moving = speed > 20 && !h.downed;
    var wt = t * 9.5 + h.phase;
    // 行走时重心随步频起伏，脚落地那一下沉下去
    var stepBounce = moving ? -Math.abs(Math.cos(wt)) * 1.1 : 0;
    var bob = h.downed ? 0 : Math.sin(t * 2 + h.phase) * (moving ? 0.5 : 1.1) + stepBounce;

    ctx.save();
    ctx.translate(h.x + lunge * dir, h.y + bob);
    groundShadow(ctx, 0, 2, 27 * s, 7.5 * s, 0.5);

    if (h.isPlayer && !h.downed) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rgba(d.accent, 0.22);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 30 * s, 8.4 * s, 0, 0, TAU);
      ctx.stroke();
      ctx.save();
      ctx.translate(0, 2);
      ctx.scale(1, 0.28);
      runeRing(ctx, 0, 0, 33 * s, d.accent, t, 6, 0.14);
      ctx.restore();
      ctx.restore();
    }

    if (h.downed && heroSprite) {
      ctx.save();
      var downH = G.Sprites.heightFor("hero", "hero");
      // 躺倒：绕脚底转 90°，再抬起半个身宽，让侧躺的身体贴在地面上
      ctx.scale(s, s);
      if (heroSprite.frame) ctx.translate(downH * 0.45, -15);
      else ctx.translate(downH * 0.5, -downH * (heroSprite.box.w / heroSprite.box.h) * 0.5);
      ctx.rotate(-Math.PI / 2);
      if (heroSprite.frame) {
        ctx.globalAlpha *= 0.6;
        ["cape", "legb", "legf", "body", "top"].forEach(function (n) { G.Sprites.drawPart(ctx, heroSprite, n); });
      } else {
        G.Sprites.draw(ctx, heroSprite, downH, false, 0.6);
      }
      ctx.restore();
      ctx.restore();
      return;
    }

    if (h.downed) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.translate(2, -6);
      ctx.rotate(-0.42);
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.quadraticCurveTo(-16, -18, 4, -16);
      ctx.quadraticCurveTo(18, -14, 20, -2);
      ctx.quadraticCurveTo(6, 6, -20, 0);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -18, 0, 2, P.clothHi, P.cloth, P.clothLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      // 头
      celEllipse(ctx, 16, -14, 6.4, 7, mix(P.skin, "#fffbe8", 0.3), P.skin, P.skinShade, -0.2, 1.8);
      ctx.beginPath();
      ctx.arc(15.6, -15.4, 6.8, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fillStyle = P.hair;
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }

    ctx.save();
    if (h.rollT > 0) {
      var rp = 1 - h.rollT / (h.rollMax || 0.23);
      var rs = (h.rollDirX || 1) < 0 ? -1 : 1;
      ctx.translate(0, -40);
      ctx.rotate(rs * rp * TAU);
      ctx.translate(0, 40);
      ctx.scale(1, 0.9);
    }
    ctx.scale(dir * s, s);

    // 重心与躯干：蓄力后坐、命中前压、收势回正；受击时整体后仰
    var leanAmp = styleKey === "flurry" ? 0.145 : styleKey === "slam" ? 0.14
      : styleKey === "pierce" ? 0.115 : styleKey === "staff" ? 0.105 : 0.095;
    var walkLean = moving ? 0.018 + Math.sin(wt * 2) * 0.006 : 0;
    var idleLean = (!moving && !atkActive) ? Math.sin(t * 1.15 + h.phase) * 0.013 : 0;
    var bodyLean = drive * leanAmp - recoil * 0.05 + walkLean + idleLean;
    var breath = (!moving && !atkActive) ? Math.sin(t * 2 + h.phase) * 0.5 : 0;
    var bodyCrouch = pull * 3.4 - push * 1.4 - breath + (styleKey === "slam" ? push * 2.6 : 0);
    var bodySquashY = 1 + push * 0.025 - pull * 0.022 + (moving ? Math.abs(Math.sin(wt)) * 0.008 : 0);
    ctx.rotate(bodyLean);
    ctx.translate(0, bodyCrouch);
    ctx.scale(1, bodySquashY);

    // 把手部/杖头坐标从绘制空间还原到世界空间，弹道生成要用同一个落点
    function heroToWorld(lx, ly) {
      var px = lx * dir * s;
      var py = ly * s * bodySquashY + bodyCrouch;
      var c = Math.cos(bodyLean), sn = Math.sin(bodyLean);
      return [h.x + lunge * dir + px * c - py * sn, h.y + bob + px * sn + py * c];
    }

    // 职业微光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var aura = ctx.createRadialGradient(0, -44, 4, 0, -44, 56);
    aura.addColorStop(0, rgba(d.color, 0.1));
    aura.addColorStop(1, rgba(d.color, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -44, 56, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 匕首双刺的出手量：突进行程并进手臂，武器只留在手里，不能自己飞出去
    var jabA = 0, jabB = 0;
    if (base === "twin_daggers") {
      if (atkActive && atk < W2) {
        jabA = Math.sin(Math.min(1, strikeP * 1.12) * Math.PI * 0.5);
        jabB = Math.sin(Math.max(0, (strikeP - 0.26) / 0.74) * Math.PI * 0.5);
      } else if (atkActive) {
        jabA = 1 - U.easeInOut(Math.min(1, settleP / 0.55));
        jabB = 1 - U.easeInOut(Math.min(1, Math.max(0, settleP - 0.1) / 0.55));
      }
    }

    // 武器主轴角度：先算出来，后手要沿握柄/枪杆定位，武器在手里的朝向也用它
    var mainAng = 0;
    if (base === "greatsword") {
      if (!atkActive) mainAng = -0.92;
      else if (atk < W1) mainAng = -0.92 - U.easeInOut(windP) * 0.38;
      else if (atk < W2) mainAng = -1.3 + U.easeOutCubic(strikeP) * 3.56;
      else mainAng = U.lerp(2.26, -0.92, U.easeInOut(settleP));
      mainAng -= recoil * 0.12;
    } else if (base === "spear") {
      mainAng = 1.3 + push * 0.1 - pull * 0.16;
    } else if (base === "twin_daggers") {
      mainAng = 1.18 + (swingSide === 1 ? -1 : 1) * 0.1 - push * 0.22 + pull * 0.1;
    } else if (base === "staff" || base === "frost_wand") {
      mainAng = 0.2 - pull * 0.38 + push * 0.62;
    }
    var twoHand = base === "greatsword" || base === "spear";

    // 前手位置：握点必须离开躯干轮廓，否则武器永远像从腹部/胸口长出来
    var frontHand = [16, -44];
    if (base === "bow") {
      // 待机提弓在胯侧；拉弦时整条持弓臂向前伸，把弓推到身体轮廓之外
      frontHand = [19 + pull * 14 + push * 2, -44 - pull * 11 - push * 1.6];
    } else if (base === "staff" || base === "frost_wand") {
      // 杖握在身侧偏前，杖尾整段露在袍子/腿外面
      frontHand = [23 + push * 7 - pull * 2, -49 - push * 2.4 - pull * 2];
    } else if (base === "greatsword") {
      frontHand = [14 + push * 5 + pull * 1.2, -49 - pull * 8 + push * 8];
    } else if (base === "spear") {
      frontHand = [17 + push * 12 - pull * 3, -50 - push * 1.4 + pull * 2];
    } else if (base === "twin_daggers") {
      frontHand = [14 + jabA * 18 - pull * 1.4, -43 - jabA * 3 - pull * 0.6];
    } else {
      // 挥砍：手跟着走一段弧线；蓄力抬手过肩，不能把刀横在脸前
      frontHand = [16 + push * 11 - pull * 3.5, -45 - pull * 7 + push * 1.2];
    }
    // 行走时持械手随步频轻摆，避免上半身像钉住一样
    if (moving && !atkActive) {
      frontHand[0] -= Math.sin(wt) * 1.3;
      frontHand[1] += Math.cos(wt) * 0.7;
    }
    // 肘部沿肩→手连线向外下方顶出，前臂有明确的折角，不再是一截短桩
    var fdx = frontHand[0] - 6.6, fdy = frontHand[1] + 62.8;
    var flen = Math.max(1, Math.sqrt(fdx * fdx + fdy * fdy));
    var frontElbow = [
      6.6 + fdx * 0.52 + (fdy / flen) * 5.2,
      -62.8 + fdy * 0.52 - (fdx / flen) * 2.2 - pull * 1.2
    ];

    // 收弓时弓身向前倾，弓梢和弓弦才不会从脸前穿过
    var bowTilt = base === "bow" ? 0.24 * (1 - pull) : 0;

    // 后臂：弓手后手搭在弦上；巨剑/长矛后手握在柄尾，形成双手持械
    var hasArt = !!(heroSprite && heroSprite.frame);
    var backHandX = -10, backHandY = -42;
    if (base === "bow") {
      // 后手始终落在弦的搭箭点上；收弓时才回胯侧
      var nockLocal = -BOW_GRIP - pull * BOW_DRAW;
      var stringHandX = frontHand[0] + nockLocal * Math.cos(bowTilt) - 1;
      var stringHandY = frontHand[1] + nockLocal * Math.sin(bowTilt) - 1;
      var drawIn = U.easeInOut(U.clamp(pull / 0.16, 0, 1));
      backHandX = U.lerp(hasArt ? -14.5 : -10, stringHandX, drawIn);
      backHandY = U.lerp(-38, stringHandY, drawIn);
      // 撒放后手往肩后弹、再落回胯侧，不能一帧掉回腰间
      var bowRel = atkActive && atk >= W1 ? Math.max(0, 1 - (atk - W1) / 0.35) : 0;
      if (bowRel > 0) {
        backHandX = U.lerp(backHandX, stringHandX - 7, bowRel);
        backHandY = U.lerp(backHandY, stringHandY - 8, bowRel);
      }
    } else if (base === "twin_daggers") {
      // 副手反握收在体侧，出手时向前送；两把匕首错开高度，不叠成一把
      backHandX = -8 + jabB * 27;
      backHandY = -40 + jabB * 6;
    } else if (base === "greatsword" || base === "spear") {
      // 后手沿武器主轴退到柄尾/杆尾；握距按武器区分
      var gripSpan = base === "greatsword" ? 6.2 : 8.4;
      backHandX = frontHand[0] - Math.sin(mainAng) * gripSpan;
      backHandY = frontHand[1] + Math.cos(mainAng) * gripSpan;
    } else if (base === "staff" || base === "frost_wand") {
      // 施法时副手抬到胸前托住法力，不再垂在腰侧
      backHandX = (hasArt ? -16 : -1) + pull * 2 - push * 1.5;
      backHandY = (hasArt ? -41 : -49) - pull * 2 - push * 2.5;
    }
    if (moving && !atkActive) {
      backHandX -= Math.sin(wt) * 1.4;
      backHandY += Math.sin(wt + Math.PI) * 1.2;
    }

    // 巨剑举过头顶时刀身要压在身后，不能糊在脸上
    var tipX = null, tipY = null;
    var weaponBehind = base === "greatsword" && atkActive && atk < W1;
    if (weaponBehind) drawWeapon();

    var artLayers = heroSprite && heroSprite.frame ? heroSprite : null;

    // 后臂：上臂衣料、前臂皮肤、腕甲；握拳由武器层压在手锚点上
    function drawBackArm() {
      var ex = U.lerp(-7, backHandX, 0.48) - 2.2;
      var ey = U.lerp(-63.2, backHandY, 0.5) + 1.2;
      // 远侧手臂整体压暗，和近侧拉开前后关系
      if (artLayers) {
        limb(ctx, -7, -63.2, ex, ey, P.arm.upW[0], P.arm.upW[1],
          mix(P.arm.up[0], "#000000", 0.12), mix(P.arm.up[1], "#000000", 0.18), P.arm.up[2], 1.25);
        limb(ctx, ex, ey, backHandX + 0.4, backHandY - 0.2, P.arm.foreW[0], P.arm.foreW[1],
          mix(P.arm.fore[0], "#000000", 0.12), mix(P.arm.fore[1], "#000000", 0.18), P.arm.fore[2], 1.1);
      } else {
        limb(ctx, -7, -63.2, ex, ey, 4.1, 3.2,
          mix(P.clothHi, "#000000", 0.14), mix(P.cloth, "#000000", 0.24), mix(P.clothLo, "#000000", 0.18), 1.25);
        limb(ctx, ex, ey, backHandX + 0.4, backHandY - 0.2, 3.1, 2.5,
          mix(P.skin, P.skinShade, 0.2), mix(P.skin, P.skinShade, 0.44), P.skinShade, 1.1);
      }
      // 腕甲
      var wx0 = U.lerp(ex, backHandX, 0.64), wy0 = U.lerp(ey, backHandY, 0.64);
      var wx1 = U.lerp(ex, backHandX, 0.84), wy1 = U.lerp(ey, backHandY, 0.84);
      ctx.strokeStyle = d.id === "vanguard" ? P.armorLo : (d.id === "ranger" ? "#4a3420" : P.clothLo);
      ctx.lineWidth = 4.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(wx0, wy0);
      ctx.lineTo(wx1, wy1);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.trim, 0.45);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(wx1, wy1 - 1.4);
      ctx.lineTo(wx1, wy1 + 1.4);
      ctx.stroke();
      // 手：跟近侧一样按职业换成甲手 / 皮手套 / 裸手
      ctx.fillStyle = d.id === "vanguard" ? mix(P.armor, "#0d111c", 0.24)
        : d.id === "ranger" ? "#513a24" : mix(P.skin, "#ffffff", 0.08);
      ctx.beginPath();
      ctx.ellipse(backHandX + 0.2, backHandY, 2.7, 2.3, -0.35, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = d.id === "mage" ? "rgba(40,24,20,0.7)" : "rgba(18,14,16,0.8)";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (d.id === "vanguard") {
        ctx.strokeStyle = "rgba(255,252,238,0.34)";
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(backHandX + 0.2, backHandY + 0.2, 1.9, Math.PI * 0.1, Math.PI * 0.42);
        ctx.stroke();
      }
    }

    if (artLayers) {
      // 分层立绘：披风绕肩、双腿绕胯摆动；前臂仍沿出招轨迹由代码画，压在身体和肩甲之间
      var capeSway = (moving ? 0.075 + Math.sin(wt * 2) * 0.016 : Math.sin(t * 1.4 + h.phase) * 0.012)
        + drive * 0.05 - recoil * 0.03;
      var stride = moving ? Math.sin(wt) * 0.42 : 0;
      var layer = function (name, px, py, rot, lift) {
        ctx.save();
        ctx.translate(px, py - (lift || 0));
        ctx.rotate(rot);
        ctx.translate(-px, -py);
        G.Sprites.drawPart(ctx, artLayers, name);
        ctx.restore();
      };
      layer("cape", 0, -64, capeSway);
      layer("legb", -5, -42, stride + pull * 0.08, moving ? Math.max(0, -Math.cos(wt)) * 1.5 : 0);
      layer("legf", 5, -42, -stride - push * 0.2 + pull * 0.05, moving ? Math.max(0, Math.cos(wt)) * 1.5 : 0);
      var armOverBody = twoHand || (base === "bow" && pull > 0);
      if (!armOverBody) drawBackArm();
      G.Sprites.drawPart(ctx, artLayers, "body");
      if (armOverBody) drawBackArm();
      limb(ctx, 6.6, -63.2, frontElbow[0], frontElbow[1], P.arm.upW[0], P.arm.upW[1], P.arm.up[0], P.arm.up[1], P.arm.up[2], 1.3);
      limb(ctx, frontElbow[0], frontElbow[1], frontHand[0], frontHand[1], P.arm.foreW[0], P.arm.foreW[1],
        P.arm.fore[0], P.arm.fore[1], P.arm.fore[2], 1.15);
      G.Sprites.drawPart(ctx, artLayers, "top");
    } else if (heroSprite) {
      // 用户放的 PNG 立绘替换躯干/四肢/头；武器与握拳仍由代码画在手锚点上
      G.Sprites.draw(ctx, heroSprite, G.Sprites.heightFor("hero", "hero"), false);
    } else {
      heroCape(ctx, P, t, h.phase, moving, drive * 1.3 - recoil * 0.8);

      // 腿 / 法袍：命中帧前脚踏出、后脚蹬地；行走时抬脚、步频起伏
      // 待机也保持一前一后的站架，双脚不要并排立正
      var legSwingA = (moving ? Math.sin(wt) * 0.95 : 0.3 + Math.sin(t * 2 + h.phase) * 0.02) + push * 1.15 - pull * 0.16;
      var legSwingB = (moving ? Math.sin(wt + Math.PI) * 0.95 : -0.2 + Math.sin(t * 2 + h.phase + 1) * 0.015) - push * 0.34 + pull * 0.2;
      if (d.id === "mage") {
        heroRobe(ctx, P, t, moving);
      } else {
        heroLeg(ctx, P, -3.4, -41.4, legSwingB, true, d.id === "vanguard");
        heroLeg(ctx, P, 4.2, -41, legSwingA, false, d.id === "vanguard");
      }

      heroTorso(ctx, P, d);

      // 双手持械时后臂横过胸前，要压在躯干上；单手持械时后臂仍在远侧，被躯干遮住
      if (!twoHand) drawBackArm();

      // 远侧肩甲压在手臂根部；法师是长袍，不挂肩甲
      if (d.id !== "mage") {
        heroPauldron(ctx, P, -8.9, -62.8, -1, true, d.id);
      }
      if (twoHand) drawBackArm();

      // 头部：略缩、绕颈枢轴滞后旋转，身体前压时视线仍盯着目标
      ctx.save();
      ctx.translate(0, -70);
      // 头身比往写实拉：头再缩一档
      ctx.scale(0.76, 0.76);
      ctx.translate(0, 70);
      var headLag = -bodyLean * 0.55 + (moving ? Math.sin(wt + 0.8) * 0.014 : Math.sin(t * 2 + h.phase) * 0.006);
      ctx.translate(0, -70);
      ctx.rotate(headLag);
      ctx.translate(0, 70);
      heroHead(ctx, P, d, t, h.phase);
      // 头部暖色轮廓光
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255,212,160,0.24)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      if (d.id === "vanguard") {
        ctx.moveTo(-6.4, -83.0);
        ctx.quadraticCurveTo(-7.6, -89.0, 0.6, -90.2);
        ctx.quadraticCurveTo(8.8, -88.8, 9.6, -83.2);
      } else {
        ctx.moveTo(-7.2, -69.0);
        ctx.quadraticCurveTo(-11.6, -82.0, -0.4, -87.9);
        ctx.quadraticCurveTo(8.0, -87.0, 9.9, -76.8);
      }
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 前臂：护肩→上臂→前臂→腕甲→手，关节处有明确厚度
      limb(ctx, 6.6, -63.2, frontElbow[0], frontElbow[1], 4.2, 3.3, mix(P.clothHi, "#ffffff", 0.08), P.cloth, P.clothLo, 1.3);
      limb(ctx, frontElbow[0], frontElbow[1], frontHand[0], frontHand[1], 3.1, 2.5, P.skin, mix(P.skin, P.skinShade, 0.3), P.skinShade, 1.15);
      var fwx0 = U.lerp(frontElbow[0], frontHand[0], 0.66), fwy0 = U.lerp(frontElbow[1], frontHand[1], 0.66);
      var fwx1 = U.lerp(frontElbow[0], frontHand[0], 0.86), fwy1 = U.lerp(frontElbow[1], frontHand[1], 0.86);
      ctx.strokeStyle = d.id === "vanguard" ? P.armorLo : (d.id === "ranger" ? "#4a3420" : P.clothLo);
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(fwx0, fwy0);
      ctx.lineTo(fwx1, fwy1);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.trim, 0.5);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(fwx1, fwy1 - 1.4);
      ctx.lineTo(fwx1, fwy1 + 1.4);
      ctx.stroke();

      // 近侧肩甲压在手臂根部；法师只保留衣料肩线
      if (d.id !== "mage") {
        heroPauldron(ctx, P, 8.9, -62.8, 1, false, d.id);
      }
    }

    // 刀锋轨迹：只记录出手到命中之间的真实刀尖，收势阶段淡出
    var trailCol = base === "greatsword" ? "#ffe0a8" : base === "twin_daggers" ? "#d8ffe8"
      : base === "spear" ? "#c8d8ff"
      : base === "staff" ? "#ffb066" : base === "frost_wand" ? "#9fe8ff" : "#d9eaff";
    var trailWide = base === "greatsword";
    var trailFade = 0;
    var trail = h._trail || (h._trail = []);
    if (!atkActive || atk < W1) {
      trail.length = 0;
    } else if (atk < W2) {
      trailFade = 1;
    } else {
      trailFade = Math.max(0, 1 - (atk - W2) / 0.24);
    }

    function drawWeapon() {
      ctx.save();
      ctx.translate(frontHand[0], frontHand[1]);
      ctx.save(); // 武器姿态只作用于武器本身，握拳必须回到手的位置

    if (base === "bow") {
      ctx.rotate(bowTilt);
      bowLocal(ctx, P, pull, "#b8f5c8");
    } else if (base === "staff" || base === "frost_wand") {
      var glowCol = base === "frost_wand" ? "#9fe8ff" : "#ffb066";
      // 杖头向后蓄力、命中帧甩向前方：晶体本身走一段真实的施法弧线
      ctx.rotate(mainAng);
      staffLocal(ctx, P, d, t, pull, glowCol);
      if (push > 0.06) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = rgba(glowCol, 0.5 * push);
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(0, -62);
        ctx.lineTo(0, -62 - push * 26);
        ctx.stroke();
        ctx.strokeStyle = rgba("#ffffff", 0.45 * push);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -62);
        ctx.lineTo(0, -62 - push * 26);
        ctx.stroke();
        ctx.restore();
      }
      tipX = frontHand[0] + Math.sin(mainAng) * 64;
      tipY = frontHand[1] - Math.cos(mainAng) * 64;

      // 副手托着的法力球：蓄力时聚拢，命中帧炸开
      ctx.save();
      ctx.translate(backHandX - frontHand[0], backHandY - frontHand[1]);
      var palmGlow = 0.5 + pull * 0.5 + push * 0.4;
      glow(ctx, 0, -2, 10 + palmGlow * 7, glowCol, 0.16 + 0.2 * palmGlow);
      ctx.fillStyle = rgba(mix(glowCol, "#ffffff", 0.55), 0.65 + 0.25 * palmGlow);
      ctx.beginPath();
      ctx.arc(0, -2, 2.6 + palmGlow * 1.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    } else if (base === "twin_daggers") {
      // 刺击要一直送到命中帧才见顶，收势阶段再拔回来
      var lead = swingSide === 1 ? -1 : 1;
      var dagKick = recoil * 3;

      // 主手快刺
      ctx.save();
      ctx.rotate(mainAng);
      if (jabA > 0.14) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(216,255,232," + (0.46 * jabA) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.lineTo(0, -24 - jabA * 10);
        ctx.stroke();
        ctx.restore();
      }
      ctx.translate(0, dagKick);
      daggerLocal(ctx, P, 18, 2.9);
      ctx.restore();
      tipX = frontHand[0] + Math.sin(mainAng) * (18 + SWORD_GRIP);
      tipY = frontHand[1] - Math.cos(mainAng) * (18 + SWORD_GRIP);

      // 副手错拍补刺
      ctx.save();
      ctx.translate(backHandX - frontHand[0], backHandY - frontHand[1]);
      var dagB = 2.62 - lead * 0.1 - jabB * 1.42 - push * 0.12 + pull * 0.16;
      ctx.rotate(dagB);
      if (jabB > 0.14) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(216,255,232," + (0.38 * jabB) + ")";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -20 - jabB * 8);
        ctx.stroke();
        ctx.restore();
      }
      ctx.translate(0, dagKick * 0.8);
      daggerLocal(ctx, P, 17, 2.6);
      ctx.restore();
    } else if (base === "greatsword") {
      ctx.rotate(mainAng);
      swordLocal(ctx, P, 48, 5.4, P.trim);
      tipX = frontHand[0] + Math.sin(mainAng) * (48 + SWORD_GRIP);
      tipY = frontHand[1] - Math.cos(mainAng) * (48 + SWORD_GRIP);
    } else if (base === "spear") {
      var thrust = push;
      ctx.rotate(mainAng);
      var shaHi = "#d8b078", shaBase = "#8a5c30", shaLo = "#3a2418";
      // 杆尾越过手掌继续向后伸，双手握杆的间距才读得出来
      ctx.strokeStyle = "#3a2418";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.lineTo(0, -56);
      ctx.stroke();
      ctx.strokeStyle = cel(ctx, -1.7, 26, 1.7, -56, shaHi, shaBase, shaLo, 0.3, 0.7);
      ctx.lineWidth = 2.1;
      ctx.stroke();
      // 杆上的缠绳
      ctx.strokeStyle = "rgba(60,36,20,0.8)";
      ctx.lineWidth = 1.1;
      for (var swb = 0; swb < 4; swb++) {
        var sy = -34 + swb * 19;
        ctx.beginPath();
        ctx.moveTo(-1.8, sy);
        ctx.lineTo(1.8, sy + 2.2);
        ctx.stroke();
      }
      if (thrust > 0.18) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(200,216,255," + (0.4 * thrust) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -70);
        ctx.lineTo(0, -96 - thrust * 22);
        ctx.stroke();
        ctx.restore();
      }
      // 枪头：菱形叶刃 + 中脊 + 收口
      ctx.beginPath();
      ctx.moveTo(0, -82);
      ctx.quadraticCurveTo(2.2, -74, 5.6, -60);
      ctx.lineTo(0, -56.5);
      ctx.lineTo(-5.6, -60);
      ctx.quadraticCurveTo(-2.2, -74, 0, -82);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -5.6, -82, 5.6, -56.5, "#f6fbff", "#c6d6e8", "#5d718c", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.4, "#10101c");
      ctx.stroke();
      ctx.strokeStyle = "rgba(90,116,150,0.7)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(0, -58);
      ctx.stroke();
      ctx.fillStyle = cel(ctx, -3.4, -59, 3.4, -54, P.trim, mix(P.trim, "#000", 0.25), P.trimLo, 0.3, 0.7);
      ctx.beginPath();
      ctx.moveTo(-3.2, -58);
      ctx.lineTo(3.2, -58);
      ctx.lineTo(2.4, -54.5);
      ctx.lineTo(-2.4, -54.5);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1, "#2a1c14");
      ctx.stroke();
      tipX = frontHand[0] + Math.sin(mainAng) * 78;
      tipY = frontHand[1] - Math.cos(mainAng) * 78;
    } else {
      var startA, endA;
      // 三种挥砍都朝面向方向扫：起手在左上，收在右下，刀不横在脸前反向挥空
      if (swingSide === 1) { startA = -1.12; endA = 1.5; }
      else if (swingSide === 2) { startA = -1.42; endA = 1.3; }
      else { startA = -1.24; endA = 1.15; }
      // 待机把剑端在身前上方，不再横在胸口挡住甲片
      var idleA = 0.75;
      var sw2;
      if (!atkActive) {
        sw2 = idleA;
      } else if (atk < W1) {
        sw2 = idleA + (startA - idleA) * U.easeInOut(windP);
      } else if (atk < W2) {
        sw2 = startA + (endA - startA) * U.easeOutCubic(strikeP);
      } else {
        sw2 = U.lerp(endA, idleA, U.easeInOut(settleP));
      }
      // 命中回弹：刀刃撞上目标后往回弹一点，而不是直挺挺停住
      sw2 += (startA - endA) * 0.07 * recoil;
      ctx.save();
      ctx.rotate(sw2);
      swordLocal(ctx, P, 35, 4.2, null);
      ctx.restore();
      tipX = frontHand[0] + Math.sin(sw2) * (35 + SWORD_GRIP);
      tipY = frontHand[1] - Math.cos(sw2) * (35 + SWORD_GRIP);

      // 盾（先锋/长剑）
      if (d.id === "vanguard" || base === "iron_sword") {
        ctx.save();
        ctx.translate(backHandX - frontHand[0] - 3.4, backHandY - frontHand[1] + 5.2);
        ctx.rotate(-0.06);
        shieldLocal(ctx, P);
        ctx.restore();
      }
    }
      ctx.restore();

      // 拳头固定画在手的锚点上，武器再怎么前送都不会出现“脱手的拳头”
      gripFist(ctx, P, d.id);
      if (base === "twin_daggers" || base === "bow" || twoHand) {
        ctx.save();
        ctx.translate(backHandX - frontHand[0], backHandY - frontHand[1]);
        gripFist(ctx, P, d.id);
        ctx.restore();
      }

      if (h.isPlayer) {
        h._handWorld = heroToWorld(frontHand[0], frontHand[1]);
        h._handBase = base;
        if (tipX != null && (base === "staff" || base === "frost_wand")) {
          h._castTip = heroToWorld(tipX, tipY);
          h._castTipBase = base;
        }
      }
      ctx.restore();
    }

    if (!weaponBehind) drawWeapon();

    // 拖尾在武器之后叠加，刀身仍保持最亮的白芯
    if (tipX != null) {
      if (atkActive && atk >= W1 && atk <= W2) {
        trail.push([tipX, tipY]);
        while (trail.length > 9) trail.shift();
      }
      if (trail.length >= 2 && trailFade > 0.03) {
        bladeTrail(ctx, trail, trailCol, trailWide, trailFade);
      }
    } else {
      trail.length = 0;
    }

    // 躯干/手臂暖色轮廓光
    if (!heroSprite) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255,206,150,0.26)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-10.9, -66.2);
      ctx.quadraticCurveTo(-12.4, -58, -9.6, -50.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9.6, -59.4);
      ctx.quadraticCurveTo(13.6, -53.6, 14.8, -46.4);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,224,178,0.22)";
      ctx.beginPath();
      ctx.moveTo(-8.2, -43.8);
      ctx.quadraticCurveTo(-4, -40.6, 0.8, -40.4);
      ctx.stroke();
      ctx.restore();
    }

    // 受击白闪
    if (h.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(0.4, h.hitFlash * 2.4);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.ellipse(0, -44, 19, 34, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 护盾
    if (h.shield > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var pulse = 0.5 + Math.sin(t * 5) * 0.14;
      ctx.strokeStyle = rgba(d.accent, pulse);
      ctx.fillStyle = rgba(d.accent, 0.05);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (var sp = 0; sp < 6; sp++) {
        var ang = Math.PI / 3 * sp + t * 0.5;
        var px = Math.cos(ang) * 34;
        var py = -44 + Math.sin(ang) * 41;
        if (sp === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 增益脚环
    var hasAtk = false, hasHaste = false, hasThorns = false;
    for (var b = 0; b < h.buffs.length; b++) {
      if (h.buffs[b].type === "atk") hasAtk = true;
      if (h.buffs[b].type === "haste") hasHaste = true;
      if (h.buffs[b].type === "thorns") hasThorns = true;
    }
    if (hasAtk || hasHaste || hasThorns) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 1.4;
      if (hasAtk) {
        ctx.strokeStyle = "rgba(255,120,80,0.42)";
        ctx.beginPath();
        ctx.ellipse(0, 1, 24, 6.4, 0, 0, TAU);
        ctx.stroke();
      }
      if (hasHaste) {
        ctx.strokeStyle = "rgba(120,230,220,0.4)";
        ctx.beginPath();
        ctx.ellipse(0, 1, 28, 8, 0, 0, TAU);
        ctx.stroke();
      }
      if (hasThorns) {
        ctx.strokeStyle = "rgba(255,210,122,0.48)";
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 1, 31, 9, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  };

  function shieldLocal(ctx, P) {
    // 设定图的蓝底金边盾
    ctx.beginPath();
    ctx.moveTo(-8.4, -12.4);
    ctx.quadraticCurveTo(0, -15.8, 8.4, -12.4);
    ctx.lineTo(7.6, 3.4);
    ctx.quadraticCurveTo(0, 13.2, -7.6, 3.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, -15.4, 0, 12, "#5b9ae6", "#2a66bd", "#174080", 0.26, 0.8);
    ctx.fill();
    ink(ctx, 1.6, "#3a2418");
    ctx.stroke();

    // 金色包边
    ctx.strokeStyle = "#e3b23c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7.3, -11.2);
    ctx.quadraticCurveTo(0, -14.4, 7.3, -11.2);
    ctx.lineTo(6.6, 3.0);
    ctx.quadraticCurveTo(0, 11.8, -6.6, 3.0);
    ctx.closePath();
    ctx.stroke();

    // 内圈暗线
    ctx.strokeStyle = "rgba(16,40,90,0.6)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-6.0, -10.0);
    ctx.quadraticCurveTo(0, -13.0, 6.0, -10.0);
    ctx.lineTo(5.4, 2.2);
    ctx.quadraticCurveTo(0, 10.0, -5.4, 2.2);
    ctx.closePath();
    ctx.stroke();

    // 左半受光
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-8.4, -12.4);
    ctx.quadraticCurveTo(0, -15.8, 8.4, -12.4);
    ctx.lineTo(7.6, 3.4);
    ctx.quadraticCurveTo(0, 13.2, -7.6, 3.4);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "rgba(190,220,255,0.18)";
    ctx.beginPath();
    ctx.moveTo(-8.6, -12.8);
    ctx.lineTo(0.4, -15.6);
    ctx.lineTo(-0.4, 10.8);
    ctx.lineTo(-8.0, 5.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 竖向盾脊
    ctx.strokeStyle = "rgba(200,225,255,0.4)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -14.8);
    ctx.lineTo(0, 10.4);
    ctx.stroke();

    // 中央盾徽：钢制圆凸 + 职业色宝石
    celEllipse(ctx, 0, -3.2, 3.2, 3.4, mix(P.armorHi, "#ffffff", 0.2), P.armor, P.armorLo, 0, 1.0);
    ctx.fillStyle = rgba(P.eye, 0.9);
    ctx.beginPath();
    ctx.arc(0, -3.2, 1.05, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.beginPath();
    ctx.arc(-0.35, -3.55, 0.32, 0, TAU);
    ctx.fill();

    // 铆钉
    ctx.fillStyle = rgba(mix(P.trim, "#ffffff", 0.3), 0.9);
    var rv = [[-6.3, -10.2], [6.3, -10.2], [-5.8, 1.4], [5.8, 1.4]];
    for (var r = 0; r < rv.length; r++) {
      ctx.beginPath();
      ctx.arc(rv[r][0], rv[r][1], 0.68, 0, TAU);
      ctx.fill();
    }

    // 左上斜向高光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(235,245,255,0.26)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5.2, -7.4);
    ctx.quadraticCurveTo(-3.2, -10.6, 0.2, -11.4);
    ctx.stroke();
    ctx.restore();
  }

  /* ================================ 怪物 ================================ */

  function mPal(m) {
    var p = m.def.palette;
    // 越靠后的怪压暗一档，混战里不会挤成同色一片
    var dim = m.boss ? 0 : U.clamp((1.04 - (m.depthScale || 1)) * 1.15, 0, 0.2);
    // 整体往场景的冷暗调里压一点，高光偏暖，角色才不像贴纸
    var body = mix(p.body, "#100c17", 0.3 + dim);
    var dark = mix(p.dark, "#060409", 0.4 + dim * 0.8);
    var accent = mix(p.accent, "#0d0914", 0.08 + dim * 0.4);
    return {
      hi: mix(body, "#ffe2b8", 0.32),
      body: body,
      shade: mix(body, dark, 0.58),
      deep: dark,
      accent: accent,
      eye: mix(p.eye, "#ffffff", 0.12),
      glow: mix(accent, "#ffffff", 0.24)
    };
  }

  function monsterEyes(ctx, ex, ey, gap, r, col, glowCol, tilt) {
    tilt = tilt || 0;
    for (var i = -1; i <= 1; i += 2) {
      var px = ex + i * gap;
      ctx.save();
      ctx.translate(px, ey);
      ctx.rotate(tilt * i);

      // 眼窝：先压一块暗，眼睛才不会像贴纸浮在脸上
      ctx.fillStyle = "rgba(8,6,12,0.5)";
      ctx.beginPath();
      ctx.ellipse(0, 0.4, r * 1.32, r * 1.05, 0, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, 0, 0, r * 2.6, glowCol || col, 0.14);
      ctx.restore();

      // 窄眼：上缘更斜，凶相来自眼型而不是放大
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, r * 0.08);
      ctx.quadraticCurveTo(-r * 0.42, -r * 0.98, r * 1.08, -r * 0.36);
      ctx.quadraticCurveTo(r * 0.46, r * 0.54, -r * 1.2, r * 0.08);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();

      ctx.fillStyle = "rgba(8,6,12,0.92)";
      ctx.beginPath();
      ctx.ellipse(r * 0.06, 0.1, r * 0.17, r * 0.52, 0.06, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.24, r * 0.13, 0, TAU);
      ctx.fill();

      // 上眼睑压住发光，眼角收成尖
      ctx.strokeStyle = "rgba(9,7,13,0.9)";
      ctx.lineWidth = Math.max(0.8, r * 0.2);
      ctx.beginPath();
      ctx.moveTo(-r * 1.24, r * 0.02);
      ctx.quadraticCurveTo(-r * 0.42, -r * 1.04, r * 1.12, -r * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  function beastEye(ctx, x, y, r, col, glowCol, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.fillStyle = "rgba(7,5,10,0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 0.4, r * 1.5, r * 1.1, 0, 0, TAU);
    ctx.fill();
    glow(ctx, 0, 0, r * 3, glowCol, 0.15);
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, r * 0.1);
    ctx.quadraticCurveTo(-r * 0.5, -r * 1.05, r * 1.2, -r * 0.4);
    ctx.quadraticCurveTo(r * 0.4, r * 0.6, -r * 1.4, r * 0.1);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.fillStyle = "rgba(6,4,9,0.95)";
    ctx.beginPath();
    ctx.ellipse(r * 0.08, 0.1, r * 0.16, r * 0.6, 0.06, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.25, r * 0.12, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------ 软泥 ------------------------------ */

  function drawBlob(ctx, m, t, pose) {
    var p = mPal(m);
    var walk = m.moving ? Math.sin(t * 7.5 + m.seed) : Math.sin(t * 1.9 + m.seed) * 0.35;
    var isSwarm = m.def.id === "swarm";
    var isSpore = m.def.id === "sporeling";
    var wind = pose ? pose.wind : 0;
    var lunge = pose ? pose.lunge : 0;
    var hurt = pose ? pose.hurt : 0;
    var dead = pose ? pose.dead : false;

    // 软体整体形变：呼吸 + 蓄力下压 + 扑出拉长 + 受击回弹
    var sx = 1 + walk * 0.035 + lunge * 0.1 - wind * 0.05 + hurt * 0.055;
    var sy = 1 - walk * 0.03 - lunge * 0.07 + wind * 0.065 - hurt * 0.04;

    ctx.save();
    ctx.scale(sx, sy);

    // 小黏液
    if (isSwarm) {
      for (var i = -1; i <= 1; i += 2) {
        ctx.save();
        ctx.translate(i * (18 + Math.sin(t * 3 + i) * 1.6), -1.6 - Math.abs(walk) * 2.4);
        ctx.scale(0.34, 0.34);
        blobBody(ctx, p, 23, 20, t + i * 1.7, true, wind, lunge, hurt);
        ctx.restore();
      }
    }

    // 贴地的湿痕
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = rgba(p.deep, 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0.4, 25, 3.4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(p.accent, 0.22);
    ctx.beginPath();
    ctx.ellipse(3, 0.8, 13, 2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    blobBody(ctx, p, 23, 20, t, false, wind, lunge, hurt);

    // 湿滑高光：沿顶部轮廓的一道弧光，不是贴一块白斑
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = "#fff6ea";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.ellipse(-6, -18, 7.4, 3.4, -0.42, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.1;
    ctx.beginPath();
    ctx.ellipse(8, -12, 3.2, 1.8, -0.3, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 体内磷光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var inner = ctx.createRadialGradient(2, -11, 1, 2, -11, 15);
    inner.addColorStop(0, rgba(p.glow, 0.2));
    inner.addColorStop(0.55, rgba(p.accent, 0.09));
    inner.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.ellipse(2, -11, 13.5, 9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 内含的碎石 / 未消化物，让胶体有体积
    ctx.save();
    ctx.fillStyle = rgba(p.deep, 0.5);
    ctx.beginPath(); ctx.ellipse(-3, -7, 3.4, 2.2, 0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -13, 2.2, 1.5, -0.3, 0, TAU); ctx.fill();
    ctx.restore();

    // 眼睛：小而深陷，蓄力眯起、受击睁大
    var eyeR = 2.3 * (1 - wind * 0.18 + hurt * 0.16);
    monsterEyes(ctx, -4.6, -18.4, 6.6, eyeR, p.eye, p.accent, -0.18);

    // 眉脊：向鼻梁压低的斜脊，眼神才凶
    ctx.strokeStyle = rgba(p.deep, 0.85);
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-9.6, -21.8);
    ctx.quadraticCurveTo(-7.2, -22.4, -4.2, -20.6);
    ctx.moveTo(9.6, -21.8);
    ctx.quadraticCurveTo(7.2, -22.4, 4.2, -20.6);
    ctx.stroke();

    // 嘴：平时只是一道裂口，扑出时才整圈撑开
    var jaw = lunge;
    var lowerY = -11.7 + jaw * 5.6;
    ctx.beginPath();
    ctx.moveTo(-9.2, -12.4);
    ctx.lineTo(-6.6, -11.7 - jaw * 0.4);
    ctx.lineTo(-4.0, -12.6);
    ctx.lineTo(-1.0, -11.8 - jaw * 0.5);
    ctx.lineTo(2.2, -12.6);
    ctx.lineTo(5.2, -11.9 - jaw * 0.3);
    ctx.lineTo(7.8, -12.8);
    ctx.quadraticCurveTo(1.6, lowerY + 1.3, -9.2, -12.4);
    ctx.closePath();
    ctx.fillStyle = "#100a17";
    ctx.fill();
    ctx.strokeStyle = "rgba(9,6,14,0.9)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 口腔余烬与牙齿只在张嘴时露出来
    if (jaw > 0.1) {
      ctx.fillStyle = rgba(p.accent, 0.2 * jaw);
      ctx.beginPath();
      ctx.ellipse(-0.6, -10.2 + jaw, 5.4, 1.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#d9cfb8";
      ctx.beginPath();
      ctx.moveTo(-6.8, -11.4);
      ctx.lineTo(-6.2, -8.2 - jaw * 2.6);
      ctx.lineTo(-5.4, -11.2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.4, -11.2);
      ctx.lineTo(2.4, -7.8 - jaw * 2.6);
      ctx.lineTo(3.6, -11.4);
      ctx.closePath();
      ctx.fill();
    }

    // 兴奋时滴落的黏液
    if (lunge > 0.15) {
      ctx.save();
      ctx.fillStyle = rgba(p.glow, 0.65);
      ctx.beginPath();
      ctx.ellipse(-1.5, -6 + lunge * 1.8, 0.9, 1.6 + lunge * 1.3, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 孢囊妖：背上的孢子囊
    if (isSpore) {
      var pods = [[-13, -30, 5], [0, -36.5, 6], [11, -29, 4.4]];
      for (var pd = 0; pd < pods.length; pd++) {
        var pod = pods[pd];
        celEllipse(ctx, pod[0], pod[1] + Math.sin(t * 2 + pd) * 0.5, pod[2], pod[2] * 0.86,
          mix(p.hi, "#e8ffcf", 0.35), p.accent, p.shade, 0, 1.4);
        ctx.fillStyle = rgba("#f2ffc8", 0.75);
        for (var ps = 0; ps < 3; ps++) {
          ctx.beginPath();
          ctx.arc(pod[0] - pod[2] * 0.4 + ps * pod[2] * 0.38, pod[1] - pod[2] * 0.25, 0.55, 0, TAU);
          ctx.fill();
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var sp = 0; sp < 4; sp++) {
        var sd = U.seeded(sp * 37 + m.seed)();
        var sy2 = -34 - ((t * 9 + sd * 40) % 34);
        ctx.fillStyle = rgba(p.accent, 0.4 * (1 - (-sy2 - 34) / 34));
        ctx.beginPath();
        ctx.arc(-12 + sd * 24, sy2, 0.9 + sd * 0.9, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // 残余气泡
    ctx.fillStyle = rgba(p.accent, 0.3);
    ctx.beginPath(); ctx.arc(8, -25, 2.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -16, 1.3, 0, TAU); ctx.fill();
    if (!dead) {
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.beginPath(); ctx.arc(-5.6, -8.5, 1.1, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function blobBody(ctx, p, rx, ry, t, small, wind, lunge, hurt) {
    var wob = Math.sin(t * 3.1 + rx) * 0.9;
    var wob2 = Math.cos(t * 2.2 + rx * 0.7) * 0.7;
    var top = -ry - 6 + wob * 0.5;
    var dent = (wind || 0) * 2.6 - (lunge || 0) * 1.2;

    // 主体：顶部两团鼓起、下沿化开在地上
    ctx.beginPath();
    ctx.moveTo(-rx, -3);
    ctx.bezierCurveTo(-rx - 5, top * 0.7, -rx * 0.75, top - 1 + wob2, -rx * 0.3, top + dent);
    ctx.bezierCurveTo(-rx * 0.05, top - 2, rx * 0.2, top + 2 + wob, rx * 0.56, top + 1.5);
    ctx.bezierCurveTo(rx * 0.94, top + 5, rx + 5, -ry * 0.85, rx, -3);
    ctx.quadraticCurveTo(rx * 0.72, 2.4, rx * 0.4, -0.6);
    ctx.quadraticCurveTo(rx * 0.18, 3.2, 0, 0.6);
    ctx.quadraticCurveTo(-rx * 0.2, 3.4, -rx * 0.44, -0.4);
    ctx.quadraticCurveTo(-rx * 0.74, 2.6, -rx, -3);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, top - 2, 0, 3, p.hi, p.body, p.shade, 0.24, 0.7);
    ctx.fill();
    ink(ctx, small ? 1.6 : 2.2);
    ctx.stroke();

    // 底部沉积的暗色
    ctx.beginPath();
    ctx.ellipse(0, -1.6, rx * 0.86, 4.6, 0, 0, Math.PI);
    ctx.fillStyle = rgba(p.deep, 0.4);
    ctx.fill();

    // 顶部轮廓光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(mix(p.hi, "#fff6e2", 0.5), small ? 0.2 : 0.3);
    ctx.lineWidth = small ? 0.9 : 1.4;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, -ry * 0.66);
    ctx.quadraticCurveTo(-rx * 0.18, -ry * 1.02, rx * 0.38, -ry * 0.7);
    ctx.stroke();
    ctx.restore();

    // 边缘的胶质分界（让轮廓内侧有厚度）
    if (!small) {
      ctx.strokeStyle = rgba(p.deep, 0.35);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.84, -4);
      ctx.quadraticCurveTo(-rx * 0.9, -ry * 0.55, -rx * 0.42, top + 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx * 0.86, -4);
      ctx.quadraticCurveTo(rx * 0.94, -ry * 0.5, rx * 0.58, top + 3);
      ctx.stroke();
    }
  }

  /* ------------------------------ 四足 ------------------------------ */

  function drawBeast(ctx, m, t, pose) {
    var p = mPal(m);
    var walk = m.moving ? Math.sin(t * 8.4 + m.seed) : Math.sin(t * 1.9 + m.seed) * 0.16;
    var id = m.def.id;
    var isRat = id === "rat";
    var isWolf = id === "wolf";
    var isSalamander = id === "salamander";
    var isHound = id === "cinderhound" || id === "lavahound";
    var isBoss = m.boss;
    var low = isSalamander || isBoss;
    var spiny = isSalamander || isBoss;
    var wind = pose ? pose.wind : 0;
    var lunge = pose ? pose.lunge : 0;
    var hurt = pose ? pose.hurt : 0;
    var dead = pose ? pose.dead : false;

    // 骨架参数：胸/臀/背线/腹线
    var chestX = low ? -25 : -24;
    var rumpX = isRat ? 16 : 25;
    var backY = low ? -36 : (isRat ? -39 : -49);
    var bellyY = low ? -13 : (isRat ? -15 : -20);
    var hipY = low ? -25 : (isRat ? -26 : -30);

    var headDrop = wind * 3.2 + hurt * 2.2 + (dead ? 5 : 0);
    var headOpen = Math.max(0, lunge);
    var bodyLift = dead ? 0 : Math.sin(t * 1.9 + m.seed) * 0.4;

    // ---- 远侧腿 ----
    beastLeg(ctx, p, 12, hipY, walk + Math.PI, true, true, wind, lunge, dead);
    beastLeg(ctx, p, -13, hipY, walk, true, false, wind, lunge, dead);

    // ---- 臀部与肩胛体块 ----
    celEllipse(ctx, rumpX - 4, hipY + 4, low ? 10 : 11.5, low ? 10 : 13,
      p.hi, p.body, p.shade, -0.1, 2);
    celEllipse(ctx, chestX + 8, hipY + 1, 10.5, low ? 11 : 13,
      p.hi, p.body, p.shade, 0.12, 2);

    // ---- 躯干 ----
    ctx.beginPath();
    ctx.moveTo(chestX + 3, -29 + bodyLift);                                  // 胸前
    ctx.quadraticCurveTo(chestX - 4, backY + 12, chestX + 7, backY + 3);     // 肩隆
    ctx.quadraticCurveTo(chestX + 9, backY - 4, 1, backY - 2);               // 背峰
    ctx.quadraticCurveTo(rumpX - 9, backY, rumpX - 3, backY + 6);            // 背线到臀
    ctx.quadraticCurveTo(rumpX + 5, backY + 14, rumpX, hipY + 2);            // 臀
    ctx.quadraticCurveTo(rumpX, bellyY + 5, rumpX - 8, bellyY + 2);          // 后腹
    ctx.quadraticCurveTo(6, bellyY + 6, -3, bellyY + 2);                     // 收腹
    ctx.quadraticCurveTo(-14, bellyY + 1, chestX + 3, bellyY + 7);           // 胸底
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, backY - 2, 0, bellyY + 4, p.hi, p.body, p.shade, 0.26, 0.72);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    // 胸腹浅色毛
    ctx.beginPath();
    ctx.ellipse(chestX + 10, bellyY + 3, 10, 5.6, 0.14, 0, Math.PI);
    ctx.fillStyle = rgba(mix(p.body, "#f4e2cc", isRat ? 0.24 : 0.4), 0.55);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rumpX - 9, bellyY + 2, 8.5, 4.4, -0.08, 0, Math.PI);
    ctx.fillStyle = rgba(mix(p.body, "#f4e2cc", 0.3), 0.4);
    ctx.fill();

    // 腹侧暗带，把腿根压下去
    ctx.beginPath();
    ctx.moveTo(chestX + 3, bellyY + 2);
    ctx.quadraticCurveTo(2, bellyY + 4.6, rumpX - 7, bellyY + 1.6);
    ctx.strokeStyle = rgba(p.deep, 0.5);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 皮毛纹理：只留少量短毛，避免满背划痕
    ctx.strokeStyle = rgba(p.deep, 0.22);
    ctx.lineWidth = 0.8;
    var furN = isRat ? 2 : 3;
    for (var ft = 0; ft < furN; ft++) {
      var fx = -4 + ft * 9;
      var fy = backY + 8 + (ft % 2) * 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 2, fy + 2.6, fx + 3.4, fy + 4.6);
      ctx.stroke();
    }

    // 背脊光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(mix(p.accent, "#ffe8c8", 0.45), 0.24);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(chestX + 8, backY + 2);
    ctx.quadraticCurveTo(0, backY - 3, rumpX - 5, backY + 5);
    ctx.stroke();
    ctx.restore();

    // ---- 背脊装饰 ----
    if (isWolf) {
      // 狼不额外加背鬃，颈毛已经够用
    } else if (isRat) {
      for (var rs = 0; rs < 3; rs++) {
        ctx.beginPath();
        ctx.moveTo(-6 + rs * 7, backY + 4);
        ctx.lineTo(-3 + rs * 7, backY - 3);
        ctx.lineTo(0 + rs * 7, backY + 4);
        ctx.closePath();
        ctx.fillStyle = p.shade;
        ctx.fill();
      }
    } else if (spiny) {
      // 火蜥/首领的背棘，越靠尾越大
      var spines = isBoss ? 6 : 4;
      for (var s = 0; s < spines; s++) {
        var sx = -14 + s * (isBoss ? 7.4 : 8);
        var sy = backY + 4 - s * 0.4;
        var sh = (isBoss ? 17 : 10) + s * (isBoss ? 2.2 : 1.2);
        ctx.beginPath();
        ctx.moveTo(sx - 4.4, sy + 2);
        ctx.quadraticCurveTo(sx - 1, sy - sh * 0.55, sx + 1 + Math.sin(t * 2 + s) * 1.4, sy - sh);
        ctx.quadraticCurveTo(sx + 2.4, sy - sh * 0.4, sx + 4.4, sy + 2);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, sx, sy - sh, sx, sy + 2, mix(p.shade, "#fff0d0", 0.2), p.shade, p.deep, 0.3, 0.7);
        ctx.fill();
        ink(ctx, 1.2);
        ctx.stroke();
        if (isBoss) {
          ctx.fillStyle = rgba(p.accent, 0.9);
          ctx.beginPath();
          ctx.moveTo(sx - 1.4, sy - sh * 0.55);
          ctx.lineTo(sx + 1, sy - sh);
          ctx.lineTo(sx + 2, sy - sh * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (isSalamander) glow(ctx, 2, backY + 2, 24, p.accent, 0.13, 0.6);
    } else {
      // 猎犬：肩背的一小簇硬毛
      for (var hs = 0; hs < 3; hs++) {
        var hx2 = -8 + hs * 7;
        ctx.beginPath();
        ctx.moveTo(hx2 - 2.4, backY + 6);
        ctx.lineTo(hx2 + 2 + hs, backY - 1 - hs * 0.8);
        ctx.lineTo(hx2 + 4.2, backY + 6);
        ctx.closePath();
        ctx.fillStyle = rgba(p.deep, 0.8);
        ctx.fill();
      }
    }

    // ---- 颈与头 ----
    var hx = isRat ? -28 : -31;
    var hy = (isRat ? -35 : -45) + headDrop;
    var headTilt = wind * 0.12 + hurt * 0.08;
    limb(ctx, chestX + 6, backY + 5, hx + 3, hy + 5, isRat ? 7 : 9, isRat ? 5.5 : 7.2,
      p.hi, p.body, p.shade, 2);

    // 颈鬃，遮住颈与头的接缝
    for (var mf = 0; mf < 4; mf++) {
      var mfx = hx + 8 + mf * 3.2;
      var mfy = hy - 1 + mf * 2.8;
      ctx.beginPath();
      ctx.moveTo(mfx - 3.2, mfy + 5.6);
      ctx.lineTo(mfx + 1.2, mfy - 3.6);
      ctx.lineTo(mfx + 3.4, mfy + 5.6);
      ctx.closePath();
      ctx.fillStyle = mf % 2 ? p.deep : p.shade;
      ctx.fill();
      ink(ctx, 1);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headTilt);

    // 头颅：后脑在 +10，鼻尖到 -17；眉弓、鼻梁、腮三段分开
    var skullH = isRat ? 8 : 10;
    var snout = isRat ? -14 : -16;
    ctx.beginPath();
    ctx.moveTo(8, -skullH + 3);                                       // 后脑下
    ctx.quadraticCurveTo(10.4, -skullH - 3, 4, -skullH - 4);          // 后脑
    ctx.quadraticCurveTo(-2, -skullH - 5, -6, -skullH - 1);           // 头顶
    ctx.quadraticCurveTo(-9, -skullH + 2, -10, -skullH + 3.4);        // 眉弓
    ctx.quadraticCurveTo(-14, -skullH + 5, snout, -skullH + 8);       // 鼻梁
    ctx.quadraticCurveTo(snout - 1.6, -skullH + 9.2, snout + 0.6, -skullH + 10); // 鼻尖
    ctx.lineTo(-8, -skullH + 11.4);                                   // 上唇
    ctx.quadraticCurveTo(-4, -skullH + 12.4, 0, -skullH + 11);        // 腮
    ctx.quadraticCurveTo(6, -skullH + 9, 8, -skullH + 5.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, snout, -skullH - 3, 8, -skullH + 12, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    // 上颌牙
    ctx.fillStyle = "#efe8d8";
    ctx.beginPath();
    ctx.moveTo(snout + 2.6, -skullH + 11.4);
    ctx.lineTo(snout + 3.4, -skullH + 14.2);
    ctx.lineTo(snout + 5, -skullH + 11.2);
    ctx.closePath();
    ctx.fill();

    // 下颌：扑咬时张开
    ctx.save();
    ctx.translate(1.4, -skullH + 11.4);
    ctx.rotate(-headOpen * 0.55 - hurt * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-6, 0.4, -12.5, 2.2);
    ctx.quadraticCurveTo(-13.5, 5.2, -10.5, 5.8);
    ctx.quadraticCurveTo(-5, 5.4, 0, 3.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -12, 0, 0, 6, p.shade, mix(p.body, p.deep, 0.35), p.deep, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();
    // 下齿
    ctx.fillStyle = "#efe8d8";
    ctx.beginPath();
    ctx.moveTo(-10.6, 2.6);
    ctx.lineTo(-9.8, -0.6);
    ctx.lineTo(-8.4, 2.4);
    ctx.closePath();
    ctx.fill();
    // 口腔 / 舌
    if (headOpen > 0.08) {
      ctx.beginPath();
      ctx.moveTo(-1, 1);
      ctx.quadraticCurveTo(-6, 1.4, -10.5, 2.6);
      ctx.quadraticCurveTo(-7, 4.4, -1, 3);
      ctx.closePath();
      ctx.fillStyle = "#2a0f14";
      ctx.fill();
      ctx.fillStyle = "#b8525a";
      ctx.beginPath();
      ctx.ellipse(-6, 3.5, 4.2, 1.4, -0.12, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 鼻
    ctx.fillStyle = "#1a1016";
    ctx.beginPath();
    ctx.ellipse(snout + 3.4, -skullH + 9.4, 1.9, 1.3, -0.22, 0, TAU);
    ctx.fill();

    // 耳 / 角 / 冠
    if (isBoss) {
      // 巨型弯角
      ctx.beginPath();
      ctx.moveTo(4, -skullH - 1);
      ctx.quadraticCurveTo(2, -skullH - 20, 12, -skullH - 18);
      ctx.quadraticCurveTo(7, -skullH - 9, 9, -skullH + 1);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -skullH - 20, 10, 0, mix(p.deep, "#d8c8b0", 0.3), p.deep, "#160b09", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7, -skullH - 2);
      ctx.quadraticCurveTo(14, -skullH - 13, 2, -skullH - 16);
      ctx.quadraticCurveTo(3, -skullH - 8, 2, -skullH + 1);
      ctx.closePath();
      ctx.fillStyle = p.deep;
      ctx.fill();
      ink(ctx, 1.4);
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(4, -skullH - 15);
      ctx.lineTo(8, -skullH - 18);
      ctx.lineTo(8, -skullH - 11);
      ctx.closePath();
      ctx.fill();
      glow(ctx, 3, -skullH, 20, p.accent, 0.3);
    } else if (isRat) {
      celEllipse(ctx, -1, -skullH - 3, 5.2, 5.6, mix(p.hi, "#ffd9c8", 0.3), p.body, p.shade, 0.18, 1.5);
      ctx.fillStyle = rgba("#d99a86", 0.75);
      ctx.beginPath();
      ctx.ellipse(-1, -skullH - 3, 3, 3.4, 0.18, 0, TAU);
      ctx.fill();
      celEllipse(ctx, 5, -skullH - 1, 4.2, 4.6, mix(p.hi, "#ffd9c8", 0.3), p.shade, p.deep, -0.2, 1.4);
    } else if (isWolf) {
      ctx.beginPath();
      ctx.moveTo(3, -skullH - 1);
      ctx.lineTo(1, -skullH - 11);
      ctx.lineTo(-4.5, -skullH - 2);
      ctx.closePath();
      ctx.fillStyle = p.shade;
      ctx.fill();
      ink(ctx, 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6.5, -skullH - 1.5);
      ctx.lineTo(9, -skullH - 12);
      ctx.lineTo(11.5, -skullH - 1);
      ctx.closePath();
      ctx.fillStyle = p.deep;
      ctx.fill();
      ink(ctx, 1.4);
      ctx.stroke();
    } else if (isHound) {
      // 猎犬：后折的垂耳
      ctx.beginPath();
      ctx.moveTo(2, -skullH - 1);
      ctx.quadraticCurveTo(8, -skullH - 7, 12, -skullH - 2);
      ctx.quadraticCurveTo(13.4, -skullH + 6, 8, -skullH + 3.4);
      ctx.quadraticCurveTo(5, -skullH + 1, 2, -skullH - 1);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 2, -skullH - 7, 13, -skullH + 6, p.shade, p.body, p.deep, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.4);
      ctx.stroke();
    } else {
      // 火蜥：头冠
      ctx.beginPath();
      ctx.moveTo(5, -skullH - 1);
      ctx.quadraticCurveTo(1, -skullH - 9, 9, -skullH - 11);
      ctx.quadraticCurveTo(7, -skullH - 5, 11, -skullH - 1);
      ctx.closePath();
      ctx.fillStyle = p.accent;
      ctx.fill();
      ink(ctx, 1.2, "#3a1408");
      ctx.stroke();
      glow(ctx, 8, -skullH - 7, 10, p.accent, 0.22);
    }

    // 眼与眉：侧脸只露一只眼，另一侧藏在眉骨阴影里
    beastEye(ctx, -7.6, -skullH + 4.2, isRat ? 1.45 : 1.85, p.eye, p.accent, -0.24);
    ctx.strokeStyle = rgba(p.deep, 0.9);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -skullH + 1.6);
    ctx.lineTo(-1, -skullH + 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8.6, -skullH + 7.4);
    ctx.lineTo(-10.6, -skullH + 8.6);
    ctx.stroke();

    // 鼠须
    if (isRat) {
      ctx.strokeStyle = rgba("#e8dcc8", 0.6);
      ctx.lineWidth = 0.7;
      for (var wh = -1; wh <= 1; wh += 2) {
        ctx.beginPath();
        ctx.moveTo(snout + 4, -skullH + 10.8);
        ctx.quadraticCurveTo(snout + 0.5, -skullH + 9 + wh * 3, snout - 2, -skullH + 8 + wh * 5);
        ctx.stroke();
      }
    }
    ctx.restore();

    // ---- 近侧腿 ----
    beastLeg(ctx, p, 15, hipY + 1, walk, false, true, wind, lunge, dead);
    beastLeg(ctx, p, -15, hipY + 1, walk + Math.PI, false, false, wind, lunge, dead);

    // ---- 尾巴（在身体后方）----
    var wag = Math.sin(t * 2.3 + m.seed) * (isWolf ? 4 : 2.5) + wind * 3;
    if (isWolf) {
      // 狼的尾巴收在臀后，不单独做夸张造型
    } else if (isRat) {
      ctx.strokeStyle = mix(p.body, "#c98d7a", 0.45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rumpX - 1, -26);
      ctx.quadraticCurveTo(rumpX + 12, -24 + wag * 0.7, rumpX + 20, -34 - wag);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.deep, 0.5);
      ctx.lineWidth = 0.9;
      ctx.stroke();
    } else if (isHound) {
      // 猎犬尾同样收在臀后
    } else {
      // 火蜥/首领：粗尾 + 背鳍
      var tailTipX = rumpX + 16 + wag * 0.6;
      limb(ctx, rumpX - 2, -26, tailTipX, -30 - wag, 6.4, 2.2,
        p.hi, p.body, p.shade, 2);
      ctx.beginPath();
      ctx.moveTo(tailTipX - 1, -31 - wag);
      ctx.lineTo(tailTipX + 7, -38 - wag);
      ctx.lineTo(tailTipX + 2, -27 - wag);
      ctx.closePath();
      ctx.fillStyle = p.accent;
      ctx.fill();
      ink(ctx, 1, "#3a1408");
      ctx.stroke();
      if (isBoss) glow(ctx, tailTipX, -32 - wag, 14, p.accent, 0.25);
    }


    // ---- 熔岩裂纹 ----
    if (isSalamander || isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = rgba(p.accent, 0.35);
      ctx.beginPath();
      ctx.moveTo(chestX + 10, -26);
      ctx.lineTo(chestX + 7, -18);
      ctx.lineTo(chestX + 11, -12);
      ctx.moveTo(4, -24);
      ctx.lineTo(8, -17);
      ctx.lineTo(5, -10);
      ctx.stroke();
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = rgba(mix(p.accent, "#fff0c0", 0.4), 0.9);
      ctx.stroke();
      ctx.restore();
      if (isBoss) glow(ctx, 0, -24, 52, p.accent, 0.12);
    }

    // 呼吸/蓄力热气
    if (wind > 0.35) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, hx - 12, hy - 2, 8 + wind * 6, "#ff6a4a", 0.25 * wind);
      ctx.restore();
    }
  }

  // front: 前腿（肘向后，爪向前）；back: 远侧（更暗更靠内）
  function beastLeg(ctx, p, x, y, phase, back, front, wind, lunge, dead) {
    var lift = dead ? 0 : Math.max(0, Math.sin(phase)) * 3.2;
    var swing = dead ? 0 : Math.cos(phase) * 3.6;
    var crouch = (wind || 0) * 1.5;
    var reach = (lunge || 0) * (front ? 5.2 : 1.2);
    var kneeX, footX;
    if (front) {
      kneeX = x - 1.8 + swing * 0.3 - crouch - reach * 0.4;
      footX = x - 6.4 + swing - reach;
    } else {
      kneeX = x + 5.4 - swing * 0.26;
      footX = x + 0.6 - swing * 0.6 - reach * 0.25;
    }
    var kneeY = -17.2 - lift * 0.3 + crouch * 0.35;
    var footY = -1 - lift;
    var hi = back ? p.shade : p.hi;
    var base = back ? p.deep : p.body;
    var shade = back ? p.deep : p.shade;

    // 大腿/上臂体块，避免变成一根直棍
    ctx.save();
    ctx.translate((x + kneeX) * 0.5, (y + kneeY) * 0.5);
    ctx.rotate(Math.atan2(kneeY - y, kneeX - x) - Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, front ? 4.4 : 5.2, Math.abs(y - kneeY) * 0.62, 0, 0, TAU);
    ctx.fillStyle = cel(ctx, 0, -8, 0, 8, hi, base, shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();
    ctx.restore();

    // 小腿 + 跖骨
    limb(ctx, kneeX, kneeY, footX, footY + 1.2, 3.3, 2.5, hi, base, shade, 1.5);

    // 爪
    ctx.beginPath();
    ctx.ellipse(footX, footY + 0.2, 4.6, 2.5, -0.04, 0, TAU);
    ctx.fillStyle = back ? p.deep : mix(p.body, p.deep, 0.35);
    ctx.fill();
    ink(ctx, 1.4);
    ctx.stroke();
    ctx.fillStyle = "#d9cdb6";
    for (var c = 0; c < 3; c++) {
      var cx = footX - 3.6 + c * 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + 1.3, footY + 0.6);
      ctx.lineTo(cx - 1.5, footY + 2.2);
      ctx.lineTo(cx + 0.4, footY - 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }

  /* ------------------------------ 人形 ------------------------------ */

  function drawBiped(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var id = m.def.id;
    var isImp = id === "imp";
    var isYeti = id === "yeti";
    var isSpawn = id === "dragonspawn";
    var isScale = id === "scaleguard";
    var isPriest = !!m.def.healer;
    // 雪怪和祭司的骨架与其他杂兵差太远，单独画
    if (isYeti) { drawYeti(ctx, m, t, pose); return; }
    if (isPriest) { drawPriest(ctx, m, t, pose); return; }
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var atk = pose.atk || 0;
    var walk = m.moving ? Math.sin(t * 8 + m.seed) : Math.sin(t * 2.1 + m.seed) * 0.22;
    var breathe = Math.sin(t * 2.6 + m.seed);
    var sway = Math.sin(t * 1.7 + m.seed);

    var crouch = wind * (isYeti ? 2.8 : 2.2);
    var drop = crouch * 0.42;
    var hipY = (isImp ? -23 : isYeti ? -25 : -27) + drop * 0.5;
    var shoY = (isImp ? -42 : isYeti ? -47 : -49) + breathe * 0.4 + drop * 0.85;
    var headY = (isImp ? -55 : isYeti ? -57 : -63) + breathe * 0.7 + drop;
    var headX = isImp ? -5 : isYeti ? -5 : -3;
    var bw = isYeti ? 15 : isScale ? 12 : isSpawn ? 10 : isImp ? 8.5 : 9;
    var stride = isYeti ? 5.4 : isImp ? 4.2 : 4.6;
    var tiltHead = -hurt * 0.24 + wind * 0.06 - lunge * 0.16;

    // 尾巴
    if (isImp) {
      var tw = Math.sin(t * 2.6 + m.seed) * 4;
      ctx.strokeStyle = p.shade;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(6, hipY + 2);
      ctx.quadraticCurveTo(17, hipY - 1, 18 + tw, hipY - 13);
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(18 + tw, hipY - 19);
      ctx.lineTo(24.5 + tw, hipY - 11);
      ctx.lineTo(17.5 + tw, hipY - 9);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1.1, "#3a1408");
      ctx.stroke();
    } else if (isScale) {
      ctx.save();
      ctx.translate(5, hipY + 2);
      ctx.rotate(-0.16 + sway * 0.06 - lunge * 0.14);
      ctx.beginPath();
      ctx.moveTo(-2, -4.4);
      ctx.quadraticCurveTo(15, -8.4, 27, -2 + sway * 1.8);
      ctx.quadraticCurveTo(16, 3.4, 0, 5);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -8, 26, 5, p.shade, p.deep, "#160b10", 0.3, 0.68);
      ctx.fill();
      ink(ctx, 1.6);
      ctx.stroke();
      for (var ts = 0; ts < 3; ts++) {
        var ttx = 8 + ts * 6.4;
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.moveTo(ttx, -3.4 - ts * 0.5);
        ctx.lineTo(ttx + 2.2, -9.4 + ts * 1.4);
        ctx.lineTo(ttx + 4, -3.8 - ts * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (isSpawn) {
      ctx.save();
      ctx.translate(6, hipY + 1);
      ctx.rotate(-0.12 + sway * 0.06);
      ctx.beginPath();
      ctx.moveTo(-1, -3.4);
      ctx.quadraticCurveTo(16, -6.4, 30, 2 + sway * 2);
      ctx.quadraticCurveTo(17, 4.2, 0, 4.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 0, -6, 28, 4, p.hi, p.body, p.shade, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.6);
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(26, 0 + sway * 2);
      ctx.lineTo(35, -5 + sway * 2);
      ctx.lineTo(30, 5 + sway * 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 小鬼翅膀
    if (isImp) {
      bipedWing(ctx, p, 1, shoY + 4, 1, t + 1.1, wind);
      bipedWing(ctx, p, -1, shoY + 4, -1, t, wind);
    }

    // 远侧手臂（压在本体后面）
    if (isYeti) {
      var fwX = bw * 0.9 + wind * 3 + lunge * 3;
      var fwY = -14 - wind * 22 + lunge * 4;
      bipedArm(ctx, p, bw * 0.55, shoY + 4, bw * 1.0, shoY + 13 - wind * 9, fwX, fwY, { dark: true, big: true, fist: true });
      ctx.fillStyle = rgba("#bff2ff", 0.3);
      ctx.beginPath();
      ctx.ellipse(fwX - 1, fwY + 2, 6, 2.4, 0.1, 0, TAU);
      ctx.fill();
    } else if (isScale) {
      bipedArm(ctx, p, bw * 0.5, shoY + 4, bw * 0.92, shoY + 12, bw * 0.95, shoY + 22, { dark: true, claw: true });
      drawScaleCleaver(ctx, p, bw * 0.95, shoY + 22, wind, lunge);
    } else if (isSpawn) {
      bipedArm(ctx, p, bw * 0.5, shoY + 4, bw * 0.9, shoY + 12, bw * 0.88, shoY + 22, { dark: true, claw: true });
    } else if (isImp) {
      bipedArm(ctx, p, bw * 0.5, shoY + 4, bw * 0.85, shoY + 11, bw * 0.8, shoY + 19, { dark: true, claw: true, clawCol: "#3a1c14" });
    } else {
      bipedArm(ctx, p, bw * 0.5, shoY + 4, bw * 0.85, shoY + 15, bw * 0.6, shoY + 24, { dark: true, claw: true, clawCol: "#d9d2b6" });
      for (var bb = 0; bb < 4; bb++) {
        ctx.beginPath();
        ctx.arc(bw * 0.55 + Math.sin(t * 1.6 + bb) * 1.2, shoY + 27 + bb * 2.4, 1.4, 0, TAU);
        ctx.fillStyle = "#d8d0b4";
        ctx.fill();
      }
    }

    // 远侧腿
    if (!isPriest) {
      bipedLeg(ctx, p, 4.6, hipY, -walk, { dark: true, big: isYeti, wind: wind, lunge: lunge, stride: stride });
      celEllipse(ctx, 0, hipY + 1.5, bw * 0.8, 5.8, p.hi, p.body, p.shade, 0, 1.6);
    }

    // 躯干
    ctx.beginPath();
    if (isPriest) {
      ctx.moveTo(-bw * 0.9, shoY + 2);
      ctx.quadraticCurveTo(-bw * 1.05, shoY + 16, -bw * 0.8, hipY + 6);
      ctx.quadraticCurveTo(0, hipY + 10, bw * 0.8, hipY + 6);
      ctx.quadraticCurveTo(bw * 1.02, shoY + 15, bw * 0.9, shoY + 1);
      ctx.quadraticCurveTo(0, shoY - 5, -bw * 0.9, shoY + 2);
    } else {
      ctx.moveTo(-bw * 0.9, shoY + 2);
      ctx.quadraticCurveTo(-bw * 1.08, shoY + 16, -bw * 0.72, hipY + 4);
      ctx.quadraticCurveTo(0, hipY + 8, bw * 0.76, hipY + 3);
      ctx.quadraticCurveTo(bw * 1.08, shoY + 13, bw * 0.9, shoY + 1);
      ctx.quadraticCurveTo(0, shoY - 6, -bw * 0.9, shoY + 2);
    }
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -bw, shoY - 4, bw, hipY + 6, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 2.1);
    ctx.stroke();

    // 胸腹亮面
    ctx.fillStyle = rgba(mix(p.body, "#ffe9d2", 0.38), isPriest ? 0.28 : 0.44);
    ctx.beginPath();
    ctx.ellipse(-bw * 0.16, (shoY + hipY) * 0.5 + 2, bw * 0.52, 8.4, 0.06, 0, TAU);
    ctx.fill();

    if (!isPriest) {
      ctx.strokeStyle = rgba(p.deep, 0.4);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.3, hipY - 8);
      ctx.lineTo(bw * 0.1, hipY - 8);
      ctx.moveTo(-bw * 0.3, hipY - 13);
      ctx.lineTo(bw * 0.1, hipY - 13);
      ctx.stroke();
      bipedLeg(ctx, p, -4.6, hipY, walk, { front: true, big: isYeti, wind: wind, lunge: lunge, stride: stride });
    }

    // 腰布 / 战裙 / 腰毛
    if (isImp) {
      ctx.beginPath();
      ctx.moveTo(-7.4, hipY + 1);
      ctx.quadraticCurveTo(-8, hipY + 8, -6, hipY + 11);
      ctx.lineTo(7, hipY + 10);
      ctx.quadraticCurveTo(8, hipY + 5, 7, hipY);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, hipY, 8, hipY + 11, mix(p.accent, "#e8b070", 0.4), p.accent, mix(p.accent, "#3a1408", 0.55), 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.3, "#3a1408");
      ctx.stroke();
    } else if (isScale || isSpawn) {
      ctx.beginPath();
      ctx.moveTo(-bw * 0.8, hipY + 1);
      ctx.lineTo(-bw * 0.95, hipY + 10);
      ctx.lineTo(-bw * 0.35, hipY + 13);
      ctx.lineTo(0, hipY + 9);
      ctx.lineTo(bw * 0.55, hipY + 13);
      ctx.lineTo(bw * 0.85, hipY + 9);
      ctx.lineTo(bw * 0.75, hipY);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -bw, hipY, bw, hipY + 13, p.shade, p.deep, "#160b10", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.5);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.5);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.5, hipY + 4);
      ctx.lineTo(-bw * 0.2, hipY + 11);
      ctx.moveTo(bw * 0.3, hipY + 4);
      ctx.lineTo(bw * 0.4, hipY + 11);
      ctx.stroke();
    } else if (isYeti) {
      for (var wf = 0; wf < 5; wf++) {
        var wx = -bw * 0.7 + wf * (bw * 1.4 / 4);
        ctx.beginPath();
        ctx.moveTo(wx - 2.4, hipY + 3);
        ctx.lineTo(wx, hipY + 9);
        ctx.lineTo(wx + 2.4, hipY + 3);
        ctx.closePath();
        ctx.fillStyle = wf % 2 ? p.hi : p.shade;
        ctx.fill();
        ink(ctx, 1);
        ctx.stroke();
      }
    }

    // 祭司长袍
    if (isPriest) {
      var hem = Math.sin(t * 1.5 + m.seed) * 2.4;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.95, shoY + 10);
      ctx.quadraticCurveTo(-bw * 1.5, -12, -bw * 1.9 + hem, -0.6);
      ctx.lineTo(-bw * 1.25, -3.4);
      ctx.lineTo(-bw * 1.05 + hem * 0.4, -0.2);
      ctx.lineTo(-bw * 0.4, -3.8);
      ctx.lineTo(0, -0.4);
      ctx.lineTo(bw * 0.6, -3.6);
      ctx.lineTo(bw * 1.15 + hem * 0.4, -0.2);
      ctx.lineTo(bw * 1.4, -3.4);
      ctx.lineTo(bw * 1.8 + hem, -0.6);
      ctx.quadraticCurveTo(bw * 1.45, -12, bw * 0.95, shoY + 10);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -bw * 1.8, shoY, bw * 1.8, 0, p.hi, p.body, p.shade, 0.28, 0.74);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.deep, 0.5);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.45, hipY + 4);
      ctx.quadraticCurveTo(-bw * 0.8, -12, -bw * 1.2 + hem * 0.5, -1.5);
      ctx.moveTo(bw * 0.35, hipY + 4);
      ctx.quadraticCurveTo(bw * 0.7, -12, bw * 1.0 + hem * 0.5, -1.5);
      ctx.stroke();
      ctx.strokeStyle = mix(p.accent, "#8a7a4a", 0.55);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.95, hipY - 2);
      ctx.quadraticCurveTo(0, hipY + 1.5, bw * 0.95, hipY - 2);
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(bw * 0.2, hipY);
      ctx.lineTo(bw * 0.2, -12 - Math.abs(hem) * 0.4);
      ctx.lineTo(bw * 0.55, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#d8d0b4";
      for (var rb = 0; rb < 3; rb++) {
        ctx.beginPath();
        ctx.ellipse(-bw * 0.5 + rb * 2.4, -14 + rb * 2.4, 0.9, 2.4, 0.2, 0, TAU);
        ctx.fill();
      }
    }

    // 甲片与皮毛毛领
    if (isSpawn) {
      ctx.strokeStyle = rgba(p.deep, 0.7);
      ctx.lineWidth = 1.4;
      for (var sc = 0; sc < 3; sc++) {
        ctx.beginPath();
        ctx.arc(-bw * 0.1, shoY + 8 + sc * 5, bw * 0.62, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      ctx.fillStyle = rgba(p.accent, 0.25);
      ctx.beginPath();
      ctx.ellipse(-bw * 0.2, shoY + 16, bw * 0.42, 5, 0.05, 0, Math.PI);
      ctx.fill();
      for (var sp2 = -1; sp2 <= 1; sp2 += 2) {
        celEllipse(ctx, sp2 * bw * 0.85, shoY + 2.6, 5.4, 4.4, p.hi, p.shade, p.deep, sp2 * 0.2, 1.4);
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.moveTo(sp2 * bw * 0.85 - 2, shoY - 1);
        ctx.lineTo(sp2 * bw * 0.98, shoY - 8);
        ctx.lineTo(sp2 * bw * 1.08, shoY + 1);
        ctx.closePath();
        ctx.fill();
      }
      for (var ds = 0; ds < 4; ds++) {
        var dx = bw * 0.55 + ds * 1.7;
        var dy = shoY + 8 + ds * 5.2;
        ctx.beginPath();
        ctx.moveTo(dx - 2.4, dy);
        ctx.lineTo(dx + 1.2, dy - 6 + ds * 0.8);
        ctx.lineTo(dx + 2.8, dy);
        ctx.closePath();
        ctx.fillStyle = ds === 0 ? p.accent : p.shade;
        ctx.fill();
        ink(ctx, 1);
        ctx.stroke();
      }
    }
    if (isScale) {
      ctx.beginPath();
      ctx.moveTo(-bw * 0.6, shoY + 5);
      ctx.quadraticCurveTo(-bw * 0.9, shoY + 15, -bw * 0.4, shoY + 22);
      ctx.lineTo(bw * 0.52, shoY + 21);
      ctx.quadraticCurveTo(bw * 0.82, shoY + 11, bw * 0.55, shoY + 4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -bw, shoY + 2, bw, shoY + 22, mix(p.body, "#ffffff", 0.16), mix(p.body, "#000000", 0.22), p.deep, 0.3, 0.66);
      ctx.fill();
      ink(ctx, 1.7);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.75);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.28, shoY + 7);
      ctx.lineTo(-bw * 0.12, shoY + 13);
      ctx.lineTo(-bw * 0.3, shoY + 18);
      ctx.moveTo(-bw * 0.12, shoY + 13);
      ctx.lineTo(bw * 0.18, shoY + 11);
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rgba(p.accent, 0.3);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      celEllipse(ctx, -bw * 0.88, shoY + 3, 6.8, 5.4, p.hi, p.shade, p.deep, -0.25, 1.6);
      celEllipse(ctx, bw * 0.88, shoY + 2, 6.8, 5.4, p.hi, p.shade, p.deep, 0.25, 1.6);
      ctx.fillStyle = p.shade;
      for (var sk = -1; sk <= 1; sk += 2) {
        ctx.beginPath();
        ctx.moveTo(sk * bw * 0.72, shoY - 1);
        ctx.lineTo(sk * bw * 1.18, shoY - 10);
        ctx.lineTo(sk * bw * 1.0, shoY + 2);
        ctx.closePath();
        ctx.fill();
        ink(ctx, 1.2);
        ctx.stroke();
      }
    }
    if (isYeti) {
      for (var yf = 0; yf < 7; yf++) {
        var yfx = -bw * 0.95 + yf * (bw * 1.9 / 6);
        var yfy = shoY + 1 + Math.sin(yf * 1.3) * 2;
        ctx.beginPath();
        ctx.moveTo(yfx - 3, yfy + 2);
        ctx.lineTo(yfx + Math.sin(yf * 2.1) * 2, yfy - 7 - (yf % 2) * 2);
        ctx.lineTo(yfx + 3, yfy + 2);
        ctx.closePath();
        ctx.fillStyle = yf % 2 ? p.shade : p.hi;
        ctx.fill();
        ink(ctx, 1.2);
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(p.deep, 0.3);
      ctx.lineWidth = 1.3;
      for (var cf = 0; cf < 4; cf++) {
        ctx.beginPath();
        ctx.moveTo(-bw * 0.4 + cf * 3.4, shoY + 9);
        ctx.quadraticCurveTo(-bw * 0.3 + cf * 3.4, shoY + 16, -bw * 0.45 + cf * 3.4, shoY + 22);
        ctx.stroke();
      }
      for (var ic = 0; ic < 3; ic++) {
        var icx = bw * 0.72 + ic * 1.4;
        var icy = shoY + 6 + ic * 6;
        ctx.beginPath();
        ctx.moveTo(icx - 2, icy);
        ctx.lineTo(icx + 3.2, icy - 8 - ic * 1.6);
        ctx.lineTo(icx + 3.6, icy);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, icx, icy - 16, icx + 4, icy, "#ffffff", mix(p.accent, "#bfe8ff", 0.4), "#6f9aa8", 0.3, 0.7);
        ctx.fill();
        ink(ctx, 1, "#3a5a66");
        ctx.stroke();
      }
    }
    if (isImp) {
      ctx.strokeStyle = rgba(p.deep, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.4, shoY + 12);
      ctx.quadraticCurveTo(-bw * 0.2, shoY + 15, -bw * 0.4, shoY + 18);
      ctx.moveTo(-bw * 0.35, shoY + 6);
      ctx.quadraticCurveTo(-bw * 0.1, shoY + 9, -bw * 0.35, shoY + 12);
      ctx.stroke();
      glow(ctx, -2, hipY - 2, 10, p.accent, 0.16);
    }

    // 脖子
    if (isImp) {
      limb(ctx, -1, shoY + 2, headX + 2, headY + 6, 4.6, 3.8, p.hi, p.body, p.shade, 1.6);
    } else if (isYeti) {
      limb(ctx, 0, shoY + 2, headX + 1, headY + 5, 6.4, 5.2, p.hi, p.body, p.shade, 1.8);
    } else if (isSpawn) {
      limb(ctx, 1, shoY + 1, headX + 4, headY + 4, 5.2, 4.2, p.hi, p.body, p.shade, 1.8);
      for (var nf = 0; nf < 3; nf++) {
        var nfx = 2 + nf * 1.4;
        var nfy = shoY - 2 - nf * 3;
        ctx.beginPath();
        ctx.moveTo(nfx, nfy);
        ctx.lineTo(nfx + 5.4, nfy - 3.4);
        ctx.lineTo(nfx + 2.4, nfy + 2);
        ctx.closePath();
        ctx.fillStyle = p.accent;
        ctx.fill();
        ink(ctx, 0.9);
        ctx.stroke();
      }
    } else if (isScale) {
      limb(ctx, 0, shoY + 2, headX + 2, headY + 6, 5.4, 4.6, p.hi, p.body, p.shade, 1.7);
      ctx.strokeStyle = rgba(p.accent, 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(headX + 1, headY + 10, 5.4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      limb(ctx, 0, shoY + 1, headX + 2, headY + 6, 4.2, 3.4, p.hi, p.body, p.shade, 1.5);
    }

    // 头
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(tiltHead);
    if (isImp) bipedImpHead(ctx, p, wind, lunge, hurt, t, m.seed);
    else if (isYeti) bipedYetiHead(ctx, p, wind, lunge, hurt, t, m.seed);
    else if (isSpawn) bipedSpawnHead(ctx, p, wind, lunge, hurt, t, m.seed);
    else if (isScale) bipedScaleHead(ctx, p, wind, lunge, hurt, t, m.seed);
    else bipedPriestHead(ctx, p, wind, lunge, hurt, t, m.seed);
    ctx.restore();

    // 近侧手臂与武器
    if (isImp) {
      var nwx = -16 - lunge * 8 + wind * 2 + atk * 1.5;
      var nwy = -33 - wind * 8 + lunge * 2;
      bipedArm(ctx, p, -bw * 0.8, shoY + 4, -11 - wind * 1.5, shoY + 10 - wind * 3, nwx, nwy, { claw: true, clawCol: "#3a1c14" });
      var ox = nwx - 3.2, oy = nwy - 2.4;
      var orbR = 4.4 + wind * 1.6;
      glow(ctx, ox, oy, 18 + wind * 10, p.accent, 0.32 + wind * 0.16);
      var og = ctx.createRadialGradient(ox - 1.2, oy - 1.4, 0.5, ox, oy, orbR + 1.6);
      og.addColorStop(0, "#fff6d0");
      og.addColorStop(0.5, p.accent);
      og.addColorStop(1, "#8a2408");
      ctx.beginPath();
      ctx.arc(ox, oy, orbR, 0, TAU);
      ctx.fillStyle = og;
      ctx.fill();
      ctx.fillStyle = rgba("#ffd27a", 0.85);
      ctx.beginPath();
      ctx.moveTo(ox + orbR * 0.4, oy - orbR);
      ctx.quadraticCurveTo(ox + 3.4, oy - 9 - Math.sin(t * 13) * 1.4, ox + 1.4, oy - 11);
      ctx.quadraticCurveTo(ox - 0.6, oy - 6.4, ox - orbR * 0.5, oy - orbR * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgba(p.accent, 0.75);
      for (var em = 0; em < 3; em++) {
        var ea = t * 2.4 + em * 2.1 + m.seed;
        ctx.beginPath();
        ctx.arc(ox + Math.cos(ea) * (7 + em), oy - 4 + Math.sin(ea * 1.4) * 6, 0.9, 0, TAU);
        ctx.fill();
      }
    } else if (isYeti) {
      var ynx = -16 - lunge * 16 - wind * 4 + atk * 2;
      var yny = -13 - wind * 30 + lunge * 6;
      bipedArm(ctx, p, -bw * 0.6, shoY + 4, -14 - wind * 2, -29 - wind * 6, ynx, yny, { big: true, fist: true });
      glow(ctx, ynx - 1, yny + 1, 12, "#bff2ff", 0.14 + wind * 0.18);
      ctx.fillStyle = rgba("#dff8ff", 0.35);
      ctx.beginPath();
      ctx.ellipse(ynx - 1, yny - 1, 5.6, 2.4, 0.2, 0, TAU);
      ctx.fill();
    } else if (isScale) {
      var shx = -bw * 0.95 - lunge * 3 - wind;
      var shy = shoY + 14 - wind * 4;
      bipedArm(ctx, p, -bw * 0.7, shoY + 4, -bw * 1.02, shoY + 11 - wind * 2, shx, shy, {});
      ctx.save();
      ctx.translate(-bw * 1.1 - lunge * 4, shoY + 15 - wind * 5);
      ctx.rotate(-0.08 + wind * 0.12);
      ctx.beginPath();
      ctx.moveTo(-6.4, -13);
      ctx.quadraticCurveTo(6.4, -15, 8, -4);
      ctx.quadraticCurveTo(6.8, 10.4, 0, 15.4);
      ctx.quadraticCurveTo(-7, 9.4, -8, -4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -15, 8, 15, mix(p.body, "#e8ecf0", 0.25), p.shade, p.deep, 0.28, 0.66);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.8);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.moveTo(-3.4, -2);
      ctx.lineTo(3.6, -2);
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(2.6, -18);
      ctx.lineTo(4.6, -12.4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(p.accent, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4.4, 4);
      ctx.lineTo(-1.4, 6.4);
      ctx.lineTo(-2.6, 10);
      ctx.stroke();
      ctx.restore();
    } else if (isSpawn) {
      var gripX = -12 + wind * 3 - lunge * 7;
      var gripY = -35 - wind * 3 + lunge * 4;
      var tipX = gripX - 9 + wind * 9 - lunge * 17;
      var tipY = gripY - 24 - wind * 6 + lunge * 15;
      var tailX = gripX + (gripX - tipX) * 0.42;
      var tailY = gripY + (gripY - tipY) * 0.42;
      ctx.strokeStyle = "#4a3020";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.6);
      ctx.lineWidth = 1;
      for (var wb = 0; wb < 3; wb++) {
        var wbx = gripX + (tipX - gripX) * (0.12 + wb * 0.1);
        var wby = gripY + (tipY - gripY) * (0.12 + wb * 0.1);
        ctx.beginPath();
        ctx.moveTo(wbx - 2, wby - 1);
        ctx.lineTo(wbx + 2, wby + 1.6);
        ctx.stroke();
      }
      var ang = Math.atan2(tipY - gripY, tipX - gripX);
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(ang + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(4.2, -4, 3.2, 4.4);
      ctx.lineTo(0, 7.4);
      ctx.lineTo(-3.2, 4.4);
      ctx.quadraticCurveTo(-4.2, -4, 0, -10);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -4, -10, 4, 7, "#f4f6f4", "#a8b4b8", "#4e5a60", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.2, "#1a2026");
      ctx.stroke();
      ctx.restore();
      bipedArm(ctx, p, -bw * 0.72, shoY + 4, -bw * 0.7 + wind * 1.5, shoY + 10 - wind * 2, gripX, gripY, { claw: true });
    } else {
      var pgx = -10 - lunge * 3;
      var pgy = -34 - wind * 8 + lunge * 2;
      bipedArm(ctx, p, -bw * 0.7, shoY + 4, -bw * 0.85, shoY + 11 - wind * 3, pgx, pgy, { claw: true, clawCol: "#d9d2b6" });
      var staffTopX = pgx - 2 - wind * 2;
      var staffTopY = pgy - 24 - wind * 4;
      ctx.strokeStyle = "#5b4a34";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pgx + 1, pgy + 26);
      ctx.lineTo(staffTopX, staffTopY);
      ctx.stroke();
      ctx.save();
      ctx.translate(staffTopX, staffTopY);
      ctx.rotate(-0.1);
      ctx.fillStyle = "#e8e2cc";
      ctx.beginPath();
      ctx.arc(0, -3, 4.6, 0, TAU);
      ctx.fill();
      ink(ctx, 1.2, "#3a3428");
      ctx.stroke();
      ctx.fillStyle = "#1a1a12";
      ctx.beginPath();
      ctx.arc(-1.6, -3.8, 1.1, 0, TAU);
      ctx.arc(1.6, -3.8, 1.1, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#d8d0b4";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2.6, -7.2);
      ctx.lineTo(-4.6, -11.4);
      ctx.moveTo(2.6, -7.2);
      ctx.lineTo(4.6, -11.4);
      ctx.stroke();
      glow(ctx, 0, -3, 14 + wind * 8, p.accent, 0.28);
      ctx.restore();
      celEllipse(ctx, pgx, pgy, 3, 2.6, p.hi, p.body, p.shade, 0, 1.2);
      ctx.save();
      ctx.scale(1, 0.3);
      runeRing(ctx, 0, -2, 26, p.accent, t, 5, 0.22);
      ctx.restore();
    }

    // 雪怪吐息
    if (isYeti && wind > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var bp = 0; bp < 3; bp++) {
        var bph = (t * 0.8 + bp * 0.33) % 1;
        ctx.fillStyle = rgba("#cfefff", 0.2 * (1 - bph) * wind);
        ctx.beginPath();
        ctx.arc(headX - 9 - bph * 10, headY + 4 + bph * 4, 1.6 + bph * 3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawYeti(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var atk = pose.atk || 0;
    var walk = m.moving ? Math.sin(t * 7.4 + m.seed) : Math.sin(t * 1.9 + m.seed) * 0.15;
    var breathe = Math.sin(t * 2.2 + m.seed);
    var hipY = -20 + wind * 1.6;
    var shoY = -45 + breathe * 0.6 + wind * 2.4;
    var headY = -55 + breathe * 0.8 + wind * 3;
    var headX = -7 - lunge * 2;
    var ice = "#dff8ff";

    // 远腿
    bipedLeg(ctx, p, 6.4, hipY, -walk, { dark: true, big: true, stride: 4.8, wind: wind, lunge: lunge });
    // 远臂
    var fwx = 14 + wind * 3 + lunge * 3 + hurt * 3;
    var fwy = -10 - wind * 28 + lunge * 6;
    bipedArm(ctx, p, 9.5, shoY + 3, 15, shoY + 12 - wind * 8, fwx, fwy, { dark: true, big: true, fist: true });
    yetiCuff(ctx, p, fwx, fwy, 1);

    // 躯干：一整块隆起的剪影
    ctx.beginPath();
    ctx.moveTo(-9, shoY + 9);
    ctx.quadraticCurveTo(-17, shoY + 24, -12, hipY + 4);
    ctx.quadraticCurveTo(-3, hipY + 10, 5, hipY + 7);
    ctx.quadraticCurveTo(13, hipY + 9, 16, hipY);
    ctx.quadraticCurveTo(22, shoY + 6, 15, shoY - 4);
    ctx.quadraticCurveTo(10, shoY - 13, 2, shoY - 11);
    ctx.quadraticCurveTo(-6, shoY - 12, -9, shoY + 9);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -12, shoY - 12, 14, hipY + 8, p.hi, p.body, p.shade, 0.3, 0.68);
    ctx.fill();
    ink(ctx, 2.4);
    ctx.stroke();

    // 腹部浅毛
    ctx.fillStyle = rgba(mix(p.body, "#dfeef2", 0.42), 0.38);
    ctx.beginPath();
    ctx.ellipse(-2, -27, 8.4, 11, 0.05, 0, TAU);
    ctx.fill();

    // 三大块毛团，避免满身碎毛
    celEllipse(ctx, 9.6, shoY - 1.6, 7.2, 6.6, p.hi, p.body, p.shade, -0.3, 1.4);
    celEllipse(ctx, -3.4, shoY - 4.4, 6.4, 5.4, p.hi, p.body, p.shade, 0.15, 1.3);
    celEllipse(ctx, 12.4, hipY + 2, 5.4, 5.6, p.hi, p.body, p.shade, -0.2, 1.2);

    // 毛流
    ctx.strokeStyle = rgba(p.deep, 0.22);
    ctx.lineWidth = 1.1;
    for (var fu = 0; fu < 7; fu++) {
      var fx = -10 + fu * 3.4;
      var fy = shoY + 8 + (fu % 3) * 6;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 1.4, fy + 3.2, fx - 0.6, fy + 6.4);
      ctx.stroke();
    }

    // 背上冰刺
    var shards = [[14, shoY - 4, 12], [8.6, shoY - 10, 8.6], [16.4, hipY + 2, 6.4]];
    for (var ic = 0; ic < shards.length; ic++) {
      var sx = shards[ic][0], sy = shards[ic][1], sh = shards[ic][2];
      ctx.beginPath();
      ctx.moveTo(sx - 2.4, sy);
      ctx.lineTo(sx + 1.2, sy - sh);
      ctx.lineTo(sx + 3, sy - 0.8);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, sx, sy - sh, sx + 3, sy, "#ffffff", mix(p.accent, "#cfeeff", 0.4), "#5d8696", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1, "#334f5c");
      ctx.stroke();
    }

    // 近腿
    bipedLeg(ctx, p, -6.4, hipY, walk, { front: true, big: true, stride: 4.8, wind: wind, lunge: lunge });

    // 脖子
    limb(ctx, 0, shoY + 1, headX + 1, headY + 5, 6.4, 5.4, p.hi, p.body, p.shade, 1.7);

    // 头
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(-hurt * 0.2 + wind * 0.08 - lunge * 0.18);

    // 头侧的大毛团
    celEllipse(ctx, 5.6, 2.6, 5, 4.8, p.shade, p.body, p.deep, -0.2, 1.3);
    celEllipse(ctx, -6.2, 3.4, 4.2, 4.4, p.shade, p.body, p.deep, 0.25, 1.2);

    // 头颅
    ctx.beginPath();
    ctx.moveTo(6, 4.4);
    ctx.quadraticCurveTo(8.4, -1.6, 5.4, -5.8);
    ctx.quadraticCurveTo(1.8, -8.6, -2.6, -7);
    ctx.quadraticCurveTo(-7, -5.6, -7.8, -1.4);
    ctx.quadraticCurveTo(-8, 2.4, -5.4, 4.4);
    ctx.quadraticCurveTo(-0.2, 7.2, 6, 4.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -7.8, -8.6, 8.4, 7.2, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.8);
    ctx.stroke();

    // 眉骨
    ctx.beginPath();
    ctx.moveTo(-7.2, -3.8);
    ctx.quadraticCurveTo(-1.6, -6.6, 5, -4.4);
    ctx.quadraticCurveTo(1, -2.2, -6.6, -1.4);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1);
    ctx.stroke();

    // 眼
    monsterEyes(ctx, -0.6, -1.6, 2.9, 1.35, p.eye, p.accent, -0.1 - hurt * 0.25);

    // 鼻
    ctx.fillStyle = "#33424a";
    ctx.beginPath();
    ctx.ellipse(-4, 2, 2.6, 1.6, -0.18, 0, TAU);
    ctx.fill();
    ink(ctx, 0.9, "#18242a");
    ctx.stroke();

    // 嘴
    var open = 0.1 + lunge * 0.5;
    ctx.save();
    ctx.translate(-0.8, 4.2);
    ctx.rotate(-open * 0.55);
    ctx.beginPath();
    ctx.moveTo(2, -1.2);
    ctx.quadraticCurveTo(-4.6, -0.2, -6.8, 1.6);
    ctx.quadraticCurveTo(-4.2, 4, 2, 3);
    ctx.closePath();
    ctx.fillStyle = "#2a181f";
    ctx.fill();
    ink(ctx, 1, "#140b0f");
    ctx.stroke();
    ctx.fillStyle = "#e6ddc8";
    ctx.beginPath();
    ctx.moveTo(-5.4, 1.3);
    ctx.lineTo(-5.9, -2.6);
    ctx.lineTo(-4.4, 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 上獠牙
    ctx.fillStyle = "#e6ddc8";
    ctx.beginPath();
    ctx.moveTo(-4.6, 3);
    ctx.lineTo(-4.1, 5.8);
    ctx.lineTo(-3.4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.4, 2.8);
    ctx.lineTo(0.8, 5, 1.4, 2.8);
    ctx.closePath();
    ctx.fill();

    // 冰冠
    ctx.beginPath();
    ctx.moveTo(-3.8, -6.4);
    ctx.lineTo(-2.4, -13.8);
    ctx.lineTo(-0.6, -7);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -3.8, -13.8, 0, -6.4, "#ffffff", mix(p.accent, "#bfe8ff", 0.35), "#5d8696", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 0.9, "#334f5c");
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1.4, -6.6);
    ctx.lineTo(3.6, -12);
    ctx.lineTo(4.8, -6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 1.2, -12, 4.8, -6, "#ffffff", mix(p.accent, "#cfeeff", 0.3), "#5d8696", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 0.9, "#334f5c");
    ctx.stroke();

    if (wind > 0.1) glow(ctx, -6, 4, 10, "#cfefff", 0.1 + wind * 0.14);
    ctx.restore();

    // 近臂
    var ynx = -16 - lunge * 11 - wind * 2 + atk * 2 + hurt * 4;
    var yny = -10 - wind * 33 + lunge * 6 + hurt * 2;
    bipedArm(ctx, p, -9.5, shoY + 3, -15, shoY + 11 - wind * 9, ynx, yny, { big: true, fist: true });
    yetiCuff(ctx, p, ynx, yny, 0);

    // 拳霜
    glow(ctx, ynx - 1, yny + 1, 11, "#bff2ff", 0.08 + wind * 0.2);
    ctx.fillStyle = rgba("#dff8ff", 0.26);
    ctx.beginPath();
    ctx.ellipse(ynx - 1, yny - 3, 5.4, 2.2, 0.2, 0, TAU);
    ctx.fill();

    // 扑击拖出的冷光
    if (lunge > 0.25) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rgba("#cfefff", 0.15 * lunge);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-12, shoY + 10);
      ctx.quadraticCurveTo(-18, shoY + 24, ynx, yny);
      ctx.stroke();
      ctx.restore();
    }

    // 背脊轮廓光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(ice, 0.22);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15.4, shoY - 3.4);
    ctx.quadraticCurveTo(10, shoY - 12, 2, shoY - 10);
    ctx.stroke();
    ctx.restore();

    // 吐息
    if (wind > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var bp = 0; bp < 3; bp++) {
        var bph = (t * 0.8 + bp * 0.33) % 1;
        ctx.fillStyle = rgba("#cfefff", 0.18 * (1 - bph) * wind);
        ctx.beginPath();
        ctx.arc(headX - 10 - bph * 10, headY + 4 + bph * 4, 1.6 + bph * 3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function yetiCuff(ctx, p, x, y, dark) {
    ctx.fillStyle = dark ? p.deep : p.shade;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 5 + i * 4.4, y - 6.4);
      ctx.lineTo(x - 2.6 + i * 4.4, y + 1.6);
      ctx.lineTo(x - 0.2 + i * 4.4, y - 6.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawPriest(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var atk = pose.atk || 0;
    var sway = Math.sin(t * 1.4 + m.seed);
    var hover = Math.sin(t * 1.9 + m.seed) * 0.8;
    var shoY = -50 + hover * 0.5;
    var headY = -67 + hover;
    var headX = -2;
    var hem = sway * 2.4;
    var clothHi = mix(p.hi, "#e8f0d8", 0.18);

    // 远侧手（骨珠）
    bipedArm(ctx, p, 6.5, shoY + 4, 10, shoY + 15, 6.5, shoY + 25, { dark: true, claw: true, clawCol: "#cfc6a8" });
    for (var bb = 0; bb < 4; bb++) {
      ctx.beginPath();
      ctx.arc(6 + Math.sin(t * 1.6 + bb) * 1.2, shoY + 28 + bb * 2.4, 1.3, 0, TAU);
      ctx.fillStyle = "#cfc6a8";
      ctx.fill();
    }

    // 袍身：窄肩、下摆散开
    ctx.beginPath();
    ctx.moveTo(-8.2, shoY + 2);
    ctx.quadraticCurveTo(-10.6, -32, -15.4 + hem, -1.6);
    ctx.lineTo(-13, -4.6);
    ctx.lineTo(-10.8, -0.9);
    ctx.lineTo(-8.2, -4.2);
    ctx.lineTo(-5.6, -0.4);
    ctx.lineTo(-3, -4.4);
    ctx.lineTo(-0.4, -0.2);
    ctx.lineTo(2.2, -4.4);
    ctx.lineTo(4.8, -0.6);
    ctx.lineTo(7.4, -4.6);
    ctx.lineTo(10.2, -1);
    ctx.lineTo(12.8, -4.4);
    ctx.lineTo(15.2 + hem, -1.2);
    ctx.quadraticCurveTo(10.8, -32, 8.2, shoY + 2);
    ctx.quadraticCurveTo(0, shoY - 4, -8.2, shoY + 2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -15, shoY - 4, 15, 0, clothHi, p.body, p.shade, 0.28, 0.74);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    // 前襟内衬
    ctx.beginPath();
    ctx.moveTo(-3.4, shoY + 3);
    ctx.quadraticCurveTo(-4.6, -30, -5.4, -1.8);
    ctx.lineTo(0, -1);
    ctx.lineTo(5.2, -2);
    ctx.quadraticCurveTo(4.4, -30, 3.4, shoY + 3);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -5, shoY, 5, 0, mix(p.body, "#f0f6dc", 0.24), mix(p.body, p.shade, 0.3), p.shade, 0.3, 0.7);
    ctx.fill();
    ctx.strokeStyle = rgba(p.deep, 0.45);
    ctx.lineWidth = 1;
    ctx.stroke();

    // 衣褶
    ctx.strokeStyle = rgba(p.deep, 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6.4, -34);
    ctx.quadraticCurveTo(-8.6, -16, -11 + hem * 0.5, -2.4);
    ctx.moveTo(6.4, -34);
    ctx.quadraticCurveTo(8.6, -16, 11 + hem * 0.5, -2.4);
    ctx.stroke();

    // 腰绳
    ctx.strokeStyle = "#9a8a5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8.4, -31);
    ctx.quadraticCurveTo(0, -28.6, 8.4, -31);
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(2.4, -30);
    ctx.lineTo(2.4, -16);
    ctx.lineTo(4.8, -17.4);
    ctx.closePath();
    ctx.fill();

    // 肩部披巾
    ctx.beginPath();
    ctx.moveTo(-9.4, shoY + 2);
    ctx.quadraticCurveTo(-7, shoY + 10, -1.4, shoY + 8.6);
    ctx.quadraticCurveTo(4, shoY + 11, 9.4, shoY + 1);
    ctx.quadraticCurveTo(0, shoY - 4, -9.4, shoY + 2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -9, shoY - 2, 9, shoY + 11, mix(clothHi, "#ffffff", 0.1), p.body, p.deep, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    // 脖子与头
    limb(ctx, 0, shoY + 1, headX + 1, headY + 7, 3.8, 3.2, p.hi, p.body, p.shade, 1.4);

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(-hurt * 0.22 + wind * 0.05 - lunge * 0.14);

    // 高兜帽
    ctx.beginPath();
    ctx.moveTo(-11.4, 12);
    ctx.quadraticCurveTo(-13.4, -6, -3.6, -18.6);
    ctx.quadraticCurveTo(0.6, -21.4, 4.6, -17.4);
    ctx.quadraticCurveTo(13.4, -7, 11.6, 12);
    ctx.quadraticCurveTo(7.4, 9, 6, 2.6);
    ctx.quadraticCurveTo(2, -1.6, -2.4, 1.4);
    ctx.quadraticCurveTo(-7, 4, -7.6, 10);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -12, -21, 12, 12, clothHi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();
    // 兜帽内沿的暗影
    ctx.beginPath();
    ctx.ellipse(-1.2, 1, 7.4, 8.2, -0.1, 0, TAU);
    ctx.fillStyle = "#080a07";
    ctx.fill();

    // 骨面具
    ctx.beginPath();
    ctx.moveTo(-7.2, -3.4);
    ctx.quadraticCurveTo(-5.6, -9.2, 0.4, -8.4);
    ctx.quadraticCurveTo(4.6, -7.6, 4.4, -2.2);
    ctx.quadraticCurveTo(2.2, 0.4, 1, 3);
    ctx.lineTo(-3.6, 8.2);
    ctx.lineTo(-5.8, 2.2);
    ctx.quadraticCurveTo(-7, -0.2, -7.2, -3.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -7.2, -9.2, 4.6, 8.2, "#efe7cf", "#ccc0a0", "#7e7256", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.2, "#2e281e");
    ctx.stroke();

    // 眼窝与眼火
    ctx.fillStyle = "#0e0c08";
    ctx.beginPath();
    ctx.ellipse(-4, -2.6, 1.6, 2, -0.2, 0, TAU);
    ctx.ellipse(0.8, -2.8, 1.4, 1.8, -0.2, 0, TAU);
    ctx.fill();
    glow(ctx, -4, -2.6, 7, p.accent, 0.4);
    glow(ctx, 0.8, -2.8, 6, p.accent, 0.32);
    ctx.fillStyle = p.eye;
    ctx.beginPath();
    ctx.ellipse(-4, -2.6, 0.65, 1.05, 0, 0, TAU);
    ctx.ellipse(0.8, -2.8, 0.6, 0.95, 0, 0, TAU);
    ctx.fill();

    // 牙缝
    ctx.strokeStyle = "#8a7f62";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-2.2, 2.2);
    ctx.lineTo(-2.6, 4.4);
    ctx.moveTo(-0.4, 2.4);
    ctx.lineTo(-0.6, 4.6);
    ctx.stroke();

    // 骨角
    ctx.strokeStyle = "#ddd2b4";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1.4, -8);
    ctx.quadraticCurveTo(-3.2, -13, -7.2, -15);
    ctx.moveTo(-1.4, -11.8);
    ctx.lineTo(-4.8, -13.2);
    ctx.moveTo(2.4, -7.8);
    ctx.quadraticCurveTo(4.2, -12.4, 8.2, -14.2);
    ctx.moveTo(2.4, -11.2);
    ctx.lineTo(5.6, -12.6);
    ctx.stroke();

    if (wind > 0.2) glow(ctx, -2, -2.2, 13 + wind * 8, p.accent, 0.16 + wind * 0.2);
    ctx.restore();

    // 法杖与近手
    var pgx = -9.5 - lunge * 3;
    var pgy = -38 - wind * 7 + lunge * 2;
    var topX = pgx - 4 - wind * 2 - lunge * 8;
    var topY = pgy - 31 - wind * 4;
    ctx.strokeStyle = "#4c3f2c";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(pgx + 6, pgy + 30);
    ctx.lineTo(topX, topY);
    ctx.stroke();
    ctx.strokeStyle = rgba("#c8b98e", 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pgx + 5.4, pgy + 28);
    ctx.lineTo(topX + 0.4, topY + 2);
    ctx.stroke();
    // 杖头骨笼
    ctx.save();
    ctx.translate(topX, topY);
    ctx.rotate(-0.08);
    ctx.fillStyle = "#e4dcc4";
    ctx.beginPath();
    ctx.arc(0, -3, 4.4, 0, TAU);
    ctx.fill();
    ink(ctx, 1.1, "#2e281e");
    ctx.stroke();
    ctx.fillStyle = "#17150e";
    ctx.beginPath();
    ctx.arc(-1.5, -3.6, 1.05, 0, TAU);
    ctx.arc(1.6, -3.6, 1.05, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#d5c9aa";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-2.4, -7);
    ctx.lineTo(-4.4, -11);
    ctx.moveTo(2.6, -7);
    ctx.lineTo(4.6, -11);
    ctx.stroke();
    glow(ctx, 0, -3, 15 + wind * 10, p.accent, 0.34);
    ctx.fillStyle = rgba(p.accent, 0.8);
    ctx.beginPath();
    ctx.ellipse(0, -3.4, 1.5, 2.4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 近臂 + 宽袖
    bipedArm(ctx, p, -7, shoY + 4, -10.5, shoY + 13 - wind * 3, pgx, pgy, { claw: true, clawCol: "#cfc6a8" });
    ctx.beginPath();
    ctx.moveTo(-6.4, shoY + 2);
    ctx.quadraticCurveTo(-14, shoY + 12, -11.6 + wind * 1.4, shoY + 22);
    ctx.quadraticCurveTo(-8.4, shoY + 16, -5.4, shoY + 14);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, shoY + 2, -5, shoY + 22, clothHi, p.body, p.shade, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 1.3);
    ctx.stroke();

    // 脚下符文
    ctx.save();
    ctx.scale(1, 0.3);
    runeRing(ctx, 0, -2, 25, p.accent, t, 5, 0.2);
    ctx.restore();

    // 漂浮的骨片符文
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var rg = 0; rg < 3; rg++) {
      var ra = t * 0.9 + rg * 2.1 + m.seed;
      var rx = Math.cos(ra) * 17;
      var ry = -26 + Math.sin(ra * 1.3) * 9;
      ctx.fillStyle = rgba(p.accent, 0.3);
      ctx.beginPath();
      ctx.ellipse(rx, ry, 1.1, 2.2, ra, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function bipedLeg(ctx, p, hx, hy, ph, o) {
    o = o || {};
    var swing = Math.sin(ph);
    var lift = Math.max(0, Math.sin(ph));
    var crouch = (o.wind || 0) * (o.big ? 2.6 : 2);
    var reach = (o.lunge || 0) * (o.front ? 3.6 : 0.9);
    var stride = o.stride || 4.5;
    var kneeX = hx - 1.2 - swing * stride * 0.42 - crouch * 0.3 - reach * 0.4;
    var kneeY = hy + 12.4 - lift * 1.2 + crouch * 0.55;
    var footX = hx - 3 - swing * stride - reach;
    var footY = -1.2 - lift * 2.2 + crouch * 0.25;
    var hi = o.dark ? p.shade : p.hi;
    var base = o.dark ? p.shade : p.body;
    var shade = o.dark ? p.deep : p.shade;
    var thick = o.big ? 4.6 : 3.1;

    ctx.save();
    ctx.translate((hx + kneeX) * 0.5, (hy + kneeY) * 0.5);
    ctx.rotate(Math.atan2(kneeY - hy, kneeX - hx) - Math.PI / 2);
    var half = Math.abs(kneeY - hy) * 0.55;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.big ? 6.4 : 4.6, half + 1.6, 0, 0, TAU);
    ctx.fillStyle = cel(ctx, 0, -half - 1.6, 0, half + 1.6, hi, base, shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();
    ctx.restore();

    limb(ctx, kneeX, kneeY, footX, footY - 1, thick, o.big ? 3.4 : 2.4, hi, base, shade, 1.4);

    var toe = o.big ? 7.4 : 5.4;
    ctx.beginPath();
    ctx.moveTo(footX - toe, -0.2);
    ctx.lineTo(footX - toe + 0.4, footY - 2.4);
    ctx.quadraticCurveTo(footX - 2, footY - 3.6, footX + 3.4, footY - 2.2);
    ctx.lineTo(footX + 4.8, -0.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, footX, -3.6, footX, 0, hi, base, shade, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.3);
    ctx.stroke();

    var claws = o.big ? 3 : 2;
    ctx.fillStyle = o.clawCol || "#e2d8c2";
    for (var c = 0; c < claws; c++) {
      var cx = footX - toe + 1 + c * (o.big ? 2.6 : 3.2);
      ctx.beginPath();
      ctx.moveTo(cx, footY - 3);
      ctx.lineTo(cx + 1.1, 0.6);
      ctx.lineTo(cx + 2.2, footY - 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  function bipedArm(ctx, p, sx, sy, ex, ey, wx, wy, o) {
    o = o || {};
    var hi = o.dark ? p.shade : p.hi;
    var base = o.dark ? p.shade : p.body;
    var shade = o.dark ? p.deep : p.shade;
    var aw = o.big ? 5.2 : 3.2;
    var bw2 = o.big ? 4.2 : 2.6;

    celEllipse(ctx, sx, sy, aw * 1.1, aw * 1.02, hi, base, shade, 0, 1.5);
    limb(ctx, sx, sy, ex, ey, aw, bw2, hi, base, shade, 1.5);
    celEllipse(ctx, ex, ey, bw2 * 1.1, bw2, hi, base, shade, 0, 1.2);
    limb(ctx, ex, ey, wx, wy, bw2, bw2 * 0.82, base, shade, p.deep, 1.4);

    if (o.fist) {
      celEllipse(ctx, wx, wy + 0.6, o.big ? 6.8 : 4.2, o.big ? 5.8 : 3.6, hi, base, shade, 0.12, 1.6);
      ctx.strokeStyle = rgba(p.deep, 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx - 2.6, wy - 2.4);
      ctx.lineTo(wx - 2.6, wy + 2.6);
      ctx.moveTo(wx + 0.6, wy - 2.8);
      ctx.lineTo(wx + 0.6, wy + 2.8);
      ctx.stroke();
    } else {
      celEllipse(ctx, wx, wy, o.big ? 4.2 : 3, o.big ? 3.8 : 2.7, hi, base, shade, 0, 1.3);
      if (o.claw) {
        ctx.fillStyle = o.clawCol || "#e6ddc8";
        for (var c = 0; c < 3; c++) {
          var cxx = wx - 2.2 + c * 1.7;
          ctx.beginPath();
          ctx.moveTo(cxx, wy + 0.4);
          ctx.lineTo(cxx - 1.2 + c * 0.2, wy + 3.2);
          ctx.lineTo(cxx + 0.6, wy + 2.2);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function bipedWing(ctx, p, x, y, side, t, wind) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.rotate(-0.32 + Math.sin(t * 4.6) * 0.14 - wind * 0.22);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(9, -14, 22, -20);
    ctx.quadraticCurveTo(19, -10, 24, -2);
    ctx.quadraticCurveTo(18, -4, 19, 6);
    ctx.quadraticCurveTo(12, -1, 8, 10);
    ctx.quadraticCurveTo(3, 2, 0, 2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, -26, 26, 8, mix(p.body, "#000", 0.38), p.shade, p.deep, 0.32, 0.7);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.deep, 0.85);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(1, 1);
    ctx.lineTo(21, -19);
    ctx.moveTo(1, 1);
    ctx.lineTo(23, -2);
    ctx.moveTo(1, 1);
    ctx.lineTo(18, 5);
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(22, -20);
    ctx.lineTo(26, -24);
    ctx.lineTo(23, -17);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawScaleCleaver(ctx, p, x, y, wind, lunge) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.22 - wind * 0.2 + lunge * 0.5);
    ctx.strokeStyle = "#3a2a24";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(-12, -26, -6, -38);
    ctx.lineTo(0, -33);
    ctx.lineTo(5, -37);
    ctx.quadraticCurveTo(4, -24, 2.6, -16);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -12, -38, 5, -16, "#e8ecec", "#9aa6a6", "#4e5a5c", 0.3, 0.68);
    ctx.fill();
    ink(ctx, 1.4, "#1e2426");
    ctx.stroke();
    ctx.strokeStyle = rgba(p.accent, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -28);
    ctx.lineTo(-4, -26);
    ctx.lineTo(-6, -22);
    ctx.stroke();
    ctx.restore();
  }

  function bipedImpHead(ctx, p, wind, lunge, hurt, t, seed) {
    var open = 0.12 + lunge * 0.5 + wind * 0.14;

    ctx.beginPath();
    ctx.moveTo(-1, -2);
    ctx.quadraticCurveTo(6, -9, 12, -8);
    ctx.quadraticCurveTo(9, -1, 3, 2);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.3);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.deep, 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, -1);
    ctx.lineTo(9, -6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2, -6);
    ctx.quadraticCurveTo(5, -15, 14, -18);
    ctx.quadraticCurveTo(10, -11, 7, -4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 1, -18, 14, -4, mix(p.deep, "#e2d2b8", 0.3), p.deep, "#120806", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(5, 7);
    ctx.quadraticCurveTo(9.4, 1, 7.6, -5.6);
    ctx.quadraticCurveTo(4, -9, -1, -8);
    ctx.quadraticCurveTo(-7, -7, -8.4, -2);
    ctx.quadraticCurveTo(-9, 1.6, -6, 4);
    ctx.quadraticCurveTo(-1, 8.4, 5, 7);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -9, -9, 8, 8, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, -1.4);
    ctx.quadraticCurveTo(-10.6, -0.6, -12.6, 2.6);
    ctx.quadraticCurveTo(-10.6, 5, -5.4, 3.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, -1, -5, 4, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 1.4);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, 2.2);
    ctx.quadraticCurveTo(-9, 2.8, -11.8, 3.4);
    ctx.quadraticCurveTo(-9.4, 6.4, -5, 5.4);
    ctx.closePath();
    ctx.fillStyle = "#2a0f14";
    ctx.fill();

    ctx.save();
    ctx.translate(-4.4, 3.8);
    ctx.rotate(-open * 0.8);
    ctx.beginPath();
    ctx.moveTo(0, -0.8);
    ctx.quadraticCurveTo(-4.4, 1.2, -6.8, 2.6);
    ctx.quadraticCurveTo(-4.4, 5.2, 0.4, 3.8);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.fillStyle = "#efe6d2";
    ctx.beginPath();
    ctx.moveTo(-5.4, 2.2);
    ctx.lineTo(-4.8, -1.4);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#efe6d2";
    ctx.beginPath();
    ctx.moveTo(-10.2, 2.6);
    ctx.lineTo(-9.8, 6.2);
    ctx.lineTo(-9, 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7.6, 2.8);
    ctx.lineTo(-7.2, 5.8);
    ctx.lineTo(-6.4, 2.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2a1014";
    ctx.beginPath();
    ctx.ellipse(-11.4, 1.2, 1.5, 1.1, -0.2, 0, TAU);
    ctx.fill();

    monsterEyes(ctx, -2.2, -2.2, 3.3, 2.1, p.eye, p.accent, -0.2 - hurt * 0.3);
    ctx.strokeStyle = rgba(p.deep, 0.95);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6.6, -5.2);
    ctx.lineTo(-2.4, -4.2);
    ctx.stroke();

    ctx.strokeStyle = rgba(p.accent, 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2.6, -6.4);
    ctx.lineTo(4.2, -3.4);
    ctx.lineTo(3, -1.2);
    ctx.moveTo(5.4, -4.6);
    ctx.lineTo(6.6, -2.6);
    ctx.stroke();
    glow(ctx, 2, -2, 6, p.accent, 0.12);
  }

  function bipedYetiHead(ctx, p, wind, lunge, hurt, t, seed) {
    var open = 0.1 + lunge * 0.4;

    for (var i = 0; i < 10; i++) {
      var a = -Math.PI * 0.98 + i * (Math.PI * 1.96 / 9);
      var ca = Math.cos(a), sa = Math.sin(a);
      var bx = ca * 7.6, by = sa * 7.6 - 1;
      var tx = ca * 13.6, ty = sa * 13.6 - 1;
      var px = -sa * 2.5, py = ca * 2.5;
      ctx.beginPath();
      ctx.moveTo(bx - px, by - py);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx + px, by + py);
      ctx.closePath();
      ctx.fillStyle = i % 2 ? p.shade : p.hi;
      ctx.fill();
      ink(ctx, 1, "#253038");
      ctx.stroke();
    }

    celEllipse(ctx, 0, -0.4, 7.4, 6.8, p.hi, p.body, p.shade, 0, 1.8);

    ctx.beginPath();
    ctx.moveTo(-6.6, -3.8);
    ctx.quadraticCurveTo(-1, -6.6, 5.4, -4);
    ctx.quadraticCurveTo(1, -2, -6, -1.4);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();

    monsterEyes(ctx, 0, -1.6, 3.3, 1.6, p.eye, p.accent, -0.08);

    ctx.fillStyle = "#4a5a62";
    ctx.beginPath();
    ctx.ellipse(-3, 2.2, 2.6, 1.7, -0.18, 0, TAU);
    ctx.fill();
    ink(ctx, 1, "#26343c");
    ctx.stroke();

    ctx.save();
    ctx.translate(-0.6, 4.4);
    ctx.rotate(-open * 0.55);
    ctx.beginPath();
    ctx.moveTo(2, -1.2);
    ctx.quadraticCurveTo(-4.6, -0.4, -6.4, 1.4);
    ctx.quadraticCurveTo(-4, 3.8, 2, 2.8);
    ctx.closePath();
    ctx.fillStyle = "#3a2028";
    ctx.fill();
    ink(ctx, 1.1, "#1a1014");
    ctx.stroke();
    ctx.fillStyle = "#efe8d8";
    ctx.beginPath();
    ctx.moveTo(-5.4, 1.2);
    ctx.lineTo(-5.8, -2.8);
    ctx.lineTo(-4.4, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#efe8d8";
    ctx.beginPath();
    ctx.moveTo(-4.6, 3);
    ctx.lineTo(-4, 5.6);
    ctx.lineTo(-3.4, 3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3.8, -6.6);
    ctx.lineTo(-2.4, -13.4);
    ctx.lineTo(-0.6, -7.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -3.8, -13.4, 0, -6.6, "#ffffff", mix(p.accent, "#bfe8ff", 0.35), "#6f9aa8", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1, "#3a5a66");
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1, -6.8);
    ctx.lineTo(3.4, -11.8);
    ctx.lineTo(4.6, -6.2);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1, "#3a5a66");
    ctx.stroke();

    if (wind > 0.1) glow(ctx, -6, 4, 10, "#cfefff", 0.14 + wind * 0.15);
  }

  function bipedSpawnHead(ctx, p, wind, lunge, hurt, t, seed) {
    var open = 0.08 + lunge * 0.5 + wind * 0.1;

    for (var h = 0; h < 2; h++) {
      ctx.beginPath();
      ctx.moveTo(1 + h * 2.4, -6 + h);
      ctx.quadraticCurveTo(8 + h * 2, -16 - h, 18 + h * 2.6, -14 + h * 1.4);
      ctx.quadraticCurveTo(11 + h * 2, -9, 8 + h * 2, -3 + h);
      ctx.closePath();
      ctx.fillStyle = h === 0
        ? cel(ctx, 0, -17, 18, -3, mix(p.deep, "#d8c4a4", 0.3), p.deep, "#140a08", 0.3, 0.7)
        : p.shade;
      ctx.fill();
      ink(ctx, 1.2);
      ctx.stroke();
    }

    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(3, 2);
    ctx.lineTo(11, 6);
    ctx.lineTo(4, 8.4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, 7);
    ctx.quadraticCurveTo(9.8, 1, 8, -5.4);
    ctx.quadraticCurveTo(3.4, -9.6, -2.4, -7.8);
    ctx.quadraticCurveTo(-9.6, -6.2, -13.4, -1.6);
    ctx.lineTo(-16.6, 1.2);
    ctx.lineTo(-13.6, 3.2);
    ctx.quadraticCurveTo(-9.4, 3.4, -6.4, 5.6);
    ctx.quadraticCurveTo(-1, 9.4, 5, 7);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -16, -9, 8, 9, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-13.4, 3);
    ctx.lineTo(-4.4, 3.4);
    ctx.lineTo(-6.2, 6.4);
    ctx.lineTo(-12.4, 5.2);
    ctx.closePath();
    ctx.fillStyle = "#2a0d12";
    ctx.fill();

    ctx.save();
    ctx.translate(-4.2, 4.4);
    ctx.rotate(-open * 0.7);
    ctx.beginPath();
    ctx.moveTo(0, -1.2);
    ctx.quadraticCurveTo(-6.4, 0.4, -9.4, 2);
    ctx.quadraticCurveTo(-6.2, 4.8, 0.4, 3.4);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.3);
    ctx.stroke();
    ctx.fillStyle = "#efe8d8";
    for (var d = 0; d < 3; d++) {
      ctx.beginPath();
      ctx.moveTo(-8 + d * 2.8, 1.6);
      ctx.lineTo(-7.4 + d * 2.8, -1.4);
      ctx.lineTo(-6.8 + d * 2.8, 1.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "#efe8d8";
    for (var u = 0; u < 4; u++) {
      ctx.beginPath();
      ctx.moveTo(-12.6 + u * 2.4, 3.2);
      ctx.lineTo(-12.2 + u * 2.4, 6.4 - u * 0.3);
      ctx.lineTo(-11.8 + u * 2.4, 3.2);
      ctx.closePath();
      ctx.fill();
    }

    monsterEyes(ctx, -3.4, -2, 3.4, 2.1, p.eye, p.accent, -0.16 - hurt * 0.3);
    ctx.strokeStyle = rgba(p.deep, 0.9);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7.6, -4.6);
    ctx.lineTo(-3.4, -4);
    ctx.moveTo(0.2, -4.2);
    ctx.lineTo(3.6, -5.4);
    ctx.stroke();
    ctx.fillStyle = "#2a1014";
    ctx.beginPath();
    ctx.ellipse(-14.2, 1.4, 1.2, 0.9, -0.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba(p.deep, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1.4, 1.4);
    ctx.quadraticCurveTo(3.2, 3.6, 2, 6);
    ctx.moveTo(-1.4, 0.6);
    ctx.quadraticCurveTo(0.4, 2.8, -0.6, 5);
    ctx.stroke();
    glow(ctx, 1, -7, 8, p.accent, 0.16 + wind * 0.12);
  }

  function bipedScaleHead(ctx, p, wind, lunge, hurt, t, seed) {
    var open = 0.06 + lunge * 0.45;

    ctx.beginPath();
    ctx.moveTo(-3.6, -6.8);
    ctx.quadraticCurveTo(0.4, -15.4, 10.4, -14.6);
    ctx.lineTo(7.8, -9.6);
    ctx.lineTo(12.6, -7.6);
    ctx.lineTo(6.2, -3);
    ctx.quadraticCurveTo(1, -5.8, -3.6, -6.8);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -4, -15, 12, -3, mix(p.accent, "#fff0d8", 0.3), p.accent, mix(p.accent, p.deep, 0.6), 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4.6, 7);
    ctx.quadraticCurveTo(9.2, 1.6, 7.6, -4.6);
    ctx.quadraticCurveTo(3, -8.4, -2.6, -6.6);
    ctx.quadraticCurveTo(-8.6, -5.2, -11.4, -0.6);
    ctx.lineTo(-12.6, 2.6);
    ctx.lineTo(-8.6, 3.4);
    ctx.quadraticCurveTo(-5.6, 4.2, -3.6, 6.2);
    ctx.quadraticCurveTo(0.6, 8.6, 4.6, 7);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, -8, 8, 9, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(2.6, -5);
    ctx.quadraticCurveTo(7.4, -3, 6.4, 4.4);
    ctx.quadraticCurveTo(2, 3.6, 0, 0);
    ctx.closePath();
    ctx.fillStyle = mix(p.shade, p.deep, 0.4);
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.accent, 0.65);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(4.2, -2.4);
    ctx.lineTo(4.8, 1.2);
    ctx.lineTo(3.4, 3.4);
    ctx.stroke();

    ctx.save();
    ctx.translate(-3.4, 3.8);
    ctx.rotate(-open * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(-4.8, 0.2, -7.2, 1.8);
    ctx.quadraticCurveTo(-4.4, 4.2, 0.2, 3);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#efe8d8";
    for (var u = 0; u < 3; u++) {
      ctx.beginPath();
      ctx.moveTo(-9.6 + u * 2.6, 2.8);
      ctx.lineTo(-9.2 + u * 2.6, 5.8);
      ctx.lineTo(-8.8 + u * 2.6, 2.8);
      ctx.closePath();
      ctx.fill();
    }

    monsterEyes(ctx, -2.8, -2.2, 3, 1.9, p.eye, p.accent, -0.24 - hurt * 0.3);
    ctx.strokeStyle = rgba(p.deep, 0.95);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.4, -4.8);
    ctx.lineTo(-2.2, -4);
    ctx.stroke();

    ctx.strokeStyle = rgba(p.accent, 0.7);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6.4, 0.4);
    ctx.lineTo(-4.4, 1.4);
    ctx.lineTo(-5.4, 3.2);
    ctx.stroke();
  }

  function bipedPriestHead(ctx, p, wind, lunge, hurt, t, seed) {
    ctx.beginPath();
    ctx.moveTo(-15.4, 12);
    ctx.quadraticCurveTo(-17.4, -5, -4, -17.4);
    ctx.quadraticCurveTo(1, -20, 5.4, -14.2);
    ctx.quadraticCurveTo(16.4, -4, 14.6, 12);
    ctx.quadraticCurveTo(8, 9.4, 6, 2.4);
    ctx.quadraticCurveTo(2, -2, -3, 1.4);
    ctx.quadraticCurveTo(-8.6, 4.4, -9.4, 10);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -16, -20, 14, 12, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-1.4, 0.4, 8, 8.6, -0.1, 0, TAU);
    ctx.fillStyle = "#0a0a08";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-7.8, -3.6);
    ctx.quadraticCurveTo(-6, -9.6, 0.4, -8.4);
    ctx.quadraticCurveTo(5, -7.4, 4.6, -2);
    ctx.quadraticCurveTo(2.4, 0.4, 1.2, 3.2);
    ctx.lineTo(-3.4, 8.4);
    ctx.lineTo(-6.2, 2.4);
    ctx.quadraticCurveTo(-7.6, 0, -7.8, -3.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -8, -9.6, 5, 8.4, "#f0e8d0", "#cfc4a4", "#8a7f62", 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.3, "#3a3428");
    ctx.stroke();

    ctx.fillStyle = "#12100a";
    ctx.beginPath();
    ctx.ellipse(-4.4, -2.8, 1.7, 2.1, -0.2, 0, TAU);
    ctx.ellipse(0.8, -3, 1.5, 1.9, -0.2, 0, TAU);
    ctx.fill();
    glow(ctx, -4.4, -2.8, 7, p.accent, 0.35);
    glow(ctx, 0.8, -3, 6, p.accent, 0.3);
    ctx.fillStyle = p.eye;
    ctx.beginPath();
    ctx.ellipse(-4.4, -2.8, 0.7, 1.1, 0, 0, TAU);
    ctx.ellipse(0.8, -3, 0.65, 1, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = "#8a7f62";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-2.4, 2.4);
    ctx.lineTo(-2.8, 4.6);
    ctx.moveTo(-0.4, 2.6);
    ctx.lineTo(-0.6, 4.8);
    ctx.stroke();

    ctx.strokeStyle = "#e0d6ba";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1.6, -8.2);
    ctx.quadraticCurveTo(-3.4, -13, -7.4, -15);
    ctx.moveTo(-1.6, -12);
    ctx.lineTo(-5, -13.4);
    ctx.moveTo(2.6, -8);
    ctx.quadraticCurveTo(4.4, -12.6, 8.4, -14.4);
    ctx.moveTo(2.6, -11.4);
    ctx.lineTo(5.8, -12.8);
    ctx.stroke();

    ctx.fillStyle = "#d8d0b4";
    for (var b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.ellipse(10.8, 2 + b * 2.6, 1.1, 1.9, 0.2, 0, TAU);
      ctx.fill();
    }

    if (wind > 0.2) glow(ctx, -2, -2.4, 14 + wind * 8, p.accent, 0.16 + wind * 0.2);
  }

  /* ------------------------------ 蜘蛛 ------------------------------ */

  function drawSpider(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var walk = m.moving ? Math.sin(t * 9 + m.seed) : Math.sin(t * 2 + m.seed) * 0.25;
    var breathe = Math.sin(t * 2.4 + m.seed);
    var rise = wind * 2.4 - lunge * 1.4 + hurt * 1.4;
    var bodyY = -19 - rise - Math.abs(walk) * 0.6;
    var isFrost = m.def.id === "frostspider";

    function leg(side, i, back) {
      var ph = walk * 1.1 + i * 1.15 + (back ? 1.4 : 0) + (side > 0 ? Math.PI : 0);
      var lift = Math.max(0, Math.sin(ph)) * (2.2 + i * 0.3);
      var step = Math.cos(ph) * 2.6;
      var front = i < 2;
      var hipX = side * (5.4 + i * 0.9);
      var hipY = bodyY + 2.4 + i * 0.7;
      var kneeX = side * (16 + i * 4.6) + step * 0.5;
      var kneeY = bodyY - 13 - i * 2.4 - lift * 1.3 + (front ? wind * 7 : wind * 1.5);
      var footX = side * (25 + i * 6.6) + step - lunge * (front ? 6 : 1.5);
      var footY = -1 - lift + (front ? wind * 2 : 0);
      var hi = side > 0 ? p.shade : p.hi;
      var base = side > 0 ? p.shade : p.body;
      var shade = side > 0 ? p.deep : p.shade;

      limb(ctx, hipX, hipY, hipX + side * 4.4, hipY - 3.4, 3.6, 3, hi, base, shade, 1.4);
      limb(ctx, hipX + side * 4.4, hipY - 3.4, kneeX, kneeY, 3.1, 2, hi, base, shade, 1.4);
      limb(ctx, kneeX, kneeY, footX, footY - 1.2, 2, 1.1, base, shade, p.deep, 1.2);
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.arc(kneeX, kneeY, 2.1, 0, TAU);
      ctx.fill();

      if (side < 0) {
        ctx.strokeStyle = rgba(p.deep, 0.8);
        ctx.lineWidth = 0.8;
        for (var s = 0; s < 3; s++) {
          var sx = U.lerp(hipX, kneeX, 0.38 + s * 0.18);
          var sy = U.lerp(hipY, kneeY, 0.38 + s * 0.18);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - side * 1.8, sy - 3.2 + s);
          ctx.stroke();
        }
      }
      // 跗爪
      ctx.strokeStyle = p.deep;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(footX, footY - 1.4);
      ctx.lineTo(footX - side * 1.4, footY + 1);
      ctx.stroke();
    }

    // 远侧四腿
    for (var i = 0; i < 4; i++) leg(1, i, i >= 2);

    // 腹部
    var abX = 13.5, abY = bodyY - 4.6;
    var pulse = 1 + Math.sin(t * 2.8 + m.seed) * 0.02;
    ctx.beginPath();
    ctx.ellipse(abX, abY, 14 * pulse, 11.6 * pulse, -0.16, 0, TAU);
    ctx.fillStyle = cel(ctx, abX, abY - 12, abX, abY + 12, p.hi, p.body, p.shade, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    // 腹部纹：菱形 + 发光点，越靠后越暗
    ctx.save();
    ctx.translate(abX, abY);
    ctx.rotate(-0.16);
    ctx.beginPath();
    ctx.moveTo(-1.6, -9.4);
    ctx.lineTo(4.8, -2.4);
    ctx.lineTo(-0.6, 8.2);
    ctx.lineTo(-6.2, -1.2);
    ctx.closePath();
    ctx.fillStyle = rgba(p.accent, isFrost ? 0.4 : 0.55);
    ctx.fill();
    ctx.strokeStyle = rgba(p.accent, 0.3);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = rgba(p.glow, 0.8);
    for (var sp = 0; sp < 3; sp++) {
      ctx.beginPath();
      ctx.arc(-7 + sp * 7, 6.6 - Math.abs(sp - 1) * 2.4, 0.9, 0, TAU);
      ctx.fill();
    }
    // 绒毛
    ctx.strokeStyle = rgba(p.deep, 0.5);
    ctx.lineWidth = 0.7;
    for (var hr = 0; hr < 7; hr++) {
      var ha = -2.3 + hr * 0.22;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ha) * 12.4, Math.sin(ha) * 10.4);
      ctx.lineTo(Math.cos(ha) * 15.2, Math.sin(ha) * 12.8);
      ctx.stroke();
    }
    ctx.restore();

    // 丝囊
    ctx.fillStyle = p.deep;
    ctx.beginPath();
    ctx.ellipse(25, abY + 4.4, 3.6, 2.4, -0.5, 0, TAU);
    ctx.fill();

    // 头胸
    var hx = -6.4, hy = bodyY + 1.6;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 9.8, 8.4, 0.12, 0, TAU);
    ctx.fillStyle = cel(ctx, hx, hy - 9, hx, hy + 9, p.hi, p.body, p.shade, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();

    // 头胸甲纹
    ctx.strokeStyle = rgba(p.deep, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx + 1.6, hy - 6.8);
    ctx.quadraticCurveTo(hx + 4.4, hy, hx + 1.2, hy + 5.6);
    ctx.stroke();

    // 眼：两颗主眼 + 四颗副眼
    var eyePulse = 1 + wind * 0.2;
    glow(ctx, hx - 4.2, hy - 2.2, 12, p.glow, 0.22 + wind * 0.2);
    function eDot(ex, ey, er) {
      ctx.fillStyle = p.eye;
      ctx.beginPath();
      ctx.ellipse(ex, ey, er * eyePulse, er * 1.15 * eyePulse, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(6,5,10,0.9)";
      ctx.beginPath();
      ctx.ellipse(ex, ey + 0.2, er * 0.28, er * 0.9, 0, 0, TAU);
      ctx.fill();
    }
    eDot(hx - 4.6, hy - 2.4, 1.7);
    eDot(hx - 0.6, hy - 3, 1.4);
    eDot(hx - 6.4, hy - 0.4, 0.8);
    eDot(hx - 2.2, hy - 0.8, 0.7);
    eDot(hx + 1.8, hy - 1.2, 0.6);

    // 螯肢与毒牙
    var open = wind * 0.5;
    for (var f = -1; f <= 1; f += 2) {
      ctx.save();
      ctx.translate(hx - 7.4, hy + 3.4);
      ctx.rotate(f * (0.16 + open * 0.4));
      ctx.beginPath();
      ctx.moveTo(0, -1.4);
      ctx.quadraticCurveTo(-4.6, 1.2, -4.2, 5.4);
      ctx.quadraticCurveTo(-2.4, 2.4, 1.2, 1.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -4.4, -1, 1.2, 5.4, p.hi, p.body, p.shade, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1);
      ctx.stroke();
      // 牙尖
      ctx.strokeStyle = "#e8e0cc";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3.6, 4.4);
      ctx.quadraticCurveTo(-4.6, 6.6, -3.4, 8);
      ctx.stroke();
      ctx.restore();
    }
    // 毒光
    if (m.def.ranged || isFrost) {
      glow(ctx, hx - 10, hy + 8, 10 + wind * 6, p.accent, 0.16 + wind * 0.2);
    }

    // 触肢
    for (var pp = -1; pp <= 1; pp += 2) {
      limb(ctx, hx - 4, hy + 5, hx - 8.4, hy + 10 + pp, 1.8, 1.2, p.hi, p.body, p.shade, 0.9);
    }

    // 近侧四腿
    for (var j = 0; j < 4; j++) leg(-1, j, j >= 2);

    // 冰晶（冰晶蛛）
    if (isFrost) {
      ctx.fillStyle = rgba("#dff8ff", 0.7);
      for (var icr = 0; icr < 4; icr++) {
        var ia = icr * 1.4 + m.seed;
        ctx.beginPath();
        ctx.moveTo(abX + Math.cos(ia) * 6, abY + Math.sin(ia) * 4);
        ctx.lineTo(abX + Math.cos(ia) * 11, abY + Math.sin(ia) * 8 - 3);
        ctx.lineTo(abX + Math.cos(ia) * 11 + 1.6, abY + Math.sin(ia) * 8 + 0.6);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  /* ------------------------------ 石像 ------------------------------ */

  function drawGolemBoss(ctx, m, t, p, walk) {
    var breathe = Math.sin(t * 1.6 + m.seed) * 1.2;
    var hy = -64;

    // 背部岩刺
    var shards = [[-16, 26], [-2, 36], [13, 24]];
    for (var s = 0; s < shards.length; s++) {
      var sx = shards[s][0], sh = shards[s][1];
      ctx.beginPath();
      ctx.moveTo(sx - 7, -48);
      ctx.lineTo(sx + sx * 0.35, -48 - sh);
      ctx.lineTo(sx + 8, -46);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, sx - 8, -48 - sh, sx + 9, -44, p.hi, p.shade, p.deep, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
    }

    bossArm(ctx, p, -26, -50, -44, -18, true);

    // 粗壮石腿
    for (var side = -1; side <= 1; side += 2) {
      var sw = (side < 0 ? walk : -walk) * 2;
      ctx.beginPath();
      ctx.moveTo(side * 8, -14);
      ctx.lineTo(side * 9 + sw, -2);
      ctx.lineTo(side * 20 + sw, -1);
      ctx.lineTo(side * 19, -16);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, side * 8, -16, side * 20, 0, p.hi, side < 0 ? p.shade : p.body, p.deep, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 2.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(side * 15 + sw, -2, 8.5, 4, 0, 0, TAU);
      ctx.fillStyle = p.deep;
      ctx.fill();
      ink(ctx, 1.8);
      ctx.stroke();
    }

    // 宽肩驼背躯干
    ctx.beginPath();
    ctx.moveTo(-32, -46 + breathe * 0.3);
    ctx.lineTo(-26, -57);
    ctx.quadraticCurveTo(0, -65 + breathe * 0.4, 26, -57);
    ctx.lineTo(32, -46 + breathe * 0.3);
    ctx.lineTo(23, -30);
    ctx.lineTo(17, -12);
    ctx.lineTo(-17, -12);
    ctx.lineTo(-23, -30);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -32, -65, 32, -12, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 3);
    ctx.stroke();

    // 石板接缝
    ctx.strokeStyle = rgba(p.deep, 0.65);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-20, -40);
    ctx.lineTo(-6, -36);
    ctx.lineTo(2, -28);
    ctx.moveTo(10, -44);
    ctx.lineTo(16, -34);
    ctx.lineTo(9, -26);
    ctx.stroke();

    // 胸口熔裂
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(p.accent, 0.45);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-3, -54);
    ctx.lineTo(4, -42);
    ctx.lineTo(-3, -30);
    ctx.lineTo(4, -18);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.accent, 0.95);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
    glow(ctx, 0, -38, 42, p.accent, 0.16);

    // 肩甲
    for (var sd = -1; sd <= 1; sd += 2) {
      ctx.beginPath();
      ctx.moveTo(sd * 16, -60);
      ctx.lineTo(sd * 34, -58);
      ctx.lineTo(sd * 40, -46);
      ctx.lineTo(sd * 31, -38);
      ctx.lineTo(sd * 16, -44);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, sd * 16, -62, sd * 40, -38, p.hi, sd < 0 ? p.shade : p.body, p.deep, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 2.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sd * 24, -59);
      ctx.lineTo(sd * 33, -76);
      ctx.lineTo(sd * 36, -55);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, sd * 24, -76, sd * 37, -54, p.hi, p.shade, p.deep, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(p.accent, 0.55);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(sd * 26, -60);
      ctx.lineTo(sd * 32, -71);
      ctx.stroke();
    }

    // 岩石头颅（低陷在双肩之间）
    ctx.beginPath();
    ctx.moveTo(-11, hy + 8);
    ctx.lineTo(-13, hy - 3);
    ctx.lineTo(-7, hy - 10);
    ctx.lineTo(0, hy - 7);
    ctx.lineTo(8, hy - 11);
    ctx.lineTo(13, hy - 3);
    ctx.lineTo(11, hy + 8);
    ctx.lineTo(0, hy + 11);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, hy - 11, 13, hy + 11, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 2.4);
    ctx.stroke();

    // 发光眼缝
    for (var es = -1; es <= 1; es += 2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, es * 6, hy - 1, 9, p.accent, 0.4);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(es * 1.5, hy - 3);
      ctx.lineTo(es * 10, hy - 4);
      ctx.lineTo(es * 9, hy + 1);
      ctx.lineTo(es * 2, hy + 1.5);
      ctx.closePath();
      ctx.fillStyle = p.eye;
      ctx.fill();
      ink(ctx, 1, "#1a0d0a");
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(p.deep, 0.9);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11, hy - 5);
    ctx.lineTo(-2, hy - 3.5);
    ctx.moveTo(11, hy - 5);
    ctx.lineTo(2, hy - 3.5);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.accent, 0.45);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, hy + 7);
    ctx.lineTo(-2, hy + 5.5);
    ctx.lineTo(2, hy + 7.5);
    ctx.lineTo(6, hy + 6);
    ctx.stroke();

    // 王冠
    ctx.save();
    ctx.translate(0, hy - 8);
    ctx.scale(1.7, 1.7);
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-13, -12);
    ctx.lineTo(-4, -4);
    ctx.lineTo(0, -14);
    ctx.lineTo(4, -4);
    ctx.lineTo(13, -12);
    ctx.lineTo(8, 0);
    ctx.closePath();
    ctx.fillStyle = p.accent;
    ctx.fill();
    ink(ctx, 1.2, "#3a1a10");
    ctx.stroke();
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath();
    ctx.arc(0, -6, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
    glow(ctx, 0, hy - 20, 18, p.accent, 0.22);

    bossArm(ctx, p, 26, -50, 44, -16, false);

    // 余烬
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var e = 0; e < 5; e++) {
      var ey = -30 - ((t * 14 + e * 18) % 46);
      var ex = Math.sin(t * 1.3 + e * 2.1) * (10 + e * 4);
      ctx.fillStyle = rgba(p.accent, 0.5 * (1 - (-ey - 30) / 46));
      ctx.beginPath();
      ctx.arc(ex, ey, 1.2 + (e % 2) * 0.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    glow(ctx, 0, -34, 74, p.accent, 0.1);
  }

  function bossArm(ctx, p, sx, sy, hx, hy, back) {
    var ex = (sx + hx) * 0.5 + (back ? -7 : 7);
    var ey = (sy + hy) * 0.5 - 4;
    limb(ctx, sx, sy, ex, ey, 10, 8.5, p.hi, back ? p.shade : p.body, p.deep, 2.4);
    limb(ctx, ex, ey, hx, hy, 9, 8, p.hi, back ? p.shade : p.body, p.deep, 2.4);
    ctx.beginPath();
    ctx.ellipse(hx, hy + 4, 11.5, 10, 0.1, 0, TAU);
    ctx.fillStyle = cel(ctx, hx - 11, hy - 6, hx + 11, hy + 14, p.hi, back ? p.shade : p.body, p.deep, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 2.4);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.deep, 0.8);
    ctx.lineWidth = 1.4;
    for (var k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(hx + k * 4, hy + 7);
      ctx.lineTo(hx + k * 4.5, hy + 12);
      ctx.stroke();
    }
  }

  function drawGolem(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var isTreant = m.def.id === "treant";
    var isBoss = !!m.boss;
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;

    if (isBoss && !isTreant) { drawGolemBoss(ctx, m, t, p, m.moving ? Math.sin(t * 5 + m.seed) : 0); return; }

    var walk = m.moving ? Math.sin(t * 4.2 + m.seed) : Math.sin(t * 1.6 + m.seed) * 0.18;
    var breathe = Math.sin(t * 1.5 + m.seed);
    var stomp = m.moving ? Math.abs(Math.sin(t * 4.2 + m.seed)) : 0;
    var bob = breathe * 0.7 + stomp * 1.1;
    var hipY = -17 - bob * 0.4;
    var shoY = -42 - bob + wind * 1.4;
    var headY = -53 - bob + wind * 2.2;
    var coreCol = isTreant ? mix(p.accent, "#c8ff9a", 0.45) : mix(p.accent, "#ffb45a", 0.35);
    var moss = isTreant ? mix(p.accent, "#6f8f4a", 0.35) : null;

    // 远臂
    golemArm(ctx, p, 15, shoY + 2, 20, shoY + 14 - wind * 5,
      20 + wind * 2 + lunge * 2, -13 - wind * 16 + lunge * 2,
      true, isTreant, moss, coreCol);
    // 远腿
    golemLeg(ctx, p, 7, -walk, true, isTreant, moss);

    // 躯干：整块岩石
    ctx.beginPath();
    ctx.moveTo(-14, shoY + 2);
    ctx.quadraticCurveTo(-19, shoY + 16, -12, hipY + 1);
    ctx.lineTo(-6, hipY + 5);
    ctx.lineTo(7, hipY + 5);
    ctx.lineTo(13, hipY);
    ctx.quadraticCurveTo(19, shoY + 14, 14, shoY + 1);
    ctx.quadraticCurveTo(0, shoY - 6, -14, shoY + 2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -14, shoY - 4, 14, hipY + 5, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 2.6);
    ctx.stroke();

    // 胸甲石板
    ctx.beginPath();
    ctx.moveTo(-11, shoY + 4);
    ctx.lineTo(10.4, shoY + 3);
    ctx.lineTo(8.4, -24);
    ctx.lineTo(-8.6, -23);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -11, shoY + 3, 10, -22, mix(p.hi, "#ffffff", 0.1), mix(p.body, "#ffffff", 0.05), p.shade, 0.28, 0.66);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    // 腹部石板
    for (var sl = 0; sl < 2; sl++) {
      ctx.beginPath();
      ctx.moveTo(-8.4 + sl * 0.4, -21.6 + sl * 4.4);
      ctx.lineTo(8.2 + sl * 0.2, -22 + sl * 4.4);
      ctx.lineTo(7.2 + sl * 0.2, -18.8 + sl * 4.4);
      ctx.lineTo(-7.4 + sl * 0.4, -18.4 + sl * 4.4);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8, -22 + sl * 4.4, 8, -18 + sl * 4.4, p.hi, p.body, p.shade, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.2);
      ctx.stroke();
    }

    // 胸口裂缝 / 树心
    if (!isTreant) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rgba(coreCol, 0.4);
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(0, shoY + 5);
      ctx.lineTo(-3.4, -30.4);
      ctx.lineTo(1.6, -24);
      ctx.lineTo(-2.2, hipY + 2);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = rgba(mix(coreCol, "#fff0c0", 0.5), 0.95);
      ctx.stroke();
      ctx.restore();
      glow(ctx, 0, -28, 15 + wind * 9, coreCol, 0.16 + wind * 0.14);
    } else {
      ctx.beginPath();
      ctx.ellipse(-1, -28, 5.6, 6.4, 0.1, 0, TAU);
      ctx.fillStyle = mix(p.deep, "#1a2414", 0.4);
      ctx.fill();
      ctx.strokeStyle = rgba(coreCol, 0.75);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      glow(ctx, -1, -28, 13 + wind * 8, coreCol, 0.22 + wind * 0.16);
    }

    // 树皮纹理 / 岩石裂纹
    if (isTreant) {
      ctx.strokeStyle = rgba(p.deep, 0.55);
      ctx.lineWidth = 1;
      for (var bk = 0; bk < 7; bk++) {
        var bx = -10 + bk * 3.2;
        var by = shoY + 6 + (bk % 3) * 7;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + 1.2, by + 4, bx - 0.8, by + 8.4);
        ctx.stroke();
      }
      // 苔藓
      ctx.fillStyle = rgba(moss, 0.6);
      ctx.beginPath();
      ctx.ellipse(-10.4, shoY + 6, 5.4, 3, 0.3, 0, TAU);
      ctx.ellipse(6.4, -22, 4.6, 2.6, -0.2, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-8, -33, 3.4, 2, 0.4, 0, TAU);
      ctx.fill();
    } else {
      ctx.strokeStyle = rgba(p.deep, 0.5);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-10, shoY + 8);
      ctx.lineTo(-6.4, shoY + 13);
      ctx.lineTo(-8.8, shoY + 19);
      ctx.moveTo(8.4, -34);
      ctx.lineTo(5.4, -30);
      ctx.lineTo(7.6, -25.4);
      ctx.moveTo(-3, -19.6);
      ctx.lineTo(0.4, -17);
      ctx.stroke();
    }

    // 肩石
    celEllipse(ctx, -14.4, shoY + 2.2, 8, 7, p.hi, p.body, p.shade, -0.18, 1.9);
    celEllipse(ctx, 14.4, shoY + 1.6, 8, 7, p.hi, p.body, p.shade, 0.18, 1.9);

    // 近腿
    golemLeg(ctx, p, -7, walk, false, isTreant, moss);

    // 头
    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate(-hurt * 0.2 + wind * 0.05 - lunge * 0.16);

    if (!isTreant) {
      // 石块头颅
      ctx.beginPath();
      ctx.moveTo(-7.4, 4.4);
      ctx.lineTo(-8.2, -3.4);
      ctx.lineTo(-4.6, -7.6);
      ctx.lineTo(4.4, -7.4);
      ctx.lineTo(8.2, -2.6);
      ctx.lineTo(7.2, 4.2);
      ctx.lineTo(1.6, 6.4);
      ctx.lineTo(-3.4, 6.2);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8.2, -7.6, 8.2, 6.4, p.hi, p.body, p.shade, 0.28, 0.7);
      ctx.fill();
      ink(ctx, 2);
      ctx.stroke();

      // 眉檐
      ctx.beginPath();
      ctx.moveTo(-7.4, -2.6);
      ctx.lineTo(7.2, -2.8);
      ctx.lineTo(5.6, 0.6);
      ctx.lineTo(-6.4, 0.6);
      ctx.closePath();
      ctx.fillStyle = p.deep;
      ctx.fill();
      ink(ctx, 1);
      ctx.stroke();

      // 眼缝
      glow(ctx, 0, 1.4, 14 + wind * 8, coreCol, 0.26 + wind * 0.16);
      ctx.fillStyle = mix(coreCol, "#fff2c8", 0.35);
      ctx.beginPath();
      ctx.ellipse(-3.4, 1.4, 2.1, 0.85, -0.06, 0, TAU);
      ctx.ellipse(3.2, 1.2, 2.1, 0.85, 0.06, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(40,16,8,0.9)";
      ctx.beginPath();
      ctx.ellipse(-3.4, 1.4, 0.4, 0.75, 0, 0, TAU);
      ctx.ellipse(3.2, 1.2, 0.4, 0.75, 0, 0, TAU);
      ctx.fill();

      // 嘴缝
      ctx.strokeStyle = rgba(p.deep, 0.9);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3.4, 4.6);
      ctx.lineTo(2.8, 4.4);
      ctx.stroke();

      // 头顶裂纹
      ctx.strokeStyle = rgba(coreCol, 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-5.4, -6.6);
      ctx.lineTo(-3.4, -4.4);
      ctx.lineTo(-5, -2.4);
      ctx.stroke();
    } else {
      // 木质头颅
      ctx.beginPath();
      ctx.moveTo(-7, 4.6);
      ctx.quadraticCurveTo(-8.4, -2.2, -4.4, -6.4);
      ctx.quadraticCurveTo(0.4, -9, 4.8, -6.6);
      ctx.quadraticCurveTo(8.4, -3, 7.4, 4.2);
      ctx.quadraticCurveTo(0.4, 8, -7, 4.6);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -8.4, -9, 8.4, 8, mix(p.hi, p.accent, 0.14), mix(p.body, p.shade, 0.3), p.shade, 0.28, 0.7);
      ctx.fill();
      ink(ctx, 1.9);
      ctx.stroke();

      // 树瘤眉骨
      ctx.fillStyle = p.deep;
      ctx.beginPath();
      ctx.ellipse(-3.4, -2.4, 4.4, 1.7, -0.1, 0, TAU);
      ctx.ellipse(3.6, -2.2, 4, 1.5, 0.1, 0, TAU);
      ctx.fill();

      // 眼
      glow(ctx, 0, 0.2, 15 + wind * 8, coreCol, 0.3 + wind * 0.16);
      ctx.fillStyle = mix(coreCol, "#f0ffd0", 0.35);
      ctx.beginPath();
      ctx.ellipse(-3.6, 0.2, 1.9, 1.5, 0, 0, TAU);
      ctx.ellipse(3.6, 0.2, 1.9, 1.5, 0, 0, TAU);
      ctx.fill();

      // 裂开的树嘴
      ctx.strokeStyle = rgba(p.deep, 0.9);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-4.4, 4.2);
      ctx.lineTo(-1.6, 5.4);
      ctx.lineTo(1.4, 4.2);
      ctx.lineTo(4, 5.2);
      ctx.stroke();

      // 树枝角
      var cs = isBoss ? 1.5 : 1;
      ctx.save();
      ctx.translate(0, -5.6);
      ctx.scale(cs, cs);
      ctx.strokeStyle = mix(p.deep, "#3a3020", 0.4);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-8, -6, -13, -8);
      ctx.moveTo(-7.4, -4.8);
      ctx.lineTo(-10.4, -5.2);
      ctx.moveTo(4, -0.4);
      ctx.quadraticCurveTo(8, -6.4, 13, -8.6);
      ctx.moveTo(7.6, -5);
      ctx.lineTo(10.6, -5.6);
      ctx.stroke();
      ctx.restore();

      // 苔藓
      ctx.fillStyle = rgba(moss, 0.6);
      ctx.beginPath();
      ctx.ellipse(-5.6, -6.4, 4.2, 2.2, 0.3, 0, TAU);
      ctx.ellipse(5.2, -5.6, 3.4, 2, -0.3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 近臂
    golemArm(ctx, p, -15, shoY + 2, -20, shoY + 14 - wind * 5,
      -21 - lunge * 8 - wind * 2, -13 - wind * 23 + lunge * 5,
      false, isTreant, moss, coreCol);

    // 砸地尘
    if (lunge > 0.35) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = rgba(coreCol, 0.16 * lunge);
      ctx.beginPath();
      ctx.ellipse(-24 - lunge * 6, -3, 15, 4.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function golemLeg(ctx, p, x, phase, back, treant, moss) {
    var sw = Math.sin(phase);
    var kneeX = x + sw * 1.4;
    var footX = x - sw * 2.4;
    var hi = back ? p.shade : p.hi;
    var base = back ? p.shade : p.body;
    var shade = back ? p.deep : p.shade;

    // 大腿
    ctx.beginPath();
    ctx.moveTo(x - 5.4, -17.6);
    ctx.quadraticCurveTo(x - 6.4, -11.4, kneeX - 4.6, -8.6);
    ctx.lineTo(kneeX + 4.6, -8.6);
    ctx.quadraticCurveTo(x + 5.8, -12, x + 5.4, -17.6);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, x - 6, -17, x + 6, -8, hi, base, shade, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 1.8);
    ctx.stroke();

    // 膝
    celEllipse(ctx, kneeX, -7.8, 4.6, 3.6, hi, base, shade, 0, 1.3);

    // 小腿
    ctx.beginPath();
    ctx.moveTo(kneeX - 4, -7.4);
    ctx.quadraticCurveTo(footX - 4.6, -4, footX - 5, -0.8);
    ctx.lineTo(footX + 5, -0.8);
    ctx.quadraticCurveTo(footX + 4.4, -4.4, kneeX + 4, -7.4);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, footX - 5, -8, footX + 5, 0, hi, base, shade, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    // 脚掌
    ctx.beginPath();
    ctx.moveTo(footX - 6.4, -0.4);
    ctx.lineTo(footX - 6, -2.6);
    ctx.lineTo(footX + 5.4, -2.6);
    ctx.lineTo(footX + 6.2, -0.4);
    ctx.closePath();
    ctx.fillStyle = p.deep;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();

    // 脚趾 / 树根
    if (treant) {
      ctx.strokeStyle = mix(p.deep, "#3a3020", 0.4);
      ctx.lineWidth = 1.6;
      for (var r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(footX - 5 + r * 4.4, -1);
        ctx.quadraticCurveTo(footX - 6 + r * 4.8, 0.4, footX - 6.6 + r * 5, 1.6);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = rgba(p.hi, 0.35);
      for (var t2 = 0; t2 < 2; t2++) {
        ctx.beginPath();
        ctx.moveTo(footX - 5 + t2 * 4.4, -2);
        ctx.lineTo(footX - 4.4 + t2 * 4.4, 0);
        ctx.lineTo(footX - 3.6 + t2 * 4.4, -2);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (moss) {
      ctx.fillStyle = rgba(moss, 0.5);
      ctx.beginPath();
      ctx.ellipse(footX - 1, -2, 3.4, 1.4, 0, 0, TAU);
      ctx.fill();
    }
  }

  function golemArm(ctx, p, sx, sy, ex, ey, wx, wy, back, treant, moss, core) {
    var hi = back ? p.shade : p.hi;
    var base = back ? p.shade : p.body;
    var shade = back ? p.deep : p.shade;

    // 肩石
    celEllipse(ctx, sx, sy, 8, 7, hi, base, shade, 0.08, 1.9);
    // 上臂
    limb(ctx, sx, sy, ex, ey, 6, 5, hi, base, shade, 1.9);
    // 肘石
    celEllipse(ctx, ex, ey, 5.2, 4.6, hi, base, shade, 0, 1.5);
    // 前臂
    limb(ctx, ex, ey, wx, wy, 5.4, 4.4, hi, base, shade, 1.8);

    // 拳
    celEllipse(ctx, wx, wy + 1, 7.2, 6.2, hi, base, shade, 0.08, 1.9);
    ctx.strokeStyle = rgba(p.deep, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx - 3.4, wy - 2);
    ctx.lineTo(wx - 3.4, wy + 3.4);
    ctx.moveTo(wx + 0.2, wy - 2.4);
    ctx.lineTo(wx + 0.2, wy + 3.6);
    ctx.stroke();

    // 石缝
    ctx.strokeStyle = rgba(core, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx - 5, wy - 2.4);
    ctx.lineTo(wx - 2.6, wy - 0.4);
    ctx.lineTo(wx - 4, wy + 1.6);
    ctx.stroke();

    if (treant) {
      if (moss) {
        ctx.fillStyle = rgba(moss, 0.55);
        ctx.beginPath();
        ctx.ellipse(sx - 1.4, sy - 4, 4.6, 2.2, 0.2, 0, TAU);
        ctx.ellipse(wx - 1, wy - 4.6, 3.4, 1.8, -0.2, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = rgba(p.deep, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wx - 4, wy + 3);
      ctx.quadraticCurveTo(wx - 1, wy + 5, wx + 2, wy + 3);
      ctx.stroke();
    }
  }

  /* ------------------------------ 幽魂 ------------------------------ */

  function drawWraith(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var isBoss = !!m.boss;
    var float = Math.sin(t * 1.8 + m.seed) * 2.4;
    var sway = Math.sin(t * 1.2 + m.seed) * 2.2 + lunge * 3;
    var shiver = Math.sin(t * 5.6 + m.seed) * 0.4;

    ctx.save();
    ctx.translate(0, float + wind * 2 - lunge * 1.4);

    // 幽光
    glow(ctx, -1, -40, isBoss ? 86 : 54, p.accent, isBoss ? 0.16 : 0.12);

    // 下方的雾尾
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var w = 0; w < 5; w++) {
      var ph = t * 1.15 + w * 1.3 + m.seed;
      var wx = -11 + w * 5.6 + Math.sin(ph) * 3.2;
      var wy = -7 + Math.sin(ph * 1.4) * 2.6;
      ctx.fillStyle = rgba(p.accent, 0.07 + 0.04 * Math.sin(ph));
      ctx.beginPath();
      ctx.ellipse(wx, wy, 4.4 + w * 0.7, 2.2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 外层破布（后层，略暗）
    ctx.beginPath();
    ctx.moveTo(-13, -56);
    ctx.quadraticCurveTo(-18, -36, -16.6, -20);
    ctx.quadraticCurveTo(-21 + sway, -10, -18 + sway, -4.4);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-10.4, -2.4);
    ctx.lineTo(-6.4, -8.6);
    ctx.lineTo(-1.6, -1.8);
    ctx.lineTo(3, -8.4);
    ctx.lineTo(7, -2.2);
    ctx.lineTo(11.4, -8.8);
    ctx.lineTo(16.6, -3.4);
    ctx.quadraticCurveTo(18.4, -17, 16, -32);
    ctx.quadraticCurveTo(18, -45, 13.4, -56);
    ctx.quadraticCurveTo(0, -62, -13, -56);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -16, -60, 16, -2, p.shade, p.deep, "#0b0914", 0.28, 0.72);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    // 主袍
    ctx.beginPath();
    ctx.moveTo(-10.6, -57);
    ctx.quadraticCurveTo(-14, -38, -13.4, -21);
    ctx.quadraticCurveTo(-17 + sway * 0.8, -11, -14.4 + sway, -6);
    ctx.lineTo(-10.8, -9.4);
    ctx.lineTo(-7.2, -4.4);
    ctx.lineTo(-3.4, -10);
    ctx.lineTo(0.4, -4);
    ctx.lineTo(4, -9.6);
    ctx.lineTo(8, -4.6);
    ctx.lineTo(12.4, -9.6);
    ctx.quadraticCurveTo(14, -22, 12.4, -34);
    ctx.quadraticCurveTo(13.6, -47, 10.2, -57);
    ctx.quadraticCurveTo(0, -61.6, -10.6, -57);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, -60, 13, -4, p.hi, p.body, p.shade, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();

    // 前襟的冷光
    ctx.fillStyle = rgba(mix(p.body, "#e8fbff", 0.45), 0.22);
    ctx.beginPath();
    ctx.moveTo(-2.6, -56);
    ctx.quadraticCurveTo(-5, -36, -4, -8);
    ctx.lineTo(1.2, -6);
    ctx.quadraticCurveTo(2.4, -36, 1.6, -56);
    ctx.closePath();
    ctx.fill();

    // 衣褶
    ctx.strokeStyle = rgba(p.deep, 0.55);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6.4, -50);
    ctx.quadraticCurveTo(-9, -30, -9 + sway * 0.5, -10);
    ctx.moveTo(6.6, -50);
    ctx.quadraticCurveTo(9, -30, 8.6 + sway * 0.5, -10);
    ctx.stroke();

    // 肋骨阴影
    ctx.strokeStyle = rgba("#06050b", 0.28);
    ctx.lineWidth = 1.6;
    for (var rb = 0; rb < 3; rb++) {
      ctx.beginPath();
      ctx.arc(0, -40 + rb * 5.4, 7.4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    // 肩布
    ctx.beginPath();
    ctx.moveTo(-11, -56);
    ctx.quadraticCurveTo(-8.4, -49, -3.4, -50.4);
    ctx.quadraticCurveTo(2, -48.6, 11, -56);
    ctx.quadraticCurveTo(0, -61, -11, -56);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -11, -61, 11, -48, mix(p.hi, "#e8fbff", 0.15), p.body, p.shade, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.4);
    ctx.stroke();

    // 兜帽
    ctx.beginPath();
    ctx.moveTo(-11.4, -56);
    ctx.quadraticCurveTo(-13, -71, -2.4, -76);
    ctx.quadraticCurveTo(2, -77.6, 5, -71.4);
    ctx.quadraticCurveTo(11.8, -63.4, 11.4, -55.6);
    ctx.quadraticCurveTo(5, -60, 0, -59);
    ctx.quadraticCurveTo(-6, -60, -11.4, -56);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -13, -77, 12, -55, p.hi, p.body, p.shade, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();

    // 兜帽内腔
    ctx.beginPath();
    ctx.ellipse(-0.8, -64.4, 6.6, 7.4, -0.08, 0, TAU);
    ctx.fillStyle = "#07060c";
    ctx.fill();

    // 眼：两团冷火
    glow(ctx, -0.8, -64.6, isBoss ? 30 : 20, p.accent, 0.4);
    ctx.fillStyle = p.eye;
    ctx.beginPath();
    ctx.ellipse(-4, -65, 1.5, 2.1, -0.15, 0, TAU);
    ctx.ellipse(2.2, -65, 1.5, 2.1, 0.15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(8,10,16,0.9)";
    ctx.beginPath();
    ctx.ellipse(-4, -64.8, 0.35, 1.4, 0, 0, TAU);
    ctx.ellipse(2.2, -64.8, 0.35, 1.4, 0, 0, TAU);
    ctx.fill();

    // 王冠
    if (isBoss) {
      ctx.beginPath();
      ctx.moveTo(-10, -75);
      ctx.lineTo(-7, -88);
      ctx.lineTo(-3, -78);
      ctx.lineTo(0, -91);
      ctx.lineTo(3, -78);
      ctx.lineTo(7, -88);
      ctx.lineTo(10, -75);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -10, -91, 10, -75, "#ffffff", mix(p.accent, "#cfe8ff", 0.3), "#6f8fa8", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.4, "#2c4658");
      ctx.stroke();
      sparkle(ctx, 0, -84, 4, "#ffffff", 0.7);
    }

    // 前伸的骨手
    ctx.strokeStyle = mix(p.body, "#e8fbff", 0.24);
    ctx.lineWidth = 3;
    var handX = -17 - lunge * 6;
    var handY = -44 + wind * 5 - lunge * 4;
    ctx.beginPath();
    ctx.moveTo(-10.4, -52);
    ctx.quadraticCurveTo(-15, -48, handX, handY);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (var fg = 0; fg < 3; fg++) {
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(handX - 2.4 - fg * 1.2, handY + 4.4 + fg * 1.4);
      ctx.stroke();
    }

    // 法杖
    if (m.def.ranged) {
      var topX = handX - 3;
      var topY = handY - 30 - wind * 4;
      ctx.strokeStyle = "#3d4c5c";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(handX + 4, handY + 28);
      ctx.lineTo(topX, topY);
      ctx.stroke();
      ctx.save();
      ctx.translate(topX, topY);
      glow(ctx, 0, 0, 16 + wind * 10, p.accent, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(5.4, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-5.4, 0);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, -5.4, -9, 5.4, 9, "#ffffff", p.accent, "#3a5a76", 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.1, "#1c3446");
      ctx.stroke();
      ctx.restore();
    }

    // 漂浮冰晶
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (var ic = 0; ic < (isBoss ? 6 : 3); ic++) {
      var ia = t * 0.7 + ic * 2.1 + m.seed;
      var ix = Math.cos(ia) * (18 + (ic % 3) * 4);
      var iy = -36 + Math.sin(ia * 1.3) * 16;
      ctx.fillStyle = rgba(p.accent, 0.24);
      ctx.beginPath();
      ctx.moveTo(ix, iy - 3.4);
      ctx.lineTo(ix + 1.6, iy);
      ctx.lineTo(ix, iy + 3.4);
      ctx.lineTo(ix - 1.6, iy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 轮廓冷光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(mix(p.accent, "#ffffff", 0.4), 0.22);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10.6, -57);
    ctx.quadraticCurveTo(-11.6, -70, -2.4, -75.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10.4, -56);
    ctx.quadraticCurveTo(13.4, -38, 12.4, -22);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /* ------------------------------ 龙 ------------------------------ */

  function drawDragon(ctx, m, t, pose) {
    pose = pose || {};
    var p = mPal(m);
    var wind = pose.wind || 0;
    var lunge = pose.lunge || 0;
    var hurt = pose.hurt || 0;
    var isBoss = !!m.boss;
    var flap = Math.sin(t * 3.4 + m.seed) * 0.26;
    var bob = Math.sin(t * 2 + m.seed) * 2.2;
    var tailSway = Math.sin(t * 1.7 + m.seed) * 3;

    ctx.save();
    ctx.translate(0, bob + wind * 1.8 - lunge * 1.2);

    // 远翼
    dragonWing(ctx, p, 2, -35, 1, flap + 0.08, wind, lunge, true);

    // 尾巴
    ctx.save();
    ctx.translate(12, -27);
    ctx.rotate(-0.12 + tailSway * 0.012 - lunge * 0.1);
    limb(ctx, 0, 0, 27, -5 + tailSway * 0.5, 6.4, 1.6, p.hi, p.body, p.shade, 1.6);
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(25, -8 + tailSway * 0.5);
    ctx.lineTo(35, -14 + tailSway * 0.5);
    ctx.lineTo(31, -3 + tailSway * 0.5);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1, "#3a1408");
    ctx.stroke();
    // 尾刺
    ctx.fillStyle = p.shade;
    for (var ts = 0; ts < 3; ts++) {
      ctx.beginPath();
      ctx.moveTo(6 + ts * 6, -7 + ts * 1.2);
      ctx.lineTo(8 + ts * 6, -11 - ts * 0.6);
      ctx.lineTo(10 + ts * 6, -6.6 + ts * 1.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 身体
    ctx.beginPath();
    ctx.ellipse(-1, -27, 16, 11.6, -0.12, 0, TAU);
    ctx.fillStyle = cel(ctx, -1, -39, -1, -15, p.hi, p.body, p.shade, 0.28, 0.72);
    ctx.fill();
    ink(ctx, 2.3);
    ctx.stroke();

    // 腹甲
    ctx.beginPath();
    ctx.ellipse(-1, -20.4, 12, 5.6, -0.08, 0, Math.PI);
    ctx.fillStyle = rgba(mix(p.body, "#ffe0b0", 0.45), 0.55);
    ctx.fill();
    ctx.strokeStyle = rgba(p.deep, 0.45);
    ctx.lineWidth = 1;
    for (var bp = 0; bp < 4; bp++) {
      ctx.beginPath();
      ctx.moveTo(-12 + bp * 6, -23);
      ctx.quadraticCurveTo(-11 + bp * 6, -18, -10 + bp * 6, -15.6);
      ctx.stroke();
    }

    // 背刺
    for (var ds = 0; ds < 5; ds++) {
      var dx = -12 + ds * 5.4;
      var dy = -37 - Math.sin(ds * 0.9) * 1.6;
      ctx.beginPath();
      ctx.moveTo(dx - 2.2, dy);
      ctx.lineTo(dx + 1, dy - 7.4 - (ds % 2) * 2.2);
      ctx.lineTo(dx + 2.6, dy);
      ctx.closePath();
      ctx.fillStyle = ds === 0 || ds === 4 ? p.accent : p.shade;
      ctx.fill();
      ink(ctx, 1, "#3a1408");
      ctx.stroke();
    }

    // 鳞片
    ctx.strokeStyle = rgba(p.deep, 0.4);
    ctx.lineWidth = 0.9;
    for (var sc = 0; sc < 4; sc++) {
      ctx.beginPath();
      ctx.arc(-6 + sc * 4.6, -29, 3.4, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // 后腿
    limb(ctx, 6, -18, 11, -8, 4.6, 3.2, p.hi, p.body, p.shade, 1.6);
    ctx.fillStyle = "#d9d0b8";
    for (var c1 = 0; c1 < 3; c1++) {
      ctx.beginPath();
      ctx.moveTo(9 + c1 * 2.4, -8);
      ctx.lineTo(10.4 + c1 * 2.4, -3.4);
      ctx.lineTo(12 + c1 * 2.4, -8);
      ctx.closePath();
      ctx.fill();
    }
    limb(ctx, -4, -18, -1, -10, 4.2, 3, p.hi, p.body, p.shade, 1.5);
    ctx.fillStyle = "#d9d0b8";
    for (var c2 = 0; c2 < 3; c2++) {
      ctx.beginPath();
      ctx.moveTo(-3.4 + c2 * 2.2, -10);
      ctx.lineTo(-2.2 + c2 * 2.2, -5.6);
      ctx.lineTo(-1 + c2 * 2.2, -10);
      ctx.closePath();
      ctx.fill();
    }

    // 脖子
    var neckLift = wind * 4 - lunge * 3;
    limb(ctx, -10, -31, -20, -47 - neckLift, 6.4, 4.4, p.hi, p.body, p.shade, 1.8);

    // 颈刺
    for (var ns = 0; ns < 3; ns++) {
      var nx = -12 - ns * 3.4;
      var ny = -35 - ns * 4.2 - neckLift * 0.6;
      ctx.beginPath();
      ctx.moveTo(nx + 2, ny);
      ctx.lineTo(nx - 1.4, ny - 6 + ns * 0.8);
      ctx.lineTo(nx - 3.4, ny - 0.4);
      ctx.closePath();
      ctx.fillStyle = ns === 0 ? p.accent : p.shade;
      ctx.fill();
      ink(ctx, 0.9, "#3a1408");
      ctx.stroke();
    }

    // 头
    var headX = -24 - lunge * 2;
    var headY = -53 - neckLift;
    var headTilt = -hurt * 0.24 + wind * 0.12 - lunge * 0.2;
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headTilt);

    // 后角
    for (var h = 0; h < 2; h++) {
      ctx.beginPath();
      ctx.moveTo(2 + h * 1.6, -5 + h * 0.8);
      ctx.quadraticCurveTo(9 + h * 2, -15 - h, 18 + h * 2.4, -13 + h * 1.6);
      ctx.quadraticCurveTo(11 + h * 2, -8, 8 + h * 2, -2.4);
      ctx.closePath();
      ctx.fillStyle = h === 0
        ? cel(ctx, 0, -16, 18, -2, mix(p.deep, "#d8c4a4", 0.28), p.deep, "#140a08", 0.3, 0.7)
        : p.shade;
      ctx.fill();
      ink(ctx, 1.1);
      ctx.stroke();
    }

    // 头颅
    ctx.beginPath();
    ctx.moveTo(5.4, 6.2);
    ctx.quadraticCurveTo(9, 1, 7.4, -4.8);
    ctx.quadraticCurveTo(3.4, -8.6, -2, -7.2);
    ctx.quadraticCurveTo(-9, -6, -12.8, -1.4);
    ctx.lineTo(-15.4, 1.6);
    ctx.lineTo(-12, 3.4);
    ctx.quadraticCurveTo(-7.6, 3.4, -4.4, 5.8);
    ctx.quadraticCurveTo(0.4, 8.6, 5.4, 6.2);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, -15, -9, 8, 8.6, p.hi, p.body, p.shade, 0.3, 0.72);
    ctx.fill();
    ink(ctx, 1.9);
    ctx.stroke();

    // 嘴
    var open = 0.08 + lunge * 0.55 + wind * 0.12;
    ctx.beginPath();
    ctx.moveTo(-12.6, 2.6);
    ctx.lineTo(-3.6, 3);
    ctx.lineTo(-5, 6.4);
    ctx.lineTo(-11.4, 5.2);
    ctx.closePath();
    ctx.fillStyle = "#260b10";
    ctx.fill();
    ctx.save();
    ctx.translate(-3.8, 4);
    ctx.rotate(-open * 0.72);
    ctx.beginPath();
    ctx.moveTo(0, -1.2);
    ctx.quadraticCurveTo(-5.6, 0.2, -8.4, 1.8);
    ctx.quadraticCurveTo(-5.4, 4.4, 0.4, 3.2);
    ctx.closePath();
    ctx.fillStyle = p.shade;
    ctx.fill();
    ink(ctx, 1.1);
    ctx.stroke();
    ctx.restore();

    // 牙
    ctx.fillStyle = "#e6ddc8";
    for (var tt = 0; tt < 4; tt++) {
      ctx.beginPath();
      ctx.moveTo(-11.6 + tt * 2.4, 3);
      ctx.lineTo(-11.2 + tt * 2.4, 5.8 - tt * 0.25);
      ctx.lineTo(-10.8 + tt * 2.4, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-7.4, 2.8);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-6.4, 2.8);
    ctx.closePath();
    ctx.fill();

    // 鼻孔
    ctx.fillStyle = "#241016";
    ctx.beginPath();
    ctx.ellipse(-12.6, 1.4, 1.1, 0.8, -0.2, 0, TAU);
    ctx.fill();

    // 眼
    glow(ctx, -2.6, -2, 12 + wind * 8, p.accent, 0.24 + wind * 0.14);
    ctx.fillStyle = p.eye;
    ctx.beginPath();
    ctx.ellipse(-2.6, -2, 2, 1.1, -0.18, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(16,8,6,0.9)";
    ctx.beginPath();
    ctx.ellipse(-2.6, -2, 0.4, 0.9, 0, 0, TAU);
    ctx.fill();
    // 眉脊
    ctx.strokeStyle = rgba(p.deep, 0.95);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6.8, -4);
    ctx.lineTo(-0.6, -3.4);
    ctx.stroke();

    // 喉部余火
    if (wind > 0.15) glow(ctx, -11, 4, 9 + wind * 8, p.accent, 0.12 + wind * 0.25);
    ctx.restore();

    // 近翼
    dragonWing(ctx, p, -2, -35, -1, flap, wind, lunge, false);

    // 轮廓光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(p.accent, 0.18);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(11, -34);
    ctx.quadraticCurveTo(8, -40, 0, -38.6);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function dragonWing(ctx, p, x, y, side, flap, wind, lunge, back) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.rotate(-0.24 + flap * 0.7 - wind * 0.2 + lunge * 0.25);
    var hi = back ? p.shade : mix(p.body, "#000000", 0.2);
    var base = back ? p.shade : p.body;
    var shade = back ? p.deep : p.shade;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -18, 22, -25);
    ctx.quadraticCurveTo(28, -36, 33, -26);
    ctx.quadraticCurveTo(30, -16, 36, -8);
    ctx.quadraticCurveTo(26, -6, 28, 4);
    ctx.quadraticCurveTo(18, -2, 12, 8);
    ctx.quadraticCurveTo(6, 6, 0, 0);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 0, -36, 36, 8, hi, base, shade, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 1.6);
    ctx.stroke();

    // 翼骨
    ctx.strokeStyle = rgba(p.deep, 0.8);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(22, -25);
    ctx.moveTo(0, 0);
    ctx.lineTo(36, -8);
    ctx.moveTo(0, 0);
    ctx.lineTo(28, 4);
    ctx.stroke();

    // 破口
    ctx.strokeStyle = rgba(p.deep, 0.45);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(22, -18);
    ctx.lineTo(26, -13);
    ctx.lineTo(23, -9);
    ctx.stroke();

    // 翼爪
    ctx.fillStyle = "#e6ddc8";
    ctx.beginPath();
    ctx.moveTo(21, -26);
    ctx.lineTo(26, -31);
    ctx.lineTo(25, -24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------ 怪物入口 ------------------------------ */

  // 图片立绘没有骨骼，步态靠整体起伏 + 轻微伸缩补；蓄力/前扑/受击/倒地由外层变换负责
  function drawMonsterSprite(ctx, m, t, pose, sprite) {
    var gait = (m.moving && !pose.dead && !m.def.flying) ? Math.sin(t * 8.4 + m.seed) : 0;
    var breathe = pose.dead ? 0 : Math.sin(t * 1.9 + m.seed) * 0.014;
    ctx.save();
    ctx.translate(0, -Math.abs(gait) * 1.6);
    ctx.rotate(gait * 0.025);
    ctx.scale(1 - breathe * 0.5, 1 + breathe - Math.abs(gait) * 0.02);
    if (sprite.frame) {
      var artK = G.Sprites.artScale(m.def.id);
      ctx.scale(artK, artK);
    }
    // 立绘统一朝右，本地坐标朝左，所以镜像
    G.Sprites.draw(ctx, sprite, G.Sprites.heightFor(m.def.id, m.def.shape), true);
    ctx.restore();
  }

  Art.drawMonster = function (ctx, m, t) {
    var def = m.def;
    var scale = (def.size / 48) * (m.depthScale || 1) * (m.boss ? 1.8 : 1.62);
    var bob = def.flying ? Math.sin(t * 2.4 + m.seed) * 5 : 0;
    var auraCol = def.palette.accent;

    // 一条时间轴驱动整段动作：抬手后坐蓄力 → 前扑 → 收势；受击与倒地独立叠加
    var windP = m.windup > 0 ? U.clamp(1 - m.windup / (m.windupMax || 0.5), 0, 1) : 0;
    var lungeP = (m.lungeT > 0 && m.lungeMax > 0) ? U.clamp(1 - m.lungeT / m.lungeMax, 0, 1) : 0;
    var lungeAmt = m.lungeT > 0 ? Math.sin(Math.min(1, lungeP * 1.06) * Math.PI) : 0;
    var hurtMax = m.boss ? 0.12 : 0.22;
    var hurtP = m.hurtT > 0 ? U.clamp(m.hurtT / hurtMax, 0, 1) : 0;
    var deathP = m.deathT > 0 ? U.clamp(1 - m.deathT / m.deathMax, 0, 1) : 0;
    var dead = !!m.dead || deathP > 0;
    var fade = dead ? 1 - U.clamp((deathP - 0.5) / 0.5, 0, 1) : 1;
    var fall = U.easeOutCubic(deathP);

    // 朝向：受击面向来敌，出手瞬间锁定，平时看玩家。
    // 立绘默认朝左，face=+1 不镜像；atkDir/hurtDir 的 +1 表示目标在右侧，所以要取反。
    var face;
    if (m.hurtT > 0) {
      face = m.hurtDir || 1;
    } else if (m.windup > 0 || m.lungeT > 0) {
      face = m.atkDir ? -m.atkDir : (m.target && m.target.x >= m.x ? -1 : 1);
    } else if (m.target && typeof m.target.x === "number") {
      face = m.target.x >= m.x ? -1 : 1;
    } else {
      face = m.atkDir ? -m.atkDir : 1;
    }

    var lungeW = m.lungeDir * lungeAmt * (m.boss ? 40 : 24) * (def.flying ? 0.6 : 1) * (m.ranged ? 0.5 : 1);
    var hurtW = m.hurtDir * hurtP * (m.boss ? 8 : 13);

    ctx.save();
    if (fade < 1) ctx.globalAlpha = fade;
    ctx.translate(m.x + lungeW + hurtW, m.y + bob - (def.flying ? 0 : lungeAmt * 4));

    // 影：倒地时收缩、变淡
    ctx.save();
    ctx.scale(1, 0.3);
    groundShadow(ctx, 0, 0, (22 + (m.boss ? 16 : 0)) * scale, 24 * scale,
      (def.flying ? 0.32 : 0.56) * (dead ? Math.max(0.18, 1 - deathP * 0.62) : 1));
    ctx.restore();

    // 冷光背辉 / 精英气场：贴地，不跟着尸体翻，只随时间熄灭
    var auraLife = dead ? Math.max(0, 1 - deathP * 1.7) : 1;
    if (auraLife > 0.02) {
      ctx.save();
      if (!m.boss) {
        glow(ctx, 0, -26 * scale, 27 * scale, U.mix(def.palette.accent, "#a9c8ff", 0.45),
          (m.elite ? 0.2 : 0.14) * auraLife, 1.05);
      }
      if (m.elite || m.boss) {
        var auraR = (m.boss ? 82 : 54) * scale;
        glow(ctx, 0, -30 * scale, auraR, m.boss ? auraCol : "#ffca6a",
          (m.boss ? 0.14 : 0.09) * auraLife);
        ctx.save();
        ctx.translate(0, -1);
        ctx.scale(1, 0.28);
        runeRing(ctx, 0, 0, 30 * scale, m.boss ? auraCol : "#ffca6a", t, m.boss ? 10 : 7, 0.28 * auraLife);
        ctx.restore();
      }
      ctx.restore();
    }

    // 倒地绕脚底翻向受击的反方向；这是世界方向，必须放在朝向镜像之前
    if (fall > 0) ctx.rotate(m.deathDir * fall * 1.42);

    ctx.scale(face * scale, scale);

    // 全身姿态：抬手后坐下压 → 扑出去前倾 → 挨打向后缩
    // 蓄力末段先微微起身，把“要扑了”的预兆做出来
    var pre = Math.max(0, (windP - 0.78) / 0.22);
    var coil = U.easeInOut(windP) - pre * 0.55;
    var lean = -coil * 0.23 + lungeAmt * 0.33 - hurtP * 0.2;
    var squash = 1 - coil * 0.14 - pre * 0.02 + lungeAmt * 0.08 + hurtP * 0.07;
    var widen = 1 + coil * 0.075 + pre * 0.03 - hurtP * 0.04;
    if (lean) ctx.rotate(lean);
    ctx.scale(widen, squash);

    // 蓄力红光
    if (m.windup > 0 && !dead) {
      glow(ctx, 0, -28, 42 + windP * 16, "#ff5a42", 0.1 + windP * 0.22);
    }

    var pose = {
      wind: windP, lunge: lungeAmt, hurt: hurtP,
      dead: dead, death: deathP,
      atk: m.atkAnim > 0 ? U.clamp(1 - m.atkAnim / 0.3, 0, 1) : 0
    };
    var sprite = G.Sprites ? G.Sprites.pick(def.id, pose) : null;
    if (sprite) drawMonsterSprite(ctx, m, t, pose, sprite);
    else switch (def.shape) {
      case "blob": drawBlob(ctx, m, t, pose); break;
      case "beast": drawBeast(ctx, m, t, pose); break;
      case "biped": drawBiped(ctx, m, t, pose); break;
      case "spider": drawSpider(ctx, m, t, pose); break;
      case "golem": drawGolem(ctx, m, t, pose); break;
      case "wraith": drawWraith(ctx, m, t, pose); break;
      case "dragon": drawDragon(ctx, m, t, pose); break;
      default: drawBlob(ctx, m, t, pose);
    }

    // 扑击瞬间前方拖出的短速度线，不做整圈弧光
    if (!dead && lungeAmt > 0.28 && def.shape !== "wraith") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var streakCol = mix(def.palette.accent, "#fff4dc", 0.4);
      for (var sl = 0; sl < 3; sl++) {
        var sy = (m.boss ? -40 : -30) + sl * (m.boss ? 11 : 8);
        ctx.strokeStyle = rgba(streakCol, (0.22 - sl * 0.05) * lungeAmt);
        ctx.lineWidth = 1.7 - sl * 0.35;
        ctx.beginPath();
        ctx.moveTo(-16 - sl * 2.4, sy);
        ctx.quadraticCurveTo(-23 - sl * 3.2, sy - 1.2, -30 - sl * 4.4, sy - 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 精英标记
    if (m.elite && !m.boss && !dead) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#ffd57a";
      ctx.beginPath();
      ctx.moveTo(-8, -64);
      ctx.lineTo(-5, -74);
      ctx.lineTo(0, -67);
      ctx.lineTo(5, -74);
      ctx.lineTo(8, -64);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 冰冻
    if (m.freeze > 0 && !dead) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(160,225,255,0.18)";
      ctx.strokeStyle = "rgba(200,245,255,0.6)";
      ctx.lineWidth = 1.2;
      for (var f = 0; f < 5; f++) {
        var fx = U.lerp(-20, 20, (f + 0.5) / 5);
        var fy = -8 - (f % 3) * 12;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 7);
        ctx.lineTo(fx + 4, fy);
        ctx.lineTo(fx, fy + 7);
        ctx.lineTo(fx - 4, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 受击白闪
    if (m.hitFlash > 0 && !dead) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(0.45, m.hitFlash * 2.6);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.ellipse(0, m.boss ? -38 : -28, m.boss ? 32 : 19, m.boss ? 40 : 24, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    if (dead) return;

    // 蓄力惊叹：越接近出手越亮
    if (m.windup > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35 + windP * 0.5 + Math.sin(t * 26) * 0.18;
      ctx.fillStyle = "#ff6a52";
      ctx.font = "700 16px " + SERIF;
      ctx.textAlign = "center";
      ctx.fillText("!", m.x + lungeW + hurtW, m.y + bob - 82 * scale);
      ctx.restore();
    }

    // 血条
    if (!m.boss && (m.hp < m.maxHp || m.elite)) {
      var bw = 34 * scale;
      // 手绘立绘的高矮各不相同，血条贴着头顶走；未裁边（file://）时量不出高度，用原值
      var barTop = 58;
      if (sprite && sprite.frame && sprite.parts.body.w < sprite.frame[2]) {
        barTop = -sprite.parts.body.y * G.Sprites.artScale(def.id) + 5;
      }
      var by = m.y + bob - barTop * scale;
      ctx.fillStyle = "rgba(4,3,8,0.6)";
      ctx.fillRect(m.x - bw / 2, by, bw, 3.5);
      ctx.fillStyle = m.elite ? "#ffca6a" : "#cf4a53";
      ctx.fillRect(m.x - bw / 2, by, bw * Math.max(0, m.hp / m.maxHp), 3.5);
      if (m.elite) {
        ctx.strokeStyle = "rgba(255,202,106,0.55)";
        ctx.lineWidth = 1;
        ctx.strokeRect(m.x - bw / 2, by - 0.5, bw, 4.5);
      }
    }
  };

  /* ================================ 立绘 ================================ */

  Art.drawPortrait = function (canvas, def) {
    var size = 192;
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.scale(2, 2);

    var P = heroPal(def);
    var col = def.color, acc = def.accent;

    // 背景
    var bg = ctx.createRadialGradient(48, 34, 4, 48, 56, 78);
    bg.addColorStop(0, rgba(col, 0.5));
    bg.addColorStop(0.45, "#141020");
    bg.addColorStop(1, "#06050b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 96, 96);

    // 背景拱
    ctx.strokeStyle = rgba(acc, 0.18);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(48, 46, 38, Math.PI, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(48, 46, 30, Math.PI, TAU);
    ctx.stroke();

    var portraitArt = G.Sprites ? G.Sprites.pick("hero_" + def.id) : null;
    if (portraitArt && portraitArt.frame) {
      ctx.translate(46, 186);
      ctx.scale(1.86, 1.86);
      ["cape", "body", "top"].forEach(function (n) { G.Sprites.drawPart(ctx, portraitArt, n); });
      ctx.restore();
      return;
    }
    if (G.Sprites) G.Sprites.whenArt("hero_" + def.id, function () { Art.drawPortrait(canvas, def); });

    // 背光
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var halo = ctx.createRadialGradient(48, 38, 3, 48, 40, 42);
    halo.addColorStop(0, rgba(acc, 0.3));
    halo.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 96, 96);
    ctx.restore();

    var isVanguard = def.id === "vanguard";
    var isRanger = def.id === "ranger";
    var isMage = !isVanguard && !isRanger;
    var hair = P.hair, hairHi = P.hairHi;
    var hairLo = mix(P.hair, "#120d18", 0.6);

    // 兜帽内腔（先铺暗底，避免脖颈两侧漏背景）
    if (!isVanguard) {
      ctx.beginPath();
      ctx.moveTo(24, 46);
      ctx.quadraticCurveTo(24, 20, 48, 15);
      ctx.quadraticCurveTo(72, 20, 72, 46);
      ctx.quadraticCurveTo(74, 60, 73, 82);
      ctx.lineTo(23, 82);
      ctx.quadraticCurveTo(22, 60, 24, 46);
      ctx.closePath();
      ctx.fillStyle = mix(P.clothLo, "#050408", 0.55);
      ctx.fill();
    }

    // 后发（头后剪影，止于下颌，不压脖子）
    ctx.beginPath();
    ctx.moveTo(26.5, 54);
    ctx.quadraticCurveTo(21, 30, 32, 15);
    ctx.quadraticCurveTo(40, 9, 48, 9);
    ctx.quadraticCurveTo(56, 9, 64, 15);
    ctx.quadraticCurveTo(75, 30, 69.5, 54);
    ctx.quadraticCurveTo(62, 48, 58, 39);
    ctx.quadraticCurveTo(54, 47, 48, 44);
    ctx.quadraticCurveTo(42, 47, 38, 39);
    ctx.quadraticCurveTo(34, 48, 26.5, 54);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 21, 9, 75, 54, hairHi, hair, hairLo, 0.32, 0.7);
    ctx.fill();
    ink(ctx, 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(hairHi, 0.4);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(30.5, 22);
    ctx.quadraticCurveTo(26.5, 34, 28.5, 46);
    ctx.moveTo(65.5, 22);
    ctx.quadraticCurveTo(69.5, 34, 67.5, 46);
    ctx.stroke();

    // 兜帽外壳
    if (!isVanguard) {
      ctx.beginPath();
      ctx.moveTo(13, 88);
      if (isMage) {
        ctx.quadraticCurveTo(7, 32, 26, 11);
        ctx.quadraticCurveTo(35, 5, 45, 3.5);
        ctx.quadraticCurveTo(50, 1, 54, 3.5);
        ctx.quadraticCurveTo(60, 8, 66, 17);
        ctx.quadraticCurveTo(78, 34, 83, 88);
      } else {
        ctx.quadraticCurveTo(8, 32, 30, 12);
        ctx.quadraticCurveTo(48, 2, 66, 12);
        ctx.quadraticCurveTo(88, 32, 83, 88);
      }
      ctx.quadraticCurveTo(76, 58, 72, 46);
      ctx.quadraticCurveTo(72, 20, 48, 15);
      ctx.quadraticCurveTo(24, 20, 24, 46);
      ctx.quadraticCurveTo(20, 58, 13, 88);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 8, 1, 88, 88, P.clothHi, P.cloth, P.clothLo, 0.14, 0.64);
      ctx.fill();
      ink(ctx, 2.2);
      ctx.stroke();
      // 褶皱
      ctx.strokeStyle = rgba(P.clothLo, 0.8);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(19.5, 68);
      ctx.quadraticCurveTo(15, 46, 22, 26);
      ctx.moveTo(77, 68);
      ctx.quadraticCurveTo(81, 46, 73, 25);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.clothHi, 0.5);
      ctx.beginPath();
      ctx.moveTo(24, 33);
      ctx.quadraticCurveTo(29, 17, 40, 8);
      ctx.stroke();
    }

    // 肩部斗篷
    ctx.beginPath();
    ctx.moveTo(8, 96);
    ctx.quadraticCurveTo(12, 72, 30, 65);
    ctx.lineTo(66, 65);
    ctx.quadraticCurveTo(84, 72, 88, 96);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 8, 65, 88, 96, P.clothHi, P.cloth, P.clothLo, 0.3, 0.7);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    // 胸甲 / 披风 / 法袍领口
    if (isVanguard) {
      ctx.beginPath();
      ctx.moveTo(37.5, 64);
      ctx.lineTo(58.5, 64);
      ctx.lineTo(56, 82);
      ctx.lineTo(40, 82);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 37.5, 64, 58.5, 82, P.armorHi, P.armor, P.armorLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.8);
      ctx.stroke();
      ctx.strokeStyle = rgba(P.trimLo, 0.85);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(39, 71);
      ctx.quadraticCurveTo(48, 74, 57, 71);
      ctx.stroke();
    } else if (isRanger) {
      ctx.strokeStyle = "#4a3520";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(25, 67);
      ctx.lineTo(57, 92);
      ctx.stroke();
    } else {
      ctx.strokeStyle = P.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(34, 66);
      ctx.quadraticCurveTo(48, 79, 62, 66);
      ctx.stroke();
      ctx.fillStyle = rgba(acc, 0.55);
      ctx.beginPath();
      ctx.arc(48, 75.5, 2.4, 0, TAU);
      ctx.fill();
    }

    // 肩甲
    if (!isMage) {
      var plate = isVanguard
        ? [[8, 93], [8, 76], [14, 69], [28, 68.5], [32, 74], [30, 93]]
        : [[10, 93], [10, 78], [16, 71], [28, 70.5], [31, 76], [27, 93]];
      for (var mside = 0; mside < 2; mside++) {
        ctx.save();
        if (mside) { ctx.translate(96, 0); ctx.scale(-1, 1); }
        ctx.beginPath();
        ctx.moveTo(plate[0][0], plate[0][1]);
        for (var pi = 1; pi < plate.length; pi++) ctx.lineTo(plate[pi][0], plate[pi][1]);
        ctx.closePath();
        ctx.fillStyle = cel(ctx, plate[0][0], 68.5, plate[4][0], 93, P.armorHi, P.armor, P.armorLo, 0.28, 0.72);
        ctx.fill();
        ink(ctx, 2);
        ctx.stroke();
        // 甲片缝
        ctx.strokeStyle = rgba(P.armorLo, 0.75);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(9, 83);
        ctx.lineTo(30.5, 82);
        ctx.stroke();
        // 饰条
        ctx.strokeStyle = rgba(P.trim, isVanguard ? 0.85 : 0.5);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(plate[2][0], plate[2][1] + 1.5);
        ctx.lineTo(plate[3][0], plate[3][1] + 1.5);
        ctx.stroke();
        ctx.fillStyle = rgba(P.trim, 0.8);
        ctx.beginPath();
        ctx.arc(21, 73.5, 0.9, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // 领口阴影
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(48, 68.5, 9.5, 3.4, 0, 0, TAU);
    ctx.fill();

    // 脖子
    ctx.fillStyle = P.skinShade;
    ctx.beginPath();
    ctx.moveTo(43, 55);
    ctx.lineTo(53, 55);
    ctx.quadraticCurveTo(54.2, 63, 56, 68.5);
    ctx.lineTo(40, 68.5);
    ctx.quadraticCurveTo(41.8, 63, 43, 55);
    ctx.closePath();
    ctx.fill();
    ink(ctx, 1.5);
    ctx.stroke();

    // 脸
    ctx.beginPath();
    ctx.ellipse(48, 42, 16, 17.5, 0, 0, TAU);
    ctx.fillStyle = cel(ctx, 32, 24.5, 62.4, 59.5, mix(P.skin, "#fffbe8", 0.26), P.skin, P.skinShade, 0.2, 0.88);
    ctx.fill();
    ink(ctx, 2.2);
    ctx.stroke();

    // 耳（分两条路径，避免 ellipse 之间自动连线横穿面部）
    ctx.beginPath();
    ctx.ellipse(31.8, 43, 2.6, 4.1, -0.16, 0, TAU);
    ctx.fillStyle = P.skinShade;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(64.2, 43, 2.6, 4.1, 0.16, 0, TAU);
    ctx.fillStyle = P.skinShade;
    ctx.fill();
    ink(ctx, 1.2);
    ctx.stroke();
    ctx.strokeStyle = rgba(P.skinShade, 0.8);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(31, 41.5);
    ctx.quadraticCurveTo(30.4, 43.5, 31.4, 45.2);
    ctx.moveTo(65, 41.5);
    ctx.quadraticCurveTo(65.6, 43.5, 64.6, 45.2);
    ctx.stroke();

    // 颌下阴影
    ctx.strokeStyle = rgba(mix(P.skinShade, "#452636", 0.5), 0.85);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(41.6, 58.6);
    ctx.quadraticCurveTo(48, 63.4, 54.4, 58.6);
    ctx.stroke();

    // 眼
    for (var i = -1; i <= 1; i += 2) {
      var ex = 48 + i * 6.4;
      var ey = 45;
      ctx.save();
      ctx.translate(ex, ey);
      // 眼白
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 4.4, 0, 0, TAU);
      ctx.fillStyle = "#fbf6f0";
      ctx.fill();
      // 虹膜
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 2.45, 3.35, 0, 0, TAU);
      ctx.fillStyle = P.eye;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0.7, 1.05, 2.1, 0, 0, TAU);
      ctx.fillStyle = "#17111f";
      ctx.fill();
      // 高光
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-1, -1.5, 1.05, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.arc(1.1, 1.7, 0.55, 0, TAU);
      ctx.fill();
      // 上眼线
      ctx.strokeStyle = "#1a1220";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0.4, 3.7, Math.PI * 1.02, Math.PI * 1.9);
      ctx.stroke();
      // 眼尾
      ctx.beginPath();
      ctx.moveTo(i * 3.4, -0.7);
      ctx.lineTo(i * 4.3, -1.7);
      ctx.stroke();
      // 下眼线
      ctx.strokeStyle = "rgba(70,40,50,0.45)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(0, 0.4, 3.4, Math.PI * 0.12, Math.PI * 0.62);
      ctx.stroke();
      ctx.restore();
    }

    // 鼻
    ctx.strokeStyle = rgba(P.skinShade, 0.95);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(48.6, 47.4);
    ctx.quadraticCurveTo(49, 49.4, 47.6, 50.4);
    ctx.stroke();

    // 嘴
    ctx.fillStyle = "#7e4048";
    ctx.beginPath();
    ctx.moveTo(45.2, 54.4);
    ctx.quadraticCurveTo(48, 57.2, 50.8, 54.4);
    ctx.quadraticCurveTo(48, 55.8, 45.2, 54.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(60,24,34,0.85)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 腮红
    ctx.fillStyle = rgba(def.color, 0.15);
    ctx.beginPath();
    ctx.ellipse(37.4, 52.4, 3.2, 1.6, 0, 0, TAU);
    ctx.ellipse(58.6, 52.4, 3.2, 1.6, 0, 0, TAU);
    ctx.fill();

    // 刘海
    ctx.beginPath();
    ctx.moveTo(31.8, 39);
    ctx.quadraticCurveTo(29, 21, 48, 19.5);
    ctx.quadraticCurveTo(67, 21, 64.2, 39);
    ctx.quadraticCurveTo(61.5, 32.5, 58.2, 30.5);
    ctx.quadraticCurveTo(59.4, 34, 57.2, 36.5);
    ctx.quadraticCurveTo(55.6, 30.5, 51.4, 27.5);
    ctx.quadraticCurveTo(52.4, 31.5, 50.2, 34.8);
    ctx.quadraticCurveTo(49.2, 29, 46, 26.5);
    ctx.quadraticCurveTo(45.4, 30.5, 43.2, 33.6);
    ctx.quadraticCurveTo(40.8, 29.5, 36.8, 29.5);
    ctx.quadraticCurveTo(38.4, 33, 37.2, 36);
    ctx.quadraticCurveTo(34.2, 33.5, 31.8, 39);
    ctx.closePath();
    ctx.fillStyle = cel(ctx, 29, 19.5, 67, 39, hairHi, hair, hairLo, 0.28, 0.7);
    ctx.fill();
    ink(ctx, 1.4);
    ctx.stroke();
    // 发丝高光
    ctx.strokeStyle = rgba(hairHi, 0.5);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(42, 24);
    ctx.quadraticCurveTo(40, 29, 38.6, 33);
    ctx.moveTo(54, 24);
    ctx.quadraticCurveTo(56.4, 28, 57.6, 32);
    ctx.stroke();

    if (isVanguard) {
      // 半盔
      ctx.beginPath();
      ctx.moveTo(29.5, 32);
      ctx.quadraticCurveTo(28.6, 12.6, 48, 9);
      ctx.quadraticCurveTo(67.4, 12.6, 66.5, 32);
      ctx.quadraticCurveTo(58, 24.5, 48, 26.5);
      ctx.quadraticCurveTo(38, 24.5, 29.5, 32);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 28.6, 9, 67.4, 32, P.armorHi, P.armor, P.armorLo, 0.28, 0.7);
      ctx.fill();
      ink(ctx, 2.2);
      ctx.stroke();
      // 顶脊
      ctx.fillStyle = P.trim;
      ctx.beginPath();
      ctx.moveTo(45.2, 9.4);
      ctx.lineTo(48, 4.4);
      ctx.lineTo(50.8, 9.4);
      ctx.closePath();
      ctx.fill();
      ink(ctx, 1);
      ctx.stroke();
      // 盔沿
      ctx.strokeStyle = rgba(P.trim, 0.9);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(30.6, 30.4);
      ctx.quadraticCurveTo(48, 22.6, 65.4, 30.4);
      ctx.stroke();
      // 护颊
      ctx.beginPath();
      ctx.moveTo(30.6, 28.5);
      ctx.quadraticCurveTo(30.2, 35, 31.4, 41.5);
      ctx.quadraticCurveTo(33.6, 41.8, 34.6, 40.2);
      ctx.quadraticCurveTo(32.8, 35, 33.4, 29);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 30.2, 28.5, 34.6, 41.8, P.armorHi, P.armor, P.armorLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(65.4, 28.5);
      ctx.quadraticCurveTo(65.8, 35, 64.6, 41.5);
      ctx.quadraticCurveTo(62.4, 41.8, 61.4, 40.2);
      ctx.quadraticCurveTo(63.2, 35, 62.6, 29);
      ctx.closePath();
      ctx.fillStyle = cel(ctx, 61.4, 28.5, 65.8, 41.8, P.armorHi, P.armor, P.armorLo, 0.3, 0.7);
      ctx.fill();
      ink(ctx, 1.3);
      ctx.stroke();
      // 铆钉
      ctx.fillStyle = rgba(P.trim, 0.9);
      ctx.beginPath();
      ctx.arc(32.2, 33.5, 0.9, 0, TAU);
      ctx.arc(63.8, 33.5, 0.9, 0, TAU);
      ctx.fill();
    } else {
      // 兜帽内影
      ctx.beginPath();
      ctx.moveTo(24, 46);
      ctx.quadraticCurveTo(24, 20, 48, 15);
      ctx.quadraticCurveTo(72, 20, 72, 46);
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = 3.6;
      ctx.stroke();
      // 兜帽前缘
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = P.clothHi;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      if (isRanger) {
        // 领扣
        ctx.fillStyle = P.trim;
        ctx.beginPath();
        ctx.arc(48, 71.5, 2.6, 0, TAU);
        ctx.fill();
        ink(ctx, 1);
        ctx.stroke();
      } else {
        // 额冠宝石
        ctx.fillStyle = P.trim;
        ctx.beginPath();
        ctx.moveTo(48, 14.5);
        ctx.lineTo(50.4, 17.5);
        ctx.lineTo(48, 20.5);
        ctx.lineTo(45.6, 17.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(acc, 0.9);
        ctx.lineWidth = 1;
        ctx.stroke();
        glow(ctx, 48, 17.5, 10, acc, 0.4);
      }
    }

    // 前景光斑
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    sparkle(ctx, 20, 30, 3.2, acc, 0.6);
    sparkle(ctx, 78, 60, 2.2, acc, 0.45);
    ctx.restore();

    // 内边框阴影
    var vg = ctx.createRadialGradient(48, 44, 30, 48, 48, 62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 96, 96);

    ctx.restore();
  };
})();
