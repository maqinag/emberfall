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

  function shot(ctx, s) {
    var col = s.owner === "hero" ? (s.kind === "ice" ? "#bff2ff" : s.kind === "orb" || s.kind === "meteor" ? "#c79bff" : "#fff4dc") : s.kind === "rock" ? "#8a6a58" : "#ff7a3a";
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

  function chest(ctx, x, y, open) {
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

  function object(ctx, g, o, t) {
    var x = o.x * T, y = o.y * T;
    if (o.needs && !g.flags[o.needs]) return;
    if (o.kind === "fire") bonfire(ctx, x, y, t);
    else if (o.kind === "chest") chest(ctx, x, y, g.flags["chest_" + o.id]);
    else if (o.kind === "stele") {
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
    } else if (o.kind === "npc") {
      if (o.who === "atai") atai(ctx, x, y, t);
      else wenqiu(ctx, x, y, t);
    }
  }

  W.Props = { shot: shot, object: object };
})();
