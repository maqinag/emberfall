/* 灰商的界面：三页，左右键或点页签切换。价格含等级系数和连买涨价 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  W.ShopUI = {
    draw: function (ctx, g) {
      var C = W.Camp, T = W.TUNE, souls = g.player.souls, page = ((Math.floor(g.shopPage) || 0) + T.SHOP_PAGES.length) % T.SHOP_PAGES.length;
      var list = C.stock(g, page);
      fade(ctx, 0.6);
      panel(ctx, 340, 120, 600, 480);
      text(ctx, "灰商", 640, 168, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "“别问货从哪来。死人不收账。”    现有 " + souls + " 龙魂", 640, 198, "400 16px " + SANS, "#a89878", "center");
      T.SHOP_PAGES.forEach(function (name, i) {
        var x = 400 + i * 160, on = i === page;
        W.Mouse.zone(x, 214, 150, 30, { click: function () { if (i !== page) { g.shopPage = i; g.cursor = 0; G.Sound.play("click"); } } });
        ctx.fillStyle = on ? "rgba(90,64,34,0.9)" : "rgba(16,12,18,0.7)"; ctx.fillRect(x, 214, 150, 30);
        ctx.strokeStyle = on ? "#c8a060" : "#5a4a3a"; ctx.lineWidth = 1; ctx.strokeRect(x, 214, 150, 30);
        text(ctx, name, x + 75, 235, "600 16px " + SERIF, on ? "#ffd98a" : "#9a8c74", "center");
      });
      list.forEach(function (it, i) {
        var y = 280 + i * 48, on = i === g.cursor, sold = C.sold(g, it), cost = C.price(g, it), poor = !sold && souls < cost;
        W.Mouse.row(i, 370, y - 26, 540, 48);
        if (on) { K.skin(ctx, "selection", 362, y - 28, 556, 46); ctx.fillStyle = "#c8a060"; ctx.fillRect(362, y - 28, 3, 46); }
        text(ctx, (on ? "›  " : "") + it.name, 390, y, "600 20px " + SERIF, sold ? "#6e6450" : on ? "#ffd98a" : "#c8b89a");
        text(ctx, it.desc, 390, y + 20, "400 14px " + SANS, "#8a7c64");
        text(ctx, sold ? (it.repeat ? "本轮售罄" : "已售") : cost + " 龙魂", 890, y, "600 18px " + SANS, sold ? "#6e6450" : poor ? "#a8584a" : "#e3b23c", "right");
      });
      var back = g.cursor === list.length;
      text(ctx, (back ? "›  " : "") + "离开", 640, 572, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, "← → 换页    补给和装备每次出裂隙后涨价清零", 640, 590, "400 13px " + SANS, "#6e6450", "center");
    }
  };
})();
