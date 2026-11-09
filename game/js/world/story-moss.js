/* 第二幕剧情：对白、名根抉择、尾声。名根是这一幕的核心选择：记下名字，或把它喂给树换力量 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  W.NAMES.sporemother = "孢母";
  W.NAMES.oldtree = "苔甲老树精";
  W.NAMES.lightqueen = "噬光虫后";
  W.NAMES.forestking = "林中古王";

  Object.assign(W.TALK, {
    sporemother_pre: { lines: [["sporemother", "嘘……她们都睡着了。你身上的火，会吵醒她们。"]] },
    sporemother_dead: { lines: [["sporemother", "雾散了……孩子们要冷了……"]] },
    oldtree_pre: { lines: [["oldtree", "我……站在这里……比城……更久。城……是从我脚下……长出去的。"]] },
    oldtree_dead: { lines: [["oldtree", "去吧。根会记得……你踩过这里。"]] },
    lightqueen_pre: { lines: [["lightqueen", "（虫群拧成一张脸，用几百个声音说）光。给我。把光给我。"]] },
    lightqueen_dead: { lines: [["lightqueen", "（虫群散开，留下一点很轻的声音）……好暗。"]] },
    forestking_pre: {
      lines: [["forestking", {
        vanguard: "你替他守过门。那时候，你的名字还在册子上。",
        ranger: "你在找的那个名字，在我的第三条根里。你敢挖吗？",
        mage: "偷火的孩子。你烧掉的每一页，都落在了我这里。"
      }]]
    },
    forestking_rage: { lines: [["forestking", "我吃下这些名字，是为了不让它们消失！你们谁替我记？"]] },
    forestking_dead: { lines: [["forestking", "火往下烧……下面是熔窟。去看看火吃的是什么。"]] },
    atai_root: {
      lines: [["atai", "你把名字喂给了树。根吃得很饱。"], ["atai", "城里的人，今晚又少记起几个邻居。"], ["atai", "别看我。这路是你选的。"]],
      after: { flag: "names_kept", lines: [["atai", "你手里攥着那么多名字。不沉吗？"], ["atai", "闻秋的册子，今晚能厚一点了。"], ["atai", "火又暗了一分。可是有人想起了自己的邻居。"]] }
    },
    moss_home: {
      lines: [["wenqiu", "你回来了。册子的页数，这几天没再少。"], ["wenqiu", "底下还有一层火。崖心在往下烧，路要等它烧穿。"]]
    },
    stele_root: { lines: [["stele", "（根上的刻痕一直往下，像是有人在黑暗里数数。）"]] }
  });

  W.TALK.wenqiu_camp.after = { flag: "names_kept", lines: [["wenqiu", "这些名字我一个个誊上去了。有的人，我年轻时还见过。"], ["wenqiu", "谢谢。我不常说这两个字。"]] };

  var LIST = {
    hall: { name: "樊青", line: "城南打铁的。欠了三文酒钱，至今没还。" },
    nursery: { name: "柳七娘", line: "会唱一支没人记得词的歌，唱到一半总笑。" },
    cache_w: { name: "阿满", line: "七岁，掉了一颗门牙，说好了明天给人看。" },
    cache_h: { name: "老郑", line: "守了四十年城门，只记得每个人回家的时辰。" },
    cache_s: { name: "沈既明", line: "写信给一个不在的人。信都在这里，没有寄出。" }
  };

  W.Names = {
    LIST: LIST,

    count: function (g, how) {
      return Object.keys(LIST).filter(function (id) { return g.flags["name_" + id] === how; }).length;
    },

    open: function (g, id) {
      g.nameId = id;
      g.mode = "rootname";
      g.cursor = 0;
    },

    choose: function (g, id, keep) {
      var N = W.TUNE.NAMES, p = g.player;
      if (g.flags["name_" + id]) return;
      g.flags["name_" + id] = keep ? "kept" : "fed";
      if (keep) {
        W.Roster.note("names", id);
        p.souls += N.keptSouls;
        g.toast = "你记下了「" + LIST[id].name + "」";
      } else {
        p.bonusPts++;
        g.toast = "根吞下了这个名字。获得 1 点天赋";
      }
      g.toastT = 4;
      g.flags.names_kept = this.count(g, "kept") >= N.keptEnding;
      W.Quests.event(g, "name", id, 1);
      G.Sound.play(keep ? "coin" : "level");
      g.writeSave();
    },

    // 第二幕走完：回营地
    finish: function (g) {
      if (!g.flags.act2_oil) { g.flags.act2_oil = true; g.player.oil += W.TUNE.WISH.oil.act2; }
      g.flags.act2_done = true;
      g.player.refill();
      g.killed = {};
      g.fire = { room: "camp", at: [10, 12] };
      g.enter("camp", [10, 12]);
      g.mode = "play";
      g.say("moss_home");
      g.writeSave();
    },

    art: function (ctx, g, o, t) {
      var x = o.x * T, y = o.y * T, done = g.flags["name_" + o.id];
      if (W.TerrainArt && W.TerrainArt.draw(ctx, done ? "nameroot_done" : "nameroot_active", x - 64, y - 96, 128, 96)) {
        if (!done) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.5;
          W.TerrainArt.draw(ctx, "glow_0" + (Math.floor(t * 6) % 6 + 1), x - 30, y - 73, 60, 60); ctx.restore(); }
        return;
      }
      ctx.strokeStyle = done === "fed" ? "#3a3020" : "#6a5a38";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x - 22, y);
      ctx.bezierCurveTo(x - 30, y - 50, x + 26, y - 50, x + 6, y - 96);
      ctx.stroke();
      if (done) return;
      ctx.fillStyle = "rgba(255,226,150," + (0.6 + Math.sin(t * 3) * 0.3) + ")";
      for (var i = 0; i < 4; i++) ctx.fillRect(x - 12 + i * 6, y - 26 - i * 17, 5, 9);
    }
  };

  W.Modes.rootname = {
    update: function (g) {
      var inp = g.input;
      g.menu(2, "up", "down");
      if (inp.pausePress) { g.mode = "play"; return; }
      if (inp.interactPress) { W.Names.choose(g, g.nameId, g.cursor === 0); g.mode = "play"; }
    },
    draw: function (ctx, g) {
      var n = LIST[g.nameId];
      fade(ctx, 0.66);
      panel(ctx, 320, 190, 640, 340);
      text(ctx, "根里有一个名字", 640, 240, "400 18px " + SANS, "#a89878", "center");
      text(ctx, n.name, 640, 300, "600 40px " + SERIF, "#efe2c4", "center");
      text(ctx, n.line, 640, 346, "400 19px " + SERIF, "#c8b89a", "center");
      [["记下它，带回闻秋的册子", "得到少量龙魂"], ["喂给树", "得到 1 点天赋，这个名字就没有了"]].forEach(function (c, i) {
        var on = g.cursor === i, y = 410 + i * 50;
        text(ctx, (on ? "›  " : "") + c[0], 640, y, "600 20px " + SERIF, on ? "#ffd98a" : "#9a8c74", "center");
        text(ctx, c[1], 640, y + 20, "400 13px " + SANS, "#8a7c64", "center");
      });
    }
  };
})();
