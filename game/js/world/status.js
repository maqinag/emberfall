/* 元素状态和反应。只在敌人身上结算，血量归房主，客机只上报。第一幕不生效，进苔庭才打开 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T;
  var KINDS = ["burn", "poison", "frost", "shock"];
  var TICK = 0.5;

  function S() { return W.TUNE.STATUS; }

  // 持续伤害不走 damage：那条路会打断小怪动作，点上火就变成无限硬直
  function bleed(e, g, v, col) {
    if (v >= e.hp) { e.damage(e.hp + 1, 0, g); return; }
    e.hp -= v;
    g.number(e.x, e.y - e.h - 12, Math.round(v), col);
  }

  function say(g, e, text, col) {
    var names = { "爆燃":"blast", "碎裂":"shatter", "蒸腾":"steam", "过载":"arc", "腐蚀":"rot", "枯萎":"wither" };
    W.ReactionArt.play(g, names[text], e.x, e.y - e.h / 2);
    g.number(e.x, e.y - e.h - 34, text, col);
    g.burst(e.x, e.y - e.h / 2, col, 22);
    G.Sound.play("fire");
  }

  function clear(e, a, b) { delete e.st[a]; delete e.st[b]; }

  function near(g, e, range, n) {
    return g.foes.filter(function (o) { return o !== e && !o.dead && Math.abs(o.x - e.x) < range && Math.abs(o.y - e.y) < range; })
      .sort(function (a, b) { return Math.abs(a.x - e.x) - Math.abs(b.x - e.x); }).slice(0, n);
  }

  var REACT = {
    "burn+poison": function (g, e, p) {
      var r = S().blastR;
      say(g, e, "爆燃", "#ff9a3a");
      g.hitArea(e.x - r, e.y - e.h - r / 2, r * 2, e.h + r, p * S().blast, 0);
      W.Moss.burn(g, e.x, e.y - 30, r);
      g.shake(8);
    },
    "frost+shock": function (g, e, p) {
      var s = S(), cut = e.maxHp * (e.isBoss ? s.shatterBoss : s.shatter);
      say(g, e, "碎裂", "#bff2ff");
      bleed(e, g, Math.max(cut, p), "#bff2ff");
      if (!e.dead) e.addPoise(e.poiseMax * s.shatterPoise);
    },
    "burn+frost": function (g, e) {
      say(g, e, "蒸腾", "#e8ecf1");
      if (e.isBoss) return;
      e.windup = 0; e.vx = 0; e.state = "recover"; e.timer = S().steam;
    },
    "burn+shock": function (g, e, p) {
      say(g, e, "过载", "#ffe36e");
      near(g, e, S().arcRange, S().arcs).forEach(function (o) {
        W.Feel.bolt(g, e.x, e.y - e.h / 2, o.x, o.y - o.h / 2);
        bleed(o, g, p * S().arc, "#ffe36e");
        if (!o.dead) W.Status.add(g, o, "shock", p, true);
      });
    },
    "poison+shock": function (g, e) {
      say(g, e, "腐蚀", "#b8e070");
      e.rotT = S().rot;
    },
    "frost+poison": function (g, e, p) {
      say(g, e, "枯萎", "#8fd0a0");
      e.st.poison = { t: S().poison.time, p: p * S().wither, n: 1 };
      g.chillFoe(e, S().frost.time);
      return true; // 枯萎留着毒
    }
  };

  function reactKey(a, b) { return [a, b].sort().join("+"); }

  W.Status = {
    KINDS: KINDS,

    // 第一幕是新手流程，不能冒出没教过的东西
    on: function (g) { return !!g.flags.elements; },

    add: function (g, e, kind, power, quiet) {
      if (!quiet) power *= W.Loot.m(g, g.player, "elem");
      if (!this.on(g) || !e || e.dead) return;
      if (g.netGuest) { W.Net.send({ t: "st", id: e.netId, k: kind, p: power }); return; }
      var def = S()[kind], list = e.st = e.st || {}, other = null;
      if (!quiet && !this.busy && !(e.reactT > 0)) other = KINDS.filter(function (k) { return k !== kind && list[k]; })[0];
      if (other) {
        var key = reactKey(kind, other), p = Math.max(power, list[other].p);
        // 反应里还会打到别的敌人，那些伤害不能再引发反应，否则会连锁下去
        this.busy = true;
        e.reactT = S().reactCd;
        var keep = REACT[key](g, e, p);
        this.busy = false;
        if (keep) delete list.frost; else clear(e, kind, other);
        this.mask(e);
        return;
      }
      var old = list[kind];
      list[kind] = { t: def.time, p: Math.max(power, old ? old.p : 0), n: Math.min(def.stack || 1, (old ? old.n : 0) + 1), wait: old ? old.wait : TICK };
      if (kind === "frost") g.chillFoe(e, def.time * (W.Classes.has(g.player, "frost") ? W.Classes.passive(g.player, "frostTime") : 1));
      if (kind === "shock") this.conduct(g, e, power);
      this.mask(e);
    },

    // 站在同一片水里的敌人一起感电
    conduct: function (g, e, power) {
      var pool = this.poolAt(g, e);
      if (!pool || this.busy) return;
      this.busy = true;
      g.foes.forEach(function (o) {
        if (o !== e && !o.dead && this.poolAt(g, o) === pool) {
          W.Feel.bolt(g, e.x, e.y - 20, o.x, o.y - 20);
          this.add(g, o, "shock", power, true);
        }
      }, this);
      this.busy = false;
    },

    poolAt: function (g, e) {
      return (g.room.pools || []).filter(function (w) {
        return e.onGround && Math.abs(e.y - w[1] * T) < 6 && e.x > w[0] * T && e.x < (w[0] + w[2]) * T;
      })[0] || null;
    },

    tick: function (e, dt, g) {
      e.rotT = Math.max(0, (e.rotT || 0) - dt);
      e.reactT = Math.max(0, (e.reactT || 0) - dt);
      if (!e.st) return;
      var changed = false;
      KINDS.forEach(function (k) {
        var s = e.st[k];
        if (!s || e.dead) return;
        s.t -= dt;
        var def = S()[k];
        if (def.rate) {
          s.wait -= dt;
          if (s.wait <= 0) {
            s.wait += TICK;
            var boost = k === "burn" && W.Classes.has(g.player, "cinder") ? W.Classes.passive(g.player, "burnRate") : 1;
            bleed(e, g, s.p * def.rate * s.n * boost * TICK / def.time, def.col);
          }
        }
        if (s.t <= 0) { delete e.st[k]; changed = true; }
      });
      if (changed) this.mask(e);
    },

    // 受到的伤害倍率
    mul: function (e) {
      var s = S(), m = 1;
      if (e.st && e.st.shock) m *= s.shock.taken;
      if (e.rotT > 0) m *= s.rotTaken;
      return m;
    },

    // 联机快照只发这一个数，客机用它画标记
    mask: function (e) {
      var m = 0;
      KINDS.forEach(function (k, i) { if (e.st && e.st[k]) m |= 1 << i; });
      e.stMask = m;
    },

    marks: function (ctx, e, t) {
      var m = e.stMask || 0, n = 0;
      if (!m) return;
      KINDS.forEach(function (k, i) {
        if (!(m & (1 << i))) return;
        ctx.fillStyle = S()[k].col;
        ctx.beginPath();
        ctx.arc(e.x - 12 + n * 14, e.y - e.h - 8 + Math.sin(t * 5 + i) * 2, 5, 0, 7);
        ctx.fill();
        n++;
      });
    },

    // 弹道自带的元素
    shot: function (g, e, s) {
      var k = s.elem || (s.kind === "orb" || s.kind === "meteor" ? "burn" : s.kind === "ice" ? "frost" : null);
      if (k) this.add(g, e, k, s.dmg);
    }
  };
})();
