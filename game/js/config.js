/* 烬崖 · Emberfall Ridge — 静态配置与数值表 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});

  G.CONFIG = {
    width: 1280,
    height: 720,
    renderScale: 2,
    groundTop: 470,
    groundBottom: 652,
    heroStart: { x: 640, y: 588 },
    spawnX: 1120,
    reviveTime: 3,
    room: {
      perFloor: 6,
      bossDepth: 5,
      doorX: [190, 1090],
      doorY: 590,
      clearDelay: 0.7,
      interactRange: 112,
      trialTime: 34
    },
    player: {
      moveSpeed: 258,
      bounds: { left: 92, right: 1188, top: 496, bottom: 646 },
      comboWindow: 0.62,
      rollTime: 0.23,
      rollSpeed: 820,
      rollCd: 0.72,
      rollInvuln: 0.34,
      energyMax: 100,
      energyRegen: 10,
      energyPerHit: 7,
      energyPerKill: 14,
      flasks: 3,
      flaskHeal: 0.45,
      attackSpeed: 1.0
    },
    maxLiveMonsters: 24,
    bagSize: 24,
    monsterSpeed: 1.65,
    monsterHpMul: 1.15,
    particleCap: 700,
    numberCap: 90,
    speedSteps: [1, 2, 3],
    world: {
      width: 5120,
      chunk: 1280,
      camLerp: 7,
      aggroX: 235,
      aggroY: 62,
      leash: 780,
      heatMax: 100,
      heatHunter: 44,
      heatKill: 6,
      heatElite: 14,
      heatDecay: 0.35
    },
    boonTime: 12,
    ultMax: 100,
    ultGain: { normal: 1.6, elite: 8, boss: 30 },
    ultMult: 8,
    saveKey: "emberfall.ridge.save.v2",
    saveInterval: 5,
    scale: {
      hp: 0.22,
      hpQuad: 0.014,
      atk: 0.34,
      atkQuad: 0.01,
      gold: 0.07,
      xp: 0.08
    }
  };

  G.HEROES = [
    {
      id: "vanguard",
      name: "凯恩",
      title: "铁壁",
      cls: "先锋",
      color: "#7fa8e8",
      accent: "#ffd27a",
      glyph: "刃",
      blurb: "旧王庭最后的持盾者。以血换血，以铁撞铁。",
      base: {
        maxHp: 760, atk: 27, def: 26, aspd: 1.0,
        crit: 0.06, critDmg: 1.7, regen: 2.2, lifesteal: 0, thorns: 0
      },
      loadout: ["iron_sword", "greatsword"],
      skills: [
        {
          id: "cleave", name: "破阵斩", glyph: "破", cd: 6.0, key: "Q",
          type: "aoeNear", mult: 2.7, radius: 192, knock: 260, stun: 0.5,
          energy: 32,
          desc: "横扫四周，270% 伤害并击退、眩晕敌人。"
        },
        {
          id: "charge", name: "裂地冲锋", glyph: "冲", cd: 9.0, key: "X",
          type: "charge", mult: 2.2, distance: 260, dashTime: 0.2,
          radius: 78, knock: 300, stun: 0.35,
          energy: 30,
          desc: "向前冲锋 260 距离，撞飞沿途敌人，落地裂地。"
        },
        {
          id: "guard", name: "铁壁誓约", glyph: "壁", cd: 15.0, key: "Z",
          type: "guard", shieldPct: 0.3, thorns: 0.6, duration: 5,
          energy: 20,
          desc: "获得 30% 最大生命的护盾与 60% 反伤，持续 5 秒。"
        }
      ]
    },
    {
      id: "ranger",
      name: "莉亚",
      title: "逐风",
      cls: "游侠",
      color: "#6fd6a0",
      accent: "#d8ffcf",
      glyph: "弓",
      blurb: "她在崖顶长大，把风当作弓弦。",
      base: {
        maxHp: 540, atk: 30, def: 12, aspd: 1.12,
        crit: 0.16, critDmg: 1.8, regen: 1.6, lifesteal: 0, thorns: 0
      },
      loadout: ["bow", "twin_daggers"],
      skills: [
        {
          id: "pierce", name: "穿云箭", glyph: "贯", cd: 5.2, key: "Q",
          type: "pierce", mult: 1.9, count: 5, spread: 0.16, speed: 1260,
          energy: 26,
          desc: "扇形射出 5 支穿透箭，每支 190% 伤害。"
        },
        {
          id: "windBlades", name: "风刃回旋", glyph: "旋", cd: 8.0, key: "X",
          type: "bladeStorm", mult: 0.95, count: 10, speed: 640, radius: 15,
          energy: 28,
          desc: "向四周甩出 10 道风刃，每道 95% 伤害。"
        },
        {
          id: "shadowStep", name: "逐影", glyph: "影", cd: 10.0, key: "Z",
          type: "shadowStep", distance: 220, dashTime: 0.18,
          haste: 0.4, duration: 4,
          energy: 18,
          desc: "向后跃开并隐入疾影，移速 +40%，持续 4 秒。"
        }
      ]
    },
    {
      id: "mage",
      name: "薇拉",
      title: "烬语",
      cls: "法师",
      color: "#b58cff",
      accent: "#9fe8ff",
      glyph: "焰",
      blurb: "她与灰烬中的旧神交换过名字，至今仍在偿还。",
      base: {
        maxHp: 470, atk: 36, def: 9, aspd: 0.95,
        crit: 0.1, critDmg: 1.95, regen: 1.2, lifesteal: 0, thorns: 0
      },
      loadout: ["staff", "frost_wand"],
      skills: [
        {
          id: "nova", name: "霜环", glyph: "霜", cd: 7.0, key: "Q",
          type: "nova", mult: 1.7, radius: 320, freeze: 2.4,
          energy: 35,
          desc: "冻结周围敌人 2.4 秒，并造成 170% 伤害。"
        },
        {
          id: "meteor", name: "烬陨", glyph: "陨", cd: 10.0, key: "X",
          type: "meteor", mult: 3.2, radius: 156, range: 320, burn: 2.6,
          energy: 42,
          desc: "召来烬星砸向瞄准处，造成 320% 范围伤害并点燃。"
        },
        {
          id: "vortex", name: "噬渊", glyph: "渊", cd: 13.0, key: "Z",
          type: "vortex", mult: 0.45, radius: 178, duration: 1.3,
          interval: 0.2, pull: 150,
          energy: 30,
          desc: "撕开噬渊，持续吸附并撕扯其中的敌人。"
        }
      ]
    }
  ];

  G.WEAPONS = {
    rarities: [
      { key: "common", name: "凡品", weight: 50, mult: 1.0, color: "#aab4c4" },
      { key: "rare", name: "精良", weight: 30, mult: 1.2, color: "#5fb4ff" },
      { key: "epic", name: "史诗", weight: 15, mult: 1.45, color: "#c084ff" },
      { key: "legend", name: "传说", weight: 5, mult: 1.8, color: "#ffb454" }
    ],
    prefixes: {
      common: ["旧铁", "粗制", "旅人"],
      rare: ["淬火", "月纹", "猎风"],
      epic: ["秘银", "星陨", "龙语"],
      legend: ["不熄", "烬王", "终焉"]
    },
    bases: {
      iron_sword: {
        id: "iron_sword", name: "长剑", kind: "melee", glyph: "剑",
        dmg: 1.0, aspd: 1.05, reach: 132, arc: 0.85, combo: [1, 1.1, 1.5],
        style: "slash", lunge: 8, color: "#e8eef6",
        desc: "均衡的近战武器，三段斜斩，挥砍方向随连段交替。"
      },
      greatsword: {
        id: "greatsword", name: "巨剑", kind: "melee", glyph: "巨",
        dmg: 1.65, aspd: 0.62, reach: 162, arc: 1.05, combo: [1, 1.12, 1.8],
        style: "slam", lunge: 5, knock: 170, shake: 3, color: "#ffcf8a",
        desc: "抬手竖劈，落点砸出裂地冲击，第三段将敌人砸飞。"
      },
      twin_daggers: {
        id: "twin_daggers", name: "双匕", kind: "melee", glyph: "匕",
        dmg: 0.6, aspd: 1.9, reach: 104, arc: 0.72, combo: [1, 1, 1.32],
        style: "flurry", lunge: 14, color: "#b8ffd0",
        desc: "贴身双匕连刺，一次挥击命中两段，第三段三连刺。"
      },
      spear: {
        id: "spear", name: "长枪", kind: "melee", glyph: "枪",
        dmg: 1.12, aspd: 0.92, reach: 205, arc: 0.46, combo: [1, 1.06, 1.55],
        style: "pierce", hitWidth: 26, lunge: 24, knock: 90, color: "#c8d8ff",
        desc: "直线突刺，贯穿枪尖前方一条直线上的所有敌人。"
      },
      bow: {
        id: "bow", name: "猎弓", kind: "ranged", glyph: "弓",
        dmg: 0.95, aspd: 1.25, range: 640, color: "#a8ffd0",
        proj: { kind: "arrow", speed: 1180, size: 10, radius: 11, color: "#b8f5c8" },
        desc: "快速射击，保持距离最安全。"
      },
      staff: {
        id: "staff", name: "炎杖", kind: "ranged", glyph: "杖",
        dmg: 1.2, aspd: 0.82, range: 580, color: "#ffb066",
        proj: { kind: "fireball", speed: 660, size: 16, radius: 16, splash: 66, color: "#ffb066" },
        desc: "掷出爆裂火球，命中后溅射。"
      },
      frost_wand: {
        id: "frost_wand", name: "霜枝", kind: "ranged", glyph: "霜",
        dmg: 0.85, aspd: 1.05, range: 560, color: "#9fe8ff",
        proj: { kind: "ice", speed: 820, size: 12, radius: 13, chill: 1, color: "#bff2ff" },
        desc: "冰霜弹使敌人减速。"
      }
    }
  };

  // 攻击时间轴（占整段动作的比例）：wind = 蓄力结束、开始出手，hit = 兵器命中帧，之后收势。
  // 结算与绘制读同一张表，保证“伤害发生在刀刃扫到的那一刻”。
  G.ATTACK_TIMING = {
    slash: { dur: 0.32, wind: 0.28, hit: 0.56 },
    pierce: { dur: 0.34, wind: 0.30, hit: 0.56 },
    flurry: { dur: 0.26, wind: 0.24, hit: 0.54 },
    slam: { dur: 0.50, wind: 0.42, hit: 0.66 },
    bow: { dur: 0.30, wind: 0.36, hit: 0.58 },
    staff: { dur: 0.36, wind: 0.46, hit: 0.64 }
  };

  G.MONSTERS = {
    slime: {
      id: "slime", name: "灰烬黏兽", shape: "blob",
      hp: 55, atk: 7, def: 0, speed: 30, aspd: 0.85, range: 62, size: 46,
      xp: 12, gold: 5,
      palette: { body: "#5b5a63", dark: "#33323a", accent: "#ff9a52", eye: "#ffd9a0" },
      tip: "从灰里长出来的东西，烧不尽。"
    },
    rat: {
      id: "rat", name: "荒原骨鼠", shape: "beast",
      hp: 40, atk: 6, def: 0, speed: 64, aspd: 1.25, range: 58, size: 34,
      xp: 10, gold: 4,
      palette: { body: "#8b7963", dark: "#4d4034", accent: "#d6b98c", eye: "#ffcf7a" },
      tip: "啃食战场的残余。"
    },
    wolf: {
      id: "wolf", name: "灰鬃狼", shape: "beast",
      hp: 72, atk: 9, def: 2, speed: 58, aspd: 1.1, range: 70, size: 44,
      xp: 14, gold: 6,
      palette: { body: "#6f7787", dark: "#3a3f4a", accent: "#c9d3e0", eye: "#8ff0ff" },
      tip: "成群时最危险。"
    },
    spider: {
      id: "spider", name: "幽林毒蛛", shape: "spider",
      hp: 58, atk: 8, def: 1, speed: 48, aspd: 0.7, range: 242, size: 40,
      ranged: true, xp: 13, gold: 6,
      palette: { body: "#4a3b58", dark: "#241c2e", accent: "#8fe08a", eye: "#b6ff8f" },
      tip: "在暗处吐出腐蚀性的丝。"
    },
    treant: {
      id: "treant", name: "苔甲树精", shape: "golem",
      hp: 155, atk: 12, def: 15, speed: 20, aspd: 0.7, range: 78, size: 58,
      xp: 22, gold: 10, armor: 0.12,
      palette: { body: "#4f5c42", dark: "#2b3325", accent: "#8fb56a", eye: "#d8ff9e" },
      tip: "树皮之下是缓慢的怒意。"
    },
    swarm: {
      id: "swarm", name: "噬光虫群", shape: "blob",
      hp: 26, atk: 5, def: 0, speed: 84, aspd: 1.5, range: 52, size: 22,
      xp: 6, gold: 2, pack: 2,
      palette: { body: "#8f7d3f", dark: "#4d4220", accent: "#ffe36e", eye: "#fff3b0" },
      tip: "单只不足为惧，但它们从不单只出现。"
    },
    imp: {
      id: "imp", name: "熔窟小鬼", shape: "biped",
      hp: 54, atk: 10, def: 1, speed: 42, aspd: 0.65, range: 302, size: 36,
      ranged: true, xp: 16, gold: 7,
      palette: { body: "#b7472f", dark: "#632016", accent: "#ffb05e", eye: "#ffe08a" },
      tip: "坏笑之后，总有一颗火球。"
    },
    golem: {
      id: "golem", name: "熔岩巨像", shape: "golem",
      hp: 245, atk: 15, def: 24, speed: 18, aspd: 0.55, range: 90, size: 64,
      xp: 30, gold: 14, armor: 0.18,
      palette: { body: "#5f3a32", dark: "#2e1a17", accent: "#ff7a38", eye: "#ffc46e" },
      tip: "石缝里流着尚未冷却的岩浆。"
    },
    salamander: {
      id: "salamander", name: "焰脊火蜥", shape: "beast",
      hp: 78, atk: 11, def: 3, speed: 74, aspd: 1.1, range: 68, size: 40,
      xp: 16, gold: 8,
      palette: { body: "#c25b2c", dark: "#6b2a12", accent: "#ffd35e", eye: "#fff0a0" },
      tip: "踏过之处，雪也会燃烧。"
    },
    wraith: {
      id: "wraith", name: "霜语幽魂", shape: "wraith",
      hp: 70, atk: 12, def: 2, speed: 36, aspd: 0.6, range: 322, size: 44,
      ranged: true, flying: true, onHit: "chill", xp: 18, gold: 8,
      palette: { body: "#5b87a5", dark: "#283d4e", accent: "#bff2ff", eye: "#e8feff" },
      tip: "它的低语会让弓弦变慢。"
    },
    yeti: {
      id: "yeti", name: "霜脊雪怪", shape: "biped",
      hp: 205, atk: 18, def: 15, speed: 25, aspd: 0.6, range: 84, size: 62,
      xp: 28, gold: 13, armor: 0.1,
      palette: { body: "#7f95a2", dark: "#3b4c57", accent: "#9fe8ff", eye: "#d6fbff" },
      tip: "它把骨头冻在皮毛里当装饰。"
    },
    frostspider: {
      id: "frostspider", name: "冰晶蛛", shape: "spider",
      hp: 66, atk: 10, def: 2, speed: 52, aspd: 0.7, range: 252, size: 38,
      ranged: true, onHit: "chill", xp: 17, gold: 8,
      palette: { body: "#5b7f9a", dark: "#2b3e51", accent: "#a8ecff", eye: "#e0fbff" },
      tip: "蛛网在寒风里结成了刀刃。"
    },
    dragonspawn: {
      id: "dragonspawn", name: "龙裔卫士", shape: "biped",
      hp: 138, atk: 14, def: 9, speed: 46, aspd: 0.95, range: 76, size: 50,
      xp: 26, gold: 12,
      palette: { body: "#9a3d4f", dark: "#4d1a25", accent: "#ff9f76", eye: "#ffd6a0" },
      tip: "鳞片是它唯一的誓言。"
    },
    whelp: {
      id: "whelp", name: "幼龙", shape: "dragon",
      hp: 102, atk: 13, def: 4, speed: 55, aspd: 0.7, range: 262, size: 44,
      ranged: true, flying: true, xp: 24, gold: 11,
      palette: { body: "#8f3c36", dark: "#481b1a", accent: "#ffcf6e", eye: "#fff0b0" },
      tip: "尚未成年，但吐息已经足够灼热。"
    },
    priest: {
      id: "priest", name: "龙骨祭司", shape: "biped",
      hp: 122, atk: 9, def: 6, speed: 30, aspd: 0.5, range: 282, size: 42,
      ranged: true, healer: true, xp: 28, gold: 13,
      palette: { body: "#7d8a6a", dark: "#3a4231", accent: "#c1ffb0", eye: "#e6ffcf" },
      tip: "它用龙骨敲出治愈的节拍。"
    },
    cinderhound: {
      id: "cinderhound", name: "烬猎犬", shape: "beast",
      hp: 62, atk: 8, def: 1, speed: 72, aspd: 1.2, range: 62, size: 38,
      xp: 14, gold: 6,
      palette: { body: "#7a4a3c", dark: "#3a1f18", accent: "#ffb066", eye: "#ffd98a" },
      tip: "焦黑的皮毛下，还亮着余火。"
    },
    sporeling: {
      id: "sporeling", name: "孢囊妖", shape: "blob",
      hp: 92, atk: 7, def: 3, speed: 32, aspd: 0.8, range: 64, size: 42,
      onHit: "chill", xp: 15, gold: 6,
      palette: { body: "#4f6a3e", dark: "#26331e", accent: "#d6ff8a", eye: "#f0ffbf" },
      tip: "呼吸间撒下让人脚步发沉的孢子。"
    },
    mossling: {
      id: "mossling", name: "小苔怪", shape: "blob",
      hp: 40, atk: 5, def: 1, speed: 40, aspd: 1, range: 48, size: 30,
      xp: 6, gold: 2,
      palette: { body: "#4f6a3e", dark: "#26331e", accent: "#b8e070", eye: "#f0ffbf" },
      tip: "苔庭里成群出没的小东西。"
    },
    lavahound: {
      id: "lavahound", name: "熔纹猎犬", shape: "beast",
      hp: 88, atk: 12, def: 2, speed: 68, aspd: 1.1, range: 66, size: 40,
      xp: 18, gold: 8,
      palette: { body: "#8a3a26", dark: "#421710", accent: "#ffb04a", eye: "#fff0a0" },
      tip: "它踩过的石板会留下发红的脚印。"
    },
    frostwisp: {
      id: "frostwisp", name: "霜灯", shape: "wraith",
      hp: 58, atk: 10, def: 1, speed: 40, aspd: 0.55, range: 300, size: 36,
      ranged: true, flying: true, onHit: "chill", xp: 17, gold: 8,
      palette: { body: "#8fc4dd", dark: "#35566b", accent: "#e0fbff", eye: "#ffffff" },
      tip: "以前是引路的灯，现在只引人走向深处。"
    },
    scaleguard: {
      id: "scaleguard", name: "裂鳞卫", shape: "biped",
      hp: 178, atk: 16, def: 13, speed: 40, aspd: 0.8, range: 82, size: 54,
      xp: 29, gold: 14, armor: 0.1,
      palette: { body: "#7a3545", dark: "#381420", accent: "#ffc48a", eye: "#ffe2b0" },
      tip: "鳞甲裂开的地方，长出了更硬的骨头。"
    }
  };

  G.BOSSES = {
    ashlord: {
      id: "ashlord", name: "灰烬领主", shape: "golem", title: "荒原的余烬之王",
      hp: 2100, atk: 24, def: 18, speed: 22, range: 112, size: 96,
      xp: 190, gold: 160, traits: ["quake"],
      palette: { body: "#57403c", dark: "#2a1715", accent: "#ff8a3d", eye: "#ffd98a" }
    },
    forestking: {
      id: "forestking", name: "林中古王", shape: "golem", title: "根须缠住了一千年",
      hp: 2400, atk: 23, def: 21, speed: 20, range: 120, size: 100,
      xp: 210, gold: 180, traits: ["quake", "summon"], summon: "treant",
      palette: { body: "#46553d", dark: "#212b1d", accent: "#9fe07a", eye: "#e0ffae" }
    },
    magma: {
      id: "magma", name: "熔心巨兽", shape: "beast", title: "地脉暴怒的心脏",
      hp: 2700, atk: 29, def: 16, speed: 26, range: 118, size: 106,
      xp: 230, gold: 200, traits: ["quake", "enrage"],
      palette: { body: "#6b2c22", dark: "#33100c", accent: "#ff6a2a", eye: "#ffd070" }
    },
    frostqueen: {
      id: "frostqueen", name: "霜冠女王", shape: "wraith", title: "冰渊之下唯一的王座",
      hp: 2250, atk: 27, def: 12, speed: 28, range: 338, size: 94,
      xp: 220, gold: 190, ranged: true, flying: true, traits: ["quake"],
      palette: { body: "#7fb3cf", dark: "#2c4558", accent: "#d6f6ff", eye: "#f2ffff" }
    },
    abyssdragon: {
      id: "abyssdragon", name: "深渊龙王", shape: "dragon", title: "崖底苏醒的终焉",
      hp: 3400, atk: 33, def: 20, speed: 30, range: 306, size: 118,
      xp: 300, gold: 280, ranged: true, flying: true, traits: ["quake", "enrage"], summon: "whelp",
      palette: { body: "#8b2f44", dark: "#3d1020", accent: "#ffb25e", eye: "#ffe8a8" }
    }
  };

  G.BIOMES = [
    {
      id: "ash", name: "灰烬堡垒", sub: "王庭烧尽之后，砖缝里还在发烫",
      pool: ["slime", "rat", "wolf", "cinderhound"], boss: "ashlord",
      stone: ["#4d3b48", "#614a58", "#7d616c"],
      trim: "#c98f62",
      floor: ["#6e5450", "#4a3638", "#2c2024"],
      glow: "#ffa45c", accent: "#ffb066", mote: "#ffcf8a",
      fog: "rgba(255,190,140,0.07)",
      sky: ["#2a1c2e", "#4a2b3a", "#7a4a45"],
      moon: "#ffd9a0", halo: "rgba(255,200,150,0.2)",
      ridges: ["#33233a", "#452e42", "#5c3c4c"],
      ground: ["#4a3438", "#2c2024", "#1a1418"]
    },
    {
      id: "forest", name: "苔庭", sub: "树根把整座地牢缝在了一起",
      pool: ["spider", "treant", "swarm", "sporeling"], boss: "forestking",
      stone: ["#3f5c4a", "#52745e", "#6d9478"],
      trim: "#9fe0a0",
      floor: ["#5c7a58", "#3c543e", "#24322a"],
      glow: "#9ff0b0", accent: "#7fe0a8", mote: "#c4ffd2",
      fog: "rgba(160,240,190,0.07)",
      sky: ["#122a24", "#1e4a38", "#2f6b4a"],
      moon: "#d9f4cf", halo: "rgba(160,240,190,0.18)",
      ridges: ["#1c3a30", "#28503f", "#386a52"],
      ground: ["#3a5242", "#243429", "#141d18"]
    },
    {
      id: "magma", name: "熔窟", sub: "岩壁深处，心脏仍在燃烧",
      pool: ["imp", "golem", "salamander", "lavahound"], boss: "magma",
      stone: ["#573a34", "#734b40", "#965f4d"],
      trim: "#ff9a5c",
      floor: ["#7a4a3a", "#4e2c26", "#2a1816"],
      glow: "#ff8a3c", accent: "#ff9a5c", mote: "#ffb066",
      fog: "rgba(255,140,80,0.08)",
      sky: ["#2a0f0c", "#5a1e12", "#8a3418"],
      moon: "#ffb27a", halo: "rgba(255,140,80,0.22)",
      ridges: ["#3a1a12", "#502418", "#6e341e"],
      ground: ["#4e2c26", "#2e1a16", "#1a0e0c"]
    },
    {
      id: "frost", name: "冰渊", sub: "连回声都被冻在墙里",
      pool: ["wraith", "yeti", "frostspider", "frostwisp"], boss: "frostqueen",
      stone: ["#3b5a74", "#4f7592", "#6c94ac"],
      trim: "#a8e8ff",
      floor: ["#7198ae", "#4a687c", "#2a3c4a"],
      glow: "#8fe4ff", accent: "#9fe8ff", mote: "#d6f8ff",
      fog: "rgba(160,230,255,0.08)",
      sky: ["#0d2436", "#1a4460", "#2f6e8e"],
      moon: "#e4f8ff", halo: "rgba(160,230,255,0.2)",
      ridges: ["#162e40", "#204258", "#2e5a74"],
      ground: ["#38566a", "#223846", "#121e26"]
    },
    {
      id: "nest", name: "龙巢", sub: "龙骨堆成的王座在呼吸",
      pool: ["dragonspawn", "whelp", "priest", "scaleguard"], boss: "abyssdragon",
      stone: ["#543a44", "#6e4a55", "#90606a"],
      trim: "#ffb0bc",
      floor: ["#7a4a50", "#523038", "#2c1a20"],
      glow: "#ff8f9c", accent: "#ff9fb0", mote: "#ffc4c4",
      fog: "rgba(255,160,170,0.07)",
      sky: ["#2a0f1e", "#4a1a30", "#6e2844"],
      moon: "#ffd8c4", halo: "rgba(255,150,160,0.2)",
      ridges: ["#32141f", "#46202e", "#5e2c40"],
      ground: ["#523038", "#321e26", "#1c1016"]
    }
  ];

  G.MAP = {
    stagesPerChapter: 3,
    chapters: 5,
    roundSize: 15
  };

  G.FLOOR_MODS = [
    {
      id: "ember", name: "余烬回响", glyph: "烬", color: "#ff9a5c",
      desc: "敌人生命 +12% · 金币 +30%", enemyHp: 0.12, goldPct: 0.30
    },
    {
      id: "bloodmoon", name: "血月", glyph: "月", color: "#ff6a7a",
      desc: "敌人攻击 +15% · 金币 +35%", enemyAtk: 0.15, goldPct: 0.35
    },
    {
      id: "gale", name: "狂风", glyph: "风", color: "#9fd8ff",
      desc: "敌人移速 +18% · 经验 +30%", enemySpeed: 0.18, xpPct: 0.30
    },
    {
      id: "bounty", name: "悬赏", glyph: "赏", color: "#ffca6a",
      desc: "首领遗物品质 +1 · 敌人生命 +18%", enemyHp: 0.18, loot: 1
    },
    {
      id: "hex", name: "咒潮", glyph: "咒", color: "#c8a8ff",
      desc: "敌人攻击 +22% · 稀有掉落提升", enemyAtk: 0.22, loot: 1
    },
    {
      id: "calm", name: "静火", glyph: "静", color: "#9fe0a0",
      desc: "无额外危险 · 金币 +12%", goldPct: 0.12
    }
  ];

  G.HAZARDS = {
    ash: { kind: "vent", name: "余烬喷口", color: "#ff9a5c", count: 3, period: 4.2, warn: 1.3, active: 0.7, dmg: 13, radius: 46 },
    forest: { kind: "thorn", name: "荆棘地", color: "#8fe08a", count: 3, period: 0.85, warn: 0, active: 0.85, dmg: 5, radius: 58 },
    magma: { kind: "geyser", name: "岩浆喷发", color: "#ff6a2a", count: 4, period: 3.4, warn: 1.0, active: 0.6, dmg: 17, radius: 52 },
    frost: { kind: "ice", name: "薄冰", color: "#a8e8ff", count: 3, period: 0, warn: 0, active: 0, dmg: 0, radius: 68 },
    nest: { kind: "breath", name: "龙息横扫", color: "#ff9fb0", count: 2, period: 5.2, warn: 1.4, active: 0.9, dmg: 15, radius: 300 }
  };

  G.ROOMS = {
    types: {
      battle: { name: "战斗", color: "#ff9a6a", glyph: "战", weight: 52, desc: "一群徘徊的怪物", reward: "金币 · 经验 · 祝福", risk: "普通敌群", grade: "normal" },
      elite: { name: "精英", color: "#ffca6a", glyph: "精", weight: 16, desc: "强敌守着战利品", reward: "词缀装备 · 大量金币", risk: "精英敌群", grade: "risk" },
      treasure: { name: "宝箱", color: "#7fe0d0", glyph: "宝", weight: 14, desc: "一件未知的武器", reward: "随机武器 · 金币", risk: "无守卫", grade: "safe" },
      shop: { name: "商店", color: "#9fd87a", glyph: "商", weight: 8, desc: "用金币换取力量", reward: "购买装备 · 补给", risk: "消耗金币", grade: "safe" },
      rest: { name: "篝火", color: "#ffb066", glyph: "火", weight: 10, desc: "休整，回复生命与药剂", reward: "回复生命 · 补满药剂", risk: "安全", grade: "safe" },
      event: { name: "事件", color: "#b9a6ff", glyph: "事", weight: 9, desc: "祭坛在等你开口", reward: "祝福三选一", risk: "未知代价", grade: "risk" },
      cursed: { name: "诅咒", color: "#ff7a9a", glyph: "咒", weight: 6, desc: "强敌与代价看守的战利品", reward: "稀有以上装备", risk: "生命代价 · 强敌", grade: "danger" },
      trial: { name: "试炼", color: "#ffd36a", glyph: "炼", weight: 5, desc: "限时击败守关者", reward: "祝福 · 稀有装备", risk: "限时挑战", grade: "danger" },
      boss: { name: "首领", color: "#ff6a7a", glyph: "王", weight: 0, desc: "这一层的守门人", reward: "首领遗物 · 祝福", risk: "首领战", grade: "danger" }
    },
    challengePool: ["elite", "cursed", "trial"],
    choiceDepths: [1, 2, 3, 4]
  };

  G.BOONS = [
    {
      id: "fury", name: "狂怒", glyph: "怒", tier: 1,
      desc: "自身攻击 +12%。", mods: { atkPct: 0.12 }
    },
    {
      id: "bulwark", name: "坚壁", glyph: "壁", tier: 1,
      desc: "自身最大生命 +14%。", mods: { hpPct: 0.14 }
    },
    {
      id: "eyes", name: "锐眼", glyph: "目", tier: 1,
      desc: "自身暴击率 +6%。", mods: { crit: 0.06 }
    },
    {
      id: "swift", name: "疾风", glyph: "风", tier: 1,
      desc: "自身攻速与技能冷却速度 +8%。", mods: { haste: 0.08 }
    },
    {
      id: "stride", name: "追风", glyph: "追", tier: 1,
      desc: "移动速度 +12%，更容易躲开敌人的攻击。", mods: { moveSpeed: 0.12 }
    },
    {
      id: "leech", name: "汲血", glyph: "血", tier: 1,
      desc: "自身获得 2% 吸血。", mods: { lifesteal: 0.02 }
    },
    {
      id: "thorns", name: "棘甲", glyph: "棘", tier: 1,
      desc: "受击时反弹相当于攻击力 25% 的伤害。", mods: { thorns: 0.25 }
    },
    {
      id: "arcane", name: "秘法", glyph: "法", tier: 1,
      desc: "技能伤害 +15%。", mods: { skillPower: 0.15 }
    },
    {
      id: "spring", name: "回春", glyph: "春", tier: 1,
      desc: "自身每秒回复 +2 生命。", mods: { regen: 2 }
    },
    {
      id: "greed", name: "贪婪", glyph: "贪", tier: 1,
      desc: "金币获取 +20%。", mods: { goldPct: 0.2 }
    },
    {
      id: "executioner", name: "处决", glyph: "决", tier: 1,
      desc: "对生命低于 35% 的敌人伤害 +30%。", mods: { execute: 0.3 }
    },
    {
      id: "vigor", name: "战意", glyph: "战", tier: 1,
      desc: "造成的一切伤害 +6%。", mods: { dmgPct: 0.06 }
    },
    {
      id: "ward", name: "护佑", glyph: "佑", tier: 1,
      desc: "受到的伤害 -6%。", mods: { dmgTaken: -0.06 }
    },
    {
      id: "echo", name: "回响", glyph: "响", tier: 2,
      desc: "技能伤害 +30%，技能冷却 -10%。", mods: { skillPower: 0.3, cdr: 0.1 }
    },
    {
      id: "dragonblood", name: "龙血", glyph: "龙", tier: 2,
      desc: "龙焰充能速度 +50%，龙焰伤害 +40%。", mods: { ultGain: 0.5, ultPower: 0.4 }
    },
    {
      id: "undying", name: "不灭", glyph: "生", tier: 2, unique: true,
      desc: "本次远征中，自身首次覆灭时以 40% 生命复活。", mods: { undying: 1 }
    },
    {
      id: "twin", name: "双生", glyph: "双", tier: 2, unique: true,
      desc: "普攻有 25% 概率追加一次攻击。", mods: { twin: 0.25 }
    },
    {
      id: "guardian", name: "壁垒", glyph: "垒", tier: 2,
      desc: "受到的伤害 -16%，荆棘 +40%。", mods: { dmgTaken: -0.16, thorns: 0.4 }
    },
    {
      id: "tyrant", name: "暴君", glyph: "王", tier: 2,
      desc: "自身攻击 +25%，最大生命 +10%。", mods: { atkPct: 0.25, hpPct: 0.1 }
    },
    {
      id: "windrunner", name: "风行者", glyph: "行", tier: 2,
      desc: "攻速与冷却速度 +18%，暴击率 +8%。", mods: { haste: 0.18, crit: 0.08 }
    },
    {
      id: "ember", name: "余烬", glyph: "烬", tier: 1, repeatable: true,
      desc: "金币获取 +15%。", mods: { goldPct: 0.15 }
    }
  ];

  G.CAMP = [
    { id: "blade", name: "锋刃", glyph: "刃", desc: "自身攻击", statKey: "atkPct", step: 0.08, base: 400, growth: 2.2 },
    { id: "bastion", name: "壁垒", glyph: "垒", desc: "自身最大生命", statKey: "hpPct", step: 0.08, base: 400, growth: 2.2 },
    { id: "forge", name: "秘银", glyph: "银", desc: "自身护甲", statKey: "def", step: 4, base: 500, growth: 2.25 },
    { id: "hunter", name: "猎手", glyph: "猎", desc: "自身暴击率", statKey: "crit", step: 0.02, base: 700, growth: 2.35 },
    { id: "fortune", name: "财富", glyph: "财", desc: "金币获取", statKey: "goldPct", step: 0.12, base: 600, growth: 2.15 }
  ];

  G.FORGE = {
    slots: 6,
    baseCost: 18,
    costStep: 7,
    refund: 0.35,
    maxTier: 9
  };

  G.SUPPLIES = [
    { id: "purse", name: "先行赏金", glyph: "金", color: "#ffca6a", cost: 6, max: 5, desc: "下一次远征开始时获得 200 金币。" },
    { id: "ember", name: "龙焰火种", glyph: "炎", color: "#ff9a5c", cost: 8, max: 3, desc: "下一次远征开始时获得 40 点龙焰充能。" },
    { id: "ash", name: "祝福香灰", glyph: "福", color: "#c8a8ff", cost: 10, max: 3, desc: "下一次远征开始时获得 1 个随机祝福。" },
    { id: "ward", name: "护心符", glyph: "护", color: "#7fd6cc", cost: 14, max: 1, desc: "下一次远征中，首次倒下时以 45% 生命复活。" }
  ];

  G.XP = {
    base: 52,
    growth: 1.31
  };

  G.EXTRACT = {
    soulRate: 0.08,
    riskPerRoom: 0.12,
    deathRate: 0.25,
    cacheGold: 12,
    cacheWeaponChance: 0.16
  };
})();
