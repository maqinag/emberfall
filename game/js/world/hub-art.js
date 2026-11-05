/* 末灯营地：委托板、裂隙、同火石，以及营地场景本身 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function glow(ctx, x, y, r, col) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  W.HubArt = {
    board: function (ctx, x, y) {
      ctx.fillStyle = "#3a2618";
      ctx.fillRect(x - 40, y - 96, 7, 96);
      ctx.fillRect(x + 33, y - 96, 7, 96);
      ctx.fillStyle = "#5a3e28";
      ctx.fillRect(x - 46, y - 100, 92, 64);
      ctx.strokeStyle = "#201418";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 46, y - 100, 92, 64);
      [[-38, -92, 24, 30, -0.05], [-8, -94, 22, 24, 0.06], [18, -90, 22, 32, -0.03]].forEach(function (n) {
        ctx.save();
        ctx.translate(x + n[0] + n[2] / 2, y + n[1] + n[3] / 2);
        ctx.rotate(n[4]);
        ctx.fillStyle = "#d8c8a4";
        ctx.fillRect(-n[2] / 2, -n[3] / 2, n[2], n[3]);
        ctx.fillStyle = "#6a5a44";
        for (var i = 0; i < 3; i++) ctx.fillRect(-n[2] / 2 + 3, -n[3] / 2 + 6 + i * 6, n[2] - 6, 1.6);
        ctx.fillStyle = "#a83a2a";
        ctx.fillRect(-2, -n[3] / 2 - 1, 4, 4);
        ctx.restore();
      });
    },

    // 灯芯烧穿的洞：地上裂开，一道竖着的焦口悬在空中，碎石绕着它转
    portal: function (ctx, x, y, t) {
      var i, a = 0.75 + Math.sin(t * 3) * 0.2;
      glow(ctx, x, y - 76, 150, "rgba(255,110,40," + a * 0.55 + ")");
      ctx.strokeStyle = "rgba(255,130,60," + a + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 86, y + 1); ctx.lineTo(x - 52, y - 2); ctx.lineTo(x - 30, y + 2); ctx.lineTo(x, y);
      ctx.lineTo(x + 34, y + 2); ctx.lineTo(x + 60, y - 2); ctx.lineTo(x + 92, y + 1);
      ctx.stroke();
      var pts = [[0, -150], [11, -126], [5, -104], [22, -82], [9, -56], [16, -30], [0, -2], [-14, -30], [-7, -58], [-24, -84], [-8, -106], [-13, -128]];
      ctx.beginPath();
      pts.forEach(function (q, k) {
        var w = 1 + Math.sin(t * 2.2 + k) * 0.1;
        if (k) ctx.lineTo(x + q[0] * w, y + q[1]); else ctx.moveTo(x + q[0] * w, y + q[1]);
      });
      ctx.closePath();
      ctx.fillStyle = "#12060a";
      ctx.fill();
      ctx.strokeStyle = "#ffb060";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      for (i = 0; i < 12; i++) {
        var py = y - ((t * 46 + i * 13) % 150);
        ctx.fillStyle = i % 2 ? "#ff8a3a" : "#ffd98a";
        ctx.fillRect(x - 10 + ((i * 37) % 22), py, 2.2, 2.2);
      }
      ctx.restore();
      for (i = 0; i < 6; i++) {
        var ang = t * 0.5 + i * 1.05, ox = Math.cos(ang) * (46 + i * 3), oy = Math.sin(ang) * 16 - 76 - i * 7;
        ctx.fillStyle = Math.sin(ang) > 0 ? "#4a424e" : "#2e2a34";
        ctx.beginPath();
        ctx.moveTo(x + ox - 7, y + oy + 3); ctx.lineTo(x + ox - 2, y + oy - 6); ctx.lineTo(x + ox + 7, y + oy - 1); ctx.lineTo(x + ox + 3, y + oy + 6);
        ctx.closePath();
        ctx.fill();
      }
    },

    netstone: function (ctx, x, y, t) {
      var a = 0.6 + Math.sin(t * 2) * 0.25;
      ctx.beginPath();
      ctx.moveTo(x - 26, y); ctx.lineTo(x - 20, y - 86); ctx.lineTo(x + 4, y - 104); ctx.lineTo(x + 24, y - 78); ctx.lineTo(x + 28, y);
      ctx.closePath();
      ctx.fillStyle = "#3e3a46";
      ctx.fill();
      ctx.strokeStyle = "#201418";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      glow(ctx, x, y - 56, 56, "rgba(120,200,255," + a * 0.5 + ")");
      ctx.strokeStyle = "rgba(150,220,255," + a + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x - 7, y - 56, 10, 0, 7);
      ctx.moveTo(x + 17, y - 56);
      ctx.arc(x + 7, y - 56, 10, 0, 7);
      ctx.stroke();
    }
  };

  /* ---------- 末灯营地：烘焙的静态场景 ---------- */

  var LAMP_TOP = 300; // 镜头顶边约在 120，灯罩要完整留在画面里

  function tent(x, cx, floor, w, h, col, dark) {
    if (W.CampArt && W.CampArt.prop(x, dark === '#2e241c' || dark === '#2a1c1c' ? 0 : 1, cx, floor, w, h)) return;
    var left = cx - w / 2, right = cx + w / 2, top = floor - h;
    var g = x.createLinearGradient(left, 0, right, 0);
    g.addColorStop(0, dark);
    g.addColorStop(0.55, col);
    g.addColorStop(1, dark);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(left, floor);
    x.quadraticCurveTo(cx - w * 0.3, top + h * 0.34, cx - 4, top);
    x.lineTo(cx + 4, top);
    x.quadraticCurveTo(cx + w * 0.3, top + h * 0.34, right, floor);
    x.closePath();
    x.fill();
    x.strokeStyle = "#1a1014";
    x.lineWidth = 1.6;
    x.stroke();
    // 帐门
    x.fillStyle = "#0e0a0e";
    x.beginPath();
    x.moveTo(cx - w * 0.17, floor);
    x.lineTo(cx, top + h * 0.3);
    x.lineTo(cx + w * 0.17, floor);
    x.closePath();
    x.fill();
    // 补丁：这些布是从城里拆下来的
    x.fillStyle = "rgba(120,60,50,0.5)";
    x.fillRect(cx + w * 0.2, floor - h * 0.34, w * 0.13, h * 0.17);
    x.fillStyle = "rgba(70,80,100,0.45)";
    x.fillRect(cx - w * 0.33, floor - h * 0.24, w * 0.11, h * 0.14);
    x.strokeStyle = "#3a2a20";
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(cx, top - 14); x.lineTo(cx, top + 6);
    x.stroke();
  }

  function stall(x, cx, floor) {
    if (W.CampArt && W.CampArt.prop(x, 2, cx, floor, 200, 150)) return;
    x.fillStyle = "#3a2618";
    x.fillRect(cx - 86, floor - 124, 7, 124);
    x.fillRect(cx + 79, floor - 124, 7, 124);
    for (var i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? "#6a3a30" : "#8a7a5a";
      x.beginPath();
      x.moveTo(cx - 100 + i * 25, floor - 118);
      x.lineTo(cx - 100 + (i + 1) * 25, floor - 118);
      x.lineTo(cx - 92 + (i + 1) * 23, floor - 150);
      x.lineTo(cx - 92 + i * 23, floor - 150);
      x.closePath();
      x.fill();
      x.beginPath();
      x.arc(cx - 87.5 + i * 25, floor - 118, 12.5, 0, 3.15);
      x.fill();
    }
    x.fillStyle = "#4a3222";
    x.fillRect(cx - 74, floor - 44, 148, 8);
    x.fillStyle = "#2e2016";
    x.fillRect(cx - 68, floor - 36, 8, 36);
    x.fillRect(cx + 60, floor - 36, 8, 36);
  }

  function crate(x, cx, floor, s) {
    x.fillStyle = "#4a3424";
    x.fillRect(cx, floor - s, s, s);
    x.strokeStyle = "#2a1c12";
    x.lineWidth = 2;
    x.strokeRect(cx, floor - s, s, s);
    x.beginPath();
    x.moveTo(cx, floor - s); x.lineTo(cx + s, floor);
    x.stroke();
  }

  function tower(x, cx, floor, top, rng) {
    var bw = 190, tw = 104;
    function half(y) { return tw / 2 + ((bw - tw) / 2) * Math.pow((y - top) / (floor - top), 1.7); }
    var g = x.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
    g.addColorStop(0, "#201c26");
    g.addColorStop(0.45, "#4e4450");
    g.addColorStop(0.62, "#5a4c50");
    g.addColorStop(1, "#1a161e");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx - half(floor), floor);
    for (var y = floor; y >= top; y -= 12) x.lineTo(cx - half(y), y);
    for (y = top; y <= floor; y += 12) x.lineTo(cx + half(y), y);
    x.closePath();
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = "rgba(14,10,16,0.5)";
    x.lineWidth = 1.5;
    for (y = top + 8, row = 0; y < floor; y += 22) {
      x.beginPath();
      x.moveTo(cx - bw, y); x.lineTo(cx + bw, y);
      x.stroke();
    }
    var row = 0;
    for (y = top + 8; y < floor; y += 22, row++) {
      for (var bx = cx - bw + (row % 2) * 24; bx < cx + bw; bx += 48 + rng() * 10) {
        x.beginPath();
        x.moveTo(bx, y); x.lineTo(bx, y + 22);
        x.stroke();
      }
    }
    // 烟熏的痕迹：越往上越黑，灯在这里烧了几百年
    var soot = x.createLinearGradient(0, top, 0, top + 190);
    soot.addColorStop(0, "rgba(6,4,8,0.72)");
    soot.addColorStop(1, "rgba(6,4,8,0)");
    x.fillStyle = soot;
    x.fillRect(cx - bw, top, bw * 2, 190);
    x.restore();
    // 门
    x.fillStyle = "#0a070c";
    x.beginPath();
    x.moveTo(cx - 32, floor);
    x.lineTo(cx - 32, floor - 76);
    x.quadraticCurveTo(cx, floor - 118, cx + 32, floor - 76);
    x.lineTo(cx + 32, floor);
    x.closePath();
    x.fill();
    x.strokeStyle = "#6a5c5a";
    x.lineWidth = 5;
    x.stroke();
    [[-12, 0.52], [14, 0.32]].forEach(function (w) {
      var wy = top + (floor - top) * w[1];
      x.fillStyle = "#ffb060";
      x.fillRect(cx + w[0] - 5, wy, 10, 22);
      x.strokeStyle = "#1a1418";
      x.lineWidth = 2;
      x.strokeRect(cx + w[0] - 5, wy, 10, 22);
    });
    // 灯台：托盘和四根铜柱
    x.fillStyle = "#6e5a3a";
    x.fillRect(cx - 74, top - 9, 148, 11);
    x.fillStyle = "#a8884e";
    x.fillRect(cx - 74, top - 9, 148, 2.5);
    x.fillStyle = "#4a3a26";
    [-62, -22, 18, 58].forEach(function (d) { x.fillRect(cx + d, top - 84, 5, 76); });
    x.beginPath();
    x.moveTo(cx - 76, top - 84);
    x.quadraticCurveTo(cx, top - 138, cx + 76, top - 84);
    x.closePath();
    x.fillStyle = "#3a2e22";
    x.fill();
    x.strokeStyle = "#a8884e";
    x.lineWidth = 2;
    x.stroke();
  }

  W.HubArt.bake = function (c) {
    var x = c.x, T = c.T, fl = c.floorY, rng = c.rng;
    x.save();
    x.globalCompositeOperation = "destination-out";
    x.fillRect(0, 0, c.pw, fl);
    x.restore();
    // 崖顶的乱石：天际线不能是一条直线
    x.fillStyle = "#1e1820";
    x.beginPath();
    x.moveTo(0, fl);
    for (var rx = 0; rx <= c.pw + 60; rx += 50 + rng() * 80) x.lineTo(rx, fl - 26 - rng() * 62);
    x.lineTo(c.pw, fl);
    x.closePath();
    x.fill();
    tower(x, 26 * T, fl, LAMP_TOP, rng);
    tent(x, 4.6 * T, fl, 190, 118, "#6e5a44", "#2e241c");
    tent(x, 13.4 * T, fl, 170, 104, "#5a4e52", "#26202a");
    tent(x, 31.4 * T, fl, 180, 112, "#6a4a3e", "#2a1c1c");
    tent(x, 41.2 * T, fl, 164, 98, "#54564e", "#22241e");
    stall(x, 18 * T, fl);
    crate(x, 15.4 * T, fl, 34);
    crate(x, 16.1 * T, fl, 24);
    crate(x, 33.6 * T, fl, 30);
    crate(x, 43.4 * T, fl, 36);
    // 晾着的破布
    [[6.4, 11.6], [33.2, 39.6]].forEach(function (s) {
      var a = s[0] * T, b = s[1] * T, y = fl - 120;
      x.strokeStyle = "#2a2028";
      x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(a, y); x.quadraticCurveTo((a + b) / 2, y + 22, b, y);
      x.stroke();
      for (var i = 1; i < 6; i++) {
        var px = a + (b - a) * (i / 6), py = y + 22 * (1 - Math.pow(2 * i / 6 - 1, 2)) * 0.5;
        x.fillStyle = ["#6a4a3e", "#57606a", "#7a6a50", "#4e4450"][i % 4];
        x.fillRect(px - 9, py, 18, 22 + rng() * 14);
      }
    });
    // 灯笼杆
    [12.2, 30, 43].forEach(function (lx) {
      x.fillStyle = "#2e2016";
      x.fillRect(lx * T - 3, fl - 112, 6, 112);
      x.fillRect(lx * T - 3, fl - 112, 26, 4);
    });
  };

  W.Decor.back.lamp = W.HubArt.bake;
  W.Decor.WALL.lamp = "#2a2430";

  /* ---------- 末灯营地：活动的部分 ---------- */

  var SIGNS = { shop: "灰商", board: "委托板", portal: "裂隙", netstone: "同火石", fire: "篝火", nest: "灯灵窝", build: "修缮台" };

  W.HubArt.scene = function (ctx, g, t) {
    var T = W.T, fl = g.room.floor * T, cx = 26 * T, fy = LAMP_TOP - 9;
    glow(ctx, cx, fy - 34, 280, "rgba(255,170,90,0.42)");
    [["#ff7a2a", 32, 66], ["#ffa84a", 22, 50], ["#ffe6a8", 12, 30]].forEach(function (f, k) {
      var w = f[1], h = f[2], s = Math.sin(t * (5 + k * 2) + k) * 5, s2 = Math.sin(t * 8 + k) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - w, fy);
      ctx.bezierCurveTo(cx - w - 4, fy - h * 0.5, cx - 6 + s, fy - h * 0.6, cx + s2, fy - h - s);
      ctx.bezierCurveTo(cx + 7 + s, fy - h * 0.56, cx + w + 3, fy - h * 0.4, cx + w, fy);
      ctx.closePath();
      ctx.fillStyle = f[0];
      ctx.fill();
    });
    [12.2, 30, 43].forEach(function (lx, i) {
      var x = lx * T + 20, y = fl - 96, sway = Math.sin(t * 1.4 + i) * 2;
      glow(ctx, x + sway, y, 74, "rgba(255,170,90,0.5)");
      ctx.fillStyle = "#ffcf8a";
      ctx.fillRect(x - 5 + sway, y - 8, 10, 15);
      ctx.strokeStyle = "#2a1c12";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x - 5 + sway, y - 8, 10, 15);
    });
    W.Build.scene(ctx, g, t);
    var pl = g.player;
    ctx.textAlign = "center";
    ctx.font = "600 15px serif";
    g.room.objects.forEach(function (o) {
      var name = SIGNS[o.kind], d = Math.abs(o.x * T - pl.x);
      if (!name || d > 420) return;
      var top = o.kind === "portal" ? 178 : o.kind === "fire" ? 96 : 128;
      ctx.globalAlpha = Math.min(1, (420 - d) / 120);
      ctx.fillStyle = "rgba(8,6,10,0.6)";
      ctx.fillRect(o.x * T - 34, o.y * T - top - 16, 68, 22);
      ctx.fillStyle = "#efe2c4";
      ctx.fillText(name, o.x * T, o.y * T - top);
      ctx.globalAlpha = 1;
    });
  };

  // 逃上崖的人：裹着毯子，大多数只是坐着
  W.HubArt.refugee = function (ctx, x, y, t, v) {
    var cols = [["#6a5a4c", "#2e241e"], ["#50586a", "#22262e"], ["#6a4a44", "#2a1c1c"]][v % 3];
    var sit = v !== 1, b = Math.sin(t * 1.2 + v * 2) * 0.8, h = sit ? 44 : 66;
    var g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, cols[0]);
    g.addColorStop(1, cols[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.bezierCurveTo(x - 22, y - h * 0.5, x - 14, y - h + b, x, y - h + b);
    ctx.bezierCurveTo(x + 14, y - h + b, x + 21, y - h * 0.5, x + 18, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1a1014";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 2, y - h - 5 + b, 8.5, 0, 7);
    ctx.fillStyle = "#c8a48a";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 1, y - h - 6 + b, 10, 2.9, 6.5);
    ctx.fillStyle = cols[1];
    ctx.fill();
  };
})();
