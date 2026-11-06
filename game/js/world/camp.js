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

    // 不传 page 就是全部。条件没满足的商品不出现
    stock: function (g, page) {
      return W.TUNE.SHOP.filter(function (s) { return (page === undefined || s.page === page) && (!s.needs || g.flags[s.needs]); });
    },

    // 改坏的存档里次数可能是负数或 NaN，一律当成合法的整数
    bought: function (g, item) {
      var n = Math.floor(Number(g.flags["shopN_" + item.id]));
      return n > 0 ? Math.min(n, W.TUNE.SHOP_MAX_BUYS) : 0;
    },

    price: function (g, item) {
      var T = W.TUNE, lv = Math.max(1, (g.player && g.player.level) || 1);
      var base = item.cost * (1 + T.SHOP_LEVEL * (lv - 1));
      return Math.max(1, Math.round(item.repeat ? base * Math.pow(item.grow || 1, this.bought(g, item)) : base));
    },

    sold: function (g, item) {
      if (!item.repeat) return !!g.flags["shop_" + item.id];
      return !!item.limit && this.bought(g, item) >= item.limit;
    },

    // 出裂隙回营地：补给和装备的涨价清零
    resetRun: function (g) {
      W.TUNE.SHOP.forEach(function (s) { if (s.reset) delete g.flags["shopN_" + s.id]; });
    },

    buy: function (g, item) {
      var pl = g.player, cost = this.price(g, item);
      if (this.sold(g, item) || pl.souls < cost) { G.Sound.play("click"); return false; }
      pl.souls -= cost;
      if (item.repeat) g.flags["shopN_" + item.id] = this.bought(g, item) + 1;
      else g.flags["shop_" + item.id] = true;
      g.toast = g.grant(item.gives);
      g.toastT = 4;
      G.Sound.play("coin");
      g.writeSave();
      return true;
    },

    turn: function (g, d) {
      var n = W.TUNE.SHOP_PAGES.length;
      g.shopPage = ((Math.floor(g.shopPage) || 0) + d + n) % n;
      g.cursor = 0;
      G.Sound.play("click");
    },

    shopMenu: function (g) {
      var n = W.TUNE.SHOP_PAGES.length, inp = g.input;
      g.shopPage = ((Math.floor(g.shopPage) || 0) + n) % n;
      var list = this.stock(g, g.shopPage);
      g.menu(list.length + 1, "up", "down");
      if (inp.leftPress || inp.rightPress) { this.turn(g, inp.rightPress ? 1 : -1); return; }
      if (inp.pausePress || (inp.interactPress && g.cursor === list.length)) { g.mode = "play"; return; }
      if (inp.interactPress) this.buy(g, list[g.cursor]);
    }
  };
})();
