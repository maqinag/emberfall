/* 装备和符文界面。左右切页，装备页左边是穿着的，右边是背包 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var PAGE = 8, SLOT_NAME = { head: "头部", body: "身体", charm: "饰物" };

  function back(g) {
    g.mode = "rest";
    g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf("装备");
  }

  function col(it) { return W.TUNE.GEAR.rarity[it.rarity].col; }

  function statsAt(ctx, it, x, y) {
    var rows = W.Gear.lines(it);
    rows.forEach(function (l, i) { text(ctx, l, x, y + i * 20, "400 15px " + SANS, "#b8a888"); });
    if (it.legend) text(ctx, W.Legend.desc(it), x, y + rows.length * 20, "600 15px " + SANS, "#ff9a3a");
  }

  function gearPage(ctx, g) {
    var p = g.player, top = Math.max(0, g.cursor - PAGE + 1);
    W.Gear.SLOTS.forEach(function (s, i) {
      var it = p.gear[s], y = 190 + i * 128;
      text(ctx, SLOT_NAME[s], 200, y, "400 15px " + SANS, "#8a7c64");
      text(ctx, it ? it.name : "空", 200, y + 28, "600 21px " + SERIF, it ? col(it) : "#6e6450");
      if (it) statsAt(ctx, it, 200, y + 50);
    });
    if (!p.bag.length) text(ctx, "背包是空的。去打怪吧。", 520, 200, "400 19px " + SERIF, "#a89878");
    p.bag.slice(top, top + PAGE).forEach(function (it, i) {
      var y = 190 + i * 38, on = top + i === g.cursor;
      text(ctx, (on ? "›  " : "") + it.name, 520, y, "600 19px " + SERIF, on ? "#ffd98a" : col(it));
      text(ctx, SLOT_NAME[it.slot], 720, y, "400 14px " + SANS, "#8a7c64");
    });
    var cur = p.bag[g.cursor];
    if (cur) {
      text(ctx, cur.name, 800, 190, "600 20px " + SERIF, col(cur));
      statsAt(ctx, cur, 800, 216);
      text(ctx, "重铸要 " + W.Gear.forgeCost(cur) + " 残料", 800, 330, "400 15px " + SANS, p.dust >= W.Gear.forgeCost(cur) ? "#e8d6a8" : "#6e6450");
    }
    var b = g.cursor === p.bag.length;
    text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
    text(ctx, K.key("interact") + " 穿上    " + K.key("skill") + " 分解    " + K.key("skill2") + " 重铸    " + K.key("left") + " " + K.key("right") + " 切到符文", 640, 584, "400 14px " + SANS, "#6e6450", "center");
  }

  function runePage(ctx, g) {
    var p = g.player, R = W.Runes, ids = R.ids(), holes = R.sockets(p);
    text(ctx, p.wdef.name + " 的孔", 200, 190, "400 15px " + SANS, "#8a7c64");
    for (var i = 0; i < W.TUNE.RUNES.slots; i++) {
      var d = holes[i] && R.def(holes[i]);
      text(ctx, d ? d.name : "空孔", 200, 224 + i * 34, "600 20px " + SERIF, d ? d.col : "#6e6450");
    }
    text(ctx, "两颗不同元素的符文，攻击会交替打出两种状态，触发反应", 200, 320, "400 13px " + SANS, "#8a7c64");
    ids.forEach(function (id, n) {
      var r = R.def(id), y = 190 + n * 48, on = n === g.cursor, have = p.runes[id] || 0;
      text(ctx, (on ? "›  " : "") + r.name, 620, y, "600 20px " + SERIF, on ? "#ffd98a" : have ? r.col : "#6e6450");
      text(ctx, r.desc, 620, y + 20, "400 14px " + SANS, "#8a7c64");
      text(ctx, "× " + have, 1050, y, "400 16px " + SANS, "#a89878", "right");
    });
    var b = g.cursor === ids.length;
    text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
    text(ctx, K.key("interact") + " 镶嵌    " + K.key("skill") + " 取下全部    " + K.key("left") + " " + K.key("right") + " 切到装备", 640, 584, "400 14px " + SANS, "#6e6450", "center");
  }

  W.Modes.gear = {
    update: function (g) {
      var inp = g.input, p = g.player, rune = !!g.gearTab, n = rune ? W.Runes.ids().length : p.bag.length;
      g.menu(n + 1, "up", "down");
      if (inp.leftPress || inp.rightPress) { g.gearTab = !g.gearTab; g.cursor = 0; G.Sound.play("click"); return; }
      if (inp.pausePress || (inp.interactPress && g.cursor === n)) { back(g); return; }
      if (g.cursor >= n) return;
      if (rune) {
        if (inp.interactPress) W.Runes.insert(g, W.Runes.ids()[g.cursor]);
        if (inp.skillPress) W.Runes.clear(g);
        return;
      }
      if (inp.interactPress) W.Gear.equip(g, g.cursor);
      if (inp.skillPress) W.Gear.salvage(g, g.cursor);
      if (inp.skill2Press) W.Gear.forge(g, g.cursor);
    },
    draw: function (ctx, g) {
      var p = g.player;
      fade(ctx, 0.66);
      panel(ctx, 160, 100, 960, 510);
      text(ctx, g.gearTab ? "符文" : "装备", 640, 146, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "残料 " + p.dust + "    背包 " + p.bag.length + " / " + W.TUNE.GEAR.bag, 1090, 146, "400 15px " + SANS, "#a89878", "right");
      if (g.gearTab) runePage(ctx, g); else gearPage(ctx, g);
    }
  };
})();
