/* 派生招式、武器第三段、完美闪避、浮空、连击、敌人配合 */
window.__comboCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var M = W.Moveset, TC = W.Tactics, C = W.TUNE.COMBO, p, e, i;

  function field(hero, weapon) {
    var q = arena(hero, "ante", [8, 12]);
    g.flags.arena_ante = true; g.foes = []; g.shots = []; g.fx = []; q.flip = 1; q.stam = 500; q.maxStam = 500;
    if (weapon) { if (q.weapons.indexOf(weapon) < 0) q.weapons.push(weapon); q.equip(weapon); }
    return q;
  }
  function hit(q, inp) {
    q.atkBuf = 0; q.startAttack(g, inp || {});
    for (var n = 0; n < 60 && !q.atkHit; n++) { g.input = {}; tick(1); }
  }
  function third(q) {
    q.combo = 1; q.comboT = 0.5; q.stam = 500;
    q.startAttack(g, {});
    for (var n = 0; n < 60 && !q.atkHit; n++) { g.input = {}; tick(1); }
  }
  function dummy(id, dx, o) { var f = foeAt(id, dx, Object.assign({ hp: 1e6, maxHp: 1e6, cd: 99 }, o || {})); f.hunt = false; return f; }

  /* 挑空 */
  p = field("vanguard"); e = dummy("wolf", 70);
  hit(p, { up: true });
  check("上加攻击是挑空", p.move === "launch", p.move);
  check("挑空把小怪打上天", e.juggled && e.vy < -300, e.vy);
  tick(10);
  check("小怪真的离地", !e.onGround && e.y < p.y - 20, e.y - p.y);
  for (i = 0; i < 120 && !e.onGround; i++) tick(1);
  check("落地后解除浮空", e.onGround && !e.juggled, e.juggled);
  p = field("vanguard"); e = dummy("treant", 70); e.poiseMax = 1e7;
  hit(p, { up: true });
  check("霸体敌人挑不起来", !e.juggled);
  p = field("vanguard"); e = dummy("swarm", 70);
  hit(p, { up: true });
  check("飞行敌人不算浮空", !e.juggled);
  p = field("vanguard"); e = new W.Enemy("oath", p.x + 70, p.y, true); e.active = true; e.cd = 99; g.foes.push(e);
  hit(p, { up: true });
  check("首领挑不起来", !e.juggled);
  p = field("ranger"); e = dummy("wolf", 180); p.startAttack(g, { up: true });
  check("远程上加攻击也是挑空", p.move === "launch", p.move);
  for (i = 0; i < 60 && !e.juggled; i++) tick(1);
  check("挑空箭把小怪打上天", e.juggled, e.vy);
  check("远程挑空人不离地", p.onGround);
  p = field("mage"); e = dummy("wolf", 180); p.startAttack(g, { up: true });
  for (i = 0; i < 60 && !e.juggled; i++) tick(1);
  check("挑空法球把小怪打上天", e.juggled, e.vy);

  /* 走真实输入：连按能打满，不靠直接调函数 */
  function play(frames, every, held) {
    for (var n = 0; n < frames; n++) { g.input = Object.assign({}, n === 0 ? held : {}, n % every === 0 ? { attackPress: true } : {}); tick(1); }
    g.input = {};
  }
  p = field("vanguard"); e = dummy("wolf", 80); p.stam = p.maxStam = 100;
  play(60, 14);
  check("地面三连都打中", p.chainN >= 3, p.chainN);
  p = field("vanguard"); e = dummy("wolf", 80); var top = 0, airMax = 0;
  for (i = 0; i < 90; i++) {
    g.input = Object.assign(i === 0 ? { up: true } : {}, i % 16 === 0 ? { attackPress: true } : {});
    tick(1); airMax = Math.max(airMax, p.airHits || 0); top = Math.max(top, Math.round(p.y0 || 0));
  }
  g.input = {};
  check("挑空后连按能接空中段", airMax >= 2, airMax);
  p = field("vanguard"); e = dummy("wolf", 75); g.input = { up: true, attackPress: true }; tick(1); g.input = {};
  for (i = 0; i < 40 && !e.juggled; i++) tick(1);
  check("挑空命中人跟着上去", p.vy < -200 || !p.onGround, p.vy);
  p = field("vanguard"); e = new W.Enemy("oath", p.x + 70, p.y, true); e.active = true; e.cd = 99; g.foes.push(e);
  g.input = { up: true, attackPress: true }; tick(1); g.input = {};
  for (i = 0; i < 30; i++) tick(1);
  check("打首领不跟着上去", p.onGround, p.vy);
  p = field("vanguard"); g.number = (function (old) { var seen = window.__seen = []; return function (x, y, n, c) { seen.push(n); old.call(g, x, y, n, c); }; })(g.number);
  e = dummy("wolf", 80); g.input = { up: true, attackPress: true }; tick(1); g.input = {};
  for (i = 0; i < 40 && window.__seen.indexOf("挑空") < 0; i++) tick(1);
  check("挑空有名字提示", window.__seen.indexOf("挑空") >= 0, window.__seen.join());
  p = field("vanguard", "iron_sword"); e = dummy("wolf", 80); third(p);
  check("第三段有名字提示", window.__seen.indexOf("盾击") >= 0, window.__seen.join());
  delete g.number;
  g.fx = []; p = field("vanguard"); e = dummy("wolf", 80); g.input = { up: true, attackPress: true }; tick(1); g.input = {};
  for (i = 0; i < 40 && !g.fx.some(function (f) { return f.kind === "uplift" || f.name === "uplift"; }); i++) tick(1);
  check("挑空有专属特效", g.fx.some(function (f) { return f.kind === "uplift" || f.name === "uplift"; }));
  W.CombatArt.effect(document.querySelector("canvas").getContext("2d"), { kind: "uplift", x: 100, y: 100, dir: 1, col: "#ffd27a", r: 170, t: 0, life: 1 }, 0.5);

  /* 托住 */
  p = field("vanguard"); e = dummy("wolf", 70); e.onGround = false;
  M.react(g, e, 1, "lift");
  e.onGround = false;
  for (i = 0, n = 0; i < 10; i++) { if (M.react(g, e, 1, null)) n++; e.onGround = false; }
  var n;
  check("托住有次数上限", e.airN === C.juggle.max, e.airN);
  e = dummy("wolf", 90); check("没被挑过的不算托住", M.react(g, e, 1, null) === false);
  e = dummy("wolf", 90); M.react(g, e, 1, "lift"); e.onGround = false; M.react(g, e, 1, "slam");
  check("空中第三段把敌人砸下去", e.vy > 0, e.vy);

  /* 突进斩 */
  p = field("vanguard"); p.dashWin = 0.2; e = dummy("wolf", 80); var h0 = e.hp;
  p.startAttack(g, {});
  check("闪避后攻击是突进斩", p.move === "dash", p.move);
  check("突进斩有前冲", p.vx > 400, p.vx);
  for (i = 0; i < 40 && !p.atkHit; i++) tick(1);
  var dash = h0 - e.hp;
  p = field("vanguard"); e = dummy("wolf", 80); h0 = e.hp; hit(p);
  check("突进斩伤害更高", dash > (h0 - e.hp) * 1.2, dash + "/" + (h0 - e.hp));
  p = field("vanguard"); p.rollT = 0.1; tick(1); p.rollT = 0;
  check("翻滚时刷新窗口", p.dashWin > 0, p.dashWin);
  p.dashWin = 0.01; tick(3);
  check("窗口会过期", p.dashWin === 0);

  /* 空中 */
  p = field("vanguard"); e = dummy("wolf", 60, { }); p.y -= 90; p.onGround = false; e.y = p.y + 30; e.onGround = false; p.vy = 300;
  p.startAttack(g, {});
  check("空中普攻算空中段", p.move === "air", p.move);
  g.hitArea = (function (old) { return function () { old.apply(g, arguments); return true; }; })(g.hitArea);
  M.strike(p, g, 1, p.x, p.y - 60, 60, 60, 10, false);
  check("空中命中减缓下落", p.vy <= C.air.lift, p.vy);
  check("空中段计数", p.airHits === 1, p.airHits);
  p.airHits = 3; p.vy = 300; M.strike(p, g, 1, p.x, p.y - 60, 60, 60, 10, false);
  check("超过三段不再滞空", p.vy === 300, p.vy);
  delete g.hitArea;
  for (i = 0; i < 180 && !p.onGround; i++) tick(1);
  tick(1);
  check("落地清空中段", !p.airHits);

  /* 下劈震波 */
  p = field("vanguard"); e = dummy("wolf", 100); h0 = e.hp; p.slamArmed = true; p.onGround = true; tick(1);
  check("下劈落地有震波", e.hp < h0 && !p.slamArmed, h0 - e.hp);
  p = field("vanguard"); p.y -= 200; p.onGround = false; p.startAttack(g, { down: true });
  check("下劈算待震", p.pogo && p.slamArmed);
  p.stun = 0.2; tick(1);
  check("被打断不震", !p.slamArmed);
  p = field("mage"); p.y -= 200; p.onGround = false; p.startAttack(g, { down: true });
  check("远程没有下劈", !p.pogo && !p.slamArmed);

  /* 第三段 */
  p = field("vanguard", "iron_sword"); e = dummy("scaleguard", 70); e.poiseMax = 1e7; var plain = e.poiseV;
  third(p);
  check("长剑盾击破架势", e.poiseV > plain, e.poiseV);
  p = field("vanguard", "greatsword"); e = dummy("wolf", -240); h0 = e.hp; third(p);
  check("巨剑震地打到身后", e.hp < h0, h0 - e.hp);
  p = field("vanguard", "spear"); e = dummy("wolf", 110); third(p); h0 = e.hp; var left = p.multi && p.multi.n;
  check("长枪排上连刺", left === 2, left);
  e.x = p.x + 100; e.hurtT = 0;
  for (i = 0; i < 20; i++) { e.x = p.x + 100; tick(1); }
  check("连刺打完", !p.multi && e.hp < h0, e.hp);
  p = field("ranger", "twin_daggers"); e = dummy("wolf", -90); h0 = e.hp; third(p);
  check("双匕旋刃打到身后", e.hp < h0);
  p = field("ranger", "bow"); third(p); var s0 = g.shots.length;
  for (i = 0; i < 12; i++) tick(1);
  check("猎弓三连发", s0 >= 1 && g.shots.length >= s0 + 2, s0 + ">" + g.shots.length);
  p = field("mage", "staff"); third(p);
  check("炎杖法球炸开", g.shots[0] && g.shots[0].blast === C.third.staff.blast, g.shots[0] && g.shots[0].blast);
  p = field("mage", "frost_wand"); e = dummy("wolf", 120); third(p);
  check("霜枝冰环减速", e.chillT > 0, e.chillT);
  p = field("vanguard", "greatsword"); e = dummy("wolf", -240); h0 = e.hp; p.combo = 1; p.comboT = 0.5; p.startAttack(g, {}, true);
  for (i = 0; i < 60 && !p.atkHit; i++) tick(1);
  check("蓄力不叠第三段", e.hp === h0);
  p = field("vanguard", "greatsword"); e = dummy("wolf", -240); h0 = e.hp; hit(p);
  check("第一段没有第三段效果", e.hp === h0);
  check("七把武器都有第三段", Object.keys(W.TUNE.WEAPONS).every(function (id) { return !!C.third[id]; }));

  /* 完美闪避 */
  p = field("ranger"); e = dummy("wolf", 80, { state: "wind", windup: 0.1 }); e.next = function () {}; p.ember = 0;
  check("贴身闪过是完美闪避", M.onRoll(g, p) === true);
  check("完美闪避回余烬", p.ember === C.perfect.ember, p.ember);
  check("完美闪避慢动作", g.slowT >= C.perfect.slow, g.slowT);
  var base = p.power();
  p.focusT = 0;
  check("下一击加伤", Math.abs(base / p.power() - C.perfect.mul) < 1e-9, base / p.power());
  check("冷却内不能再触发", M.onRoll(g, p) === false);
  p = field("ranger"); dummy("wolf", 80, { state: "wind", windup: 0.5 });
  check("太早闪不算", M.onRoll(g, p) === false);
  p = field("ranger"); dummy("wolf", 600, { state: "wind", windup: 0.1 });
  check("太远不算", M.onRoll(g, p) === false);
  p = field("ranger"); g.foes = []; g.shots = [{ x: p.x + 40, y: p.y - 40, vx: 0, vy: 0, r: 5, owner: "foe", life: 1 }];
  check("闪过弹道也算", M.onRoll(g, p) === true);
  p = field("ranger"); g.shots = [{ x: p.x + 40, y: p.y - 40, vx: 0, vy: 0, r: 5, owner: "hero", life: 1 }];
  check("自己的弹道不算", M.onRoll(g, p) === false);
  p = field("ranger"); dummy("wolf", 80, { state: "wind", windup: 0.1 }); g.duel = { round: 1 };
  check("决斗没有完美闪避", M.onRoll(g, p) === false);
  g.duel = null;
  p = field("ranger"); p.focusT = 1; e = dummy("wolf", 100); e.y = p.y; hit(p);
  check("打出一击后加伤消失", p.focusT === 0, p.focusT);
  g.shots = [];

  /* 连击 */
  p = field("vanguard"); e = dummy("wolf", 60); p.ember = 0;
  for (i = 0; i < 10; i++) g.hitFoe(e, 1, 1, false);
  check("连击计数", p.chainN === 10, p.chainN);
  M.hud(document.querySelector("canvas").getContext("2d"), p);
  p.chainT = 0.001; tick(2);
  check("断连回余烬", p.chainN === 0 && p.ember >= 2 * C.chain.ember, p.ember);
  for (i = 0; i < 500; i++) g.hitFoe(e, 1, 1, false);
  p.ember = 0; p.chainT = 0.001; tick(2);
  check("余烬回复封顶", p.ember <= C.chain.max + 2, p.ember);
  for (i = 0; i < 10; i++) g.hitFoe(e, 1, 1, false);
  p.ember = 0; p.iframe = 0; p.takeHit(1, p.x + 10, g, null);
  check("受伤清零且不给余烬", p.chainN === 0 && p.ember === 0, p.chainN);

  /* 联机 */
  p = field("vanguard"); e = dummy("wolf", 60); e.remote = true;
  check("客机不直接挑空", M.react(g, e, 1, "lift") === false);
  e.remote = false;
  var sent = [], send = W.Net.send; W.Net.send = function (m) { sent.push(m); };
  g.netGuest = true; g.hitMode = "lift"; W.Net.foeHit(g, e, 1, 1, false); g.hitMode = null; g.netGuest = false;
  check("客机把挑空带给房主", sent[0] && sent[0].mode === "lift", sent[0] && sent[0].mode);
  W.Net.send = send;
  W.Net.on.hit.call(W.Net, g, { id: (e.netId = 777), dmg: 1, dir: 1, heavy: false, mode: "lift" });
  check("房主结算挑空", e.juggled);

  /* 开关 */
  C.moves = false;
  p = field("vanguard"); hit(p, { up: true });
  check("关掉后没有派生", p.move === null, p.move);
  C.moves = true;

  /* 敌人配合 */
  p = field("vanguard");
  var a = dummy("wolf", 60, { state: "wind" }), b = dummy("wolf", -60, { state: "act" }), c = dummy("wolf", 70);
  check("两只出手时第三只等待", TC.mayAttack(g, c) === false && c.flankT > 0);
  b.state = "idle";
  check("有空位就能出手", TC.mayAttack(g, c) === true);
  b.state = "act"; c.elite = true;
  check("精英不排队", TC.mayAttack(g, c) === true);
  c.elite = false; c.flankT = 0;
  c.x = p.x + 200; c.target = p; c.flankT = 1; p.flip = 1; TC.flank(g, c, 1 / 60);
  check("绕向玩家身后", c.vx < 0, c.vx);
  C.tactics = false;
  check("关掉后不排队", TC.mayAttack(g, c) === true);
  C.tactics = true;

  p = field("vanguard"); var el = dummy("wolf", 100, { elite: true }), mate = dummy("wolf", 180);
  check("精英号令", TC.rally(g, el) === true && mate.rallyT > 0);
  check("号令有冷却", TC.rally(g, el) === false);
  check("号令后节奏变快", TC.tick(mate, 0.01) === C.rally.speed);
  check("普通怪不号令", TC.rally(g, mate) === false);

  p = field("vanguard"); var sp = dummy("sporeling", 400), far = dummy("wolf", 500); sp.target = p;
  check("同伴没压上远程先等", TC.mayShoot(g, sp, 0.1) === false);
  far.x = p.x + 100;
  check("同伴压上就开火", TC.mayShoot(g, sp, 0.1) === true);
  far.x = p.x + 500; sp.holdT = 0;
  check("等太久也开火", TC.mayShoot(g, sp, 99) === true);
  g.foes = [sp];
  check("没有同伴直接开火", TC.mayShoot(g, sp, 0.01) === true);

  /* 实战：三只狼同时压上，最多两只出手 */
  p = field("vanguard"); p.iframe = 999;
  ["wolf", "wolf", "wolf", "wolf"].forEach(function (id, n) { var f = foeAt(id, n % 2 ? 90 : -90, { cd: 0, hp: 1e6, maxHp: 1e6 }); f.hunt = true; });
  var most = 0;
  for (i = 0; i < 300; i++) { p.iframe = 999; tick(1); most = Math.max(most, g.foes.filter(function (f) { return f.state === "wind" || f.state === "act"; }).length); }
  check("实战同时出手不超过令牌", most <= C.token.max, most);

  g.foes = []; g.shots = []; g.input = {}; g.mode = "play"; g.slowT = 0;
};
