/* 宝石：库存在 p.gems，镶嵌在装备的 item.gems。装备孔数按品质即时算，旧装备不用迁移 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function C() { return W.TUNE.GEMS; }

  function parse(id) {
    var m = /^([a-z]+):([1-5])$/.exec(String(id));
    return m && C().list[m[1]] ? { color: m[1], tier: Number(m[2]) } : null;
  }

  function count(v) { var n = Math.floor(Number(v)); return n > 0 ? Math.min(n, C().max) : 0; }

  W.Gems = {
    parse: parse,

    id: function (color, tier) { return color + ":" + tier; },

    name: function (id) {
      var d = parse(id);
      return d ? C().tiers[d.tier - 1] + C().list[d.color].name : "";
    },

    col: function (id) { var d = parse(id); return d ? C().list[d.color].col : "#888"; },

    // 一颗宝石的乘数，比如红玉 +1% 是 1.01，皇家红玉是 1.08
    value: function (id) {
      var d = parse(id);
      return d ? 1 + C().list[d.color].base * C().mul[d.tier - 1] : 1;
    },

    desc: function (id) {
      var d = parse(id), l = d && C().list[d.color];
      if (!d) return "";
      var pct = Math.round(l.base * C().mul[d.tier - 1] * 10000) / 100;
      return l.desc + " +" + pct + "%";
    },

    holes: function (it) {
      return it ? (C().holes[it.rarity] || 0) : 0;
    },

    // 装备上真正生效的宝石，坏数据和超过孔数的部分都不算
    on: function (it) {
      if (!it || !Array.isArray(it.gems)) return [];
      return it.gems.filter(function (id) { return !!parse(id); }).slice(0, this.holes(it));
    },

    load: function (p, save) {
      var s = (save && save.gems) || {}, out = {};
      Object.keys(s).forEach(function (id) { if (parse(id) && count(s[id])) out[id] = count(s[id]); });
      p.gems = out;
      var self = this;
      var all = (p.gear ? Object.keys(p.gear).map(function (k) { return p.gear[k]; }) : []).concat(p.bag || []);
      all.forEach(function (it) { if (it) it.gems = Array.isArray(it.gems) ? it.gems.filter(function (id) { return !!parse(id); }).slice(0, self.holes(it)) : []; });
    },

    have: function (p, id) { return count(p.gems && p.gems[id]); },

    give: function (p, id, n) {
      if (!parse(id)) return false;
      p.gems = p.gems || {};
      p.gems[id] = Math.min(C().max, count(p.gems[id]) + (Math.floor(n) || 1));
      return true;
    },

    mul: function (p, key) {
      var m = 1, self = this, L = C().list;
      W.Gear.SLOTS.forEach(function (s) {
        self.on(p.gear && p.gear[s]).forEach(function (id) { if (L[parse(id).color].key === key) m *= self.value(id); });
      });
      return m;
    },

    // 镶进已穿着的装备
    socket: function (g, slot, id) {
      var p = g.player, it = p.gear[slot];
      if (!it || !parse(id) || this.have(p, id) < 1 || this.on(it).length >= this.holes(it) || (it.gems || []).length >= this.holes(it)) { G.Sound.play("click"); return false; }
      it.gems = this.on(it).concat([id]);
      p.gems[id]--;
      p.recalcKeepRatio();
      G.Sound.play("level");
      g.writeSave();
      if (W.GemArt) W.GemArt.trigger(g, "socket", id, slot, this.on(it).length - 1);
      return true;
    },

    cost: function (id) { var d = parse(id); return d ? d.tier * C().unsocket : 0; },

    unsocket: function (g, slot, index) {
      var p = g.player, it = p.gear[slot], list = this.on(it), id = list[index];
      if (!id || p.dust < this.cost(id)) { G.Sound.play("click"); return false; }
      p.dust -= this.cost(id);
      list.splice(index, 1);
      it.gems = list;
      this.give(p, id, 1);
      p.recalcKeepRatio();
      G.Sound.play("click");
      g.writeSave();
      return true;
    },

    // 三颗同色同品阶换一颗高一阶的
    fuse: function (g, id) {
      var p = g.player, d = parse(id);
      if (!d || d.tier >= C().tiers.length || this.have(p, id) < C().fuse) { G.Sound.play("click"); return null; }
      p.gems[id] -= C().fuse;
      var up = this.id(d.color, d.tier + 1);
      this.give(p, up, 1);
      g.toast = "合成 " + this.name(up);
      g.toastT = 3;
      G.Sound.play("level");
      g.writeSave();
      if (W.GemArt) W.GemArt.trigger(g, "fuse", id, null, null, up);
      return up;
    },

    roll: function (rnd, tierBase, upChance) {
      rnd = rnd || Math.random;
      var colors = Object.keys(C().list), tier = tierBase || 1;
      if (tier < C().tiers.length && rnd() < upChance) tier++;
      return this.id(colors[Math.floor(rnd() * colors.length)], tier);
    },

    // 精英小概率掉，BOSS 固定掉，直接进库存
    onKill: function (g, e) {
      if (e.summoned || (!e.isBoss && !e.elite)) return;
      var c = C().drop, n = e.isBoss ? c.boss : (Math.random() < c.elite ? 1 : 0);
      for (var i = 0; i < n; i++) {
        var id = this.roll(null, e.isBoss ? 2 : 1, e.isBoss ? c.bossUp : c.up);
        this.give(g.player, id, 1);
        g.number(e.x + (i - (n - 1) / 2) * 50, e.y - e.h - 80, this.name(id), this.col(id));
      }
    }
  };
})();
