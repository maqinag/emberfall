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

  function panel(ctx, x, y, w, h) {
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
      bar(ctx, 34, 30, 200 + p.maxHp * 0.6, 14, p.hp, p.maxHp, "#c5333a", p.hpGhost);
      bar(ctx, 34, 50, 140 + p.maxStam * 0.8, 7, p.stam, p.maxStam, "#4fa86a");
      bar(ctx, 34, 63, 180, 5, p.ember, 100, "#ff9a3a");
      for (var i = 0; i < p.flaskMax; i++) {
        ctx.fillStyle = i < p.flasks ? "#ffb04a" : "#3a2c26";
        ctx.beginPath();
        ctx.arc(44 + i * 20, 86, 7, 0, 7);
        ctx.fill();
      }
      var lv = p.wlevels[p.weaponId] || 0;
      text(ctx, p.wdef.name + (lv ? " +" + lv : "") + (p.weapons.length > 1 ? "   " + key("swap") : ""), 116, 92, "600 15px " + SERIF, "#c8b89a");
      text(ctx, "龙魂 " + p.souls, 1246, 44, "600 20px " + SERIF, "#e8d6a8", "right");
      if (p.ember >= p.skillCost()) text(ctx, key("skill"), 222, 72, "700 12px " + SANS, "#ffb04a");
      var b = g.boss;
      if (b && !b.dead && b.active) {
        b.hpGhost = b.hpGhost === undefined ? b.hp : b.hpGhost - (b.hpGhost - b.hp) * 0.05;
        text(ctx, b.name, 640, 648, "600 20px " + SERIF, "#e8d6a8", "center");
        bar(ctx, 240, 658, 800, 12, b.hp, b.maxHp, "#b83a2a", b.hpGhost);
        bar(ctx, 440, 677, 400, 5, b.poiseV, b.poiseMax, b.brokenT > 0 ? "#ffd98a" : "#e3b23c");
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
      panel(ctx, 200, 520, 880, 150);
      text(ctx, W.NAMES[line.who] || line.who, 232, 556, "600 22px " + SERIF, "#e3b23c");
      ctx.font = "400 22px " + SERIF;
      ctx.fillStyle = "#f0e8d8";
      ctx.textAlign = "left";
      wrap(ctx, line.text.slice(0, Math.floor(d.shown)), 232, 596, 816, 34);
      if (d.shown >= line.text.length) text(ctx, key("interact") + " 继续", 1054, 656, "400 14px " + SANS, "#a89878", "right");
    },

    title: function (ctx, g) {
      fade(ctx, 1);
      var t = g.time;
      var rg = ctx.createRadialGradient(640, 560, 20, 640, 560, 520);
      rg.addColorStop(0, "rgba(200,90,30," + (0.3 + Math.sin(t * 2) * 0.03) + ")");
      rg.addColorStop(1, "rgba(200,90,30,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 1280, 720);
      text(ctx, "烬 崖", 640, 230, "700 96px " + SERIF, "#efe2c4", "center");
      text(ctx, "EMBERFALL RIDGE", 640, 268, "400 16px " + SANS, "#a89878", "center");
      var items = g.titleItems;
      items.forEach(function (s, i) {
        text(ctx, (i === g.cursor ? "›  " : "") + s, 640, 400 + i * 50, "600 26px " + SERIF, i === g.cursor ? "#ffd98a" : "#9a8c74", "center");
      });
      text(ctx, nav("up", "down"), 640, 660, "400 14px " + SANS, "#6e6450", "center");
    },

    select: function (ctx, g) {
      fade(ctx, 1);
      text(ctx, "谁走进这座城？", 640, 100, "600 36px " + SERIF, "#efe2c4", "center");
      G.HEROES.forEach(function (h, i) {
        var x = 110 + i * 370, on = i === g.cursor;
        panel(ctx, x, 150, 320, 430);
        if (on) { ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 2; ctx.strokeRect(x, 150, 320, 430); }
        if (g.portraits[h.id]) ctx.drawImage(g.portraits[h.id], x + 64, 174, 192, 192);
        text(ctx, h.name + " · " + h.cls, x + 160, 408, "600 26px " + SERIF, "#efe2c4", "center");
        ctx.font = "400 16px " + SERIF;
        ctx.fillStyle = "#b8a888";
        ctx.textAlign = "left";
        wrap(ctx, h.blurb, x + 28, 444, 264, 26);
        var c = W.CLASS[h.id];
        text(ctx, "生命 " + c.hp + "   攻击 " + c.atk + "   耐力 " + c.stam, x + 160, 556, "400 15px " + SANS, "#a89878", "center");
      });
      text(ctx, nav("left", "right"), 640, 640, "400 15px " + SANS, "#6e6450", "center");
    },

    intro: function (ctx, g) {
      fade(ctx, 1);
      W.OPENING.forEach(function (s, i) {
        ctx.globalAlpha = U.clamp((g.introT - i * 1.3) / 1, 0, 1);
        text(ctx, s, 640, 310 + i * 50, "400 30px " + SERIF, "#d8ccb0", "center");
      });
      ctx.globalAlpha = 1;
    },

    rest: function (ctx, g) {
      var p = g.player, cost = g.levelCost();
      fade(ctx, 0.55);
      panel(ctx, 400, 96, 480, 530);
      text(ctx, "在火边歇脚", 640, 146, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "等级 " + p.level + "    升级需要 " + cost + " 龙魂    现有 " + p.souls, 640, 180, "400 16px " + SANS, "#a89878", "center");
      g.restItems.forEach(function (it, i) {
        var y = 232 + i * 44, on = i === g.cursor;
        text(ctx, (on ? "›  " : "") + it.label, 470, y, "600 22px " + SERIF, on ? "#ffd98a" : "#b8a888");
        if (it.val) text(ctx, it.val(), 810, y, "400 18px " + SANS, "#a89878", "right");
      });
      text(ctx, nav("up", "down"), 640, 604, "400 14px " + SANS, "#6e6450", "center");
    },

    travel: function (ctx, g) {
      var list = W.Camp.fires(g);
      fade(ctx, 0.6);
      panel(ctx, 400, 170, 480, 380);
      text(ctx, "循火而行", 640, 222, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "走过的火，彼此记得", 640, 256, "400 16px " + SANS, "#a89878", "center");
      list.forEach(function (f, i) {
        var y = 306 + i * 42, on = i === g.cursor, here = f.room === g.room.id;
        text(ctx, (on ? "›  " : "") + f.name, 470, y, "600 22px " + SERIF, on ? "#ffd98a" : "#b8a888");
        if (here) text(ctx, "这里", 810, y, "400 16px " + SANS, "#a89878", "right");
      });
      var back = g.cursor === list.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 520, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
    },

    shop: function (ctx, g) {
      var list = W.Camp.stock(g), souls = g.player.souls;
      fade(ctx, 0.6);
      panel(ctx, 340, 150, 600, 420);
      text(ctx, "灰商", 640, 200, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "“别问货从哪来。死人不收账。”    现有 " + souls + " 龙魂", 640, 232, "400 16px " + SANS, "#a89878", "center");
      list.forEach(function (it, i) {
        var y = 284 + i * 56, on = i === g.cursor, sold = W.Camp.sold(g, it), poor = !sold && souls < it.cost;
        text(ctx, (on ? "›  " : "") + it.name, 390, y, "600 21px " + SERIF, sold ? "#6e6450" : on ? "#ffd98a" : "#c8b89a");
        text(ctx, it.desc, 390, y + 22, "400 15px " + SANS, "#8a7c64");
        text(ctx, sold ? "已售" : it.cost + " 龙魂", 890, y, "600 18px " + SANS, sold ? "#6e6450" : poor ? "#a8584a" : "#e3b23c", "right");
      });
      var back = g.cursor === list.length;
      text(ctx, (back ? "›  " : "") + "离开", 640, 546, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
    },

    weapons: function (ctx, g) {
      var p = g.player, A = W.Arms;
      fade(ctx, 0.6);
      panel(ctx, 300, 130, 680, 450);
      text(ctx, "武器", 640, 180, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "现有 " + p.souls + " 龙魂", 640, 210, "400 16px " + SANS, "#a89878", "center");
      p.weapons.forEach(function (id, i) {
        var d = A.def(id), y = 262 + i * 76, on = i === g.cursor, lv = p.wlevels[id] || 0, cost = A.upgradeCost(p, id);
        text(ctx, (id === p.weaponId ? "◆ " : "◇ ") + d.name + (lv ? " +" + lv : ""), 350, y, "600 22px " + SERIF, on ? "#ffd98a" : "#d8ccb0");
        text(ctx, d.desc, 350, y + 26, "400 15px " + SANS, on ? "#c8b89a" : "#8a7c64");
        text(ctx, cost ? "强化 " + cost : "已满级", 930, y, "400 16px " + SANS, cost && p.souls >= cost ? "#e8d6a8" : "#6e6450", "right");
      });
      var back = g.cursor === p.weapons.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 530, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, key("up") + " " + key("down") + " 选择    " + key("interact") + " 装备    " + key("skill") + " 强化    Esc 返回", 640, 562, "400 14px " + SANS, "#6e6450", "center");
    },

    talents: function (ctx, g) {
      var p = g.player, TL = W.Talents, list = TL.branches(p.id), c = g.tcur;
      fade(ctx, 0.72);
      panel(ctx, 150, 60, 980, 600);
      text(ctx, "天赋", 640, 106, "600 32px " + SERIF, "#efe2c4", "center");
      text(ctx, "可用点数 " + TL.points(p) + "    已学 " + p.talents.length, 640, 136, "400 16px " + SANS, "#a89878", "center");
      var hover = null;
      list.forEach(function (b, ci) {
        var cx = 300 + ci * 340;
        text(ctx, b.name, cx, 180, "600 24px " + SERIF, ci === 2 ? "#ffb04a" : "#e8d6a8", "center");
        b.nodes.forEach(function (n, ri) {
          var y = 206 + ri * 74, on = c.col === ci && c.row === ri;
          var has = p.talents.indexOf(n.id) >= 0, can = TL.can(p, n.id);
          if (ri < 3) {
            ctx.fillStyle = p.talents.indexOf(b.nodes[ri + 1].id) >= 0 ? "#e3b23c" : "#3a3440";
            ctx.fillRect(cx - 1, y + 56, 2, 18);
          }
          ctx.fillStyle = has ? "rgba(227,178,60,0.22)" : "rgba(30,26,34,0.9)";
          ctx.fillRect(cx - 120, y, 240, 56);
          ctx.strokeStyle = on ? "#ffd98a" : has ? "#e3b23c" : can ? "#a89878" : "#3a3440";
          ctx.lineWidth = on ? 2.5 : 1;
          ctx.strokeRect(cx - 120, y, 240, 56);
          text(ctx, n.name, cx, y + 34, "600 20px " + SERIF, has ? "#ffd98a" : can ? "#efe2c4" : "#6e6450", "center");
          if (on) hover = n;
        });
      });
      if (hover) {
        var taken = p.talents.indexOf(hover.id) >= 0;
        var note = taken ? "已学会" : TL.can(p, hover.id) ? "F 学习" : TL.points(p) <= 0 ? "点数不足" : "需要先学上一层";
        text(ctx, hover.desc, 640, 524, "600 19px " + SERIF, "#e8d6a8", "center");
        text(ctx, note, 640, 550, "400 15px " + SANS, "#a89878", "center");
      }
      [["重置（" + TL.RESET_COST + " 龙魂）", 0], ["返回", 1]].forEach(function (it) {
        var on = c.row === 4 && c.col === it[1];
        text(ctx, (on ? "›  " : "") + it[0], it[1] ? 760 : 520, 620, "600 19px " + SERIF, on ? "#ffd98a" : "#9a8c74", "center");
      });
      text(ctx, nav("up", "down") + "    Esc 返回", 640, 648, "400 13px " + SANS, "#6e6450", "center");
    },

    relics: function (ctx, g) {
      var p = g.player, R = W.TUNE.RELICS;
      fade(ctx, 0.6);
      panel(ctx, 340, 150, 600, 420);
      text(ctx, "遗物", 640, 200, "600 30px " + SERIF, "#efe2c4", "center");
      text(ctx, "可佩戴 " + W.TUNE.RELIC_SLOTS + " 件    已佩戴 " + p.worn.length, 640, 232, "400 16px " + SANS, "#a89878", "center");
      if (!p.relics.length) text(ctx, "还没有找到遗物。去探索吧。", 640, 300, "400 20px " + SERIF, "#a89878", "center");
      p.relics.forEach(function (id, i) {
        var y = 272 + i * 36, on = i === g.cursor, worn = p.worn.indexOf(id) >= 0;
        text(ctx, (worn ? "◆ " : "◇ ") + R[id].name, 390, y, "600 21px " + SERIF, on ? "#ffd98a" : worn ? "#e8d6a8" : "#a89878");
        text(ctx, R[id].desc, 890, y, "400 16px " + SANS, on ? "#e8d6a8" : "#8a7c64", "right");
      });
      var back = g.cursor === p.relics.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
    },

    map: function (ctx, g) {
      fade(ctx, 0.78);
      text(ctx, "灰烬堡垒", 640, 90, "600 32px " + SERIF, "#efe2c4", "center");
      var s = 36, ox = 110, oy = 170;
      for (var id in W.ROOMS) {
        if (!g.visited[id] || !W.ROOMS[id].map) continue;
        var r = W.ROOMS[id], m = r.map;
        ctx.fillStyle = id === g.room.id ? "#8a5a2a" : "#3a3440";
        ctx.fillRect(ox + m[0] * s + 2, oy + m[1] * s + 2, m[2] * s - 4, m[3] * s - 4);
        ctx.strokeStyle = "#8a7c64";
        ctx.strokeRect(ox + m[0] * s + 2, oy + m[1] * s + 2, m[2] * s - 4, m[3] * s - 4);
        if (r.objects.some(function (o) { return o.kind === "fire"; })) {
          ctx.fillStyle = "#ffb04a";
          ctx.beginPath();
          ctx.arc(ox + (m[0] + m[2] / 2) * s, oy + (m[1] + m[3] / 2) * s, 5, 0, 7);
          ctx.fill();
        }
      }
      text(ctx, "当前  " + g.room.name, 640, 640, "400 18px " + SERIF, "#c8b89a", "center");
    },

    pause: function (ctx, g) {
      fade(ctx, 0.6);
      text(ctx, "暂停", 640, 170, "600 40px " + SERIF, "#efe2c4", "center");
      ["继续", "设置", "任务日志", g.run ? "放弃挑战" : "回到标题"].forEach(function (it, i) {
        var on = i === g.cursor;
        text(ctx, (on ? "›  " : "") + it, 640, 240 + i * 44, "600 24px " + SERIF, on ? "#ffd98a" : "#9a8c74", "center");
      });
      [
        key("left") + " " + key("right") + " 移动    " + key("jump") + " 跳跃（空中再按二段跳）    " + key("dodge") + " 闪避",
        key("attack") + " 攻击（按住蓄力）    空中按住 " + key("down") + " 下劈    " + key("special") + " 格挡 / 专属动作",
        key("skill") + " 技能    " + key("flask") + " 喝药    " + key("swap") + " 换武器    " + key("interact") + " 交互    " + key("map") + " 地图"
      ].forEach(function (s, i) {
        text(ctx, s, 640, 420 + i * 32, "400 17px " + SANS, "#a89878", "center");
      });
    },

    settings: function (ctx, g) {
      fade(ctx, 0.78);
      panel(ctx, 340, 90, 600, 540);
      text(ctx, "设置", 640, 140, "600 30px " + SERIF, "#efe2c4", "center");
      W.Settings.rows().forEach(function (r, i) {
        var y = 196 + i * 48, on = i === g.cursor;
        text(ctx, (on ? "›  " : "") + r.label, 400, y, "600 21px " + SERIF, on ? "#ffd98a" : "#b8a888");
        if (r.val) text(ctx, (on ? "‹  " : "") + r.val + (on ? "  ›" : ""), 880, y, "400 18px " + SANS, on ? "#e8d6a8" : "#8a7c64", "right");
      });
      text(ctx, key("left") + " " + key("right") + " 调整    " + nav("up", "down") + "    Esc 返回", 640, 606, "400 14px " + SANS, "#6e6450", "center");
    },

    keys: function (ctx, g) {
      var A = W.Settings.ACTIONS;
      fade(ctx, 0.78);
      panel(ctx, 340, 40, 600, 640);
      text(ctx, "按键设置", 640, 84, "600 28px " + SERIF, "#efe2c4", "center");
      A.forEach(function (a, i) {
        var y = 124 + i * 37, on = i === g.cursor, wait = on && g.listening;
        text(ctx, (on ? "›  " : "") + a[1], 400, y, "600 19px " + SERIF, on ? "#ffd98a" : "#b8a888");
        text(ctx, wait ? "按下新按键…" : key(a[0]), 880, y, "400 18px " + SANS, wait ? "#ffb04a" : on ? "#e8d6a8" : "#8a7c64", "right");
      });
      var back = g.cursor === A.length;
      text(ctx, (back ? "›  " : "") + "返回", 640, 618, "600 19px " + SERIF, back ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, "确认后按新键绑定，已占用的按键会互换    方向键和回车始终可用    Esc 返回", 640, 654, "400 13px " + SANS, "#6e6450", "center");
    },

    dead: function (ctx, g) {
      fade(ctx, Math.min(0.8, g.deadT * 0.6));
      ctx.globalAlpha = Math.min(1, g.deadT);
      text(ctx, "火 灭 了", 640, 350, "600 72px " + SERIF, "#b83a2a", "center");
      text(ctx, "你的龙魂留在了倒下的地方", 640, 400, "400 20px " + SERIF, "#a89878", "center");
      ctx.globalAlpha = 1;
    },

    ending: function (ctx, g) {
      fade(ctx, Math.min(1, g.endT * 0.5));
      ctx.globalAlpha = U.clamp(g.endT - 1.5, 0, 1);
      text(ctx, "第一幕 · 完", 640, 340, "600 52px " + SERIF, "#efe2c4", "center");
      text(ctx, "往下，是苔庭。", 640, 396, "400 22px " + SERIF, "#a89878", "center");
      ctx.globalAlpha = U.clamp(g.endT - 3.5, 0, 1);
      text(ctx, key("interact") + " 继续", 640, 470, "400 18px " + SANS, "#a89878", "center");
      ctx.globalAlpha = 1;
    }
  };

  W.HUD.kit = { text: text, panel: panel, fade: fade, key: key, nav: nav, SERIF: SERIF, SANS: SANS };
})();
