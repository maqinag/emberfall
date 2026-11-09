/* 焚度：玩家自选的难度档。第 1 档等于原始数值，档位越高敌人越强、掉落越好 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function C() { return W.TUNE.TIER; }

  W.Tier = {
    // 通关第二幕才开放，存档被改过也不能超过已解锁的档位
    max: function (g) {
      if (!g.flags.act2_done) return 1;
      return Math.max(2, Math.min(C().max, g.flags.tierMax || 2));
    },

    now: function (g) { return Math.max(1, Math.min(this.max(g), g.flags.tier || 1)); },

    set: function (g, n) {
      var v = Math.max(1, Math.min(this.max(g), n));
      if (v === this.now(g)) return false;
      g.flags.tier = v;
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    dress: function (g, e) {
      var k = this.now(g) - 1, c = C();
      if (!k || e.tierDone) return;
      e.tierDone = true;
      e.maxHp *= 1 + c.hp * k;
      e.hp = e.maxHp;
      e.poiseMax *= 1 + c.hp * k;
      e.t = Object.assign({}, e.t, { dmg: e.t.dmg * (1 + c.dmg * k), souls: e.t.souls * (1 + c.souls * k) });
    },

    // 普通怪在基础掉落之外多掷一次
    extra: function (g) { return C().drop * (this.now(g) - 1); },
    bossCount: function (g) { return Math.floor((this.now(g) - 1) / 2); },
    legendMul: function (g) { return 1 + C().legend * (this.now(g) - 1); },

    // 打倒当前最高档的首领解锁下一档
    onBoss: function (g) {
      if (!g.flags.act2_done) return false;
      var top = this.max(g);
      if (this.now(g) !== top || top >= C().max) return false;
      g.flags.tierMax = top + 1;
      g.toast = "焚度 " + (top + 1) + " 已解锁";
      g.toastT = 4;
      return true;
    }
  };

  W.Modes.tier = {
    update: function (g) {
      var inp = g.input;
      if (inp.leftPress) W.Tier.set(g, W.Tier.now(g) - 1);
      if (inp.rightPress) W.Tier.set(g, W.Tier.now(g) + 1);
      if (inp.pausePress || inp.interactPress) {
        g.mode = "rest";
        g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf("焚度");
      }
    },
    draw: function (ctx, g) {
      var c = C(), n = W.Tier.now(g), k = n - 1;
      fade(ctx, 0.62);
      panel(ctx, 340, 150, 600, 420);
      var icon = W.ArtPack.img("tier_badge");
      if (icon) ctx.drawImage(icon, 565, 167, 42, 42);
      text(ctx, "焚度", 640, 200, "600 30px " + SERIF, "#efe2c4", "center");
      // 左右各一块，点哪边调哪边
      W.Mouse.zone(520, 224, 240, 60, { hover: function () {}, click: function (gg, mx) { gg.input[mx < 640 ? "leftPress" : "rightPress"] = true; } });
      text(ctx, "‹  " + n + "  ›", 640, 268, "600 44px " + SERIF, "#ffd98a", "center");
      text(ctx, "已解锁到 " + W.Tier.max(g) + " / " + c.max + "    打倒最高档的首领解锁下一档", 640, 306, "400 15px " + SANS, "#a89878", "center");
      [
        "敌人生命 +" + Math.round(c.hp * k * 100) + "%",
        "敌人伤害 +" + Math.round(c.dmg * k * 100) + "%",
        "额外掉落 +" + Math.round(c.drop * k * 100) + "%    物品强度 +" + c.ipow * k,
        "传奇概率 ×" + W.Tier.legendMul(g).toFixed(1) + "    龙魂 +" + Math.round(c.souls * k * 100) + "%"
      ].forEach(function (s, i) { text(ctx, s, 640, 356 + i * 34, "400 18px " + SERIF, "#c8b89a", "center"); });
      text(ctx, K.key("left") + " " + K.key("right") + " 调整    " + K.key("interact") + " 确定", 640, 540, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
