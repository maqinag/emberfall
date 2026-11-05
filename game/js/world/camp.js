/* 篝火传送和灰商。两者都是菜单，界面在 hud.js */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  W.Camp = {
    // 点过的火才能传送
    fires: function (g) {
      var list = [];
      Object.keys(W.ROOMS).forEach(function (id) {
        W.ROOMS[id].objects.forEach(function (o) {
          if (o.kind === "fire" && g.flags["fire_" + o.id]) list.push({ room: id, name: W.ROOMS[id].name, at: [o.x, o.y] });
        });
      });
      return list;
    },

    // 打开时停在脚下的火上
    openTravel: function (g) {
      g.mode = "travel";
      g.cursor = Math.max(0, this.fires(g).map(function (f) { return f.room; }).indexOf(g.room.id));
    },

    travelMenu: function (g) {
      var list = this.fires(g), inp = g.input;
      if (inp.pausePress || !list.length) { g.mode = "rest"; g.cursor = 6; return; }
      g.menu(list.length, "up", "down");
      g.menu(list.length, "left", "right");
      if (!inp.interactPress) return;
      var to = list[g.cursor];
      if (!to) return;
      g.fire = { room: to.room, at: to.at };
      g.killed = {};
      g.enter(to.room, to.at);
      g.mode = "play";
      G.Sound.play("heal");
      g.writeSave();
    },

    stock: function (g) {
      return W.TUNE.SHOP.filter(function (s) { return !s.needs || g.flags[s.needs]; });
    },

    sold: function (g, item) { return !!g.flags["shop_" + item.id]; },

    buy: function (g, item) {
      var pl = g.player;
      if (this.sold(g, item) || pl.souls < item.cost) { G.Sound.play("click"); return false; }
      pl.souls -= item.cost;
      g.flags["shop_" + item.id] = true;
      g.toast = g.grant(item.gives);
      g.toastT = 4;
      G.Sound.play("coin");
      g.writeSave();
      return true;
    },

    shopMenu: function (g) {
      var list = this.stock(g), inp = g.input;
      g.menu(list.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === list.length)) { g.mode = "play"; return; }
      if (inp.interactPress) this.buy(g, list[g.cursor]);
    }
  };
})();
