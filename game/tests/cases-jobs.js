/* 采集、炼药、进阶 */
window.__jobCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var H = W.Herbs, CL = W.Classes, HT = W.TUNE.HERBS, J = W.TUNE.JOBS, p, e, hp;

  function fresh(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.foes = []; g.flags.elements = true; g.loot = []; return q; }
  function press(key) { var i = {}; i[key + "Press"] = true; g.input = i; tick(1); g.input = {}; }

  /* 采集 */
  var bad = [];
  Object.keys(H.SPOTS).forEach(function (id) {
    var r = W.ROOMS[id];
    W.Physics.compile(r, T);
    r.objects.filter(function (o) { return o.kind === "herb"; }).forEach(function (o) {
      var on = r.rects.concat(r.platRects).some(function (q) { return Math.abs(q.y - o.y * T) < 2 && o.x * T > q.x - 4 && o.x * T < q.x + q.w + 4; });
      if (!on) bad.push(o.id);
    });
  });
  check("采集点都长在地上", bad.length === 0, bad.join());
  p = arena("vanguard", "moss_hall", [18, 12]); g.foes = []; g.killed = {};
  var o = g.nearObject();
  check("靠近草药能采", o && o.kind === "herb", o && o.kind);
  g.interact(o);
  check("采到计入库存", p.herbs.leaf === 1, JSON.stringify(p.herbs));
  check("采过不能再采", H.pick(g, o) === false && p.herbs.leaf === 1);
  check("采过不再提示", !g.nearObject() || g.nearObject().kind !== "herb");
  g.rest({ kind: "fire", id: "x", x: 18, y: 12 }); g.mode = "play";
  check("休息后长回来", !H.cut(g, o));

  /* 炼药 */
  p = fresh(); p.herbs = { leaf: 1 };
  check("材料不够炼不了", H.brew(g, "tonic") === false && p.herbs.leaf === 1);
  p.herbs.leaf = 2;
  check("炼药扣材料", H.brew(g, "tonic") && p.herbs.leaf === 0 && p.kit.tonic === 1);
  check("第一瓶自动设快捷", p.kitSel === "tonic");
  check("不存在的药不崩", H.brew(g, "nope") === false);
  p.herbs.leaf = 99; p.kit.tonic = HT.carry;
  check("满了不能再炼", H.brew(g, "tonic") === false && p.herbs.leaf === 99);

  /* 使用 */
  p = fresh(); p.kit = { tonic: 1 }; p.kitSel = "tonic"; p.hp = 10;
  press("item");
  check("快捷键喝强心药", p.hp > 10 && !p.kit.tonic, p.hp);
  hp = p.hp; press("item");
  check("没药按键无事", p.hp === hp);
  p = fresh(); p.kit = { skin: 1 }; p.kitSel = "skin"; H.use(p, g); p.hp = 500; p.maxHp = 1000; p.iframe = 0; p.takeHit(100, p.x + 50, g, null);
  check("坚肤药减伤", Math.round(500 - p.hp) === 80, 500 - p.hp);
  for (var i = 0; i < 31 * 60; i++) { p.iframe = 9; tick(1); }
  check("增益到时结束", !H.active(p, "skin"));
  p = arena("vanguard", "moss_bog", [16, 13]); g.foes = []; p.kit = { antidote: 1 }; p.kitSel = "antidote"; H.use(p, g); p.iframe = 99; hp = p.hp; tick(60);
  check("解毒药挡雾", p.hp === hp && !p.fogged, hp - p.hp);
  p = fresh(); p.kit = { oil: 1 }; p.kitSel = "oil"; H.use(p, g); e = foeAt("scaleguard", 150, { hp: 1e5, maxHp: 1e5 }); g.hitFoe(e, 50, 1, false);
  check("火油让攻击带灼烧", e.st && e.st.burn, JSON.stringify(e.st));
  p = fresh(); p.kit = { tonic: 1 }; p.kitSel = "tonic"; g.duel = { round: 1 }; p.hp = 10;
  check("决斗不能喝快捷药", H.use(p, g) === false && p.kit.tonic === 1);
  g.duel = null;

  /* 进阶 */
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; g.flags = { arena_ante: true };
  check("没打守根者不能进阶", CL.pick(g, "pyre") === false && !p.job);
  g.flags.oldtree_dead = true;
  check("别人的职业选不了", CL.pick(g, "cinder") === false);
  check("打完一位能进阶", CL.pick(g, "pyre") && p.job === "pyre");
  check("已选不能再选", CL.pick(g, "bulwark") === false && p.job === "pyre");
  p.souls = 10;
  check("龙魂不够不能重置", CL.reset(g) === false && p.job === "pyre");
  p.souls = J.reset + 5;
  check("重置扣龙魂", CL.reset(g) && !p.job && p.souls === 5);
  g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  var lab = g.restItems.map(function (x) { return x.label; });
  check("开放后篝火有进阶", lab.indexOf("进阶") >= 0 && lab.indexOf("技能") === 7, lab.join());
  g.mode = "play";

  function job(hero, id, ember) {
    var q = fresh(hero); g.flags.oldtree_dead = true; q.job = id; q.ember = ember === undefined ? 100 : ember; return q;
  }
  var base;
  p = job("vanguard", null); p.riposteT = 1; base = p.power();
  p.job = "bulwark";
  check("守誓者反击加成", Math.abs(p.power() / base - J.riposte) < 0.001, p.power() / base);
  p = job("vanguard", null); p.charged = true; base = p.power(); p.job = "pyre";
  check("焚誓者蓄力加成", Math.abs(p.power() / base - J.heavy) < 0.001);
  p = job("ranger", "shade"); base = p.power(); p.rollT = 0.1; tick(1); var boosted = p.power();
  check("影猎闪避后加成", boosted > base, boosted / base);
  p.rollT = 0; for (i = 0; i < 100; i++) tick(1);
  check("影猎加成到时结束", Math.abs(p.power() - base) < 0.001);
  p = job("ranger", null); base = p.power(); p.job = "hawk";
  check("鹰眼远程加成", Math.abs(p.power() / base - J.ranged) < 0.001);
  p = job("mage", "cinder"); e = foeAt("scaleguard", 300, { hp: 1e5, maxHp: 1e5 }); W.Status.add(g, e, "burn", 100); var h0 = e.hp; tick(40);
  var hot = h0 - e.hp;
  p.job = null; e = foeAt("scaleguard", 300, { hp: 1e5, maxHp: 1e5 }); W.Status.add(g, e, "burn", 100); h0 = e.hp; tick(40);
  check("灰烬师灼烧更痛", hot > h0 - e.hp, hot);
  p = job("mage", "frost"); e = foeAt("scaleguard", 300); W.Status.add(g, e, "frost", 10);
  check("霜语者冰冻更久", e.chillT > W.TUNE.STATUS.frost.time, e.chillT);

  /* 终极技能 */
  p = job("vanguard", "bulwark", 10);
  check("余烬不够放不了终极", !CL.ready(p, g));
  press("ult");
  check("按键没反应", !p.bulwarkT);
  p = job("vanguard", "bulwark"); press("ult"); p.hp = 500; p.maxHp = 1000; p.iframe = 0; p.takeHit(100, p.x + 50, g, null);
  check("誓约壁垒减伤", Math.round(500 - p.hp) === 40 && p.ember === 20, 500 - p.hp);
  p = job("vanguard", "bulwark"); g.duel = { round: 1 };
  check("决斗不能放终极", !CL.ready(p, g));
  g.duel = null;
  check("没进阶没有终极", (p.job = null, !CL.ready(p, g)));
  [["vanguard", "pyre"], ["ranger", "shade"], ["ranger", "hawk"], ["mage", "cinder"], ["mage", "frost"]].forEach(function (c) {
    p = job(c[0], c[1]); e = foeAt("scaleguard", 120, { hp: 1e5, maxHp: 1e5 }); e.state = "idle"; p.flip = 1; hp = e.hp;
    press("ult"); tick(40);
    check(c[1] + " 终极生效", e.hp < hp || e.chillT > 0, hp - e.hp);
    g.shots = [];
  });
  p = job("ranger", "shade"); press("ult");
  check("没敌人放终极不崩", p.ember === 20);
  p = job("mage", "frost"); var b = new W.Enemy("oldtree", p.x + 200, p.y, true); b.active = false; g.foes.push(b); b.state = "idle"; press("ult");
  check("绝对零度对首领只减速", b.state !== "recover" || b.isBoss && b.chillT > 0, b.state);

  /* 存档和界面 */
  p = job("mage", "cinder"); p.herbs = { leaf: 3 }; p.kit = { tonic: 2 }; p.kitSel = "tonic"; g.writeSave();
  var q = new W.Player("mage", JSON.parse(JSON.stringify(g.save)));
  check("进阶和药存档读回", q.job === "cinder" && q.herbs.leaf === 3 && q.kit.tonic === 2 && q.kitSel === "tonic");
  q = new W.Player("mage", { level: 3, up: { hp: 0, atk: 0, stam: 0 } });
  check("旧存档没有进阶", !q.job && !Object.keys(q.kit).length);
  var ctx = document.querySelector("canvas").getContext("2d");
  p = job("vanguard", null); p.herbs = { leaf: 2 }; g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  g.restItems.filter(function (x) { return x.label === "炼药"; })[0].act();
  W.Modes.alchemy.draw(ctx, g); press("interact");
  check("界面炼药", p.kit.tonic === 1);
  press("pause");
  check("退回炼药项", g.mode === "rest" && g.restItems[g.cursor].label === "炼药", g.cursor);
  g.restItems.filter(function (x) { return x.label === "进阶"; })[0].act();
  W.Modes.jobs.draw(ctx, g); press("interact");
  check("界面选进阶", p.job === "bulwark", p.job);
  press("pause");
  check("退回进阶项", g.mode === "rest" && g.restItems[g.cursor].label === "进阶");
  check("十一项菜单放得下", 228 + (g.restItems.length - 1) * Math.min(40, 360 / g.restItems.length) < 600);
  g.mode = "play"; g.input = {}; g.foes = []; g.shots = [];
};
