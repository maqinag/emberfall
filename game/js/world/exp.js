/* 经验和等级：杀怪涨经验，满了自动升级，等级没有上限。属性点自由分配，敌人比你低太多时经验打折 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var KEYS = ["hp", "atk", "stam"];

  function C() { return W.TUNE.EXP; }

  W.Exp = {
    KEYS: KEYS,
    NAMES: { hp: "生命", atk: "攻击", stam: "耐力" },

    // 旧存档每点属性是现在的 3 倍值，这里换算一次，角色强度不变
    load: function (p, save) {
      var s = save || {};
      p.xp = s.xp || 0;
      p.pts = s.pts || 0;
      if (save && !s.upV && p.up) {
        var k = C().points;
        p.up = { hp: (p.up.hp || 0) * k, atk: (p.up.atk || 0) * k, stam: (p.up.stam || 0) * k };
      }
    },

    need: function (level) { return Math.round(C().base * Math.pow(level, C().pow)); },

    // 没有 map 的房间是挑战房，等级跟着层数走
    foeLevel: function (g, e) {
      var c = C(), r = g.run, room = g.room, m = room.map, lv;
      if (r && r.def.kind === "rift") lv = c.rift + (r.riftLv || 1) * 2;
      else if (r && r.def.kind === "deep") lv = c.deep + r.floor;
      else if (r) lv = c.run + r.floor;
      else if (room.area === "moss") lv = c.moss + Math.floor((m ? m[0] : 0) / 2);
      else lv = 1 + Math.floor((m ? m[0] : 0) / 3);
      lv += (e.isBoss ? c.boss : e.elite ? c.elite : 0) + (W.Tier.now(g) - 1) * c.perTier + (g.flags.ng || 0) * c.perNg;
      return lv;
    },

    mul: function (level, foe) {
      var c = C(), d = foe - level;
      if (d >= c.high) return c.highMul;
      if (d <= -c.far) return c.farMul;
      if (d <= -c.low) return c.lowMul;
      return 1;
    },

    gain: function (g, e) {
      if (g.duel || e.summoned) return 0;
      var xp = e.t.souls * this.mul(g.player.level, this.foeLevel(g, e));
      this.add(g, xp);
      return xp;
    },

    add: function (g, xp) {
      var p = g.player, up = 0;
      p.xp += xp;
      while (p.xp >= this.need(p.level)) {
        p.xp -= this.need(p.level);
        p.level++;
        p.pts += C().points;
        up++;
      }
      if (up) this.leveled(g, p, up);
      return up;
    },

    leveled: function (g, p, up) {
      var fresh = W.Skills.newAt(p);
      if (!g.duel) { p.hp = p.maxHp; p.stam = p.maxStam; }
      g.levelT = C().banner;
      g.levelUp = up;
      g.burst(p.x, p.y - 40, "#ffd98a", 40);
      if (!W.ArtPack.play(g, "levelup", p.x, p.y - 40, { life: 1.1, w: 260, h: 260, add: true, actor: p })) W.Feel.ring(g, p.x, p.y - 40, 130, "#ffd98a");
      G.Sound.play("level");
      if (fresh) { g.toast = "学会技能 " + fresh.name; g.toastT = 4; }
      g.writeSave();
    },

    addPoint: function (g, key) {
      var p = g.player;
      if (p.pts <= 0 || KEYS.indexOf(key) < 0) { G.Sound.play("click"); return false; }
      p.pts--;
      p.up[key] = (p.up[key] || 0) + 1;
      p.recalcKeepRatio();
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    hud: function (ctx, g) {
      var p = g.player, K = W.HUD.kit;
      g.levelT = Math.max(0, (g.levelT || 0) - 1 / 60);
      if (!(g.levelT > 0)) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, g.levelT);
      var ban = W.ArtPack.img("level_banner");
      if (ban) ctx.drawImage(ban, 280, 170, 720, 160);
      K.text(ctx, "等级提升  Lv." + p.level, 640, 246, "600 40px " + K.SERIF, "#ffd98a", "center");
      K.text(ctx, "属性点 +" + g.levelUp * C().points + "    天赋点 +" + g.levelUp, 640, 280, "400 18px " + K.SANS, "#efe2c4", "center");
      ctx.restore();
    }
  };
})();
