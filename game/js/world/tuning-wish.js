/* 祈火抽奖的数值。概率写在界面上，改这里界面会跟着变 */
(function () {
  "use strict";

  window.G.World.TUNE.WISH = {
    cost: 5, tenCost: 45,
    pity: 50,      // 累计这么多抽没出传奇，下一抽必出
    tenFloor: 2,   // 十连至少一件这个档位
    tiers: [
      { name: "普通", rate: 0.6, col: "#c8c0a8" },
      { name: "稀有", rate: 0.3, col: "#6ab0f0" },
      { name: "史诗", rate: 0.09, col: "#c79bff" },
      { name: "传奇", rate: 0.01, col: "#ff9a3a" }
    ],
    oil: { daily: 3, deep: 5, boss: 10, act2: 30 }, // deep 是每过 5 层
    legendDust: 60, // 大奖都拿齐后换的残料
    looks: {
      frost: { name: "霜火", hue: 170 },
      moss: { name: "苔光", hue: 80 },
      dusk: { name: "暮紫", hue: 260 }
    },
    decor: {
      lanterns: { name: "灯串" },
      pennants: { name: "彩旗" },
      fireflies: { name: "流萤" }
    }
  };
})();
