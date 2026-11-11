/* 装备界面的「宝石」页：左边是穿着的装备和孔位，右边是宝石库存。
   键盘：上下选宝石，确认镶嵌，Q 合成，U 摘下选中装备的最后一颗，O 换装备 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit, U;
  var NAMES = { head: "头部", body: "身体", hands: "手部", legs: "腿部", ring: "戒指", sigil: "武器铭刻", charm: "饰物" };
  var ROWS = 11;

  // 库存里有的宝石，按颜色、品阶排好
  function stacks(p) {
    var out = [];
    Object.keys(W.TUNE.GEMS.list).forEach(function (c) {
      for (var t = 1; t <= W.TUNE.GEMS.tiers.length; t++) { var id = W.Gems.id(c, t); if (W.Gems.have(p, id) > 0) out.push(id); }
    });
    return out;
  }

  function slot(g) { return W.Gear.SLOTS[((Math.floor(g.gemSlot) || 0) + W.Gear.SLOTS.length) % W.Gear.SLOTS.length]; }

  function pip(ctx, x, y, size, id) {
    if (size >= 18 && W.GemArt && id && W.GemArt.draw(ctx, W.GemArt.idKey(id), x, y, size)) return;
    ctx.fillStyle = id ? W.Gems.col(id) : "rgba(10,8,12,0.8)";
    ctx.strokeStyle = id ? "#f4e4c0" : "#6a5034";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - size / 2); ctx.lineTo(x + size / 2, y); ctx.lineTo(x, y + size / 2); ctx.lineTo(x - size / 2, y); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  W.GemUI = {
    pip: pip,
    stacks: stacks,
    count: function (g) { return stacks(g.player).length; },

    update: function (g) {
      var inp = g.input, p = g.player, list = stacks(p), id = list[g.cursor];
      if (inp.skill3Press) { g.gemSlot = ((Math.floor(g.gemSlot) || 0) + 1) % W.Gear.SLOTS.length; G.Sound.play("click"); }
      if (inp.skill2Press) { var it = p.gear[slot(g)]; if (it) W.Gems.unsocket(g, slot(g), W.Gems.on(it).length - 1); }
      if (!id) return;
      if (inp.interactPress) W.Gems.socket(g, slot(g), id);
      if (inp.skillPress) W.Gems.fuse(g, id);
    },

    draw: function (ctx, g) {
      U = W.UICraft;
      var p = g.player, A = W.ItemArt, list = stacks(p), cur = list[g.cursor], sl = slot(g), tip = null;
      U.section(ctx, "已穿装备", 76, 151, 420);
      U.section(ctx, "宝石库存", 520, 151, 684);
      W.Gear.SLOTS.forEach(function (s, i) {
        var it = p.gear[s], y = 178 + i * 58, on = s === sl, n = W.Gems.holes(it), gems = W.Gems.on(it), col = it ? W.TUNE.GEAR.rarity[it.rarity].col : null;
        W.Mouse.zone(78, y, 210, 51, { click: function (gg) { gg.gemSlot = i; G.Sound.play("click"); }, hover: function () {} });
        U.box(ctx, 78, y, 210, 51, on, on ? "#f2cc83" : col);
        U.icon(ctx, it ? A.key(it) : s, 104, y + 25, 43, col);
        U.text(ctx, NAMES[s], 132, y + 18, 10, U.muted);
        U.wrap(ctx, it ? it.name : "空", 132, y + 39, 150, 13, it ? col : U.muted, 1);
        // 孔位：点已镶的宝石摘下，要花残料
        for (var j = 0; j < n; j++) {
          var px = 316 + j * 56, id = gems[j];
          var overSocket = W.Mouse.x >= px - 16 && W.Mouse.x <= px + 16 && W.Mouse.y >= y + 9 && W.Mouse.y <= y + 41;
          if (W.GemArt) W.GemArt.draw(ctx, W.GemArt.socketKey(overSocket ? "hover" : id ? "filled" : "empty"), px, y + 25, 34);
          pip(ctx, px, y + 25, 26, id);
          if (id) {
            (function (jj, gid, cx) {
              W.Mouse.zone(cx - 16, y + 9, 32, 32, { click: function (gg) { W.Gems.unsocket(gg, s, jj); }, hover: function () {} });
              if (W.Mouse.x >= cx - 16 && W.Mouse.x <= cx + 16 && W.Mouse.y >= y + 9 && W.Mouse.y <= y + 41) tip = [W.Gems.name(gid), W.Gems.desc(gid), "点击摘下，花 " + W.Gems.cost(gid) + " 残料"];
            })(j, id, px);
          }
        }
        if (!n) U.text(ctx, it ? "没有孔" : "", 316, y + 30, 11, U.muted);
      });

      if (!list.length) U.text(ctx, "还没有宝石。精英和首领会掉落，灰商也有宝石袋。", 862, 330, 16, U.muted, "center");
      var start = Math.max(0, g.cursor - (ROWS - 1));
      list.slice(start, start + ROWS).forEach(function (id, j) {
        var i = start + j, y = 177 + j * 40, on = i === g.cursor;
        W.Mouse.row(i, 520, y, 684, 36);
        U.box(ctx, 520, y, 684, 36, on);
        pip(ctx, 548, y + 18, 20, id);
        U.title(ctx, (on ? "›  " : "") + W.Gems.name(id), 576, y + 24, 16, on ? "#ffd98a" : W.Gems.col(id));
        U.text(ctx, W.Gems.desc(id), 760, y + 23, 13, U.muted);
        U.text(ctx, "× " + W.Gems.have(p, id), 1180, y + 23, 14, "#d6c3a2", "right");
      });

      // 操作特效与库存/装备状态同步；结束后自然消失。
      var fx = g.gemFx, elapsed = fx ? (g.time || 0) - fx.started : 99;
      if (fx && elapsed >= 0 && elapsed < (fx.kind === "socket" ? .40 : .56)) {
        var fi = W.GemArt.frameIndex(fx.kind, elapsed), fxX = 862, fxY = 390;
        if (fx.kind === "socket") {
          var si = W.Gear.SLOTS.indexOf(fx.slot);
          if (si >= 0) { fxX = 316 + Math.max(0, fx.index || 0) * 56; fxY = 178 + si * 58 + 25; }
        } else {
          var fxRow = list.indexOf(fx.resultId || fx.id);
          if (fxRow >= start && fxRow < start + ROWS) { fxX = 548; fxY = 177 + (fxRow - start) * 40 + 18; }
        }
        W.GemArt.drawFrame(ctx, fx.kind, fi, fxX, fxY, 72);
      } else if (fx) g.gemFx = null;

      var it = p.gear[sl], free = it ? W.Gems.holes(it) - W.Gems.on(it).length : 0, d = cur && W.Gems.parse(cur);
      var canFuse = !!cur && d.tier < W.TUNE.GEMS.tiers.length && W.Gems.have(p, cur) >= W.TUNE.GEMS.fuse;
      K.button(ctx, "镶嵌", 520, 632, 106, 26, { click: function (gg) { if (cur) W.Gems.socket(gg, sl, cur); }, disabled: !cur || free < 1 });
      K.button(ctx, "合成 " + W.TUNE.GEMS.fuse + " 换 1", 634, 632, 140, 26, { click: function (gg) { W.Gems.fuse(gg, cur); }, disabled: !canFuse });
      var back = g.cursor === list.length;
      U.title(ctx, (back ? "›  " : "") + "返回", 292, 625, 17, back ? "#ffd98a" : U.muted, "center");
      U.text(ctx, it ? NAMES[sl] + "：" + free + " 个空孔" : NAMES[sl] + " 没有穿装备", 800, 649, 13, U.muted, "left");
      K.hint(ctx, "点装备选中，点宝石再点镶嵌    " + K.key("interact") + " 镶嵌  " + K.key("skill") + " 合成  " + K.key("skill2") + " 摘下  " + K.key("skill3") + " 换装备", 676);
      if (tip) K.tooltip(ctx, W.Mouse.x, W.Mouse.y, tip, "#e3b23c");
    }
  };
})();
