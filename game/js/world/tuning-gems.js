/* 宝石：镶在装备孔里。id 写成 "颜色:品阶"，比如 "red:3"。
   孔数按装备品质算，旧装备不用迁移。数值只是初值，需要试玩调 */
(function () {
  "use strict";

  window.G.World.TUNE.GEMS = {
    tiers: ["碎裂", "普通", "无瑕", "完美", "皇家"],
    mul: [1, 2, 3.5, 5.5, 8],       // 品阶倍率
    fuse: 3,                        // 几颗同色同品阶合成一颗更高的
    unsocket: 5,                    // 摘下花的残料：品阶 × 这个数
    holes: [0, 1, 1, 2, 3],         // 按装备品质：粗制到传奇
    max: 9999,                      // 单种宝石库存上限
    list: {
      red: { name: "红玉", col: "#e0524a", key: "atk", base: 0.01, desc: "攻击" },
      amber: { name: "琥珀", col: "#e8a63a", key: "critDmg", base: 0.02, desc: "暴击伤害" },
      jade: { name: "翠玉", col: "#6ed08a", key: "leech", base: 0.0015, desc: "吸血" },
      blue: { name: "蓝玉", col: "#5aa8f0", key: "skillDmg", base: 0.015, desc: "技能伤害" },
      violet: { name: "紫晶", col: "#b98cf0", key: "elem", base: 0.015, desc: "元素与技能伤害" },
      white: { name: "白钻", col: "#e8e4d8", key: "hp", base: 0.015, desc: "最大生命" }
    },
    // 掉落：精英的概率，BOSS 每只固定掉几颗，高品阶的概率
    drop: { elite: 0.18, boss: 2, up: 0.25, bossUp: 0.35 }
  };
})();
