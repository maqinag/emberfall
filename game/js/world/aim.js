/* 远程索敌：射手和法师的弹道自动瞄准最近的敌人。没有目标时照旧水平射，手动方向永远优先 */
(function () {
  "use strict";

  var G = window.G, W = G.World, P = W.Physics;
  var RANGE = 680, BEHIND = 320, HIGH = 460, MAX_TILT = 1.15, LOS_STEP = 24;

  function clear(g, ax, ay, bx, by) {
    var n = Math.ceil(Math.hypot(bx - ax, by - ay) / LOS_STEP);
    for (var i = 1; i < n; i++) {
      var x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      if (g.room.rects.some(function (r) { return !r.gate && P.overlap(x - 1, y - 1, 2, 2, r); })) return false;
    }
    return true;
  }

  function targets(g) {
    var list = g.foes.filter(function (e) { return !e.dead && e.active !== false; });
    // 决斗里对手是唯一目标
    if (g.duel && g.ghost && !g.ghost.downed) list = [{ x: g.ghost.tx === undefined ? g.ghost.x : g.ghost.tx, y: g.ghost.ty === undefined ? g.ghost.y : g.ghost.ty, h: 66 }];
    return list;
  }

  W.Aim = {
    // dir 为 0 表示前后都找
    find: function (g, p, dir) {
      var sx = p.x, sy = p.y - 26, best = null, bd = Infinity;
      targets(g).forEach(function (e) {
        var dx = e.x - sx, ty = e.y - e.h / 2, dy = ty - sy, ahead = dx * (dir || p.flip) >= 0;
        var range = dir ? RANGE : ahead ? RANGE : BEHIND;
        if (dir && !ahead) return;
        if (Math.abs(dx) > range || Math.abs(dy) > HIGH) return;
        // 太陡的目标按最大角度也打不到，不算
        if (Math.atan2(Math.abs(dy), Math.abs(dx)) > MAX_TILT) return;
        var d = Math.hypot(dx, dy) + (ahead ? 0 : 160);
        if (d < bd && clear(g, sx, sy, e.x, ty)) { bd = d; best = e; }
      });
      return best;
    },

    // 按下攻击且没按方向时，转向身后的敌人
    turn: function (g, p) {
      var e = this.find(g, p, 0);
      if (e && e.x !== p.x) p.flip = e.x > p.x ? 1 : -1;
    },

    // 返回弹道速度。sx sy 是出手点
    velocity: function (g, p, dir, speed, sx, sy) {
      var e = this.find(g, p, dir);
      if (!e) return { vx: dir * speed, vy: 0 };
      var a = Math.atan2(e.y - e.h / 2 - sy, Math.abs(e.x - sx) || 1);
      a = Math.max(-MAX_TILT, Math.min(MAX_TILT, a));
      return { vx: dir * Math.cos(a) * speed, vy: Math.sin(a) * speed };
    },

    // 落点类技能用：有目标砸目标，没有砸前方默认距离
    spot: function (g, p, dir, reach) {
      var e = this.find(g, p, dir);
      return e ? e.x : p.x + dir * reach;
    },

    draw: function (ctx, g, t) {
      var p = g.player;
      if (!p.wdef || !p.wdef.ranged || p.downed) return;
      var e = this.find(g, p, p.flip);
      if (!e) return;
      var y = e.y - e.h / 2, r = 16 + Math.sin(t * 5) * 2;
      ctx.strokeStyle = "rgba(255,217,138,0.75)";
      ctx.lineWidth = 2;
      for (var i = 0; i < 4; i++) {
        var a = i * Math.PI / 2 + t * 0.8;
        ctx.beginPath();
        ctx.arc(e.x, y, r, a, a + 0.9);
        ctx.stroke();
      }
    }
  };
})();
