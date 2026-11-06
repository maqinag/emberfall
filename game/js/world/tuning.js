/* 全部可调数值。调手感只改这里；每项后面是安全范围和影响 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  G.World = G.World || {};

  // 挥刀节奏：前摇短、命中早，按键到打中不超过 0.1 秒
  if (G.ATTACK_TIMING) {
    G.ATTACK_TIMING.slash = { dur: 0.3, wind: 0.18, hit: 0.42 };
    G.ATTACK_TIMING.bow = { dur: 0.34, wind: 0.3, hit: 0.5 };
    G.ATTACK_TIMING.staff = { dur: 0.46, wind: 0.36, hit: 0.56 };
  }

  G.World.TUNE = {
    // 主角基础属性
    CLASS: {
      vanguard: { hp: 210, atk: 26, stam: 100, base: "iron_sword", ranged: false },
      ranger: { hp: 155, atk: 19, stam: 120, base: "bow", ranged: true },
      mage: { hp: 135, atk: 30, stam: 90, base: "staff", ranged: true }
    },
    PLAYER: {
      run: 262,          // 220~300 跑速
      jump: 690,         // 单跳最高 = jump²/(2·gravity)，地图台阶按 2.6 格设计，别低于 680
      jump2: 620,        // 二段跳；地图的能力门需要总高超过 4 格
      gravity: 1850,     // 1600~2200 越大越“沉”
      fallMax: 980,
      dodgeTime: 0.34,   // 0.28~0.42
      dodgeSpeed: 560,
      dodgeCost: 24,     // 15~35 闪避耐力
      dodgeIframe: 0.28, // 0.2~0.4 越大越宽容
      hurtIframe: 0.7,
      attackTime: 0.3,   // 0.24~0.4 一刀总时长
      attackBuffer: 0.2, // 提前按攻击也算数，连招不吃键
      dodgeBuffer: 0.16,
      chainAt: 0.5,      // 一刀过了这个比例就能接下一刀
      groundAccel: 3400, // 越大起步和转身越利落
      airAccel: 2200,
      apexGravity: 0.62, // 跳到顶点附近的重力倍率：滞空感
      fallGravity: 1.22, // 下落更快，不飘
      cutGravity: 2.4,   // 松手后的上升重力：小跳
      attackMoveSlow: 0.5,
      attackCost: 9,
      flaskTime: 0.7,    // 喝药硬直，太短就没有风险
      flaskHeal: 0.45,   // 0.3~0.6 回血比例
      flasks: 3,
      staminaRegen: 55,  // 每秒
      staminaDelay: 0.7,
      emberPerHit: 7,    // 5~12 技能频率
      skillCost: 35,
      parryWindow: 0.24, // 0.12~0.3 按下格挡后的弹反窗口，越大越简单
      guardStamina: 0.5, // 普通格挡的耐力消耗 = 伤害 × 此值
      parryStun: 1.3,    // 敌人被弹反后的硬直
      guardReduce: 0.25, // 格挡后承受的伤害比例
      perLevel: { hp: 8, atk: 4 / 3, stam: 14 / 3 } // 每个属性点的数值，每级 3 点
    },
    ECONOMY: {
      levelBase: 50,     // 第一次升级价格；要低于到第一堆篝火前能攒到的 58 龙魂
      levelGrowth: 1.32  // 1.2~1.45 升级变贵的速度
    },
    // atk 是基础攻击倍率，time 一次出手时长，guard 格挡受伤倍率（越大挡得越差）
    // 远程秒伤必须低于同主角的近战；只有长剑带盾
    WEAPONS: {
      iron_sword: { name: "长剑", desc: "攻守均衡，唯一带盾", style: "slash", atk: 1, time: 0.3, reach: 100, tall: 84, stam: 1, slow: 0.5, guard: 1, combo: 1.5 },
      greatsword: { name: "焚誓巨剑", desc: "慢而重，挥砍中不被打断，破架势", style: "slam", atk: 2.2, time: 0.62, reach: 150, tall: 110, stam: 2, slow: 0.2, guard: 2, combo: 1.3, chain: 0.8, heavy: true, armor: true, step: 120 },
      spear: { name: "长枪", desc: "距离最远，判定窄", style: "pierce", atk: 1, time: 0.34, reach: 190, tall: 40, stam: 1.1, slow: 0.45, guard: 2.4, combo: 1.3, step: 240 },
      twin_daggers: { name: "双匕", desc: "极快，省耐力，余烬积攒快", style: "flurry", atk: 0.68, time: 0.2, reach: 84, tall: 76, stam: 0.55, slow: 0.75, guard: 3, combo: 1.2, chain: 0.55, ember: 1.4, step: 120 },
      bow: { name: "猎弓", desc: "远程直射", style: "bow", atk: 1, time: 0.34, stam: 1, slow: 0.5, guard: 1, combo: 1, ranged: "arrow" },
      staff: { name: "炎杖", desc: "法球威力高，出手慢", style: "staff", atk: 1, time: 0.46, stam: 1, slow: 0.5, guard: 1, combo: 1, ranged: "orb" },
      frost_wand: { name: "霜枝", desc: "伤害较低，命中减速敌人", style: "staff", atk: 0.72, time: 0.36, stam: 0.9, slow: 0.6, guard: 1, combo: 1, ranged: "ice", chill: 2.5 }
    },
    HERO_WEAPONS: {
      vanguard: ["iron_sword", "greatsword", "spear"],
      ranger: ["bow", "twin_daggers", "spear"],
      mage: ["staff", "frost_wand"]
    },
    RELICS: {
      ember_ring: { name: "余烬指环", desc: "命中积攒的余烬 +60%", ember: 1.6 },
      iron_heart: { name: "铁心", desc: "最大生命 +15%", hp: 1.15 },
      wind_boots: { name: "风靴", desc: "闪避耐力消耗 -35%", dodge: 0.65 },
      hunter_fang: { name: "猎牙", desc: "攻击 +12%", atk: 1.12 },
      soul_cup: { name: "魂杯", desc: "获得的龙魂 +25%", souls: 1.25 },
      breaker: { name: "破势石", desc: "积累的架势 +30%", poise: 1.3 },
      echo_bell: { name: "回响铃", desc: "处决回复的生命翻倍", execHeal: 2 }
    },
    RELIC_SLOTS: 2,      // 同时佩戴上限，构筑靠取舍
    FOES: {
      rat: { ai: "pounce", hp: 34, dmg: 20, speed: 150, aggro: 300, reach: 120, souls: 12, w: 40, h: 34, wind: 0.42 },
      wolf: { ai: "pounce", hp: 78, dmg: 32, speed: 190, aggro: 430, reach: 190, souls: 34, w: 60, h: 48, wind: 0.5 },
      cinderhound: { ai: "pounce", hp: 104, dmg: 38, speed: 210, aggro: 460, reach: 210, souls: 48, w: 60, h: 48, wind: 0.46 },
      slime: { ai: "hop", hp: 66, dmg: 24, speed: 80, aggro: 320, reach: 110, souls: 18, w: 54, h: 36, wind: 0.6 },
      imp: { ai: "ranged", hp: 54, dmg: 26, speed: 110, aggro: 560, reach: 420, souls: 30, w: 34, h: 58, wind: 0.65 },
      spider: { ai: "ranged", hp: 62, dmg: 18, speed: 120, aggro: 520, reach: 380, souls: 38, w: 62, h: 40, wind: 0.6, shot: "web" },
      dragonspawn: { ai: "heavy", hp: 150, dmg: 44, speed: 96, aggro: 420, reach: 150, hit: 170, souls: 62, w: 40, h: 84, wind: 0.62, poise: 1, unblock: 0.25 },
      golem: { ai: "heavy", hp: 300, dmg: 58, speed: 58, aggro: 400, reach: 130, hit: 150, souls: 110, w: 76, h: 104, wind: 0.95, poise: 1, quake: true, unblock: 0.35 },
      scaleguard: { ai: "heavy", hp: 190, dmg: 52, speed: 74, aggro: 380, reach: 96, souls: 70, w: 44, h: 84, wind: 0.8, poise: 1, unblock: 0.25 }
    },
    COMBAT: {
      poiseRatio: 0.8,    // 架势上限 = 生命 × 此值（Boss 用 poiseMax）
      poiseHeavy: 2.4,    // 重击积累架势的倍率
      poiseParry: 0.34,   // 一次弹反积累上限的比例
      poiseDecay: 0.18,   // 每秒回落比例
      poiseDelay: 1.6,    // 停手多久开始回落
      brokenTime: 2.6,    // 破防跪地时长
      execMul: 7,         // 处决普通敌人的伤害倍率
      execBoss: 0.12,     // 处决 Boss 扣最大生命的比例
      execHeal: 0.08,
      bossPoise: 0.6,     // Boss 积累架势的倍率，否则两轮处决就结束了
      execEmber: 30,
      chargeMin: 0.4,     // 蓄力多久算满
      chargeMul: 2.2,
      chargeReach: 1.25,
      feint: 0.2,         // 精英和 Boss 的假动作概率
      unblockElite: 0.25  // 精英额外的不可格挡概率
    },
    ELITE: { hp: 2.2, dmg: 1.3, souls: 3, size: 1.22 }, // 精英倍率；首杀奖励 1 点天赋
    BOSSES: {
      oath: { def: "scaleguard", name: "断誓者", hp: 1050, dmg: 48, speed: 120, souls: 400, w: 70, h: 130, scale: 0.95, poiseMax: 440 },
      ashlord: { def: "ashlord", name: "灰烬领主", hp: 2100, dmg: 62, speed: 92, souls: 1200, w: 130, h: 210, scale: 0.62, poiseMax: 760 }
    },
    COOP_SCALE: 1.6,
    DUEL: { hp: 600, base: 34, reward: 300, wicks: 1, daily: 3 },
    ARENA_WICK_WAVES: 5,
    // 竞技场：linearTo 波之前线性涨，之后复利。lap 是打完一轮首领后叠的强度
    ARENA: {
      bossEvery: 5, bosses: ["oath", "ashlord", "sporemother", "lightqueen", "oldtree", "forestking"],
      linear: 0.08, linearTo: 10, growth: 1.1, lap: 0.35, escort: 2, bossSouls: 300,
      elite: 0.18, eliteFrom: 3, eliteStep: 0.012, eliteMax: 0.6, affixFrom: [15, 30, 45],
      foes: 3, foesEvery: 10, foesMax: 6, doubleFrom: 20,
      pools: [["swarm", "sporeling", "spider", "cinderhound"], ["treant", "sporeling", "swarm", "golem"]]
    },
    SKILL_RULES: { cry: 1.25, mark: 1.8 },
    SKILLS: {
      vanguard: [
        { id: "quake", name: "裂地", desc: "重击地面，震伤前方敌人", lv: 1, cost: 35, mul: 2.4, area: 170 },
        { id: "bash", name: "盾冲", desc: "无敌前冲撞开敌人，积累大量架势", lv: 3, cost: 30, mul: 1.6, reach: 210 },
        { id: "cry", name: "战吼", desc: "6 秒内攻击 +25%", lv: 6, cost: 40, time: 6 },
        { id: "whirl", name: "旋斩", desc: "前后范围连斩两次", lv: 9, cost: 45, mul: 1.5, area: 150, gap: 0.2 },
        { id: "ripple", name: "烬浪", desc: "向前连续炸开 5 道地裂", lv: 11, cost: 40, mul: 1.1, count: 5, step: 120, gap: 0.09, area: 300 },
        { id: "sweep", name: "横扫", desc: "震伤周身半屏的敌人", lv: 14, cost: 50, mul: 1.8, area: 340 }
      ],
      ranger: [
        { id: "pierce", name: "贯穿箭", desc: "穿透一线的重箭", lv: 1, cost: 35, mul: 2.2 },
        { id: "smoke", name: "烟步", desc: "无敌后撤，4 秒内下一箭伤害 ×1.8", lv: 3, cost: 25, iframe: 0.6, time: 4 },
        { id: "snare", name: "钉锁", desc: "布下陷阱，定住踩中的敌人", lv: 6, cost: 30, mul: 0.8, reach: 120, life: 6, root: 2 },
        { id: "rain", name: "箭雨", desc: "前方连续落下 5 支箭", lv: 9, cost: 45, mul: 0.7, reach: 110, spread: 46, count: 5, gap: 0.09 },
        { id: "fan", name: "扇射", desc: "扇形射出 7 支穿透箭", lv: 11, cost: 40, mul: 0.9, count: 7, spread: 0.7, area: 260 },
        { id: "burst", name: "爆裂箭", desc: "命中后大范围爆炸", lv: 14, cost: 50, mul: 1.4, area: 220 }
      ],
      mage: [
        { id: "meteor", name: "陨星", desc: "召下陨石，落点爆炸", lv: 1, cost: 35, mul: 2.6, area: 130 },
        { id: "blink", name: "闪现", desc: "向前瞬移，穿不过墙", lv: 3, cost: 25, reach: 240, iframe: 0.3 },
        { id: "nova", name: "冰环", desc: "震伤周身敌人并减速 3 秒", lv: 6, cost: 35, mul: 1.6, area: 170, chill: 3 },
        { id: "chain", name: "烬链", desc: "电弧连锁最近的 3 个敌人", lv: 9, cost: 40, mul: 1.3, range: 340, count: 3 },
        { id: "blizzard", name: "暴雪", desc: "前方持续落冰 3 秒，减速敌人", lv: 11, cost: 45, mul: 0.45, reach: 220, area: 260, count: 8, gap: 0.38, chill: 2 },
        { id: "inferno", name: "炼狱", desc: "点燃周身半屏的敌人", lv: 14, cost: 50, mul: 2, area: 330 }
      ]
    },
    BUILD: {
      forge: { name: "铁砧", desc: "每级攻击 +4%", line: "刀口终于有人磨了", site: 15.9, atk: 0.04,
        tiers: [{ wicks: 2, souls: 800 }, { wicks: 4, souls: 1600 }, { wicks: 6, souls: 3000 }] },
      still: { name: "药炉", desc: "每级药瓶 +1", line: "炉子一开，帐篷里暖了些", site: 20, flasks: 1,
        tiers: [{ wicks: 3, souls: 1000 }, { wicks: 6, souls: 2500 }] },
      watch: { name: "望火台", desc: "每级副本龙魂 +15%", line: "从上面能看见裂隙里的火", site: 44.6, souls: 0.15,
        tiers: [{ wicks: 2, souls: 600 }, { wicks: 5, souls: 2000 }] }
    },
    PETS: {
      fox: { name: "烬狐", desc: "自动扑咬身边的敌人", cost: 600, skill: "bite", gap: 2.5, mul: [0.35, 0.5, 0.7] },
      moth: { name: "灯蛾", desc: "每次击杀回复少量生命", cost: 600, fly: true, skill: "heal", heal: [0.02, 0.03, 0.04] },
      turtle: { name: "石龟", desc: "定时替你挡下一次伤害", cost: 900, skill: "guard", gap: [25, 20, 15] }
    },
    RUNS: {
      corridor1: { kind: "tower", name: "余烬回廊 · 浅层", desc: "4 层，尽头是断誓者的残影", floors: 4, boss: "oath", scale: 1, pool: 0, reward: { souls: 800, wicks: 2 } },
      corridor2: { kind: "tower", name: "余烬回廊 · 深层", desc: "6 层，尽头是灰烬领主的残影", floors: 6, boss: "ashlord", scale: 1.5, pool: 2, reward: { souls: 2500, wicks: 4 }, needs: "run_corridor1" },
      arena: { kind: "endless", name: "燃烬竞技场", desc: "一波接一波，每 3 波选祝福，每 5 波一位首领，越打越难", scale: 1.1, pool: 0 },
      deep: { kind: "deep", name: "深根", desc: "没有尽头。每 5 层一位首领，也是一个检查点", scale: 1, needs: "act2_done", lock: "先走完第二幕" },
      rush: { kind: "rush", name: "Boss 连战", desc: "连续击败两位首领", stages: ["oath", "ashlord"], scale: 1.25, reward: { souls: 2000, wicks: 5 }, needs: "run_corridor1" }
    },
    BOONS: [
      { name: "烈焰", desc: "攻击 +18%", atk: 1.18 },
      { name: "坚骨", desc: "最大生命 +20%", hp: 1.2 },
      { name: "破势", desc: "积累的架势 +35%", poise: 1.35 },
      { name: "饮血", desc: "处决回复的生命翻倍", execHeal: 2 },
      { name: "聚烬", desc: "命中积攒的余烬 +60%", ember: 1.6 },
      { name: "轻身", desc: "闪避耐力消耗 -30%", dodge: 0.7 },
      { name: "拾灰", desc: "获得的龙魂 +40%", souls: 1.4 },
      { name: "续杯", desc: "立刻补充 1 瓶药", flask: 1 }
    ],
    SHOP: [
      { id: "shard", name: "药瓶碎片", desc: "药瓶上限 +1", cost: 450, gives: { flask: 1 } },
      { id: "bell", name: "回响铃", desc: "遗物：处决回复的生命翻倍", cost: 700, gives: { relic: "echo_bell" } },
      { id: "page", name: "天赋残页", desc: "获得 1 点天赋", cost: 900, needs: "oath_dead", gives: { talent: 1 } },
      { id: "shard2", name: "药瓶碎片", desc: "药瓶上限 +1", cost: 1200, needs: "oath_dead", gives: { flask: 1 } }
    ]
  };
})();
