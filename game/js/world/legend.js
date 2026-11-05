/* 传奇装备：改打法的效果，不只是加数值。效果靠事件触发，新增一件只要在 LIST 加一行 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var SLOTS_BY_I = ["head", "body", "charm"]; // 传奇只在这三个部位

  function near(g, p, r) {
    return g.foes.filter(function (e) { return !e.dead && e.active !== false && Math.abs(e.x - p.x) < r && Math.abs(e.y - p.y) < 160; });
  }

  // on 是触发事件，fn 收到 (g, p, c)，c 是事件上下文
  var LIST = {
    aftershock: { hero: "vanguard", slot: "body", name: "余震之铠", desc: "弹反时震裂前方地面", on: "parry",
      fn: function (g, p) { g.quake(p.x + p.flip * 90, p.y, 170, p.power() * 1.6); } },
    embercore: { hero: "vanguard", slot: "charm", name: "烬心", desc: "击杀回复 20 余烬", on: "kill",
      fn: function (g, p) { p.ember = Math.min(100, p.ember + 20); } },
    scales: { hero: "vanguard", slot: "body", name: "逆鳞", desc: "受击时把 50% 伤害还给对方", on: "hurt",
      fn: function (g, p, c) { if (c.src && c.src.damage && !c.src.dead && !c.src.duel) c.src.damage(c.dmg * 0.5, 0, g, false, true); } },
    warbanner: { hero: "vanguard", slot: "charm", name: "战旗残片", desc: "放技能后 3 秒攻击 +25%", on: "skill",
      fn: function (g, p) { p.cryT = Math.max(p.cryT || 0, 3); } },
    cleaver: { hero: "vanguard", slot: "head", name: "裂魂盔", desc: "重击命中时打出地波", on: "hit",
      fn: function (g, p, c) { if (c.heavy) g.shoot({ x: p.x + p.flip * 60, y: p.y - 20, vx: p.flip * 520, vy: 0, r: 20, dmg: c.dmg * 0.5, owner: "hero", kind: "arrow", life: 0.6, pierce: true }); } },

    viper: { hero: "ranger", slot: "body", name: "蝮尾披风", desc: "闪避时身边敌人中毒", on: "roll",
      fn: function (g, p) { near(g, p, 170).forEach(function (e) { W.Status.add(g, e, "poison", p.power()); }); } },
    frostveil: { hero: "ranger", slot: "head", name: "霜纱", desc: "闪避时身边敌人减速", on: "roll",
      fn: function (g, p) { near(g, p, 170).forEach(function (e) { g.chillFoe(e, 2); }); } },
    trophy: { hero: "ranger", slot: "charm", name: "猎痕", desc: "击杀后下一箭伤害 ×1.8", on: "kill",
      fn: function (g, p) { p.markT = 3; } },
    galeboots: { hero: "ranger", slot: "body", name: "疾风衣", desc: "闪避回复 24 耐力", on: "roll",
      fn: function (g, p) { p.stam = Math.min(p.maxStam, p.stam + 24); } },
    splitter: { hero: "ranger", slot: "charm", name: "分岔羽", desc: "命中时朝上下各分出一支箭", on: "hit",
      fn: function (g, p, c) {
        if (!c.ranged) return;
        [-280, 280].forEach(function (vy) { g.shoot({ x: c.e.x, y: c.e.y - 30, vx: p.flip * 700, vy: vy, r: 6, dmg: c.dmg * 0.3, owner: "hero", kind: "arrow", life: 0.6, split: true }); });
      } },

    echo: { hero: "mage", slot: "charm", name: "回声烬", desc: "烬链在 0.3 秒后再放一次", on: "skill",
      fn: function (g, p, c) { if (c.id === "chain") W.Skills.later(p, 0.3, function () { c.again(); }); } },
    starcrown: { hero: "mage", slot: "head", name: "星坠冠", desc: "陨星多落两颗", on: "skill",
      fn: function (g, p, c) {
        if (c.id !== "meteor") return;
        [-140, 140].forEach(function (d) { g.shoot({ x: p.x + p.flip * 240 + d, y: p.y - 420, vx: 0, vy: 760, r: 18, dmg: p.power(), owner: "hero", kind: "meteor", life: 1.2, blast: 120 }); });
      } },
    rimeheart: { hero: "mage", slot: "charm", name: "霜心", desc: "击杀时冻住身边敌人", on: "kill",
      fn: function (g, p, c) { near(g, c.e, 220).forEach(function (o) { W.Status.add(g, o, "frost", p.power()); }); } },
    furnace: { hero: "mage", slot: "body", name: "炉心法袍", desc: "每次命中多得 5 余烬", on: "hit",
      fn: function (g, p) { p.ember = Math.min(100, p.ember + 5); } },
    pyrehalo: { hero: "mage", slot: "head", name: "焚环", desc: "法球命中时小范围爆炸", on: "hit",
      fn: function (g, p, c) { if (c.ranged) near(g, c.e, 90).forEach(function (o) { if (o !== c.e) W.Status.add(g, o, "burn", c.dmg); }); } }
  };

  function C() { return W.TUNE.LEGEND; }

  W.Legend = {
    LIST: LIST,

    ids: function (heroId) {
      return Object.keys(LIST).filter(function (id) { return LIST[id].hero === heroId; });
    },

    make: function (id, ipow) {
      var d = LIST[id], it = W.Gear.roll(4, d.slot || SLOTS_BY_I[0], null, ipow);
      it.name = d.name;
      it.legend = id;
      return it;
    },

    desc: function (it) { return it.legend ? LIST[it.legend].desc : ""; },

    // 深根的首领和深层精英才掉；优先给这位英雄还没见过的
    maybe: function (g, e) {
      // 第一次打倒古王必掉一件，让玩家看到传奇长什么样
      if (e.key === "forestking" && !g.run && !g.flags.first_legend) {
        var mine = this.ids(g.player.id);
        g.flags.first_legend = true;
        W.Gear.spawn(g, e.x, e.y - 30, this.make(mine[Math.floor(Math.random() * mine.length)], W.Loot.power(g)));
        return;
      }
      if (!g.run || g.run.def.kind !== "deep") return;
      var c = C(), r = g.run, chance = e.isBoss ? c.boss + c.perFloor * r.floor : e.elite && r.floor >= c.eliteFrom ? c.elite : 0;
      if (Math.random() >= chance * W.Tier.legendMul(g)) return;
      var ids = this.ids(g.player.id), fresh = ids.filter(function (id) { return !W.Roster.has("legends", id); }), pool = fresh.length ? fresh : ids;
      W.Gear.spawn(g, e.x, e.y - 30, this.make(pool[Math.floor(Math.random() * pool.length)], W.Loot.power(g)));
    },

    fire: function (g, p, ev, c) {
      if (this.busy) return;
      this.busy = true; // 效果里可能再打中敌人，不能套娃
      W.Sets.fire(g, p, ev, c);
      W.Gear.SLOTS.forEach(function (s) {
        var it = p.gear && p.gear[s], d = it && it.legend && LIST[it.legend];
        if (d && d.on === ev) d.fn(g, p, c || {});
      });
      this.busy = false;
    }
  };
})();
