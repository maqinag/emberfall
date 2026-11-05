/* 联机大厅：选角色、等队友、房主选挑战 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var LIT = "#ffd98a", SOFT = "#a89878", HEAD = "#efe2c4";

  function heroName(id) { return G.HEROES.filter(function (h) { return h.id === id; })[0].name; }

  // 烬渊要钥匙，客机没有房主的钥匙和进度，这一版只能单人打
  function coopRuns() {
    return Object.keys(W.TUNE.RUNS).filter(function (id) { return W.TUNE.RUNS[id].kind !== "rift"; });
  }

  W.Modes.netlobby = {
    // 联机是通关第一幕后的内容，入口只有营地的联机石
    open: function (g) {
      if (!g.flags.act1_done) return;
      W.Net.hero = g.player.id;
      g.mode = "netlobby";
      g.cursor = 0;
      W.Net.connect(g);
    },

    leave: function (g) {
      W.Net.close();
      g.mode = "play";
      g.cursor = 0;
    },

    update: function (g) {
      var N = W.Net, inp = g.input;
      if (inp.pausePress) { this.leave(g); return; }
      if (!N.lan) { if (inp.interactPress) this.leave(g); return; }
      if (N.role !== "host") return;
      var keys = coopRuns().concat("duel");
      g.menu(keys.length, "up", "down");
      if (!inp.interactPress || !N.peer) return;
      if (keys[g.cursor] === "deep" && !g.flags.act2_done) { g.toast = "先走完第二幕才能开深根"; g.toastT = 3; G.Sound.play("click"); return; }
      N.host(g, keys[g.cursor]);
    },

    draw: function (ctx, g) {
      var N = W.Net;
      fade(ctx, 0.68);
      panel(ctx, 300, 110, 680, 500);
      text(ctx, "同火石", 640, 162, "600 30px " + SERIF, HEAD, "center");
      if (!N.lan) {
        text(ctx, "石头是冷的。现在是单机启动，映不出别处的火。", 640, 280, "400 20px " + SERIF, "#c8b89a", "center");
        text(ctx, "请关闭游戏，双击“开始联机.bat”启动，再从这里进入。", 640, 322, "400 17px " + SANS, SOFT, "center");
        text(ctx, "朋友用浏览器打开窗口里的地址，通关第一章后到营地联机石加入。", 640, 352, "400 17px " + SANS, SOFT, "center");
        text(ctx, K.key("interact") + " 返回", 640, 560, "400 17px " + SANS, SOFT, "center");
        return;
      }
      var addr = N.ips.length ? "朋友在浏览器打开  http://" + N.ips[0] + ":" + N.port : "没有找到局域网地址，请检查网络连接";
      text(ctx, addr, 640, 196, "400 17px " + SANS, LIT, "center");
      var state = N.status === "full" ? "房间已满（最多 2 人）" : N.status === "failed" ? "连接失败，服务器可能已关闭" : N.status === "connecting" ? "连接中……"
        : N.peer ? "队友已加入：" + (N.peerHero ? heroName(N.peerHero) : "选择中") : "等待队友加入……";
      text(ctx, state, 640, 232, "600 19px " + SERIF, N.peer ? "#8ed0a0" : SOFT, "center");
      text(ctx, heroName(N.hero) + "  Lv." + g.player.level, 640, 280, "600 24px " + SERIF, HEAD, "center");
      text(ctx, "使用你的存档角色，龙魂、记录和任务都会保存", 640, 308, "400 15px " + SANS, "#8a7c64", "center");
      if (N.role === "host") {
        var R = W.TUNE.RUNS;
        coopRuns().map(function (id) { return R[id].name; }).concat("决斗 · 三局两胜").forEach(function (name, i) {
          var on = i === g.cursor;
          text(ctx, (on ? "›  " : "") + name, 640, 352 + i * 36, "600 21px " + SERIF, on ? LIT : "#b8a888", "center");
        });
        text(ctx, N.peer ? K.key("interact") + " 开始    Esc 离开" : "队友加入后才能开始    Esc 离开", 640, 574, "400 16px " + SANS, SOFT, "center");
      } else if (N.role) {
        text(ctx, "等待房主选择挑战……", 640, 410, "400 20px " + SERIF, "#c8b89a", "center");
        text(ctx, "Esc 离开", 640, 574, "400 16px " + SANS, SOFT, "center");
      }
    }
  };
})();
