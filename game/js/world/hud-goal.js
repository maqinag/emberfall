/* 目标面板和名册：任何时候都看得到下一步做什么；二周目入口也在这里 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function story(g) {
    if (!g.flags.act1_done) return "走到焚烬王座，打倒灰烬领主";
    if (!g.flags.elements) return "顺营地左边的绳子下到苔庭";
    var left = W.ROOT_KEYS.filter(function (k) { return !g.flags[k]; }).length;
    if (left) return "打倒三位守根者（还剩 " + left + " 位）";
    if (!g.flags.act2_done) return "到根下之火脚下，去见林中古王";
    return "";
  }

  W.Goals = {
    list: function (g) {
      var Q = W.Quests, p = g.player, active = Q.journal(g).filter(function (id) { return !Q.state(g, id).done; })[0];
      var n = W.Roster.counts(), best = W.Deep.best(g), out = [];
      var short = story(g) || (active ? Q.LIST[active].title : "");
      if (short) out.push(["眼下", short]);
      if (g.flags.act2_done) {
        W.Rotate.refresh(g);
        out.push(["今天", (W.Rotate.anomalyOpen(g) ? "深根奖励翻倍未领    " : "") + "今日委托还剩 " + W.Rotate.dailyLeft(g) + " 条"]);
        out.push(["长远", "深根最深 " + best + " 层，下一个检查点 " + (W.Deep.startFloor(g) + W.TUNE.DEEP.check - 1) + " 层    传奇 " + n.legends + " / " + n.legendsAll]);
      } else if (active && short !== Q.LIST[active].title) out.push(["支线", Q.LIST[active].title]);
      if (p.bag.length >= W.TUNE.GEAR.bag - 2) out.push(["背包", "快满了，到篝火分解"]);
      return out;
    },

    draw: function (ctx, g, y) {
      this.list(g).forEach(function (r, i) {
        text(ctx, r[0], 520, y + i * 26, "600 15px " + SANS, "#e3b23c", "right");
        text(ctx, r[1], 536, y + i * 26, "400 16px " + SANS, "#c8b89a");
      });
    }
  };

  /* 二周目：保留养成，主线重走，敌人变强，名根可以重选 */
  var KEEP = /^(act2_oil|.*_oil$|act1_done|act2_done|elements|fire_camp|deep_best|arena_best|anomaly_day|daily_day|jobs_told|ng|run_|q_|chest_|talk_|duel_|build|read_|crack_|lever_)/;

  W.NewPlus = {
    start: function (g) {
      var f = g.flags, next = {};
      Object.keys(f).forEach(function (k) { if (KEEP.test(k)) next[k] = f[k]; });
      next.ng = (f.ng || 0) + 1;
      g.flags = next;
      g.visited = {};
      g.killed = {};
      g.stain = null;
      g.run = null;
      g.player.refill();
      g.fire = { room: W.START.room, at: W.START.at };
      g.enter(W.START.room, W.START.at);
      g.mode = "play";
      g.toast = "第 " + (next.ng + 1) + " 周目。敌人更强了，名根可以重选";
      g.toastT = 6;
      g.writeSave();
    },

    // 周目加成在进房时算，挑战和深根有自己的倍率
    dress: function (g, e) {
      W.Tier.dress(g, e);
      var n = g.flags.ng || 0, N = W.TUNE.NG;
      if (!n || g.run) return;
      e.maxHp *= 1 + N.hp * n; e.hp = e.maxHp; e.poiseMax *= 1 + N.hp * n;
      e.t = Object.assign({}, e.t, { dmg: e.t.dmg * (1 + N.dmg * n), souls: e.t.souls * (1 + N.souls * n) });
    }
  };

  W.Modes.roster = {
    update: function (g) {
      if (g.input.pausePress || g.input.interactPress) { g.mode = "pause"; g.cursor = 3; }
    },
    draw: function (ctx, g) {
      var n = W.Roster.counts(), d = W.Roster.data();
      fade(ctx, 0.7);
      panel(ctx, 340, 130, 600, 460);
      text(ctx, "名册", 640, 180, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "三位英雄共用", 640, 210, "400 15px " + SANS, "#a89878", "center");
      [["记下的名字", n.names + " / " + n.namesAll], ["见过的敌人", n.foes + " / " + n.foesAll], ["得到的传奇", n.legends + " / " + n.legendsAll]].forEach(function (r, i) {
        text(ctx, r[0], 400, 268 + i * 40, "600 20px " + SERIF, "#c8b89a");
        text(ctx, r[1], 880, 268 + i * 40, "400 18px " + SANS, "#e3b23c", "right");
      });
      text(ctx, "深根最深", 400, 402, "600 20px " + SERIF, "#c8b89a");
      G.HEROES.forEach(function (h, i) {
        text(ctx, h.name, 420, 438 + i * 32, "400 17px " + SERIF, "#a89878");
        text(ctx, (d.deep[h.id] || 0) + " 层", 880, 438 + i * 32, "400 17px " + SANS, "#a89878", "right");
      });
      text(ctx, K.key("interact") + " 返回", 640, 566, "400 15px " + SANS, "#6e6450", "center");
    }
  };
})();
