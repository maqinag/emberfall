/* 天赋：每级 1 点，三条分支各 4 层，从上往下解锁。mods 里 *Mul 类相乘，其余相加 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  var SHARED = [
    {
      id: "might", name: "战意", nodes: [
        { id: "m1", name: "淬锋", desc: "攻击 +10%", mods: { atk: 1.1 } },
        { id: "m2", name: "嗜战", desc: "命中积攒的余烬 +30%", mods: { ember: 1.3 } },
        { id: "m3", name: "残血之怒", desc: "生命低于 35% 时攻击 +30%", mods: { wrath: 1.3 } },
        { id: "m4", name: "猎魂", desc: "击杀敌人回复 5% 生命", mods: { killHeal: 0.05 } }
      ]
    },
    {
      id: "grit", name: "韧性", nodes: [
        { id: "g1", name: "厚血", desc: "最大生命 +15%", mods: { hp: 1.15 } },
        { id: "g2", name: "绵息", desc: "最大耐力 +20%", mods: { stam: 1.2 } },
        { id: "g3", name: "余药", desc: "药瓶上限 +1", mods: { flasks: 1 } },
        { id: "g4", name: "良药", desc: "喝药多回复 15% 生命", mods: { heal: 0.15 } }
      ]
    }
  ];

  var SPEC = {
    vanguard: {
      id: "spec", name: "铁壁", nodes: [
        { id: "v1", name: "坚盾", desc: "格挡承受的伤害 -40%", mods: { guard: 0.6 } },
        { id: "v2", name: "精准", desc: "弹反窗口 +0.06 秒，弹反回复 5% 生命", mods: { parry: 0.06, parryHeal: 0.05 } },
        { id: "v3", name: "反击", desc: "弹反后 3 秒内，下一击伤害 ×2.5", mods: { riposte: 1.5 } },
        { id: "v4", name: "裂地", desc: "第三段伤害提高，技能伤害 +30%", mods: { finisher: 0.7, skill: 1.3 } }
      ]
    },
    ranger: {
      id: "spec", name: "逐风", nodes: [
        { id: "r1", name: "轻足", desc: "跑速 +12%", mods: { run: 1.12 } },
        { id: "r2", name: "灵闪", desc: "闪避耗耐力 -30%，无敌时间 +0.06 秒", mods: { dodge: 0.7, iframe: 0.06 } },
        { id: "r3", name: "穿云", desc: "普通箭可以贯穿敌人", mods: { pierce: 1 } },
        { id: "r4", name: "风跃", desc: "拥有余烬跃时，空中多跳一次", mods: { airJump: 1 } }
      ]
    },
    mage: {
      id: "spec", name: "烬语", nodes: [
        { id: "s1", name: "余烬之心", desc: "技能消耗 -25%", mods: { skillCost: 0.75 } },
        { id: "s2", name: "烬爆", desc: "法球命中时爆炸，波及周围", mods: { orbBlast: 76 } },
        { id: "s3", name: "长障", desc: "烬障更持久，挡下攻击回复 25 余烬", mods: { barrier: 0.45, barrierEmber: 25 } },
        { id: "s4", name: "陨星", desc: "技能伤害 +50%", mods: { skill: 1.5 } }
      ]
    }
  };

  var MULT = { atk: 1, ember: 1, wrath: 1, hp: 1, stam: 1, guard: 1, skill: 1, run: 1, dodge: 1, skillCost: 1 };

  W.Talents = {
    RESET_COST: 100,

    branches: function (heroId) { return SHARED.concat([SPEC[heroId]]); },

    node: function (heroId, id) {
      var list = this.branches(heroId);
      for (var b = 0; b < list.length; b++) {
        for (var n = 0; n < list[b].nodes.length; n++) {
          if (list[b].nodes[n].id === id) return { branch: list[b], tier: n, node: list[b].nodes[n] };
        }
      }
      return null;
    },

    points: function (p) { return p.level - 1 + p.bonusPts - p.talents.length; },

    // 能学：有点数、没学过、上一层已学
    can: function (p, id) {
      var f = this.node(p.id, id);
      if (!f || p.talents.indexOf(id) >= 0 || this.points(p) <= 0) return false;
      return f.tier === 0 || p.talents.indexOf(f.branch.nodes[f.tier - 1].id) >= 0;
    },

    learn: function (p, id) {
      if (!this.can(p, id)) return false;
      p.talents.push(id);
      p.recalcKeepRatio();
      return true;
    },

    reset: function (p) {
      if (!p.talents.length || p.souls < this.RESET_COST) return false;
      p.souls -= this.RESET_COST;
      p.talents = [];
      p.recalcKeepRatio();
      return true;
    },

    // 合并已学天赋的效果，乘法项连乘，其余相加
    value: function (p, key) {
      var v = MULT[key] ? 1 : 0;
      for (var i = 0; i < p.talents.length; i++) {
        var f = this.node(p.id, p.talents[i]), m = f && f.node.mods[key];
        if (m === undefined) continue;
        if (MULT[key]) v *= m; else v += m;
      }
      return v;
    },

    // 菜单：列是分支，行是层；最后一行放重置和返回
    menu: function (g) {
      var inp = g.input, p = g.player, c = g.tcur;
      if (inp.leftPress) c.col = (c.col + 2) % 3;
      if (inp.rightPress) c.col = (c.col + 1) % 3;
      if (inp.upPress) c.row = (c.row + 4) % 5;
      if (inp.downPress) c.row = (c.row + 1) % 5;
      if (inp.leftPress || inp.rightPress || inp.upPress || inp.downPress) G.Sound.play("click");
      var back = false;
      if (inp.pausePress) back = true;
      if (inp.interactPress) {
        if (c.row === 4) {
          if (c.col === 1) back = true;
          else if (this.reset(p)) { G.Sound.play("level"); g.writeSave(); } else G.Sound.play("click");
        } else if (this.learn(p, this.branches(p.id)[c.col].nodes[c.row].id)) {
          G.Sound.play("level");
          g.writeSave();
        } else {
          G.Sound.play("click");
        }
      }
      if (back) { g.mode = "rest"; g.cursor = 3; }
    }
  };
})();
