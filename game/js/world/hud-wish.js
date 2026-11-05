/* 祈火界面。概率和保底直接写在上面 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function rows(g) {
    var c = W.TUNE.WISH, p = g.player, look = p.petLook ? c.looks[p.petLook].name : "默认";
    return [
      { label: "祈火一次", info: c.cost + " 灯油", go: function () { g.wishOut = W.Wish.draw(g, 1); } },
      { label: "祈火十次", info: c.tenCost + " 灯油，至少一件史诗", go: function () { g.wishOut = W.Wish.draw(g, 10); } },
      { label: "灯灵外观", info: look + "（拥有 " + Object.keys(p.looks).length + " / " + Object.keys(c.looks).length + "）", go: function () { W.Wish.nextLook(g); } },
      { label: "离开", info: "", go: function () { g.mode = "play"; } }
    ];
  }

  function results(ctx, g) {
    var T = W.TUNE.WISH.tiers;
    text(ctx, "灯火回应了你", 640, 170, "600 30px " + SERIF, "#efe2c4", "center");
    g.wishOut.forEach(function (r, i) {
      var col = i % 2, row = Math.floor(i / 2), one = g.wishOut.length === 1;
      var x = one ? 640 : 460 + col * 360, y = one ? 340 : 240 + row * 56;
      text(ctx, T[r.tier].name, x, y, "400 14px " + SANS, T[r.tier].col, "center");
      text(ctx, r.text, x, y + 24, "600 20px " + SERIF, T[r.tier].col, "center");
    });
    text(ctx, K.key("interact") + " 继续", 640, 560, "400 16px " + SANS, "#8a7c64", "center");
  }

  W.Modes.wish = {
    update: function (g) {
      var inp = g.input;
      if (g.wishOut) {
        if (inp.interactPress || inp.pausePress) g.wishOut = null;
        return;
      }
      var list = rows(g);
      g.menu(list.length, "up", "down");
      if (inp.pausePress) { g.mode = "play"; return; }
      if (inp.interactPress) list[g.cursor].go();
    },
    draw: function (ctx, g) {
      var p = g.player, c = W.TUNE.WISH;
      fade(ctx, 0.66);
      panel(ctx, 240, 110, 800, 500);
      if (g.wishOut) { results(ctx, g); return; }
      text(ctx, "祈火", 640, 160, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "灯油 " + p.oil + "    距保底传奇 " + (c.pity - p.wishN) + " 抽", 640, 194, "400 17px " + SANS, "#e3b23c", "center");
      text(ctx, c.tiers.map(function (t) { return t.name + " " + t.rate * 100 + "%"; }).join("    "), 640, 224, "400 15px " + SANS, "#a89878", "center");
      rows(g).forEach(function (r, i) {
        var y = 290 + i * 54, on = i === g.cursor;
        text(ctx, (on ? "›  " : "") + r.label, 340, y, "600 22px " + SERIF, on ? "#ffd98a" : "#c8b89a");
        text(ctx, r.info, 940, y, "400 16px " + SANS, "#a89878", "right");
      });
      text(ctx, "灯油来自今日委托、深根和首领。重复的大奖换成残料。不用真钱", 640, 530, "400 14px " + SANS, "#8a7c64", "center");
      text(ctx, K.nav("up", "down") + "    Esc 离开", 640, 572, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
