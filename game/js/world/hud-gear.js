/* 装备和符文界面。左右切页，装备页左边是穿着的，右边是背包 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var PAGE = 8, SLOT_NAME = { head: "头部", body: "身体", hands: "手部", legs: "腿部", ring: "戒指", sigil: "武器铭刻", charm: "饰物" };

  var TABS = ["装备", "符文", "属性"];

  // 从外面打开的回到游戏，从篝火打开的回到菜单
  function back(g) {
    if (g.gearFrom === "play") { g.gearFrom = null; g.mode = "play"; return; }
    g.mode = "rest";
    g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf("装备");
  }

  function col(it) { return W.TUNE.GEAR.rarity[it.rarity].col; }

  // 返回下一行的 y，后面的内容接着排，不能写死位置
  function statsAt(ctx, it, x, y, brief) {
    var rows = W.Gear.lines(it);
    rows.forEach(function (l, i) { text(ctx, l, x, y + i * 20, "400 15px " + SANS, "#b8a888"); });
    if (it.legend) text(ctx, W.Legend.desc(it), x, y + rows.length * 20, "600 15px " + SANS, "#ff9a3a");
    var extra = it.legend ? 1 : 0, sets = it.set && !brief ? W.Sets.desc(it) : [];
    sets.forEach(function (l, i) { text(ctx, l, x, y + (rows.length + extra + i) * 20, "600 14px " + SANS, "#7ed08a"); });
    return y + (rows.length + extra + sets.length) * 20;
  }

  function gearPage(ctx, g) {
    var p = g.player, top = Math.max(0, g.cursor - PAGE + 1);
    W.Gear.SLOTS.forEach(function (s, i) {
      var it = p.gear[s], y = 186 + i * 46;
      text(ctx, SLOT_NAME[s], 200, y, "400 13px " + SANS, "#8a7c64");
      text(ctx, it ? it.name + "  " + (it.ipow || 1) : "空", 200, y + 22, "600 18px " + SERIF, it ? col(it) : "#6e6450");
    });
    if (!p.bag.length) text(ctx, "背包是空的。去打怪吧。", 440, 200, "400 19px " + SERIF, "#a89878");
    p.bag.slice(top, top + PAGE).forEach(function (it, i) {
      var y = 190 + i * 38, on = top + i === g.cursor;
      var cmp = W.Loot.compare(p, it);
      text(ctx, (on ? "›  " : "") + it.name, 440, y, "600 19px " + SERIF, on ? "#ffd98a" : col(it));
      text(ctx, SLOT_NAME[it.slot], 620, y, "400 14px " + SANS, "#8a7c64");
      text(ctx, cmp > 0 ? "▲" : cmp < 0 ? "▼" : "=", 720, y, "600 15px " + SANS, cmp > 0 ? "#7ed08a" : cmp < 0 ? "#e05a5a" : "#8a7c64");
    });
    var cur = p.bag[g.cursor];
    if (cur) {
      var worn = p.gear[cur.slot], line = W.Loot.enchantKey(cur, g.encLine);
      text(ctx, cur.name + "  强度 " + (cur.ipow || 1), 770, 190, "600 19px " + SERIF, col(cur));
      var dy = statsAt(ctx, cur, 770, 214);
      if (line) text(ctx, "附魔选中：" + W.TUNE.GEAR.stats[line].name + "  重铸 " + W.Gear.forgeCost(cur) + "  附魔 " + W.Loot.enchantCost(cur), 770, dy + 2, "400 13px " + SANS, "#e8d6a8");
      if (worn) {
        text(ctx, "穿着：" + worn.name + "  强度 " + (worn.ipow || 1), 770, dy + 30, "400 15px " + SANS, col(worn));
        statsAt(ctx, worn, 770, dy + 52, true);
      }
    }
    var b = g.cursor === p.bag.length;
    text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
    text(ctx, K.key("interact") + " 穿上    " + K.key("skill") + " 分解    " + K.key("skill2") + " 重铸    " + K.key("skill3") + " 选词缀    " + K.key("skill4") + " 附魔    " + K.key("ult") + " 分解粗制和精良    " + K.key("left") + " " + K.key("right") + " 切换页面", 640, 584, "400 14px " + SANS, "#6e6450", "center");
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
    text(ctx, K.key("interact") + " 镶嵌    " + K.key("skill") + " 取下全部    " + (W.Build.level(p, "runeforge") ? K.key("skill2") + " 3 换 1    " : "") + K.key("left") + " " + K.key("right") + " 切换页面", 640, 584, "400 14px " + SANS, "#6e6450", "center");
  }

  W.Modes.gear = {
    update: function (g) {
      var inp = g.input, p = g.player, tab = +g.gearTab || 0, rune = tab === 1, n = tab === 2 ? 0 : rune ? W.Runes.ids().length : p.bag.length;
      g.menu(n + 1, "up", "down");
      if (inp.leftPress || inp.rightPress) { g.gearTab = (tab + (inp.rightPress ? 1 : TABS.length - 1)) % TABS.length; g.cursor = 0; G.Sound.play("click"); return; }
      if (inp.pausePress || (inp.bagPress && g.gearFrom === "play") || (inp.interactPress && g.cursor === n)) { back(g); return; }
      if (g.cursor >= n) return;
      if (rune) {
        if (inp.interactPress) W.Runes.insert(g, W.Runes.ids()[g.cursor]);
        if (inp.skillPress) W.Runes.clear(g);
        if (inp.skill2Press) W.Runes.fuse(g, W.Runes.ids()[g.cursor]);
        return;
      }
      if (inp.interactPress) W.Gear.equip(g, g.cursor);
      if (inp.skillPress) W.Gear.salvage(g, g.cursor);
      if (inp.skill2Press) W.Gear.forge(g, g.cursor);
      if (inp.skill3Press) { g.encLine = (g.encLine || 0) + 1; G.Sound.play("click"); }
      if (inp.skill4Press) W.Loot.enchant(g, g.cursor, g.encLine);
      if (inp.ultPress) W.Loot.salvageBelow(g, 2);
    },
    draw: function (ctx, g) {
      var p = g.player;
      fade(ctx, 0.66);
      panel(ctx, 160, 100, 960, 510);
      var tab = +g.gearTab || 0;
      TABS.forEach(function (name, i) {
        text(ctx, name, 640 + (i - tab) * 110, 146, i === tab ? "600 30px " + SERIF : "400 18px " + SERIF, i === tab ? "#efe2c4" : "#6e6450", "center");
      });
      text(ctx, "残料 " + p.dust + "    背包 " + p.bag.length + " / " + W.TUNE.GEAR.bag, 1090, 146, "400 15px " + SANS, "#a89878", "right");
      if (tab === 2) W.Stats.draw(ctx, g); else if (tab === 1) runePage(ctx, g); else gearPage(ctx, g);
    }
  };
})();
