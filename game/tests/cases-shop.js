/* 灰商：分页、涨价、效果 */
window.__shopCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var CP = W.Camp, T = W.TUNE, M = W.Mouse, ctx = document.querySelector("canvas").getContext("2d"), p;

  function item(id) { return T.SHOP.filter(function (s) { return s.id === id; })[0]; }
  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }
  function field(level) { var q = arena("vanguard", "fire1", [15, 17]); g.foes = []; q.level = level || 1; q.souls = 1e6; g.flags = { elements: true, oath_dead: true }; return q; }

  /* 货架 */
  p = field(1);
  check("三页都有货", [0, 1, 2].every(function (i) { return CP.stock(g, i).length >= 3; }));
  check("每件货的页码合法", T.SHOP.every(function (s) { return s.page >= 0 && s.page < T.SHOP_PAGES.length; }));
  check("商品 id 不重复", new Set(T.SHOP.map(function (s) { return s.id; })).size === T.SHOP.length);
  check("旧商品顺序没动", T.SHOP[0].id === "shard" && T.SHOP[2].id === "page");

  /* 价格 */
  var heal = item("heal"), c1 = CP.price(g, heal);
  check("一级按底价", c1 === heal.cost, c1);
  p.level = 51; var c51 = CP.price(g, heal);
  check("等级高了价格涨", c51 === Math.round(heal.cost * (1 + T.SHOP_LEVEL * 50)) && c51 > c1, c51);
  p.level = 1;
  var before = p.souls; CP.buy(g, heal);
  check("买了扣的是现价", before - p.souls === c1, before - p.souls);
  check("连买涨价", CP.price(g, heal) === Math.round(heal.cost * heal.grow) , CP.price(g, heal));
  check("一次性商品不涨价", CP.price(g, item("bell")) === item("bell").cost);
  CP.resetRun(g);
  check("出裂隙后涨价清零", CP.price(g, heal) === c1 && CP.bought(g, heal) === 0, CP.price(g, heal));
  var n0 = CP.bought(g, item("page2")); CP.buy(g, item("page2")); CP.resetRun(g);
  check("天赋残页贰不清零", CP.bought(g, item("page2")) === n0 + 1);

  /* 买不起 */
  p.souls = c1 - 1; var s0 = p.souls;
  check("钱不够不能买也不扣", !CP.buy(g, heal) && p.souls === s0 && CP.bought(g, heal) === 0);

  /* 限购 */
  p.souls = 1e6; var b3 = item("box3");
  check("传世箱第一次能买", CP.buy(g, b3) && CP.sold(g, b3));
  var s1 = p.souls;
  check("传世箱限购一次", !CP.buy(g, b3) && p.souls === s1);
  CP.resetRun(g);
  check("出裂隙后可再买", !CP.sold(g, b3));

  /* 改坏的次数 */
  [-5, NaN, "x", 1e9, 2.7, null].forEach(function (bad) {
    g.flags.shopN_heal = bad;
    var pr = CP.price(g, heal);
    check("坏次数 " + bad + " 价格仍然有效", isFinite(pr) && pr >= 1 && pr <= heal.cost * Math.pow(heal.grow, T.SHOP_MAX_BUYS) + 1, pr);
  });
  delete g.flags.shopN_heal;

  /* 效果 */
  p = field(10); p.flasks = 0; var fmx = p.flaskMax;
  CP.buy(g, heal);
  check("回春药补满药瓶", p.flasks === fmx, p.flasks);
  var d0 = p.dust; CP.buy(g, item("dust"));
  check("残料 +40", p.dust === d0 + 40, p.dust);
  var oil0 = p.oil; CP.buy(g, item("oil"));
  check("灯油 +1", p.oil === oil0 + 1, p.oil);
  var lv0 = p.level, xp0 = p.xp; CP.buy(g, item("scroll"));
  var gained = (p.level - lv0) > 0 || p.xp > xp0;
  check("经验卷轴给经验", gained, p.level + "/" + p.xp);
  var bag0 = p.bag.length;
  [1, 2, 3].forEach(function (r) {
    p.bag.length = bag0; var id = "box" + r;
    CP.resetRun(g); CP.buy(g, item(id));
    var got = p.bag[p.bag.length - 1] || Object.keys(p.gear).map(function (s) { return p.gear[s]; }).filter(function (x) { return x && x.rarity === r; })[0];
    check(id + " 开出对应品质的装备", !!got && got.rarity === r, got && got.rarity);
  });
  var runeTotal = function () { return Object.keys(p.runes).reduce(function (a, id) { return a + p.runes[id]; }, 0); }, rt = runeTotal();
  CP.buy(g, item("runepack"));
  check("符文包给一枚符文", runeTotal() === rt + 1, runeTotal());
  var pts = W.Talents.points(p); CP.buy(g, item("page2"));
  check("天赋残页贰加一点", W.Talents.points(p) === pts + 1);

  /* 界面和操作 */
  p = field(5); g.mode = "shop"; g.shopPage = 0; g.cursor = 0; g.fadeA = 0; M.zones = []; g.render();
  check("商店有可点区域", M.zones.length >= 8, M.zones.length);
  press("right");
  check("右键换页并回到第一行", g.shopPage === 1 && g.cursor === 0, g.shopPage + "/" + g.cursor);
  press("left"); press("left");
  check("左键往前换页并循环", g.shopPage === 2, g.shopPage);
  g.shopPage = 0; M.zones = []; g.render();
  M.x = 480 + 160; M.y = 229; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点页签换页", g.shopPage === 1, g.shopPage);
  g.shopPage = 0; g.cursor = 0; M.zones = []; g.render();
  var souls0 = p.souls; M.x = 640; M.y = 280 - 8; M.moved = true; M.clicked = true; g.update(1 / 60); g.stop = 0;
  check("鼠标点商品购买", p.souls < souls0 && CP.bought(g, heal) === 1, p.souls + "/" + souls0);
  g.mode = "shop"; g.shopPage = 99; g.render(); press("down");
  check("坏页码也不会崩", g.shopPage >= 0 && g.shopPage < T.SHOP_PAGES.length, g.shopPage);
  check("出裂隙清零接在 Run.exit 上", typeof W.Run.exit === "function" && W.Run.exit.toString().indexOf("resetRun") >= 0);
  M.zones = []; M.x = -1; M.y = -1; g.mode = "play"; g.input = {}; g.foes = [];
};
