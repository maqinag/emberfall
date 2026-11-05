/* 人物技能：两个槽，每位英雄 4 招，数值在 tuning.js 的 SKILLS。伤害都走 hitArea、shoot，联机和决斗不用单独处理 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit, P = W.Physics;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var SLOT_KEYS = ["skill", "skill2"];
  var CAST_TIME = 0.42, BLINK_STEP = 20;

  function dash(p, dir, iframe) {
    var N = W.TUNE.PLAYER;
    p.atkAnim = 0;
    p.rollT = p.rollMax = N.dodgeTime;
    p.rollDirX = dir;
    p.iframe = Math.max(p.iframe, iframe);
  }

  // 一格一格往前试，撞墙就停，不能闪进墙里或穿过封门
  function blinkTo(p, g, reach, dir) {
    var x = p.x;
    for (var d = BLINK_STEP; d <= reach; d += BLINK_STEP) {
      var nx = p.x + dir * d, hit = g.room.rects.some(function (r) { return P.overlap(nx - p.w / 2, p.y - p.h, p.w, p.h, r); });
      if (hit) break;
      x = nx;
    }
    return x;
  }

  function nearFoes(g, x, y, range) {
    return g.foes.filter(function (e) { return !e.dead && e.active !== false && Math.abs(e.x - x) < range && Math.abs(e.y - y) < 160; })
      .sort(function (a, b) { return Math.abs(a.x - x) - Math.abs(b.x - x); });
  }

  var CAST = {
    quake: function (p, g, pw, dir, d) {
      g.quake(p.x + dir * 90, p.y, d.area * p.tal("skillArea"), pw * d.mul);
      G.Sound.play("heavy");
    },
    bash: function (p, g, pw, dir, d) {
      dash(p, dir, W.TUNE.PLAYER.dodgeTime);
      g.hitArea(dir > 0 ? p.x : p.x - d.reach, p.y - 80, d.reach, 80, pw * d.mul, dir, true);
      G.Sound.play("heavy");
    },
    cry: function (p, g, pw, dir, d) {
      p.cryT = d.time;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * p.tal("warSoul"));
      G.Sound.play("level");
    },
    whirl: function (p, g, pw, dir, d) {
      var r = d.area * p.tal("skillArea");
      function spin() { g.hitArea(p.x - r, p.y - 90, r * 2, 100, pw * d.mul, 0, true); W.Feel.ring(g, p.x, p.y - 40, r, "#ffd98a"); }
      spin();
      W.Skills.later(p, d.gap, spin);
      G.Sound.play("heavy");
    },
    pierce: function (p, g, pw, dir, d) {
      g.shoot({ x: p.x + dir * 30, y: p.y - 26, vx: dir * 1200, vy: 0, r: 11, dmg: pw * d.mul, owner: "hero", kind: "arrow", life: 1, pierce: true });
      G.Sound.play("arrow");
    },
    smoke: function (p, g, pw, dir, d) {
      dash(p, -dir, d.iframe);
      p.markT = d.time;
      if (p.tal("smokeStam")) p.stam = p.maxStam;
      G.Sound.play("wind");
    },
    snare: function (p, g, pw, dir, d) {
      g.shoot({ x: p.x + dir * d.reach, y: p.y - 10, vx: 0, vy: 0, r: 30, dmg: pw * d.mul, owner: "hero", kind: "trap", life: d.life, ground: true, chill: d.root + 1, root: d.root });
      G.Sound.play("click");
    },
    rain: function (p, g, pw, dir, d) {
      var n = d.count + p.tal("rainPlus"), x0 = p.x + dir * d.reach;
      function drop(i) {
        return function () {
          g.shoot({ x: x0 + dir * i * d.spread, y: p.y - 420, vx: 0, vy: 900, r: 9, dmg: pw * d.mul, owner: "hero", kind: "arrow", life: 0.8 });
          G.Sound.play("arrow");
        };
      }
      for (var i = 0; i < n; i++) W.Skills.later(p, i * d.gap, drop(i));
    },
    meteor: function (p, g, pw, dir, d) {
      g.shoot({ x: p.x + dir * 240, y: p.y - 420, vx: dir * 60, vy: 760, r: 22, dmg: pw * d.mul, owner: "hero", kind: "meteor", life: 1.2, blast: d.area * p.tal("meteorArea") });
      G.Sound.play("meteor");
    },
    blink: function (p, g, pw, dir, d) {
      var from = p.x;
      p.atkAnim = 0;
      p.x = blinkTo(p, g, d.reach, dir);
      p.vx = 0;
      p.iframe = Math.max(p.iframe, d.iframe);
      g.burst(from, p.y - 40, "#c79bff", 20);
      G.Sound.play("wind");
    },
    nova: function (p, g, pw, dir, d) {
      nearFoes(g, p.x, p.y, d.area).forEach(function (e) { g.chillFoe(e, d.chill); W.Status.add(g, e, "frost", pw * d.mul); });
      g.hitArea(p.x - d.area, p.y - 110, d.area * 2, 120, pw * d.mul, 0);
      G.Sound.play("ice");
    },
    chain: function (p, g, pw, dir, d) {
      var x = p.x, y = p.y - 40, list = nearFoes(g, p.x, p.y, d.range).slice(0, d.count + p.tal("chainPlus"));
      list.forEach(function (e) {
        var ey = e.y - e.h / 2;
        W.Feel.bolt(g, x, y, e.x, ey);
        g.hitFoe(e, pw * d.mul, e.x > p.x ? 1 : -1, false);
        W.Status.add(g, e, "shock", pw * d.mul);
        x = e.x; y = ey;
      });
      var gh = g.duel && g.ghost;
      if (gh && Math.abs(gh.x - p.x) < d.range) {
        W.Feel.bolt(g, x, y, gh.x, gh.y - 40);
        g.hitArea(gh.x - 20, gh.y - 60, 40, 60, pw * d.mul, dir);
      }
      G.Sound.play("fire");
    }
  };

  var LOOK = {
    quake: ["#ffb04a", 170], bash: ["#e8ecf1", 0], cry: ["#ff7a3a", 120], whirl: ["#ffd98a", 0], pierce: ["#fff4dc", 0], smoke: ["#a8a0b0", 80],
    snare: ["#d8e8c8", 0], rain: ["#fff4dc", 0], meteor: ["#c79bff", 0], blink: ["#c79bff", 60], nova: ["#bff2ff", 170], chain: ["#c79bff", 0]
  };

  var S = W.Skills = {
    list: function (heroId) { return W.TUNE.SKILLS[heroId]; },
    def: function (heroId, id) { return this.list(heroId).filter(function (d) { return d.id === id; })[0] || null; },
    open: function (p, d) { return p.level >= d.lv; },

    // 旧存档没有这个字段，存档被改过也不能装上别人的技能
    load: function (p, save) {
      var saved = (save && save.skills) || [], self = this;
      p.skills = [0, 1].map(function (i) {
        var d = saved[i] && self.def(p.id, saved[i]);
        return d ? d.id : i === 0 ? self.list(p.id)[0].id : null;
      });
      p.later = [];
    },

    cost: function (p, slot) {
      var d = p.skills[slot] && this.def(p.id, p.skills[slot]);
      return d ? d.cost * p.tal("skillCost") : Infinity;
    },

    ready: function (p, slot) { return p.ember >= this.cost(p, slot); },

    later: function (p, t, fn) { p.later.push({ t: t, fn: fn }); },

    tick: function (p, dt) {
      for (var i = p.later.length - 1; i >= 0; i--) {
        var q = p.later[i];
        q.t -= dt;
        if (q.t <= 0) { p.later.splice(i, 1); q.fn(); }
      }
    },

    cast: function (p, g, slot) {
      var d = this.def(p.id, p.skills[slot]), dir = p.flip;
      p.ember -= this.cost(p, slot);
      p.atkAnim = p.atkAnimMax = CAST_TIME;
      p.atkHit = true;
      var pw = p.power() * p.tal("skill");
      p.riposteT = 0;
      p.streakOn = false;
      CAST[d.id](p, g, pw, dir, d);
      W.Legend.fire(g, p, "skill", { id: d.id, again: function () { CAST[d.id](p, g, pw, dir, d); } });
      this.show(g, d.id, p.x, p.y, dir);
      W.Net.fx(g, d.id, p.x, p.y, dir);
    },

    // 只有画面没有判定，对方的技能也走这里
    show: function (g, id, x, y) {
      var look = LOOK[id];
      if (!look) return;
      g.burst(x, y - 40, look[0], 18);
      if (look[1]) W.Feel.ring(g, x, y - 40, look[1], look[0]);
    },

    // 决斗按倍率结算，战吼要乘回去才算数
    duelMul: function (p) { return p.cryT > 0 ? W.TUNE.SKILL_RULES.cry : 1; },

    equip: function (g, id, slot) {
      var p = g.player, d = this.def(p.id, id), other = 1 - slot;
      if (!d || !this.open(p, d)) { G.Sound.play("click"); return false; }
      if (p.skills[other] === id) p.skills[other] = p.skills[slot];
      p.skills[slot] = id;
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    // 刚升到解锁等级时提示一下
    newAt: function (p) {
      return this.list(p.id).filter(function (d) { return d.lv === p.level; })[0] || null;
    },

    hud: function (ctx, p) {
      W.Classes.hud(ctx, p);
      W.Herbs.hud(ctx, p);
      p.skills.forEach(function (id, i) {
        var d = id && S.def(p.id, id), on = d && S.ready(p, i), x = 222 + i * 92;
        text(ctx, K.key(SLOT_KEYS[i]) + " " + (d ? d.name : "空"), x, 72, "700 13px " + SANS, on ? "#ffb04a" : "#6e6450");
      });
    }
  };

  W.Modes.skills = {
    update: function (g) {
      var list = S.list(g.player.id), inp = g.input;
      g.menu(list.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === list.length)) { g.mode = "rest"; g.cursor = 7; return; }
      var d = list[g.cursor];
      if (!d) return;
      if (inp.interactPress) S.equip(g, d.id, 0);
      if (inp.skillPress) S.equip(g, d.id, 1);
    },
    draw: function (ctx, g) {
      var p = g.player, list = S.list(p.id);
      fade(ctx, 0.62);
      panel(ctx, 280, 110, 720, 500);
      text(ctx, "技能", 640, 160, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "两个槽，消耗余烬。等级到了才能学会", 640, 192, "400 16px " + SANS, "#a89878", "center");
      list.forEach(function (d, i) {
        var y = 244 + i * 72, on = i === g.cursor, open = S.open(p, d), slot = p.skills.indexOf(d.id);
        text(ctx, (on ? "›  " : "") + d.name, 330, y, "600 22px " + SERIF, !open ? "#6e6450" : on ? "#ffd98a" : "#c8b89a");
        text(ctx, d.desc, 330, y + 26, "400 15px " + SANS, "#8a7c64");
        text(ctx, !open ? d.lv + " 级解锁" : slot >= 0 ? "已装备 " + K.key(SLOT_KEYS[slot]) : d.cost + " 余烬", 950, y, "400 16px " + SANS, slot >= 0 ? "#e3b23c" : "#a89878", "right");
      });
      var back = g.cursor === list.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("interact") + " 装到第一槽    " + K.key("skill") + " 装到第二槽    Esc 返回", 640, 578, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
