/* 世界地图：M 键看图和篝火传送共用。房间坐标来自 rooms 的 map 字段 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var NODE = { camp: [29, 0, 2, 1] }; // 营地不走 map 字段，那个字段代表主线房间
  var BOX = { x: 90, y: 150, w: 1100, h: 410 }, MAX_CELL = 56, GAP = 3;

  function box(id) { return NODE[id] || W.ROOMS[id].map; }
  function areaOf(id) { return W.ROOMS[id].area || ""; }
  function fireOf(id) { return W.ROOMS[id].objects.filter(function (o) { return o.kind === "fire"; })[0]; }
  function lit(g, id) { var f = fireOf(id); return !!f && !!g.flags["fire_" + f.id]; }
  function shown(g, id) { return !!box(id) && (!!g.visited[id] || lit(g, id)); }

  function ids(g, area) {
    return Object.keys(W.ROOMS).filter(function (id) { return areaOf(id) === area && shown(g, id); });
  }

  // 相邻房间的门画在公共边上，不相邻返回 null
  function door(a, b) {
    var top = Math.max(a[1], b[1]), bot = Math.min(a[1] + a[3], b[1] + b[3]);
    var left = Math.max(a[0], b[0]), right = Math.min(a[0] + a[2], b[0] + b[2]);
    if (bot > top && (a[0] + a[2] === b[0] || b[0] + b[2] === a[0])) return { x: Math.max(a[0], b[0]), y: (top + bot) / 2, tall: true };
    if (right > left && (a[1] + a[3] === b[1] || b[1] + b[3] === a[1])) return { x: (left + right) / 2, y: Math.max(a[1], b[1]), tall: false };
    return null;
  }

  function links(id) {
    var r = W.ROOMS[id], out = r.exits.map(function (e) { return e.to; });
    r.objects.forEach(function (o) { if (o.to) out.push(o.to); });
    return out.filter(function (to) { return W.ROOMS[to] && areaOf(to) === areaOf(id) && box(to); });
  }

  function fit(list) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    list.forEach(function (id) {
      var m = box(id);
      x0 = Math.min(x0, m[0]); y0 = Math.min(y0, m[1]);
      x1 = Math.max(x1, m[0] + m[2]); y1 = Math.max(y1, m[1] + m[3]);
    });
    var s = Math.min(MAX_CELL, BOX.w / (x1 - x0), BOX.h / (y1 - y0));
    return { s: s, ox: BOX.x + (BOX.w - (x1 - x0) * s) / 2 - x0 * s, oy: BOX.y + (BOX.h - (y1 - y0) * s) / 2 - y0 * s };
  }

  function drawLinks(ctx, g, list, v) {
    list.forEach(function (id) {
      links(id).forEach(function (to) {
        var known = shown(g, to), a = box(id), b = box(to), d = door(a, b);
        ctx.strokeStyle = known ? "#c8b89a" : "#6e6450";
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (d) {
          var x = v.ox + d.x * v.s, y = v.oy + d.y * v.s;
          ctx.moveTo(d.tall ? x - GAP * 2 : x, d.tall ? y : y - GAP * 2);
          ctx.lineTo(d.tall ? x + GAP * 2 : x, d.tall ? y : y + GAP * 2);
        } else if (known) {
          ctx.moveTo(v.ox + (a[0] + a[2] / 2) * v.s, v.oy + (a[1] + a[3] / 2) * v.s);
          ctx.lineTo(v.ox + (b[0] + b[2] / 2) * v.s, v.oy + (b[1] + b[3] / 2) * v.s);
        }
        ctx.stroke();
      });
    });
  }

  function drawBoss(ctx, x, y, dead) {
    var im = W.ArtPack.img(dead ? "map_boss_defeated" : "map_boss_alive");
    if (im) { ctx.drawImage(im, x - 13, y - 13, 26, 26); return; }
    ctx.fillStyle = dead ? "#6e6450" : "#e05a4a";
    ctx.beginPath();
    ctx.moveTo(x, y - 8); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 8); ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
  }

  function drawFire(ctx, x, y, on) {
    var im = W.ArtPack.img("map_campfire");
    if (im) { ctx.globalAlpha = on ? 1 : 0.4; ctx.drawImage(im, x - 13, y - 13, 26, 26); ctx.globalAlpha = 1; return; }
    ctx.fillStyle = on ? "#ffb04a" : "#6e6450";
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, 7);
    ctx.fill();
  }

  function drawRoom(ctx, g, id, v, sel, t) {
    var r = W.ROOMS[id], m = box(id), here = id === g.room.id;
    var x = v.ox + m[0] * v.s + GAP, y = v.oy + m[1] * v.s + GAP, w = m[2] * v.s - GAP * 2, h = m[3] * v.s - GAP * 2;
    // 传送时点篝火所在的房间：第一次选中，再点一次传送
    if (g.mode === "travel") {
      var fi = W.Camp.fires(g).map(function (f) { return f.room; }).indexOf(id);
      if (fi >= 0) W.Mouse.zone(x, y, w, h, { hover: function (gg) { gg.cursor = fi; }, click: function (gg) { if (gg.cursor === fi) gg.input.interactPress = true; else gg.cursor = fi; } });
    }
    ctx.fillStyle = "#2e2a30";
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = here ? 0.9 : 0.42;
    ctx.fillStyle = r.tint || "#3a3440";
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = sel === id ? "#ffd98a" : here ? "#efe2c4" : "#8a7c64";
    ctx.lineWidth = sel === id ? 3 : 1;
    ctx.strokeRect(x, y, w, h);
    var cx = x + w / 2, cy = y + h / 2, both = r.boss && fireOf(id);
    if (fireOf(id)) drawFire(ctx, both ? cx + 10 : cx, cy, lit(g, id));
    if (r.boss) drawBoss(ctx, both ? cx - 10 : cx, cy, !!g.flags[r.boss + "_dead"]);
    var mark = W.ArtPack.img("map_current");
    if (here && mark) { var q = 34 + Math.sin(t * 4) * 3; ctx.drawImage(mark, cx - q / 2, cy - q / 2, q, q); } else if (here) {
      ctx.strokeStyle = "#efe2c4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 13 + Math.sin(t * 4) * 2, 0, 7);
      ctx.stroke();
    }
  }

  function legend(ctx) {
    var y = 590;
    drawFire(ctx, 470, y - 5, true);
    text(ctx, "篝火", 484, y, "400 15px " + SANS, "#a89878");
    drawBoss(ctx, 560, y - 5, false);
    text(ctx, "首领", 574, y, "400 15px " + SANS, "#a89878");
    drawBoss(ctx, 650, y - 5, true);
    text(ctx, "已击败", 664, y, "400 15px " + SANS, "#a89878");
    var mark = W.ArtPack.img("map_current");
    if (mark) ctx.drawImage(mark, 738, y - 17, 24, 24);
    else {
      ctx.strokeStyle = "#efe2c4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(750, y - 5, 7, 0, 7);
      ctx.stroke();
    }
    text(ctx, "当前位置", 764, y, "400 15px " + SANS, "#a89878");
  }

  function drawArea(ctx, g, area, sel) {
    var list = ids(g, area), t = Date.now() / 1000;
    if (!list.length) return;
    var v = fit(list);
    drawLinks(ctx, g, list, v);
    list.forEach(function (id) { drawRoom(ctx, g, id, v, sel, t); });
    legend(ctx);
  }

  W.WorldMap = {
    ids: ids,
    door: door,
    links: links,

    // 只列走过的区域
    areas: function (g) {
      return Object.keys(W.AREAS).filter(function (a) { return ids(g, a).length > 0; });
    },

    // cursor 是相对当前区域的偏移，这样打开时总落在脚下的区域
    view: function (g) {
      var list = this.areas(g), at = Math.max(0, list.indexOf(g.room.area || ""));
      return list.length ? list[(at + g.cursor) % list.length] : "";
    }
  };

  W.Modes = W.Modes || {};

  W.Modes.map = {
    update: function (g) {
      var n = W.WorldMap.areas(g).length, inp = g.input;
      if (inp.mapPress || inp.pausePress) { g.mode = "play"; return; }
      if (n) g.menu(n, "left", "right");
    },
    draw: function (ctx, g) {
      var area = W.WorldMap.view(g), many = W.WorldMap.areas(g).length > 1;
      fade(ctx, 0.9);
      text(ctx, (many ? "‹  " : "") + W.AREAS[area] + (many ? "  ›" : ""), 640, 90, "600 32px " + SERIF, "#efe2c4", "center");
      // 标题两边的箭头切换区域
      W.Mouse.zone(420, 56, 200, 50, { click: function (gg) { gg.input.leftPress = true; }, hover: function () {} });
      W.Mouse.zone(660, 56, 200, 50, { click: function (gg) { gg.input.rightPress = true; }, hover: function () {} });
      drawArea(ctx, g, area, null);
      text(ctx, "当前  " + g.room.name, 640, 124, "400 17px " + SERIF, "#c8b89a", "center");
      text(ctx, (many ? K.key("left") + " " + K.key("right") + " 切换区域    " : "") + K.key("map") + " 关闭", 640, 628, "400 15px " + SANS, "#6e6450", "center");
    }
  };

  W.Modes.travel = {
    update: function (g) { W.Camp.travelMenu(g); },
    draw: function (ctx, g) {
      var list = W.Camp.fires(g), to = list[g.cursor];
      fade(ctx, 0.9);
      text(ctx, "循火而行", 640, 72, "600 30px " + SERIF, "#efe2c4", "center");
      if (!to) return;
      var area = areaOf(to.room);
      text(ctx, W.AREAS[area], 640, 106, "400 17px " + SANS, "#a89878", "center");
      drawArea(ctx, g, area, to.room);
      text(ctx, "›  " + to.name + (to.room === g.room.id ? "（这里）" : ""), 640, 134, "600 22px " + SERIF, "#ffd98a", "center");
      text(ctx, (g.cursor + 1) + " / " + list.length + "    " + K.key("left") + " " + K.key("right") + " 选择    " + K.key("interact") + " 传送    Esc 返回", 640, 628, "400 15px " + SANS, "#6e6450", "center");
    }
  };
})();
