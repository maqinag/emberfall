/* 天赋界面：三列六层，后两层左右二选一 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var TOP = 172, STEP = 56, H = 44, HALF = 116;

  function box(ctx, x, y, w, n, p, on) {
    var TL = W.Talents, has = p.talents.indexOf(n.id) >= 0, can = TL.can(p, n.id);
    ctx.fillStyle = has ? "rgba(227,178,60,0.22)" : "rgba(30,26,34,0.9)";
    ctx.fillRect(x, y, w, H);
    ctx.strokeStyle = on ? "#ffd98a" : has ? "#e3b23c" : can ? "#a89878" : "#3a3440";
    ctx.lineWidth = on ? 2.5 : 1;
    ctx.strokeRect(x, y, w, H);
    text(ctx, n.name, x + w / 2, y + 29, "600 18px " + SERIF, has ? "#ffd98a" : can ? "#efe2c4" : "#6e6450", "center");
  }

  function note(p, n) {
    var TL = W.Talents;
    if (p.talents.indexOf(n.id) >= 0) return "已学会";
    if (TL.can(p, n.id)) return K.key("interact") + " 学习";
    if (TL.taken(p, n.id)) return "同层已选另一项，重置后才能换";
    return TL.points(p) <= 0 ? "点数不足" : "需要先学上一层";
  }

  W.HUD.talents = function (ctx, g) {
    var p = g.player, TL = W.Talents, list = TL.branches(p.id), c = g.tcur, hover = null;
    fade(ctx, 0.72);
    panel(ctx, 150, 50, 980, 620);
    text(ctx, "天赋", 640, 92, "600 30px " + SERIF, "#efe2c4", "center");
    text(ctx, "可用点数 " + TL.points(p) + "    已学 " + p.talents.length + "    后两层二选一", 640, 120, "400 16px " + SANS, "#a89878", "center");
    list.forEach(function (b, ci) {
      var cx = 300 + ci * 340;
      text(ctx, b.name, cx, 156, "600 22px " + SERIF, ci === 2 ? "#ffb04a" : "#e8d6a8", "center");
      for (var r = 0; r < TL.ROWS; r++) {
        var y = TOP + r * STEP, row = TL.row(b, r);
        if (r < TL.ROWS - 1) {
          ctx.fillStyle = TL.rowDone(p, b, r + 1) ? "#e3b23c" : "#3a3440";
          ctx.fillRect(cx - 1, y + H, 2, STEP - H);
        }
        row.forEach(function (n, si) {
          var on = c.col === ci && c.row === r && (row.length < 2 || (c.side || 0) === si);
          if (row.length < 2) box(ctx, cx - 120, y, 240, n, p, on);
          else box(ctx, si ? cx + 4 : cx - 4 - HALF, y, HALF, n, p, on);
          if (on) hover = n;
        });
      }
    });
    if (hover) {
      text(ctx, hover.desc, 640, 526, "600 19px " + SERIF, "#e8d6a8", "center");
      text(ctx, note(p, hover), 640, 552, "400 15px " + SANS, "#a89878", "center");
    }
    [["重置（" + TL.RESET_COST + " 龙魂）", 0], ["返回", 1]].forEach(function (it) {
      var on = c.row === TL.ROWS && c.col === it[1];
      text(ctx, (on ? "›  " : "") + it[0], it[1] ? 760 : 520, 610, "600 19px " + SERIF, on ? "#ffd98a" : "#9a8c74", "center");
    });
    text(ctx, K.nav("up", "down") + "    Esc 返回", 640, 642, "400 13px " + SANS, "#6e6450", "center");
  };
})();
