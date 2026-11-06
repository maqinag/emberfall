/* 天赋：每级 1 点，在蛛网上向外生长。这个文件放旧版的三条分支数据和学习规则，网的结构在 talent-web.js。MULT 里的键相乘，其余相加 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  var SHARED = [
    {
      id: "might", name: "战意", nodes: [
        { id: "m1", name: "淬锋", desc: "攻击 +10%", mods: { atk: 1.1 } },
        { id: "m2", name: "嗜战", desc: "命中积攒的余烬 +30%", mods: { ember: 1.3 } },
        { id: "m3", name: "残血之怒", desc: "生命低于 35% 时攻击 +30%", mods: { wrath: 1.3 } },
        { id: "m4", name: "猎魂", desc: "击杀敌人回复 5% 生命", mods: { killHeal: 0.05 } },
        { id: "m5a", row: 4, name: "连斩", desc: "连续命中 3 次后，下一击伤害 +40%", mods: { streak: 1 } },
        { id: "m5b", row: 4, name: "蓄势", desc: "蓄力快 30%，重击伤害 +40%", mods: { chargeTime: 0.7, chargeDmg: 1.4 } },
        { id: "m6a", row: 5, name: "破甲", desc: "积累的架势 +30%", mods: { poise: 1.3 } },
        { id: "m6b", row: 5, name: "处决者", desc: "处决伤害 +30%，多回复 40 余烬", mods: { execDmg: 1.3, execEmber: 40 } }
      ]
    },
    {
      id: "grit", name: "韧性", nodes: [
        { id: "g1", name: "厚血", desc: "最大生命 +15%", mods: { hp: 1.15 } },
        { id: "g2", name: "绵息", desc: "最大耐力 +20%", mods: { stam: 1.2 } },
        { id: "g3", name: "余药", desc: "药瓶上限 +1", mods: { flasks: 1 } },
        { id: "g4", name: "良药", desc: "喝药多回复 15% 生命", mods: { heal: 0.15 } },
        { id: "g5a", row: 4, name: "不屈", desc: "致死时留 1 点生命，歇脚后才恢复（决斗无效）", mods: { undying: 1 } },
        { id: "g5b", row: 4, name: "铁骨", desc: "受到伤害 -12%（决斗无效）", mods: { taken: 0.88 } },
        { id: "g6a", row: 5, name: "速饮", desc: "喝药快 40%", mods: { drink: 0.6 } },
        { id: "g6b", row: 5, name: "烬甲", desc: "余烬满时受到伤害 -20%（决斗无效）", mods: { emberArmor: 0.8 } }
      ]
    }
  ];

  var SPEC = {
    vanguard: {
      id: "spec", name: "铁壁", nodes: [
        { id: "v1", name: "坚盾", desc: "格挡承受的伤害 -40%", mods: { guard: 0.6 } },
        { id: "v2", name: "精准", desc: "弹反窗口 +0.06 秒，弹反回复 5% 生命", mods: { parry: 0.06, parryHeal: 0.05 } },
        { id: "v3", name: "反击", desc: "弹反后 3 秒内，下一击伤害 ×2.5", mods: { riposte: 1.5 } },
        { id: "v4", name: "裂地", desc: "第三段伤害提高，技能伤害 +30%", mods: { finisher: 0.7, skill: 1.3 } },
        { id: "v5a", row: 4, name: "盾猛", desc: "格挡的耐力消耗 -40%", mods: { guardCost: 0.6 } },
        { id: "v5b", row: 4, name: "荆棘", desc: "格挡时反弹 50% 伤害", mods: { thorns: 0.5 } },
        { id: "v6a", row: 5, name: "余震", desc: "裂地和旋斩范围 +35%", mods: { skillArea: 1.35 } },
        { id: "v6b", row: 5, name: "战魂", desc: "战吼回复 15% 生命", mods: { warSoul: 0.15 } }
      ]
    },
    ranger: {
      id: "spec", name: "逐风", nodes: [
        { id: "r1", name: "轻足", desc: "跑速 +12%", mods: { run: 1.12 } },
        { id: "r2", name: "灵闪", desc: "闪避耗耐力 -30%，无敌时间 +0.06 秒", mods: { dodge: 0.7, iframe: 0.06 } },
        { id: "r3", name: "穿云", desc: "普通箭可以贯穿敌人", mods: { pierce: 1 } },
        { id: "r4", name: "风跃", desc: "拥有余烬跃时，空中多跳一次", mods: { airJump: 1 } },
        { id: "r5a", row: 4, name: "连珠", desc: "每第 3 箭多射一支", mods: { volley: 1 } },
        { id: "r5b", row: 4, name: "猎手", desc: "对减速的敌人伤害 +35%", mods: { hunter: 1.35 } },
        { id: "r6a", row: 5, name: "密雨", desc: "箭雨多落 3 支箭", mods: { rainPlus: 3 } },
        { id: "r6b", row: 5, name: "回气", desc: "烟步回满耐力", mods: { smokeStam: 1 } }
      ]
    },
    mage: {
      id: "spec", name: "烬语", nodes: [
        { id: "s1", name: "余烬之心", desc: "技能消耗 -25%", mods: { skillCost: 0.75 } },
        { id: "s2", name: "烬爆", desc: "法球命中时爆炸，波及周围", mods: { orbBlast: 76 } },
        { id: "s3", name: "长障", desc: "烬障更持久，挡下攻击回复 25 余烬", mods: { barrier: 0.45, barrierEmber: 25 } },
        { id: "s4", name: "陨星", desc: "技能伤害 +50%", mods: { skill: 1.5 } },
        { id: "s5a", row: 4, name: "寒髓", desc: "法球命中后减速敌人", mods: { orbChill: 1.5 } },
        { id: "s5b", row: 4, name: "过载", desc: "余烬高于 60 时法球伤害 +25%", mods: { overload: 1.25 } },
        { id: "s6a", row: 5, name: "连环", desc: "烬链多连 2 个目标", mods: { chainPlus: 2 } },
        { id: "s6b", row: 5, name: "星坠", desc: "陨星爆炸范围 +40%", mods: { meteorArea: 1.4 } }
      ]
    }
  };

  var MULT = {
    atk: 1, ember: 1, wrath: 1, hp: 1, stam: 1, guard: 1, skill: 1, run: 1, dodge: 1, skillCost: 1, poise: 1, chargeTime: 1, chargeDmg: 1,
    execDmg: 1, taken: 1, emberArmor: 1, drink: 1, guardCost: 1, skillArea: 1, hunter: 1, overload: 1, meteorArea: 1
  };

  var WEBKEYS = { crit: 1, critDmg: 1, speed: 1, skillDmg: 1, elem: 1, leech: 1 };
  Object.keys(WEBKEYS).forEach(function (k) { MULT[k] = 1; });

  W.Talents = {
    RESET_COST: 100,
    // 旧版的三条分支数据，蛛网用它们当主节点，id 不变
    LEGACY: { shared: SHARED, spec: SPEC },
    // 这些属性只来自天赋，会汇入 relicMul，其余的由各自的地方直接读 tal
    WEBKEYS: WEBKEYS,

    web: function (heroId) { return W.TalentWeb.get(heroId); },

    node: function (heroId, id) { var n = this.web(heroId).byId[id]; return n ? { node: n } : null; },

    has: function (p, id) { return p.talents.indexOf(id) >= 0; },

    // 起点永远算已到达
    reached: function (p, id) { return id === "start" || this.has(p, id); },

    keystones: function (p) {
      var web = this.web(p.id);
      return p.talents.filter(function (t) { return web.byId[t] && web.byId[t].kind === "keystone"; }).length;
    },

    points: function (p) { return p.level - 1 + p.bonusPts - p.talents.length - (p.perks ? p.perks.length : 0) - (W.Refine ? W.Refine.spent(p) : 0); },

    // 不能学的原因，界面和提示用。能学返回空
    why: function (p, id) {
      var n = this.web(p.id).byId[id];
      if (!n) return "没有这个天赋";
      if (n.kind === "start") return "这是起点";
      if (this.has(p, id)) return "已学会";
      if (this.points(p) <= 0) return "点数不足";
      if (n.kind === "keystone" && this.keystones(p) >= W.TUNE.WEB.maxKeystones) return "基石最多学 " + W.TUNE.WEB.maxKeystones + " 个，先撤销一个";
      var self = this;
      return n.links.some(function (l) { return self.reached(p, l); }) ? "" : "要先学相邻的节点";
    },

    can: function (p, id) { return !this.why(p, id); },

    learn: function (p, id) {
      if (!this.can(p, id)) return false;
      p.talents.push(id);
      p.recalcKeepRatio();
      return true;
    },

    // 撤销之后其余已学节点还得和起点连着，否则网会断
    safe: function (p, id) {
      if (!this.has(p, id)) return false;
      var web = this.web(p.id), left = p.talents.filter(function (t) { return t !== id; });
      var seen = { start: true }, stack = ["start"];
      while (stack.length) {
        web.byId[stack.pop()].links.forEach(function (l) { if (!seen[l] && left.indexOf(l) >= 0) { seen[l] = true; stack.push(l); } });
      }
      return left.every(function (t) { return seen[t]; });
    },

    unlearn: function (p, id) {
      if (!this.safe(p, id)) return false;
      p.talents.splice(p.talents.indexOf(id), 1);
      p.recalcKeepRatio();
      return true;
    },

    reset: function (p) {
      if ((!p.talents.length && !p.perks.length) || p.souls < this.RESET_COST) return false;
      p.souls -= this.RESET_COST;
      p.talents = [];
      p.perks = [];
      p.recalcKeepRatio();
      return true;
    },

    // 合并已学天赋的效果，乘法项连乘，其余相加。同一批天赋的结果缓存起来，战斗里每帧会读很多次
    value: function (p, key) {
      var t = p.talents, c = p._tal;
      if (!c || c.arr !== t || c.n !== t.length || c.last !== t[t.length - 1] || c.id !== p.id) c = p._tal = { arr: t, n: t.length, last: t[t.length - 1], id: p.id, v: {} };
      if (c.v[key] !== undefined) return c.v[key];
      var byId = this.web(p.id).byId, v = MULT[key] ? 1 : 0;
      for (var i = 0; i < t.length; i++) {
        var n = byId[t[i]], m = n && n.mods[key];
        if (m === undefined) continue;
        if (MULT[key]) v *= m; else v += m;
      }
      return (c.v[key] = v);
    },

    // 键盘：在相邻节点里挑方向最接近的。没有相邻的就找附近同方向最近的
    step: function (web, id, dir) {
      var from = web.byId[id], best = null, score = 0.3;
      function pick(list, minDot) {
        list.forEach(function (n) {
          var dx = n.x - from.x, dy = n.y - from.y, d = Math.hypot(dx, dy) || 1, dot = (dx * dir[0] + dy * dir[1]) / d;
          if (dot > minDot && dot - d / 5000 > score) { score = dot - d / 5000; best = n.id; }
        });
      }
      pick(from.links.map(function (l) { return web.byId[l]; }), 0.3);
      if (!best) { score = 0.7; pick(web.nodes.filter(function (n) { return n !== from && Math.hypot(n.x - from.x, n.y - from.y) < 200; }), 0.7); }
      return best;
    },

    follow: function (g, id) {
      var n = this.web(g.player.id).byId[id], c = g.tcam;
      if (c && n) { c.fx = n.x; c.fy = n.y; }
    },

    // 键盘操作：方向键移动，确认学习，Q 撤销，U 重置（点两次），M 回到起点
    menu: function (g) {
      var inp = g.input, p = g.player, web = this.web(p.id);
      g.tcam = g.tcam || { x: 0, y: 0, z: 0.36, fx: null, fy: null };
      g.tnode = g.tnode && web.byId[g.tnode] ? g.tnode : "start";
      var dir = inp.leftPress ? [-1, 0] : inp.rightPress ? [1, 0] : inp.upPress ? [0, -1] : inp.downPress ? [0, 1] : null;
      if (dir) {
        var next = this.step(web, g.tnode, dir);
        if (next) { g.tnode = next; this.follow(g, next); }
        G.Sound.play("click");
      }
      if (inp.interactPress) this.pick(g, g.tnode);
      if (inp.skillPress) this.refund(g, g.tnode);
      if (inp.skill2Press) this.wipe(g);
      if (inp.skill3Press && W.Refine.open(p)) { g.mode = "refine"; g.cursor = 0; }
      if (inp.mapPress) { g.tnode = "start"; this.follow(g, "start"); }
      if (inp.pausePress) { g.tconfirm = false; g.mode = "rest"; g.cursor = 3; }
      var c = g.tcam;
      if (c.fx !== null) {
        c.x += (c.fx - c.x) * 0.2; c.y += (c.fy - c.y) * 0.2;
        if (Math.abs(c.fx - c.x) < 1 && Math.abs(c.fy - c.y) < 1) c.fx = c.fy = null;
      }
    },

    // 以下三个键盘和鼠标共用
    pick: function (g, id) {
      g.tconfirm = false;
      g.tnode = id;
      if (this.learn(g.player, id)) { G.Sound.play("level"); g.writeSave(); return true; }
      G.Sound.play("click");
      return false;
    },

    refund: function (g, id) {
      g.tconfirm = false;
      if (this.unlearn(g.player, id)) { G.Sound.play("click"); g.writeSave(); return true; }
      G.Sound.play("click");
      return false;
    },

    // 整树重置要花龙魂，所以点两次才执行
    wipe: function (g) {
      if (!g.tconfirm) { g.tconfirm = true; G.Sound.play("click"); return false; }
      g.tconfirm = false;
      if (this.reset(g.player)) { G.Sound.play("level"); g.writeSave(); return true; }
      G.Sound.play("click");
      return false;
    }
  };
})();
