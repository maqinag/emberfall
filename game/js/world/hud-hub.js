/* 大厅相关的菜单模式：挑战选择、祝福、结算、任务。W.Modes 里每项都有 update 和 draw */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var LIT = "#ffd98a", DIM = "#9a8c74", SOFT = "#a89878", HEAD = "#efe2c4";

  function backRow(ctx, g, y, label, index) {
    var on = g.cursor === index;
    text(ctx, (on ? "›  " : "") + label, 640, y, "600 20px " + SERIF, on ? LIT : DIM, "center");
  }

  W.Modes = W.Modes || {};

  var ARRIVE_LINE = 1.7, ARRIVE_HOLD = 2;

  // 通关到营地之间的过场：黑屏里一盏灯慢慢亮起来
  W.Modes.arrival = {
    update: function (g, dt) {
      var total = W.ARRIVAL.length * ARRIVE_LINE + ARRIVE_HOLD;
      g.arriveT += dt;
      if (g.arriveT < total && !(g.arriveT > 1.5 && g.input.interactPress)) return;
      W.Run.unlockCamp(g);
      g.say("atai_arrive");
    },
    draw: function (ctx, g) {
      var t = g.arriveT, k = Math.min(1, t / (W.ARRIVAL.length * ARRIVE_LINE));
      fade(ctx, 1);
      var rg = ctx.createRadialGradient(640, 150, 2, 640, 150, 60 + k * 300);
      rg.addColorStop(0, "rgba(255,190,110," + (0.2 + k * 0.7) + ")");
      rg.addColorStop(0.2, "rgba(255,130,60," + k * 0.4 + ")");
      rg.addColorStop(1, "rgba(255,110,40,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 1280, 720);
      W.ARRIVAL.forEach(function (s, i) {
        ctx.globalAlpha = Math.max(0, Math.min(1, (t - i * ARRIVE_LINE) / 1));
        text(ctx, s, 640, 340 + i * 50, "400 28px " + SERIF, "#d8ccb0", "center");
      });
      ctx.globalAlpha = 1;
    }
  };

  // 营地总览：不用走路也能用设施，走过去也一样
  function camps(g) {
    var Q = W.Quests, runs = W.Run.list(g), done = runs.filter(function (r) { return g.flags["run_" + r.id]; }).length;
    var ready = Q.board(g).filter(function (id) { return Q.ready(g, id); }).length;
    var fresh = Q.board(g).filter(function (id) { return !Q.state(g, id); }).length;
    var left = W.Camp.stock(g).filter(function (it) { return !W.Camp.sold(g, it); }).length;
    var list = [
      { name: "篝火", lore: "坐下，算一算走过的路", info: "升级 · 天赋 · 传送", art: function (c, x, y, t) { W.Props.bonfire(c, x, y, t); },
        go: function () { g.rest(g.room.objects.filter(function (o) { return o.kind === "fire"; })[0]); } },
      { name: "灰商", lore: "别问货从哪来", info: left ? "在售 " + left + " 件" : "暂时卖空了", art: function (c, x, y, t) { W.Props.peddler(c, x, y, t); },
        go: function () { g.mode = "shop"; g.cursor = 0; } },
      { name: "委托板", lore: "灯下的人留的话", info: ready ? ready + " 件可交付" : fresh ? fresh + " 件可接取" : "没有新委托", hot: ready > 0, art: W.HubArt.board,
        go: function () { W.Quests.open(g, true); } },
      { name: "裂隙", lore: "灯芯烧穿的洞", info: "通关 " + done + "/" + runs.length + (g.flags.arena_best ? " · 最高 " + g.flags.arena_best + " 波" : ""), art: W.HubArt.portal, scale: 0.72,
        go: function () { g.mode = "challenge"; g.cursor = 0; } },
      { name: "灯灵窝", lore: "末灯余温孵出来的", info: g.player.pet ? W.Pets.def(g.player.pet).name + " 跟随中" : "还没有灯灵", art: W.HubArt.nest,
        go: function () { g.mode = "pets"; g.cursor = 0; } },
      { name: "修缮台", lore: "一点点把家搭回来", info: "残芯 " + g.player.wicks, art: W.HubArt.bench,
        go: function () { g.mode = "build"; g.cursor = 0; } }
    ];
    list.push({ name: "衣橱", lore: "换一身行装", info: "角色与武器外观", art: W.HubArt.nest,
      go: function () { g.mode = "skins"; g.skinBack = "hub"; g.cursor = 0; } });
    // 联机时不能下苔庭
    if (!g.coop) {
      list.push({ name: "苔庭", lore: "主线往下走", info: g.flags.act2_done ? "第二幕已完成" : "第二幕", hot: !g.flags.act2_done, art: W.Props.rope,
        go: function () { g.mode = "play"; g.go({ to: "moss_mouth", at: [5, 17] }); } });
    }
    if (W.Wish.open(g)) {
      list.push({ name: "祈火", lore: "向灯许一个愿", info: "灯油 " + g.player.oil, hot: g.player.oil >= W.TUNE.WISH.cost, art: W.Wish.art,
        go: function () { g.mode = "wish"; g.cursor = 0; g.wishOut = null; } });
    }
    return list;
  }

  W.Modes.hub = {
    update: function (g) {
      var inp = g.input, list = camps(g);
      // 联机时少一张卡，光标可能留在原来的位置
      if (g.cursor >= list.length) g.cursor = list.length - 1;
      g.menu(list.length, "left", "right");
      if (inp.mapPress || inp.pausePress) { g.mode = "play"; return; }
      if (inp.interactPress) { g.hubCursor = g.cursor; list[g.cursor].go(); }
    },
    draw: function (ctx, g) {
      var t = g.time, list = camps(g), p = g.player;
      fade(ctx, 0.72);
      text(ctx, "末灯营地", 640, 104, "600 40px " + SERIF, HEAD, "center");
      text(ctx, "崖上最后一盏灯。火还没灭", 640, 142, "400 17px " + SERIF, SOFT, "center");
      text(ctx, G.HEROES.filter(function (h) { return h.id === p.id; })[0].name + "  Lv." + p.level + "    龙魂 " + p.souls, 640, 172, "400 16px " + SANS, "#8a7c64", "center");
      list.forEach(function (c, i) {
        var step = Math.min(172, Math.floor(1216 / list.length)), x = 640 - (list.length * step) / 2 + i * step + 4, y = 208, w = step - 8, h = 372, on = i === g.cursor;
        W.Mouse.row(i, x, y, w, h);
        panel(ctx, x, y, w, h);
        if (on) {
          ctx.strokeStyle = LIT;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 6, y + 6, w - 12, 200);
        ctx.clip();
        var k = (c.scale || 1) * 0.88;
        ctx.translate(x + w / 2, y + 192);
        ctx.scale(k, k);
        c.art(ctx, 0, 0, t);
        ctx.restore();
        text(ctx, c.name, x + w / 2, y + 246, "600 24px " + SERIF, on ? LIT : "#c8b89a", "center");
        text(ctx, c.lore, x + w / 2, y + 278, (w < 160 ? "400 13px " : "400 15px ") + SERIF, "#8a7c64", "center");
        text(ctx, c.info, x + w / 2, y + 322, "400 15px " + SANS, c.hot ? "#e3b23c" : SOFT, "center");
      });
      text(ctx, K.nav("left", "right") + "    " + K.key("map") + " 关闭", 640, 628, "400 15px " + SANS, "#6e6450", "center");
    }
  };

  W.Modes.challenge = {
    update: function (g) {
      var list = W.Run.list(g).concat(W.Run.extra(g)), inp = g.input;
      g.menu(list.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === list.length)) { g.mode = "play"; return; }
      if (!inp.interactPress) return;
      var it = list[g.cursor];
      if (it.locked) { G.Sound.play("click"); return; }
      if (it.id === "ng") {
        // 会重置主线进度，按两次才算
        if (g.ngArm) { g.ngArm = false; W.NewPlus.start(g); return; }
        g.ngArm = true;
        return;
      }
      W.Modes.runpick.open(g, it);
    },
    draw: function (ctx, g) {
      var list = W.Run.list(g).concat(W.Run.extra(g)), wk = W.Rotate.week();
      fade(ctx, 0.6);
      panel(ctx, 320, 50, 640, 620);
      text(ctx, "灯座下的裂隙", 640, 96, "600 30px " + SERIF, HEAD, "center");
      text(ctx, "本周深根 · " + wk.name + "：" + wk.desc + (g.flags.act2_done && W.Rotate.anomalyOpen(g) ? "    今天首次奖励翻倍" : ""), 640, 128, "400 16px " + SANS, SOFT, "center");
      list.forEach(function (it, i) {
        var y = 172 + i * 56, on = i === g.cursor;
        W.Mouse.row(i, 350, y - 28, 600, 54);
        var art = W.ArtPack.img("challenge_" + (it.def.kind === "rift" ? "rift" : it.id));
        if (art) ctx.drawImage(art, 327, y - 26, 38, 38);
        text(ctx, (on ? "›  " : "") + it.def.name, 370, y, "600 22px " + SERIF, it.locked ? "#6e6450" : on ? LIT : "#c8b89a");
        text(ctx, it.locked ? it.def.lock || "先通关余烬回廊浅层" : g.ngArm && it.id === "ng" ? "再按一次确认：主线和名根重置，养成保留" : it.def.desc, 370, y + 24, "400 15px " + SANS, "#8a7c64");
        if (it.def.kind === "rift" && !it.locked) { W.Rift.grant(g); text(ctx, W.Rift.level(g) + " 层    烬钥 " + W.Rift.keys(g), 910, y, "400 16px " + SANS, SOFT, "right"); var rk = W.ArtPack.img("rift_key"); if (rk) ctx.drawImage(rk, 776, y - 20, 26, 26); }
        else if (it.def.kind === "deep" && g.flags.deep_best) text(ctx, "最深 " + g.flags.deep_best + " 层", 910, y, "400 16px " + SANS, SOFT, "right");
        else if (it.def.kind === "endless" && g.flags.arena_best) text(ctx, "最高 " + g.flags.arena_best + " 波", 910, y, "400 16px " + SANS, SOFT, "right");
        else if (g.flags["run_" + it.id]) text(ctx, "已通关", 910, y, "400 16px " + SANS, SOFT, "right");
      });
      backRow(ctx, g, 642, "离开", list.length);
    }
  };

  W.Modes.boon = {
    update: function (g) {
      g.menu(3, "left", "right");
      if (g.input.interactPress) W.Run.takeBoon(g, g.boonList[g.cursor]);
    },
    draw: function (ctx, g) {
      fade(ctx, 0.62);
      text(ctx, "选一份祝福", 640, 170, "600 34px " + SERIF, HEAD, "center");
      g.boonList.forEach(function (b, i) {
        var x = 200 + i * 300, on = i === g.cursor;
        W.Mouse.row(i, x, 230, 280, 240);
        panel(ctx, x, 230, 280, 240);
        if (on) {
          ctx.strokeStyle = LIT;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, 234, 272, 232);
        }
        text(ctx, b.name, x + 140, 310, "600 26px " + SERIF, on ? LIT : "#c8b89a", "center");
        text(ctx, b.desc, x + 140, 360, "400 17px " + SANS, on ? "#e8d6a8" : "#8a7c64", "center");
      });
      text(ctx, "选择后恢复 25% 生命", 640, 520, "400 16px " + SANS, SOFT, "center");
    }
  };

  W.Modes.runend = {
    update: function (g) { if (g.input.interactPress) W.Run.exit(g); },
    draw: function (ctx, g) {
      var r = g.result;
      fade(ctx, 0.72);
      text(ctx, r.duel ? (r.win ? "决斗胜利" : "决斗落败") : r.rift ? (r.win ? "烬渊通关" : "烬渊失败") : r.deep ? "深根结束" : r.endless ? "竞技场结束" : r.win ? "挑战完成" : "倒在裂隙里", 640, 270, "600 44px " + SERIF, r.win || r.endless ? LIT : "#c86a5a", "center");
      text(ctx, r.name + "    " + (r.duel ? "比分 " + r.me + " : " + r.them + "    累计胜场 " + r.wins : r.endless ? "撑过 " + r.floor + " 波" + (r.bosses ? "    击败 " + r.bosses + " 位首领" : "") + "    最高 " + Math.max(r.best, r.floor) : r.rift ? r.floor + " 层" + (r.rift.up ? "    钥匙升 " + r.rift.up + " 级" : "    钥匙未升级") + (r.rift.drops ? "    掉落 " + r.rift.drops + " 件" : "") : "到达第 " + r.floor + " 层"), 640, 326, "400 20px " + SERIF, "#c8b89a", "center");
      if (r.souls || r.wicks) text(ctx, "获得 " + [r.souls ? r.souls + " 龙魂" : "", r.wicks ? r.wicks + " 残芯" : ""].join("  ").trim(), 640, 368, "600 22px " + SERIF, "#e3b23c", "center");
      else if (r.capped) text(ctx, "今天的彩头已经领完了", 640, 368, "400 20px " + SERIF, SOFT, "center");
      if (r.anomaly) text(ctx, "今日首次，奖励翻倍", 640, 402, "400 18px " + SERIF, "#e3b23c", "center");
      text(ctx, K.key("interact") + " 返回", 640, 440, "400 18px " + SANS, SOFT, "center");
    }
  };

  var QUEST_PAGE = 7, QUEST_ROW = 54, QUEST_TOP = 214;
  var QUEST_ART = { kill: "kill", elite: "elite", run: "explore", wave: "wave", coop: "coop", pet: "pet", build: "build", read: "lore", name: "lore", duel: "wave" };

  // 光标走到窗口外才滚动，停在“返回”时列表留在最底部
  function questView(g, n) {
    var cur = Math.min(g.cursor, n - 1), top = g.questTop || 0;
    if (cur < top) top = cur;
    if (cur >= top + QUEST_PAGE) top = cur - QUEST_PAGE + 1;
    g.questTop = Math.max(0, Math.min(top, n - QUEST_PAGE));
    return g.questTop;
  }

  function questBar(ctx, top, n) {
    if (n <= QUEST_PAGE) return;
    var y = 200, h = QUEST_PAGE * QUEST_ROW - 14, bar = h * QUEST_PAGE / n;
    if (!K.skin(ctx, "scroll_track", 954, y, 24, h)) {
      ctx.fillStyle = "rgba(168,152,120,0.2)";
      ctx.fillRect(958, y, 4, h);
    }
    if (!K.skin(ctx, "scroll_thumb", 954, y + (h - bar) * top / (n - QUEST_PAGE), 24, bar)) {
      ctx.fillStyle = "#a89878";
      ctx.fillRect(958, y + (h - bar) * top / (n - QUEST_PAGE), 4, bar);
    }
  }

  W.Modes.quests = {
    update: function (g) {
      var Q = W.Quests, rows = Q.rows(g), inp = g.input;
      g.menu(rows.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === rows.length)) {
        g.mode = g.questBack || "play";
        g.cursor = 2;
        return;
      }
      if (!g.questBoard || !inp.interactPress) return;
      var id = rows[g.cursor];
      if (!Q.state(g, id)) Q.start(g, id);
      else if (Q.ready(g, id)) Q.turnIn(g, id);
    },
    draw: function (ctx, g) {
      var Q = W.Quests, rows = Q.rows(g);
      fade(ctx, 0.62);
      panel(ctx, 300, 110, 680, 500);
      text(ctx, g.questBoard ? "委托板" : "任务日志", 640, 160, "600 30px " + SERIF, HEAD, "center");
      if (!rows.length) text(ctx, "还没有接到任务。和崖上的人说说话。", 640, 300, "400 20px " + SERIF, SOFT, "center");
      var top = questView(g, rows.length);
      rows.slice(top, top + QUEST_PAGE).forEach(function (id, n) {
        var i = top + n, q = Q.LIST[id], s = Q.state(g, id), y = QUEST_TOP + n * QUEST_ROW, on = i === g.cursor;
        W.Mouse.row(i, 320, y - 28, 640, QUEST_ROW - 2);
        var tag = !s ? "可接取" : s.done ? "已完成" : Q.ready(g, id) ? (q.giver === "board" ? "可交付" : "回去找" + q.who) : s.n + " / " + q.goal.n;
        if (on) K.skin(ctx, "selection", 325, y - 27, 625, 49);
        var art = W.ArtPack.img("quest_" + (QUEST_ART[q.goal.ev] || "explore"));
        if (art) ctx.drawImage(art, 307, y - 22, 28, 28);
        text(ctx, (on ? "›  " : "") + q.title, 340, y, "600 21px " + SERIF, s && s.done ? "#6e6450" : on ? LIT : "#c8b89a");
        text(ctx, q.desc, 340, y + 22, "400 15px " + SANS, "#8a7c64");
        text(ctx, tag, 940, y, "400 16px " + SANS, Q.ready(g, id) ? "#e3b23c" : SOFT, "right");
      });
      questBar(ctx, top, rows.length);
      backRow(ctx, g, 590, "返回", rows.length);
    }
  };
})();
