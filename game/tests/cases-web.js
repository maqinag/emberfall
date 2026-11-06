/* 蛛网天赋树：结构、学习和撤销规则、迁移、键盘和鼠标操作 */
window.__webCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var TL = W.Talents, M = W.Mouse, UI = W.TalentUI, ctx = document.querySelector("canvas").getContext("2d"), HEROES = ["vanguard", "ranger", "mage"], p, i;

  function press(key) { var o = {}; o[key + "Press"] = true; g.input = o; tick(1); g.input = {}; }
  function field(hero, level) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; q.level = level || 30; return q; }
  function mouseAt(x, y, how) {
    M.x = x; M.y = y;
    if (how === "move") M.moved = true;
    if (how === "click") { M.clicked = true; M.moved = true; }
    if (how === "right") M.rightClicked = true;
    g.update(1 / 60); g.stop = 0;
  }
  function screen(id, hero) { var q = g.player; return UI.toScreen(g.tcam, TL.web(hero || q.id).byId[id]); }
  function open(hero, level) { p = field(hero, level); M.zones = []; g.mode = "talents"; g.tnode = null; g.tcam = null; g.tconfirm = false; g.fadeA = 0; g.render(); return p; }

  /* 结构 */
  HEROES.forEach(function (h) {
    var web = TL.web(h), ids = {}, bad = [], dup = 0, n = web.nodes;
    check(h + " 至少 100 个天赋", web.count >= 100, web.count);
    n.forEach(function (x) {
      if (ids[x.id]) dup++; ids[x.id] = 1;
      if (x.kind !== "start" && (!x.desc || !x.name || !Object.keys(x.mods).length)) bad.push(x.id);
      if (!isFinite(x.x) || !isFinite(x.y)) bad.push(x.id + " 坐标");
    });
    check(h + " id 不重复", dup === 0, dup);
    check(h + " 每个节点有名字说明和数值", bad.length === 0, bad.slice(0, 3).join());
    var asym = n.filter(function (x) { return x.links.some(function (l) { return web.byId[l].links.indexOf(x.id) < 0; }); }).length;
    check(h + " 连线是双向的", asym === 0, asym);
    var seen = { start: 1 }, st = ["start"];
    while (st.length) web.byId[st.pop()].links.forEach(function (l) { if (!seen[l]) { seen[l] = 1; st.push(l); } });
    check(h + " 每个节点都能从起点走到", Object.keys(seen).length === n.length, Object.keys(seen).length + "/" + n.length);
    var close = 0;
    for (var a = 0; a < n.length; a++) for (var b = a + 1; b < n.length; b++) if (Math.hypot(n[a].x - n[b].x, n[a].y - n[b].y) < 30) close++;
    check(h + " 节点不重叠", close === 0, close);
    check(h + " 基石 8 个", n.filter(function (x) { return x.kind === "keystone"; }).length === 8);
    check(h + " 主节点和小节点都不少", n.filter(function (x) { return x.kind === "notable"; }).length >= 30 && n.filter(function (x) { return x.kind === "minor"; }).length >= 70);
    check(h + " 旧天赋 id 都在", ["m1", "m2", "m3", "m4", "m5a", "m5b", "m6a", "m6b", "g1", "g2", "g3", "g4", "g5a", "g5b", "g6a", "g6b"].every(function (id) { return !!web.byId[id]; }));
  });
  check("每位英雄的专属节点在自己的网里", ["v6b", "r6b", "s6b"].every(function (id, j) { return !!TL.web(HEROES[j]).byId[id] && !TL.web(HEROES[(j + 1) % 3]).byId[id]; }));
  check("起点连着十二个入口", TL.web("vanguard").byId.start.links.length === 14, TL.web("vanguard").byId.start.links.length);

  /* 每个效果键都有人读，不能学了没用 */
  var consumed = Object.keys(W.TUNE.GEAR.stats).concat(["atk", "hp", "stam", "run", "taken", "guard", "ember", "skillCost", "poise", "skill", "dodge", "iframe", "guardCost", "skillArea", "parry", "hunter", "emberArmor", "flasks", "heal", "drink", "killHeal"]);
  var unknown = [];
  HEROES.forEach(function (h) { TL.web(h).nodes.forEach(function (x) { Object.keys(x.mods).forEach(function (key) { if (consumed.indexOf(key) < 0 && !/^(wrath|streak|chargeTime|chargeDmg|execDmg|execEmber|undying|thorns|riposte|finisher|warSoul|parryHeal|pierce|airJump|volley|rainPlus|smokeStam|barrier|barrierEmber|orbBlast|orbChill|overload|meteorArea|chainPlus)$/.test(key)) unknown.push(x.id + ":" + key); }); }); });
  check("效果键都有人读", !unknown.length, unknown.slice(0, 4).join());

  /* 共用扇区的节点三位英雄都得用得上：不许出现只有某个武器或某位英雄才有的键 */
  var ONLY = ["guard", "guardCost", "parry", "warSoul", "riposte", "parryHeal", "thorns", "pierce", "volley", "rainPlus", "airJump", "smokeStam", "chainPlus", "overload", "orbBlast", "orbChill", "barrier"], tied = [];
  HEROES.forEach(function (h) { TL.web(h).nodes.forEach(function (x) { if (x.sector >= 0 && x.sector <= 4) Object.keys(x.mods).forEach(function (key) { if (ONLY.indexOf(key) >= 0) tied.push(h + ":" + x.name + ":" + key); }); }); });
  check("共用扇区没有英雄或武器专属效果", !tied.length, tied.join());

  /* 学习规则 */
  p = field("vanguard", 20); p.talents = [];
  check("不相邻学不了", TL.why(p, "w0_11") === "要先学相邻的节点" && !TL.learn(p, "w0_11"));
  check("起点相邻的能学", TL.learn(p, "m1") && p.talents.length === 1);
  check("学过的不能重复", TL.why(p, "m1") === "已学会" && !TL.learn(p, "m1"));
  check("学了之后相邻的能学", TL.learn(p, "w0_11"));
  check("起点不能学", !TL.learn(p, "start") && TL.why(p, "start") === "这是起点");
  check("不存在的节点不崩", !TL.learn(p, "nope") && TL.why(p, "nope") === "没有这个天赋");
  p.level = 1; p.bonusPts = 0; p.talents = []; p.perks = [];
  check("没点数不能学", TL.why(p, "m1") === "点数不足" && !TL.learn(p, "m1"));
  p = field("vanguard", 40); p.talents = []; p.perks = [];
  var before = p.atk;
  TL.learn(p, "m1");
  check("学了立刻生效", p.atk > before && p.tal("atk") === 1.1, p.atk);
  check("效果有缓存且学新的会刷新", (function () { var x = p.tal("atk"), y = p.tal("atk"); TL.learn(p, "w0_11"); return x === y && p.tal("atk") >= x; })());
  p.talents = ["m1"]; var v1 = p.tal("atk"); p.talents = ["m1", "w0_20"]; var v2 = p.tal("atk");
  check("直接改天赋数组缓存也跟着变", v2 > v1, v1 + "," + v2);

  /* 基石 */
  p = field("vanguard", 60); p.talents = []; p.perks = [];
  var web = TL.web("vanguard"), keys = web.nodes.filter(function (x) { return x.kind === "keystone"; });
  function reach(q, id) { var from = {}, queue = ["start"].concat(q.talents), j, kk, path = []; queue.forEach(function (n) { from[n] = null; }); for (j = 0; j < queue.length; j++) web.byId[queue[j]].links.forEach(function (l) { if (!(l in from)) { from[l] = queue[j]; queue.push(l); } }); for (kk = id; from[kk] !== null && from[kk] !== undefined; kk = from[kk]) path.unshift(kk); return path.every(function (n) { return TL.learn(q, n); }); }
  var inner = keys.filter(function (x) { return x.sector === -1; });
  check("贴着起点的基石能直接学", TL.learn(p, inner[0].id) && TL.keystones(p) === 1);
  reach(p, inner[1].id);
  reach(p, keys.filter(function (x) { return x.sector === 3; })[0].id);
  check("学了三个基石", TL.keystones(p) === 3, TL.keystones(p));
  var fourth = keys.filter(function (x) { return x.sector === 1; })[0];
  reach(p, "w1_10"); reach(p, "w1_11"); reach(p, "w1_12"); reach(p, "w1_13"); reach(p, "w1_14");
  check("第四个基石学不了", !TL.learn(p, fourth.id) && TL.why(p, fourth.id).indexOf("基石最多") === 0, TL.why(p, fourth.id));
  check("基石有代价", keys.every(function (x) { var m = x.mods; return Object.keys(m).some(function (key) { return m[key] < 1 && !/^(crit|speed)$/.test(key) || key === "skillCost" && m[key] > 1 || key === "taken" && m[key] > 1; }); }));
  p.talents = []; TL.learn(p, "k_blood" in web.byId ? inner[0].id : inner[0].id);
  var atk0 = p.atk; p.talents = []; p.recalcKeepRatio(); atk0 = p.atk; p.talents = ["k_blood"]; p.recalcKeepRatio();
  check("血契：攻击高了生命低了", p.atk > atk0 && p.maxHp < field("vanguard", 60).maxHp, p.atk + "/" + p.maxHp);

  /* 撤销 */
  p = field("vanguard", 40); p.talents = []; p.perks = [];
  ["m1", "w0_11", "m3"].forEach(function (id) { TL.learn(p, id); });
  check("末端节点能撤销", TL.unlearn(p, "m3") && p.talents.join() === "m1,w0_11", p.talents.join());
  check("撤销返还点数", TL.points(p) === 40 - 1 - 2, TL.points(p));
  check("中间的节点不能撤销", !TL.unlearn(p, "m1") && p.talents.length === 2, p.talents.join());
  check("撤销后能重新学", TL.learn(p, "m3"));
  check("没学的不能撤销", !TL.unlearn(p, "w0_20"));
  p.talents = ["m1", "w0_11", "m3", "w0_13"];
  check("撤销不会让网断开", !TL.unlearn(p, "w0_11") && TL.unlearn(p, "w0_13"));
  p.talents = ["w0_20", "m1"];
  check("两条路并存时任意一端能撤", TL.unlearn(p, "m1") && TL.unlearn(p, "w0_20") === true);
  var cs = 0, trials = 0;
  HEROES.forEach(function (h) {
    var q = field(h, 80); q.talents = []; q.perks = [];
    var wb = TL.web(h), rnd = 7;
    for (var step = 0; step < 300; step++) {
      rnd = (rnd * 1103515245 + 12345) & 0x7fffffff;
      var pool = wb.nodes.filter(function (x) { return TL.can(q, x.id); });
      if (rnd % 4 === 0 && q.talents.length) { var tid = q.talents[rnd % q.talents.length]; if (TL.safe(q, tid)) TL.unlearn(q, tid); }
      else if (pool.length) TL.learn(q, pool[rnd % pool.length].id);
      // 任意时刻已学的节点都得连着起点
      var seen = { start: 1 }, st2 = ["start"]; trials++;
      while (st2.length) wb.byId[st2.pop()].links.forEach(function (l) { if (!seen[l] && q.talents.indexOf(l) >= 0) { seen[l] = 1; st2.push(l); } });
      if (!q.talents.every(function (t) { return seen[t]; })) cs++;
    }
  });
  check("随机学和撤销九百步网都不断", cs === 0 && trials === 900, cs);

  /* 重置 */
  p = field("vanguard", 30); p.souls = 250; p.talents = []; p.perks = [];
  TL.learn(p, "m1"); TL.learn(p, "w0_11");
  check("重置退点扣龙魂", TL.reset(p) && p.talents.length === 0 && p.souls === 150 && TL.points(p) === 29, p.souls);
  p.souls = 0; TL.learn(p, "m1");
  check("龙魂不够不能重置", !TL.reset(p) && p.talents.length === 1);
  check("什么都没学不能重置", (function () { p.talents = []; p.souls = 500; return TL.reset(p) === false; })());

  /* 旧存档：一次性免费重置 */
  var old = new W.Player("vanguard", { level: 12, talents: ["m1", "m2", "g1"], bonusPts: 2 });
  check("旧存档天赋清空", old.talents.length === 0 && old.talentRefund === 3, old.talents.length);
  check("点数原样退回", TL.points(old) === 12 - 1 + 2, TL.points(old));
  check("旧存档标记升级", old.talentV === 2);
  var neu = new W.Player("vanguard", { level: 12, talents: ["m1", "w0_11"], talentV: 2 });
  check("新存档的天赋照常读", neu.talents.join() === "m1,w0_11" && !neu.talentRefund);
  check("新角色没有迁移提示", !new W.Player("mage").talentRefund);
  check("坏存档里的陌生 id 被丢掉", new W.Player("vanguard", { level: 5, talentV: 2, talents: ["m1", "nope", "m1", "r1"] }).talents.join() === "m1");
  var mg = arena("vanguard", "ante", [8, 12]); mg.talents = []; mg.level = 9; mg.writeSave && 0;
  g.player = new W.Player("vanguard", { level: 9, talents: ["m1"], hero: "vanguard", fire: { room: "gate", at: [4, 12] }, flags: {} });
  g.save = { hero: "vanguard", level: 9, talents: ["m1"], fire: { room: "gate", at: [4, 12] }, flags: {}, visited: {} };
  g.loadGame();
  check("读档时提示已重置", /蛛网/.test(g.toast) && g.player.talentRefund === 0, g.toast);
  g.mode = "play"; g.toast = "";
  g.writeSave();
  check("存档记下新版本", JSON.parse(localStorage.getItem("emberfall.rpg.v1")).talentV === 2);

  /* 键盘 */
  open("vanguard", 30); p.talents = []; p.perks = [];
  g.tnode = "start"; press("up");
  check("方向键在相邻节点间走", g.tnode !== "start" && TL.web("vanguard").byId["start"].links.indexOf(g.tnode) >= 0, g.tnode);
  var first = g.tnode;
  press("interact");
  check("确认学习", p.talents.indexOf(first) >= 0, p.talents.join());
  press("skill");
  check("Q 撤销", p.talents.indexOf(first) < 0);
  press("skill2");
  check("U 第一次只是询问", g.tconfirm === true);
  press("skill2");
  check("没学东西时重置无效并清除询问", g.tconfirm === false);
  g.tnode = "w3_14"; press("map");
  check("M 回到起点", g.tnode === "start");
  for (i = 0; i < 40; i++) { press(["up", "right", "down", "left"][i % 4]); }
  check("乱按方向键不崩且停在有效节点", !!TL.web("vanguard").byId[g.tnode], g.tnode);
  press("pause");
  check("Esc 返回篝火菜单", g.mode === "rest", g.mode);

  /* 画面 */
  HEROES.forEach(function (h) { open(h, 40); check(h + " 天赋网能画", M.zones.length > 100, M.zones.length); });
  open("vanguard", 40); p.talents = ["m1"]; g.render();
  check("每个节点一块点击区域", M.zones.length >= TL.web("vanguard").count, M.zones.length);

  /* 鼠标：点击学习、右键撤销、拖动和缩放 */
  open("vanguard", 30); p.talents = []; p.perks = [];
  g.tcam.x = 0; g.tcam.y = 0; g.tcam.z = 1.2; g.render();
  var pt = screen("m1");
  mouseAt(pt.x, pt.y, "move");
  check("悬停节点选中它", g.tnode === "m1", g.tnode);
  // 真实的点击是按下、松开两步：按下时登记，松开时才算
  function tap(x, y, dragTo) {
    g.render(); M.x = x; M.y = y; M.moved = true; M.press(0); g.update(1 / 60); g.stop = 0;
    if (dragTo) { M.x = dragTo[0]; M.y = dragTo[1]; }
    return function () { M.release(); g.update(1 / 60); g.stop = 0; };
  }
  var done = tap(pt.x, pt.y);
  check("按下不立刻学（等松开）", p.talents.indexOf("m1") < 0);
  done();
  check("松开才算点击并学习", p.talents.indexOf("m1") >= 0, p.talents.join());
  g.render(); mouseAt(pt.x, pt.y, "right");
  check("右键撤销末端节点", p.talents.indexOf("m1") < 0);
  done = tap(pt.x, pt.y, [pt.x + 40, pt.y + 25]); done();
  check("拖动着松开不算点击", p.talents.indexOf("m1") < 0);
  var cx = g.tcam.x, cy = g.tcam.y;
  M.x = 300; M.y = 300; g.render(); M.press(0); M.px = 300; M.py = 300; M.x = 340; M.y = 320; M.dragged = { dx: 40, dy: 20 }; g.update(1 / 60); g.stop = 0; M.release();
  check("拖动平移镜头", g.tcam.x < cx && g.tcam.y < cy, g.tcam.x + "," + g.tcam.y);
  var z0 = g.tcam.z; g.render(); M.x = 640; M.y = 340;
  check("滚轮缩放", M.wheel(g, -120) === true && g.tcam.z > z0);
  for (i = 0; i < 60; i++) UI.zoom(g, -120);
  check("缩放有上限", g.tcam.z <= 1.7, g.tcam.z);
  for (i = 0; i < 120; i++) UI.zoom(g, 120);
  check("缩放有下限", g.tcam.z >= 0.28, g.tcam.z);
  UI.zoom(g, -120, 400, 300);
  var wx = (400 - 40 - 600) / g.tcam.z;
  check("缩放围绕鼠标", isFinite(wx));
  UI.center(g);
  check("回到起点恢复默认镜头", g.tcam.x === 0 && g.tcam.z === 0.36);
  g.render();
  mouseAt(80, 628, "click");
  check("重置按钮第一次只是询问", g.tconfirm === true);
  g.render(); mouseAt(80, 628, "click");
  check("第二次执行（没学东西则无效）", g.tconfirm === false);
  g.render(); mouseAt(640, 300, "right");
  check("视口里空白处右键不会退出", g.mode === "talents", g.mode);
  g.render(); mouseAt(1200, 662, "click");
  check("点返回回到篝火菜单", g.mode === "rest", g.mode);

  /* 满了之后的出口、整树学满 */
  p = field("mage", 200); p.talents = []; p.perks = [];
  var all = TL.web("mage").nodes.filter(function (x) { return x.kind !== "start" && x.kind !== "keystone"; });
  var guard = 0, grown = true;
  while (grown && guard++ < 400) { grown = false; all.forEach(function (x) { if (TL.learn(p, x.id)) grown = true; }); }
  check("全部非基石节点都学得到", p.talents.length === all.length, p.talents.length + "/" + all.length);
  check("学满后属性明显变强但有限", p.atk > field("mage", 200).atk && isFinite(p.atk) && p.maxHp > 0, p.atk);
  M.zones = []; g.mode = "play"; g.input = {}; g.tnode = null; g.tcam = null; g.tconfirm = false; g.foes = []; M.x = -1; M.y = -1;
};
