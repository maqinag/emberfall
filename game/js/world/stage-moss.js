/* 苔庭场景：巨树树干、垂藤、发光菌。烘焙一次，运行时没有开销 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, D = W.Decor;
  var BARK = "#1e2418", BARK_LIT = "#39452a", VINE = "#2c4426", MOSS = "#5e8a3e", MOSS_LIT = "#8ab85a";

  function trunk(c, cx, w) {
    var x = c.x, lean = (c.rng() - 0.5) * 120;
    var g = x.createLinearGradient(cx - w, 0, cx + w, 0);
    g.addColorStop(0, BARK);
    g.addColorStop(0.4, BARK_LIT);
    g.addColorStop(1, BARK);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx - w * 0.7 + lean, 0);
    x.bezierCurveTo(cx - w * 0.6, c.ph * 0.4, cx - w * 0.8, c.floorY * 0.8, cx - w * 1.5, c.floorY + 4);
    x.lineTo(cx + w * 1.5, c.floorY + 4);
    x.bezierCurveTo(cx + w * 0.8, c.floorY * 0.8, cx + w * 0.6, c.ph * 0.4, cx + w * 0.7 + lean, 0);
    x.closePath();
    x.fill();
    x.strokeStyle = "rgba(10,14,8,0.5)";
    x.lineWidth = 3;
    for (var i = 0; i < 7; i++) {
      var bx = cx + (c.rng() - 0.5) * w * 1.1;
      x.beginPath();
      x.moveTo(bx + lean * 0.5, c.rng() * c.ph * 0.3);
      x.quadraticCurveTo(bx + (c.rng() - 0.5) * 40, c.floorY * 0.6, bx, c.floorY * (0.7 + c.rng() * 0.3));
      x.stroke();
    }
  }

  function vines(c) {
    var x = c.x;
    x.strokeStyle = VINE;
    for (var vx = c.rng() * 80; vx < c.pw; vx += 46 + c.rng() * 130) {
      var len = 90 + c.rng() * 240, sway = (c.rng() - 0.5) * 50;
      x.lineWidth = 2 + c.rng() * 3;
      x.beginPath();
      x.moveTo(vx, 0);
      x.quadraticCurveTo(vx + sway, len * 0.6, vx + sway * 0.3, len);
      x.stroke();
    }
  }

  function glowCaps(c, y, n) {
    var x = c.x;
    for (var i = 0; i < n; i++) {
      var gx = c.rng() * c.pw, s = 5 + c.rng() * 9;
      var g = x.createRadialGradient(gx, y - s, 1, gx, y - s, s * 5);
      g.addColorStop(0, "rgba(170,240,150,0.32)");
      g.addColorStop(1, "rgba(170,240,150,0)");
      x.fillStyle = g;
      x.fillRect(gx - s * 5, y - s * 6, s * 10, s * 10);
      x.fillStyle = "#b8e88a";
      x.beginPath();
      x.ellipse(gx, y - s, s, s * 0.6, 0, Math.PI, 0);
      x.fill();
    }
  }

  function mossCap(c, r) {
    var x = c.x;
    x.fillStyle = MOSS;
    x.beginPath();
    x.moveTo(r.x, r.y - 3);
    for (var bx = r.x; bx < r.x + r.w; bx += 12 + c.rng() * 16) x.lineTo(bx, r.y + 4 + c.rng() * 11);
    x.lineTo(r.x + r.w, r.y - 3);
    x.closePath();
    x.fill();
    x.fillStyle = MOSS_LIT;
    x.fillRect(r.x, r.y - 3, r.w, 3);
  }

  D.WALL.moss = "#1a2416";

  D.back.moss = function (c) {
    var x = c.x, T = c.T, g = x.createLinearGradient(0, 0, 0, c.ph);
    g.addColorStop(0, U.mix(c.room.tint, "#060a06", 0.84));
    g.addColorStop(1, U.mix(c.room.tint, "#0e140c", 0.68));
    x.fillStyle = g;
    if (c.room.sky) {
      // 树冠层透出天光：把上半挖开，far 层的天空会露出来
      x.save();
      x.globalCompositeOperation = "destination-out";
      x.fillRect(0, 0, c.pw, c.ph);
      x.restore();
    } else {
      x.fillRect(0, 0, c.pw, c.ph);
    }
    for (var cx = 3 * T + c.rng() * 4 * T; cx < c.pw; cx += (9 + c.rng() * 7) * T) trunk(c, cx, (1.1 + c.rng() * 1.3) * T);
    vines(c);
    glowCaps(c, c.floorY, Math.round(c.pw / 240));
    for (var i = 0; i < 3; i++) {
      c.rays.push({ x: c.rng() * c.pw, y: 0, len: c.floorY, w: 50 + c.rng() * 60, col: "#b8e88a", dx: (c.rng() - 0.5) * 160 });
    }
  };

  // 石砖盖成泥土和老根，这里不该有人砌过的地面
  function earth(c, r) {
    var x = c.x, g = x.createLinearGradient(0, r.y, 0, r.y + Math.min(r.h, 260));
    g.addColorStop(0, "#2e2a1c");
    g.addColorStop(1, "#14140e");
    x.fillStyle = g;
    x.fillRect(r.x, r.y, r.w, r.h);
    x.save();
    x.beginPath();
    x.rect(r.x, r.y, r.w, r.h);
    x.clip();
    x.strokeStyle = "#3e3522";
    var n = Math.ceil(r.w * r.h / 26000);
    for (var i = 0; i < n; i++) {
      var sx = r.x + c.rng() * r.w, sy = r.y + c.rng() * r.h;
      x.lineWidth = 3 + c.rng() * 6;
      x.beginPath();
      x.moveTo(sx, sy);
      x.bezierCurveTo(sx + 60, sy + (c.rng() - 0.5) * 90, sx + 130, sy + (c.rng() - 0.5) * 90, sx + 200 * (c.rng() + 0.4), sy + (c.rng() - 0.5) * 60);
      x.stroke();
    }
    x.fillStyle = "rgba(90,84,66,0.5)";
    for (i = 0; i < n; i++) {
      x.beginPath();
      x.ellipse(r.x + c.rng() * r.w, r.y + c.rng() * r.h, 8 + c.rng() * 16, 5 + c.rng() * 9, c.rng() * 3, 0, 7);
      x.fill();
    }
    x.restore();
  }

  D.floor.moss = function (c) {
    c.room.rects.forEach(function (r) { earth(c, r); });
    c.room.rects.forEach(function (r) { if (r.y < c.ph - 4 && r.w > c.T) mossCap(c, r); });
  };

  // 树冠层的远景：林海和薄雾，不是第一幕的城
  var baseFar = D.far;
  D.far = function (room, rng, sky, layer, K) {
    if (room.theme !== "moss" || !sky) return baseFar(room, rng, sky, layer, K);
    var L = layer(1600, 720, K), x = L.x, g = x.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "#26402e");
    g.addColorStop(0.55, "#8aa86a");
    g.addColorStop(0.8, "#e0c878");
    x.fillStyle = g;
    x.fillRect(0, 0, 1600, 720);
    ["#5e8058", "#3e6048", "#26402e"].forEach(function (col, i) {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(0, 720);
      for (var tx = 0; tx <= 1600; tx += 50 + rng() * 60) x.quadraticCurveTo(tx - 30, 400 + i * 80 - rng() * 90, tx, 450 + i * 80 + rng() * 40);
      x.lineTo(1600, 720);
      x.closePath();
      x.fill();
    });
    return L.c;
  };
})();
