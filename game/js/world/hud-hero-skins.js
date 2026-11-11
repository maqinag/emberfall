/* Character wardrobe: preview the real rig and equip only owned skins. */
(function () {
  "use strict";
  var G = window.G, W = G.World, K = W.HUD.kit;
  W.Modes.wardrobe = {
    update: function (g) {
      var p = g.player, skins = W.HeroSkins.list(p.id), count = skins.length + 2;
      g.menu(count, "up", "down");
      if (g.input.pausePress || g.input.interactPress && g.cursor === count - 1) { g.mode = "rest"; return; }
      if (!g.input.interactPress) return;
      if (g.cursor === 0) { W.HeroSkins.equip(g, null); return; }
      var d = skins[g.cursor - 1];
      if (!W.HeroSkins.owns(p, d.id)) {
        g.toast = "尚未获得「" + d.name + "」"; g.toastT = 2;
        G.Sound.play("click"); return;
      }
      W.HeroSkins.equip(g, d.id);
    },
    draw: function (ctx, g) {
      var U = W.UICraft;
      var p = g.player, skins = W.HeroSkins.list(p.id), count = skins.length + 2, preview = Object.create(p);
      preview.x = 320; preview.y = 550; preview.scale = 1.35; preview.flip = 1;
      preview.hitFlash = 0; preview.rollT = 0; preview.atkAnim = 0; preview.moving = false; preview.downed = false;
      var art = W.WishArt;
      if (!art || !art.drawWardrobeStage(ctx)) U.frame(ctx, g, "角色衣橱");
      else U.title(ctx, "角色衣橱", 640, 68, 28, null, "center");
      U.glow(ctx, 320, 425, 220, "rgba(191,137,73,.16)");
      G.Rig.draw(ctx, preview, g.time);
      U.section(ctx, "当前英雄 · " + p.def.name, 95, 194, 425);
      U.section(ctx, "已拥有的角色外观", 584, 194, 608);
      var rows = [{ id: null, name: "默认外观", rarity: "common" }].concat(skins);
      rows.forEach(function (d, i) {
        var y = 232 + i * 68, active = i === g.cursor, owned = d.id == null || W.HeroSkins.owns(p, d.id), equipped = (p.heroSkin || null) === d.id;
        U.box(ctx, 604, y, 570, 58, active, owned ? d.rarity === "legendary" ? "#ff9a3a" : d.rarity === "epic" ? "#c79bff" : null : null);
        if (art) art.drawWardrobeSlot(ctx, d.rarity, 610, y + 1, 56, 56);
        U.title(ctx, (active ? "›  " : "") + d.name, 680, y + 25, 17, equipped ? "#ffd98a" : owned ? "#d8c8a8" : "#756d60");
        if (art) {
          if (equipped) art.drawWardrobeMarker(ctx, "equipped", 621, y + 6, 34);
          else if (!owned) art.drawWardrobeMarker(ctx, "lock", 621, y + 6, 34);
          else if (g.newHeroSkinId === d.id) art.drawWardrobeMarker(ctx, "new", 621, y + 6, 34);
        }
        U.text(ctx, equipped ? "已装备" : owned ? d.rarity === "legendary" ? "传奇" : d.rarity === "epic" ? "史诗" : "可装备" : "未获得", 1142, y + 35, 12, equipped ? "#ffd98a" : owned ? "#a89878" : "#756d60", "right");
        if (active && d.id) preview.heroSkin = d.id;
      });
      var back = count - 1, by = 232 + rows.length * 68;
      U.title(ctx, (g.cursor === back ? "›  " : "") + "返回", 890, by + 30, 17, g.cursor === back ? "#ffd98a" : U.muted, "center");
      U.text(ctx, K.nav("up", "down") + "    " + K.key("interact") + " 装备    Esc 返回", 640, 659, 12, U.muted, "center");
    }
  };
})();
