/* 第二幕移动能力：壁跳、藤钩、潜根。都从 Player.update 的固定位置进来，player.js 只留调用 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, P = W.Physics;

  function M() { return W.TUNE.MOVES; }

  function overlapsRoot(p, room) {
    return room.rects.some(function (r) { return r.root && P.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, r); });
  }

  function blocked(p, room) {
    return room.rects.some(function (r) { return !r.root && P.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, r); });
  }

  function anchor(p, room) {
    var best = null, bestD = M().hookRange;
    (room.hooks || []).forEach(function (h) {
      var x = h[0] * T, y = h[1] * T, d = Math.hypot(x - p.x, y - p.y);
      if (d < bestD && y < p.y) { best = { x: x, y: y, d: d }; bestD = d; }
    });
    return best;
  }

  function latch(p, a) {
    var ang = Math.atan2(p.x - a.x, p.y - a.y), w = (p.vx * Math.cos(ang) - p.vy * Math.sin(ang)) / a.d;
    if (Math.abs(w) < M().hookKick) w = (a.x >= p.x ? 1 : -1) * M().hookKick;
    p.hook = { x: a.x, y: a.y, len: a.d, ang: ang, w: w };
    p.atkAnim = 0;
    G.Sound.play("click");
  }

  function release(p) {
    var h = p.hook, v = h.w * h.len * M().hookFling;
    p.vx = v * Math.cos(h.ang);
    p.vy = -v * Math.sin(h.ang) - M().hookLift;
    p.flingT = M().flingTime;
    p.sprung = true;
    p.airJumps = p.maxAir();
    p.hook = null;
    G.Sound.play("wind");
  }

  function swing(p, g, dt, inp) {
    var h = p.hook, N = W.TUNE.PLAYER;
    h.w += -(N.gravity / h.len) * Math.sin(h.ang) * dt;
    h.ang += h.w * dt;
    var ox = p.x, oy = p.y;
    p.x = h.x + Math.sin(h.ang) * h.len;
    p.y = h.y + Math.cos(h.ang) * h.len;
    p.flip = h.w * Math.cos(h.ang) >= 0 ? 1 : -1;
    p.onGround = false;
    p.vx = 0; p.vy = 0;
    if (blocked(p, g.room)) { p.x = ox; p.y = oy; p.hook = null; return; }
    if (inp.jumpPress || inp.interactPress) release(p);
  }

  W.Moves = {
    // 返回 true 表示这一帧的移动已经处理完
    pre: function (p, g, dt, inp, dirIn) {
      p.kicked = false;
      p.wallT = Math.max(0, (p.wallT || 0) - dt);
      p.wallLock = Math.max(0, (p.wallLock || 0) - dt);
      p.flingT = Math.max(0, (p.flingT || 0) - dt);
      if (p.stun > 0) p.hook = null;
      if (p.hook) { swing(p, g, dt, inp); return !!p.hook; }
      if (p.abilities.hook && !p.onGround && inp.interactPress && !p.busy()) {
        var a = anchor(p, g.room);
        if (a) { latch(p, a); return true; }
      }
      if (p.wallT > 0 && inp.jumpPress && !p.onGround) {
        p.vy = -W.TUNE.PLAYER.jump;
        p.vx = -p.wallDir * M().wallKick;
        p.flip = -p.wallDir;
        p.wallLock = M().wallLock;
        p.wallT = 0;
        p.kicked = true;
        p.airJumps = p.maxAir();
        W.Feel.dust(g, p.x + p.wallDir * p.w / 2, p.y - 30, 5);
        G.Sound.play("click");
      }
      p.sinking = !!p.abilities.sink && (p.rollT > 0 || overlapsRoot(p, g.room));
      return false;
    },

    // 被踢开或甩出去的这一小段时间里，方向键不能立刻把速度拉回来
    locked: function (p) { return p.wallLock > 0 || p.flingT > 0; },

    post: function (p, g, dirIn) {
      if (p.abilities.wall && !p.onGround && p.hitWall && dirIn === p.hitWall) {
        p.wallT = M().wallGrace;
        p.wallDir = p.hitWall;
        if (p.vy > M().wallSlide) p.vy = M().wallSlide;
      }
      // 滚到一半卡在根里：继续往前挤，不能把人留在墙里
      if (p.sinking && p.rollT <= 0 && overlapsRoot(p, g.room)) p.vx = p.rollDirX * M().sinkPush;
    },

    prompt: function (g) {
      var p = g.player;
      if (!p.abilities.hook || p.onGround || p.hook) return "";
      return anchor(p, g.room) ? "钩住" : "";
    },

    draw: function (ctx, g, t) {
      var p = g.player, room = g.room;
      (room.hooks || []).forEach(function (h) {
        var x = h[0] * T, y = h[1] * T, on = p.abilities.hook && Math.hypot(x - p.x, y - p.y) < M().hookRange;
        ctx.fillStyle = on ? "#ffd98a" : "#6e7a4a";
        ctx.beginPath();
        ctx.arc(x, y, 10 + (on ? Math.sin(t * 6) * 2 : 0), 0, 7);
        ctx.fill();
        ctx.strokeStyle = "#2c4426";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, 0);
        ctx.stroke();
      });
      if (p.hook) {
        ctx.strokeStyle = "#a8d070";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.hook.x, p.hook.y);
        ctx.lineTo(p.x, p.y - p.h / 2);
        ctx.stroke();
      }
    }
  };
})();
