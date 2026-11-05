/* 长线循环：深根、传奇、轮换、多存档、名册、二周目 */
window.__loopCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var D = W.Deep, RT = W.Rotate, L = W.Legend, SL = W.Slots, RO = W.Roster, p, e, i;
  var KEY = W.Net.SAVE_KEY, realSay = g.say, realNow = RT.now, realWrite = g.writeSave;

  function clean() {
    localStorage.removeItem(KEY); localStorage.removeItem(SL.ACCOUNT);
    G.HEROES.forEach(function (h) { localStorage.removeItem(SL.key(h.id)); localStorage.removeItem(SL.key(h.id) + ".bak"); });
  }
  function fresh(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.foes = []; g.flags.elements = true; g.flags.act1_done = true; g.loot = []; return q; }
  function wear(p, id) { var it = L.make(id); p.gear[it.slot] = it; return it; }

  clean();
  /* 深根 */
  p = fresh();
  check("没通关第二幕深根锁着", W.Run.list(g).filter(function (r) { return r.id === "deep"; })[0].locked);
  g.flags.act2_done = true;
  check("通关后解锁", !W.Run.list(g).filter(function (r) { return r.id === "deep"; })[0].locked);
  check("检查点从第 1 层起", D.startFloor(g) === 1);
  g.flags.deep_best = 12;
  check("检查点取整到 11", D.startFloor(g) === 11);
  g.flags.deep_best = 15;
  check("刚好 15 层从 16 起", D.startFloor(g) === 16);
  g.coop = true;
  check("联机从第 1 层打", D.startFloor(g) === 1);
  g.coop = false;
  g.flags.deep_best = 0;
  check("第 5 层是首领", D.boss({ floor: 5 }) === "sporemother" && D.boss({ floor: 20 }) === "forestking" && D.boss({ floor: 25 }) === "sporemother");
  check("其余层没有首领", !D.boss({ floor: 6 }));
  var w = D.waves({ floor: 40 });
  check("深层波次有效", w.length === 2 && w[0].every(function (f) { return W.TUNE.FOES[f.id]; }));
  check("强度随层数涨", D.power(g, { floor: 30 }) > D.power(g, { floor: 2 }));

  g.say = function () {};
  p = fresh(); g.flags.act2_done = true; W.Run.start(g, "deep");
  check("进深根房间", g.room.area === "deep" && g.run.floor === 1, g.room.id);
  check("深根没有层数上限", W.Run.total(g.run) === Infinity);
  function clearFloor() {
    for (var f = 0; f < 900; f++) {
      g.player.iframe = 9;
      g.foes.forEach(function (o) { if (!o.dead) o.damage(1e7, 0, g); });
      if (g.mode === "boon") { W.Run.takeBoon(g, g.boonList[0]); }
      if (g.mode !== "play") g.mode = "play";
      tick(1);
      if (g.run.floor >= target) return;
    }
  }
  var target = 6; clearFloor();
  check("能连续往下打并过首领层", g.run.floor >= 6, g.run.floor);
  g.mode = "pause"; g.cursor = 4; g.input = { interactPress: true }; tick(1); g.input = {};
  check("中途退出也结算", g.mode === "runend" && g.result.deep && g.result.souls > 0, g.mode);
  check("记录最深层", g.flags.deep_best === g.run.floor - 1, g.flags.deep_best);
  check("今天首次翻倍", g.result.anomaly);
  check("账号记录深度", RO.data().deep.vanguard === g.flags.deep_best);
  var once = g.result.souls;
  W.Run.exit(g);
  check("退出后回到挑战前", !g.run && g.mode === "play");
  p = fresh(); g.flags.act2_done = true; g.flags.anomaly_day = RT.day(); W.Run.start(g, "deep"); g.run.floor = 7;
  var r2 = D.settle(g, g.run);
  check("当天第二次不翻倍", !r2.anomaly);
  g.run.over = true; W.Run.exit(g);
  p = fresh(); g.flags.act2_done = true; W.Run.start(g, "deep");
  W.Run.finish(g, false);
  check("第 1 层就死不用掉翻倍", g.flags.anomaly_day !== RT.day() && g.result.souls === 0, g.flags.anomaly_day);
  W.Run.exit(g);

  /* 深层词缀 */
  p = fresh(); g.flags.act2_done = true; W.Run.start(g, "deep"); g.run.floor = 25;
  e = new W.Enemy("treant", 300, 400, false, true); D.dress(g, e, g.run);
  check("深层精英词缀更多", e.affix.length >= 3, e.affix);
  g.run.over = true; W.Run.exit(g);

  /* 传奇 */
  check("每位英雄 5 件传奇", ["vanguard", "ranger", "mage"].every(function (h) { return L.ids(h).length === 5; }));
  var it = L.make("embercore");
  check("传奇有独立名字和效果", it.name === "烬心" && it.legend === "embercore" && L.desc(it).indexOf("余烬") >= 0, it.name);
  check("传奇放在指定部位", it.slot === "charm");
  p = fresh(); wear(p, "embercore"); p.ember = 0; e = foeAt("rat", 200); e.damage(9999, 1, g);
  check("烬心击杀回余烬", p.ember >= 20, p.ember);
  p = fresh(); wear(p, "scales"); e = foeAt("scaleguard", 40, { hp: 1e4, maxHp: 1e4 }); var hp = e.hp; p.iframe = 0; p.takeHit(100, e.x, g, e);
  check("逆鳞反伤", e.hp < hp, hp - e.hp);
  p = fresh(); wear(p, "scales"); p.iframe = 0; hp = p.hp; p.takeHit(50, p.x + 10, g, null);
  check("逆鳞没来源不崩", p.hp < hp);
  p = fresh(); wear(p, "scales"); hp = 500; p.hp = 500; p.iframe = 0;
  var duelSrc = { duel: true, state: "act", atkDir: -1, damage: function () { throw new Error("决斗不该反伤"); } };
  p.takeHit(50, p.x + 10, g, duelSrc);
  check("决斗里传奇不触发", p.hp < 500);
  p = fresh(); wear(p, "aftershock"); e = foeAt("scaleguard", 80, { hp: 1e4, maxHp: 1e4 }); hp = e.hp; g.parried(null);
  check("余震之铠弹反震地", e.hp < hp, hp - e.hp);
  p = fresh("ranger"); wear(p, "viper"); e = foeAt("scaleguard", 80, { hp: 1e4, maxHp: 1e4 }); p.stam = 100; g.input = { dodgePress: true, right: true }; tick(1); g.input = {};
  check("蝮尾闪避上毒", e.st && e.st.poison, JSON.stringify(e.st));
  p = fresh("ranger"); wear(p, "splitter"); e = foeAt("scaleguard", 300, { hp: 1e5, maxHp: 1e5 }); g.shots = [];
  g.shoot({ x: e.x - 20, y: e.y - 30, vx: 900, vy: 0, r: 7, dmg: 10, owner: "hero", kind: "arrow", life: 1 });
  var peak = 0;
  for (i = 0; i < 80; i++) { tick(1); peak = Math.max(peak, g.shots.length); }
  check("分岔羽不会无限分裂", peak <= 3 && g.shots.length === 0, peak);
  p = fresh("mage"); wear(p, "echo"); p.skills = ["chain", null]; p.level = 9; p.ember = 100; e = foeAt("scaleguard", 150, { hp: 1e5, maxHp: 1e5 }); hp = e.hp;
  W.Skills.cast(p, g, 0); var first = hp - e.hp; tick(30);
  check("回声烬放两次", hp - e.hp > first * 1.5, (hp - e.hp) + " / " + first);
  p = fresh("mage"); wear(p, "starcrown"); p.skills = ["meteor", null]; p.ember = 100; g.shots = []; W.Skills.cast(p, g, 0);
  check("星坠冠多两颗", g.shots.length === 3, g.shots.length);
  g.shots = [];
  p = fresh(); wear(p, "embercore"); W.Gear.take(g, L.make("embercore"));
  check("拿到传奇进名册", RO.has("legends", "embercore"));
  p = fresh(); g.flags.first_legend = false; e = new W.Enemy("forestking", p.x + 200, p.y, true); e.active = false; g.foes.push(e); L.maybe(g, e);
  check("第一次打倒古王必掉传奇", g.loot.some(function (l) { return l.item.legend; }) && g.flags.first_legend);
  g.loot = []; L.maybe(g, e);
  check("第二次不白送", !g.loot.length);
  var saved = JSON.parse(JSON.stringify(L.make("trophy")));
  p = fresh("ranger"); p.gear = {}; p.gear[saved.slot] = saved; g.player = p; g.writeSave();
  var q = new W.Player("ranger", JSON.parse(JSON.stringify(g.save)));
  check("传奇存档读回", q.gear[saved.slot].legend === "trophy");

  /* 轮换 */
  p = fresh(); g.flags.act2_done = true;
  RT.now = function () { return new Date(2026, 10, 5, 12).getTime(); };
  RT.refresh(g); var a = W.Quests.LIST.daily_0.title, day0 = RT.day();
  RT.now = function () { return new Date(2026, 10, 5, 23, 59).getTime(); };
  RT.refresh(g);
  check("同一天委托不变", W.Quests.LIST.daily_0.title === a && RT.day() === day0);
  var titles = {};
  for (i = 0; i < 12; i++) {
    (function (n) { RT.now = function () { return new Date(2026, 10, 5 + n, 12).getTime(); }; })(i);
    RT.refresh(g);
    titles[W.Quests.LIST.daily_0.title] = 1;
  }
  check("不同天委托会变", Object.keys(titles).length >= 3, Object.keys(titles).join());
  var dd = [0, 1, 2].map(function (n) { return W.Quests.LIST["daily_" + n].title; });
  check("同一天三条不重复", new Set(dd).size === 3, dd.join());
  W.Quests.start(g, "daily_0"); g.flags.q_daily_0.n = 1;
  RT.now = function () { return new Date(2026, 10, 30, 12).getTime(); };
  RT.refresh(g);
  check("换天清进度", !g.flags.q_daily_0);
  check("今日委托出现在板上", W.Quests.board(g).indexOf("daily_1") >= 0);
  g.flags.act2_done = false;
  check("没通关看不到今日委托", W.Quests.board(g).indexOf("daily_1") < 0);
  g.flags.act2_done = true;
  var wk = {};
  for (i = 0; i < 6; i++) {
    (function (n) { RT.now = function () { return new Date(2026, 10, 2 + n * 7, 12).getTime(); }; })(i);
    wk[RT.week().name] = 1;
  }
  check("每周规则轮换", Object.keys(wk).length >= 4, Object.keys(wk).join());
  RT.now = function () { return new Date(2026, 10, 2, 12).getTime(); }; var w1 = RT.weekNo();
  RT.now = function () { return new Date(2026, 10, 8, 12).getTime(); };
  check("一周内规则不变", RT.weekNo() === w1, RT.weekNo());
  RT.now = realNow;

  /* 多存档 */
  clean();
  var A = { hero: "vanguard", level: 7, up: { hp: 0, atk: 0, stam: 0 }, souls: 111, flags: { act1_done: true }, visited: {}, fire: { room: "gate", at: [4, 12] }, savedAt: 1 };
  localStorage.setItem(KEY, JSON.stringify(A));
  check("旧存档不迁移也认", SL.info("vanguard").level === 7 && !SL.info("mage"));
  g.mode = "select";
  SL.choose(g, "mage");
  check("选新英雄开新档", g.player.id === "mage" && g.mode === "intro", g.mode);
  check("原存档收进格子", JSON.parse(localStorage.getItem(SL.key("vanguard"))).souls === 111);
  g.mode = "play"; g.enter("gate", [4, 12]); g.player.souls = 222; realWrite.call(g);
  check("新英雄写入当前档", JSON.parse(localStorage.getItem(KEY)).hero === "mage");
  SL.choose(g, "vanguard");
  check("切回原英雄进度还在", g.player.id === "vanguard" && g.player.souls === 111 && g.player.level === 7, g.player.souls);
  check("法师档也还在", SL.info("mage").souls === 222);
  SL.choose(g, "mage");
  check("再切回法师", g.player.id === "mage" && g.player.souls === 222);
  SL.choose(g, "mage");
  check("选同一位不重开", g.player.souls === 222);
  var before = JSON.stringify(SL.info("vanguard"));
  SL.restart(g, "vanguard");
  check("重开留备份", localStorage.getItem(SL.key("vanguard") + ".bak") === before);
  check("重开不影响别的英雄", SL.info("mage").souls === 222);
  check("重开后是新档", g.player.id === "vanguard" && g.mode === "intro" && g.player.level === 1);
  clean();
  var realSet = Storage.prototype.setItem;
  localStorage.setItem(KEY, JSON.stringify(A));
  Storage.prototype.setItem = function () { throw new Error("full"); };
  var ok = SL.choose(g, "mage");
  Storage.prototype.setItem = realSet;
  check("存储满时不切换也不丢档", ok === false && JSON.parse(localStorage.getItem(KEY)).souls === 111);
  localStorage.setItem(SL.key("ranger"), "{坏数据");
  check("坏存档不崩", SL.info("ranger") === null);
  clean();

  /* 篝火 Esc */
  p = fresh(); g.rest({ kind: "fire", id: "x", x: 8, y: 12 }); g.cursor = 3;
  check("篝火最后一项是起身", g.restItems[g.restItems.length - 1].label === "起身");
  g.input = { pausePress: true }; tick(1); g.input = {};
  check("篝火 Esc 退出", g.mode === "play", g.mode);
  g.input = { pausePress: true }; tick(1); g.input = {};
  check("退出后再按 Esc 才是暂停", g.mode === "pause", g.mode);
  g.mode = "play";

  /* 账号入口：没连服务器也要看得见 */
  g.save = null; g.refreshTitle();
  check("没服务器也有账号项", g.titleItems.indexOf("账号") >= 0, g.titleItems.join());
  g.mode = "title"; W.Account.open(g);
  check("没服务器时给出说明", /启动脚本/.test(document.body.innerText) && !document.querySelector("input"));
  g.render();
  W.Account.close(); g.mode = "play";
  check("标题打开账号框不崩", g.accountBack === "title");

  /* 名册和目标 */
  check("名册新增记录", RO.note("foes", "wolf") === true && RO.note("foes", "wolf") === false);
  check("名册计数", RO.counts().foes === 1 && RO.counts().legendsAll === 15);
  p = fresh(); e = foeAt("rat", 200); e.damage(9999, 1, g);
  check("击杀写进名册", RO.has("foes", "rat"));
  W.Names.choose(g, "hall", true);
  check("记名写进账号", RO.has("names", "hall"));
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; g.flags = { arena_ante: true };
  check("第一幕目标指向王座", W.Goals.list(g)[0][1].indexOf("王座") >= 0, W.Goals.list(g)[0][1]);
  g.flags.act1_done = true;
  check("通关后目标指向绳子", W.Goals.list(g)[0][1].indexOf("绳子") >= 0);
  g.flags.elements = true; g.flags.oldtree_dead = true;
  check("目标显示剩几位", W.Goals.list(g)[0][1].indexOf("2") >= 0);
  g.flags.act2_done = true; g.flags.deep_best = 7; W.ROOT_KEYS.forEach(function (x) { g.flags[x] = true; });
  var goals = W.Goals.list(g).map(function (x) { return x[1]; }).join("|");
  check("终局目标有今日和深根", goals.indexOf("今日委托") >= 0 && goals.indexOf("7 层") >= 0, goals);
  var ctx = document.querySelector("canvas").getContext("2d");
  g.mode = "roster"; W.Modes.roster.draw(ctx, g); g.input = { interactPress: true }; tick(1); g.input = {};
  check("名册返回暂停", g.mode === "pause" && g.cursor === 3, g.mode);
  g.mode = "play";

  /* 二周目 */
  p = fresh(); g.flags.act2_done = true; g.flags.forestking_dead = true; g.flags.oath_dead = true; g.flags.name_hall = "fed"; g.flags.names_kept = true; g.flags.chest_x = true; g.flags.deep_best = 9;
  p.level = 15; p.job = "pyre"; p.bag = [W.Gear.roll(1)];
  g.mode = "challenge"; g.cursor = W.Run.list(g).length; g.ngArm = false;
  W.Modes.challenge.draw(ctx, g);
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("再燃要按两次", g.ngArm && g.mode === "challenge" && !g.flags.ng);
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("确认后回到城门", g.flags.ng === 1 && g.room.id === "gate", g.room.id);
  check("主线和名根重置", !g.flags.forestking_dead && !g.flags.oath_dead && !g.flags.name_hall && !g.flags.names_kept);
  check("养成和记录保留", g.player.level === 15 && g.player.job === "pyre" && g.player.bag.length === 1 && g.flags.deep_best === 9 && g.flags.act2_done);
  check("宝箱不会再开一次", g.flags.chest_x);
  e = new W.Enemy("wolf", 0, 0, false, false); var base = e.hp; W.NewPlus.dress(g, e);
  check("二周目敌人变强", e.hp > base && e.t.dmg > W.TUNE.FOES.wolf.dmg, e.hp);
  check("模板没被改", W.TUNE.FOES.wolf.dmg === 32);
  g.flags.ng = 0; e = new W.Enemy("wolf", 0, 0, false, false); base = e.hp; W.NewPlus.dress(g, e);
  check("一周目不变", e.hp === base);

  g.say = realSay; g.flags = {}; g.foes = []; g.shots = []; g.loot = []; g.run = null; g.mode = "play"; g.input = {};
  clean();
};
