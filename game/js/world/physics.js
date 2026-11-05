/* 矩形碰撞：实体脚底在 (x, y)，宽 w 高 h；先走 x 再走 y，单向平台只挡下落 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  G.World = G.World || {};

  function overlap(ax, ay, aw, ah, b) {
    return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
  }

  G.World.Physics = {
    overlap: overlap,

    // 房间数据转成像素矩形，每间只算一次
    compile: function (room, T) {
      if (room.rects) return;
      function px(r) { return { x: r[0] * T, y: r[1] * T, w: r[2] * T, h: r[3] * T }; }
      room.rects = room.solids.map(px);
      // 假墙不挡路，只是画出来
      if (room.fake) {
        room.fakeRects = room.fake.map(px);
        room.rects = room.rects.filter(function (r) { return !room.fakeRects.some(function (f) { return overlap(f.x, f.y, f.w, f.h, r); }); });
        var top = room.fake[0];
        room.rects.push({ x: 0, y: 0, w: top[2] * T, h: top[1] * T });
        room.rects.push({ x: 0, y: (top[1] + top[3]) * T, w: top[2] * T, h: (room.h - top[1] - top[3]) * T });
      }
      room.platRects = room.plats.map(function (p) { return { x: p[0] * T, y: p[1] * T, w: p[2] * T, h: 12 }; });
      room.spikeRects = room.spikes.map(function (s) { return { x: s[0] * T, y: s[1] * T + 12, w: s[2] * T, h: T - 12 }; });
    },

    move: function (e, room, dt) {
      var hw = e.w / 2, i, r;
      e.hitWall = 0;
      e.x += e.vx * dt;
      for (i = 0; i < room.rects.length; i++) {
        r = room.rects[i];
        if (r.root && e.sinking) continue;
        if (overlap(e.x - hw, e.y - e.h, e.w, e.h, r)) {
          if (e.vx > 0) { e.x = r.x - hw; e.hitWall = 1; } else if (e.vx < 0) { e.x = r.x + r.w + hw; e.hitWall = -1; }
          e.vx = 0;
        }
      }
      var prevFeet = e.y;
      e.y += e.vy * dt;
      e.onGround = false;
      for (i = 0; i < room.rects.length; i++) {
        r = room.rects[i];
        if (r.root && e.sinking) continue;
        if (overlap(e.x - hw, e.y - e.h, e.w, e.h, r)) {
          if (e.vy > 0) { e.y = r.y; e.onGround = true; } else if (e.vy < 0) { e.y = r.y + r.h + e.h; }
          e.vy = 0;
        }
      }
      if (e.vy >= 0 && !e.dropping) {
        for (i = 0; i < room.platRects.length; i++) {
          r = room.platRects[i];
          if (prevFeet <= r.y + 1 && e.y >= r.y && e.x + hw > r.x && e.x - hw < r.x + r.w) {
            e.y = r.y; e.vy = 0; e.onGround = true;
          }
        }
      }
    },

    // 脚下前方有没有地：怪物巡逻不掉坑
    groundAhead: function (e, room, dir) {
      var x = e.x + dir * (e.w / 2 + 8), y = e.y + 8, i, r;
      for (i = 0; i < room.rects.length; i++) {
        r = room.rects[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
      }
      for (i = 0; i < room.platRects.length; i++) {
        r = room.platRects[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return true;
      }
      return false;
    }
  };
})();
