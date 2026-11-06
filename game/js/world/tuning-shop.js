/* 灰商的货。page：0 补给、1 装备、2 秘藏。
   repeat 可以反复买，每买一次涨价 grow 倍；reset 表示出裂隙回营地时涨价清零；limit 是清零前最多买几次。
   没有 repeat 的是一次性商品，旧存档的 shop_ 标记继续有效。前四件的顺序和 id 不能动 */
(function () {
  "use strict";

  var T = window.G.World.TUNE;

  T.SHOP_PAGES = ["补给", "装备", "秘藏"];
  // 价格随等级涨，等级没有上限，龙魂才不会越攒越不值钱
  T.SHOP_LEVEL = 0.02;
  T.SHOP_MAX_BUYS = 60;

  T.SHOP = [
    { id: "shard", page: 2, name: "药瓶碎片", desc: "药瓶上限 +1", cost: 450, gives: { flask: 1 } },
    { id: "bell", page: 2, name: "回响铃", desc: "遗物：处决回复的生命翻倍", cost: 700, gives: { relic: "echo_bell" } },
    { id: "page", page: 2, name: "天赋残页", desc: "获得 1 点天赋", cost: 900, needs: "oath_dead", gives: { talent: 1 } },
    { id: "shard2", page: 2, name: "药瓶碎片", desc: "药瓶上限 +1", cost: 1200, needs: "oath_dead", gives: { flask: 1 } },

    { id: "heal", page: 0, repeat: true, reset: true, grow: 1.15, name: "回春药", desc: "药瓶补满", cost: 80, gives: { flaskFull: 1 } },
    { id: "oil", page: 0, repeat: true, reset: true, grow: 1.15, needs: "elements", name: "灯油", desc: "祈火用的灯油 +1", cost: 600, gives: { oil: 1 } },
    { id: "dust", page: 0, repeat: true, reset: true, grow: 1.15, name: "残料", desc: "残料 +40，用来重铸和附魔", cost: 150, gives: { dust: 40 } },
    { id: "scroll", page: 0, repeat: true, reset: true, grow: 1.25, name: "经验卷轴", desc: "获得当前等级所需经验的 30%", cost: 400, gives: { xpPct: 0.3 } },

    { id: "box1", page: 1, repeat: true, reset: true, grow: 1.15, name: "精良装备箱", desc: "随机一件精良装备", cost: 350, gives: { gearBox: 1 } },
    { id: "box2", page: 1, repeat: true, reset: true, grow: 1.2, name: "珍藏装备箱", desc: "随机一件珍藏装备", cost: 1400, gives: { gearBox: 2 } },
    { id: "box3", page: 1, repeat: true, reset: true, grow: 1.3, limit: 1, name: "传世装备箱", desc: "随机一件传世装备，每次出裂隙后限购一次", cost: 5200, gives: { gearBox: 3 } },

    { id: "page2", page: 2, repeat: true, grow: 1.6, needs: "oath_dead", name: "天赋残页·贰", desc: "获得 1 点天赋，越买越贵", cost: 2400, gives: { talent: 1 } },
    { id: "gempack", page: 1, repeat: true, reset: true, grow: 1.2, needs: "elements", name: "宝石袋", desc: "随机一颗宝石，有机会是更高品阶", cost: 900, gives: { gemPack: 1 } },
    { id: "runepack", page: 2, repeat: true, reset: true, grow: 1.3, name: "符文包", desc: "随机一枚符文", cost: 1800, gives: { runePack: 1 } }
  ];
})();
