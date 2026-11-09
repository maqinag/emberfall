/* 画布界面：状态条、对话、标题选人、篝火升级、地图、结局 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var W = (G.World = G.World || {});
  var U = G.U;
  var SERIF = '"Noto Serif SC","Songti SC","STSong","SimSun",serif';
  var SANS = '"Noto Sans SC","Microsoft YaHei",sans-serif';

  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
    if (W.Mouse && W.Mouse.isBack(s)) W.Mouse.back(ctx, s, x, y);
  }

  function bar(ctx, x, y, w, h, v, max, col, ghost) {
    ctx.fillStyle = "rgba(6,4,10,0.75)";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#231a20";
    ctx.fillRect(x, y, w, h);
    if (ghost !== undefined) {
      ctx.fillStyle = "#e8d6a8";
      ctx.fillRect(x, y, w * U.clamp(ghost / max, 0, 1), h);
    }
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w * U.clamp(v / max, 0, 1), h);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x, y, w * U.clamp(v / max, 0, 1), Math.max(1, h * 0.3));
  }

  // 九宫格切片为 24 像素，屏幕边缘缩放到 12 像素。
  function skin(ctx, name, x, y, w, h) {
    if (w < 24 || h < 24 || !W.ArtPack) return false;
    return W.ArtPack.nine(ctx, "skin_" + name, x, y, w, h, [24, 24, 24, 24], 0.5);
  }

  function art(ctx, name, x, y, w, h) {
    var im = W.ArtPack && W.ArtPack.img(name);
    if (!im) return false;
    ctx.drawImage(im, x, y, w, h);
    return true;
  }
  function artNine(ctx, name, x, y, w, h, cut) {
    return !!(W.ArtPack && W.ArtPack.nine(ctx, name, x, y, w, h, cut, 1));
  }

  function panel(ctx, x, y, w, h) {
    if (skin(ctx, "panel", x, y, w, h)) {
      if (w >= 450 && h >= 200) {
        skin(ctx, "title", x + 30, y + 8, w - 60, 45);
        skin(ctx, "divider", x + 30, y + 56, w - 60, 24);
      }
      return;
    }
    ctx.fillStyle = "rgba(8,6,12,0.86)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(227,178,60,0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function wrap(ctx, s, x, y, maxW, lh) {
    var line = "";
    for (var i = 0; i < s.length; i++) {
      if (ctx.measureText(line + s[i]).width > maxW) { ctx.fillText(line, x, y); line = ""; y += lh; }
      line += s[i];
    }
    ctx.fillText(line, x, y);
  }

  function key(a) { return W.Settings.label(a); }
  function nav(a, b) { return key(a) + " " + key(b) + " 选择    " + key("interact") + " 确认"; }

  function fade(ctx, a) {
    ctx.fillStyle = "rgba(0,0,0," + a + ")";
    ctx.fillRect(0, 0, 1280, 720);
  }

  W.HUD = {
    play: function (ctx, g) {
      var p = g.player;
      // 掉血后的浅色残影慢慢追上，一眼能看出刚才吃了多少
      p.hpGhost = p.hpGhost === undefined || p.hpGhost < p.hp ? p.hp : p.hpGhost - (p.hpGhost - p.hp) * 0.05;
      if (p.hp < p.maxHp * 0.3 && !p.downed) {
        var dg = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
        dg.addColorStop(0, "rgba(120,0,0,0)");
        dg.addColorStop(1, "rgba(130,10,10," + (0.4 + Math.sin(g.time * 5) * 0.14) + ")");
        ctx.fillStyle = dg;
        ctx.fillRect(0, 0, 1280, 720);
      }
      text(ctx, "龙魂 " + p.souls, 1246, 44, "600 20px " + SERIF, "#e8d6a8", "right");
      W.ActionBar.draw(ctx, g);
      W.Moveset.hud(ctx, p);
      W.Rift.hud(ctx, g);
      W.Exp.hud(ctx, g);
      var b = g.boss;
      if (b && !b.dead && b.active) {
        b.hpGhost = b.hpGhost === undefined ? b.hp : b.hpGhost - (b.hpGhost - b.hp) * 0.05;
        text(ctx, b.name, 640, 30, "600 20px " + SERIF, "#e8d6a8", "center");
        bar(ctx, 240, 38, 800, 12, b.hp, b.maxHp, "#b83a2a", b.hpGhost);
        art(ctx, "bar_boss", 228, 31, 824, 26);
        bar(ctx, 440, 54, 400, 5, b.poiseV, b.poiseMax, b.brokenT > 0 ? "#ffd98a" : "#e3b23c");
        art(ctx, "bar_poise", 432, 50, 416, 13);
        if (g.bannerT > 0) {
          ctx.globalAlpha = Math.min(1, g.bannerT, 3 - g.bannerT);
          text(ctx, b.name, 640, 240, "700 64px " + SERIF, "#efe2c4", "center");
          ctx.fillStyle = "#b83a2a";
          ctx.fillRect(420, 262, 440, 2);
          ctx.globalAlpha = 1;
        }
      }
      if (g.prompt) {
        ctx.font = "600 17px " + SANS;
        var w = ctx.measureText(g.prompt).width + 56;
        panel(ctx, 640 - w / 2, 560, w, 38);
        text(ctx, key("interact") + "  " + g.prompt, 640, 585, "600 17px " + SANS, "#f0e4c8", "center");
      }
      if (g.areaT > 0) {
        ctx.globalAlpha = Math.min(1, g.areaT, 3 - g.areaT);
        text(ctx, g.room.name, 640, 170, "600 46px " + SERIF, "#efe2c4", "center");
        ctx.fillStyle = "#e3b23c";
        ctx.fillRect(560, 186, 160, 1);
        ctx.globalAlpha = 1;
      }
      if (g.toast) {
        ctx.globalAlpha = Math.min(1, g.toastT);
        text(ctx, g.toast, 640, 120, "600 22px " + SERIF, "#ffd98a", "center");
        ctx.globalAlpha = 1;
      }
    },

    talk: function (ctx, g) {
      var d = g.dialog, line = d.lines[d.i];
      if (!artNine(ctx, "dialog", 200, 520, 880, 150, [36, 24, 36, 24])) panel(ctx, 200, 520, 880, 150);
      var portrait = W.NpcArt && W.NpcArt.portrait(line.who, d.object && d.object.who === "refugee" ? d.object.v : 0);
      if (portrait) ctx.drawImage(portrait, 210, 525, 136, 136);
      var tx = portrait ? 360 : 232;
      art(ctx, "nameplate", tx - 16, 525, 250, 40);
      text(ctx, W.NAMES[line.who] || line.who, tx, 556, "600 22px " + SERIF, "#e3b23c");
      ctx.font = "400 22px " + SERIF;
      ctx.fillStyle = "#f0e8d8";
      ctx.textAlign = "left";
      wrap(ctx, line.text.slice(0, Math.floor(d.shown)), tx, 596, 1048 - tx, 34);
      if (d.shown >= line.text.length) text(ctx, key("interact") + " 继续", 1054, 656, "400 14px " + SANS, "#a89878", "right");
    },

    title: function (ctx, g) {
      fade(ctx, 1);
      art(ctx, "title_bg", 0, 0, 1280, 720);
      // A dark veil keeps menu labels readable over bright parts of the illustration.
      fade(ctx, 0.38);
      var t = g.time;
      var rg = ctx.createRadialGradient(640, 560, 20, 640, 560, 520);
      rg.addColorStop(0, "rgba(200,90,30," + (0.3 + Math.sin(t * 2) * 0.03) + ")");
      rg.addColorStop(1, "rgba(200,90,30,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 1280, 720);
      art(ctx, "logo", 430, 115, 420, 140);
      text(ctx, "烬 崖", 640, 221, "700 76px " + SERIF, "#efe2c4", "center");
      text(ctx, "EMBERFALL RIDGE", 640, 268, "400 16px " + SANS, "#a89878", "center");
      var items = g.titleItems;
      items.forEach(function (s, i) {
        W.Mouse.row(i, 440, 400 + i * 50 - 30, 400, 44);
        text(ctx, (i === g.cursor ? "›  " : "") + s, 640, 400 + i * 50, "600 26px " + SERIF, i === g.cursor ? "#ffd98a" : "#9a8c74", "center");
      });
      text(ctx, nav("up", "down"), 640, 660, "400 14px " + SANS, "#6e6450", "center");
      text(ctx, W.Cloud.label(), 1250, 690, "400 14px " + SANS, "#8a7c64", "right");
    },

    intro: function (ctx, g) {
      fade(ctx, 1);
      W.OPENING.forEach(function (s, i) {
        ctx.globalAlpha = U.clamp((g.introT - i * 1.3) / 1, 0, 1);
        text(ctx, s, 640, 310 + i * 50, "400 30px " + SERIF, "#d8ccb0", "center");
      });
      ctx.globalAlpha = 1;
    },

    shop: function (ctx, g) { W.ShopUI.draw(ctx, g); },

    weapons: function (ctx, g) {
      var p = g.player, A = W.Arms;
      fade(ctx, 0.6);
      panel(ctx, 300, 130, 680, 450);
      text(ctx, "武器", 640, 180, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "现有 " + p.souls + " 龙魂", 640, 210, "400 16px " + SANS, "#a89878", "center");
      p.weapons.forEach(function (id, i) {
        var d = A.def(id), y = 262 + i * 76, on = i === g.cursor, zr = W.Mouse.row(i, 300, y - 32, 680, 72), lv = p.wlevels[id] || 0, cost = A.upgradeCost(p, id);
        text(ctx, (id === p.weaponId ? "◆ " : "◇ ") + d.name + (lv ? " +" + lv : ""), 350, y, "600 22px " + SERIF, on ? "#ffd98a" : "#d8ccb0");
        text(ctx, d.desc, 350, y + 26, "400 15px " + SANS, on ? "#c8b89a" : "#8a7c64");
        text(ctx, cost ? "强化 " + cost : "已满级", 930, y, "400 16px " + SANS, cost && p.souls >= cost ? "#e8d6a8" : "#6e6450", "right");
      });
      var back = g.cursor === p.weapons.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 530, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, key("up") + " " + key("down") + " 选择    " + key("interact") + " 装备    " + key("skill") + " 强化    Esc 返回", 640, 562, "400 14px " + SANS, "#6e6450", "center");
    },

    relics: function (ctx, g) {
      var p = g.player, R = W.TUNE.RELICS;
      fade(ctx, 0.6);
      panel(ctx, 340, 150, 600, 420);
      text(ctx, "遗物", 640, 200, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "可佩戴 " + W.TUNE.RELIC_SLOTS + " 件    已佩戴 " + p.worn.length, 640, 232, "400 16px " + SANS, "#a89878", "center");
      if (!p.relics.length) text(ctx, "还没有找到遗物。去探索吧。", 640, 300, "400 20px " + SERIF, "#a89878", "center");
      p.relics.forEach(function (id, i) {
        var y = 272 + i * 36, on = i === g.cursor, zr = W.Mouse.row(i, 320, y - 24, 640, 34), worn = p.worn.indexOf(id) >= 0;
        var art = W.ArtPack.img("relic_" + id);
        if (art) {
          var scale = Math.min(30 / art.naturalWidth, 30 / art.naturalHeight);
          var iw = art.naturalWidth * scale, ih = art.naturalHeight * scale;
          ctx.drawImage(art, 365 - iw / 2, y - 12 - ih / 2, iw, ih);
        }
        text(ctx, (worn ? "◆ " : "◇ ") + R[id].name, 390, y, "600 21px " + SERIF, on ? "#ffd98a" : worn ? "#e8d6a8" : "#a89878");
        text(ctx, R[id].desc, 890, y, "400 16px " + SANS, on ? "#e8d6a8" : "#8a7c64", "right");
      });
      var back = g.cursor === p.relics.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
    },

    keys: function (ctx, g) {
      var A = W.Settings.ACTIONS;
      fade(ctx, 0.78);
      panel(ctx, 220, 60, 840, 600);
      text(ctx, "按键设置", 640, 110, "600 28px " + SERIF, "#efe2c4", "center");
      A.forEach(function (a, i) {
        // 两列，动作再多也不压到下面的说明
        var col = i < 11 ? 0 : 1, y = 156 + (i % 11) * 36, on = i === g.cursor, wait = on && g.listening, x = 270 + col * 390;
        W.Mouse.row(i, x - 12, y - 24, 380, 34);
        text(ctx, (on ? "›  " : "") + a[1], x, y, "600 19px " + SERIF, on ? "#ffd98a" : "#b8a888");
        text(ctx, wait ? "按下新按键…" : key(a[0]), x + 340, y, "400 18px " + SANS, wait ? "#ffb04a" : on ? "#e8d6a8" : "#8a7c64", "right");
      });
      var back = g.cursor === A.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 618, "600 19px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, "确认后按新键绑定，已占用的按键会互换    方向键和回车始终可用    Esc 返回", 640, 654, "400 13px " + SANS, "#6e6450", "center");
    },

    dead: function (ctx, g) {
      fade(ctx, Math.min(0.8, g.deadT * 0.6));
      ctx.globalAlpha = Math.min(0.8, g.deadT * 0.6);
      art(ctx, "dead_bg", 0, 0, 1280, 720);
      ctx.globalAlpha = 1;
      ctx.globalAlpha = Math.min(1, g.deadT);
      text(ctx, "火 灭 了", 640, 350, "600 72px " + SERIF, "#b83a2a", "center");
      text(ctx, "你的龙魂留在了倒下的地方", 640, 400, "400 20px " + SERIF, "#a89878", "center");
      ctx.globalAlpha = 1;
    },

    ending: function (ctx, g) {
      fade(ctx, Math.min(1, g.endT * 0.5));
      ctx.globalAlpha = Math.min(1, g.endT * 0.5);
      art(ctx, "ending_bg", 0, 0, 1280, 720);
      ctx.globalAlpha = 1;
      ctx.globalAlpha = U.clamp(g.endT - 1.5, 0, 1);
      var moss = !!g.room.area;
      text(ctx, moss ? "第二幕 · 完" : "第一幕 · 完", 640, 340, "600 52px " + SERIF, "#efe2c4", "center");
      text(ctx, moss ? "再往下，是熔窟。" : "往下，是苔庭。", 640, 396, "400 22px " + SERIF, "#a89878", "center");
      ctx.globalAlpha = U.clamp(g.endT - 3.5, 0, 1);
      text(ctx, key("interact") + " 继续", 640, 470, "400 18px " + SANS, "#a89878", "center");
      ctx.globalAlpha = 1;
    }
  };

  W.HUD.kit = { zone: function () { W.Mouse.zone.apply(W.Mouse, arguments); }, row: function () { W.Mouse.row.apply(W.Mouse, arguments); }, text: text, panel: panel, skin: skin, art: art, artNine: artNine, fade: fade, key: key, nav: nav, bar: bar, SERIF: SERIF, SANS: SANS };
})();
