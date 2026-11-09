/* 场景：房间烘焙成近景层，拱洞透出视差远景，每帧叠火光和黑暗层 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var W = (G.World = G.World || {});
  var U = G.U;
  var K = 1.5; // 烘焙分辨率，和主画布一致
  var Z = 1.3; // 镜头拉近倍数

  function torch(ctx, x, y, t, seed) {
    var fl = Math.sin(t * 11 + seed) * 2 + Math.sin(t * 17 + seed * 2) * 1.4;
    ctx.fillStyle = "#2a1c14";
    ctx.fillRect(x - 3, y, 6, 22);
    ctx.fillStyle = "#4a3424";
    ctx.fillRect(x - 7, y - 3, 14, 5);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 90 + fl * 3);
    g.addColorStop(0, "rgba(255,170,90,0.5)");
    g.addColorStop(1, "rgba(255,120,50,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 100, y - 110, 200, 200);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 2);
    ctx.quadraticCurveTo(x - 9 + fl, y - 16, x + fl * 0.6, y - 26 - fl);
    ctx.quadraticCurveTo(x + 9 + fl, y - 14, x + 7, y - 2);
    ctx.closePath();
    ctx.fillStyle = "#ff9a3a";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 2);
    ctx.quadraticCurveTo(x - 3, y - 10, x + fl * 0.4, y - 16);
    ctx.quadraticCurveTo(x + 4, y - 9, x + 3, y - 2);
    ctx.closePath();
    ctx.fillStyle = "#fff0b8";
    ctx.fill();
  }

  var light = document.createElement("canvas");
  light.width = 320; light.height = 180;
  var lx = light.getContext("2d");

  W.Stage = {
    K: K,
    Z: Z,

    // 屏幕空间的飘灰和暗角
    drawAir: function (ctx, room, cam, t) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (var i = 0; i < 46; i++) {
        var sp = 14 + (i % 7) * 7;
        var x = ((i * 197 + Math.sin(t * 0.6 + i) * 34 - cam.x * Z * 0.8) % 1320 + 1320) % 1320 - 20;
        var y = 720 - (((i * 131 + t * sp) % 760) + 760) % 760;
        ctx.fillStyle = U.rgba(i % 3 ? "#ff9a4a" : "#ffd9a0", 0.22 + (i % 5) * 0.1);
        ctx.fillRect(x, y, 1.5 + (i % 3), 1.5 + (i % 3));
      }
      ctx.restore();
      var g = ctx.createRadialGradient(640, 360, 300, 640, 360, 780);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 720);
    },
    prepare: function (room) {
      if (!room.baked || room.sceneArtVersion !== W.SceneArt.version(room)) W.Bake(room);
    },

    drawBack: function (ctx, room, cam, t) {
      this.prepare(room);
      var far = room.far;
      var fx = -(cam.x * 0.28) % 1600;
      if (!(room.id === 'camp' && W.CampArt && W.CampArt.far(ctx, cam)) && !W.SceneArt.layer(ctx, room, cam, 'far', 0.28)) {
        ctx.drawImage(far, fx - (fx > 0 ? 1600 : 0), 0, 1600, 720);
        ctx.drawImage(far, fx + (fx > 0 ? 0 : 1600), 0, 1600, 720);
      }
      W.SceneArt.layer(ctx, room, cam, 'mid', 0.55);
      ctx.save();
      ctx.scale(Z, Z);
      ctx.translate(-cam.x, -cam.y);
      ctx.drawImage(room.baked, 0, 0, room.w * W.T, room.h * W.T);
      for (var i = 0; i < room.torches.length; i++) {
        var tc = room.torches[i];
        torch(ctx, tc[0] * W.T, tc[1] * W.T, t, i * 3.7);
      }
      // 光柱：彩窗和窄窗投下的光，亮度慢慢呼吸
      ctx.globalCompositeOperation = "lighter";
      for (i = 0; i < room.rays.length; i++) {
        var r = room.rays[i], a = 0.1 + Math.sin(t * 0.7 + i * 2) * 0.03, dx = r.dx || 90;
        var g = ctx.createLinearGradient(r.x, r.y, r.x + dx, r.y + r.len);
        g.addColorStop(0, U.rgba(r.col, a));
        g.addColorStop(1, U.rgba(r.col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(r.x - r.w / 2, r.y);
        ctx.lineTo(r.x + r.w / 2, r.y);
        ctx.lineTo(r.x + r.w / 2 + dx + 60, r.y + r.len);
        ctx.lineTo(r.x - r.w / 2 + dx - 60, r.y + r.len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.restore();
    },

    // 贴地的雾和离镜头最近的剪影，都在角色之前画
    drawFront: function (ctx, room, cam, t) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var fog = U.mix(room.tint, "#8a8a9a", 0.5);
      for (var i = 0; i < 3; i++) {
        var fy = 470 + i * 70 + Math.sin(t * 0.3 + i) * 12, fx = ((t * (9 + i * 5) - cam.x * Z * (0.5 + i * 0.2)) % 1600 + 1600) % 1600 - 800;
        var g = ctx.createRadialGradient(fx + 640, fy, 20, fx + 640, fy, 620);
        g.addColorStop(0, U.rgba(fog, 0.07));
        g.addColorStop(1, U.rgba(fog, 0));
        ctx.fillStyle = g;
        ctx.save();
        ctx.translate(0, fy);
        ctx.scale(1, 0.2);
        ctx.translate(0, -fy);
        ctx.fillRect(fx, fy - 620, 1280, 1240);
        ctx.restore();
      }
      ctx.restore();
      var f = room.front;
      if (f) ctx.drawImage(f, -cam.x * Z * 1.32 - 60, 0, f.width, 720);
    },

    // lights: [世界 x, y, 半径, 强度]
    drawDark: function (ctx, room, cam, lights, level) {
      var k = 320 / 1280 * Z;
      lx.globalCompositeOperation = "source-over";
      lx.clearRect(0, 0, 320, 180);
      lx.fillStyle = "rgba(5,3,10," + level + ")";
      lx.fillRect(0, 0, 320, 180);
      lx.globalCompositeOperation = "destination-out";
      for (var i = 0; i < lights.length; i++) {
        var l = lights[i];
        var x = (l[0] - cam.x) * k, y = (l[1] - cam.y) * k, r = l[2] * k;
        var g = lx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(0,0,0," + l[3] + ")");
        g.addColorStop(1, "rgba(0,0,0,0)");
        lx.fillStyle = g;
        lx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.drawImage(light, 0, 0, 1280, 720);
    }
  };
})();
