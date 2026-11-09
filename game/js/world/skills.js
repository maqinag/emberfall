/* 人物技能：四个槽，每位英雄 6 招，数值在 tuning.js 的 SKILLS。伤害都走 hitArea、shoot，联机和决斗不用单独处理 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit, P = W.Physics;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var SLOT_KEYS = ["skill", "skill2", "skill3", "skill4"];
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
      g.quake(p.x + dir * 90, p.y, d.area, pw * d.mul);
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
      var r = d.area;
      function spin() { g.hitArea(p.x - r, p.y - 90, r * 2, 100, pw * d.mul, 0, true); }
      spin();
      W.Skills.later(p, d.gap, spin);
      G.Sound.play("heavy");
    },
    pierce: function (p, g, pw, dir, d) {
      var v = W.Aim.velocity(g, p, dir, 1200, p.x + dir * 30, p.y - 26);
      g.shoot({ x: p.x + dir * 30, y: p.y - 26, vx: v.vx, vy: v.vy, r: 11, dmg: pw * d.mul, owner: "hero", kind: "arrow", vfx: "pierce", life: 1, pierce: true });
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
      var n = d.count + p.tal("rainPlus"), x0 = W.Aim.spot(g, p, dir, d.reach) - dir * (n - 1) * d.spread / 2;
      function drop(i) {
        return function () {
          g.shoot({ x: x0 + dir * i * d.spread, y: p.y - 420, vx: 0, vy: 900, r: 9, dmg: pw * d.mul, owner: "hero", kind: "arrow", life: 0.8 });
          G.Sound.play("arrow");
        };
      }
      for (var i = 0; i < n; i++) W.Skills.later(p, i * d.gap, drop(i));
    },
    meteor: function (p, g, pw, dir, d) {
      g.shoot({ x: W.Aim.spot(g, p, dir, 240), y: p.y - 420, vx: dir * 60, vy: 760, r: 22, dmg: pw * d.mul, owner: "hero", kind: "meteor", life: 1.2, blast: d.area * p.tal("meteorArea") });
      G.Sound.play("meteor");
    },
    blink: function (p, g, pw, dir, d) {
      p.atkAnim = 0;
      p._combatEcho = null;
      if (p._rig) p._rig.trail = [];
      p.x = blinkTo(p, g, d.reach, dir);
      p.vx = 0;
      p.iframe = Math.max(p.iframe, d.iframe);
      G.Sound.play("wind");
    },
    nova: function (p, g, pw, dir, d) {
      nearFoes(g, p.x, p.y, d.area).forEach(function (e) { g.chillFoe(e, d.chill); W.Status.add(g, e, "frost", pw * d.mul); });
      g.hitArea(p.x - d.area, p.y - 110, d.area * 2, 120, pw * d.mul, 0);
      G.Sound.play("ice");
    },
    chain: function (p, g, pw, dir, d, look) {
      var x = p.x, y = p.y - 40, list = nearFoes(g, p.x, p.y, d.range).slice(0, d.count + p.tal("chainPlus"));
      look.links = [];
      list.forEach(function (e) {
        var ey = e.y - e.h / 2;
        look.links.push([x, y, e.x, ey]);
        g.hitFoe(e, pw * d.mul, e.x > p.x ? 1 : -1, false);
        W.Status.add(g, e, "shock", pw * d.mul);
        x = e.x; y = ey;
      });
      var gh = g.duel && g.ghost;
      if (gh && Math.abs(gh.x - p.x) < d.range) {
        look.links.push([x, y, gh.x, gh.y - 40]);
        g.hitArea(gh.x - 20, gh.y - 60, 40, 60, pw * d.mul, dir);
      }
      G.Sound.play("fire");
    }
  };

  var S = W.Skills = {
    SLOT_KEYS: SLOT_KEYS,
    list: function (heroId) { return W.TUNE.SKILLS[heroId]; },
    def: function (heroId, id) { return this.list(heroId).filter(function (d) { return d.id === id; })[0] || null; },
    open: function (p, d) { return p.level >= d.lv; },

    // 旧存档没有这个字段，存档被改过也不能装上别人的技能
    load: function (p, save) {
      var saved = (save && save.skills) || [], self = this;
      p.skills = [0, 1, 2, 3].map(function (i) {
        var d = saved[i] && self.def(p.id, saved[i]);
        return d ? d.id : i === 0 ? self.list(p.id)[0].id : null;
      });
      p.later = [];
    },

    cost: function (p, slot) {
      var d = p.skills[slot] && this.def(p.id, p.skills[slot]);
      return d ? d.cost * p.tal("skillCost") * p.relicMul("cost") : Infinity;
    },

    ready: function (p, slot) { return p.ember >= this.cost(p, slot); },

    // 这一帧按下且放得出来的槽，没有返回 -1
    pressed: function (p, inp) {
      for (var i = 0; i < SLOT_KEYS.length; i++) if (inp[SLOT_KEYS[i] + "Press"] && this.ready(p, i)) return i;
      return -1;
    },

    later: function (p, t, fn) { p.later.push({ t: t, fn: fn }); },

    tick: function (p, dt) {
      for (var i = p.later.length - 1; i >= 0; i--) {
        var q = p.later[i];
        q.t -= dt;
        if (q.t <= 0) { p.later.splice(i, 1); q.fn(); }
      }
    },

    cast: function (p, g, slot) {
      // 技能范围天赋对所有范围技能生效，陨石有自己的范围键
      var d = this.def(p.id, p.skills[slot]), dir = p.flip;
      if (d.area && d.id !== "meteor") d = Object.assign({}, d, { area: d.area * p.tal("skillArea") });
      p.ember -= this.cost(p, slot);
      p.atkAnim = p.atkAnimMax = CAST_TIME;
      p.atkHit = true;
      // 元素伤害对技能也折半生效，没有元素来源的英雄也用得上
      var pw = p.power() * p.tal("skill") * W.Loot.m(g, p, "skillDmg") * (1 + (W.Loot.m(g, p, "elem") - 1) * 0.5);
      p.riposteT = 0;
      p.streakOn = false;
      var look = { fromX: p.x, fromY: p.y, reach: d.reach, gap: d.gap };
      if (d.id === "ripple") { look.step = d.step; look.count = d.count; }
      if (d.id === "blizzard") { look.count = d.count; look.gap = d.gap; }
      if (d.area) look.area = d.area * (d.id === "meteor" ? p.tal("meteorArea") : 1);
      var run = CAST[d.id] || W.SkillsAoe.CAST[d.id];
      run(p, g, pw, dir, d, look);
      W.Legend.fire(g, p, "skill", { id: d.id, again: function () { run(p, g, pw, dir, d, look); } });
      this.show(g, d.id, p.x, p.y, dir, look, p);
      W.Net.fx(g, d.id, p.x, p.y, dir, look);
    },

    // 只有画面没有判定，对方的技能也走这里
    show: function (g, id, x, y, dir, look, actor) {
      var d = null;
      Object.keys(W.TUNE.SKILLS).some(function (hero) { d = W.TUNE.SKILLS[hero].filter(function (s) { return s.id === id; })[0]; return !!d; });
      if (!d) { W.VanguardFx.ult(g, id, x, y, dir, look && look.area); return; }
      if (W.SkillsAoe.fx(g, id, x, y, dir, look)) return;
      if (id === "blink" && actor) {
        actor._combatEcho = null;
        if (actor._rig) actor._rig.trail = [];
      }
      W.Feel.skill(g, id, x, y, dir || 1, look || d, actor);
    },

    // 决斗按倍率结算，战吼要乘回去才算数
    duelMul: function (p) { return p.cryT > 0 ? W.TUNE.SKILL_RULES.cry : 1; },

    equip: function (g, id, slot) {
      var p = g.player, d = this.def(p.id, id), at = p.skills.indexOf(id);
      if (!d || !this.open(p, d)) { G.Sound.play("click"); return false; }
      if (at >= 0 && at !== slot) p.skills[at] = p.skills[slot];
      p.skills[slot] = id;
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    // 刚升到解锁等级时提示一下
    newAt: function (p) {
      return this.list(p.id).filter(function (d) { return d.lv === p.level; })[0] || null;
    }
  };

  W.Modes.skills = {
    update: function (g) {
      var list = S.list(g.player.id), inp = g.input;
      g.menu(list.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === list.length)) { g.skillHold = null; g.mode = "rest"; g.cursor = 7; return; }
      var d = list[g.cursor];
      if (!d) return;
      if (inp.interactPress) S.equip(g, d.id, 0);
      if (inp.skillPress) S.equip(g, d.id, 1);
      if (inp.skill2Press) S.equip(g, d.id, 2);
      if (inp.skill3Press) S.equip(g, d.id, 3);
    },
    draw: function (ctx, g) {
      var p = g.player, list = S.list(p.id);
      fade(ctx, 0.62);
      panel(ctx, 280, 110, 720, 500);
      text(ctx, "技能", 640, 160, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "四个槽，消耗余烬。等级到了才能学会", 640, 192, "400 16px " + SANS, "#a89878", "center");
      var cancel = function (gg) { if (gg.skillHold) gg.skillHold = null; else gg.input.pausePress = true; };
      list.forEach(function (d, i) {
        var y = 232 + i * 50, on = i === g.cursor, open = S.open(p, d), slot = p.skills.indexOf(d.id), held = g.skillHold === d.id;
        // 点技能拿起，再点下面的槽放下
        W.Mouse.zone(300, y - 26, 680, 48, {
          hover: function (gg) { gg.cursor = i; },
          click: function (gg) { gg.cursor = i; if (!open) { G.Sound.play("click"); return; } gg.skillHold = held ? null : d.id; G.Sound.play("click"); },
          right: cancel
        });
        if (on) K.skin(ctx, "selection", 315, y - 27, 650, 47);
        text(ctx, (on ? "›  " : "") + (held ? "◆ " : "") + d.name, 330, y, "600 22px " + SERIF, !open ? "#6e6450" : on ? "#ffd98a" : "#c8b89a");
        text(ctx, d.desc, 330, y + 20, "400 14px " + SANS, "#8a7c64");
        text(ctx, !open ? d.lv + " 级解锁" : slot >= 0 ? "已装备 " + K.key(SLOT_KEYS[slot]) : d.cost + " 余烬", 950, y, "400 16px " + SANS, slot >= 0 ? "#e3b23c" : "#a89878", "right");
      });
      // 四个技能槽
      for (var j = 0; j < 4; j++) {
        var sid = p.skills[j], sd = sid && S.def(p.id, sid), bx = 322 + j * 166;
        (function (j) {
          W.Mouse.zone(bx, 506, 156, 44, {
            click: function (gg) {
              if (gg.skillHold) { S.equip(gg, gg.skillHold, j); gg.skillHold = null; } else if (p.skills[j]) { gg.skillHold = p.skills[j]; G.Sound.play("click"); }
            },
            right: cancel
          });
        })(j);
        ctx.fillStyle = g.skillHold ? "rgba(255,176,74,0.16)" : "rgba(12,9,14,0.6)";
        ctx.fillRect(bx, 506, 156, 44);
        ctx.strokeStyle = g.skillHold ? "#ffb04a" : "#5a4e44";
        ctx.strokeRect(bx, 506, 156, 44);
        text(ctx, K.key(SLOT_KEYS[j]) + "  " + (sd ? sd.name : g.skillHold ? "放这里" : "空"), bx + 78, 534, "600 17px " + SERIF, sd ? "#efe2c4" : "#8a7c64", "center");
      }
      var back = g.cursor === list.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 582, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, "鼠标：点技能拿起，再点槽放下。键盘：" + [K.key("interact"), K.key("skill"), K.key("skill2"), K.key("skill3")].join(" ") + " 装到第一到第四槽", 640, 604, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
