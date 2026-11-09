/* 裂隙的开局方式：单人或联机匹配，以及匹配等待页 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var LIT = "#ffd98a", SOFT = "#a89878", HEAD = "#efe2c4";

  function backToList(g) { g.mode = "challenge"; g.cursor = g.pickCursor || 0; }

  // 决斗只能匹配，烬渊要钥匙只能单人
  W.Modes.runpick = {
    solo: function (it) { return it.id !== "duel"; },
    online: function (it) { return it.def.kind !== "rift"; },

    // 只有一种方式时不用选
    open: function (g, it) {
      g.pickCursor = g.cursor;
      if (!this.online(it)) { if (W.Run.start(g, it.id) !== false) g.mode = "play"; return; }
      g.pick = it;
      g.mode = "runpick";
      g.cursor = 0;
    },

    rows: function (g) {
      var rows = [];
      if (this.solo(g.pick)) rows.push({ id: "solo", name: "单人挑战" });
      rows.push({ id: "online", name: "联机匹配", off: !W.Net.lan });
      return rows;
    },

    update: function (g) {
      var rows = this.rows(g), inp = g.input;
      g.menu(rows.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === rows.length)) { backToList(g); return; }
      if (!inp.interactPress) return;
      var r = rows[g.cursor];
      if (r.off) { G.Sound.play("click"); return; }
      if (r.id === "online") { W.Net.queue(g, g.pick.id); return; }
      if (W.Run.start(g, g.pick.id) !== false) g.mode = "play";
    },

    draw: function (ctx, g) {
      var rows = this.rows(g);
      fade(ctx, 0.6);
      panel(ctx, 400, 190, 480, 340);
      text(ctx, g.pick.def.name, 640, 240, "600 30px " + SERIF, HEAD, "center");
      rows.forEach(function (r, i) {
        var y = 312 + i * 58, on = i === g.cursor;
        W.Mouse.row(i, 480, y - 32, 320, 46);
        text(ctx, (on ? "›  " : "") + r.name, 640, y, "600 23px " + SERIF, r.off ? "#6e6450" : on ? LIT : "#c8b89a", "center");
        if (r.off) text(ctx, "需要用联机方式启动", 640, y + 22, "400 14px " + SANS, "#8a7c64", "center");
      });
      var b = g.cursor === rows.length;
      text(ctx, (b ? "›  " : "") + "返回", 640, 480, "600 20px " + SERIF, b ? LIT : "#9a8c74", "center");
    }
  };

  W.Modes.queue = {
    update: function (g, dt) {
      var N = W.Net;
      N.waitT += dt || 0;
      if (g.input.pausePress) N.unqueue(g);
    },

    draw: function (ctx, g) {
      var N = W.Net, run = N.want, s = Math.floor(N.waitT), n = (N.queues && N.queues[run]) || 1;
      var name = run === "duel" ? "决斗" : run && W.TUNE.RUNS[run] ? W.TUNE.RUNS[run].name : "";
      fade(ctx, 0.66);
      panel(ctx, 400, 220, 480, 280);
      var avatar = W.ArtPack.img("avatar_" + g.player.id);
      if (avatar) ctx.drawImage(avatar, 425, 238, 64, 64);
      var peerAvatar = N.peer && N.peerHero && W.ArtPack.img("avatar_" + N.peerHero);
      if (peerAvatar) ctx.drawImage(peerAvatar, 791, 238, 64, 64);
      text(ctx, N.peer ? "找到队友" : "正在匹配", 640, 276, "600 30px " + SERIF, HEAD, "center");
      text(ctx, name, 640, 318, "400 20px " + SERIF, "#c8b89a", "center");
      text(ctx, Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60), 640, 372, "600 34px " + SERIF, LIT, "center");
      text(ctx, n + " 人在等这项挑战", 640, 412, "400 16px " + SANS, SOFT, "center");
      text(ctx, "Esc 取消", 640, 466, "400 15px " + SANS, "#6e6450", "center");
    }
  };
})();
