/* 符文：每把武器两个孔。元素符文让攻击带状态，两种元素交替打出来就是反应，这是元素流派的来源 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;

  function C() { return W.TUNE.RUNES; }

  W.Runes = {
    def: function (id) { return C().list[id]; },
    ids: function () { return Object.keys(C().list); },

    sockets: function (p, weapon) {
      var w = weapon || p.weaponId;
      return (p.socket && p.socket[w]) || [];
    },

    mul: function (p, key) {
      var m = 1;
      // 符文的 elem 是元素名，和词缀同名，只能乘数字
      this.sockets(p).forEach(function (id) { var v = W.Runes.def(id)[key]; if (typeof v === "number") m *= v; });
      return m;
    },

    give: function (p, id, n) { p.runes[id] = (p.runes[id] || 0) + (n || 1); },

    // 孔满了就替换最早的那颗，换下来的还给玩家
    insert: function (g, id) {
      var p = g.player, list = p.socket[p.weaponId] = this.sockets(p).slice();
      if (!p.runes[id] || list.indexOf(id) >= 0) { G.Sound.play("click"); return false; }
      if (list.length >= C().slots) this.give(p, list.shift());
      list.push(id);
      p.runes[id]--;
      W.GemArt.trigger(g, "socket", id, list.length - 1);
      p.recalcKeepRatio();
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    clear: function (g) {
      var p = g.player, self = this;
      this.sockets(p).forEach(function (id) { self.give(p, id); });
      p.socket[p.weaponId] = [];
      p.recalcKeepRatio();
      G.Sound.play("click");
      g.writeSave();
    },

    // 符文台：3 颗同种换 1 颗别的，不会换回同一种
    fuse: function (g, id, rnd) {
      var p = g.player, need = W.TUNE.BUILD.runeforge.fuse;
      if (!W.Build.level(p, "runeforge") || (p.runes[id] || 0) < need) { G.Sound.play("click"); return null; }
      var others = this.ids().filter(function (k) { return k !== id; }), got = others[Math.floor((rnd || Math.random)() * others.length)];
      p.runes[id] -= need;
      this.give(p, got);
      W.GemArt.trigger(g, "fuse", id);
      g.toast = "符文台换出 " + this.def(got).name;
      g.toastT = 3;
      G.Sound.play("level");
      g.writeSave();
      return got;
    },

    onHit: function (g, e, dmg) {
      var p = g.player, list = this.sockets(p), elems = [];
      var oil = W.Herbs.active(p, "oil");
      if ((!list.length && !oil) || W.Status.busy) return;
      list.forEach(function (id) {
        var d = W.Runes.def(id);
        if (d.elem) elems.push(d.elem);
        if (d.sip) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * d.sip);
      });
      if (oil && elems.indexOf("burn") < 0) elems.push("burn");
      if (!elems.length) return;
      p.elemN = (p.elemN || 0) + 1;
      var kind = elems[p.elemN % elems.length];
      W.Status.add(g, e, kind, dmg * C().power);
      if (kind === "burn") W.Moss.burn(g, e.x, e.y - 30, 60);
    },

    // 守根者必掉固定符文，保证每位英雄都能进元素玩法
    onKill: function (g, e) {
      var c = C(), id = c.bosses[e.key] || (e.elite && Math.random() < c.eliteChance ? this.ids()[U.randInt(0, this.ids().length - 1)] : null);
      if (!id) return;
      this.give(g.player, id);
      g.toast = "获得符文 " + this.def(id).name + "（在篝火镶嵌）";
      g.toastT = 4;
      G.Sound.play("loot");
    }
  };
})();
