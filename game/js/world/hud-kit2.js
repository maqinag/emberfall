/* 界面共用件：窗口、按钮、页签、提示行、悬停提示。各页都用这一套，样式才统一 */
(function () {
  "use strict";

  var W = window.G.World, K = W.HUD.kit, text = K.text, SERIF = K.SERIF, SANS = K.SANS;
  var GOLD = "#e3b23c", LIT = "#ffd98a", DIM = "#9a8c74", MUTE = "#7e725c";

  // 窗口：面板、标题、标题下的分隔线，副标题可选
  K.window = function (ctx, title, x, y, w, h, sub) {
    K.panel(ctx, x, y, w, h);
    ctx.strokeStyle = "rgba(219,181,116,0.12)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
    text(ctx, title, x + w / 2, y + 46, "600 30px " + SERIF, "#efe2c4", "center");
    ctx.fillStyle = "rgba(138,106,62,0.6)";
    ctx.fillRect(x + 28, y + 62, w - 56, 1);
    if (sub) text(ctx, sub, x + w / 2, y + 88, "400 15px " + SANS, "#a89878", "center");
  };

  // 按钮：o = { click, hover, disabled, danger, on }。返回是否处于悬停，方便调用方换样式
  K.button = function (ctx, label, x, y, w, h, o) {
    o = o || {};
    if (!o.disabled && o.click) W.Mouse.zone(x, y, w, h, { click: o.click, hover: o.hover || function () {} });
    var hot = !o.disabled && W.Mouse.x >= 0 && W.Mouse.inside({ x: x, y: y, w: w, h: h }, W.Mouse.x, W.Mouse.y);
    ctx.fillStyle = o.disabled ? "rgba(16,12,18,0.4)" : o.on || hot ? "rgba(70,50,28,0.92)" : "rgba(16,12,18,0.85)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = o.disabled ? "#4a3e34" : o.danger ? "#e05a4a" : o.on || hot ? "#d1a25b" : "#8a6a3e";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    text(ctx, label, x + w / 2, y + h / 2 + 5, "600 14px " + SERIF, o.disabled ? "#6e6450" : o.danger ? "#ff9a8a" : "#e7d5ae", "center");
    return hot;
  };

  // 页签。w 是单个页签宽度
  K.tabs = function (ctx, names, active, x, y, onPick, w) {
    w = w || 92;
    names.forEach(function (n, i) {
      var tx = x + i * (w + 6), on = i === active;
      if (onPick) W.Mouse.zone(tx, y, w, 28, { click: function (g) { onPick(g, i); }, hover: function () {} });
      ctx.fillStyle = on ? "rgba(90,64,34,0.92)" : "rgba(16,12,18,0.7)";
      ctx.fillRect(tx, y, w, 28);
      ctx.strokeStyle = on ? "#c8a060" : "#5a4a3a";
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 0.5, y + 0.5, w - 1, 27);
      text(ctx, n, tx + w / 2, y + 19, "600 15px " + SERIF, on ? LIT : DIM, "center");
    });
  };

  // 底部提示行，每页都放同一个位置
  K.hint = function (ctx, s, y, x) {
    text(ctx, s, x === undefined ? 640 : x, y || 690, "400 13px " + SANS, MUTE, "center");
  };

  // 一行菜单：选中时有底色条和金色字，右边可放数值
  K.menuRow = function (ctx, label, x, y, w, h, on, val) {
    if (on) {
      if (!K.skin(ctx, "selection", x, y, w, h)) { ctx.fillStyle = "rgba(120,86,40,0.28)"; ctx.fillRect(x, y, w, h); }
      ctx.fillStyle = GOLD; ctx.fillRect(x, y, 3, h);
    }
    text(ctx, label, x + 20, y + h / 2 + 7, "600 21px " + SERIF, on ? LIT : "#b8a888");
    if (val) text(ctx, val, x + w - 16, y + h / 2 + 6, "400 16px " + SANS, on ? "#e8d6a8" : "#8a7c64", "right");
  };

  // 悬停提示：lines[0] 是标题，col 是标题颜色。自动避开屏幕边缘
  K.tooltip = function (ctx, x, y, lines, col) {
    ctx.font = "400 14px " + SANS;
    var w = 0;
    lines.forEach(function (l, i) { ctx.font = (i ? "400 14px " : "600 16px ") + (i ? SANS : SERIF); w = Math.max(w, ctx.measureText(l).width); });
    w += 24;
    var h = lines.length * 22 + 14, tx = Math.min(x + 16, 1272 - w), ty = Math.min(y + 16, 712 - h);
    ctx.fillStyle = "rgba(8,6,12,0.95)"; ctx.fillRect(tx, ty, w, h);
    ctx.strokeStyle = col || "#8a6a3e"; ctx.lineWidth = 1; ctx.strokeRect(tx + 0.5, ty + 0.5, w - 1, h - 1);
    lines.forEach(function (l, i) { text(ctx, l, tx + 12, ty + 24 + i * 22, i ? "400 14px " + SANS : "600 16px " + SERIF, i ? "#c8b89a" : col || "#efe2c4"); });
  };
})();
