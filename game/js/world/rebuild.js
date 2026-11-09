/* 修缮营地：副本带回残芯，和龙魂一起花在营地上。建好的东西留在场景里，效果跟着存档走 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var LIT = "#ffd98a", SOFT = "#a89878", HEAD = "#efe2c4";

  function day() { return new Date().toDateString(); }

  var B = W.Build = {
    // 不传 g 是营地那批；传 g 时按所在地区分，根下之火有自己的两项
    ids: function (g) {
      var root = !!(g && g.room && g.room.area);
      return Object.keys(W.TUNE.BUILD).filter(function (id) { return !!W.TUNE.BUILD[id].root === root; });
    },
    def: function (id) { return W.TUNE.BUILD[id]; },
    level: function (p, id) { return p.build[id] || 0; },

    // null 表示已修到顶
    next: function (p, id) { return this.def(id).tiers[this.level(p, id)] || null; },

    atkMul: function (p) { return 1 + this.level(p, "forge") * this.def("forge").atk; },
    flasks: function (p) { return this.level(p, "still"); },
    soulMul: function (p) { return 1 + this.level(p, "watch") * this.def("watch").souls; },

    done: function (p) {
      return this.ids().every(function (id) { return !this.next(p, id); }, this);
    },

    raise: function (g, id) {
      var pl = g.player, c = this.next(pl, id);
      if (!c || pl.souls < c.souls || pl.wicks < c.wicks) { G.Sound.play("click"); return false; }
      pl.souls -= c.souls;
      pl.wicks -= c.wicks;
      pl.build[id] = this.level(pl, id) + 1;
      pl.recalcKeepRatio();
      pl.refill();
      W.Quests.event(g, "build", id, 1);
      g.toast = this.done(pl) ? "营地又有了点样子。崖上的人开始留下来过夜" : this.def(id).name + " 修到 " + pl.build[id] + " 级。" + this.def(id).line;
      g.toastT = 4;
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    // 决斗的彩头每天限量，否则两个人互相让胜就能刷
    duelPrize: function (g) {
      var f = g.flags, rule = W.TUNE.DUEL;
      if (f.duel_day !== day()) { f.duel_day = day(); f.duel_paid = 0; }
      if (f.duel_paid >= rule.daily) return { souls: 0, wicks: 0 };
      f.duel_paid++;
      return { souls: rule.reward, wicks: rule.wicks };
    },

    runWicks: function (def, win, waves) {
      if (def.kind === "endless") return Math.floor(waves / W.TUNE.ARENA_WICK_WAVES);
      return win ? def.reward.wicks : 0;
    }
  };

  /* ---------- 场景里的建筑 ---------- */

  function fireGlow(ctx, x, y, r, a) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var rg = ctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, "rgba(255,170,90," + a + ")");
    rg.addColorStop(1, "rgba(255,110,40,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function stakes(ctx, x, y) {
    ctx.strokeStyle = "#6a5230";
    ctx.lineWidth = 3;
    [-26, 26].forEach(function (d) {
      ctx.beginPath(); ctx.moveTo(x + d, y); ctx.lineTo(x + d, y - 24); ctx.stroke();
    });
    ctx.strokeStyle = "rgba(200,180,140,0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 26, y - 20); ctx.quadraticCurveTo(x, y - 12, x + 26, y - 20); ctx.stroke();
  }

  var ART = {
    forge: function (ctx, x, y, t, lv) {
      ctx.fillStyle = "#4a3626";
      ctx.fillRect(x - 15, y - 26, 30, 26);
      ctx.fillStyle = "#3e3a46";
      ctx.fillRect(x - 24, y - 40, 48, 9);
      ctx.fillRect(x - 11, y - 32, 22, 7);
      ctx.beginPath(); ctx.moveTo(x + 24, y - 40); ctx.lineTo(x + 38, y - 37); ctx.lineTo(x + 24, y - 32); ctx.fill();
      ctx.fillStyle = "#2a2430";
      ctx.fillRect(x - 58, y - 22, 30, 22);
      var f = 8 + lv * 3 + Math.sin(t * 9) * 2;
      fireGlow(ctx, x - 43, y - 26, 26 + lv * 12, 0.7);
      ctx.fillStyle = "#ffb060";
      ctx.beginPath(); ctx.ellipse(x - 43, y - 26, 10, f, 0, 0, 7); ctx.fill();
      if (lv < 2) return;
      ctx.strokeStyle = "#6a5230";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 44, y); ctx.lineTo(x + 44, y - 62); ctx.lineTo(x + 70, y - 62); ctx.stroke();
      ctx.fillStyle = "#8a8490";
      ctx.fillRect(x + 54, y - 60, 3, 28);
      if (lv > 2) ctx.fillRect(x + 62, y - 60, 3, 36);
    },
    still: function (ctx, x, y, t, lv) {
      fireGlow(ctx, x, y - 8, 34, 0.55);
      ctx.fillStyle = "#ff9a52";
      ctx.beginPath(); ctx.ellipse(x, y - 6, 16, 6 + Math.sin(t * 8), 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#5a4436";
      ctx.beginPath(); ctx.ellipse(x, y - 32, 24, 21, 0, 0, 7); ctx.fill();
      ctx.fillRect(x - 7, y - 66, 14, 18);
      ctx.strokeStyle = "#7a5a3c";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y - 66); ctx.quadraticCurveTo(x + 38, y - 76, x + 42, y - 24); ctx.stroke();
      ctx.fillStyle = "rgba(230,220,200,0.2)";
      [0, 1, 2].forEach(function (i) {
        var k = (t * 0.5 + i / 3) % 1;
        ctx.beginPath(); ctx.arc(x - 4 + Math.sin(k * 7) * 6, y - 70 - k * 44, 4 + k * 8, 0, 7); ctx.fill();
      });
      if (lv < 2) return;
      [34, 50].forEach(function (d) {
        ctx.fillStyle = "#b07a3a";
        ctx.fillRect(x + d, y - 22, 12, 22);
        ctx.fillStyle = "#ffd98a";
        ctx.fillRect(x + d + 3, y - 27, 6, 5);
      });
    },
    watch: function (ctx, x, y, t, lv) {
      var h = 150 + lv * 34;
      ctx.strokeStyle = "#4a3626";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 30, y); ctx.lineTo(x - 17, y - h);
      ctx.moveTo(x + 30, y); ctx.lineTo(x + 17, y - h);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (var i = 0; i < 2 + lv; i++) {
        var a = y - i * 46 - 12, b = a - 46;
        ctx.beginPath(); ctx.moveTo(x - 27, a); ctx.lineTo(x + 26, b); ctx.stroke();
      }
      ctx.fillStyle = "#3a2a20";
      ctx.fillRect(x - 28, y - h - 6, 56, 9);
      ctx.fillStyle = "#2a2028";
      ctx.beginPath(); ctx.moveTo(x - 32, y - h - 46); ctx.lineTo(x, y - h - 70); ctx.lineTo(x + 32, y - h - 46); ctx.fill();
      ctx.fillRect(x - 24, y - h - 46, 4, 42);
      ctx.fillRect(x + 20, y - h - 46, 4, 42);
      fireGlow(ctx, x, y - h - 24, 70, 0.75);
      ctx.fillStyle = "#ffe6a8";
      ctx.fillRect(x - 6, y - h - 34, 12, 20);
    },
    bench: function (ctx, x, y) {
      ctx.fillStyle = "#4a3626";
      ctx.fillRect(x - 38, y - 34, 76, 8);
      ctx.fillRect(x - 32, y - 28, 6, 28);
      ctx.fillRect(x + 26, y - 28, 6, 28);
      ctx.fillStyle = "#c8b48a";
      ctx.save();
      ctx.translate(x - 8, y - 38);
      ctx.rotate(-0.08);
      ctx.fillRect(-20, -3, 42, 5);
      ctx.restore();
      ctx.fillStyle = "#8a8490";
      ctx.fillRect(x + 18, y - 44, 5, 10);
      ctx.fillStyle = "#6a5230";
      ctx.fillRect(x + 12, y - 48, 17, 6);
    }
  };

  B.scene = function (ctx, g, t) {
    var T = W.T, fl = g.room.floor * T, pl = g.player;
    B.ids().forEach(function (id) {
      var x = B.def(id).site * T, lv = B.level(pl, id);
      if (lv) {
        var dims = id === "watch" ? [130, 240] : [150, 110];
        if (!(W.TerrainArt && W.TerrainArt.draw(ctx, id, x - dims[0] / 2, fl - dims[1], dims[0], dims[1]))) ART[id](ctx, x, fl, t, lv);
      } else stakes(ctx, x, fl);
    });
    ART.bench(ctx, 27.5 * T, fl);
  };

  B.rootScene = function (ctx, g) {
    if (g.room.id !== "moss_fire") return;
    [["garden", 16], ["runeforge", 23]].forEach(function (entry) {
      if (!B.level(g.player, entry[0])) return;
      var x = entry[1] * W.T, y = g.room.floor * W.T;
      if (W.TerrainArt) W.TerrainArt.draw(ctx, entry[0], x - 65, y - 100, 130, 100);
    });
  };

  W.HubArt.bench = ART.bench;

  W.Modes.build = {
    update: function (g) {
      var ids = B.ids(g), inp = g.input;
      g.menu(ids.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === ids.length)) { g.mode = "play"; return; }
      if (inp.interactPress) B.raise(g, ids[g.cursor]);
    },
    draw: function (ctx, g) {
      var pl = g.player, ids = B.ids(g);
      fade(ctx, 0.62);
      panel(ctx, 300, 120, 680, 480);
      text(ctx, "修缮台", 640, 172, "600 30px " + SERIF, HEAD, "center");
      text(ctx, "残芯从裂隙里带回来    现有 " + pl.wicks + " 残芯  " + pl.souls + " 龙魂", 640, 204, "400 16px " + SANS, SOFT, "center");
      ids.forEach(function (id, i) {
        var d = B.def(id), y = 262 + i * 88, on = i === g.cursor, lv = B.level(pl, id), c = B.next(pl, id);
        W.Mouse.row(i, 320, y - 30, 640, 84);
        var can = c && pl.souls >= c.souls && pl.wicks >= c.wicks;
        text(ctx, (on ? "›  " : "") + d.name + "  " + lv + " / " + d.tiers.length + " 级", 340, y, "600 22px " + SERIF, on ? LIT : "#c8b89a");
        text(ctx, d.desc, 340, y + 26, "400 15px " + SANS, "#8a7c64");
        text(ctx, c ? c.wicks + " 残芯  " + c.souls + " 龙魂" : "已修到顶", 940, y, "400 16px " + SANS, !c ? "#e3b23c" : can ? SOFT : "#a8584a", "right");
      });
      var back = g.cursor === ids.length;
      text(ctx, (back ? "›  " : "") + "离开", 640, 574, "600 20px " + SERIF, back ? LIT : "#9a8c74", "center");
    }
  };
})();
