/* 暂停、选人、篝火、设置四页。用 hud-kit2 的共用件，样式和灰商、装备一致 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, key = K.key, SERIF = K.SERIF, SANS = K.SANS;

  var REST_DESC = {
    "天赋": "在蛛网里选择路线，学满之后可以精进", "武器": "切换和强化武器", "遗物": "佩戴遗物，改变打法",
    "传送": "去已经点燃的篝火", "技能": "把技能装进四个技能槽", "起身": "回到世界里", "装备": "穿戴、重铸、附魔，镶宝石",
    "炼药": "调配增益药", "强健生命": "花属性点提高最大生命", "磨砺力量": "花属性点提高攻击", "锤炼耐力": "花属性点提高耐力上限", "进阶": "转到另一条职业路线", "余火": "用余火换永久的好处", "焚度": "调整难度，越高掉得越好"
  };

  W.HUD.pause = function (ctx, g) {
    K.fade(ctx, 0.62);
    K.window(ctx, "暂停", 70, 90, 380, 360);
    ["继续", "设置", "任务日志", "名册", g.run ? "放弃挑战" : "回到标题"].forEach(function (it, i) {
      var y = 168 + i * 54, on = i === g.cursor;
      W.Mouse.row(i, 90, y, 340, 48);
      K.menuRow(ctx, (on ? "›  " : "") + it, 90, y, 340, 48, on);
    });
    K.window(ctx, "操作", 480, 90, 730, 360);
    var groups = [
      ["移动", [[key("left") + " " + key("right"), "移动"], [key("jump"), "跳跃，空中再按二段跳"], [key("dodge"), "闪避，贴身闪过敌招是完美闪避"]]],
      ["战斗", [[key("attack"), "攻击，按住蓄力"], [key("special"), "格挡 / 专属动作"], [key("up") + " + " + key("attack"), "挑空"], ["闪避后 " + key("attack"), "突进"], ["空中 " + key("down"), "下劈"]]],
      ["界面", [[[key("skill"), key("skill2"), key("skill3"), key("skill4")].join(" "), "技能"], [key("ult"), "终极"], [key("flask") + " / " + key("item"), "喝药 / 快捷药"], [key("bag") + " " + key("map"), "背包 地图"], [key("chat") + " " + key("swap"), "聊天 换武器"]]]
    ];
    groups.forEach(function (gr, c) {
      var x = 508 + c * 232;
      text(ctx, gr[0], x, 186, "600 19px " + SERIF, "#e3b23c");
      gr[1].forEach(function (r, i) {
        text(ctx, r[0], x, 222 + i * 44, "600 15px " + SANS, "#e8d6a8");
        text(ctx, r[1], x, 242 + i * 44, "400 13px " + SANS, "#8a7c64");
      });
    });
    if (g.player) W.Goals.draw(ctx, g, 500);
    K.hint(ctx, nav2("up", "down") + "    Esc 继续", 436, 260);
    text(ctx, W.Cloud.label(), 1250, 700, "400 13px " + SANS, "#6e6450", "right");
  };

  function nav2(a, b) { return key(a) + " " + key(b) + " 选择    " + key("interact") + " 确认"; }

  W.HUD.select = function (ctx, g) {
    K.fade(ctx, 1);
    text(ctx, "谁走进这座城？", 640, 92, "600 36px " + SERIF, "#efe2c4", "center");
    G.HEROES.forEach(function (h, i) {
      var x = 110 + i * 370, on = i === g.cursor, c = W.CLASS[h.id], slot = W.Slots.info(h.id);
      W.Mouse.row(i, x, 130, 320, 480);
      K.panel(ctx, x, 130, 320, 480);
      K.art(ctx, "select_card", x, 130, 320, 480);
      if (on) { ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 2; ctx.strokeRect(x, 130, 320, 480); }
      if (g.portraits[h.id]) ctx.drawImage(g.portraits[h.id], x + 64, 148, 192, 192);
      text(ctx, h.name + " · " + h.cls, x + 160, 372, "600 26px " + SERIF, on ? "#ffd98a" : "#efe2c4", "center");
      text(ctx, slot ? "Lv." + (slot.level || 1) + "  继续这份存档" : "新的旅程", x + 160, 398, "600 15px " + SANS, slot ? "#e3b23c" : "#a89878", "center");
      ctx.font = "400 16px " + SERIF; ctx.fillStyle = "#b8a888"; ctx.textAlign = "left";
      var line = "", y = 430;
      Array.from(h.blurb).forEach(function (ch) { if (ctx.measureText(line + ch).width > 264) { ctx.fillText(line, x + 28, y); line = ""; y += 24; } line += ch; });
      ctx.fillText(line, x + 28, y);
      // 三项属性画成条，和另外两位比一眼能看出差别
      [["生命", c.hp, 210], ["攻击", c.atk, 30], ["耐力", c.stam, 120]].forEach(function (r, j) {
        var by = 504 + j * 28;
        text(ctx, r[0], x + 28, by + 4, "400 14px " + SANS, "#a89878");
        K.bar(ctx, x + 76, by - 8, 170, 8, r[1], r[2], j === 0 ? "#b8443a" : j === 1 ? "#d89a3a" : "#4aa080");
        text(ctx, String(r[1]), x + 292, by + 4, "600 14px " + SANS, "#e8d6a8", "right");
      });
      if (on && slot) text(ctx, g.selArm === h.id ? "再按一次 " + key("skill") + " 重新开始（旧档留备份）" : key("skill") + " 重新开始", x + 160, 596, "400 13px " + SANS, g.selArm === h.id ? "#e05a4a" : "#6e6450", "center");
    });
    K.hint(ctx, nav2("left", "right") + "    Esc 返回", 664);
  };

  W.HUD.rest = function (ctx, g) {
    var p = g.player, items = g.restItems, rowH = Math.min(44, 440 / items.length);
    K.fade(ctx, 0.58);
    K.window(ctx, "在火边歇脚", 110, 70, 560, 580);
    items.forEach(function (it, i) {
      var y = 160 + i * rowH, on = i === g.cursor;
      W.Mouse.row(i, 130, y, 520, rowH);
      K.menuRow(ctx, (on ? "›  " : "") + it.label, 130, y, 520, rowH, on, it.val ? it.val() : "");
    });
    K.window(ctx, "状态", 700, 70, 470, 580);
    var need = W.Exp.need(p.level), cur = items[g.cursor];
    text(ctx, "等级 " + p.level, 735, 168, "600 24px " + SERIF, "#efe2c4");
    K.bar(ctx, 735, 186, 400, 10, Math.floor(p.xp), need, "#d89a3a");
    text(ctx, "经验 " + Math.floor(p.xp) + " / " + need, 1135, 218, "400 14px " + SANS, "#a89878", "right");
    [["属性点", p.pts], ["天赋点", W.Talents.points(p)], ["龙魂", p.souls], ["残料", p.dust]].forEach(function (r, i) {
      var y = 262 + i * 40;
      text(ctx, r[0], 735, y, "400 17px " + SANS, "#a89878");
      text(ctx, String(r[1]), 1135, y, "600 19px " + SERIF, r[1] > 0 && i < 2 ? "#ffd98a" : "#e8d6a8", "right");
    });
    ctx.fillStyle = "rgba(138,106,62,0.5)"; ctx.fillRect(735, 440, 400, 1);
    if (cur) {
      text(ctx, cur.label, 735, 480, "600 22px " + SERIF, "#ffd98a");
      ctx.font = "400 15px " + SANS; ctx.fillStyle = "#b8a888"; ctx.textAlign = "left";
      var line = "", y = 512;
      Array.from(REST_DESC[cur.label] || "").forEach(function (ch) { if (ctx.measureText(line + ch).width > 390) { ctx.fillText(line, 735, y); line = ""; y += 24; } line += ch; });
      ctx.fillText(line, 735, y);
    }
    K.hint(ctx, nav2("up", "down") + "    Esc 起身", 630, 390);
  };

  W.HUD.settings = function (ctx, g) {
    K.fade(ctx, 0.78);
    K.window(ctx, "设置", 340, 70, 600, 580);
    W.Settings.rows().forEach(function (r, i) {
      var y = 168 + i * 52, on = i === g.cursor;
      W.Mouse.row(i, 360, y, 560, 46);
      // 数值一栏：点左半边减，点右半边加
      if (r.val && r.key !== "numbers" && !r.go) W.Mouse.zone(740, y, 180, 46, { hover: function () { g.cursor = i; }, click: function (gg, mx) { g.cursor = i; gg.input[mx < 830 ? "leftPress" : "rightPress"] = true; } });
      K.menuRow(ctx, (on ? "›  " : "") + r.label, 360, y, 560, 46, on, r.val ? (on ? "‹  " : "") + r.val + (on ? "  ›" : "") : "");
    });
    K.hint(ctx, key("left") + " " + key("right") + " 调整    " + nav2("up", "down") + "    Esc 返回", 630);
  };
})();
