/* 进阶：打倒第一位守根者后开放，每位英雄二选一。给一个被动和一个终极技能。字段叫 job，cls 已经是基础属性表 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function C() { return W.TUNE.JOBS; }

  function around(g, p, range) {
    return g.foes.filter(function (e) { return !e.dead && e.active !== false && Math.abs(e.x - p.x) < range && Math.abs(e.y - p.y) < 220; })
      .sort(function (a, b) { return Math.abs(a.x - p.x) - Math.abs(b.x - p.x); });
  }

  var CAST = {
    bulwark: function (p, g, pw, dir, d) { p.bulwarkT = d.time; },
    pyre: function (p, g, pw, dir, d) {
      around(g, p, d.area).forEach(function (e) { W.Status.add(g, e, "burn", pw * d.mul); });
      g.hitArea(p.x - d.area, p.y - 150, d.area * 2, 160, pw * d.mul, dir, true);
    },
    shade: function (p, g, pw, dir, d, look) {
      p.iframe = Math.max(p.iframe, d.iframe);
      around(g, p, d.area).slice(0, d.count).forEach(function (e) {
        look.links.push([p.x, p.y-40, e.x, e.y-e.h/2]);
        W.Feel.bolt(g, p.x, p.y - 40, e.x, e.y - e.h / 2);
        g.hitFoe(e, pw * d.mul, e.x > p.x ? 1 : -1, true);
      });
    },
    hawk: function (p, g, pw, dir, d) {
      function shot(i) {
        return function () {
          g.shoot({ x: p.x + p.flip * 30, y: p.y - 18 - i * 12, vx: p.flip * 1300, vy: 0, r: 12, dmg: pw * d.mul, owner: "hero", kind: "arrow", vfx: "hawk", life: 1, pierce: true });
          G.Sound.play("arrow");
        };
      }
      for (var i = 0; i < d.count; i++) W.Skills.later(p, i * d.gap, shot(i));
    },
    cinder: function (p, g, pw, dir, d) {
      around(g, p, d.area).forEach(function (e) {
        g.hitFoe(e, pw * d.mul, e.x > p.x ? 1 : -1, false);
        W.Status.add(g, e, "burn", pw * d.mul);
      });
      W.Moss.burn(g, p.x, p.y - 40, d.area);
      W.Feel.ring(g, p.x, p.y - 40, d.area, "#ff8a3d");
    },
    frost: function (p, g, pw, dir, d) {
      around(g, p, d.area).forEach(function (e) {
        g.chillFoe(e, d.chill, d.root);
        W.Status.add(g, e, "frost", pw * d.mul);
      });
      W.Feel.ring(g, p.x, p.y - 40, d.area, "#bff2ff");
    }
  };

  W.Classes = {
    list: function (heroId) { return C().hero[heroId]; },

    def: function (p) {
      return p.job ? this.list(p.id).filter(function (j) { return j.id === p.job; })[0] || null : null;
    },

    has: function (p, id) { return p.job === id; },

    open: function (g) { return W.ROOT_KEYS.some(function (k) { return g.flags[k]; }); },

    pick: function (g, id) {
      var p = g.player;
      if (p.job || !this.open(g) || !this.list(p.id).some(function (j) { return j.id === id; })) { G.Sound.play("click"); return false; }
      p.job = id;
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    reset: function (g) {
      var p = g.player, cost = C().reset;
      if (!p.job || p.souls < cost) { G.Sound.play("click"); return false; }
      p.souls -= cost;
      p.job = null;
      p.perks = [];
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    perk: function (p, id) { return p.perks.indexOf(id) >= 0; },

    perkDef: function (id) { return C().perks.filter(function (k) { return k.id === id; })[0]; },

    learn: function (g, id) {
      var p = g.player;
      if (!p.job || !this.perkDef(id) || this.perk(p, id) || W.Talents.points(p) <= 0) { G.Sound.play("click"); return false; }
      p.perks.push(id);
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    // 被动倍率，精通把超过 1 的部分放大
    passive: function (p, key) {
      var v = C()[key];
      return this.perk(p, "master") ? 1 + (v - 1) * this.perkDef("master").boost : v;
    },

    ultCost: function (p) {
      var d = this.def(p);
      return d.ult.cost - (this.perk(p, "cost") ? this.perkDef("cost").cut : 0);
    },

    // 出手倍率：只看当下状态，算进 Player.power
    power: function (p) {
      var v = 1;
      if (this.has(p, "bulwark") && p.riposteT > 0) v *= this.passive(p, "riposte");
      if (this.has(p, "pyre") && (p.wdef.heavy || p.charged)) v *= this.passive(p, "heavy");
      if (this.has(p, "shade") && p.shadeT > 0) v *= this.passive(p, "afterRoll");
      if (this.has(p, "hawk") && p.wdef.ranged) v *= this.passive(p, "ranged");
      return v;
    },

    tick: function (p, dt) {
      p.bulwarkT = Math.max(0, (p.bulwarkT || 0) - dt);
      p.shadeT = p.rollT > 0 ? C().afterRollTime : Math.max(0, (p.shadeT || 0) - dt);
    },

    ready: function (p, g) {
      var d = this.def(p);
      return !!d && !g.duel && p.ember >= this.ultCost(p);
    },

    cast: function (p, g) {
      var d = this.def(p), u = Object.assign({}, d.ult), k = this.perk(p, "power") ? this.perkDef("power").mul : 1;
      if (u.mul) u.mul *= k;
      if (u.time) u.time *= k;
      p.ember -= this.ultCost(p);
      p.atkAnim = p.atkAnimMax = 0.5;
      p.atkHit = true;
      var look={job:d.id,area:u.area||150,duration:u.time||0,links:[]};
      CAST[d.id](p, g, p.power() * p.tal("skill"), p.flip, u, look);
      W.VanguardFx.ult(g,d.id,p.x,p.y,p.flip,u.area);
      if(W.SkillVFX) W.SkillVFX.ultimate(g,d.id,p.x,p.y,p.flip,look);
      W.Net.fx(g,d.id,p.x,p.y,p.flip,look);
      G.Sound.play("heavy");
    },

    hud: function (ctx, p) {
      var d = this.def(p), K = W.HUD.kit;
      if (!d) return;
      K.text(ctx, K.key("ult") + " " + d.ult.name, 590, 72, "700 13px " + K.SANS, p.ember >= this.ultCost(p) ? "#ffd98a" : "#6e6450");
    }
  };
})();
