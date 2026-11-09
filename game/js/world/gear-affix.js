/* 刷装数值：暴击、吸血、物品强度、附魔、对比、批量分解。决斗按统一数值算，都不生效 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function C() { return W.TUNE.LOOT; }
  function R() { return W.TUNE.GEAR.rarity; }

  W.Loot = {
    // 新词缀都走这里，决斗时一律当 1
    m: function (g, p, key) { return g.duel ? 1 : p.relicMul(key); },

    crit: function (g, dmg, e) {
      var p = g.player, rate = this.m(g, p, "crit") - 1;
      if (rate <= 0 || Math.random() >= rate) return dmg;
      W.ReactionArt.play(g, "crit", e.x, e.y - e.h / 2);
      g.number(e.x, e.y - e.h - 50, "暴击", "#ff6a4a");
      g.shake(5);
      return dmg * C().critBase * this.m(g, p, "critDmg");
    },

    leech: function (g, dmg) {
      var p = g.player, v = this.m(g, p, "leech") - 1;
      if (v > 0) p.hp = Math.min(p.maxHp, p.hp + Math.min(dmg * v, p.maxHp * C().leechCap));
    },

    killHeal: function (g) {
      var p = g.player, v = this.m(g, p, "killHeal") - 1;
      if (v > 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * v);
    },

    scale: function (ipow) { return 1 + ((ipow || 1) - 1) * C().perPower; },

    // 掉落强度：通关进度、焚度、深度共同决定，有一点浮动
    power: function (g, rnd) {
      var c = C(), r = g.run, v = c.base + (g.flags.act2_done ? c.act2 : 0) + (W.Tier.now(g) - 1) * W.TUNE.TIER.ipow;
      if (r) v += r.floor * c.perFloor + (r.riftLv || 0) * c.perRift;
      v += Math.floor((rnd || Math.random)() * (c.spread * 2 + 1)) - c.spread;
      return Math.max(1, Math.min(c.max, Math.round(v)));
    },

    score: function (it) {
      if (!it) return 0;
      var s = 0;
      Object.keys(it.stats).forEach(function (k) { s += Math.abs(it.stats[k] - 1); });
      return s + (it.legend ? C().legendScore : 0);
    },

    // 比身上同部位的好就是 1，差就是 -1
    compare: function (p, it) {
      var a = this.score(it), b = this.score(p.gear[it.slot]);
      return a > b ? 1 : a < b ? -1 : 0;
    },

    enchantCost: function (it) { return Math.ceil(R()[it.rarity].forge * C().enchantCut); },

    // 选中的词缀行。附魔过的装备只能继续改同一行
    enchantKey: function (it, line) {
      if (it.ench && it.stats[it.ench]) return it.ench;
      var keys = Object.keys(it.stats);
      return keys[(line || 0) % keys.length];
    },

    enchant: function (g, i, line, rnd) {
      var p = g.player, it = p.bag[i];
      rnd = rnd || Math.random;
      if (!it || !Object.keys(it.stats).length || p.dust < this.enchantCost(it)) { G.Sound.play("click"); return false; }
      var old = this.enchantKey(it, line), pool = Object.keys(W.TUNE.GEAR.stats).filter(function (k) { return k === old || !it.stats[k]; });
      var next = pool[Math.floor(rnd() * pool.length)];
      p.dust -= this.enchantCost(it);
      delete it.stats[old];
      it.stats[next] = W.Gear.statValue(next, it.rarity, rnd, it.ipow);
      it.ench = next;
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    // 传奇和套装不进批量分解，手滑赔不起
    salvageBelow: function (g, rarity) {
      var p = g.player, got = 0, keep = p.bag.filter(function (it) {
        if (it.rarity >= rarity || it.legend || it.set) return true;
        got += R()[it.rarity].dust;
        return false;
      });
      if (keep.length === p.bag.length) { G.Sound.play("click"); return 0; }
      p.dust += got;
      p.bag = keep;
      g.toast = "分解得到 " + got + " 残料";
      g.toastT = 2.5;
      G.Sound.play("coin");
      g.writeSave();
      return got;
    }
  };
})();
