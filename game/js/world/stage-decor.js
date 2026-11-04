/* 房间主题摆件：拱廊、地牢、钟楼、王座……全部烘焙进墙面层 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;

  function arch(x, ax, top, w, bottom) {
    x.beginPath();
    x.moveTo(ax, bottom);
    x.lineTo(ax, top + w * 0.62);
    x.quadraticCurveTo(ax, top, ax + w / 2, top - w * 0.2);
    x.quadraticCurveTo(ax + w, top, ax + w, top + w * 0.62);
    x.lineTo(ax + w, bottom);
    x.closePath();
  }

  // 挖穿墙面露出远景，再围一圈拱石
  function opening(c, ax, top, w, bottom) {
    var x = c.x;
    x.save();
    x.globalCompositeOperation = "destination-out";
    arch(x, ax, top, w, bottom);
    x.fill();
    x.restore();
    arch(x, ax, top, w, bottom);
    x.strokeStyle = U.mix(c.wall, "#e8d8c4", 0.18);
    x.lineWidth = 9;
    x.stroke();
    x.strokeStyle = "rgba(0,0,0,0.55)";
    x.lineWidth = 1.6;
    x.setLineDash([3, 17]);
    x.lineDashOffset = 4;
    x.lineWidth = 9;
    x.stroke();
    x.setLineDash([]);
  }

  function column(c, cx, top, bottom, w) {
    var x = c.x;
    var g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    var b = U.mix(c.wall, "#d8ccb8", 0.16);
    g.addColorStop(0, U.mix(b, "#000000", 0.6));
    g.addColorStop(0.42, U.mix(b, "#ffffff", 0.14));
    g.addColorStop(1, U.mix(b, "#000000", 0.72));
    x.fillStyle = g;
    x.fillRect(cx - w / 2, top, w, bottom - top);
    for (var i = 0; i < 4; i++) {
      x.fillStyle = "rgba(0,0,0,0.22)";
      x.fillRect(cx - w / 2 + (i + 0.6) * w / 4.4, top, 1.6, bottom - top);
    }
    x.fillStyle = g;
    x.fillRect(cx - w / 2 - 9, top, w + 18, 14);
    x.fillRect(cx - w / 2 - 5, top + 14, w + 10, 8);
    x.fillRect(cx - w / 2 - 11, bottom - 20, w + 22, 20);
    x.fillRect(cx - w / 2 - 6, bottom - 30, w + 12, 10);
  }

  function banner(c, bx, by, w, h, col) {
    var x = c.x, t = 8;
    var g = x.createLinearGradient(bx, 0, bx + w, 0);
    g.addColorStop(0, U.mix(col, "#000000", 0.5));
    g.addColorStop(0.5, col);
    g.addColorStop(1, U.mix(col, "#000000", 0.6));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(bx, by);
    x.lineTo(bx + w, by);
    x.lineTo(bx + w, by + h);
    x.lineTo(bx + w / 2, by + h - 18);
    x.lineTo(bx, by + h);
    x.closePath();
    x.fill();
    x.strokeStyle = "#c9a15a";
    x.lineWidth = 1.5;
    x.strokeRect(bx + 5, by + t, w - 10, h - 36);
    x.fillStyle = "#c9a15a";
    x.beginPath();
    x.moveTo(bx + w / 2, by + 34);
    x.lineTo(bx + w / 2 + 11, by + 56);
    x.lineTo(bx + w / 2, by + 78);
    x.lineTo(bx + w / 2 - 11, by + 56);
    x.closePath();
    x.fill();
    x.fillStyle = "#3a2c20";
    x.fillRect(bx - 8, by - 5, w + 16, 6);
  }

  function chain(c, cx, top, len) {
    var x = c.x;
    x.strokeStyle = "rgba(14,12,16,0.85)";
    x.lineWidth = 3.4;
    x.setLineDash([7, 3]);
    x.beginPath();
    x.moveTo(cx, top);
    x.lineTo(cx, top + len);
    x.stroke();
    x.setLineDash([]);
  }

  function statue(c, sx, floorY, h) {
    var x = c.x;
    x.fillStyle = U.mix(c.wall, "#000000", 0.2);
    x.fillRect(sx - 30, floorY - 22, 60, 22);
    var g = x.createLinearGradient(sx - 24, 0, sx + 24, 0);
    g.addColorStop(0, U.mix(c.wall, "#000000", 0.55));
    g.addColorStop(0.5, U.mix(c.wall, "#d8ccb8", 0.22));
    g.addColorStop(1, U.mix(c.wall, "#000000", 0.7));
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(sx - 22, floorY - 22);
    x.quadraticCurveTo(sx - 26, floorY - h * 0.6, sx - 10, floorY - h * 0.86);
    x.quadraticCurveTo(sx, floorY - h - 8, sx + 10, floorY - h * 0.86);
    x.quadraticCurveTo(sx + 26, floorY - h * 0.6, sx + 22, floorY - 22);
    x.closePath();
    x.fill();
    x.fillStyle = "rgba(0,0,0,0.65)";
    x.beginPath();
    x.ellipse(sx, floorY - h * 0.84, 7, 10, 0, 0, 7);
    x.fill();
    x.fillStyle = U.mix(c.wall, "#d8ccb8", 0.3);
    x.fillRect(sx - 2, floorY - h * 0.7, 4, h * 0.56);
    x.fillRect(sx - 11, floorY - h * 0.56, 22, 4);
  }

  function stained(c, wx, top, w, h, cols) {
    var x = c.x;
    arch(x, wx, top, w, top + h);
    x.fillStyle = "#0a0810";
    x.fill();
    x.save();
    arch(x, wx + 6, top + 6, w - 12, top + h - 6);
    x.clip();
    var n = 0;
    for (var yy = top - w * 0.2; yy < top + h; yy += 26) {
      for (var xx = wx; xx < wx + w; xx += 22) {
        x.fillStyle = cols[(n++ + Math.floor(yy)) % cols.length];
        x.fillRect(xx + 1, yy + 1, 20, 24);
      }
    }
    x.restore();
    arch(x, wx, top, w, top + h);
    x.strokeStyle = "#2a2028";
    x.lineWidth = 6;
    x.stroke();
    c.rays.push({ x: wx + w / 2, y: top + 20, w: w * 0.8, len: c.floorY - top, col: cols[0] });
  }

  function arcade(c, step, w, h) {
    for (var ax = 3 * c.T; ax < c.pw - 4 * c.T; ax += step) opening(c, ax, Math.max(2.8 * c.T, c.floorY - h), w, c.floorY);
  }

  function barrel(c, bx, by) {
    var x = c.x, g = x.createLinearGradient(bx - 26, 0, bx + 26, 0);
    g.addColorStop(0, "#2a1a10");
    g.addColorStop(0.5, "#6e4a2c");
    g.addColorStop(1, "#1e120a");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(bx, by - 30, 26, 32, 0, 0, 7);
    x.fill();
    x.fillStyle = "#3a3640";
    x.fillRect(bx - 25, by - 46, 50, 4);
    x.fillRect(bx - 25, by - 18, 50, 4);
  }

  function cell(c, cx, floorY) {
    var x = c.x;
    x.fillStyle = "#07050a";
    arch(x, cx, floorY - 150, 96, floorY);
    x.fill();
    x.fillStyle = "#3a3e48";
    for (var i = 0; i < 6; i++) x.fillRect(cx + 6 + i * 16, floorY - 170, 5, 170);
    x.fillRect(cx - 4, floorY - 92, 106, 6);
    x.fillStyle = "#c9c0a8";
    x.beginPath();
    x.arc(cx + 40, floorY - 8, 8, 0, 7);
    x.fill();
    x.fillStyle = "#07050a";
    x.fillRect(cx + 36, floorY - 10, 3, 3);
    x.fillRect(cx + 42, floorY - 10, 3, 3);
  }

  W.Decor = {
    WALL: { ruin: "#3a3440", arcade: "#2e2630", shrine: "#2a2018", cellar: "#2e2218", study: "#30261c", dungeon: "#1e1e28", bell: "#2a2a34", rampart: "#3a3844", court: "#34242a", throne: "#3a1e18", rift: "#1a2a22" },

    back: {
      ruin: function (c) {
        var x = c.x, y = 4 * c.T;
        // 塌掉的墙头：锯齿挖掉上半，露出天空
        x.save();
        x.globalCompositeOperation = "destination-out";
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(0, y);
        for (var bx = 0; bx < c.pw; bx += 34 + c.rng() * 80) x.lineTo(bx, y + (c.rng() - 0.3) * 130);
        x.lineTo(c.pw, y);
        x.lineTo(c.pw, 0);
        x.closePath();
        x.fill();
        x.restore();
        arcade(c, 11 * c.T, 3.6 * c.T, 5.6 * c.T);
      },
      arcade: function (c) {
        var T = c.T;
        arcade(c, 9 * T, 4 * T, 7 * T);
        for (var cx = 2.1 * T; cx < c.pw - T; cx += 9 * T) {
          column(c, cx, 2 * T, c.floorY, 40);
          if (c.rng() > 0.25) banner(c, cx + 5.2 * T + 90, 3.2 * T, 54, 190, "#8e2128");
        }
      },
      shrine: function (c) {
        var T = c.T;
        arcade(c, 13 * T, 4 * T, 8 * T);
        [10, 18].forEach(function (tx) { if (tx * T < c.pw - 3 * T) statue(c, tx * T, c.floorY, 120); });
      },
      cellar: function (c) {
        var T = c.T, x = c.x;
        for (var ax = 4 * T; ax < c.pw - 3 * T; ax += 7 * T) {
          arch(x, ax, 5 * T, 4.4 * T, c.floorY);
          x.fillStyle = "rgba(0,0,0,0.5)";
          x.fill();
          x.strokeStyle = U.mix(c.wall, "#e8d8c4", 0.2);
          x.lineWidth = 7;
          x.stroke();
          barrel(c, ax + 1.2 * T, c.floorY);
          if (c.rng() > 0.4) barrel(c, ax + 3 * T, c.floorY);
        }
        x.fillStyle = "#2a1a10";
        for (var bx = 2 * T; bx < c.pw; bx += 5 * T) x.fillRect(bx, 2 * T, 18, 60);
        x.fillRect(0, 2 * T + 40, c.pw, 12);
      },
      study: function (c) {
        var T = c.T, x = c.x;
        for (var r = 0; r < 3; r++) {
          x.fillStyle = "#2a1a10";
          x.fillRect(3 * T, (3 + r * 1.8) * T, 9 * T, 8);
          for (var b = 3 * T + 4; b < 12 * T - 12;) {
            var w = 7 + c.rng() * 8, h = 26 + c.rng() * 26;
            x.fillStyle = ["#6e2a2a", "#2a4a5e", "#5e5428", "#3a3444"][Math.floor(c.rng() * 4)];
            x.fillRect(b, (3 + r * 1.8) * T - h, w, h);
            b += w + 1;
          }
        }
      },
      dungeon: function (c) {
        var T = c.T;
        for (var cx = 3 * T; cx < c.pw - 4 * T; cx += 6.5 * T) {
          if (c.rng() > 0.25) cell(c, cx, c.floorY);
          chain(c, cx + 4.6 * T, 2 * T, 80 + c.rng() * 170);
        }
        // 墙上的水渍
        for (var i = 0; i < c.pw / 170; i++) {
          var sx = c.rng() * c.pw, g = c.x.createLinearGradient(0, 2 * T, 0, c.floorY);
          g.addColorStop(0, "rgba(0,0,0,0.4)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          c.x.fillStyle = g;
          c.x.fillRect(sx, 2 * T, 14 + c.rng() * 40, c.floorY - 2 * T);
        }
      },
      bell: function (c) {
        var T = c.T, x = c.x, cx = c.pw / 2;
        for (var y = 8 * T; y < c.floorY; y += 7 * T) {
          x.fillStyle = "#2a1a10";
          x.fillRect(2 * T, y, c.pw - 4 * T, 14);
        }
        [6, 15, 24].forEach(function (ty) {
          x.fillStyle = "#c8d4ff";
          x.fillRect(3 * T, ty * T, 16, 70);
          x.fillRect(c.pw - 3 * T - 16, ty * T, 16, 70);
          c.rays.push({ x: 3 * T + 8, y: ty * T, w: 30, len: 240, col: "#c8d4ff", dx: 110 });
        });
        var by = 3 * T;
        x.fillStyle = "#2e1e10";
        x.fillRect(cx - 5 * T, by - 16, 10 * T, 16);
        var g = x.createLinearGradient(cx - 80, 0, cx + 80, 0);
        g.addColorStop(0, "#2a2018");
        g.addColorStop(0.45, "#a88a4a");
        g.addColorStop(1, "#1e1610");
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(cx - 34, by);
        x.quadraticCurveTo(cx - 44, by + 70, cx - 92, by + 136);
        x.lineTo(cx + 92, by + 136);
        x.quadraticCurveTo(cx + 44, by + 70, cx + 34, by);
        x.closePath();
        x.fill();
        chain(c, cx + 3, by + 136, 15 * T);
      },
      rampart: function (c) {
        var T = c.T, x = c.x, top = c.floorY - 3.4 * T;
        x.save();
        x.globalCompositeOperation = "destination-out";
        x.fillRect(0, 0, c.pw, top);
        x.restore();
        x.fillStyle = U.mix(c.wall, "#d8ccb8", 0.08);
        for (var mx = 0; mx < c.pw; mx += 2.4 * T) x.fillRect(mx, top - 34, 1.3 * T, 36);
        x.fillStyle = U.mix(c.wall, "#ffe6c0", 0.2);
        x.fillRect(0, top, c.pw, 4);
      },
      court: function (c) {
        var T = c.T;
        for (var ax = 4 * T; ax < c.pw - 4 * T; ax += 10 * T) {
          column(c, ax - 1.2 * T, 2 * T, c.floorY, 44);
          stained(c, ax + 1.5 * T, 3.4 * T, 3.4 * T, 6 * T, ["#a83030", "#2a4a9a", "#c9a03a", "#6a2a8a"]);
          statue(c, ax + 7.6 * T, c.floorY, 170);
        }
      },
      throne: function (c) {
        var T = c.T, x = c.x, cx = c.pw * 0.72;
        stained(c, cx - 3 * T, 2.4 * T, 6 * T, 7 * T, ["#d8602a", "#a83030", "#e8a83a", "#7a1e1e"]);
        for (var i = 0; i < 4; i++) banner(c, (5 + i * 8) * T, 2.6 * T, 60, 240, "#7e1a22");
        x.fillStyle = "#14080a";
        x.beginPath();
        x.moveTo(cx - 90, c.floorY);
        x.lineTo(cx - 80, c.floorY - 170);
        x.lineTo(cx - 40, c.floorY - 250);
        x.lineTo(cx, c.floorY - 300);
        x.lineTo(cx + 40, c.floorY - 250);
        x.lineTo(cx + 80, c.floorY - 170);
        x.lineTo(cx + 90, c.floorY);
        x.closePath();
        x.fill();
        column(c, cx - 8 * T, 2 * T, c.floorY, 52);
        column(c, cx + 5.6 * T, 2 * T, c.floorY, 52);
      },
      rift: function (c) {
        var x = c.x;
        x.save();
        x.globalCompositeOperation = "destination-out";
        x.beginPath();
        x.moveTo(c.pw * 0.46, 0);
        for (var y = 0; y < c.floorY; y += 40) x.lineTo(c.pw * 0.52 + (c.rng() - 0.5) * 70 + y * 0.26, y);
        for (y = c.floorY; y > 0; y -= 40) x.lineTo(c.pw * 0.62 + (c.rng() - 0.5) * 70 - y * 0.14 + 120, y);
        x.closePath();
        x.fill();
        x.restore();
      }
    },

    floor: {
      throne: function (c) {
        var x = c.x, T = c.T;
        x.fillStyle = "#6e1a22";
        x.fillRect(2 * T, c.floorY, c.pw - 4 * T, 7);
        x.fillStyle = "#c9a15a";
        x.fillRect(2 * T, c.floorY + 7, c.pw - 4 * T, 2);
      }
    },

    far: function (room, rng, sky, layer, K) {
      var L = layer(1600, 720, K), x = L.x, i;
      var g = x.createLinearGradient(0, 0, 0, 720);
      if (sky) {
        g.addColorStop(0, "#1a2240");
        g.addColorStop(0.5, "#5a3a58");
        g.addColorStop(0.8, "#c8683a");
        g.addColorStop(1, "#3a1e20");
      } else {
        g.addColorStop(0, "#0e0c16");
        g.addColorStop(0.7, U.mix(room.tint, "#0c0a14", 0.72));
        g.addColorStop(1, "#08060c");
      }
      x.fillStyle = g;
      x.fillRect(0, 0, 1600, 720);
      if (sky) {
        x.fillStyle = "#efe6cc";
        x.beginPath();
        x.arc(1130, 150, 58, 0, 7);
        x.fill();
        var m = x.createRadialGradient(1130, 150, 50, 1130, 150, 320);
        m.addColorStop(0, "rgba(240,220,190,0.3)");
        m.addColorStop(1, "rgba(240,220,190,0)");
        x.fillStyle = m;
        x.fillRect(780, 0, 700, 480);
        for (i = 0; i < 26; i++) {
          x.fillStyle = "rgba(255,210,180," + (0.04 + rng() * 0.07) + ")";
          x.beginPath();
          x.ellipse(rng() * 1600, 170 + rng() * 260, 100 + rng() * 240, 8 + rng() * 22, 0, 0, 7);
          x.fill();
        }
        // 崖上的远城：三层，越远越淡
        [["#3a2a44", 470, 0.9], ["#241a30", 520, 1.2], ["#120e1c", 590, 1.6]].forEach(function (l) {
          x.fillStyle = l[0];
          for (var tx = -30; tx < 1600;) {
            var w = (34 + rng() * 76) * l[2], h = (70 + rng() * 220) * l[2];
            x.fillRect(tx, l[1] + 170 - h, w, 720);
            x.beginPath();
            x.moveTo(tx - 5, l[1] + 170 - h);
            x.lineTo(tx + w / 2, l[1] + 170 - h - 46 * l[2]);
            x.lineTo(tx + w + 5, l[1] + 170 - h);
            x.fill();
            if (rng() > 0.5) {
              x.fillStyle = "#ffb060";
              x.fillRect(tx + w / 2, l[1] + 210 - h, 3, 5);
              x.fillStyle = l[0];
            }
            tx += w + rng() * 34;
          }
        });
      } else {
        // 室内远景：一层层退远的拱门，尽头有光
        var gl = x.createRadialGradient(800, 520, 20, 800, 520, 520);
        gl.addColorStop(0, U.rgba(room.tint, 0.42));
        gl.addColorStop(1, U.rgba(room.tint, 0));
        x.fillStyle = gl;
        x.fillRect(0, 0, 1600, 720);
        for (i = 0; i < 5; i++) {
          x.strokeStyle = "rgba(0,0,0," + (0.75 - i * 0.1) + ")";
          x.lineWidth = 30 - i * 5;
          for (var ax = 60 + i * 34; ax < 1600; ax += 320 - i * 34) {
            arch(x, ax, 150 + i * 48, 230 - i * 34, 720);
            x.stroke();
          }
        }
      }
      var f = x.createLinearGradient(0, 420, 0, 720);
      f.addColorStop(0, "rgba(0,0,0,0)");
      f.addColorStop(1, U.rgba(U.mix(room.tint, "#000000", 0.4), 0.6));
      x.fillStyle = f;
      x.fillRect(0, 420, 1600, 300);
      return L.c;
    }
  };
})();
