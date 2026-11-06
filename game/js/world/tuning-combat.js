/* 战斗加深的数值：派生招式、武器第三段、完美闪避、浮空、连击、敌人配合 */
(function () {
  "use strict";

  var TUNE = window.G.World.TUNE;

  TUNE.FOES.mossling = { scale: 1.1, ai: "pounce", hp: 46, dmg: 14, speed: 140, aggro: 520, reach: 110, souls: 10, w: 40, h: 32, wind: 0.5 };

  // 成群清怪。pack 是每只怪带的小怪数量范围
  TUNE.HORDE = {
    minion: "mossling", pack: [2, 4], squad: 2, ember: 1.6, holdReach: 40,
    streakTime: 3, streakMin: 5, streakSouls: 4,
    orbChance: 0.12, orbHeal: 0.12, orbR: 70, orbLife: 12,
    propEvery: 12, propOrb: 0.2, propHerb: 0.25, propSouls: [6, 20]
  };

  TUNE.PORTAL = { time: 3, x: 16 };

  // 刷装。perPower 是每点物品强度放大属性的比例
  Object.assign(TUNE.GEAR.names, { hands: "护手", legs: "护腿", ring: "戒指", sigil: "铭刻" });
  Object.assign(TUNE.GEAR.stats, {
    crit: { name: "暴击率", min: 0.02, max: 0.04 },
    critDmg: { name: "暴击伤害", min: 0.1, max: 0.2 },
    speed: { name: "攻击速度", min: 0.03, max: 0.06 },
    skillDmg: { name: "技能伤害", min: 0.05, max: 0.1 },
    elem: { name: "元素伤害", min: 0.06, max: 0.12 },
    leech: { name: "吸血", min: 0.01, max: 0.02 },
    cost: { name: "余烬消耗", min: 0.03, max: 0.06, less: true },
    killHeal: { name: "击杀回血", min: 0.004, max: 0.008 }
  });
  TUNE.GEAR.bag = 40;
  TUNE.LOOT = {
    critBase: 1.5, leechCap: 0.02,
    perPower: 0.02, base: 5, act2: 10, perFloor: 0.5, perRift: 1.5, spread: 2, max: 100,
    legendScore: 1, enchantCut: 0.4, lessFloor: 0.4
  };

  // 经验。每级需要 base × 等级^pow，等级没有上限。high、low、far 是等级差的分界
  TUNE.EXP = {
    base: 25, pow: 1.7, points: 3, banner: 2.5,
    moss: 10, run: 3, deep: 15, rift: 15, boss: 2, elite: 1, perTier: 10, perNg: 20,
    high: 5, highMul: 1.5, low: 10, lowMul: 0.3, far: 20, farMul: 0.1
  };

  // 烬渊。gain 是每只怪涨的进度，fast 是剩余时间比例，够了多升级
  TUNE.RIFT = {
    firstKeys: 3, time: 180, growth: 1.17, batch: 5, cap: 12, gap: 1.6, elite: 0.1, gain: 0.004, eliteGain: 0.02,
    fast: [0.3, 0.5], drops: 3, dropEvery: 5, souls: 400, dust: 8, keyChance: 0.25, poolEvery: 4,
    bosses: ["oath", "ashlord", "sporemother", "lightqueen", "oldtree", "forestking"],
    pools: [["mossling", "wolf", "rat", "spider"], ["mossling", "swarm", "sporeling", "cinderhound"], ["sporeling", "treant", "dragonspawn", "swarm"], ["treant", "golem", "scaleguard", "dragonspawn"]]
  };
  TUNE.RUNS.rift = { kind: "rift", name: "烬渊", desc: "限时秘境，杀满进度召唤守渊首领", scale: 1, needs: "act2_done", lock: "先走完第二幕", reward: { souls: 0, wicks: 0 } };

  // 套装：two 和 four 是倍率，同 GEAR.stats 的键；穿满 full 件时事件 on 触发 effect
  TUNE.SETS = {
    rarity: 3, chance: 0.3, full: 6,
    list: {
      bloodwave: { hero: "vanguard", name: "血潮", two: { atk: 1.1 }, four: { critDmg: 1.4 }, on: "hit", effect: "bloodwave", twoText: "攻击 +10%", fourText: "暴击伤害 +40%", fullText: "重击打出地裂" },
      oathguard: { hero: "vanguard", name: "誓卫", two: { hp: 1.15 }, four: { taken: 0.85 }, on: "hurt", effect: "oathguard", twoText: "生命 +15%", fourText: "受到伤害 -15%", fullText: "受击时短暂无敌并回余烬" },
      stormcall: { hero: "ranger", name: "雷引", two: { speed: 1.12 }, four: { crit: 1.1 }, on: "hit", effect: "stormcall", twoText: "攻击速度 +12%", fourText: "暴击率 +10%", fullText: "命中附感电" },
      windstep: { hero: "ranger", name: "风行", two: { stam: 1.25 }, four: { skillDmg: 1.3 }, on: "roll", effect: "windstep", twoText: "耐力 +25%", fourText: "技能伤害 +30%", fullText: "闪避回满耐力并聚焦" },
      frostbite: { hero: "mage", name: "凛霜", two: { elem: 1.25 }, four: { skillDmg: 1.3 }, on: "hit", effect: "frostbite", twoText: "元素伤害 +25%", fourText: "技能伤害 +30%", fullText: "命中减速" },
      cindersoul: { hero: "mage", name: "灰魂", two: { cost: 0.85 }, four: { crit: 1.1 }, on: "kill", effect: "cindersoul", twoText: "余烬消耗 -15%", fourText: "暴击率 +10%", fullText: "击杀回余烬" }
    }
  };

  // 余火。超过 capCost 级后每级经验不再涨，防止后期完全升不动
  TUNE.PARAGON = {
    base: 40, growth: 1.03, capCost: 200, xp: 1, eliteXp: 6, bossXp: 40,
    stats: {
      atk: { name: "攻击", per: 0.005 },
      hp: { name: "生命", per: 0.008 },
      crit: { name: "暴击率", per: 0.001 },
      souls: { name: "龙魂", per: 0.01 }
    }
  };

  TUNE.TIER = { max: 10, hp: 0.45, dmg: 0.2, souls: 0.3, drop: 0.08, ipow: 9, legend: 0.4 };

  TUNE.COMBO = {
    moves: true,   // 派生招式和浮空的总开关
    tactics: true, // 敌人配合的总开关

    launch: { mul: 0.9, tall: 170, rise: -640 }, // rise 和 juggle.up 相同，挑空后人和怪一起上去
    chainPush: 90, // 连段前两刀的击退，太大后面的刀就够不着了
    juggle: { up: -640, hold: -300, drift: 60, stun: 0.9, max: 4 },
    dash: { win: 0.25, mul: 1.3, speed: 520 },
    air: { hits: 3, lift: -300, slam: 620 }, // lift 和 juggle.hold 相同，人和怪才不会分开
    shock: { r: 130, mul: 0.6 },

    // mul 是相对这一刀伤害的比例
    third: {
      iron_sword: { kind: "bash", name: "盾击", mul: 0.4, reach: 120 },
      greatsword: { kind: "wave", name: "震地", mul: 0.5, r: 280 },
      spear: { kind: "thrust", name: "连刺", n: 2, gap: 0.08, mul: 0.5, step: 260 },
      twin_daggers: { kind: "spin", name: "旋刃", mul: 0.6, r: 130 },
      bow: { kind: "volley", name: "三连发", n: 2, gap: 0.08, mul: 0.55 },
      staff: { kind: "burst", name: "爆炎", blast: 120, mul: 0.7 },
      frost_wand: { kind: "ring", name: "冰环", r: 170, mul: 0.5, chill: 2.5 }
    },

    perfect: { win: 0.2, reach: 70, shot: 90, ember: 15, mul: 1.3, time: 1.5, slow: 0.35, cd: 1, iframe: 0.1 },
    chain: { show: 3, keep: 2.5, per: 5, ember: 3, max: 30 },

    token: { max: 2, horde: 4, wait: 0.4, behind: 120 },
    rally: { r: 320, time: 2, speed: 1.25, cd: 6 },
    cover: { near: 240, far: 600, hold: 2.5 }
  };
})();
