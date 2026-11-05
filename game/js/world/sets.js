/* 套装和余火。套装：同一套穿够件数逐级生效。余火：通关第二幕后的无上限成长，每级一点 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function S() { return W.TUNE.SETS; }
  function P() { return W.TUNE.PARAGON; }

  var EFFECT = {
    bloodwave: function (g, p, c) { if (c.heavy) g.quake(p.x + p.flip * 80, p.y, 150, c.dmg * 0.6); },
    oathguard: function (g, p) { p.iframe = Math.max(p.iframe, 0.25); p.ember = Math.min(100, p.ember + 15); },
    stormcall: function (g, p, c) { W.Status.add(g, c.e, "shock", c.dmg * 0.4); },
    windstep: function (g, p) { p.stam = p.maxStam; p.focusT = Math.max(p.focusT || 0, 1.5); },
    frostbite: function (g, p, c) { g.chillFoe(c.e, 1.5); },
    cindersoul: function (g, p) { p.ember = Math.min(100, p.ember + 12); }
  };

  W.Sets = {
    list: function () { return S().list; },
    def: function (id) { return S().list[id] || null; },

    forHero: function (hero) {
      return Object.keys(S().list).filter(function (id) { return S().list[id].hero === hero; });
    },

    count: function (p, id) {
      return W.Gear.SLOTS.filter(function (s) { var it = p.gear && p.gear[s]; return it && it.set === id; }).length;
    },

    worn: function (p) {
      var seen = {};
      W.Gear.SLOTS.forEach(function (s) { var it = p.gear && p.gear[s]; if (it && it.set) seen[it.set] = true; });
      return Object.keys(seen);
    },

    mul: function (p, key) {
      var m = 1, self = this;
      this.worn(p).forEach(function (id) {
        var d = self.def(id), n = self.count(p, id);
        if (!d) return;
        if (n >= 2 && d.two[key]) m *= d.two[key];
        if (n >= 4 && d.four[key]) m *= d.four[key];
      });
      return m;
    },

    // 高稀有度有机会成为套装件，只掉这位英雄能用的
    bless: function (it, hero, rnd) {
      var ids = this.forHero(hero);
      if (it.rarity < S().rarity || it.legend || !ids.length || (rnd || Math.random)() >= S().chance) return it;
      var id = ids[Math.floor((rnd || Math.random)() * ids.length)];
      it.set = id;
      it.name = this.def(id).name + W.TUNE.GEAR.names[it.slot];
      return it;
    },

    fire: function (g, p, ev, c) {
      var self = this;
      this.worn(p).forEach(function (id) {
        var d = self.def(id);
        if (d && d.on === ev && self.count(p, id) >= S().full && EFFECT[d.effect]) EFFECT[d.effect](g, p, c || {});
      });
    },

    desc: function (it) {
      var d = this.def(it.set);
      return d ? [d.name + "（2）" + d.twoText, "（4）" + d.fourText, "（6）" + d.fullText] : [];
    }
  };

  W.Para = {
    open: function (g) { return !!g.flags.act2_done; },

    load: function (p, save) {
      var v = (save && save.para) || {};
      p.para = { lv: v.lv || 0, xp: v.xp || 0, pts: Object.assign({ atk: 0, hp: 0, crit: 0, souls: 0 }, v.pts) };
    },

    need: function (p) { return Math.round(P().base * Math.pow(P().growth, Math.min(p.para.lv, P().capCost))); },
    spent: function (p) { var t = p.para.pts; return t.atk + t.hp + t.crit + t.souls; },
    free: function (p) { return p.para.lv - this.spent(p); },

    gain: function (g, e) {
      if (!this.open(g) || e.summoned) return;
      var p = g.player, v = p.para;
      v.xp += (e.isBoss ? P().bossXp : e.elite ? P().eliteXp : P().xp) * W.Tier.now(g);
      while (v.xp >= this.need(p)) {
        v.xp -= this.need(p);
        v.lv++;
        g.number(p.x, p.y - 130, "余火 " + v.lv, "#ffb04a");
      }
    },

    add: function (g, key) {
      var p = g.player;
      if (this.free(p) <= 0 || !P().stats[key]) { G.Sound.play("click"); return false; }
      p.para.pts[key]++;
      p.recalcKeepRatio();
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    mul: function (p, key) {
      var d = P().stats[key];
      return p.para && d ? 1 + p.para.pts[key] * d.per : 1;
    }
  };

  W.Modes.paragon = {
    update: function (g) {
      var keys = Object.keys(P().stats), inp = g.input;
      g.menu(keys.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === keys.length)) {
        g.mode = "rest";
        g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf("余火");
        return;
      }
      if (inp.interactPress) W.Para.add(g, keys[g.cursor]);
    },
    draw: function (ctx, g) {
      var p = g.player, keys = Object.keys(P().stats), A = W.Para;
      fade(ctx, 0.62);
      panel(ctx, 340, 150, 600, 420);
      text(ctx, "余火", 640, 200, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "等级 " + p.para.lv + "    经验 " + Math.floor(p.para.xp) + " / " + A.need(p) + "    可用 " + A.free(p) + " 点", 640, 234, "400 16px " + SANS, "#a89878", "center");
      keys.forEach(function (k, i) {
        var d = P().stats[k], y = 290 + i * 48, on = i === g.cursor;
        text(ctx, (on ? "›  " : "") + d.name, 400, y, "600 21px " + SERIF, on ? "#ffd98a" : "#c8b89a");
        text(ctx, "+" + (Math.round(p.para.pts[k] * d.per * 1000) / 10) + "%", 880, y, "400 18px " + SANS, "#a89878", "right");
      });
      var b = g.cursor === keys.length;
      text(ctx, (b ? "›  " : "") + "返回", 640, 506, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("interact") + " 加点", 640, 544, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
