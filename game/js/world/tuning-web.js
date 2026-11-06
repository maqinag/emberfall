/* 蛛网天赋树的内容。六个扇区，每个扇区一个主题。小节点按模板循环，主节点和基石逐个手写。
   旧版的 40 个天赋保留原 id，放进锋刃、坚壁和专精三个扇区当主节点 */
(function () {
  "use strict";

  // 精进：每点基础值，k 越大曲线越平
  window.G.World.TUNE.REFINE = {
    k: 100,
    stats: {
      atk: { name: "攻击", per: 0.005 },
      hp: { name: "生命", per: 0.008 },
      crit: { name: "暴击率", per: 0.001 },
      souls: { name: "龙魂", per: 0.01 }
    }
  };

  window.G.World.TUNE.WEB = {
    maxKeystones: 3,
    // 六个扇区，专精扇区的名字取每位英雄自己的分支名
    sectors: [
      { id: "blade", name: "锋刃", col: "#e05a4a" },
      { id: "bulwark", name: "坚壁", col: "#6ab0f0" },
      { id: "nimble", name: "灵巧", col: "#8ed0a0" },
      { id: "ember", name: "余烬", col: "#ff9a3a" },
      { id: "elem", name: "元素", col: "#c79bff" },
      { id: "spec", name: "专精", col: "#e3b23c" }
    ],

    // 小节点：每个扇区三种，按格子循环
    minors: [
      [
        { name: "锋芒", desc: "攻击 +2%", mods: { atk: 1.02 } },
        { name: "洞察", desc: "暴击率 +1%", mods: { crit: 1.01 } },
        { name: "破绽", desc: "暴击伤害 +4%", mods: { critDmg: 1.04 } }
      ],
      [
        { name: "厚血", desc: "最大生命 +3%", mods: { hp: 1.03 } },
        { name: "坚皮", desc: "受到伤害 -1%", mods: { taken: 0.99 } },
        { name: "回春", desc: "药瓶药效时间 +4%", mods: { drink: 1.04 } }
      ],
      [
        { name: "轻盈", desc: "最大耐力 +3%", mods: { stam: 1.03 } },
        { name: "迅捷", desc: "跑速 +2%", mods: { run: 1.02 } },
        { name: "连贯", desc: "攻击速度 +2%", mods: { speed: 1.02 } }
      ],
      [
        { name: "蓄烬", desc: "余烬获取 +3%", mods: { ember: 1.03 } },
        { name: "精炼", desc: "技能伤害 +2.5%", mods: { skillDmg: 1.025 } },
        { name: "省烬", desc: "技能余烬消耗 -1.5%", mods: { skillCost: 0.985 } }
      ],
      [
        { name: "亲和", desc: "元素与技能伤害 +3%", mods: { elem: 1.03 } },
        { name: "嗜血", desc: "吸血 +0.3%", mods: { leech: 1.003 } },
        { name: "破势", desc: "架势积累 +2%", mods: { poise: 1.02 } }
      ]
    ],

    // 专精扇区的小节点，每位英雄不同
    specMinors: {
      vanguard: [
        { name: "铁壁", desc: "格挡的耐力消耗 -2%", mods: { guardCost: 0.98 } },
        { name: "震荡", desc: "技能范围 +2%", mods: { skillArea: 1.02 } },
        { name: "精准", desc: "弹反窗口 +0.004 秒", mods: { parry: 0.004 } }
      ],
      ranger: [
        { name: "灵活", desc: "闪避的耐力消耗 -2%", mods: { dodge: 0.98 } },
        { name: "猎手", desc: "对异常状态的敌人伤害 +2%", mods: { hunter: 1.02 } },
        { name: "疾风", desc: "跑速 +1.5%", mods: { run: 1.015 } }
      ],
      mage: [
        { name: "聚能", desc: "技能伤害 +2%", mods: { skill: 1.02 } },
        { name: "灵感", desc: "余烬获取 +2%", mods: { ember: 1.02 } },
        { name: "凝神", desc: "最大耐力 +2%", mods: { stam: 1.02 } }
      ]
    },

    // 灵巧、余烬、元素三个扇区的主节点，每个扇区 5 个
    notables: {
      nimble: [
        { name: "疾步", desc: "跑速 +10%", mods: { run: 1.1 } },
        { name: "轻身", desc: "闪避耐力消耗 -20%，无敌时间 +0.04 秒", mods: { dodge: 0.8, iframe: 0.04 } },
        { name: "连击手", desc: "攻击速度 +10%", mods: { speed: 1.1 } },
        { name: "绵长呼吸", desc: "最大耐力 +15%", mods: { stam: 1.15 } },
        { name: "稳扎稳打", desc: "最大耐力 +10%，受到伤害 -3%", mods: { stam: 1.1, taken: 0.97 } }
      ],
      ember: [
        { name: "聚烬", desc: "余烬获取 +20%", mods: { ember: 1.2 } },
        { name: "节流", desc: "技能余烬消耗 -10%", mods: { skillCost: 0.9 } },
        { name: "炽念", desc: "技能伤害 +12%", mods: { skillDmg: 1.12 } },
        { name: "回响", desc: "技能范围 +15%", mods: { skillArea: 1.15 } },
        { name: "烬甲", desc: "余烬满时受到伤害 -10%", mods: { emberArmor: 0.9 } }
      ],
      elem: [
        { name: "元素亲和", desc: "元素与技能伤害 +15%", mods: { elem: 1.15 } },
        { name: "猎手本能", desc: "对异常状态的敌人伤害 +15%", mods: { hunter: 1.15 } },
        { name: "饮血", desc: "吸血 +1.5%", mods: { leech: 1.015 } },
        { name: "破势", desc: "架势积累 +12%", mods: { poise: 1.12 } },
        { name: "专注", desc: "技能伤害 +8%，余烬获取 +8%", mods: { skillDmg: 1.08, ember: 1.08 } }
      ]
    },

    // 基石：改变打法，带代价。前六个在各扇区最外面，后两个贴着起点
    keystones: [
      { id: "k_blood", name: "血契", desc: "攻击 +25%，最大生命 -20%", mods: { atk: 1.25, hp: 0.8 } },
      { id: "k_mountain", name: "不动如山", desc: "受到伤害 -20%，跑速 -15%", mods: { taken: 0.8, run: 0.85 } },
      { id: "k_gale", name: "疾风", desc: "攻击速度 +25%，攻击 -10%", mods: { speed: 1.25, atk: 0.9 } },
      { id: "k_cinder", name: "烬烧", desc: "余烬获取 +60%，最大耐力 -20%", mods: { ember: 1.6, stam: 0.8 } },
      { id: "k_prism", name: "万象", desc: "元素与技能伤害 +40%，攻击 -10%", mods: { elem: 1.4, atk: 0.9 } },
      { id: "k_gamble", name: "孤注", desc: "技能伤害 +35%，技能余烬消耗 +25%", mods: { skillDmg: 1.35, skillCost: 1.25 } },
      { id: "k_fury", name: "狂暴", desc: "暴击伤害 +50%，受到伤害 +15%", mods: { critDmg: 1.5, taken: 1.15 } },
      { id: "k_leech", name: "吸魂", desc: "吸血 +3%，最大生命 -10%", mods: { leech: 1.03, hp: 0.9 } }
    ],

    // 几何：四条臂，每条臂五个节点，扇区之间留出缝隙
    layout: { levels: [150, 250, 350, 450, 550], arms: 4, armGap: 13, sector: 60, outer: 650, inner: 70 },

    // 主节点放在哪些格子，格子是 [臂, 层]
    legacyCells: [[1, 0], [2, 1], [1, 2], [2, 3], [0, 3], [3, 3], [0, 4], [3, 4]],
    newCells: [[1, 1], [2, 1], [1, 3], [2, 3], [1, 4]]
  };
})();
