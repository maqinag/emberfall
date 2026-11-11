/* 底部中央操作栏：状态条和七格技能。图标现在是程序画的占位，正式图标由美术提供 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var SIZE = 48, GAP = 6, WIDE = 460, LEFT = 640 - WIDE / 2, TOP = 656;

  var actionImages = {};
  function actionImage(name) {
    var src = G.ACTION_BAR_ART && G.ACTION_BAR_ART[name];
    if (!src) return null;
    if (!actionImages[name]) { actionImages[name] = new Image(); actionImages[name].src = src; }
    var im = actionImages[name];
    return im.complete && im.naturalWidth > 0 ? im : null;
  }
  function K() { return W.HUD.kit; }

  // 一格的内容：name 是显示的字，on 是现在能不能用，held 是按键正按着
  function cell(ctx, x, c) {
    var k = K();
    ctx.save();
    ctx.fillStyle = "rgba(12,9,14,0.82)";
    ctx.fillRect(x, TOP, SIZE, SIZE);
    if (c.name) {
      // 底色压暗，按键和消耗的小字才看得清
      ctx.globalAlpha = c.on ? 0.34 : 0.14;
      ctx.fillStyle = c.col;
      ctx.fillRect(x + 3, TOP + 3, SIZE - 6, SIZE - 6);
      ctx.globalAlpha = c.on ? 1 : 0.42;
      var icon = (c.skillArt && actionImage(c.skillArt)) || (c.art && W.ArtPack.img(c.art));
      if (icon) ctx.drawImage(icon, x + 4, TOP + 4, SIZE - 8, SIZE - 8);
      else k.text(ctx, c.name, x + SIZE / 2, TOP + 32, "700 20px " + k.SERIF, "#fff4ce", "center");
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = c.held ? "#fff4ce" : c.on ? "#ffb04a" : "#5a4e44";
    ctx.lineWidth = c.held ? 3 : 1.5;
    ctx.strokeRect(x, TOP, SIZE, SIZE);
    k.text(ctx, c.key, x + 4, TOP + 13, "700 11px " + k.SANS, "#efe2c4");
    if (c.note !== undefined) k.text(ctx, String(c.note), x + SIZE - 4, TOP + SIZE - 4, "700 11px " + k.SANS, c.on ? "#ffd98a" : "#a89878", "right");
    ctx.restore();
  }

  function hue(p) { return W.CombatArt.palette(p.id).body; }

  W.ActionBar = {
    // 七格的数据，画和测试共用
    cells: function (g) {
      var p = g.player, k = K(), S = W.Skills, inp = g.input || {}, col = hue(p);
      var out = p.skills.map(function (id, i) {
        var d = id && S.def(p.id, id), key = S.SLOT_KEYS[i];
        return { skillArt: id ? "skill_" + id : null, key: k.key(key), held: !!inp[key], name: d ? d.name.slice(0, 1) : "", on: !!d && S.ready(p, i), note: d ? Math.round(S.cost(p, i)) : undefined, col: col };
      });
      var job = W.Classes.def(p);
      out.push({ key: k.key("ult"), held: !!inp.ult, name: job ? job.ult.name.slice(0, 1) : "", on: !!job && p.ember >= W.Classes.ultCost(p), note: job ? W.Classes.ultCost(p) : undefined, col: "#a8481c" });
      out.push({ key: k.key("flask"), held: !!inp.flask, name: "药", art: "flask", on: p.flasks > 0, note: p.flasks, col: "#8a2c2c" });
      var kit = p.kitSel && W.TUNE.HERBS.potions[p.kitSel];
      out.push({ key: k.key("item"), held: !!inp.item, name: kit ? kit.name.slice(0, 1) : "", on: !!kit && (p.kit[p.kitSel] || 0) > 0, note: kit ? p.kit[p.kitSel] || 0 : undefined, col: "#4e7e3a" });
      return out;
    },

    draw: function (ctx, g) {
      if (g.mode === "talk") return; // 对话框在同一块位置
      var p = g.player, k = K(), lv = p.wlevels[p.weaponId] || 0;
      var frameArt = actionImage("action_bar"), frameScale = (SIZE + GAP) / 78;
      if (frameArt) ctx.drawImage(frameArt, 640 - (7 * SIZE + 6 * GAP) / 2 + SIZE / 2 - 246 * frameScale, TOP + SIZE / 2 - 111 * frameScale, 960 * frameScale, 220 * frameScale);
      k.bar(ctx, LEFT, 612, WIDE, 14, p.hp, p.maxHp, "#c5333a", p.hpGhost);
      k.text(ctx, Math.ceil(p.hp) + " / " + p.maxHp, 640, 624, "700 12px " + k.SANS, "#fff4ce", "center");
      k.bar(ctx, LEFT, 630, WIDE, 7, p.stam, p.maxStam, "#4fa86a");
      k.bar(ctx, LEFT, 640, WIDE, 6, p.ember, 100, "#ff9a3a");
      k.bar(ctx, LEFT, 649, WIDE, 3, p.xp, W.Exp.need(p.level), "#6ab0f0");
      var frame = W.ArtPack.img("xp_bar");
      if (frame) ctx.drawImage(frame, LEFT - 4, 646, WIDE + 8, 9);
      var list = this.cells(g), span = list.length * SIZE + (list.length - 1) * GAP, x0 = 640 - span / 2;
      var names = ["skill", "skill2", "skill3", "skill4", "ult", "flask", "item"];
      list.forEach(function (c, i) {
        // 游戏中也能点：技能、终极、药瓶、快捷药
        W.Mouse.zone(x0 + i * (SIZE + GAP), TOP, SIZE, SIZE, { play: true, click: function (gg) { gg.input[names[i] + "Press"] = true; } });
        cell(ctx, x0 + i * (SIZE + GAP), c);
      });
      k.text(ctx, "Lv." + p.level + (p.pts ? "   可加 " + p.pts + " 点（" + k.key("bag") + "）" : ""), LEFT + WIDE + 14, 624, "600 15px " + k.SANS, p.pts ? "#ffd98a" : "#c8b89a");
      k.text(ctx, p.wdef.name + (lv ? " +" + lv : "") + (p.weapons.length > 1 ? "   " + k.key("swap") : ""), LEFT + WIDE + 14, 648, "600 15px " + k.SERIF, "#c8b89a");
    }
  };
})();
