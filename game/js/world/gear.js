/* 装备：七个部位，随机属性。属性都是倍率，汇入 relicMul，决斗按统一数值算所以不受影响 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, U = G.U;
  var SLOTS = ["head", "body", "hands", "legs", "ring", "sigil", "charm"];
  var GRAVITY = 1400, PICK_R = 70, RISE = -420;
  var uid = 0;

  function C() { return W.TUNE.GEAR; }

  function pick(list, rnd) { return list[Math.floor(rnd() * list.length)]; }

  function statValue(key, rarity, rnd, ipow) {
    var s = C().stats[key], k = C().rarity[rarity].pow * W.Loot.scale(ipow), v = (s.min + (s.max - s.min) * rnd()) * k;
    // 减伤写成小于 1 的倍率，其余大于 1。减伤不能减到没有
    return Math.round((s.less ? Math.max(W.TUNE.LOOT.lessFloor, 1 - v) : 1 + v) * 1000) / 1000;
  }

  function rollStats(rarity, rnd, ipow) {
    var keys = Object.keys(C().stats), stats = {}, n = C().rarity[rarity].lines;
    for (var i = 0; i < n && keys.length; i++) {
      var k = keys.splice(Math.floor(rnd() * keys.length), 1)[0];
      stats[k] = statValue(k, rarity, rnd, ipow);
    }
    return stats;
  }

  function flash(g, msg) { g.toast = msg; g.toastT = 3.5; }

  var S = W.Gear = {
    SLOTS: SLOTS,
    statValue: statValue,

    // 旧存档没有这些字段
    load: function (p, save) {
      var s = save || {};
      p.gear = s.gear || {};
      p.bag = s.bag || [];
      p.dust = s.dust || 0;
      p.runes = s.runes || {};
      p.socket = s.socket || {};
    },

    roll: function (rarity, slot, rnd, ipow) {
      rnd = rnd || Math.random;
      var at = slot || pick(SLOTS, rnd), c = C();
      return { id: Date.now().toString(36) + (++uid), slot: at, rarity: rarity, name: c.rarity[rarity].name + c.names[at], ipow: ipow || 1, stats: rollStats(rarity, rnd, ipow) };
    },

    mul: function (p, key) {
      var m = 1;
      SLOTS.forEach(function (s) {
        var it = p.gear && p.gear[s];
        if (it && it.stats[key]) m *= it.stats[key];
      });
      return m * W.Sets.mul(p, key) * W.Gems.mul(p, key);
    },

    lines: function (it) {
      var D = C().stats;
      return Object.keys(it.stats).map(function (k) {
        var pct = Math.round(Math.abs(it.stats[k] - 1) * 1000) / 10;
        return D[k].name + (D[k].less ? " -" : " +") + pct + "%";
      });
    },

    // 掉落档次：src 是 {boss, elite}
    tier: function (src, rnd) {
      var d = C().drop, r = (rnd || Math.random)();
      if (src.boss) return r < d.bossEpic ? 3 : 2;
      if (src.elite) return r < d.eliteRare ? 2 : 1;
      if (r < d.mobChance * d.mobGood) return 1;
      return r < d.mobChance ? 0 : -1;
    },

    onKill: function (g, e) {
      if (!g.flags.elements) return;
      W.Gems.onKill(g, e);
      var src = { boss: e.isBoss, elite: e.elite }, n = e.isBoss ? C().drop.bossCount + W.Tier.bossCount(g) : 1;
      if (e.summoned) return;
      for (var i = 0; i < n; i++) {
        var r = this.tier(src);
        if (r < 0 && Math.random() < W.Tier.extra(g)) r = 0;
        // 深根越深掉得越好
        if (r >= 0 && g.run && g.run.def.kind === "deep" && g.run.floor >= W.TUNE.DEEP.rareFrom) r = Math.min(3, r + 1);
        if (r >= 0) this.spawn(g, e.x + (i - (n - 1) / 2) * 60, e.y - 30, W.Sets.bless(this.roll(r, null, null, W.Loot.power(g)), g.player.id));
      }
      W.Runes.onKill(g, e);
      W.Legend.maybe(g, e);
    },

    spawn: function (g, x, y, item) {
      g.loot.push({ x: x, y: y, vy: RISE, item: item, t: 0 });
    },

    // 背包满了就地分解，东西不会白丢
    take: function (g, item) {
      var p = g.player, c = C();
      if (p.bag.length >= c.bag) {
        p.dust += c.rarity[item.rarity].dust;
        flash(g, "背包满了，" + item.name + " 分解成残料");
        return false;
      }
      p.bag.unshift(item);
      if (item.legend) W.Roster.note("legends", item.legend);
      flash(g, "获得 " + item.name);
      G.Sound.play("loot");
      return true;
    },

    tick: function (g, dt) {
      var p = g.player, floor = g.room.floor * T;
      for (var i = g.loot.length - 1; i >= 0; i--) {
        var l = g.loot[i];
        l.t += dt;
        l.vy += GRAVITY * dt;
        l.y = Math.min(floor - 12, l.y + l.vy * dt);
        if (l.t > 0.35 && Math.hypot(l.x - p.x, l.y - p.y + 30) < PICK_R) {
          this.take(g, l.item);
          g.loot.splice(i, 1);
          g.writeSave();
        }
      }
    },

    // 离开房间时掉在地上的自动收走，不用走回去捡
    sweep: function (g) {
      (g.loot || []).forEach(function (l) { S.take(g, l.item); });
      g.loot = [];
    },

    draw: function (ctx, g, t) {
      W.Horde.draw(ctx, g, t);
      g.loot.forEach(function (l) {
        var col = C().rarity[l.item.rarity].col, a = 0.35 + Math.sin(t * 4) * 0.12;
        ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = "lighter";
        var beam = W.TerrainArt && W.TerrainArt.draw(ctx, "loot_beam_" + l.item.rarity, l.x - 32, l.y - 150, 64, 150);
        ctx.restore();
        if (!beam) { ctx.fillStyle = U.rgba(col, a); ctx.fillRect(l.x - 3, l.y - 150, 6, 150); }
        if (!(W.TerrainArt && W.TerrainArt.draw(ctx, "loot_bag", l.x - 18, l.y - 30, 36, 32))) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(l.x, l.y, 7, 0, 7);
          ctx.fill();
        }
      });
    },

    equip: function (g, i) {
      var p = g.player, it = p.bag[i];
      if (!it) return false;
      var old = p.gear[it.slot];
      p.gear[it.slot] = it;
      p.bag.splice(i, 1);
      if (old) p.bag.splice(i, 0, old);
      p.recalcKeepRatio();
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    salvage: function (g, i) {
      var p = g.player, it = p.bag[i];
      if (!it) return false;
      p.dust += C().rarity[it.rarity].dust;
      p.bag.splice(i, 1);
      G.Sound.play("coin");
      g.writeSave();
      return true;
    },

    forgeCost: function (it) { return C().rarity[it.rarity].forge; },

    // 重铸：花残料重掷属性，刷到的装备永远还有下一步
    forge: function (g, i) {
      var p = g.player, it = p.bag[i];
      if (!it || p.dust < this.forgeCost(it)) { G.Sound.play("click"); return false; }
      p.dust -= this.forgeCost(it);
      it.stats = rollStats(it.rarity, Math.random, it.ipow);
      delete it.ench;
      G.Sound.play("level");
      g.writeSave();
      return true;
    }
  };
})();
