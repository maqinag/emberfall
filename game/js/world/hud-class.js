/* 炼药和进阶界面 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function back(g, label) {
    g.mode = "rest";
    g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf(label);
  }

  function costText(d) {
    var L = W.TUNE.HERBS.list;
    return Object.keys(d.cost).map(function (k) { return L[k].name + " ×" + d.cost[k]; }).join("  ");
  }

  W.Modes.alchemy = {
    update: function (g) {
      var inp = g.input, ids = Object.keys(W.TUNE.HERBS.potions), p = g.player;
      g.menu(ids.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === ids.length)) { back(g, "炼药"); return; }
      var id = ids[g.cursor];
      if (!id) return;
      if (inp.interactPress) W.Herbs.brew(g, id);
      if (inp.skillPress) { p.kitSel = id; G.Sound.play("click"); g.writeSave(); }
    },
    draw: function (ctx, g) {
      var p = g.player, H = W.TUNE.HERBS, ids = Object.keys(H.potions);
      fade(ctx, 0.62);
      panel(ctx, 280, 110, 720, 500);
      text(ctx, "炼药", 640, 160, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, Object.keys(H.list).map(function (k) { return H.list[k].name + " " + (p.herbs[k] || 0); }).join("    "), 640, 192, "400 16px " + SANS, "#a89878", "center");
      ids.forEach(function (id, i) {
        var d = H.potions[id], y = 244 + i * 72, on = i === g.cursor, can = W.Herbs.canBrew(p, id);
        W.Mouse.row(i, 300, y - 30, 680, 66);
        text(ctx, (on ? "›  " : "") + d.name + (p.kitSel === id ? "  ◆" : ""), 330, y, "600 22px " + SERIF, on ? "#ffd98a" : can ? "#c8b89a" : "#6e6450");
        text(ctx, d.desc + "    " + costText(d), 330, y + 26, "400 15px " + SANS, "#8a7c64");
        text(ctx, "持有 " + (p.kit[id] || 0) + " / " + H.carry, 950, y, "400 16px " + SANS, "#a89878", "right");
      });
      var b = g.cursor === ids.length;
      text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("interact") + " 炼一瓶    " + K.key("skill") + " 设为快捷药（◆）    战斗中按 " + K.key("item") + " 使用", 640, 578, "400 14px " + SANS, "#6e6450", "center");
    }
  };

  W.Modes.jobs = {
    update: function (g) {
      var inp = g.input, p = g.player, list = W.Classes.list(p.id), perks = p.job ? W.TUNE.JOBS.perks : [], n = list.length + perks.length;
      g.menu(n + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === n)) { back(g, "进阶"); return; }
      if (g.cursor >= n) return;
      if (inp.interactPress && g.cursor >= list.length) { W.Classes.learn(g, perks[g.cursor - list.length].id); return; }
      if (inp.interactPress) W.Classes.pick(g, list[g.cursor].id);
      if (inp.skillPress) W.Classes.reset(g);
    },
    draw: function (ctx, g) {
      var p = g.player, list = W.Classes.list(p.id), J = W.TUNE.JOBS, perks = p.job ? J.perks : [], n = list.length + perks.length;
      fade(ctx, 0.62);
      panel(ctx, 240, 110, 800, 500);
      text(ctx, "进阶", 640, 160, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, p.job ? "已选定。重置要 " + J.reset + " 龙魂" : "二选一，之后可以花龙魂重置", 640, 192, "400 16px " + SANS, "#a89878", "center");
      list.forEach(function (j, i) {
        var y = 232 + i * 92, on = i === g.cursor, mine = p.job === j.id;
        W.Mouse.row(i, 280, y - 30, 720, 88);
        text(ctx, (on ? "›  " : "") + j.name + (mine ? "  ◆" : ""), 300, y, "600 24px " + SERIF, on ? "#ffd98a" : mine ? "#e3b23c" : "#c8b89a");
        text(ctx, "被动：" + j.desc, 300, y + 26, "400 16px " + SANS, "#a89878");
        text(ctx, "终极 · " + j.ult.name + "（" + j.ult.cost + " 余烬）：" + j.ult.desc, 300, y + 50, "400 16px " + SANS, "#a89878");
      });
      perks.forEach(function (k, i) {
        var y = 420 + i * 32, on = list.length + i === g.cursor, has = W.Classes.perk(p, k.id);
        W.Mouse.row(list.length + i, 280, y - 22, 720, 30);
        text(ctx, (on ? "›  " : "") + k.name, 300, y, "600 19px " + SERIF, on ? "#ffd98a" : has ? "#e3b23c" : "#c8b89a");
        text(ctx, k.desc, 420, y, "400 15px " + SANS, "#a89878");
        text(ctx, has ? "已学会" : "1 天赋点", 980, y, "400 15px " + SANS, has ? "#e3b23c" : "#8a7c64", "right");
      });
      var b = g.cursor === n;
      text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("interact") + " 选定    " + K.key("skill") + " 重置    终极技能按 " + K.key("ult"), 640, 578, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
