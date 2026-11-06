/* 派生招式：挑空、突进斩、空中连段、下劈震波、武器第三段、完美闪避、连击。player.js 只留调用 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function C() { return W.TUNE.COMBO; }

  // 招式名飘在头顶：玩家要能看出自己按出了什么
  function tag(g, p, name) { g.number(p.x, p.y - 112, name, "#ffd98a"); }

  function liftable(e) { return !e.dead && !e.isBoss && !e.t.poise && e.t.ai !== "fly"; }

  function around(g, p, r, dmg, heavy) {
    return g.hitArea(p.x - r, p.y - 90, r * 2, 100, dmg, p.flip, heavy);
  }

  function nearThreat(g, p) {
    var c = C().perfect;
    var foe = g.foes.some(function (e) {
      if (e.dead) return false;
      var reach = (e.t.reach || 120) + c.reach, close = Math.abs(e.x - p.x) < reach + e.w / 2;
      return close && (e.state === "act" || (e.state === "wind" && e.windup <= c.win));
    });
    return foe || g.shots.some(function (s) {
      return s.owner !== "hero" && Math.hypot(s.x - p.x, s.y - (p.y - 40)) < c.shot;
    });
  }

  var THIRD = {
    bash: function (p, g, dir, dmg, d) {
      g.hitArea(dir > 0 ? p.x : p.x - d.reach, p.y - 90, d.reach, 90, dmg * d.mul, dir, true);
      W.Feel.spark(g, p.x + dir * 50, p.y - 50, dir, "#e8ecf1");
    },
    wave: function (p, g, dir, dmg, d) {
      g.hitArea(p.x - d.r, p.y - 44, d.r * 2, 50, dmg * d.mul, dir, true);
      W.Feel.ring(g, p.x, p.y - 10, d.r, "#ffb04a");
      W.Feel.dust(g, p.x, p.y, 10);
      g.shake(6);
    },
    thrust: function (p, g, dir, dmg, d) {
      p.vx = dir * d.step;
      p.multi = { kind: "thrust", n: d.n, gap: d.gap, t: d.gap, dir: dir, dmg: dmg * d.mul };
    },
    spin: function (p, g, dir, dmg, d) {
      around(g, p, d.r, dmg * d.mul, false);
      W.Feel.ring(g, p.x, p.y - 44, d.r, "#d8e8ff");
    },
    volley: function (p, g, dir, dmg, d) {
      p.multi = { kind: "arrow", n: d.n, gap: d.gap, t: d.gap, dir: dir, dmg: dmg * d.mul };
    },
    burst: function (p, g, dir, dmg, d) {
      var s = g.shots[g.shots.length - 1];
      if (s && s.owner === "hero") { s.blast = Math.max(s.blast || 0, d.blast); s.blastMul = d.mul; }
    },
    ring: function (p, g, dir, dmg, d) {
      around(g, p, d.r, dmg * d.mul, false);
      g.foes.forEach(function (e) {
        if (!e.dead && Math.abs(e.x - p.x) < d.r + e.w / 2 && Math.abs(e.y - p.y) < 120) g.chillFoe(e, d.chill);
      });
      W.Feel.ring(g, p.x, p.y - 30, d.r, "#bff2ff");
    }
  };

  function multiStep(p, g) {
    var m = p.multi, w = p.wdef;
    if (m.kind === "arrow") {
      var v = W.Aim.velocity(g, p, m.dir, 900, p.x + m.dir * 30, p.y - 26);
      g.shoot({ x: p.x + m.dir * 30, y: p.y - 26, vx: v.vx, vy: v.vy, r: 7, dmg: m.dmg, owner: "hero", kind: "arrow", life: 1 });
      G.Sound.play("arrow");
      return;
    }
    g.hitArea(m.dir > 0 ? p.x - 8 : p.x - w.reach, p.y - 44 - w.tall / 2, w.reach + 8, w.tall, m.dmg, m.dir, false);
    W.Feel.thrust(g, p.x + m.dir * 30, p.y - 40, m.dir, Math.max(20, w.reach - 30), { style: w.style, hero: p.id, reach: w.reach - 26 });
  }

  W.Moveset = {
    // startAttack 结束时调用，决定这一下是什么招
    begin: function (p, g, inp, charged) {
      var c = C();
      p.move = null;
      p.slamArmed = !!p.pogo && c.moves;
      if (!c.moves || charged || p.pogo) return;
      if (p.onGround && inp.up) p.move = "launch";
      else if (!p.wdef.ranged && !p.onGround) p.move = "air";
      else if (p.dashWin > 0) {
        p.move = "dash";
        p.dashWin = 0;
        tag(g, p, "突进");
        if (p.wdef.ranged) return;
        p.vx = p.flip * c.dash.speed;
        W.Feel.thrust(g, p.x, p.y - 44, p.flip, 170, { style: "pierce", hero: p.id, reach: 150 });
        W.Feel.dust(g, p.x, p.y, 6, -p.flip);
      }
    },

    mul: function (p) {
      if (p.move === "dash") return C().dash.mul;
      if (p.move === "launch") return C().launch.mul;
      return 1;
    },

    // 近战出手判定。第三段和派生互斥，派生优先
    strike: function (p, g, dir, x, y, w, h, dmg, heavy) {
      var c = C(), any;
      if (p.move === "launch") {
        g.hitMode = "lift"; g.liftDid = false;
        any = g.hitArea(x, p.y - c.launch.tall, w, c.launch.tall, dmg, dir, heavy);
        g.hitMode = null;
        tag(g, p, "挑空");
        if (!W.ArtPack.play(g, "uplift", p.x + dir * 40, p.y, { life: 0.3, w: 150, h: 225, dir: dir, ground: true })) g.fx.push({ kind: "uplift", x: p.x + dir * 40, y: p.y, col: "#ffd27a", t: 0, life: 0.26, dir: dir, r: c.launch.tall });
        W.Feel.dust(g, p.x + dir * 40, p.y, 4);
        // 挑起来才跟上去，打到首领时人留在地上
        if (g.liftDid) { p.vy = c.launch.rise; p.onGround = false; g.hitstop(0.05); }
        return any;
      }
      if (p.move === "air") {
        var last = (p.airHits || 0) >= c.air.hits - 1;
        g.hitMode = last ? "slam" : null;
        any = g.hitArea(x, y, w, h, dmg, dir, heavy || last);
        g.hitMode = null;
        if (any && (p.airHits || 0) < c.air.hits) {
          p.airHits = (p.airHits || 0) + 1;
          p.vy = Math.min(p.vy, c.air.lift);
          tag(g, p, "空中 " + p.airHits);
          if (last) { g.hitstop(0.06); g.shake(5); }
        }
        return any;
      }
      g.hitMode = p.combo < 2 ? "chain" : null;
      any = g.hitArea(x, y, w, h, dmg, dir, heavy);
      g.hitMode = null;
      this.third(p, g, dir, dmg);
      return any;
    },

    // 第三段。charged 的重击有自己的效果，不再叠
    third: function (p, g, dir, dmg) {
      var d = C().third[p.weaponId];
      if (p.wdef.ranged && p.move === "launch") {
        var s = g.shots[g.shots.length - 1];
        if (s && s.owner === "hero") s.lift = true;
        tag(g, p, "挑空");
        return false;
      }
      if (!C().moves || !d || p.combo !== 2 || p.charged || p.move) return false;
      THIRD[d.kind](p, g, dir, dmg, d);
      W.ArtPack.third(g, p, d.kind, dir);
      tag(g, p, d.name);
      g.hitstop(0.05);
      g.shake(4);
      return true;
    },

    // 敌人挨打后的反应。hitMode 由出手方决定，联机时客机把它带给房主
    react: function (g, e, dir, mode) {
      var j = C().juggle;
      if (!C().moves || e.remote || !liftable(e)) return false;
      if (mode === "chain" && !e.juggled) { e.vx = (dir || 0) * C().chainPush; return false; }
      if (mode === "lift") {
        e.juggled = true; e.airN = 0; e.vy = j.up;
      } else if (!e.juggled || e.onGround) {
        return false;
      } else if (mode === "slam") {
        e.vy = C().air.slam; e.airN = j.max;
      } else {
        if (e.airN >= j.max) return false;
        e.airN++; e.vy = j.hold;
      }
      e.onGround = false;
      e.vx = (dir || 0) * j.drift;
      e.windup = 0; e.state = "recover"; e.timer = j.stun;
      return true;
    },

    onHit: function (g, e, dir) {
      var p = g.player;
      p.chainN = (p.chainN || 0) + 1;
      p.chainT = C().chain.keep;
      if (g.hitMode === "lift" && liftable(e)) g.liftDid = true;
      this.react(g, e, dir, g.hitMode);
    },

    // 断连时按连击数回余烬，受伤断连什么也不给
    chainEnd: function (p) {
      var c = C().chain, n = p.chainN || 0;
      p.chainN = 0;
      p.ember = Math.min(100, p.ember + Math.min(c.max, Math.floor(n / c.per) * c.ember));
    },

    broke: function (p) { p.chainN = 0; p.chainT = 0; },

    onRoll: function (g, p) {
      var c = C().perfect;
      if (!C().moves || g.duel || (p.perfectCd || 0) > 0 || !nearThreat(g, p)) return false;
      p.perfectCd = c.cd;
      p.focusT = c.time;
      p.iframe += c.iframe;
      p.ember = Math.min(100, p.ember + c.ember);
      if (!g.coop) g.slowT = Math.max(g.slowT, c.slow);
      g.number(p.x, p.y - 96, "完美", "#ffd98a");
      if (!W.ArtPack.play(g, "perfect", p.x, p.y - 40, { life: 0.35, w: 170, h: 170, actor: p })) W.Feel.ring(g, p.x, p.y - 40, 70, "#ffd98a");
      G.Sound.play("charge");
      return true;
    },

    tick: function (p, g, dt) {
      var c = C();
      W.Horde.tick(g, dt);
      W.Portal.tick(p, g, dt, g.input);
      p.dashWin = p.rollT > 0 ? c.dash.win : Math.max(0, (p.dashWin || 0) - dt);
      p.focusT = Math.max(0, (p.focusT || 0) - dt);
      p.perfectCd = Math.max(0, (p.perfectCd || 0) - dt);
      if (p.onGround) p.airHits = 0;
      if (p.chainN > 0) {
        p.chainT -= dt;
        if (p.chainT <= 0) this.chainEnd(p);
      }
      if (p.stun > 0 || p.rollT > 0) { p.multi = null; p.slamArmed = false; }
      if (p.slamArmed && p.onGround) {
        p.slamArmed = false;
        around(g, p, c.shock.r, p.power() * c.shock.mul, true);
        W.Feel.ring(g, p.x, p.y - 8, c.shock.r, "#ffd27a");
        tag(g, p, "震波");
        W.Feel.dust(g, p.x, p.y, 8);
      }
      if (!p.multi) return;
      p.multi.t -= dt;
      if (p.multi.t > 0) return;
      multiStep(p, g);
      p.multi.t = p.multi.gap;
      if (--p.multi.n <= 0) p.multi = null;
    },

    hud: function (ctx, p) {
      var c = C().chain, n = p.chainN || 0, K = W.HUD.kit;
      W.Portal.hud(ctx, p);
      if (n < c.show) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.chainT || 0) / 0.5);
      K.text(ctx, n + " 连击", 1246, 150, "600 30px " + K.SERIF, n >= 20 ? "#ff9a3a" : n >= 10 ? "#ffd98a" : "#efe2c4", "right");
      ctx.restore();
    }
  };
})();
