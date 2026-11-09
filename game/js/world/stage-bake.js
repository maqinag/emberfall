/* 房间烘焙：远景、墙面、地形。每个房间一个主题，主题里的摆件在 stage-decor.js */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;
  var K = 1.5;
  var THEMES = {
    gate: "ruin", hall: "arcade", fire1: "shrine", cellar: "cellar", scribe: "study", archive: "study", crypt: "dungeon", oath: "dungeon", vault: "dungeon",
    belfry: "bell", wall: "rampart", fire2: "rampart", keep: "court", ante: "court", throne: "throne", rift: "rift",
    camp: "lamp", rift_a: "dungeon", rift_b: "court", rift_c: "throne"
  };
  var SKY = { ruin: 1, rampart: 1, rift: 1, lamp: 1 };

  function layer(w, h, k) {
    var c = document.createElement("canvas");
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    var x = c.getContext("2d");
    x.scale(k, k);
    return { c: c, x: x };
  }

  // 石材颗粒：一张平铺噪声叠在所有石面上，去掉矢量的塑料感
  var grain = null;
  function grainTile() {
    if (grain) return grain;
    var c = document.createElement("canvas");
    c.width = c.height = 256;
    var x = c.getContext("2d"), d = x.createImageData(256, 256), rng = U.seeded(99);
    for (var i = 0; i < d.data.length; i += 4) {
      var v = 110 + rng() * 40 + (rng() > 0.97 ? -60 : 0);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    // 叠几层放大的自身，得到大块明暗
    x.globalAlpha = 0.5;
    x.drawImage(c, 0, 0, 64, 64, 0, 0, 256, 256);
    x.globalAlpha = 0.35;
    x.drawImage(c, 0, 0, 24, 24, 0, 0, 256, 256);
    grain = c;
    return c;
  }

  function texture(x, X, Y, w, h, a) {
    x.save();
    x.globalCompositeOperation = "overlay";
    x.globalAlpha = a;
    x.fillStyle = x.createPattern(grainTile(), "repeat");
    x.fillRect(X, Y, w, h);
    x.restore();
  }

  // 不规则砌石：行高和块宽都随机，块间留灰缝，个别块破损
  function masonry(x, X, Y, w, h, rng, base, hmin, hmax) {
    x.fillStyle = U.mix(base, "#000000", 0.55);
    x.fillRect(X, Y, w, h);
    for (var y = Y; y < Y + h;) {
      var rh = hmin + rng() * (hmax - hmin);
      for (var bx = X - rng() * 70; bx < X + w;) {
        var bw = rh * (1.3 + rng() * 2.1), v = rng();
        var g = x.createLinearGradient(0, y, 0, y + rh);
        var col = U.mix(base, v > 0.5 ? "#e8d8c4" : "#000000", Math.abs(v - 0.5) * 0.34);
        g.addColorStop(0, U.mix(col, "#ffffff", 0.07));
        g.addColorStop(1, U.mix(col, "#000000", 0.2));
        x.fillStyle = g;
        var ins = 1 + rng() * 1.2;
        x.fillRect(bx + ins, y + ins, bw - ins * 2, rh - ins * 2);
        if (v > 0.9) {
          x.fillStyle = U.mix(base, "#000000", 0.5);
          x.beginPath();
          x.moveTo(bx + bw - 2, y + 2);
          x.lineTo(bx + bw - 4 - rng() * 16, y + 2);
          x.lineTo(bx + bw - 2, y + 4 + rng() * 12);
          x.closePath();
          x.fill();
        }
        bx += bw;
      }
      y += rh;
    }
  }

  function isOpen(room, px, py) {
    for (var i = 0; i < room.rects.length; i++) {
      var r = room.rects[i];
      if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return false;
    }
    return true;
  }

  function clipRects(x, list) {
    x.beginPath();
    list.forEach(function (r) { x.rect(r.x, r.y, r.w, r.h); });
    x.clip();
  }

  function terrain(x, room, rng, stone, cap) {
    var pw = room.w * W.T, ph = room.h * W.T, list = room.rects.concat(room.fakeRects || []);
    x.save();
    clipRects(x, list);
    if (!W.SceneArt.tile(x, room, "floor", pw, ph)) {
      masonry(x, 0, 0, pw, ph, rng, stone, 26, 58);
      texture(x, 0, 0, pw, ph, 0.5);
    }
    x.restore();
    var step = 10;
    list.forEach(function (r) {
      // 顶面：起伏的磨损边，受光
      for (var tx = r.x; tx < r.x + r.w; tx += step) {
        if (!isOpen(room, tx + step / 2, r.y - 4)) continue;
        var bump = rng() * 3;
        x.fillStyle = U.mix(cap, "#fff0d8", 0.16 + rng() * 0.2);
        x.fillRect(tx, r.y - bump, step + 0.5, 4 + bump);
        var g = x.createLinearGradient(0, r.y, 0, r.y + 26);
        g.addColorStop(0, U.rgba(cap, 0.55));
        g.addColorStop(1, U.rgba(cap, 0));
        x.fillStyle = g;
        x.fillRect(tx, r.y + 3, step + 0.5, 26);
        if (rng() > 0.72) {
          var w = 5 + rng() * 22, h = 3 + rng() * 9;
          x.fillStyle = U.mix(stone, rng() > 0.5 ? "#fff0d8" : "#000000", 0.28);
          x.beginPath();
          x.moveTo(tx, r.y);
          x.lineTo(tx + w * 0.3, r.y - h);
          x.lineTo(tx + w * 0.8, r.y - h * 0.6);
          x.lineTo(tx + w, r.y);
          x.fill();
        }
      }
      // 底面压暗，侧面有厚度
      for (var ux = r.x; ux < r.x + r.w; ux += W.T) {
        if (!isOpen(room, ux + 4, r.y + r.h + 4)) continue;
        var s = x.createLinearGradient(0, r.y + r.h - 18, 0, r.y + r.h + 46);
        s.addColorStop(0, "rgba(0,0,0,0.5)");
        s.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = s;
        x.fillRect(ux, r.y + r.h - 18, W.T, 64);
      }
      for (var uy = r.y; uy < r.y + r.h; uy += W.T) {
        [[r.x - 4, 1, r.x], [r.x + r.w + 4, -1, r.x + r.w]].forEach(function (e) {
          if (!isOpen(room, e[0], uy + 4)) return;
          var q = x.createLinearGradient(e[2], 0, e[2] + e[1] * 22, 0);
          q.addColorStop(0, U.rgba(cap, 0.3));
          q.addColorStop(1, U.rgba(cap, 0));
          x.fillStyle = q;
          x.fillRect(Math.min(e[2], e[2] + e[1] * 22), uy, 22, W.T);
        });
      }
    });
  }

  function platform(x, r, rng, kind) {
    if (W.TerrainArt && W.TerrainArt.tile(x, kind, r.x, r.y - 39, r.w, 54, 128)) return;
    var g = x.createLinearGradient(0, r.y, 0, r.y + 14);
    g.addColorStop(0, "#7a5a40");
    g.addColorStop(1, "#2e2018");
    x.fillStyle = g;
    x.fillRect(r.x, r.y, r.w, 13);
    for (var i = 0; i < r.w; i += 26 + rng() * 14) {
      x.fillStyle = "rgba(0,0,0,0.45)";
      x.fillRect(r.x + i, r.y, 2, 13);
      x.fillStyle = "rgba(255,230,190,0.12)";
      x.fillRect(r.x + i + 2, r.y + 1, 12, 1);
    }
    x.fillStyle = "#1e1410";
    [[r.x + 8, 1], [r.x + r.w - 8, -1]].forEach(function (b) {
      x.beginPath();
      x.moveTo(b[0], r.y + 13);
      x.lineTo(b[0] + b[1] * 22, r.y + 13);
      x.lineTo(b[0], r.y + 40);
      x.closePath();
      x.fill();
    });
    x.strokeStyle = "rgba(10,8,10,0.8)";
    x.lineWidth = 2;
    x.setLineDash([5, 2]);
    [r.x + 16, r.x + r.w - 16].forEach(function (cx) {
      x.beginPath();
      x.moveTo(cx, r.y);
      x.lineTo(cx, r.y - 70 - rng() * 60);
      x.stroke();
    });
    x.setLineDash([]);
  }

  function spikes(x, r) {
    if (W.TerrainArt) {
      var tile = Math.max(1, r.h * 2), ready = false;
      for (var at = 0; at < r.w; at += tile) {
        x.save(); x.beginPath(); x.rect(r.x + at, r.y, Math.min(tile, r.w - at), r.h); x.clip();
        ready = W.TerrainArt.draw(x, "spikes", r.x + at, r.y, tile, r.h); x.restore();
        if (!ready) break;
      }
      if (ready) return;
    }
    for (var sx = r.x; sx < r.x + r.w; sx += 16) {
      x.beginPath();
      x.moveTo(sx, r.y + r.h);
      x.lineTo(sx + 8, r.y);
      x.lineTo(sx + 16, r.y + r.h);
      x.closePath();
      var g = x.createLinearGradient(sx, 0, sx + 16, 0);
      g.addColorStop(0, "#5a5e68");
      g.addColorStop(0.5, "#d0d4dc");
      g.addColorStop(1, "#2a2a32");
      x.fillStyle = g;
      x.fill();
    }
  }

  // 前景：比角色更靠近镜头的暗色剪影，走动时滑得更快，纵深感全靠它
  function frontLayer(room, rng, theme) {
    var pw = room.w * W.T, fw = Math.max(1280, pw * 1.5) + 200;
    var L = layer(fw, 720, 1), x = L.x;
    x.filter = "blur(2.5px)";
    x.fillStyle = "#06040a";
    // 柱子细而稀、半透明：只给纵深，绝不能挡住人和怪
    x.globalAlpha = 0.5;
    for (var fx = 300 + rng() * 300; fx < fw; fx += 1100 + rng() * 800) {
      if (theme === "rampart" || theme === "rift" || theme === "lamp" || theme === "moss") continue;
      var w = 20 + rng() * 16;
      x.fillRect(fx, -10, w, 740);
      x.fillRect(fx - 9, 96, w + 18, 10);
    }
    x.globalAlpha = 1;
    // 贴底的碎石堆：圆润起伏，只占屏幕最下面一条
    x.beginPath();
    x.moveTo(-10, 730);
    for (var rx = -10; rx < fw; rx += 90 + rng() * 170) {
      x.quadraticCurveTo(rx + 40, 702 - rng() * 16, rx + 110, 716 + rng() * 8);
    }
    x.lineTo(fw + 10, 730);
    x.closePath();
    x.fill();
    x.filter = "none";
    return L.c;
  }

  W.Bake = function (room) {
    var T = W.T, pw = room.w * T, ph = room.h * T, theme = room.theme || THEMES[room.id] || "arcade";
    var rng = U.seeded(U.hash("room:" + room.id) >>> 0 || 7);
    var L = layer(pw, ph, K), x = L.x;
    var D = W.Decor;
    var wall = U.mix(room.tint, D.WALL[theme] || "#2a2230", 0.62);
    var stone = U.mix(room.tint, "#6a6068", 0.52);
    var ctx = { x: x, room: room, rng: rng, pw: pw, ph: ph, floorY: room.floor * T, wall: wall, T: T, rays: [], layer: layer, K: K };

    if (!W.SceneArt.tile(x, room, "wall", pw, ph)) {
      masonry(x, 0, 0, pw, ph, rng, wall, theme === "shrine" || theme === "rift" ? 40 : 24, theme === "shrine" || theme === "rift" ? 86 : 44);
      texture(x, 0, 0, pw, ph, 0.6);
    }
    D.back[theme](ctx);

    // 墙根积灰、顶部沉入黑暗
    x.globalCompositeOperation = "source-atop";
    var v = x.createLinearGradient(0, 0, 0, ph);
    v.addColorStop(0, "rgba(4,3,8,0.62)");
    v.addColorStop(0.5, "rgba(4,3,8,0.05)");
    v.addColorStop(1, U.rgba(U.mix(room.tint, "#000000", 0.35), 0.3));
    x.fillStyle = v;
    x.fillRect(0, 0, pw, ph);
    x.globalCompositeOperation = "source-over";

    terrain(x, room, rng, stone, U.mix(room.tint, "#a89888", 0.5));
    if (D.floor[theme]) D.floor[theme](ctx);
    room.platRects.forEach(function (r) { platform(x, r, rng, room.area === "moss" ? "platform_root" : (theme === "dungeon" ? "platform_stone" : "platform_wood")); });
    room.spikeRects.forEach(function (r) { spikes(x, r); });

    room.sceneArtVersion = W.SceneArt.version(room);
    room.baked = L.c;
    room.rays = ctx.rays;
    room.far = D.far(room, rng, !!(SKY[theme] || room.sky), layer, K);
    room.front = frontLayer(room, rng, theme);
  };
})();
