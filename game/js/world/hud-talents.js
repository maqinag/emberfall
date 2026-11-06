/* 天赋界面：蛛网。左键点节点学习，右键撤销最外面的节点，按住拖动平移，滚轮缩放。键盘方向键在相邻节点间走 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit, U = G.U;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var VX = 40, VY = 104, VW = 1200, VH = 480, Z_MIN = 0.28, Z_MAX = 1.7;
  var RAD = { minor: 9, notable: 14, keystone: 20, start: 16 };
  var KIND = { minor: "小节点", notable: "主节点", keystone: "基石", start: "起点" };

  function cam(g) { return g.tcam || (g.tcam = { x: 0, y: 0, z: 0.36, fx: null, fy: null }); }

  W.TalentUI = {
    VX: VX, VY: VY, VW: VW, VH: VH,

    toScreen: function (c, n) { return { x: VX + VW / 2 + (n.x - c.x) * c.z, y: VY + VH / 2 + (n.y - c.y) * c.z }; },

    pan: function (g, dx, dy) { var c = cam(g); c.x -= dx / c.z; c.y -= dy / c.z; c.fx = c.fy = null; },

    // 以鼠标所在的点为中心缩放，鼠标下的节点不会跑
    zoom: function (g, dy, mx, my) {
      var c = cam(g), z = Math.max(Z_MIN, Math.min(Z_MAX, c.z * (dy < 0 ? 1.15 : 1 / 1.15)));
      if (mx === undefined) { mx = VX + VW / 2; my = VY + VH / 2; }
      var wx = c.x + (mx - VX - VW / 2) / c.z, wy = c.y + (my - VY - VH / 2) / c.z;
      c.z = z; c.x = wx - (mx - VX - VW / 2) / z; c.y = wy - (my - VY - VH / 2) / z; c.fx = c.fy = null;
    },

    center: function (g) { var c = cam(g); c.x = c.y = 0; c.z = 0.36; c.fx = c.fy = null; },

    radius: function (n, z) { return Math.max(4, RAD[n.kind] * z * 1.3); }
  };

  function state(p, n) {
    var TL = W.Talents;
    if (n.kind === "start") return "start";
    if (TL.has(p, n.id)) return "learned";
    return TL.can(p, n.id) ? "open" : "locked";
  }

  function tooltip(ctx, g, p, n) {
    var TL = W.Talents, st = state(p, n), why = TL.why(p, n.id), col = W.TalentWeb.sectorColor(n.sector);
    var sec = W.TalentWeb.sectorName(p.id, n.sector);
    text(ctx, n.name + "    " + KIND[n.kind] + (n.sector >= 0 ? " · " + sec : ""), 640, 616, "600 22px " + SERIF, col, "center");
    text(ctx, n.desc, 640, 642, "400 17px " + SANS, "#efe2c4", "center");
    var tip = st === "learned" ? (TL.safe(p, n.id) ? "已学会，右键或 " + K.key("skill") + " 撤销" : "已学会，后面还有节点连着，先撤销它们")
      : st === "open" ? "左键或 " + K.key("interact") + " 学习，花 1 点" : st === "start" ? "天赋从这里向外生长" : why;
    text(ctx, tip, 640, 668, "400 14px " + SANS, st === "open" ? "#ffd98a" : "#a89878", "center");
  }

  W.HUD.talents = function (ctx, g) {
    var p = g.player, TL = W.Talents, web = TL.web(p.id), c = cam(g), self = W.TalentUI, t = g.time || 0;
    g.tnode = g.tnode && web.byId[g.tnode] ? g.tnode : "start";
    fade(ctx, 0.9);
    ctx.fillStyle = "#0c0910"; ctx.fillRect(20, 40, 1240, 660); // 底下的操作栏不能透出来
    panel(ctx, 20, 40, 1240, 660);
    text(ctx, "天赋", 640, 76, "600 28px " + SERIF, "#efe2c4", "center");
    text(ctx, "可用点数 " + TL.points(p) + "    已学 " + p.talents.length + " / " + web.count + "    基石 " + TL.keystones(p) + " / " + W.TUNE.WEB.maxKeystones, 640, 98, "400 15px " + SANS, "#a89878", "center");

    ctx.save();
    ctx.beginPath(); ctx.rect(VX, VY, VW, VH); ctx.clip();
    ctx.fillStyle = "rgba(8,6,12,0.72)"; ctx.fillRect(VX, VY, VW, VH);
    // 拖动和滚轮落在整个视口上，节点区域盖在它上面
    W.Mouse.zone(VX, VY, VW, VH, { drag: function (gg, dx, dy) { self.pan(gg, dx, dy); }, wheel: function (gg, dy, mx, my) { self.zoom(gg, dy, mx, my); }, right: function () {}, hover: function () {} });

    // 底纹：几圈同心环，有点蛛网的味道
    var o = self.toScreen(c, { x: 0, y: 0 });
    ctx.lineWidth = 1;
    W.TUNE.WEB.layout.levels.forEach(function (r) { ctx.strokeStyle = "rgba(200,170,120,0.06)"; ctx.beginPath(); ctx.arc(o.x, o.y, r * c.z, 0, 7); ctx.stroke(); });

    // 连线：两头都学了最亮，一头学了是可走的路，其余暗着
    web.nodes.forEach(function (a) {
      a.links.forEach(function (id) {
        if (id < a.id) return;
        var b = web.byId[id], pa = self.toScreen(c, a), pb = self.toScreen(c, b);
        if ((pa.x < VX - 40 && pb.x < VX - 40) || (pa.x > VX + VW + 40 && pb.x > VX + VW + 40) || (pa.y < VY - 40 && pb.y < VY - 40) || (pa.y > VY + VH + 40 && pb.y > VY + VH + 40)) return;
        var la = TL.reached(p, a.id), lb = TL.reached(p, b.id);
        ctx.strokeStyle = la && lb ? U.rgba(W.TalentWeb.sectorColor(a.sector >= 0 ? a.sector : b.sector), 0.9) : la || lb ? "rgba(140,120,90,0.55)" : "rgba(70,62,76,0.5)";
        ctx.lineWidth = la && lb ? Math.max(1.5, 3 * c.z) : Math.max(1, 1.6 * c.z);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      });
    });

    // 节点
    var sel = null;
    web.nodes.forEach(function (n) {
      var pt = self.toScreen(c, n), r = self.radius(n, c.z), st = state(p, n), col = W.TalentWeb.sectorColor(n.sector);
      if (pt.x < VX - 30 || pt.x > VX + VW + 30 || pt.y < VY - 30 || pt.y > VY + VH + 30) return;
      var hot = n.id === g.tnode;
      if (hot) sel = n;
      (function (n) {
        var hr = Math.max(11, r + 4);
        W.Mouse.zone(pt.x - hr, pt.y - hr, hr * 2, hr * 2, {
          releaseClick: true,
          hover: function (gg) { gg.tnode = n.id; },
          click: function (gg) { W.Talents.pick(gg, n.id); },
          right: function (gg) { W.Talents.refund(gg, n.id); },
          drag: function (gg, dx, dy) { self.pan(gg, dx, dy); },
          wheel: function (gg, dy, mx, my) { self.zoom(gg, dy, mx, my); }
        });
      })(n);
      if (st === "learned" || st === "start") { ctx.fillStyle = U.rgba(col, 0.28); ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 1.9, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, 7);
      ctx.fillStyle = st === "learned" || st === "start" ? col : "#1c1822";
      ctx.fill();
      ctx.lineWidth = hot ? 3 : n.kind === "minor" ? 1.5 : 2.5;
      ctx.strokeStyle = hot ? "#fff4ce" : st === "open" ? U.rgba(col, 0.6 + Math.sin(t * 4) * 0.35) : st === "locked" ? "#3e3846" : "#fff4ce";
      ctx.stroke();
      if (n.kind === "keystone") { ctx.strokeStyle = U.rgba(col, st === "locked" ? 0.3 : 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(pt.x, pt.y, r + 4, 0, 7); ctx.stroke(); }
      if (r >= 11) text(ctx, n.name.slice(0, 1), pt.x, pt.y + r * 0.35, "700 " + Math.round(r * 0.9) + "px " + SERIF, st === "locked" ? "#6e6450" : "#1a1410", "center");
      if (c.z >= 0.7 && n.kind !== "minor" || c.z >= 1.1 || hot) text(ctx, n.name, pt.x, pt.y + r + 15, "600 13px " + SANS, st === "locked" ? "#8a7c64" : "#efe2c4", "center");
    });

    // 扇区名，贴在最外圈外面
    for (var s = 0; s < 6; s++) {
      var a = (s * 60 - 90) * Math.PI / 180, lp = self.toScreen(c, { x: Math.cos(a) * 760, y: Math.sin(a) * 760 });
      text(ctx, W.TalentWeb.sectorName(p.id, s), lp.x, lp.y, "700 " + Math.round(Math.min(34, Math.max(13, 26 * c.z * 1.6))) + "px " + SERIF, U.rgba(W.TalentWeb.sectorColor(s), 0.75), "center");
    }
    ctx.restore();
    ctx.strokeStyle = "#3a3440"; ctx.lineWidth = 1; ctx.strokeRect(VX, VY, VW, VH);

    tooltip(ctx, g, p, web.byId[g.tnode]);

    // 底部按钮。精进学满网之后才开放
    var rf = W.Refine.open(p);
    [[50, 612, 200, g.tconfirm ? "再点确认（" + TL.RESET_COST + " 龙魂）" : "重置全部", function (gg) { TL.wipe(gg); }, g.tconfirm, false],
      [50, 650, 100, "回到起点", function (gg) { self.center(gg); gg.tnode = "start"; }, false, false],
      [158, 650, 92, rf ? "精进 " + TL.points(p) : "精进", function (gg) { if (W.Refine.open(gg.player)) { gg.mode = "refine"; gg.cursor = 0; } else G.Sound.play("click"); }, false, !rf]].forEach(function (b) {
      var x = b[0], y = b[1], w = b[2], h = 30;
      W.Mouse.zone(x, y, w, h, { click: b[4], hover: function () {} });
      ctx.fillStyle = "rgba(16,12,18,0.85)"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = b[5] ? "#e05a4a" : "#8a6a3e"; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
      text(ctx, b[3], x + w / 2, y + 20, "600 15px " + SERIF, b[5] ? "#ff9a8a" : b[6] ? "#6e6450" : "#e7d5ae", "center");
    });
    [["+", -1], ["−", 1]].forEach(function (b, i) {
      var x = 1170 + i * 40, y = 612;
      W.Mouse.zone(x, y, 32, 30, { click: function (gg) { self.zoom(gg, b[1]); }, hover: function () {} });
      ctx.fillStyle = "rgba(16,12,18,0.85)"; ctx.fillRect(x, y, 32, 30);
      ctx.strokeStyle = "#8a6a3e"; ctx.strokeRect(x, y, 32, 30);
      text(ctx, b[0], x + 16, y + 22, "700 20px " + SANS, "#e7d5ae", "center");
    });
    text(ctx, "拖动平移    滚轮缩放    左键学习    右键撤销    " + K.nav("up", "down") + " 走    " + K.key("skill") + " 撤销    " + K.key("skill2") + " 重置    " + K.key("skill3") + " 精进    " + K.key("map") + " 回起点", 640, 692, "400 12px " + SANS, "#6e6450", "center");
    text(ctx, "返回", 1200, 668, "600 17px " + SERIF, "#9a8c74", "center");
  };
})();
