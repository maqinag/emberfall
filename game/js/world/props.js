/* 场景小物件和飞行物的绘制 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T;
  var OL = "#201418";

  function outline(ctx, w) {
    ctx.strokeStyle = OL;
    ctx.lineWidth = w || 1.4;
    ctx.lineJoin = "round";
    ctx.stroke();
  }

  function lin(ctx, x0, y0, x1, y1, a, b) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, a); g.addColorStop(1, b);
    return g;
  }

  function trap(ctx, s) {
    ctx.strokeStyle = "#d8e8c8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 8, 30, 8, 0, 0, 7);
    ctx.stroke();
    ctx.fillStyle = "#8a8490";
    [-20, -7, 7, 20].forEach(function (d) {
      ctx.beginPath();
      ctx.moveTo(s.x + d - 4, s.y + 8); ctx.lineTo(s.x + d, s.y - 6); ctx.lineTo(s.x + d + 4, s.y + 8);
      ctx.fill();
    });
  }

  function shot(ctx, s, t) {
    if (W.MonsterFX && W.MonsterFX.projectile(ctx, s, t || 0)) return;
    if (W.CombatArt && W.CombatArt.projectile(ctx, s, t || 0)) return;
    if (s.kind === "trap") { trap(ctx, s); return; }
    var col = s.owner === "hero" ? (s.kind === "ice" ? "#bff2ff" : s.kind === "orb" || s.kind === "meteor" ? "#c79bff" : "#fff4dc") : s.kind === "rock" ? "#8a6a58" : s.kind === "web" ? "#d8e8c8" : s.kind === "spore" ? "#b8e070" : s.kind === "spark" ? "#ffe36e" : "#ff7a3a";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.6);
    g.addColorStop(0, U.rgba(col, 0.9));
    g.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(s.x - s.r * 3, s.y - s.r * 3, s.r * 6, s.r * 6);
    ctx.restore();
    ctx.fillStyle = col;
    if (s.kind === "arrow") {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillRect(-16, -1, 26, 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (s.kind === "wave" ? 0.9 : 0.6), 0, 7);
      ctx.fill();
    }
  }

  function bonfire(ctx, x, y, t) {
    var frame = Math.floor(t * 8) % 8 + 1;
    if (W.TerrainArt && W.TerrainArt.draw(ctx, "bonfire_0" + frame, x - 48, y - 96, 96, 96)) return;
    // 石圈和交叉的柴
    for (var i = -3; i <= 3; i++) {
      ctx.fillStyle = i % 2 ? "#4a4450" : "#3a3540";
      ctx.beginPath();
      ctx.ellipse(x + i * 9.5, y - 3.4, 6, 4.2, 0, 0, 7);
      ctx.fill();
      outline(ctx, 1);
    }
    ctx.strokeStyle = "#3a2418";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 5); ctx.lineTo(x + 14, y - 22);
    ctx.moveTo(x + 20, y - 5); ctx.lineTo(x - 14, y - 22);
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var gl = ctx.createRadialGradient(x, y - 26, 4, x, y - 26, 96);
    gl.addColorStop(0, "rgba(255,170,80,0.55)");
    gl.addColorStop(1, "rgba(255,110,40,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(x - 100, y - 124, 200, 200);
    ctx.restore();
    [["#ff7a2a", 19, 62], ["#ffa84a", 14, 46], ["#ffe6a8", 8, 28]].forEach(function (f, k) {
      var w = f[1], h = f[2], s = Math.sin(t * (8 + k * 2) + k) * 3, s2 = Math.sin(t * 13 + k) * 2;
      ctx.beginPath();
      ctx.moveTo(x - w, y - 8);
      ctx.bezierCurveTo(x - w - 3, y - h * 0.5, x - 4 + s, y - h * 0.62, x + s2, y - h - s);
      ctx.bezierCurveTo(x + 5 + s, y - h * 0.58, x + w + 2, y - h * 0.42, x + w, y - 8);
      ctx.closePath();
      ctx.fillStyle = f[0];
      ctx.fill();
    });
  }

  function atai(ctx, x, y, t) {
    var b = Math.sin(t * 1.6) * 0.8;
    // 守灯人：驼背、斗篷、拄柴杖，手里一盏小灯
    ctx.strokeStyle = "#3a2418";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 20, y); ctx.lineTo(x + 25, y - 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.bezierCurveTo(x - 24, y - 26, x - 20, y - 54 + b, x - 2, y - 66 + b);
    ctx.bezierCurveTo(x + 12, y - 70 + b, x + 20, y - 50, x + 18, y);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y - 70, 0, y, "#6a5848", "#2e241e");
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.arc(x + 5, y - 62 + b, 11, 0, 7);
    ctx.fillStyle = "#2a2018";
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.arc(x + 9, y - 60 + b, 6.4, 0, 7);
    ctx.fillStyle = "#d9b08c";
    ctx.fill();
    ctx.fillStyle = "#3a2418";
    ctx.fillRect(x + 9, y - 61 + b, 3, 1.4);
    ctx.fillStyle = "#b8a890";
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 57 + b); ctx.quadraticCurveTo(x + 9, y - 46 + b, x + 13, y - 56 + b);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x + 25, y - 44, 1, x + 25, y - 44, 26);
    g.addColorStop(0, "rgba(255,190,110,0.9)");
    g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y - 72, 52, 52);
    ctx.restore();
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(x + 22, y - 48, 6, 8);
  }

  function wenqiu(ctx, x, y, t) {
    var w = Math.sin(t * 5) * 0.6;
    // 书记：席地而坐，膝上摊着名册，一直在写
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.quadraticCurveTo(x - 20, y - 36, x - 4, y - 44);
    ctx.quadraticCurveTo(x + 12, y - 40, x + 24, y);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y - 44, 0, y, "#566078", "#2a3040");
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.arc(x + 2, y - 52, 9.5, 0, 7);
    ctx.fillStyle = "#d9b08c";
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.arc(x, y - 55, 10, 3, 6.2);
    ctx.fillStyle = "#b8b4b0";
    ctx.fill();
    ctx.fillStyle = "#e8e0cc";
    ctx.fillRect(x + 6, y - 19, 26, 3);
    ctx.fillStyle = "#6a4023";
    ctx.fillRect(x + 6, y - 16, 26, 3);
    ctx.strokeStyle = "#e8e0cc";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 18 + w, y - 20); ctx.lineTo(x + 24 + w, y - 34);
    ctx.stroke();
  }

  function peddler(ctx, x, y, t) {
    var b = Math.sin(t * 1.4) * 0.7;
    // 灰商：背着比人还高的货篓，帽檐压得看不见脸
    ctx.fillStyle = lin(ctx, 0, y - 96, 0, y - 20, "#6a4e30", "#3a2a1c");
    ctx.beginPath();
    ctx.moveTo(x - 36, y - 18); ctx.lineTo(x - 42, y - 92 + b); ctx.lineTo(x - 6, y - 96 + b); ctx.lineTo(x - 4, y - 18);
    ctx.closePath();
    ctx.fill();
    outline(ctx);
    ctx.strokeStyle = "#2a1c12";
    ctx.lineWidth = 1.4;
    for (var i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 38 - i * 0.7, y - 18 - i * 15 + b * 0.5);
      ctx.lineTo(x - 5, y - 18 - i * 15.5 + b * 0.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.bezierCurveTo(x - 20, y - 26, x - 14, y - 56 + b, x + 2, y - 62 + b);
    ctx.bezierCurveTo(x + 16, y - 58 + b, x + 20, y - 30, x + 18, y);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y - 62, 0, y, "#57606a", "#262a32");
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.ellipse(x + 3, y - 66 + b, 22, 5, -0.08, 0, 7);
    ctx.fillStyle = "#2e2a26";
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 68 + b); ctx.quadraticCurveTo(x + 3, y - 90 + b, x + 13, y - 68 + b);
    ctx.closePath();
    ctx.fillStyle = "#3a352e";
    ctx.fill();
    outline(ctx);
    ctx.fillStyle = "#0e0c10";
    ctx.fillRect(x - 4, y - 62 + b, 15, 8);
    ctx.fillStyle = "#ffb04a";
    ctx.fillRect(x + 5, y - 59 + b, 3, 2);
    // 手里提的小灯
    ctx.strokeStyle = "#3a3640";
    ctx.beginPath();
    ctx.moveTo(x + 16, y - 36); ctx.lineTo(x + 26, y - 30); ctx.lineTo(x + 26, y - 22);
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x + 26, y - 16, 1, x + 26, y - 16, 30);
    g.addColorStop(0, "rgba(255,190,110,0.9)");
    g.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 4, y - 46, 60, 60);
    ctx.restore();
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(x + 23, y - 22, 6, 9);
  }

  function chest(ctx, x, y, open) {
    if (W.TerrainArt && W.TerrainArt.draw(ctx, open ? "chest_open" : "chest_closed", x - 32, y - 48, 64, 48)) return;
    ctx.fillStyle = lin(ctx, 0, y - 22, 0, y, "#6e4a2c", "#3a2416");
    ctx.fillRect(x - 21, y - 22, 42, 22);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x - 21, y - 22, 42, 22);
    ctx.fillStyle = "#a8741c";
    ctx.fillRect(x - 21, y - 14, 42, 3);
    ctx.beginPath();
    if (open) {
      ctx.moveTo(x - 21, y - 22); ctx.lineTo(x - 17, y - 40); ctx.lineTo(x + 25, y - 40); ctx.lineTo(x + 21, y - 22);
    } else {
      ctx.moveTo(x - 21, y - 22); ctx.quadraticCurveTo(x, y - 40, x + 21, y - 22);
    }
    ctx.closePath();
    ctx.fillStyle = open ? "#241610" : "#7a5634";
    ctx.fill();
    outline(ctx);
    if (!open) {
      ctx.fillStyle = "#e0a92e";
      ctx.fillRect(x - 4, y - 19, 8, 9);
    }
  }

  var ropeSign = "";

  function rope(ctx, x, y, t) {
    ctx.font = "600 18px serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,217,138," + (0.7 + Math.sin(t * 2.4) * 0.25) + ")";
    if (ropeSign) ctx.fillText(ropeSign, x, y - 118);
    if (W.TerrainArt && ["ladder_top", "ladder_middle", "ladder_bottom"].every(W.TerrainArt.ready)) {
      var art = W.TerrainArt, left = x - 26, top = y - 400, midStart = top + 39, midEnd = y - 27;
      art.draw(ctx, "ladder_top", left, top, 52, 39);
      art.draw(ctx, "ladder_bottom", left, midEnd, 52, 27);
      ctx.save(); ctx.beginPath(); ctx.rect(left, midStart, 52, midEnd - midStart); ctx.clip();
      for (var ly = midStart; ly < midEnd; ly += 19) art.draw(ctx, "ladder_middle", left, ly, 52, 19);
      ctx.restore(); return;
    }
    var sway = Math.sin(t * 1.3) * 5;
    ctx.strokeStyle = "#8a7048";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 400);
    ctx.quadraticCurveTo(x + sway, y - 180, x + sway * 0.4, y - 8);
    ctx.stroke();
    ctx.fillStyle = "#6a5434";
    for (var k = 1; k < 7; k++) ctx.fillRect(x - 7 + sway * k / 8, y - k * 56, 14, 5);
  }

  function object(ctx, g, o, t) {
    var x = o.x * T, y = o.y * T;
    if (o.needs && !g.flags[o.needs]) return;
    ropeSign = o.to === "moss_mouth" ? "往下 · 苔庭" : "";
    if ((o.kind === "npc" || o.kind === "shop") && W.NpcArt && W.NpcArt.draw(ctx, g, o, x, y)) return;
    if (o.kind === "rope") rope(ctx, x, y, t);
    else if (o.kind === "emberdoor") { if (g.flags.portal) W.Portal.art(ctx, x, y, t); }
    else if (o.kind === "nameroot") W.Names.art(ctx, g, o, t);
    else if (o.kind === "wishlamp") W.Wish.art(ctx, x, y, t);
    else if (o.kind === "herb") W.Herbs.art(ctx, g, o, t);
    else if (o.kind === "fire") {
      if (g.flags["fire_" + o.id] || !W.TerrainArt || !W.TerrainArt.draw(ctx, "bonfire_out", x - 48, y - 96, 96, 96)) bonfire(ctx, x, y, t);
    }
    else if (o.kind === "chest") chest(ctx, x, y, g.flags["chest_" + o.id]);
    else if (o.kind === "stele") {
      var steleId = ({stele_gate:1, stele_archive:2, stele_ante:3, stele_moss:4, stele_root:5})[o.talk] || 1;
      if (W.TerrainArt && W.TerrainArt.draw(ctx, "stele_" + steleId, x - 32, y - 96, 64, 96)) return;
      ctx.beginPath();
      ctx.moveTo(x - 22, y); ctx.lineTo(x - 20, y - 70); ctx.quadraticCurveTo(x, y - 86, x + 20, y - 70); ctx.lineTo(x + 22, y);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, x - 22, 0, x + 22, 0, "#2e2a34", "#5a5462");
      ctx.fill();
      outline(ctx);
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      for (var k = 0; k < 4; k++) ctx.fillRect(x - 12, y - 60 + k * 11, 24, 2);
    } else if (o.kind === "altar") {
      if (g.player.abilities[o.grants]) return;
      if (W.TerrainArt && W.TerrainArt.draw(ctx, "altar_" + o.grants, x - 56, y - 112, 112, 112)) {
        ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5;
        W.TerrainArt.draw(ctx, "glow_0" + [1, 2, 4, 6][Math.floor(t * 4) % 4], x - 35, y - 88, 70, 70);
        ctx.restore(); return;
      }
      ctx.fillStyle = lin(ctx, 0, y - 30, 0, y, "#5a5462", "#2e2a34");
      ctx.fillRect(x - 26, y - 28, 52, 28);
      ctx.strokeStyle = OL;
      ctx.strokeRect(x - 26, y - 28, 52, 28);
      var fy = y - 50 + Math.sin(t * 2) * 4;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var gl = ctx.createRadialGradient(x, fy, 1, x, fy, 34);
      gl.addColorStop(0, "rgba(255,170,90,0.9)");
      gl.addColorStop(1, "rgba(255,120,50,0)");
      ctx.fillStyle = gl;
      ctx.fillRect(x - 34, fy - 34, 68, 68);
      ctx.restore();
      ctx.fillStyle = "#fff0c0";
      ctx.beginPath();
      ctx.arc(x, fy, 5, 0, 7);
      ctx.fill();
    } else if (o.kind === "lever") {
      W.Mechs.lever(ctx, x, y, W.Mechs.pulled(g, o));
    } else if (o.kind === "shop") {
      peddler(ctx, x, y, t);
    } else if (W.HubArt[o.kind]) {
      W.HubArt[o.kind](ctx, x, y, t);
    } else if (o.kind === "npc") {
      if (o.who === "atai") atai(ctx, x, y, t);
      else if (o.who === "refugee") W.HubArt.refugee(ctx, x, y, t, o.v);
      else wenqiu(ctx, x, y, t);
    }
  }

  // 敌人头顶：架势条、不可格挡警告、破防处决提示
  function foeMarks(ctx, e, g, t) {
    if (e.dead) return;
    var art = W.CombatMarkerArt;
    if (!art || !art.status(ctx, e, t)) W.Status.marks(ctx, e, t);
    if (!art || !art.affix(ctx, e, t)) W.Affix.marks(ctx, e);
    if (W.MonsterFX) W.MonsterFX.actor(ctx, e, t);
    var top = e.y - e.h - 14, C = W.TUNE.COMBAT;
    var warningDrawn = art && art.warning(ctx, e, t);
    if (!warningDrawn && e.unblock && e.state === "wind") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var rg = ctx.createRadialGradient(e.x, e.y - e.h / 2, 4, e.x, e.y - e.h / 2, e.h);
      rg.addColorStop(0, "rgba(255,50,30,0.5)");
      rg.addColorStop(1, "rgba(255,30,20,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(e.x - e.h, e.y - e.h * 1.5, e.h * 2, e.h * 2);
      ctx.restore();
      ctx.font = "700 26px serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff4a32";
      ctx.fillText("危", e.x, top - 16);
    }
    if (e.brokenT > 0) {
      var a = 0.7 + Math.sin(t * 10) * 0.3;
      if (!art || !art.broken(ctx, e)) {
        ctx.save();
        ctx.translate(e.x, top - 18);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = "rgba(255,190,90," + a + ")";
        ctx.lineWidth = 3;
        ctx.strokeRect(-11, -11, 22, 22);
        ctx.restore();
      }
      ctx.font = "700 15px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd98a";
      ctx.fillText(W.Settings.label("attack") + " 处决", e.x, top - 40);
      return;
    }
    if (!e.isBoss && e.poiseV > 0) {
      var w = Math.max(34, e.w), f = e.poiseV / e.poiseMax;
      ctx.fillStyle = "rgba(6,4,10,0.7)";
      ctx.fillRect(e.x - w / 2 - 1, top - 1, w + 2, 5);
      ctx.fillStyle = f > 0.75 ? "#ff9a3a" : "#e3b23c";
      ctx.fillRect(e.x - (w * f) / 2, top, w * f, 3);
    }
    return C;
  }

  function charge(ctx, pl, t) {
    if (!(pl.chargeT > 0)) return;
    var C = W.TUNE.COMBAT, full = pl.chargeT >= C.chargeMin, f = Math.min(1, pl.chargeT / C.chargeMin);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = full ? "rgba(255,210,120,0.9)" : "rgba(255,170,90," + (0.3 + f * 0.4) + ")";
    ctx.lineWidth = full ? 3 + Math.sin(t * 24) : 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y - 40, 62 - f * 22, 0, 7);
    ctx.stroke();
    ctx.restore();
  }

  W.Props = { rope: rope, shot: shot, object: object, foeMarks: foeMarks, charge: charge, peddler: peddler, bonfire: bonfire };
})();
