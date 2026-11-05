/* 进阶专精和根下之火修缮 */
window.__perkCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var CL = W.Classes, B = W.Build, RU = W.Runes, H = W.Herbs, p, ctx = document.querySelector("canvas").getContext("2d");

  function job(id, hero) {
    var q = arena(hero || "vanguard", "ante", [8, 12]);
    g.foes = []; g.flags.elements = true; g.flags.oldtree_dead = true; q.job = id; q.perks = []; q.bonusPts = 3; q.ember = 100;
    return q;
  }
  function press(key) { var i = {}; i[key + "Press"] = true; g.input = i; tick(1); g.input = {}; }

  /* 专精 */
  p = job("pyre"); var before = W.Talents.points(p);
  check("学专精花天赋点", CL.learn(g, "cost") && W.Talents.points(p) === before - 1);
  check("不能重复学", CL.learn(g, "cost") === false && p.perks.length === 1);
  check("不存在的专精不崩", CL.learn(g, "nope") === false);
  p = job(null);
  check("没进阶不能学", CL.learn(g, "cost") === false);
  p = job("pyre"); p.bonusPts = 0; p.level = 1;
  check("点数不够不能学", CL.learn(g, "cost") === false);
  p = job("pyre"); CL.learn(g, "cost"); p.ember = 60;
  check("淬炼后 60 余烬能放", CL.ready(p, g), CL.ultCost(p));
  CL.cast(p, g);
  check("按折后价扣余烬", p.ember === 0, p.ember);
  p = job("bulwark"); CL.learn(g, "power"); CL.cast(p, g);
  check("极致延长壁垒", Math.abs(p.bulwarkT - 7.8) < 0.01, p.bulwarkT);
  check("极致不改模板", CL.def(p).ult.time === 6);
  p = job("pyre"); CL.learn(g, "power"); var e = foeAt("scaleguard", 120, { hp: 1e6, maxHp: 1e6 }), h0 = e.hp; CL.cast(p, g); var big = h0 - e.hp;
  p = job("pyre"); e = foeAt("scaleguard", 120, { hp: 1e6, maxHp: 1e6 }); h0 = e.hp; CL.cast(p, g);
  check("极致加伤", big > (h0 - e.hp) * 1.2, big + " / " + (h0 - e.hp));
  p = job("hawk", "ranger"); var plain = CL.power(p); CL.learn(g, "master");
  check("精通放大被动", Math.abs(CL.power(p) - (1 + (plain - 1) * 1.5)) < 1e-9, CL.power(p));
  p = job("pyre"); CL.learn(g, "cost"); p.souls = W.TUNE.JOBS.reset; CL.reset(g);
  check("重置进阶清专精", !p.perks.length && !p.job);
  p = job("pyre"); CL.learn(g, "cost"); p.souls = 9999; W.Talents.reset(p);
  check("重置天赋也退专精点", !p.perks.length, p.perks.length);
  p = job("pyre"); CL.learn(g, "power"); g.writeSave();
  var q = new W.Player("vanguard", JSON.parse(JSON.stringify(g.save)));
  check("专精存档读回", q.perks[0] === "power");
  q = new W.Player("vanguard", { level: 2, up: { hp: 0, atk: 0, stam: 0 } });
  check("旧存档没有专精", q.perks.length === 0);

  /* 界面 */
  p = job("pyre"); g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  g.restItems.filter(function (x) { return x.label === "进阶"; })[0].act();
  W.Modes.jobs.draw(ctx, g);
  g.cursor = 2; press("interact");
  check("界面学专精", p.perks[0] === "cost", p.perks.join());
  g.cursor = 5; press("interact");
  check("返回项位置正确", g.mode === "rest", g.mode);
  p = job(null); g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  g.restItems.filter(function (x) { return x.label === "进阶"; })[0].act();
  W.Modes.jobs.draw(ctx, g); g.cursor = 2; press("interact");
  check("没进阶时第三项是返回", g.mode === "rest", g.mode);
  g.mode = "play";

  /* 修缮 */
  p = arena("vanguard", "ante", [8, 12]); g.foes = [];
  check("营地修缮台不混入根下项目", B.ids().join() === "forge,still,watch", B.ids().join());
  check("苔庭完成度不算根下项目", B.done(Object.assign({}, p, { build: { forge: 3, still: 2, watch: 2 } })));
  p = arena("vanguard", "moss_fire", [21, 21]); g.foes = []; p.souls = 1e5; p.wicks = 50; p.build = {};
  check("根下修缮台在", g.nearObject() && g.nearObject().kind === "build");
  check("根下只列两项", B.ids(g).join() === "garden,runeforge", B.ids(g).join());
  g.mode = "build"; g.cursor = 0; W.Modes.build.draw(ctx, g); press("interact");
  check("修药圃扣资源", B.level(p, "garden") === 1 && p.wicks === 48, p.wicks);
  g.mode = "play";

  /* 药圃 */
  p.herbs = {}; g.flags.garden_day = null;
  check("每天第一次休息收草药", H.garden(g) === 3 && (p.herbs.leaf + p.herbs.cap + p.herbs.root) === 3);
  check("当天不能再收", H.garden(g) === 0);
  var now = W.Rotate.now; W.Rotate.now = function () { return now.call(W.Rotate) + 86400000 * 2; };
  check("换天又能收", H.garden(g) === 3);
  W.Rotate.now = now;
  p.build = {}; g.flags.garden_day = null;
  check("没修药圃不给", H.garden(g) === 0);

  /* 符文台 */
  p.runes = { ember: 3 }; p.build = {};
  check("没修符文台不能换", RU.fuse(g, "ember") === null && p.runes.ember === 3);
  p.build = { runeforge: 1 }; p.runes = { ember: 2 };
  check("不够 3 颗不能换", RU.fuse(g, "ember") === null);
  p.runes = { ember: 3 };
  var got = RU.fuse(g, "ember", function () { return 0; });
  check("3 换 1 换到别的", got && got !== "ember" && p.runes.ember === 0 && p.runes[got] === 1, got);
  p.runes = { ember: 3 }; got = RU.fuse(g, "ember", function () { return 0.9999; });
  check("随机到边界也不换回同种", got && got !== "ember", got);
  g.mode = "play"; g.foes = []; g.input = {};
};
