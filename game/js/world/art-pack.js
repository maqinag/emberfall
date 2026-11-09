/* 美术交付的单图和序列帧：直接读文件，后台分批加载。图没到时返回空，调用方继续用程序画的占位 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;
  var ROOT = "assets/", PARALLEL = 6;
  var SEQ = {
    crate_break: ["props", 4], orb: ["props", 4], emberdoor: ["props", 8], levelup: ["fx", 12],
    ripple: ["fx", 8], sweep: ["fx", 8], burst: ["fx", 8], blizzard: ["fx", 8], inferno: ["fx", 8],
    uplift: ["fx", 6], perfect: ["fx", 6],
    third_shield: ["fx", 6], third_quake: ["fx", 6], third_thrust: ["fx", 6], third_blade: ["fx", 6],
    third_volley: ["fx", 6], third_flare: ["fx", 6], third_frost: ["fx", 6]
  };
  var ONE = {
    props: ["crate_big", "crate_small"],
    fx: ["fan_arrow"],
    ui: ["skin_panel", "skin_title", "skin_divider", "skin_selection", "skin_button", "skin_button_pressed", "skin_scroll_track", "skin_scroll_thumb", "dialog", "nameplate", "title_bg", "logo", "select_card", "dead_bg", "ending_bg", "bar_boss", "bar_poise", "stat_stamina", "stat_posture", "stat_attack", "stat_health", "paragon", "tier_badge", "quest_kill", "quest_explore", "quest_elite", "quest_wave", "quest_coop", "quest_pet", "quest_build", "quest_lore", "challenge_corridor1", "challenge_corridor2", "challenge_arena", "challenge_deep", "challenge_rush", "challenge_rift", "challenge_ng", "challenge_duel", "avatar_vanguard", "avatar_ranger", "avatar_mage", "flask", "stat_crit", "stat_speed", "stat_skill", "stat_element", "stat_leech", "stat_cost", "stat_heal", "stat_souls",
      "level_banner", "xp_bar", "bubble", "chat_box", "rift_key", "map_boss_alive", "map_boss_defeated", "map_campfire", "map_current",
      "relic_ember_ring", "relic_iron_heart", "relic_wind_boots", "relic_hunter_fang", "relic_soul_cup", "relic_breaker", "relic_echo_bell",
      "slot_head", "slot_body", "slot_hands", "slot_legs", "slot_ring", "slot_rune", "slot_trinket",
      "rarity_crude", "rarity_fine", "rarity_treasured", "rarity_heirloom", "rarity_legendary",
      "set_bloodtide", "set_oathguard", "set_thunder", "set_wind", "set_frost", "set_ashsoul"]
  };
  // 武器第三段的种类对应的序列
  var THIRD = { bash: "third_shield", wave: "third_quake", thrust: "third_thrust", spin: "third_blade", volley: "third_volley", burst: "third_flare", ring: "third_frost" };
  var RARITY = ["rarity_crude", "rarity_fine", "rarity_treasured", "rarity_heirloom", "rarity_legendary"];
  var SETS = { bloodwave: "set_bloodtide", oathguard: "set_oathguard", stormcall: "set_thunder", windstep: "set_wind", frostbite: "set_frost", cindersoul: "set_ashsoul" };
  var SLOTS = { head: "slot_head", body: "slot_body", hands: "slot_hands", legs: "slot_legs", ring: "slot_ring", sigil: "slot_rune", charm: "slot_trinket" };

  var images = {}, queue = [], running = 0, loaded = 0, failed = 0;

  function pad(i) { return (i < 10 ? "0" : "") + i; }

  function files() {
    var out = [];
    ["ui", "props"].forEach(function (d) { ONE[d].forEach(function (n) { out.push([n, d + "/" + n + ".png"]); }); });
    for (var e = 0; e < 16; e++) out.push(["emote_" + pad(e), "ui/emote_" + pad(e) + ".png"]);
    ONE.fx.forEach(function (n) { out.push([n, "fx/" + n + ".png"]); });
    Object.keys(SEQ).forEach(function (n) {
      for (var i = 1; i <= SEQ[n][1]; i++) out.push([n + "_" + pad(i), SEQ[n][0] + "/" + n + "_" + pad(i) + ".png"]);
    });
    return out;
  }

  function pump() {
    while (running < PARALLEL && queue.length) one(queue.shift());
  }

  function one(f) {
    var im = new Image();
    running++;
    im.onload = function () { images[f[0]] = im; loaded++; running--; pump(); };
    im.onerror = function () { failed++; running--; pump(); if (window.console) console.warn("[art] 缺图", f[1]); };
    im.src = ROOT + f[1];
  }

  var A = W.ArtPack = {
    THIRD: THIRD,
    files: files,
    stats: function () { return { loaded: loaded, failed: failed, total: files().length, waiting: queue.length + running }; },

    start: function () {
      if (this.started) return;
      this.started = true;
      queue = files();
      pump();
    },

    img: function (name) { return images[name] || null; },

    // p 是 0～1 的进度
    frame: function (name, p) {
      var s = SEQ[name];
      if (!s) return null;
      var i = Math.min(s[1], Math.floor(U.clamp(p, 0, 0.9999) * s[1]) + 1);
      return images[name + "_" + pad(i)] || null;
    },

    cycle: function (name, t, fps) {
      var s = SEQ[name];
      return s ? images[name + "_" + pad(Math.floor(t * fps) % s[1] + 1)] || null : null;
    },

    ready: function (name) { return !!images[name + "_01"]; },

    // 九宫格：四角不拉伸。cut 是 [左, 上, 右, 下]，单位是源图像素
    nine: function (ctx, name, x, y, w, h, cut, k) {
      var im = images[name];
      if (!im) return false;
      var l = cut[0], t = cut[1], r = cut[2], b = cut[3], sw = im.naturalWidth, sh = im.naturalHeight, s = k || 1;
      var L = l * s, T = t * s, R = r * s, B = b * s, mw = Math.max(0, w - L - R), mh = Math.max(0, h - T - B);
      var cols = [[0, l, x, L], [l, sw - l - r, x + L, mw], [sw - r, r, x + L + mw, R]];
      var rows = [[0, t, y, T], [t, sh - t - b, y + T, mh], [sh - b, b, y + T + mh, B]];
      rows.forEach(function (q) { cols.forEach(function (c) { ctx.drawImage(im, c[0], q[0], c[1], q[1], c[2], q[2], c[3], q[3]); }); });
      return true;
    },

    // 播放一段序列帧。图没到返回 false，调用方走占位特效
    play: function (g, name, x, y, o) {
      if (!this.ready(name)) return false;
      o = o || {};
      g.fx.push({ kind: "seq", name: name, x: x, y: y, t: o.delay ? -o.delay : 0, life: o.life || 0.4, w: o.w || 160, h: o.h || 160, dir: o.dir || 1, ground: !!o.ground, add: !!o.add, actor: o.actor });
      return true;
    },

    // 由 W.CombatArt.effect 调用，已平移到特效位置
    drawFx: function (ctx, f, p) {
      var im = this.frame(f.name, p);
      if (!im) return;
      ctx.globalAlpha = Math.min(1, (1 - p) * 4); // 外层按进度淡出太早，这里只在最后四分之一淡
      if (f.add) ctx.globalCompositeOperation = "lighter";
      ctx.scale(f.dir, 1);
      ctx.drawImage(im, -f.w / 2, f.ground ? -f.h : -f.h / 2, f.w, f.h);
    },

    // 清场技能。返回 true 表示序列帧接管了画面
    aoe: function (g, id, x, y, dir, look) {
      if (!this.ready(id)) return false;
      var d = null, o = look || {};
      Object.keys(W.TUNE.SKILLS).some(function (h) { d = W.TUNE.SKILLS[h].filter(function (s) { return s.id === id; })[0]; return !!d; });
      if (!d) return false;
      var r = o.area || d.area, i;
      if (id === "ripple") {
        for (i = 0; i < d.count; i++) this.play(g, id, x + dir * (i + 1) * d.step, y + d.step * 0.5, { delay: i * d.gap, life: 0.42, w: d.step * 2, h: d.step * 2, dir: dir, ground: true });
      } else if (id === "blizzard") {
        var cx = o.centerX === undefined ? x + dir * d.reach : o.centerX;
        for (i = 0; i < d.count; i++) this.play(g, id, cx, y + 60, { delay: i * d.gap, life: 0.5, w: r * 2, h: r * 1.33, dir: dir, ground: true });
      } else if (id === "sweep" || id === "inferno") {
        // 炼狱的火焰在帧的中部，要下移才贴地；横扫就是腰部高度
        this.play(g, id, x, y + (id === "inferno" ? r * 0.27 : 0), { life: 0.5, w: r * 2, h: r * 0.75, dir: dir, ground: true });
      } else return false; // 扇射和爆裂箭的画面在弹道上
      return true;
    },

    third: function (g, p, kind, dir) {
      return this.play(g, THIRD[kind], p.x + dir * 70, p.y - 44, { life: 0.3, w: 240, h: 120, dir: dir });
    },

    // 背包格子：稀有度边框和套装角标
    badge: function (ctx, it, x, y, size) {
      if (!it) return;
      var fr = images[RARITY[it.rarity]], set = it.set && images[SETS[it.set]];
      if (fr) ctx.drawImage(fr, x - size / 2 - 3, y - size / 2 - 3, size + 6, size + 6);
      if (set) ctx.drawImage(set, x + size / 2 - 18, y + size / 2 - 18, 20, 20);
    },

    emptySlot: function (ctx, slot, x, y, size) {
      var im = images[SLOTS[slot]];
      if (im) ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
    }
  };

  // 扇射的箭用美术的单图
  var projectile = W.CombatArt.projectile;
  W.CombatArt.projectile = function (c, s) {
    var im = s && s.vfx === "fan" && images.fan_arrow;
    if (!im) return projectile.apply(this, arguments);
    c.save();
    c.translate(s.x, s.y);
    c.rotate(Math.atan2(s.vy, s.vx));
    c.drawImage(im, -44, -11, 88, 22);
    c.restore();
    return true;
  };

  // 爆裂箭命中时的爆炸
  var impact = W.Feel.impact;
  W.Feel.impact = function (g, s) {
    if (s.owner === "hero" && s.vfx === "burst" && A.play(g, "burst", s.x, s.y, { life: 0.5, w: (s.blast || 200) * 2, h: (s.blast || 200) * 2 })) return;
    impact.apply(this, arguments);
  };
})();
