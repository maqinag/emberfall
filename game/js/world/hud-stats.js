/* 属性面板：背包的第三页。这里只读当前数值，不改任何东西 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, SERIF = K.SERIF, SANS = K.SANS;

  function pct(v) { return (Math.round(v * 1000) / 10) + "%"; }
  function plus(m) { return (m >= 1 ? "+" : "-") + pct(Math.abs(m - 1)); }

  W.Stats = {
    // 在外面随时能开，决斗用统一数值，不让翻背包
    open: function (g) {
      if (g.duel) { G.Sound.play("click"); return false; }
      g.mode = "gear";
      g.gearFrom = "play";
      g.gearTab = 0;
      g.cursor = 0;
      G.Sound.play("click");
      return true;
    },

    base: function (p) {
      return [
        ["等级", p.level + (p.para && p.para.lv ? "  余火 " + p.para.lv : "")],
        ["生命", Math.round(p.hp) + " / " + p.maxHp],
        ["耐力", Math.round(p.maxStam)],
        ["攻击", p.atk],
        ["武器", p.wdef.name + ((p.wlevels[p.weaponId] || 0) ? " +" + p.wlevels[p.weaponId] : "")],
        ["普攻伤害", Math.round(p.power() * p.wdef.atk)],
        ["药瓶", p.flasks + " / " + p.flaskMax],
        ["龙魂", p.souls]
      ];
    },

    combat: function (p) {
      var crit = p.relicMul("crit") - 1;
      return [
        ["暴击率", pct(Math.max(0, crit))],
        ["暴击伤害", "×" + (Math.round(W.TUNE.LOOT.critBase * p.relicMul("critDmg") * 100) / 100)],
        ["攻击速度", plus(p.relicMul("speed"))],
        ["技能伤害", plus(p.relicMul("skillDmg") * p.tal("skill"))],
        ["元素伤害", plus(p.relicMul("elem"))],
        ["架势积累", plus(p.relicMul("poise") * p.tal("poise"))],
        ["余烬获取", plus(p.relicMul("ember") * p.tal("ember"))],
        ["余烬消耗", plus(p.relicMul("cost") * p.tal("skillCost"))],
        ["受到伤害", plus(p.relicMul("taken") * p.tal("taken"))],
        ["吸血", pct(p.relicMul("leech") - 1)],
        ["击杀回血", pct(p.relicMul("killHeal") - 1 + p.tal("killHeal"))],
        ["龙魂获取", plus(p.relicMul("souls"))]
      ];
    },

    sets: function (p) {
      return W.Sets.worn(p).map(function (id) {
        var d = W.Sets.def(id);
        return d ? d.name + " " + W.Sets.count(p, id) + " 件" : null;
      }).filter(Boolean);
    },

    draw: function (ctx, g) {
      var p = g.player, sets = this.sets(p), job = W.Classes.def(p);
      function column(rows, x, w, y0) {
        rows.forEach(function (r, i) {
          var y = y0 + i * 29;
          text(ctx, r[0], x, y, "400 16px " + SANS, "#a89878");
          text(ctx, String(r[1]), x + w, y, "600 17px " + SERIF, "#efe2c4", "right");
        });
      }
      text(ctx, p.def.name + (job ? " · " + job.name : ""), 200, 190, "600 22px " + SERIF, "#ffd98a");
      column(this.base(p), 200, 340, 228);
      column(this.combat(p), 620, 420, 190);
      text(ctx, "焚度 " + W.Tier.now(g) + "    " + (sets.length ? "套装：" + sets.join("  ") : "没有穿套装"), 200, 480, "400 15px " + SANS, "#7ed08a");
      var b = g.cursor === 0;
      text(ctx, (b ? "›  " : "") + "返回", 640, 544, "600 20px " + SERIF, b ? "#ffd98a" : "#9a8c74", "center");
      text(ctx, K.key("left") + " " + K.key("right") + " 切换页面    " + K.key("bag") + " 关闭", 640, 580, "400 14px " + SANS, "#6e6450", "center");
    }
  };
})();
