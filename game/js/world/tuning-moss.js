/* 第二幕数值。按第一幕通关约 10 级设计，合并进 TUNE，读取方式和第一幕一样 */
(function () {
  "use strict";

  var TUNE = window.G.World.TUNE;

  Object.assign(TUNE.FOES, {
    swarm: { ai: "fly", scale: 1, hp: 70, dmg: 30, speed: 170, aggro: 460, reach: 240, souls: 46, w: 40, h: 34, wind: 0.5 },
    sporeling: { ai: "ranged", hp: 150, dmg: 26, speed: 70, aggro: 520, reach: 400, souls: 66, w: 56, h: 46, wind: 0.8, shot: "spore" },
    treant: { ai: "heavy", hp: 420, dmg: 66, speed: 62, aggro: 420, reach: 140, hit: 170, souls: 130, w: 70, h: 100, wind: 0.9, poise: 1, quake: true, unblock: 0.2 }
  });

  Object.assign(TUNE.BOSSES, {
    sporemother: { def: "sporeling", name: "孢母", hp: 1700, dmg: 52, speed: 74, souls: 1500, w: 120, h: 100, scale: 1.5, poiseMax: 620 },
    oldtree: { def: "treant", name: "苔甲老树精", hp: 2100, dmg: 72, speed: 84, souls: 1700, w: 110, h: 170, scale: 1.05, poiseMax: 820 },
    lightqueen: { def: "swarm", ai: "fly", name: "噬光虫后", hp: 1500, dmg: 56, speed: 220, souls: 1700, w: 90, h: 80, scale: 2.2, poiseMax: 520 },
    forestking: { def: "forestking", name: "林中古王", hp: 3200, dmg: 78, speed: 80, souls: 4000, w: 140, h: 220, scale: 0.62, poiseMax: 1200 }
  });

  TUNE.BOSS_MOSS = {
    sweepReach: 430, sweepHigh: 70, // 横扫高度要低于单跳，否则跳不过
    stabWarn: 0.75, stabLife: 0.5, stabW: 84, stabH: 170,
    bloomLife: 6, safeR: 150
  };

  // pow 放大属性，lines 是属性条数，dust 分解所得，forge 重铸价
  TUNE.GEAR = {
    bag: 24,
    names: { head: "兜帽", body: "皮甲", charm: "护符" },
    rarity: [
      { name: "粗制", col: "#c8c0a8", pow: 1, lines: 1, dust: 2, forge: 6 },
      { name: "精良", col: "#7ed08a", pow: 1.3, lines: 2, dust: 5, forge: 14 },
      { name: "珍藏", col: "#6ab0f0", pow: 1.7, lines: 3, dust: 12, forge: 30 },
      { name: "传世", col: "#c79bff", pow: 2.2, lines: 4, dust: 30, forge: 70 },
      { name: "传奇", col: "#ff9a3a", pow: 2.2, lines: 3, dust: 60, forge: 120 }
    ],
    stats: {
      atk: { name: "攻击", min: 0.03, max: 0.06 },
      hp: { name: "生命", min: 0.04, max: 0.08 },
      stam: { name: "耐力", min: 0.05, max: 0.1 },
      ember: { name: "余烬获取", min: 0.08, max: 0.16 },
      souls: { name: "龙魂", min: 0.06, max: 0.12 },
      poise: { name: "架势积累", min: 0.06, max: 0.12 },
      taken: { name: "受到伤害", min: 0.02, max: 0.04, less: true }
    },
    drop: { mobChance: 0.1, mobGood: 0.25, eliteRare: 0.25, bossEpic: 0.3, bossCount: 2 }
  };

  TUNE.RUNES = {
    slots: 2,
    power: 0.5,        // 符文状态按命中伤害的这个比例算，太高会盖过武器本身
    eliteChance: 0.3,
    bosses: { sporemother: "venom", oldtree: "rime", lightqueen: "volt", forestking: "sip" },
    list: {
      ember: { name: "烬符", col: "#ff8a3d", elem: "burn", desc: "攻击灼烧敌人，也能烧开孢子雾" },
      venom: { name: "毒符", col: "#a8d84a", elem: "poison", desc: "攻击使敌人中毒，可叠 3 层" },
      rime: { name: "霜符", col: "#bff2ff", elem: "frost", desc: "攻击减速敌人" },
      volt: { name: "雷符", col: "#ffe36e", elem: "shock", desc: "攻击使敌人感电，受伤 +15%" },
      keen: { name: "锐符", col: "#e8d6a8", atk: 1.08, desc: "攻击 +8%" },
      sip: { name: "饮符", col: "#e05a7a", sip: 0.006, desc: "每次命中回复 0.6% 生命" }
    }
  };

  TUNE.HERBS = {
    time: 30,  // 增益药持续秒数
    carry: 5,  // 每种药最多带几瓶
    list: {
      leaf: { name: "苔叶", col: "#8ab85a" },
      cap: { name: "荧菇", col: "#b8e88a" },
      root: { name: "烬根", col: "#d87a3a" }
    },
    potions: {
      tonic: { name: "强心药", desc: "立刻回复 35% 生命", heal: 0.35, cost: { leaf: 2 } },
      antidote: { name: "解毒药", desc: "30 秒内孢子雾无效", cost: { leaf: 1, cap: 1 } },
      oil: { name: "火油", desc: "30 秒内攻击附带灼烧", cost: { root: 1, cap: 1 } },
      skin: { name: "坚肤药", desc: "30 秒内受到伤害 -20%", taken: 0.8, cost: { root: 2 } }
    }
  };

  // 根下之火的修缮，只在苔庭的修缮台出现
  Object.assign(TUNE.BUILD, {
    garden: { name: "药圃", desc: "每天第一次休息，每级得 3 份草药", root: true, herbs: 3, tiers: [{ wicks: 2, souls: 1500 }, { wicks: 4, souls: 4000 }] },
    runeforge: { name: "符文台", desc: "3 颗同种符文换 1 颗别的", root: true, fuse: 3, tiers: [{ wicks: 3, souls: 2500 }] }
  });

  TUNE.JOBS = {
    reset: 2000,
    // 专精：每项 1 天赋点，和天赋共用点数
    perks: [
      { id: "cost", name: "淬炼", desc: "终极消耗 -20 余烬", cut: 20 },
      { id: "power", name: "极致", desc: "终极威力和时长 +30%", mul: 1.3 },
      { id: "master", name: "精通", desc: "被动效果增强一半", boost: 1.5 }
    ],
    riposte: 1.3, heavy: 1.25, afterRoll: 1.4, afterRollTime: 1.5, ranged: 1.15, burnRate: 1.5, frostTime: 1.5, bulwarkTaken: 0.4,
    hero: {
      vanguard: [
        { id: "bulwark", name: "守誓者", desc: "弹反后的反击伤害再 ×1.3", ult: { name: "誓约壁垒", cost: 80, time: 6, desc: "6 秒内受到伤害 -60%" } },
        { id: "pyre", name: "焚誓者", desc: "重武器和蓄力攻击 ×1.25", ult: { name: "焚天斩", cost: 80, mul: 4, area: 240, desc: "灼烧并重斩周身敌人" } }
      ],
      ranger: [
        { id: "shade", name: "影猎", desc: "闪避后 1.5 秒内攻击 ×1.4", ult: { name: "影袭", cost: 80, mul: 2, count: 4, area: 420, iframe: 0.8, desc: "无敌并打击最近 4 个敌人" } },
        { id: "hawk", name: "鹰眼", desc: "远程武器伤害 ×1.15", ult: { name: "鹰击", cost: 80, mul: 2, count: 4, gap: 0.12, desc: "连射 4 支穿透重箭" } }
      ],
      mage: [
        { id: "cinder", name: "灰烬师", desc: "灼烧伤害 ×1.5", ult: { name: "焚原", cost: 80, mul: 2.5, area: 400, desc: "点燃周围敌人，烧开孢子雾" } },
        { id: "frost", name: "霜语者", desc: "冰冻持续时间 ×1.5", ult: { name: "绝对零度", cost: 80, mul: 1, chill: 5, root: 3, area: 420, desc: "冻住周围敌人 3 秒，首领只减速" } }
      ]
    }
  };

  TUNE.DEEP = {
    check: 5, bossEvery: 5, tierEvery: 4, perFloor: 0.12,
    bosses: ["sporemother", "oldtree", "lightqueen", "forestking"],
    elite: 0.15, eliteStep: 0.02, eliteMax: 0.6, affixEvery: 10, affixMax: 3,
    souls: 90, wickEvery: 5, rareFrom: 15
  };

  TUNE.LEGEND = { boss: 0.15, perFloor: 0.01, elite: 0.03, eliteFrom: 10 };

  TUNE.NG = { hp: 0.6, dmg: 0.3, souls: 0.5 };

  // 每周一套全局规则，只影响深根。souls 补偿变难的那几周
  TUNE.ROTATE = {
    weeks: [
      { name: "平静", desc: "没有额外规则", hp: 1, elite: 1, souls: 1 },
      { name: "厚根", desc: "敌人生命 +30%，龙魂 +30%", hp: 1.3, elite: 1, souls: 1.3 },
      { name: "群王", desc: "精英翻倍，龙魂 +20%", hp: 1, elite: 2, souls: 1.2 },
      { name: "迅疾", desc: "精英都带迅捷", hp: 1, elite: 1.3, souls: 1.1, affix: "swift" },
      { name: "爆裂", desc: "精英都带爆裂", hp: 1, elite: 1.3, souls: 1.1, affix: "volatile" }
    ],
    daily: [
      { title: "灭虫", desc: "击败 8 群噬光虫", goal: { ev: "kill", key: "swarm", n: 8 }, reward: { souls: 600 } },
      { title: "砍树", desc: "击败 4 只苔甲树精", goal: { ev: "kill", key: "treant", n: 4 }, reward: { souls: 800 } },
      { title: "收孢", desc: "击败 6 只孢囊妖", goal: { ev: "kill", key: "sporeling", n: 6 }, reward: { souls: 700 } },
      { title: "精英", desc: "击败 3 只精英", goal: { ev: "elite", n: 3 }, reward: { gear: 2 } },
      { title: "下探", desc: "在深根打到第 5 层", goal: { ev: "deep", n: 5, best: true }, reward: { gear: 2 } },
      { title: "深探", desc: "在深根打到第 10 层", goal: { ev: "deep", n: 10, best: true }, reward: { rune: "keen" } }
    ]
  };

  TUNE.NAMES = { keptSouls: 300, keptEnding: 3 };

  // rate 是持续伤害总量占触发伤害的比例，stack 是可叠层数
  TUNE.STATUS = {
    burn: { time: 4, rate: 0.3, col: "#ff8a3d" },
    poison: { time: 6, rate: 0.4, stack: 3, col: "#a8d84a" },
    frost: { time: 3, col: "#bff2ff" },
    shock: { time: 5, taken: 1.15, col: "#ffe36e" },
    reactCd: 1.5,                                // 同一只敌人两次反应的最短间隔，符文连打不能每刀都炸
    blast: 1.6, blastR: 150,                     // 爆燃：毒 + 火
    shatter: 0.15, shatterBoss: 0.03, shatterPoise: 0.3, // 碎裂：冰 + 雷，按最大生命算，首领要低
    steam: 1.1,                                  // 蒸腾：火 + 冰的硬直秒数，首领免疫
    arc: 0.7, arcs: 2, arcRange: 320,            // 过载：火 + 雷
    rot: 6, rotTaken: 1.3,                       // 腐蚀：毒 + 雷
    wither: 1.6                                  // 枯萎：毒 + 冰
  };

  TUNE.AFFIX = { count: 1, souls: 1.6, swift: 1.4, armored: 0.7, thorns: 0.15, leech: 0.3, volatileWarn: 0.8 };

  TUNE.MOVES = {
    wallSlide: 140,  // 贴墙下滑速度上限
    wallKick: 380,   // 蹬墙的水平速度
    wallLock: 0.16,  // 蹬墙后方向键失效多久，太长会觉得被抢手柄
    wallGrace: 0.12, // 离墙后还能蹬的时间
    hookRange: 420,
    hookKick: 1.6,   // 钩住时角速度下限，静止也能荡起来
    hookFling: 1.15,
    hookLift: 120,
    flingTime: 0.3,
    sinkPush: 220
  };

  TUNE.MOSS = {
    bounce: 1150,   // 弹力菌起跳速度。地图的菌墙按 6 格设计，低于 1050 上不去
    fogDrain: 0.02, // 雾里每秒掉最大生命的比例，只磨血不致死
    fogStam: 0.5,   // 雾里的耐力回复倍率
    fogBurn: 8,     // 烧开后多少秒雾才合拢
    fogCell: 96,    // 雾块间距，烧雾的最小单位
    puffLife: 4     // 孢囊妖打出的雾留多久
  };
})();
