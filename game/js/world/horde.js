/* 成群清怪：苔庭的怪群、可破坏物、血球、连杀奖励。第一幕是新手流程，都不生效 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T, P = W.Physics;
  var HERBS = ["leaf", "cap", "root"];

  function C() { return W.TUNE.HORDE; }
  function hash(i) { var s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); }
  function solidAt(g, x, y) { return g.room.rects.some(function (r) { return P.overlap(x - 2, y - 2, 4, 4, r); }); }

  function pack(g, e, killed) {
    var c = C(), n = c.pack[0] + Math.floor(hash(e.slot + 1 + g.room.w) * (c.pack[1] - c.pack[0] + 1));
    for (var i = 0; i < n; i++) {
      var slot = 1000 + e.slot * 10 + i, x = e.x + (i % 2 ? 1 : -1) * (50 + Math.floor(i / 2) * 60);
      if (killed[slot] || solidAt(g, x, e.y - 30)) continue;
      var m = new W.Enemy(c.minion, x, e.y, false);
      m.slot = slot;
      W.NewPlus.dress(g, m);
      g.foes.push(m);
    }
  }

  function props(g, room, killed) {
    var c = C(), n = Math.floor(room.w / c.propEvery);
    for (var i = 0; i < n; i++) {
      var x = (6 + (room.w - 12) * (i + hash(i + room.w) * 0.6) / n) * T, y = room.floor * T, key = "p" + i;
      if (killed[key] || !solidAt(g, x, y + 6) || solidAt(g, x, y - 20)) continue;
      g.props.push({ x: x, y: y, key: key, big: hash(i + 7) > 0.6 });
    }
  }

  function smash(g, o) {
    var c = C(), p = g.player, r = Math.random();
    (g.killed[g.room.id] = g.killed[g.room.id] || {})[o.key] = 1;
    g.burst(o.x, o.y - 20, "#b89a6a", 14);
    W.ArtPack.play(g, "crate_break", o.x, o.y, { life: 0.35, w: 72, h: 72, ground: true });
    W.Feel.dust(g, o.x, o.y, 4);
    if (r < c.propOrb) { W.Horde.orb(g, o.x, o.y - 20); return; }
    if (r < c.propOrb + c.propHerb) {
      var k = HERBS[Math.floor(Math.random() * HERBS.length)];
      p.herbs[k] = (p.herbs[k] || 0) + 1;
      g.number(o.x, o.y - 50, W.TUNE.HERBS.list[k].name, "#b8e88a");
      return;
    }
    var souls = U.randInt(c.propSouls[0], c.propSouls[1]);
    p.souls += souls;
    g.number(o.x, o.y - 50, "+" + souls + " 龙魂", "#7fe0d0");
  }

  function streakEnd(g) {
    var s = g.streak, c = C();
    g.streak = null;
    if (!s || s.n < c.streakMin) return;
    var souls = s.n * c.streakSouls;
    g.player.souls += souls;
    g.toast = "屠戮 " + s.n + "：+" + souls + " 龙魂";
    g.toastT = 2.5;
  }

  W.Horde = {
    active: function (g) { return !!g.flags.act1_done; },

    // 离开房间前没结算的连杀不能丢
    prepare: function (g, room) {
      if (g.streak) streakEnd(g);
      g.orbs = []; g.props = [];
      if (room.area !== "moss" || g.run) return;
      var killed = g.killed[room.id] || {};
      g.foes.slice().forEach(function (e) { if (!e.isBoss) pack(g, e, killed); });
      props(g, room, killed);
    },

    emberMul: function (g) { return this.active(g) ? C().ember : 1; },

    // 敌人在够得着的地方才连打，身边没怪时按住还是蓄力
    autoAttack: function (g, p) {
      if (!this.active(g) || g.duel) return false;
      if (p.wdef.ranged) return !!W.Aim.find(g, p, p.flip);
      var reach = p.wdef.reach + C().holdReach;
      return g.foes.some(function (e) { return !e.dead && e.active !== false && Math.abs(e.x - p.x) < reach && Math.abs(e.y - p.y) < 130; });
    },

    orb: function (g, x, y) { g.orbs.push({ x: x, y: y, vy: -260, t: 0 }); },

    onKill: function (g, e) {
      if (!this.active(g) || e.summoned) return;
      var c = C(), s = g.streak = g.streak || { n: 0, t: 0 };
      s.n++; s.t = c.streakTime;
      if (s.n >= c.streakMin && s.n % c.streakMin === 0) g.number(g.player.x, g.player.y - 130, "屠戮 " + s.n, "#ff9a3a");
      if (Math.random() < (e.elite || e.isBoss ? 1 : c.orbChance)) this.orb(g, e.x, e.y - 30);
    },

    strike: function (g, box) {
      var hit = (g.props || []).filter(function (o) { return P.overlap(o.x - 16, o.y - 40, 32, 40, box); });
      hit.forEach(function (o) { smash(g, o); });
      if (hit.length) g.props = g.props.filter(function (o) { return hit.indexOf(o) < 0; });
    },

    tick: function (g, dt) {
      var p = g.player, c = C(), floor = g.room.floor * T;
      if (g.streak && (g.streak.t -= dt) <= 0) streakEnd(g);
      for (var i = (g.orbs || []).length - 1; i >= 0; i--) {
        var o = g.orbs[i];
        o.t += dt;
        o.vy += 1400 * dt;
        o.y = Math.min(floor - 14, o.y + o.vy * dt);
        if (o.t > 0.25 && Math.hypot(o.x - p.x, o.y - p.y + 30) < c.orbR) {
          p.hp = Math.min(p.maxHp, p.hp + p.maxHp * c.orbHeal);
          g.burst(p.x, p.y - 40, "#e05a5a", 8);
          g.orbs.splice(i, 1);
        } else if (o.t > c.orbLife) g.orbs.splice(i, 1);
      }
    },

    draw: function (ctx, g, t) {
      (g.props || []).forEach(function (o) {
        var w = o.big ? 28 : 22, h = o.big ? 36 : 28, art = W.ArtPack.img(o.big ? "crate_big" : "crate_small");
        if (art) { ctx.drawImage(art, o.x - 30, o.y - (o.big ? 56 : 48), 60, 60); return; }
        ctx.fillStyle = "#5e4a36";
        ctx.fillRect(o.x - w / 2, o.y - h, w, h);
        ctx.fillStyle = "#7e6448";
        ctx.fillRect(o.x - w / 2, o.y - h, w, 5);
        ctx.fillRect(o.x - w / 2, o.y - h / 2, w, 3);
      });
      (g.orbs || []).forEach(function (o) {
        var r = 8 + Math.sin(t * 6) * 1.5, art = W.ArtPack.cycle("orb", t, 8);
        if (art) { ctx.drawImage(art, o.x - 18, o.y - 18, 36, 36); return; }
        ctx.fillStyle = U.rgba("#e05a5a", 0.3);
        ctx.beginPath(); ctx.arc(o.x, o.y, r * 2, 0, 7); ctx.fill();
        ctx.fillStyle = "#ff6a5a";
        ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 7); ctx.fill();
      });
    }
  };
})();
