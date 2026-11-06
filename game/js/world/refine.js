/* 精进：天赋网学满之后，多余的天赋点加到攻击、生命、暴击率、龙魂。总加成是对数曲线，点数再多也不会失控 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function C() { return W.TUNE.REFINE; }
  function zero() { return { atk: 0, hp: 0, crit: 0, souls: 0 }; }

  W.Refine = {
    KEYS: ["atk", "hp", "crit", "souls"],

    // 存档被改成负数或小数也不能让数值出怪
    load: function (p, save) {
      var v = (save && save.refine) || {}, out = zero();
      Object.keys(out).forEach(function (k) { out[k] = Math.max(0, Math.floor(+v[k] || 0)); });
      p.refine = out;
    },

    spent: function (p) { var r = p.refine || {}; return (r.atk || 0) + (r.hp || 0) + (r.crit || 0) + (r.souls || 0); },

    // 前几点接近线性，越往后越少
    bonus: function (p, key) {
      var d = C().stats[key], n = p.refine ? p.refine[key] || 0 : 0;
      return d ? d.per * C().k * Math.log(1 + n / C().k) : 0;
    },

    mul: function (p, key) { return p.refine && C().stats[key] ? 1 + this.bonus(p, key) : 1; },

    // 除了基石，每个节点都学了才算学满。基石最多学 3 个，不能要求全学
    complete: function (p) {
      var TL = W.Talents;
      return TL.web(p.id).nodes.every(function (n) { return n.kind === "start" || n.kind === "keystone" || TL.has(p, n.id); });
    },

    open: function (p) { return this.complete(p) || this.spent(p) > 0; },

    add: function (g, key) {
      var p = g.player;
      if (!this.open(p) || W.Talents.points(p) <= 0 || !C().stats[key]) { G.Sound.play("click"); return false; }
      p.refine[key]++;
      p.recalcKeepRatio();
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    // 免费重置，点数退回
    clear: function (g) {
      var p = g.player;
      if (!this.spent(p)) { G.Sound.play("click"); return false; }
      p.refine = zero();
      p.recalcKeepRatio();
      G.Sound.play("click");
      g.writeSave();
      return true;
    }
  };

  W.Modes.refine = {
    update: function (g) {
      var inp = g.input, n = W.Refine.KEYS.length;
      g.menu(n + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === n)) { g.mode = "talents"; return; }
      if (g.cursor >= n) return;
      if (inp.interactPress) W.Refine.add(g, W.Refine.KEYS[g.cursor]);
      if (inp.skillPress) W.Refine.clear(g);
    },

    draw: function (ctx, g) {
      var p = g.player, R = W.Refine, TL = W.Talents, open = R.open(p);
      fade(ctx, 0.62);
      panel(ctx, 340, 130, 600, 450);
      text(ctx, "精进", 640, 182, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, open ? "可用 " + TL.points(p) + " 点    已用 " + R.spent(p) + " 点" : "学满整张天赋网之后开放", 640, 214, "400 16px " + SANS, "#a89878", "center");
      R.KEYS.forEach(function (k, i) {
        var d = C().stats[k], y = 276 + i * 52, on = i === g.cursor, n = p.refine[k];
        W.Mouse.row(i, 380, y - 30, 520, 46);
        text(ctx, (on ? "›  " : "") + d.name, 410, y, "600 21px " + SERIF, on ? "#ffd98a" : open ? "#c8b89a" : "#6e6450");
        text(ctx, n + " 点    +" + (Math.round(R.bonus(p, k) * 1000) / 10) + "%", 880, y, "400 17px " + SANS, "#a89878", "right");
      });
      W.Mouse.zone(760, 506, 150, 28, { click: function (gg) { R.clear(gg); }, hover: function () {} });
      text(ctx, "重置（免费）", 835, 526, "600 15px " + SERIF, R.spent(p) ? "#e7d5ae" : "#6e6450", "center");
      var b = g.cursor === R.KEYS.length;
      text(ctx, (b ? "›  " : "") + "返回", 640, 556, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("interact") + " 加点    " + K.key("skill") + " 重置    越往后每点越少", 640, 574, "400 13px " + SANS, "#6e6450", "center");
    }
  };
})();
