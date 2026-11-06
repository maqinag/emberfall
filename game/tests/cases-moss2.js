/* 第二幕用例：元素反应、词缀、移动能力 */
window.__mossCases2 = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var ST = W.Status, S = W.TUNE.STATUS, p, e, e2, hp;

  function ground(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.foes = []; g.flags.elements = true; return q; }

  /* 元素 */
  p = arena("vanguard", "ante", [8, 12]); g.foes = []; e = foeAt("scaleguard", 200);
  ST.add(g, e, "burn", 100);
  check("第一幕没有元素", !e.st);
  ground("mage"); e = foeAt("scaleguard", 150); g.shots = [];
  g.shoot({ x: e.x - 30, y: e.y - 40, vx: 300, vy: 0, r: 12, dmg: 50, owner: "hero", kind: "orb", life: 1 }); tick(6);
  check("法球点燃", e.st && e.st.burn, JSON.stringify(e.st));
  hp = e.hp; tick(120);
  check("灼烧掉血但不打断动作", e.hp < hp && e.hurtT === 0, hp - e.hp);
  ground(); e = foeAt("rat", 200); e.hp = 1; ST.add(g, e, "burn", 100); tick(70);
  check("灼烧能烧死", e.dead, e.hp);
  ground(); e = foeAt("scaleguard", 300);
  for (var s4 = 0; s4 < 4; s4++) ST.add(g, e, "poison", 100);
  check("中毒最多 3 层", e.st.poison.n === 3, e.st.poison.n);
  tick(60 * 7);
  check("状态到时消失", !e.st.poison && !e.stMask, JSON.stringify(e.st));
  ground(); e = foeAt("scaleguard", 300); e2 = foeAt("scaleguard", 380); hp = e2.hp;
  ST.add(g, e, "poison", 100); ST.add(g, e, "burn", 100);
  check("毒加火爆燃波及身边", e2.hp < hp && !e.st.burn && !e.st.poison, hp - e2.hp);
  ground(); e = foeAt("scaleguard", 300); hp = e.hp; ST.add(g, e, "frost", 10); ST.add(g, e, "shock", 10);
  check("冰加雷碎裂按最大生命", Math.round(hp - e.hp) === Math.round(e.maxHp * S.shatter), hp - e.hp);
  ground(); var bossE = new W.Enemy("ashlord", g.player.x + 300, g.player.y, true); g.foes.push(bossE); hp = bossE.hp;
  ST.add(g, bossE, "frost", 10); ST.add(g, bossE, "shock", 10);
  check("碎裂对首领打折", hp - bossE.hp <= bossE.maxHp * S.shatterBoss + 1, hp - bossE.hp);
  bossE.state = "idle"; bossE.reactT = 0; ST.add(g, bossE, "burn", 10); ST.add(g, bossE, "frost", 10);
  check("首领不吃蒸腾硬直", bossE.state !== "recover", bossE.state);
  ground(); e = foeAt("scaleguard", 300); e.state = "wind"; e.windup = 1; ST.add(g, e, "burn", 10); ST.add(g, e, "frost", 10);
  check("火加冰蒸腾打断", e.state === "recover" && e.windup === 0, e.state);
  ground(); e = foeAt("scaleguard", 300); e2 = foeAt("scaleguard", 420); hp = e2.hp; ST.add(g, e, "burn", 100); ST.add(g, e, "shock", 100);
  check("火加雷过载传给旁边", e2.hp < hp && e2.st.shock, hp - e2.hp);
  ground(); e = foeAt("scaleguard", 300); ST.add(g, e, "poison", 10); ST.add(g, e, "shock", 10); hp = e.hp; e.damage(100, 0, g);
  check("毒加雷腐蚀增伤", Math.round(hp - e.hp) === 130, hp - e.hp);
  ground(); e = foeAt("scaleguard", 300); ST.add(g, e, "poison", 10); ST.add(g, e, "frost", 10);
  check("毒加冰枯萎保留毒", e.st.poison && !e.st.frost && e.chillT > 0, JSON.stringify(e.st));
  ground();
  for (var i = 0; i < 6; i++) ST.add(g, foeAt("scaleguard", 200 + i * 40), i % 2 ? "shock" : "burn", 50);
  ST.add(g, g.foes[0], "shock", 50);
  check("反应不会连锁死循环", !ST.busy);
  arena("vanguard", "moss_bog", [32, 13]); g.foes = []; g.flags.elements = true;
  e = foeAt("scaleguard", 60); e2 = foeAt("scaleguard", 200); tick(2);
  ST.add(g, e, "shock", 50);
  check("水里感电传导", e2.st && e2.st.shock);
  var dry = foeAt("scaleguard", -500); tick(2);
  check("不在水里不传导", !dry.st);

  /* 词缀 */
  var AF = W.Affix;
  arena("vanguard", "ante", [8, 12]); g.foes = [];
  e = new W.Enemy("wolf", 0, 0, false, true); AF.dress(g, e);
  check("第一幕精英不带词缀", !e.affix);
  arena("vanguard", "moss_bog", [8, 13]); g.enter("moss_bog", [8, 13]);
  check("苔庭精英带词缀", g.foes.some(function (q) { return q.elite && q.affix && q.affix.length === 1; }));
  var base = W.TUNE.FOES.wolf.speed; e = new W.Enemy("wolf", 0, 0, false, true); AF.give(e, ["swift"]);
  check("词缀不污染怪物模板", e.t.speed > base && W.TUNE.FOES.wolf.speed === base, e.t.speed);
  ground(); e = foeAt("scaleguard", 300); AF.give(e, ["armored"]); hp = e.hp; e.damage(100, 0, g);
  check("坚甲减伤", Math.round(hp - e.hp) === 70, hp - e.hp);
  ground(); p = g.player; e = foeAt("scaleguard", 300, { hp: 1e4, maxHp: 1e4 }); AF.give(e, ["thorns"]); hp = p.hp; e.damage(100, 0, g, false, false);
  check("荆棘反伤", p.hp < hp, hp - p.hp);
  hp = p.hp; e.damage(100, 0, g, false, true);
  check("远程不吃荆棘", p.hp === hp);
  p.hp = 1; e.damage(100, 0, g, false, false);
  check("荆棘不致死", p.hp === 1 && !p.downed);
  ground(); e = foeAt("rat", 300); AF.give(e, ["split"]); e.damage(9999, 0, g);
  check("分裂死后出虫", g.foes.filter(function (q) { return q.key === "swarm"; }).length === 2);
  ground(); e = foeAt("rat", 300); AF.give(e, ["volatile"]); e.damage(9999, 0, g);
  check("爆裂留下预警", g.rocks.length === 1);
  g.rocks = []; g.foes = [];
  ground(); e = foeAt("scaleguard", 40); AF.give(e, ["leech"]); e.hp = 10; p = g.player; p.iframe = 0;
  e.strike(g, p.x - 50, p.y - 90, 100, 100, 40);
  check("吸血回血", e.hp > 10, e.hp);

  /* 壁跳：能爬上火边的竖井，没能力爬不上 */
  function climb(wall) {
    p = arena("vanguard", "moss_fire", [31, 9]); g.foes = []; p.abilities = { djump: true };
    if (wall) p.abilities.wall = true;
    var dir = -1;
    for (var f = 0; f < 480 && g.room.id === "moss_fire"; f++) {
      var kick = p.wallT > 0 && p.vy > -120, press = p.onGround || kick || (!wall && f % 30 === 12);
      if (kick) dir = -p.wallDir;
      g.input = { right: dir > 0, left: dir < 0, jump: true, jumpPress: press };
      tick(1);
    }
    g.input = {}; tick(60);
    return g.room.id;
  }
  check("壁跳爬上竖井", climb(true) === "moss_cache_w", g.room.id);
  check("没壁跳上不去", climb(false) !== "moss_cache_w", g.room.id);
  p = arena("vanguard", "moss_fire", [31, 9]); g.foes = []; p.abilities = { wall: true };
  p.y = 6 * T; p.x = 30 * T + 16; p.vy = 400; g.input = { left: true }; tick(12);
  check("贴墙下滑变慢", p.vy <= W.TUNE.MOVES.wallSlide + 40, p.vy);
  g.input = {};

  /* 藤钩 */
  function swingTo(hook) {
    for (var rel = 10; rel < 100; rel += 3) {
      p = arena("vanguard", "moss_wind", [19, 11]); g.foes = []; p.abilities = { djump: true };
      if (hook) p.abilities.hook = true;
      p.iframe = 99;
      g.input = { left: true, jump: true, jumpPress: true }; tick(1);
      for (var f = 0; f < 300 && g.room.id === "moss_wind"; f++) {
        g.input = { left: true, jump: true, jumpPress: f === 8 + rel || (!hook && f === 22), interactPress: f === 8 };
        tick(1);
        if (p.onGround && f > 20) break;
      }
      g.input = {};
      if (g.room.id !== "moss_wind" || (p.onGround && p.x < 7 * T && Math.abs(p.y - 8 * T) < 4)) return true;
    }
    return false;
  }
  check("藤钩荡到对岸", swingTo(true));
  check("没藤钩跳不过去", !swingTo(false));
  p = arena("vanguard", "moss_wind", [19, 11]); g.foes = []; p.abilities = { hook: true }; p.y -= 100; p.onGround = false;
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("钩住后挂在绳上", !!p.hook);
  g.enter("moss_wind", [19, 11]);
  check("换房松开钩子", !g.player.hook);
  p = arena("vanguard", "moss_wind", [19, 11]); p.abilities = { hook: true }; g.foes = [];
  g.input = { interactPress: true }; tick(1); g.input = {};
  check("站在地上不触发钩子", !p.hook);

  /* 潜根 */
  function quiet() {
    var say = g.say;
    g.say = function () {};
    arena("vanguard", "ante", [8, 12]);
    g.flags.oldtree_dead = true;
    g.enter("moss_oldtree", [25, 12]);
    g.say = say;
    g.foes = [];
    return g.player;
  }
  function sink(ab) {
    p = quiet(); p.abilities = ab; p.flip = 1; p.stam = 100;
    g.input = { right: true, dodgePress: true }; tick(1);
    g.input = { right: true }; tick(60); g.input = {}; tick(40);
    return g.room.id;
  }
  check("潜根穿过根墙", sink({ sink: true }) === "moss_cache_s", g.room.id);
  check("没潜根被根墙挡住", sink({}) === "moss_oldtree", g.room.id);
  var stuck = [];
  for (var dx = 0; dx <= 240; dx += 16) {
    p = quiet(); p.abilities = { sink: true }; p.flip = 1; p.stam = 100;
    p.x = 27 * T - dx;
    g.input = { dodgePress: true, right: true }; tick(1); g.input = {}; tick(90);
    if (g.room.id === "moss_oldtree" && g.room.rects.some(function (r) { return r.root && W.Physics.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, r); })) stuck.push(dx);
  }
  check("滚到一半也不会卡在根里", stuck.length === 0, stuck);
  g.input = {}; g.foes = []; g.rocks = [];
};
