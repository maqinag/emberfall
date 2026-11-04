/* 武器：获得、切换、强化。数值在 tuning.js 的 WEAPONS */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  W.Arms = {
    MAX_LEVEL: 3,

    def: function (id) { return W.TUNE.WEAPONS[id]; },

    // 每级伤害 +12%，全部攻击和技能都吃这个加成
    levelMul: function (p) { return 1 + (p.wlevels[p.weaponId] || 0) * 0.12; },

    upgradeCost: function (p, id) {
      var lv = p.wlevels[id] || 0;
      return lv >= this.MAX_LEVEL ? 0 : Math.round(120 * Math.pow(lv + 1, 1.6));
    },

    upgrade: function (p, id) {
      var c = this.upgradeCost(p, id);
      if (!c || p.souls < c) return false;
      p.souls -= c;
      p.wlevels[id] = (p.wlevels[id] || 0) + 1;
      return true;
    },

    // 第 slot 把专属武器：断誓者给第二把，内庭宝箱给第三把。主角没有这一把就返回 null
    give: function (p, slot) {
      var id = W.TUNE.HERO_WEAPONS[p.id][slot];
      if (!id || p.weapons.indexOf(id) >= 0) return null;
      p.weapons.push(id);
      return this.def(id);
    },

    cycle: function (p) {
      if (p.weapons.length < 2) return false;
      p.equip(p.weapons[(p.weapons.indexOf(p.weaponId) + 1) % p.weapons.length]);
      return true;
    },

    menu: function (g) {
      var p = g.player, inp = g.input, n = p.weapons.length + 1;
      g.menu(n, "up", "down");
      var back = inp.pausePress || (inp.interactPress && g.cursor === p.weapons.length);
      if (back) { g.mode = "rest"; g.cursor = 4; return; }
      var id = p.weapons[g.cursor];
      if (!id) return;
      if (inp.interactPress) { p.equip(id); G.Sound.play("click"); g.writeSave(); }
      if (inp.skillPress) {
        if (this.upgrade(p, id)) { G.Sound.play("level"); g.writeSave(); } else G.Sound.play("click");
      }
    }
  };
})();
