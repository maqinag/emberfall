/* 英雄武器：画在手的局部坐标里，原点是握点，angle=0 时刃朝上（-y） */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var OUT = "#3a2418";

  function asset(ctx, hero, name) {
    var art = G.Sprites && (G.Sprites.artOf("hero_weapons") || G.Sprites.artOf("hero_" + hero));
    var p = art && art.quality === "poster-v2" && art.parts[name];
    if (!p) return false;
    var image = ctx._skinWeapon && G.World.Skins.weaponImage(ctx._skinWeapon);
    ctx.drawImage(image || p.canvas, p.x, p.y, p.w, p.h);
    return true;
  }

  function line(ctx, w, color) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color || OUT;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
  }

  function grad(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  function blade(ctx, len, wid) {
    ctx.beginPath();
    ctx.moveTo(-wid, -4);
    ctx.lineTo(-wid * 0.86, -len + wid * 2.2);
    ctx.lineTo(0, -len);
    ctx.lineTo(wid * 0.86, -len + wid * 2.2);
    ctx.lineTo(wid, -4);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -wid, 0, wid, 0, [[0, "#8d95a1"], [0.48, "#e8ecf1"], [0.52, "#b4bac4"], [1, "#6d7380"]]);
    ctx.fill();
    line(ctx, 0.55);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-wid * 0.42, -6);
    ctx.lineTo(-wid * 0.36, -len + wid * 2.6);
    ctx.stroke();
  }

  function hilt(ctx, guard, grip) {
    ctx.fillStyle = "#6a4023";
    ctx.fillRect(-1.1, -3.6, 2.2, grip + 3.6);
    ctx.fillStyle = grad(ctx, 0, -6, 0, -3, [[0, "#ffe08a"], [1, "#a8741c"]]);
    ctx.beginPath();
    ctx.moveTo(-guard, -5.6);
    ctx.quadraticCurveTo(0, -3.4, guard, -5.6);
    ctx.lineTo(guard, -3.8);
    ctx.quadraticCurveTo(0, -2.2, -guard, -3.8);
    ctx.closePath();
    ctx.fill();
    line(ctx, 0.4);
    ctx.stroke();
    ctx.fillStyle = "#e0a92e";
    ctx.beginPath();
    ctx.arc(0, grip + 0.8, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function sword(ctx) {
    if (asset(ctx, "vanguard", "sword")) return;
    blade(ctx, 40, 2.5);
    hilt(ctx, 5.6, 4);
  }

  function greatsword(ctx) {
    if (asset(ctx, "vanguard", "greatsword")) return;
    blade(ctx, 58, 3.5);
    hilt(ctx, 8, 11);
  }

  function dagger(ctx) {
    if (asset(ctx, "ranger", "dagger")) return;
    blade(ctx, 21, 1.8);
    hilt(ctx, 3.4, 3);
  }

  function spear(ctx) {
    if (asset(ctx, "vanguard", "spear")) return;
    ctx.fillStyle = grad(ctx, -1, 0, 1, 0, [[0, "#5a3a22"], [0.5, "#a9713f"], [1, "#6a4023"]]);
    ctx.fillRect(-1, -58, 2, 84);
    line(ctx, 0.4);
    ctx.strokeRect(-1, -58, 2, 84);
    ctx.save();
    ctx.translate(0, -52);
    blade(ctx, 20, 2.6);
    ctx.restore();
    ctx.fillStyle = "#e0a92e";
    ctx.fillRect(-1.7, -58, 3.4, 2.6);
  }

  function staff(ctx, base, t, charge) {
    var frost = base === "frost_wand";
    if (asset(ctx, "mage", frost ? "frost_wand" : "staff")) {
      if (charge > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        var glow = ctx.createRadialGradient(0, -54, 1, 0, -54, 9 + charge * 6);
        glow.addColorStop(0, frost ? "rgba(170,235,255,0.6)" : "rgba(255,190,80,0.6)");
        glow.addColorStop(1, "rgba(255,210,120,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(-18, -72, 36, 36);
        ctx.restore();
      }
      return;
    }
    var col = frost ? "#bff2ff" : "#c79bff";
    var top = -46;
    ctx.fillStyle = grad(ctx, -1, 0, 1, 0, [[0, "#4a2c18"], [0.5, "#8a5a30"], [1, "#5a3a22"]]);
    ctx.beginPath();
    ctx.moveTo(-1.2, 30);
    ctx.lineTo(-1.4, top + 4);
    ctx.lineTo(1.4, top + 4);
    ctx.lineTo(1.2, 30);
    ctx.closePath();
    ctx.fill();
    line(ctx, 0.45);
    ctx.stroke();
    // 杖头的木爪托着晶体
    ctx.fillStyle = "#6a4023";
    ctx.beginPath();
    ctx.moveTo(-1.4, top + 5);
    ctx.quadraticCurveTo(-6, top + 1, -5, top - 5);
    ctx.quadraticCurveTo(-2.6, top - 1, 0, top + 1);
    ctx.quadraticCurveTo(2.6, top - 1, 5, top - 5);
    ctx.quadraticCurveTo(6, top + 1, 1.4, top + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0a92e";
    ctx.fillRect(-1.9, top + 7, 3.8, 2);
    var pulse = 0.5 + Math.sin(t * 4) * 0.12 + charge * 0.4;
    var g = ctx.createRadialGradient(0, top - 6, 0.5, 0, top - 6, 12 + charge * 8);
    g.addColorStop(0, G.U.rgba(col, Math.min(0.9, pulse)));
    g.addColorStop(1, G.U.rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, top - 6, 12 + charge * 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = grad(ctx, -3, top - 12, 3, top, [[0, "#ffffff"], [0.5, col], [1, frost ? "#4a9fc4" : "#7a48c8"]]);
    ctx.beginPath();
    ctx.moveTo(0, top - 13);
    ctx.lineTo(3.6, top - 7);
    ctx.lineTo(0, top);
    ctx.lineTo(-3.6, top - 7);
    ctx.closePath();
    ctx.fill();
    line(ctx, 0.4);
    ctx.stroke();
  }

  // 弓身沿 y 轴，握点在原点；pull 为 0..1 的弦拉距离，弦向 -x 方向拉
  function bow(ctx, pull, drawLen) {
    var R = 26;
    var hasArt = asset(ctx, "ranger", "bow");
    if (!hasArt) {
    ctx.beginPath();
    ctx.moveTo(-3, -R);
    ctx.quadraticCurveTo(7 - pull * 2, -R * 0.45, 2, 0);
    ctx.quadraticCurveTo(7 - pull * 2, R * 0.45, -3, R);
    line(ctx, 3, OUT);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#a9713f";
    ctx.stroke();
    }
    ctx.strokeStyle = "rgba(240,235,220,0.85)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    var tipX = hasArt && G.Sprites.artOf("hero_weapons") ? -12 : -3;
    var stringX = tipX - pull * drawLen;
    ctx.moveTo(tipX, -R);
    ctx.lineTo(stringX, 0);
    ctx.lineTo(tipX, R);
    ctx.stroke();
    if (pull > 0.08) {
      ctx.strokeStyle = "#d9c9a8";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(stringX, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.fillStyle = "#e8ecf1";
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(11, -1.6);
      ctx.lineTo(11, 1.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  function shield(ctx) {
    if (asset(ctx, "vanguard", "shield")) return;
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.quadraticCurveTo(0, -18, 10, -14);
    ctx.lineTo(9, 5);
    ctx.quadraticCurveTo(0, 17, -9, 5);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -10, 0, 10, 0, [[0, "#1f4e96"], [0.5, "#2f72c9"], [0.52, "#4f8fe0"], [1, "#2a66bd"]]);
    ctx.fill();
    line(ctx, 0.7);
    ctx.stroke();
    ctx.strokeStyle = "#e3b23c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8.6, -12.8);
    ctx.quadraticCurveTo(0, -16.2, 8.6, -12.8);
    ctx.lineTo(7.8, 4.4);
    ctx.quadraticCurveTo(0, 15, -7.8, 4.4);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = grad(ctx, 0, -7, 0, 1, [[0, "#e8ecf1"], [1, "#6d7380"]]);
    ctx.beginPath();
    ctx.arc(0, -3, 3.8, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, 0.5);
    ctx.stroke();
  }

  G.RigWeapons = {
    sword: sword, greatsword: greatsword, dagger: dagger, spear: spear,
    staff: staff, bow: bow, shield: shield,
    // 强化仅增加细铭纹和刃口微光，保留手绘材质本身。
    finish: function (ctx, base, t, level) {
      if (!level) return;
      ctx.save();
      var frost = base === "frost_wand", col = frost ? "#b5ebff" : base === "bow" || base === "twin_daggers" ? "#d7e9b3" : "#f1cd83";
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.36 + Math.sin(t * 2.4) * 0.08;
      ctx.strokeStyle = col; ctx.lineWidth = 0.55;
      for (var i = 0; i < Math.min(3, level); i++) {
        var y = -11 - i * 5;
        ctx.beginPath(); ctx.moveTo(0,y-2);ctx.lineTo(1.2,y);ctx.lineTo(0,y+2);ctx.lineTo(-1.2,y);ctx.closePath();ctx.stroke();
      }
      ctx.restore();
    },
    // 刃尖到握点的距离：拖尾和法术落点用
    reach: { slash: 40, slam: 58, flurry: 21, pierce: 72, staff: 54, bow: 0 }
  };
})();
