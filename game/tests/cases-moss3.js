/* 第二幕用例：守根者、古王、名根、尾声 */
window.__mossCases3 = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var p, b, hp;
  var FIGHTS = { sporemother: "moss_rot", oldtree: "moss_oldtree", lightqueen: "moss_nest", forestking: "moss_king" };
  var GRANTS = { sporemother: "sink", oldtree: "wall", lightqueen: "hook" };
  var realSay = g.say;

  function fight(key) {
    g.say = function () {};
    arena("vanguard", FIGHTS[key], [8, 12]);
    g.flags = { elements: true, act1_done: true, arena_ante: true };
    g.enter(FIGHTS[key], [8, W.ROOMS[FIGHTS[key]].floor]);
    p = g.player; p.iframe = 0;
    b = g.boss;
    return b;
  }

  /* 四场首领都能跑、会用全部招式、不跑出房间 */
  Object.keys(FIGHTS).forEach(function (key) {
    fight(key); tick(4);
    check(key + " 走进房间才开打", b.active, b.state);
    check(key + " 进门后封门", g.room.rects.some(function (r) { return r.gate; }));
    var used = {}, bad = false, pw = g.room.w * T;
    var seen = b.startWind;
    b.startWind = function (t, next, face) { used[next === this.feintEnd ? "feint" : Object.keys(W.Enemy.prototype).filter(function (n) { return W.Enemy.prototype[n] === next; })[0]] = 1; seen.call(this, t, next, face); };
    for (var i = 0; i < 60 * 70; i++) {
      p.hp = p.maxHp; p.iframe = 9; p.x = pw / 2 + Math.sin(i / 90) * 300;
      if (i === 60 * 30) b.hp = b.maxHp * 0.4;
      b.brokenT = 0;
      tick(1);
      if (!isFinite(b.x) || !isFinite(b.y) || b.x < 0 || b.x > pw || b.y < -200 || b.y > (g.room.h + 2) * T) bad = true;
      if (g.mode !== "play") g.mode = "play";
    }
    check(key + " 70 秒内位置正常", !bad, Math.round(b.x) + "," + Math.round(b.y));
    check(key + " 半血进二阶段", b.phase2);
    check(key + " 招式不止两种", Object.keys(used).length >= 3, Object.keys(used).join(" "));
    g.shots = []; g.rocks = []; g.stabs = [];
  });

  /* 倒下之后 */
  Object.keys(GRANTS).forEach(function (key) {
    fight(key);
    tick(2);
    var altar = g.room.objects.filter(function (o) { return o.kind === "altar"; })[0];
    p.x = altar.x * T; p.y = altar.y * T; g.foes.forEach(function (f) { f.cd = 99; });
    check(key + " 没死拿不到能力", !g.nearObject() || g.nearObject().kind !== "altar");
    b.damage(99999, 1, g);
    tick(2);
    check(key + " 倒下记标记开门", g.flags[key + "_dead"] && !g.room.rects.some(function (r) { return r.gate; }));
    p.x = altar.x * T; p.y = altar.y * T; g.mode = "play"; g.slowT = 0;
    g.input = { interactPress: true }; g.interact(altar); g.input = {};
    check(key + " 祭坛给能力", p.abilities[GRANTS[key]]);
    g.enter(FIGHTS[key], [8, 12]);
    check(key + " 再进房不复活", !g.boss);
  });
  check("守根者只解开各自的标记", W.ROOT_KEYS.every(function (kk) { return kk in W.TUNE.BOSSES || W.TUNE.BOSSES[kk.replace("_dead", "")]; }));

  fight("oldtree"); tick(2); b.phase2 = true; b.callBugs(g);
  var bugs = g.foes.filter(function (f) { return f.summoned; });
  check("老树精叫虫", bugs.length === 2);
  var souls = g.player.souls; b.damage(99999, 1, g);
  check("首领倒下虫群跟着散", bugs.every(function (f) { return f.dead; }));
  g.enter("moss_fire", [12, 21]);

  /* 古王的招式能躲 */
  fight("forestking"); tick(2); g.foes.forEach(function (f) { f.cd = 99; });
  b.state = "idle"; b.x = p.x + 200; b.atkDir = -1; p.iframe = 0; p.guardT = 0;
  hp = p.hp; b.sweep(g);
  check("横扫打中地上的人", p.hp < hp, hp - p.hp);
  p.iframe = 0; p.y -= 90; hp = p.hp; b.sweep(g); p.y += 90;
  check("跳起来躲过横扫", p.hp === hp);
  check("横扫高度低于单跳", W.TUNE.BOSS_MOSS.sweepHigh < 100);
  p.iframe = 0; hp = p.hp; g.stabs = []; W.Moss.stab(g, p.x, 0.5, 40, b);
  tick(10);
  check("根刺预警时不伤人", p.hp === hp);
  b.state = "recover"; b.timer = 9;
  for (var i = 0; i < 40; i++) { p.hp = hp; b.timer = 9; tick(1); }
  check("根刺预警后消失前结算", g.stabs.length <= 1);
  p.iframe = 0; g.stabs = []; W.Moss.stab(g, p.x + 400, 0.05, 40, b); hp = p.hp; tick(10);
  check("站在预警外不挨刺", p.hp === hp);
  g.stabs = []; W.Moss.stab(g, -500, 0.5, 1, b);
  check("根刺不会刺到房外", g.stabs[0].x >= 3 * T);
  g.stabs = []; g.fog = []; W.Moss.bloom(g);
  var safeCell = g.fog.some(function (c) { return Math.abs(c.x - 7 * T) < 100; });
  check("孢潮不淹没火边", g.fog.length > 10 && !safeCell, g.fog.length);
  g.fog = [];

  /* 根封和尾门 */
  arena("vanguard", "moss_king", [8, 13]); g.flags = { elements: true, arena_ante: true }; g.say = function () {};
  g.enter("moss_king", [8, 13]); b = g.boss; tick(2);
  check("古王没死尾门关着", g.room.rects.some(function (r) { return r.seal; }));
  b.damage(99999, 1, g); tick(2);
  check("古王倒下尾门立刻开", !g.room.rects.some(function (r) { return r.seal; }));

  /* 名根 */
  var N = W.Names, ids = Object.keys(N.LIST);
  check("5 条名根都放在地图上", ids.every(function (id) {
    return Object.keys(W.ROOMS).some(function (r) { return W.ROOMS[r].objects.some(function (o) { return o.kind === "nameroot" && o.id === id; }); });
  }));
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; g.flags = { arena_ante: true };
  var soulsNow = p.souls, pts = p.bonusPts;
  N.choose(g, "hall", true);
  check("记下名字给龙魂", p.souls > soulsNow && p.bonusPts === pts);
  N.choose(g, "nursery", false);
  check("喂给树给天赋", p.bonusPts === pts + 1);
  soulsNow = p.souls; N.choose(g, "hall", false);
  check("同一条根不能选两次", g.flags.name_hall === "kept" && p.souls === soulsNow);
  check("只记下 1 个不算记住", !g.flags.names_kept);
  N.choose(g, "cache_w", true); N.choose(g, "cache_h", true);
  check("记下 3 个触发好结局", g.flags.names_kept);
  arena("vanguard", "moss_hall", [23, 12]); g.foes = []; g.flags = { arena_ante: true };
  check("没选的名根能互动", g.nearObject() && g.nearObject().kind === "nameroot");
  g.interact(g.nearObject());
  check("打开抉择界面", g.mode === "rootname");
  g.cursor = 1; g.input = { interactPress: true }; tick(1); g.input = {};
  check("确认后回到游戏", g.mode === "play" && g.flags.name_hall === "fed", g.mode);
  check("选过的名根不再提示", !g.nearObject() || g.nearObject().kind !== "nameroot");
  g.mode = "rootname"; g.nameId = "cache_s"; g.input = { pausePress: true }; tick(1); g.input = {};
  check("Esc 退出不算选择", g.mode === "play" && !g.flags.name_cache_s);

  /* 尾声 */
  g.say = realSay;
  p = arena("vanguard", "moss_end", [11, 12]); g.foes = []; g.flags = { arena_ante: true, act1_done: true };
  g.interact(g.nearObject());
  check("尾声对白开始", g.mode === "talk", g.mode);
  check("喂树的结局台词", g.dialog.lines[0].text.indexOf("喂给了树") >= 0, g.dialog.lines[0].text);
  for (i = 0; i < 12 && g.mode === "talk"; i++) { g.input = { interactPress: true }; tick(1); g.input = {}; g.dialog && (g.dialog.shown = 999); }
  check("对白后进第二幕字幕", g.mode === "ending", g.mode);
  g.endT = 4; g.input = { interactPress: true }; tick(1); g.input = {};
  check("字幕后回营地", g.room.id === "camp" && g.flags.act2_done, g.room.id);
  check("回营地有闻秋对白", g.mode === "talk" && g.dialog.lines[0].who === "wenqiu", g.mode);
  check("重生点设回营地", g.fire.room === "camp");
  g.mode = "play"; g.dialog = null;
  p = arena("vanguard", "moss_end", [11, 12]); g.foes = []; g.flags = { names_kept: true, arena_ante: true };
  g.interact(g.nearObject());
  check("记名的结局台词不同", g.dialog.lines[0].text.indexOf("攥着") >= 0, g.dialog.lines[0].text);
  g.mode = "play"; g.dialog = null; g.endAfterTalk = false;

  /* 委托 */
  check("四条苔庭委托存在", ["moss_bugs", "moss_wood", "moss_names", "moss_king"].every(function (q) { return W.Quests.LIST ? W.Quests.LIST[q] : true; }));
  g.foes = []; g.shots = []; g.stabs = []; g.fog = []; g.rocks = [];
};
