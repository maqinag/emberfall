/* 关卡机关：只有重击能打破的裂墙、拉杆、升降梯。状态都记在 flags 里，读档后保持 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T;

  function crackKey(id) { return "crack_" + id; }
  function leverKey(id) { return "lever_" + id; }

  W.Mechs = {
    // 每次进房重建：碰撞体是房间共用的，状态要跟当前存档走
    prepare: function (g, room) {
      g.crackDebris = [];
      room.rects = room.rects.filter(function (r) { return !r.crack; });
      (room.cracks || []).forEach(function (c) {
        if (!g.flags[crackKey(c.id)]) room.rects.push({ x: c.x * T, y: c.y * T, w: c.w * T, h: c.h * T, crack: c.id });
      });
      room.platRects = room.platRects.filter(function (r) { return !r.lift; });
      (room.lifts || []).forEach(function (l) {
        room.platRects.push({ x: l.x * T, y: l.top * T, w: l.w * T, h: 12, lift: l, dir: 1, wait: 0 });
      });
    },

    update: function (g, dt) {
      var pl = g.player;
      g.crackDebris = (g.crackDebris || []).filter(function (d) { d.age += dt; return d.age < 0.6; });
      g.room.platRects.forEach(function (r) {
        var l = r.lift;
        if (!l || !g.flags[leverKey(l.id)]) return;
        if (r.wait > 0) { r.wait -= dt; return; }
        var riding = pl.onGround && Math.abs(pl.y - r.y) < 3 && pl.x + pl.w / 2 > r.x && pl.x - pl.w / 2 < r.x + r.w;
        var top = l.top * T, bottom = l.bottom * T;
        var ny = U.clamp(r.y + r.dir * l.speed * dt, top, bottom);
        if (ny === top || ny === bottom) { r.dir = -r.dir; r.wait = 1; }
        if (riding) pl.y += ny - r.y;
        r.y = ny;
      });
    },

    // 返回有没有打到裂墙。普通攻击不破墙，但要告诉玩家该怎么做
    strike: function (g, box, heavy) {
      W.Horde.strike(g, box);
      var hit = g.room.rects.filter(function (r) { return r.crack && W.Physics.overlap(box.x, box.y, box.w, box.h, r); });
      hit.forEach(function (r) {
        if (heavy) { this.shatter(g, r); return; }
        W.Feel.spark(g, box.x + box.w / 2, box.y + box.h / 2, g.player.flip, "#c8b89a");
        g.toast = "墙上有裂缝，但这一下不够重。按住攻击蓄力试试";
        g.toastT = 3;
      }, this);
      return hit.length > 0;
    },

    shatter: function (g, r) {
      g.flags[crackKey(r.crack)] = true;
      (g.crackDebris || (g.crackDebris = [])).push({ x:r.x, y:r.y, w:r.w, h:r.h, age:0 });
      g.room.rects = g.room.rects.filter(function (q) { return q !== r; });
      for (var i = 0; i < 4; i++) g.burst(r.x + r.w / 2, r.y + (r.h * (i + 0.5)) / 4, "#8a7c6a", 14);
      g.shake(12);
      g.toast = "裂墙塌了";
      g.toastT = 3;
      G.Sound.play("crit");
      g.writeSave();
    },

    pull: function (g, o) {
      g.flags[leverKey(o.id)] = true;
      g.toast = o.text;
      g.toastT = 4;
      g.shake(4);
      G.Sound.play("click");
      g.writeSave();
    },

    pulled: function (g, o) { return !!g.flags[leverKey(o.id)]; },

    draw: function (ctx, g, t) {
      g.room.rects.forEach(function (r) { if (r.crack) crackWall(ctx, r, t); });
      (g.crackDebris || []).forEach(function (d) {
        if (W.TerrainArt) W.TerrainArt.draw(ctx, "crumble_0" + Math.min(6, Math.floor(d.age * 10) + 1), d.x, d.y, d.w, d.h);
      });
      g.room.platRects.forEach(function (r) { if (r.lift) lift(ctx, r); });
    },

    lever: function (ctx, x, y, on) {
      if (W.TerrainArt && W.TerrainArt.draw(ctx, on ? "lever_on" : "lever", x - 38, y - 76, 76, 76)) return;
      ctx.fillStyle = "#2e2a34";
      ctx.fillRect(x - 15, y - 12, 30, 12);
      ctx.fillStyle = "#5a5462";
      ctx.fillRect(x - 15, y - 12, 30, 2);
      ctx.save();
      ctx.translate(x, y - 10);
      ctx.rotate(on ? 0.7 : -0.7);
      ctx.fillStyle = "#6a6470";
      ctx.fillRect(-2.5, -36, 5, 36);
      ctx.fillStyle = on ? "#ffb04a" : "#a83a2a";
      ctx.beginPath();
      ctx.arc(0, -38, 6, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  };

  function crackWall(ctx, r, t) {
    if (W.TerrainArt && W.TerrainArt.draw(ctx, "crumble_01", r.x, r.y, r.w, r.h)) return;
    ctx.fillStyle = "#3a3640";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#4a4650";
    for (var y = r.y, row = 0; y < r.y + r.h; y += 24, row++) {
      for (var x = r.x + (row % 2 ? -22 : 0); x < r.x + r.w; x += 44) {
        var bx = Math.max(x, r.x);
        ctx.fillRect(bx + 1, y + 1, Math.min(42, r.x + r.w - bx - 1), 22);
      }
    }
    // 裂缝里透一点火光，让人远远就能认出来
    var cx = r.x + r.w / 2, a = 0.55 + Math.sin(t * 2.4) * 0.2;
    ctx.strokeStyle = "rgba(255,150,70," + a + ")";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, r.y);
    ctx.lineTo(cx + 10, r.y + r.h * 0.28);
    ctx.lineTo(cx - 12, r.y + r.h * 0.52);
    ctx.lineTo(cx + 6, r.y + r.h * 0.76);
    ctx.lineTo(cx - 6, r.y + r.h);
    ctx.moveTo(cx + 10, r.y + r.h * 0.28);
    ctx.lineTo(cx + 28, r.y + r.h * 0.36);
    ctx.moveTo(cx - 12, r.y + r.h * 0.52);
    ctx.lineTo(cx - 30, r.y + r.h * 0.62);
    ctx.stroke();
  }

  function lift(ctx, r) {
    var top = r.lift.top * T - 240;
    ctx.fillStyle = "#26232c";
    ctx.fillRect(r.x + 8, top, 4, r.y - top);
    ctx.fillRect(r.x + r.w - 12, top, 4, r.y - top);
    ctx.fillStyle = "#4a3424";
    ctx.fillRect(r.x, r.y, r.w, 12);
    ctx.fillStyle = "#6e4e34";
    ctx.fillRect(r.x, r.y, r.w, 3);
    ctx.fillStyle = "#26232c";
    for (var x = r.x + 18; x < r.x + r.w - 12; x += 26) ctx.fillRect(x, r.y + 4, 3, 8);
  }
})();
