/* 回归用例：在页面里跑，返回 [{name, pass, info}]。由 tests/run.mjs 注入 */
(function () {
  var g = __game, W = G.World, T = W.T, results = [];
  var CB = W.TUNE.COMBAT, savedFeint = CB.feint, savedUnblock = CB.unblockElite;
  CB.feint = 0; CB.unblockElite = 0; // 概率项在用例里单独验证
  G.Sound.play = function () {};

  function tick(n) { for (var i = 0; i < (n || 1); i++) { g.update(1 / 60); g.stop = 0; } }
  function check(name, ok, info) { results.push({ name: name, pass: !!ok, info: info === undefined ? "" : String(info) }); }

  // 干净的竞技场：无怪，落地站稳
  function arena(hero, room, at) {
    // 默认场地 ante 有遭遇战，普通用例不该被它刷怪干扰
    g.input = {}; g.flags = { arena_ante: true }; g.visited = {}; g.killed = {}; g.stain = null; g.toast = "";
    g.player = new W.Player(hero);
    g.fire = { room: "gate", at: W.START.at };
    g.enter(room || "ante", at || [8, 12]);
    g.mode = "play"; g.fadeA = 0; g.pending = null; g.dialog = null; g.slowT = 0; g.fx = [];
    if (!g.boss) g.foes = [];
    g.shots = [];
    tick(4);
    return g.player;
  }
  function foeAt(id, dx, opts) {
    var p = g.player, e = new W.Enemy(id, p.x + dx, p.y, false);
    e.slot = 90 + g.foes.length;
    e.cd = 99;
    Object.assign(e, opts || {});
    g.foes.push(e);
    return e;
  }
  function press(k) { g.input[k + "Press"] = true; }

  /* ---------- 移动 ---------- */
  var p = arena("vanguard");
  press("jump"); g.input.jump = true; tick(12);
  check("跳跃离地", !p.onGround && p.y < 12 * T - 40, p.y);
  g.input.jump = false; tick(60);
  check("落地回到地面", p.onGround && p.y === 12 * T, p.y);

  p = arena("vanguard", "gate", [17, 12]);
  var y0 = p.y;
  press("jump"); g.input.jump = true;
  var top = p.y;
  for (var i = 0; i < 50; i++) { tick(); top = Math.min(top, p.y); }
  g.input.jump = false;
  check("单跳高度约 2.6 格", (y0 - top) / T > 2.3 && (y0 - top) / T < 2.8, ((y0 - top) / T).toFixed(2));

  p = arena("vanguard"); p.abilities.djump = true; tick(1);
  y0 = p.y; press("jump"); g.input.jump = true; tick(16); press("jump"); top = p.y;
  for (i = 0; i < 60; i++) { tick(); top = Math.min(top, p.y); }
  g.input.jump = false;
  check("二段跳高度大于 4 格", (y0 - top) / T > 4, ((y0 - top) / T).toFixed(2));

  p = arena("vanguard", "gate", [18, 8]); tick(30);
  var onPlat = p.y === 8 * T;
  g.input.down = true; press("jump"); g.input.jump = true; tick(16);
  check("S+空格 从单向平台落下", onPlat && p.y > 8 * T, p.y);

  /* ---------- 闪避与耐力 ---------- */
  p = arena("vanguard");
  var e = foeAt("wolf", 30);
  press("dodge"); tick(2);
  var hp = p.hp;
  p.takeHit(50, e.x, g, e);
  check("闪避无敌帧内不受伤", p.hp === hp && p.iframe > 0, p.hp);

  p = arena("vanguard"); p.stam = 0; p.stamWait = 1; press("dodge"); tick(2);
  check("耐力为 0 不能闪避", p.rollT <= 0, p.rollT);

  /* ---------- 攻击 ---------- */
  p = arena("vanguard"); p.flip = 1;
  e = foeAt("rat", 60);
  press("attack"); tick(30);
  check("近战打中前方", e.hp < e.maxHp || e.dead, e.hp);
  check("打中积累余烬", p.ember > 0, p.ember);

  p = arena("vanguard"); p.flip = 1;
  e = foeAt("rat", -60);
  press("attack"); tick(30);
  check("近战打不到身后", e.hp === e.maxHp, e.hp);

  p = arena("vanguard"); p.y -= 200; p.vy = 300;
  e = foeAt("scaleguard", 0, { y: 12 * T });
  g.input.down = true; press("attack"); tick(10);
  var vyAfter = 0;
  for (i = 0; i < 24; i++) { tick(); if (p.vy < vyAfter) vyAfter = p.vy; }
  g.input.down = false;
  check("空中下劈打中后弹起", e.hp < e.maxHp && vyAfter < -200, e.hp + "/" + Math.round(vyAfter));

  ["ranger", "mage"].forEach(function (h) {
    p = arena(h); p.flip = 1;
    e = foeAt("rat", 220);
    press("attack"); tick(50);
    check(h + " 远程打中矮小的地面怪", e.hp < e.maxHp || e.dead, e.hp);
  });

  /* ---------- 手感 ---------- */
  p = arena("vanguard"); p.flip = 1;
  press("attack"); tick(5); press("attack"); tick(2);
  var c1 = p.combo; tick(16);
  check("攻击中提前按的下一刀不丢", c1 === 0 && p.combo === 1, c1 + "/" + p.combo);

  p = arena("vanguard"); p.flip = 1; press("attack"); tick(4); press("dodge"); tick(1);
  check("闪避能打断挥刀", p.rollT > 0 && p.atkAnim === 0, p.rollT);

  p = arena("vanguard"); p.flip = 1; e = foeAt("scaleguard", 60);
  press("attack");
  var first = 0;
  for (i = 1; i <= 20 && !first; i++) { tick(); if (e.hp < e.maxHp) first = i; }
  check("按键到打中不超过 7 帧", first > 0 && first <= 7, first);

  p = arena("vanguard", "gate", [17, 12]); y0 = p.y;
  press("jump"); g.input.jump = true; tick(3); g.input.jump = false; top = p.y;
  for (i = 0; i < 40; i++) { tick(); top = Math.min(top, p.y); }
  check("点按是小跳", (y0 - top) / T < 1.6, ((y0 - top) / T).toFixed(2));

  /* ---------- 专属动作 ---------- */
  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60);
  g.input.special = true; press("special"); tick(3);
  var hpBefore = p.hp, foeHp = e.hp;
  p.takeHit(50, e.x, g, e); tick(1);
  check("完美格挡：不掉血且反伤敌人", p.hp === hpBefore && e.hp < foeHp, p.hp + "/" + e.hp);
  check("完美格挡让敌人长硬直或破防", e.brokenT > 0 || (e.state === "recover" && e.timer > 1), e.state + "/" + e.timer);

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60);
  g.input.special = true; press("special"); tick(30);
  hpBefore = p.hp;
  p.takeHit(40, e.x, g, e);
  check("普通格挡减伤到四分之一", p.hp === hpBefore - 10 && p.stun === 0, p.hp);

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", -150); foeAt("wolf", 40);
  g.input.special = true; press("special"); tick(30);
  hpBefore = p.hp;
  p.takeHit(40, e.x, g, e);
  check("被两面夹击时背后挡不住", p.flip === 1 && p.hp === hpBefore - 40, p.flip + "/" + p.hp);
  g.input.special = false;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60);
  press("attack"); tick(3);
  g.input.special = true; press("special"); tick(1);
  check("挥刀中按格挡当帧举盾", p.guard && p.atkAnim === 0, p.guard + "/" + p.atkAnim);
  hpBefore = p.hp;
  p.takeHit(40, e.x, g, e);
  check("挥刀中举盾也能弹反", p.hp === hpBefore && e.state === "recover", p.hp);
  g.input.special = false;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", -90);
  g.input.special = true; press("special"); tick(2);
  check("举盾自动面向敌人", p.flip === -1, p.flip);
  g.input.right = true; tick(10);
  check("举盾后退不转身", p.flip === -1, p.flip);
  g.input.right = false; g.input.special = false;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", -40, { state: "act", atkDir: 1, timer: 1 });
  e.x = p.x + 60; // 狼已经扑过身，招式方向仍是从左向右
  g.input.special = true; press("special"); tick(2);
  hpBefore = p.hp;
  p.perfectT = 0;
  p.takeHit(40, e.x, g, e);
  check("扑过身的攻击也算正面", p.flip === -1 && p.hp === hpBefore - 10, p.flip + "/" + p.hp);
  g.input.special = false;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60);
  g.input.special = true; press("special"); tick(30);
  p.stam = 5; p.takeHit(40, e.x, g, e);
  check("格挡耐力不会变负数", p.stam === 0, p.stam);
  g.input.special = false;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60);
  g.input.special = true; press("special"); tick(30);
  press("attack"); tick(2);
  check("举盾中按攻击不放下盾", p.guard && p.atkAnim === 0, p.guard);
  g.input.special = false; tick(2);
  check("松开格挡后缓冲的攻击打出来", p.atkAnim > 0, p.atkAnim);

  p = arena("ranger"); p.flip = 1; press("special"); tick(1);
  check("莉亚后撤步：向后移动并放箭", p.vx < -100 && g.shots.length === 1, p.vx + "/" + g.shots.length);

  p = arena("mage"); press("special"); tick(1);
  hpBefore = p.hp;
  check("薇拉烬障开启", p.barrier > 0, p.barrier);
  p.takeHit(50, p.x + 10, g, null);
  check("烬障吸收一次伤害", p.hp === hpBefore && p.barrier === 0, p.hp);

  /* ---------- 技能 ---------- */
  p = arena("vanguard"); p.ember = 20; press("skill"); tick(1);
  check("余烬不足不能放技能", p.ember === 20, p.ember);

  p = arena("vanguard"); p.flip = 1; p.ember = 50; e = foeAt("scaleguard", 100);
  press("skill"); tick(2);
  check("裂地斩：扣余烬并伤敌", p.ember < 50 && e.hp < e.maxHp, p.ember + "/" + e.hp);

  p = arena("ranger"); p.flip = 1; p.ember = 50;
  var e1 = foeAt("scaleguard", 150), e2 = foeAt("scaleguard", 280);
  press("skill"); tick(30);
  check("穿云箭贯穿两个敌人", e1.hp < e1.maxHp && e2.hp < e2.maxHp, e1.hp + "/" + e2.hp);

  p = arena("mage"); p.flip = 1; p.ember = 50; e = foeAt("scaleguard", 240);
  press("skill"); tick(70);
  check("烬陨落地爆炸伤敌", e.hp < e.maxHp, e.hp);

  /* ---------- 药瓶 ---------- */
  p = arena("vanguard"); press("flask"); tick(2);
  check("满血不喝药", p.flasks === 3, p.flasks);
  p.hp = 50; press("flask"); tick(60);
  check("喝药回血并扣瓶", p.flasks === 2 && p.hp > 100, p.flasks + "/" + p.hp);
  p.hp = 50; press("flask"); tick(10); e = foeAt("wolf", 40);
  p.takeHit(10, e.x, g, e); tick(60);
  check("受击打断喝药，不回血", p.hp < 60, p.hp);

  /* ---------- 地形 ---------- */
  p = arena("vanguard", "crypt", [14, 15]);
  var sx = p.x;
  p.place(18 * T, 15 * T); tick(30);
  check("踩刺掉血并回到安全处", p.hp < p.maxHp && Math.abs(p.x - sx) < T * 3, p.x);

  /* ---------- 怪物 ---------- */
  p = arena("vanguard"); e = foeAt("wolf", 120, { cd: 0 });
  tick(20);
  check("怪物攻击前有蓄力预警", e.state === "wind" || e.windup > 0 || e.state === "act", e.state);

  p = arena("vanguard"); p.iframe = 99;
  e = foeAt("imp", 300, { cd: 0 }); tick(90);
  check("小鬼会投火球", g.shots.length > 0 || e.state === "recover", g.shots.length);

  /* ---------- Boss 与房门 ---------- */
  p = arena("vanguard", "throne", [10, 13]);
  check("进 Boss 房触发开战台词", g.mode === "talk", g.mode);
  g.mode = "play"; g.dialog = null;
  var lock = g.room.rects.filter(function (r) { return r.gate; }).length;
  check("Boss 战封门", lock >= 2, lock);
  g.player.place(3 * T, 13 * T); g.foes.forEach(function (f) { f.active = false; });
  g.input.left = true; tick(60); g.input.left = false;
  check("Boss 战中出不去左门", g.room.id === "throne" && g.player.x >= 2 * T, g.player.x);
  g.boss.damage(99999, 1, g);
  check("Boss 死后门开", g.room.rects.filter(function (r) { return r.gate; }).length === 0);
  g.mode = "play"; g.dialog = null;
  g.enter("throne", [10, 13]);
  check("Boss 死后不再复活", !g.boss, !!g.boss);

  p = arena("vanguard", "oath", [10, 12]);
  g.mode = "play"; g.dialog = null;
  var bossEnemy = g.boss, acted = false;
  for (i = 0; i < 240; i++) { tick(); if (bossEnemy.state !== "idle") acted = true; }
  check("断誓者会主动出招", acted, bossEnemy.state);

  /* ---------- 探索奖励 ---------- */
  p = arena("vanguard", "hall", [40, 8]); g.foes = [];
  var ch = g.room.objects.filter(function (o) { return o.kind === "chest"; })[0];
  g.interact(ch);
  check("宝箱给遗物", p.relics.indexOf("wind_boots") >= 0, p.relics);
  check("开过的宝箱不再提示", !g.nearObject(), g.nearObject());
  g.toggleRelic("wind_boots");
  p.stam = p.maxStam; press("dodge"); tick(1);
  check("风靴减少闪避消耗", p.maxStam - p.stam < 20, p.maxStam - p.stam);

  p = arena("vanguard"); p.relics = ["iron_heart", "hunter_fang", "soul_cup"];
  var hp0 = p.maxHp, atk0 = p.atk;
  g.toggleRelic("iron_heart"); g.toggleRelic("hunter_fang"); g.toggleRelic("soul_cup");
  check("遗物佩戴上限 2 件", p.worn.length === 2, p.worn);
  check("铁心和猎牙生效", p.maxHp > hp0 && p.atk > atk0, p.maxHp + "/" + p.atk);
  g.toggleRelic("iron_heart");
  check("卸下后属性恢复", p.maxHp === hp0, p.maxHp);

  p = arena("vanguard", "crypt", [32, 13]); g.foes = [];
  var fl = p.flaskMax;
  g.interact(g.room.objects[0]);
  check("药瓶碎片增加上限", p.flaskMax === fl + 1 && p.flasks === fl + 1, p.flaskMax);
  g.writeSave();
  var sv = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  var re = new W.Player(sv.hero, sv);
  check("遗物和药瓶上限能存读档", re.flaskMax === fl + 1 && re.shards === 1, re.flaskMax);

  /* ---------- 天赋 ---------- */
  var TL = W.Talents;
  p = arena("vanguard"); p.level = 4; p.souls = 300;
  check("每级 1 点天赋", TL.points(p) === 3, TL.points(p));
  check("不能跳层学习", !TL.learn(p, "m2"), p.talents);
  var a0 = p.atk;
  check("学第一层并生效", TL.learn(p, "m1") && p.atk > a0, p.atk);
  check("学过不能重复", !TL.learn(p, "m1"), p.talents.length);
  TL.learn(p, "m2"); TL.learn(p, "g1");
  check("点数用完不能再学", TL.points(p) === 0 && !TL.learn(p, "g2"), TL.points(p));
  check("重置返还点数并扣龙魂", TL.reset(p) && TL.points(p) === 3 && p.souls === 200 && p.atk === a0, p.souls);
  p.souls = 0; TL.learn(p, "m1");
  check("龙魂不够不能重置", !TL.reset(p) && p.talents.length === 1, p.talents.length);

  p = arena("vanguard"); p.level = 5; ["g1", "g2", "g3"].forEach(function (id) { TL.learn(p, id); });
  check("余药增加药瓶上限", p.flaskMax === 4, p.flaskMax);
  g.writeSave();
  sv = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  re = new W.Player(sv.hero, sv);
  check("天赋能存读档", re.talents.length === 3 && re.flaskMax === 4 && re.maxHp === p.maxHp, re.talents);

  p = arena("vanguard"); p.level = 5; p.flip = 1; ["v1", "v2", "v3"].forEach(function (id) { TL.learn(p, id); });
  e = foeAt("scaleguard", 70);
  g.input.special = true; press("special"); tick(2);
  p.hp = 100; p.takeHit(40, e.x, g, e);
  g.input.special = false;
  check("精准：弹反回血", p.hp > 100, p.hp);
  check("反击：弹反后攻击加成", p.power() > p.atk * 2 && p.riposteT > 0, p.power());
  var hp1 = e.hp, atkNow = p.atk;
  e.state = "idle"; e.x = p.x + 70;
  tick(20); press("attack"); tick(14);
  check("反击打中后消耗", p.riposteT === 0 && hp1 - e.hp >= atkNow * 2, (hp1 - e.hp) + "/" + p.riposteT);

  p = arena("vanguard"); p.level = 4; TL.learn(p, "m1"); TL.learn(p, "m2"); TL.learn(p, "m3");
  a0 = p.power(); p.hp = p.maxHp * 0.2;
  check("残血之怒生效", p.power() > a0, p.power());

  p = arena("ranger"); p.level = 4; p.flip = 1; ["r1", "r2", "r3"].forEach(function (id) { TL.learn(p, id); });
  e1 = foeAt("scaleguard", 150); e2 = foeAt("scaleguard", 280);
  press("attack"); tick(40);
  check("穿云：普通箭贯穿", e1.hp < e1.maxHp && e2.hp < e2.maxHp, e1.hp + "/" + e2.hp);

  p = arena("ranger"); p.level = 5; p.abilities.djump = true; ["r1", "r2", "r3", "r4"].forEach(function (id) { TL.learn(p, id); });
  tick(2);
  check("风跃：两次空中跳", p.maxAir() === 2 && p.airJumps === 2, p.airJumps);
  p = arena("ranger"); p.level = 5; ["r1", "r2", "r3", "r4"].forEach(function (id) { TL.learn(p, id); });
  check("风跃不能绕过能力门", p.maxAir() === 0, p.maxAir());

  p = arena("mage"); p.level = 3; p.flip = 1; TL.learn(p, "s1"); TL.learn(p, "s2");
  e1 = foeAt("scaleguard", 200); e2 = foeAt("scaleguard", 250);
  check("余烬之心降低消耗", p.skillCost() < 35, p.skillCost());
  press("attack"); tick(50);
  check("烬爆波及旁边的敌人", e2.hp < e2.maxHp, e2.hp);

  p = arena("vanguard", "gate", [20, 12]); g.fire = { room: "gate", at: [4, 12] }; p.souls = 500;
  g.rest({ x: 4, y: 12 });
  var names = g.restItems.map(function (it) { return it.label; }).join();
  check("篝火菜单有天赋入口", names.indexOf("天赋") >= 0, names);
  g.restItems[1].act();
  check("升级后有点数可用", TL.points(p) === 1, TL.points(p));
  g.cursor = 3; press("interact"); tick(1);
  check("进入天赋界面", g.mode === "talents", g.mode);
  press("interact"); tick(1);
  check("菜单里按确认能学天赋", p.talents.indexOf("m1") >= 0, p.talents);
  press("pause"); tick(1);
  check("Esc 返回篝火菜单", g.mode === "rest", g.mode);
  g.mode = "play";

  /* ---------- 武器 ---------- */
  var A = W.Arms;
  p = arena("vanguard");
  check("开局只有初始武器", p.weapons.length === 1 && p.weaponId === "iron_sword", p.weapons);
  press("swap"); tick(1);
  check("只有一把时 E 无效", p.weaponId === "iron_sword", p.weaponId);
  check("获得第二把", !!A.give(p, 1) && p.weapons.length === 2, p.weapons);
  check("同一把不重复获得", !A.give(p, 1), p.weapons.length);
  press("swap"); tick(1);
  check("E 切换到巨剑", p.weaponId === "greatsword" && p.weapon.base === "greatsword", p.weaponId);

  p.flip = 1; e = foeAt("scaleguard", 130);
  press("attack"); tick(45);
  check("巨剑够得到长剑够不到的距离", e.hp < e.maxHp, e.hp);
  check("巨剑伤害远高于长剑", e.maxHp - e.hp > p.atk * 1.8, e.maxHp - e.hp);

  p = arena("vanguard"); A.give(p, 1); p.equip("greatsword"); p.flip = 1; e = foeAt("wolf", 200);
  press("attack"); tick(4);
  var armHp = p.hp;
  p.takeHit(40, e.x, g, e);
  check("巨剑蓄力中被打不中断", p.atkAnim > 0 && p.stun === 0, p.atkAnim);
  check("巨剑霸体减伤", armHp - p.hp === 28, armHp - p.hp);

  p = arena("vanguard"); A.give(p, 1); p.equip("greatsword"); e = foeAt("scaleguard", 90);
  e.damage(10, 1, g, true);
  check("重武器累积架势更快", e.poiseV === 24, e.poiseV);

  p = arena("vanguard"); A.give(p, 2); p.weapons.push("spear"); p.equip("spear"); p.flip = 1;
  e = foeAt("scaleguard", 170);
  press("attack"); tick(20);
  check("长枪够到远处", e.hp < e.maxHp, e.hp);

  p = arena("vanguard"); p.weapons.push("spear"); p.equip("spear"); p.flip = 1; e = foeAt("wolf", 60);
  g.input.special = true; press("special"); tick(30);
  hpBefore = p.hp;
  p.takeHit(40, e.x, g, e);
  g.input.special = false;
  check("没盾时架挡减伤变弱", hpBefore - p.hp === 24, hpBefore - p.hp);

  p = arena("ranger"); A.give(p, 1); p.equip("twin_daggers"); p.flip = 1; e = foeAt("scaleguard", 60);
  var st0 = p.stam;
  press("attack"); tick(1);
  check("双匕耗耐力低", st0 - p.stam < 6, st0 - p.stam);
  tick(8);
  check("莉亚换双匕后是近战", e.hp < e.maxHp && g.shots.length === 0, e.hp + "/" + g.shots.length);
  var em = p.ember;
  check("双匕余烬积攒更快", em > W.TUNE.PLAYER.emberPerHit, em);
  p.equip("twin_daggers"); press("special"); tick(1);
  check("拿双匕的后撤步不放箭", g.shots.length === 0, g.shots.length);

  p = arena("mage"); A.give(p, 1); p.equip("frost_wand"); p.flip = 1; e = foeAt("wolf", 200);
  press("attack"); tick(30);
  check("霜枝命中减速敌人", e.chillT > 0 && e.hp < e.maxHp, e.chillT);

  p = arena("vanguard"); p.souls = 500; a0 = p.power();
  var cost = A.upgradeCost(p, "iron_sword");
  check("强化扣龙魂并提高伤害", A.upgrade(p, "iron_sword") && p.souls === 500 - cost && p.power() > a0, p.power());
  p.souls = 99999; A.upgrade(p, "iron_sword"); A.upgrade(p, "iron_sword");
  check("强化最高 +3", !A.upgrade(p, "iron_sword") && p.wlevels.iron_sword === 3, p.wlevels.iron_sword);

  p = arena("vanguard"); A.give(p, 1); p.equip("greatsword"); p.wlevels.greatsword = 2; g.writeSave();
  sv = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  re = new W.Player(sv.hero, sv);
  check("武器能存读档", re.weaponId === "greatsword" && re.wlevels.greatsword === 2 && re.weapons.length === 2, re.weaponId);

  p = arena("vanguard", "oath", [10, 12]); g.mode = "play"; g.dialog = null;
  g.boss.damage(99999, 1, g);
  check("打败断誓者掉第二把武器", p.weapons.indexOf("greatsword") >= 0, p.weapons);
  g.mode = "play"; g.dialog = null;

  p = arena("mage", "keep", [12, 13]); g.foes = []; p.souls = 0;
  g.interact(g.room.objects.filter(function (o) { return o.id === "keep2"; })[0]);
  check("没有第三把武器的主角改得龙魂", p.souls === 300 && p.weapons.length === 1, p.souls);

  p = arena("vanguard", "gate", [20, 12]); A.give(p, 1);
  g.rest({ x: 4, y: 12 });
  g.cursor = 4; press("interact"); tick(1);
  check("篝火进入武器界面", g.mode === "weapons", g.mode);
  g.cursor = 1; press("interact"); tick(1);
  check("菜单里换武器", p.weaponId === "greatsword", p.weaponId);
  press("pause"); tick(1);
  check("武器界面 Esc 返回", g.mode === "rest", g.mode);
  g.mode = "play";

  /* ---------- 设置 ---------- */
  var SET = W.Settings;
  function keyDown(k) { window.dispatchEvent(new KeyboardEvent("keydown", { key: k })); }
  function keyUp(k) { window.dispatchEvent(new KeyboardEvent("keyup", { key: k })); }
  SET.reset();
  p = arena("vanguard");
  keyDown("j"); tick(1); keyUp("j");
  check("默认按键能攻击", p.atkAnim > 0, p.atkAnim);

  p = arena("vanguard");
  g.mode = "keys"; g.settingsBack = "pause"; g.cursor = 6; g.listening = "attack";
  keyDown("u");
  check("改键成功", SET.data.keys.attack === "u" && !g.listening, SET.data.keys.attack);
  g.mode = "play";
  keyDown("u"); tick(1); keyUp("u");
  check("新按键生效", p.atkAnim > 0, p.atkAnim);
  check("提示文字跟着变", SET.label("attack") === "U", SET.label("attack"));

  g.listening = "attack"; keyDown("k");
  check("按键冲突时互换", SET.data.keys.attack === "k" && SET.data.keys.dodge === "u", SET.data.keys.dodge);
  g.listening = "attack"; keyDown("Escape");
  check("Esc 取消改键", SET.data.keys.attack === "k" && !g.listening, SET.data.keys.attack);
  check("Esc 不能被绑定", !SET.bind("attack", "escape"));
  var all = {}, dup = false;
  for (var ak in SET.data.keys) { if (all[SET.data.keys[ak]]) dup = true; all[SET.data.keys[ak]] = 1; }
  check("没有两个动作共用按键", !dup, JSON.stringify(SET.data.keys));

  SET.reset();
  check("恢复默认", SET.data.keys.attack === "j" && SET.data.master === 0.8, SET.data.keys.attack);
  p = arena("vanguard");
  keyDown("ArrowRight"); tick(10); keyUp("ArrowRight");
  check("方向键始终可用", p.vx > 0, p.vx);

  g.mode = "settings"; g.settingsBack = "pause"; g.cursor = 0;
  press("left"); tick(1);
  check("左右键调音量", SET.data.master === 0.7, SET.data.master);
  var saved = JSON.parse(localStorage.getItem("emberfall.settings.v1"));
  check("设置写入存盘", saved.master === 0.7, saved.master);
  SET.data.master = 0; g.input.leftPress = true; tick(1);
  check("音量不会小于 0", SET.data.master === 0, SET.data.master);
  g.cursor = 3; g.input.leftPress = true; tick(1);
  p = arena("vanguard"); SET.data.shake = 0; g.shakeV = 0; g.shake(10);
  check("震动关闭时不抖", g.shakeV === 0, g.shakeV);
  SET.reset();

  p = arena("vanguard");
  press("pause"); tick(1);
  check("Esc 打开暂停菜单", g.mode === "pause" && g.cursor === 0, g.mode);
  g.cursor = 1; press("interact"); tick(1);
  check("暂停菜单进入设置", g.mode === "settings", g.mode);
  press("pause"); tick(1);
  check("设置 Esc 回到暂停", g.mode === "pause", g.mode);
  g.cursor = 4; press("interact"); tick(1);
  check("回到标题", g.mode === "title" && g.titleItems[g.titleItems.length - 1] === "设置", g.mode);
  g.cursor = g.titleItems.length - 1; press("interact"); tick(1);
  check("标题进入设置", g.mode === "settings", g.mode);
  press("pause"); tick(1);
  check("设置回到标题", g.mode === "title", g.mode);

  /* ---------- 精英与新怪 ---------- */
  p = arena("vanguard");
  var plain = new W.Enemy("wolf", 0, 0, false), elite = new W.Enemy("wolf", 0, 0, false, true);
  check("精英更强", elite.elite && elite.maxHp > plain.maxHp * 2 && elite.t.dmg > plain.t.dmg, elite.maxHp);
  check("普通怪数据不被精英改动", W.TUNE.FOES.wolf.hp === 78, W.TUNE.FOES.wolf.hp);
  check("精英有架势，不被轻攻击打断", elite.t.poise === 1, elite.t.poise);

  p = arena("vanguard"); p.iframe = 99;
  e = foeAt("wolf", 90, { cd: 0 });
  e.elite = true;
  var winds = 0, was = false;
  for (i = 0; i < 180; i++) { tick(); var nowW = e.state === "wind"; if (nowW && !was) winds++; was = nowW; if (e.state === "recover") break; }
  check("精英连出两招", winds === 2, winds);

  p = arena("vanguard", "crypt", [36, 15]); g.enter("crypt", [36, 15]);
  var el = g.foes.filter(function (f) { return f.elite; })[0];
  check("房间里有精英", !!el, g.foes.length);
  var pts = TL.points(p);
  el.damage(99999, 1, g);
  check("首杀精英得天赋点", TL.points(p) === pts + 1 && g.flags["elite_crypt_" + el.slot], TL.points(p));
  var el2 = new W.Enemy("wolf", p.x, p.y, false, true); el2.slot = el.slot;
  el2.damage(99999, 1, g);
  check("同一精英不重复奖励", TL.points(p) === pts + 1, TL.points(p));

  p = arena("vanguard"); p.bonusPts = 2; g.writeSave();
  sv = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  check("奖励天赋点能存读档", new W.Player(sv.hero, sv).bonusPts === 2, sv.bonusPts);

  p = arena("vanguard"); e = foeAt("spider", 240, { cd: 0 });
  for (i = 0; i < 120 && !p.webT; i++) tick();
  check("蛛丝命中减速", p.webT > 0, p.webT);
  g.foes = []; g.shots = []; p.vx = 0; g.input.right = true; tick(30); g.input.right = false;
  check("被蛛丝缠住跑得慢", p.vx < W.TUNE.PLAYER.run * 0.7, p.vx);

  p = arena("vanguard"); p.iframe = 99; e = foeAt("golem", 110, { cd: 0 });
  var wave = false;
  for (i = 0; i < 120; i++) { tick(); if (g.shots.some(function (q) { return q.kind === "wave"; })) wave = true; }
  check("巨像砸地出冲击波", wave, g.shots.length);

  p = arena("vanguard"); e = foeAt("dragonspawn", 150, { cd: 0 });
  for (i = 0; i < 100 && p.hp === p.maxHp; i++) tick();
  check("龙裔卫士长枪打得更远", p.hp < p.maxHp, p.hp);

  /* ---------- 架势与处决 ---------- */
  p = arena("vanguard"); e = foeAt("scaleguard", 70);
  e.damage(10, 1, g);
  check("普通攻击积累架势", e.poiseV === 10 && e.brokenT === 0, e.poiseV);
  e.poiseT = 0; var pv = e.poiseV; tick(30);
  check("停手后架势回落", e.poiseV < pv, e.poiseV);

  p = arena("vanguard"); e = foeAt("scaleguard", 70, { cd: 0 });
  e.addPoise(e.poiseMax);
  check("架势打满进入破防", e.brokenT > 0 && e.state === "broken" && e.windup === 0, e.state);
  var eh = p.hp; tick(60);
  check("破防的敌人不行动", e.brokenT > 0 && p.hp === eh, e.state);
  check("靠近时可以处决", g.executable(p) === e, !!g.executable(p));
  e.hp = e.maxHp;
  press("attack"); tick(2);
  check("破防时按攻击触发处决", p.execT > 0 && p.iframe > 0.3, p.execT);
  var ember0 = p.ember; p.hp = 100;
  tick(30);
  check("处决造成巨额伤害", e.dead || e.maxHp - e.hp >= p.atk * 6, e.hp);
  check("处决回血和余烬", p.hp > 100 && p.ember > ember0, p.hp + "/" + p.ember);
  g.slowT = 0; tick(20); // 处决自带慢动作，等它走完
  check("处决结束恢复操作", p.execT <= 0 && !p.busy(), p.execT);

  p = arena("vanguard"); e = foeAt("rat", 70);
  e.hp = e.maxHp = 9999; e.damage(500, 1, g, true);
  check("小怪没有架势，不会跪地", e.brokenT === 0 && e.poiseV === 0, e.poiseV);

  p = arena("vanguard"); e = foeAt("scaleguard", 70);
  e.poiseV = e.poiseMax - 1; e.damage(99999, 1, g);
  check("致死一击不进破防", e.dead && e.brokenT === 0, e.brokenT);

  p = arena("vanguard"); e = foeAt("wolf", 70, null); var eliteWolf = new W.Enemy("wolf", p.x + 70, p.y, false, true);
  check("精英的架势按强化后的生命算", eliteWolf.t.poise && eliteWolf.poiseMax === eliteWolf.maxHp * CB.poiseRatio, eliteWolf.poiseMax);

  p = arena("vanguard"); e = foeAt("scaleguard", 70);
  e.addPoise(e.poiseMax); e.brokenT = 0.05; e.poiseT = 0; tick(10);
  check("破防超时后恢复", e.brokenT === 0 && e.poiseV === 0 && e.state !== "broken", e.state);

  p = arena("vanguard", "oath", [10, 12]); g.mode = "play"; g.dialog = null;
  var bs = g.boss; bs.active = true;
  bs.addPoise(bs.poiseMax); bs.x = p.x + 100;
  g.slowT = 0; press("attack"); tick(32); g.slowT = 0; tick(32);
  check("Boss 能被处决，扣一大截血", bs.hp <= bs.maxHp * 0.86, bs.hp + "/" + bs.maxHp);
  check("处决后 Boss 不会马上再次破防", bs.brokenT === 0 && bs.poiseV < bs.poiseMax * 0.5, bs.brokenT + "/" + bs.poiseV);
  g.mode = "play"; g.dialog = null;

  p = arena("vanguard"); p.flip = 1; e = foeAt("wolf", 60, { state: "act", atkDir: -1, unblock: true, timer: 1, actHit: null });
  g.input.special = true; press("special"); tick(1);
  hpBefore = p.hp; p.takeHit(40, e.x, g, e);
  g.input.special = false;
  check("不可格挡的招挡不住", p.hp === hpBefore - 40, p.hp);

  p = arena("mage"); e = foeAt("wolf", 60, { unblock: true }); press("special"); tick(1);
  hpBefore = p.hp; p.takeHit(40, e.x, g, e);
  check("不可格挡穿透烬障", p.hp === hpBefore - 40, p.hp);

  p = arena("vanguard"); e = foeAt("wolf", 60, { unblock: true }); press("dodge"); tick(2);
  hpBefore = p.hp; p.takeHit(40, e.x, g, e);
  check("不可格挡的招能闪避", p.hp === hpBefore, p.hp);

  p = arena("vanguard"); e = foeAt("golem", 100);
  var blocked = 0;
  for (i = 0; i < 300; i++) { e.attackWind(0.5, e.bash, -1); if (e.unblock) blocked++; }
  check("重型敌人部分招式不可格挡", blocked > 60 && blocked < 160, blocked);

  CB.feint = 1;
  p = arena("vanguard"); p.iframe = 99; e = foeAt("scaleguard", 80); e.elite = true;
  e.attackWind(0.2, e.bash, -1);
  tick(20);
  check("假动作不出手", e.state !== "act" && p.hp === p.maxHp, e.state);
  CB.feint = 0;

  /* ---------- 蓄力重击 ---------- */
  p = arena("vanguard"); p.flip = 1; e = foeAt("scaleguard", 110);
  g.input.attack = true; tick(45);
  check("按住攻击开始蓄力", p.chargeT >= CB.chargeMin, p.chargeT);
  var s0 = p.stam;
  g.input.attack = false; tick(20);
  check("松手打出重击", e.maxHp - e.hp >= p.atk * 2, e.maxHp - e.hp);
  check("重击积累大量架势", e.poiseV >= p.atk * 2 * CB.poiseHeavy * 0.9, e.poiseV);
  check("重击耗更多耐力", s0 - p.stam >= 15, s0 - p.stam);

  // 走真实键盘事件：大写锁定下 keyup 也要能松开
  p = arena("vanguard");
  var atkKey = Object.keys({ j: 1, k: 1, x: 1, z: 1, l: 1, u: 1, i: 1, o: 1 }).filter(function (c) { return W.Settings.action(c) === "attack"; })[0];
  window.dispatchEvent(new KeyboardEvent("keydown", { key: atkKey }));
  check("键盘按下记为按住", g.input.attack === true, atkKey);
  tick(60);
  check("键盘按住能蓄满", p.chargeT >= CB.chargeMin, p.chargeT);
  window.dispatchEvent(new KeyboardEvent("keyup", { key: atkKey.toUpperCase() }));
  check("大写状态松键也能松开", g.input.attack === false, g.input.attack);
  tick(2);
  check("松开键盘打出重击", p.charged && p.atkAnim > 0, p.atkAnim);

  p = arena("vanguard"); g.input.attack = true; tick(12); g.input.attack = false; tick(2);
  check("蓄力不足不算重击", !p.charged && p.atkAnim === 0, p.atkAnim);

  p = arena("vanguard"); e = foeAt("wolf", 60); g.input.attack = true; tick(30);
  p.takeHit(30, e.x, g, e); g.input.attack = false; tick(2);
  check("蓄力被打断", p.chargeT === 0 && p.atkAnim === 0, p.chargeT);

  p = arena("ranger"); p.flip = 1; e1 = foeAt("scaleguard", 150); e2 = foeAt("scaleguard", 280);
  g.input.attack = true; tick(45); g.input.attack = false; tick(40);
  check("蓄力箭贯穿且伤害高", e1.maxHp - e1.hp >= p.atk * 2 && e2.hp < e2.maxHp, e1.hp + "/" + e2.hp);

  /* ---------- 遭遇战 ---------- */
  var EN = W.Encounter;
  p = arena("vanguard", "cellar", [24, 13]); g.foes = [];
  tick(1);
  check("进入区域锁门", !!g.arena && g.room.rects.filter(function (r) { return r.bars; }).length === 2, !!g.arena);
  tick(40);
  check("第一波刷出", g.foes.length === 2 && g.foes[0].hunt, g.foes.length);
  p.iframe = 99;
  p.place(13 * T, 13 * T); g.input.left = true; tick(4); g.input.left = false;
  g.foes.slice().forEach(function (f) { f.damage(99999, 1, g); });
  tick(80);
  check("第二波接着刷", g.arena && g.arena.wave === 2, g.arena && g.arena.wave);
  var sBefore = p.souls; p.flasks = 0;
  g.foes.filter(function (f) { return !f.dead; }).forEach(function (f) { f.damage(99999, 1, g); });
  tick(90);
  check("打完开门并结束", !g.arena && g.flags.arena_cellar && !g.room.rects.some(function (r) { return r.bars; }), g.flags.arena_cellar);
  check("遭遇战奖励", p.souls >= sBefore + 80 && p.flasks === 1, p.souls);
  g.enter("cellar", [24, 13]); g.foes = []; tick(3);
  check("清过的遭遇战不再触发", !g.arena, !!g.arena);

  p = arena("vanguard", "cellar", [24, 13]); g.foes = []; tick(1);
  check("死亡用例确实开打了", !!g.arena, !!g.arena);
  p.place(13 * T + 40, 13 * T); // 闸门挡路
  var gx0 = p.x; g.arena.pause = 99; p.place(16 * T, 13 * T); g.input.left = true; tick(120); g.input.left = false;
  check("闸门挡住玩家", p.x >= 14 * T, p.x);
  g.arena.pause = 0;
  g.player.iframe = 0; g.player.takeHit(99999, p.x + 1, g, null);
  for (i = 0; i < 170; i++) tick();
  g.mode = "play";
  check("死亡后遭遇战状态清除", !g.arena, !!g.arena);
  g.enter("cellar", [8, 13]);
  check("回到房间闸门已撤", !g.arena && !g.room.rects.some(function (r) { return r.bars; }), !!g.arena);
  check("没打完的遭遇战可以重打", !g.flags.arena_cellar, g.flags.arena_cellar);

  p = arena("vanguard", "cellar", [24, 13]); g.foes = []; tick(1); p.iframe = 99;
  g.arena.pause = 0; tick(2);
  var leak = g.arena.foes[0];
  leak.x = 2 * T; tick(2);
  check("漏出闸门的敌人被拉回场内", leak.x >= 14 * T, leak.x);

  // 四场遭遇战的场地：刷怪点要有地面、不嵌墙，场内不能有坑和篝火
  Object.keys(W.ROOMS).forEach(function (id) {
    var r = W.ROOMS[id], a = r.arena;
    if (!a) return;
    W.Physics.compile(r, T);
    var solid = r.rects.filter(function (q) { return !q.gate; }), fl = r.floor * T, bad = [];
    function inside(x, y) { return solid.some(function (q) { return x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h; }); }
    for (var c = a.l; c <= a.r; c++) {
      if (!inside(c * T + 24, fl + 4)) bad.push("坑@" + c);
      if (inside(c * T + 24, fl - 8)) bad.push("地面障碍@" + c); // 敌人翻不过去，会隔着障碍发呆
    }
    a.waves.forEach(function (wv) {
      wv.forEach(function (f) {
        var d = W.TUNE.FOES[f[0]], x = f[1] * T;
        if (f[1] <= a.l || f[1] >= a.r) bad.push("场外" + f[0]);
        if (inside(x - d.w / 2, fl - 8) || inside(x + d.w / 2, fl - 8) || inside(x, fl - d.h)) bad.push("嵌墙" + f[0] + "@" + f[1]);
      });
    });
    r.objects.forEach(function (o) { if (o.kind === "fire" && o.x > a.l && o.x < a.r) bad.push("篝火在场内"); });
    check("遭遇战场地合法 " + id, bad.length === 0, bad.join(","));
  });

  /* ---------- 关卡机关 ---------- */
  function cracks() { return g.room.rects.filter(function (r) { return r.crack; }); }
  p = arena("vanguard", "scribe", [4, 9]); g.foes = [];
  var cw = cracks()[0];
  check("裂墙挡路", !!cw, !!cw);
  g.hitArea(cw.x, cw.y, cw.w, cw.h, 10, -1, false);
  check("普通攻击破不了墙，但有提示", cracks().length === 1 && g.toast.indexOf("蓄力") >= 0, g.toast);
  g.hitArea(cw.x, cw.y, cw.w, cw.h, 10, -1, true);
  check("重击破墙并存档", cracks().length === 0 && g.flags.crack_archive, g.flags.crack_archive);
  g.enter("scribe", [4, 9]);
  check("破过的墙不再出现", cracks().length === 0, cracks().length);
  g.input.left = true; for (i = 0; i < 90 && g.room.id === "scribe"; i++) tick(); g.input.left = false; tick(40);
  check("破墙后能走进书库", g.room.id === "archive", g.room.id);

  p = arena("ranger", "scribe", [4, 9]); g.foes = []; p.flip = -1;
  g.input.attack = true; tick(45); g.input.attack = false; tick(30);
  check("蓄力箭也能破墙", g.flags.crack_archive === true, g.flags.crack_archive);

  p = arena("vanguard", "scribe", [3, 9]); g.foes = []; p.flip = -1;
  g.input.attack = true; tick(60); g.input.attack = false; tick(20);
  check("真实蓄力一刀破墙", g.flags.crack_archive === true, g.flags.crack_archive);

  p = arena("vanguard", "belfry", [19, 7]); g.foes = [];
  var lf = g.room.platRects.filter(function (r) { return r.lift; })[0], y0 = lf.y;
  tick(30);
  check("没拉杆时升降梯不动", lf.y === y0, lf.y);
  check("拉杆可以交互", g.nearObject() && g.nearObject().kind === "lever" && g.promptFor(g.nearObject()) === "拉动", g.prompt);
  press("interact"); tick(2);
  check("拉杆后状态保存", g.flags.lever_belfry === true, g.flags.lever_belfry);
  check("拉过的杆不再提示", !g.nearObject() || g.nearObject().kind !== "lever", "");
  lf.wait = 0;
  p.x = lf.x + lf.w / 2; p.y = lf.y; p.vy = 0; tick(2);
  var ly = lf.y; tick(40);
  check("升降梯载着玩家下行", lf.y > ly + 60 && Math.abs(p.y - lf.y) < 4 && p.onGround, p.y + "/" + lf.y);
  for (i = 0; i < 700 && lf.dir > 0; i++) tick();
  check("升降梯到底后折返", lf.y === 31 * T && lf.dir === -1, lf.y);
  p.x = lf.x + lf.w / 2; p.y = lf.y; p.vy = 0; tick(90);
  check("上行时玩家不会穿过平台", lf.y < 31 * T - 60 && Math.abs(p.y - lf.y) < 4, p.y + "/" + lf.y);
  g.enter("belfry", [19, 7]);
  check("重进房间升降梯不重复", g.room.platRects.filter(function (r) { return r.lift; }).length === 1, "");

  /* ---------- 传送和篝火 ---------- */
  var CP = W.Camp;
  p = arena("vanguard", "fire1", [5, 17]); g.foes = [];
  check("没点过的火不能传送", CP.fires(g).length === 0, CP.fires(g).length);
  g.flags.talk_atai_first = true;
  g.interact(g.room.objects[0]);
  check("歇脚后记住这堆火", CP.fires(g).length === 1 && g.mode === "rest", CP.fires(g).length);
  check("篝火菜单有传送", g.restItems.some(function (it) { return it.label === "传送"; }), g.restItems.length);
  g.flags.fire_fire2 = true;
  g.restItems.filter(function (it) { return it.label === "传送"; })[0].act();
  check("进入传送菜单", g.mode === "travel", g.mode);
  g.cursor = CP.fires(g).map(function (f) { return f.room; }).indexOf("fire2");
  press("interact"); tick(2);
  check("传送到目标篝火", g.room.id === "fire2" && g.mode === "play" && g.fire.room === "fire2", g.room.id);

  p = arena("vanguard", "oath", [10, 12]); g.mode = "play"; g.dialog = null;
  p.x = 14 * W.T; tick(1);
  var oathFire = g.nearObject();
  check("断誓者死前囚室的火不能用", !oathFire || oathFire.kind !== "fire", oathFire && oathFire.kind);
  g.flags.oath_dead = true;
  check("断誓者死后囚室的火可用", g.nearObject() && g.nearObject().kind === "fire", "");
  g.mode = "play";

  /* ---------- 灰商 ---------- */
  p = arena("vanguard", "fire1", [15, 17]); g.foes = [];
  check("灰商可交互", g.nearObject() && g.nearObject().kind === "shop", "");
  var shard = W.TUNE.SHOP[0], fm = p.flaskMax;
  p.souls = shard.cost - 1;
  check("钱不够买不了", !CP.buy(g, shard) && p.souls === shard.cost - 1 && p.flaskMax === fm, p.souls);
  p.souls = shard.cost + 5;
  check("买碎片扣钱加上限", CP.buy(g, shard) && p.souls === 5 && p.flaskMax === fm + 1, p.flaskMax);
  p.souls = 99999;
  check("同一件不能买两次", !CP.buy(g, shard) && p.souls === 99999, p.souls);
  check("后期货要打败断誓者才上架", CP.stock(g).length === 2, CP.stock(g).length);
  g.flags.oath_dead = true;
  check("打败断誓者后上新", CP.stock(g).length === 4, CP.stock(g).length);
  var ptsBefore = W.Talents.points(p);
  CP.buy(g, W.TUNE.SHOP[2]);
  check("天赋残页加点", W.Talents.points(p) === ptsBefore + 1, W.Talents.points(p));
  g.mode = "shop"; g.cursor = CP.stock(g).length; press("interact"); tick(2);
  check("离开商店回到游戏", g.mode === "play", g.mode);

  p = arena("vanguard"); p.relics.push("breaker"); p.worn = ["breaker"]; e = foeAt("scaleguard", 70);
  e.damage(10, 1, g);
  check("破势石多积累架势", Math.abs(e.poiseV - 13) < 0.01, e.poiseV);
  p = arena("vanguard"); p.worn = ["echo_bell"]; p.recalc(); e = foeAt("scaleguard", 70);
  e.addPoise(e.poiseMax); e.hp = e.maxHp = 99999; p.hp = 10; g.executeHit(p, e);
  check("回响铃翻倍处决回血", Math.abs(p.hp - (10 + p.maxHp * CB.execHeal * 2)) < 0.01, p.hp);

  /* ---------- 大厅解锁 ---------- */
  var RN = W.Run, QS = W.Quests;
  p = arena("vanguard", "rift", [10, 12]); g.foes = [];
  g.mode = "ending"; g.endT = 1; press("interact"); tick(1);
  check("结局字幕没放完不跳过", g.mode === "ending", g.mode);
  g.endT = 4; press("interact"); tick(1);
  check("结局后先放过场", g.mode === "arrival" && !g.flags.act1_done, g.mode);
  g.arriveT = 0.5; press("interact"); tick(1);
  check("过场开头不能跳过", g.mode === "arrival", g.mode);
  g.arriveT = 2; press("interact"); tick(1);
  check("过场后到营地，阿苔说明来龙去脉", g.room.id === "camp" && g.mode === "talk" && g.dialog.lines[0].who === "atai" && g.flags.act1_done, g.mode);
  check("主角有自己的台词", g.dialog.lines[2].who === "vanguard" && typeof g.dialog.lines[2].text === "string", g.dialog.lines[2].who);
  g.mode = "play"; g.dialog = null;
  check("营地是专属名字", g.room.name === "末灯营地", g.room.name);
  check("崖顶没有天花板", !g.room.rects.some(function (r) { return r.y === 0 && r.w > 10 * T; }), "");
  check("营地有难民", g.room.objects.filter(function (o) { return o.who === "refugee"; }).length === 3, "");
  ["refugee_a", "refugee_b", "refugee_c", "wenqiu_camp", "atai_camp", "atai_arrive"].forEach(function (k) { check("对白存在 " + k, !!W.TALK[k], k); });
  g.flags.talk_wenqiu = false;
  var refu = g.room.objects.filter(function (o) { return o.who === "refugee"; })[0];
  g.interact(refu);
  check("难民能对话", g.mode === "talk" && g.dialog.lines[0].who === "refugee", g.mode);
  g.mode = "play"; g.dialog = null;
  press("map"); tick(1);
  check("营地里按 M 打开总览", g.mode === "hub", g.mode);
  W.Modes.hub.draw(g.ctxProbe || document.createElement("canvas").getContext("2d"), g);
  [["shop", 1], ["quests", 2], ["challenge", 3], ["rest", 0]].forEach(function (c) {
    g.mode = "hub"; g.cursor = c[1]; press("interact"); tick(1);
    check("总览能进 " + c[0], g.mode === c[0], g.mode);
  });
  g.mode = "hub"; g.cursor = 4; press("interact"); tick(1);
  check("总览能进同火石", g.mode === "netlobby", g.mode);
  press("pause"); tick(1);
  g.mode = "hub"; g.cursor = 5; press("interact"); tick(1);
  check("总览能进灯灵窝", g.mode === "pets", g.mode);
  g.mode = "hub"; press("map"); tick(1);
  check("再按 M 关闭总览", g.mode === "play", g.mode);
  check("营地进入传送列表", W.Camp.fires(g).some(function (f) { return f.room === "camp"; }), "");
  check("死亡重生点改到营地", g.fire.room === "camp", g.fire.room);
  ["shop", "board", "portal", "netstone", "fire"].forEach(function (k) {
    check("营地有 " + k, g.room.objects.some(function (o) { return o.kind === k; }), k);
  });
  p.x = 36 * T; tick(1);
  check("裂隙可交互", g.nearObject() && g.prompt === "走进裂隙", g.prompt);
  press("interact"); tick(2);
  check("打开挑战菜单", g.mode === "challenge", g.mode);
  check("深层默认锁定", RN.list(g)[1].locked && !RN.list(g)[0].locked, "");
  g.cursor = 1; press("interact"); tick(1);
  check("锁定的挑战进不去", g.mode === "challenge" && !g.run, g.mode);
  g.cursor = 0; press("interact"); tick(2);
  check("开始副本", g.run && g.run.floor === 1 && g.room.id === "rift_a" && g.mode === "play", g.room.id);

  /* ---------- 副本流程 ---------- */
  function clearRun() { g.foes.slice().forEach(function (f) { if (!f.dead) f.damage(9e9, 1, g); }); }
  p = g.player; p.iframe = 999;
  for (i = 0; i < 90; i++) tick();
  check("开场刷第一波", g.foes.filter(function (f) { return !f.dead; }).length >= 2 && g.foes[0].hunt, g.foes.length);
  var guard = 0;
  while (g.mode === "play" && guard++ < 900) { clearRun(); tick(); p.iframe = 999; }
  check("清层后选祝福", g.mode === "boon" && g.boonList.length === 3, g.mode);
  var names = g.boonList.map(function (b) { return b.name; });
  check("三个祝福不重复", names[0] !== names[1] && names[1] !== names[2] && names[0] !== names[2], names.join());
  var atkBase = p.atk;
  RN.takeBoon(g, W.TUNE.BOONS[0]);
  check("祝福生效并进下一层", p.atk > atkBase && g.run.floor === 2 && g.mode === "play" && g.room.id === "rift_b", p.atk);
  var keptSouls;
  guard = 0;
  while (g.run && !g.boss && guard++ < 6000) {
    if (g.mode === "boon") RN.takeBoon(g, W.TUNE.BOONS[5]);
    clearRun(); tick(); p.iframe = 999;
  }
  check("最后一层是首领", g.boss && g.boss.key === "oath" && g.run.floor === 4, g.run && g.run.floor);
  check("首领不走主线的 flag", !g.flags.oath_dead, g.flags.oath_dead);
  check("首领强度随层数", g.boss.maxHp > W.TUNE.BOSSES.oath.hp, g.boss.maxHp);
  keptSouls = p.souls;
  g.boss.damage(9e9, 1, g);
  check("击杀残影不触发剧情", g.mode !== "talk" && !g.flags.oath_dead, g.mode);
  g.slowT = 0; for (i = 0; i < 200 && g.mode === "play"; i++) tick();
  check("打完结算", g.mode === "runend" && g.result.win, g.mode);
  check("通关奖励和记录", p.souls >= keptSouls + 800 && g.flags.run_corridor1, p.souls);
  press("interact"); tick(2);
  check("结算后回营地，祝福清空", g.room.id === "camp" && !g.run && p.boons.length === 0 && p.atk === atkBase, g.room.id);
  check("深层解锁", !RN.list(g)[1].locked, "");

  // 死亡：不掉魂、不留血迹
  RN.start(g, "corridor1"); p = g.player; p.souls = 500; p.iframe = 0; g.stain = null;
  p.takeHit(9e9, p.x + 1, g, null);
  check("挑战中死亡直接结算", g.mode === "runend" && !g.result.win, g.mode);
  check("挑战中死亡不掉魂", p.souls === 500 && !g.stain, p.souls);
  press("interact"); tick(2);
  check("死亡后回营地满血", g.room.id === "camp" && p.hp === p.maxHp && !p.downed, p.hp);

  // 放弃
  RN.start(g, "corridor1"); g.mode = "pause"; g.cursor = 4; press("interact"); tick(2);
  check("暂停可放弃挑战", !g.run && g.room.id === "camp", g.room.id);

  // 竞技场
  RN.start(g, "arena"); p = g.player;
  guard = 0;
  while (g.run.floor < 3 && guard++ < 3000) { clearRun(); tick(); p.iframe = 999; }
  check("竞技场不换房连续来波", g.run.floor === 3 && g.room.id === "rift_a" && g.mode === "play", g.run.floor);
  guard = 0;
  while (g.mode === "play" && guard++ < 900) { clearRun(); tick(); p.iframe = 999; }
  check("竞技场每 3 波选祝福", g.mode === "boon", g.mode);
  RN.takeBoon(g, W.TUNE.BOONS[1]);
  p.iframe = 0; p.takeHit(9e9, p.x + 1, g, null);
  check("竞技场记录最高波", g.flags.arena_best === 3 && g.result.endless, g.flags.arena_best);
  press("interact"); tick(2);

  // Boss 连战
  RN.start(g, "rush"); p = g.player;
  check("连战第一层就是首领", g.run.boss === "oath", g.run.boss);
  guard = 0;
  while (g.mode === "play" && guard++ < 900) { clearRun(); tick(); p.iframe = 999; }
  check("连战两位首领之间选祝福", g.mode === "boon", g.mode);
  RN.takeBoon(g, W.TUNE.BOONS[1]);
  check("第二位是灰烬领主", g.run.boss === "ashlord", g.run.boss);
  guard = 0;
  while (g.mode === "play" && guard++ < 900) { clearRun(); tick(); p.iframe = 999; }
  check("连战通关", g.mode === "runend" && g.result.win && g.flags.run_rush, g.mode);
  press("interact"); tick(2);

  /* ---------- 支线 ---------- */
  p = arena("vanguard", "fire1", [5, 17]); g.foes = [];
  var ataiObj = g.room.objects[1];
  g.interact(ataiObj);
  check("第一次和阿苔说话走主线", !QS.state(g, "lamp_oil") && g.mode === "talk", g.mode);
  g.mode = "play"; g.dialog = null;
  g.interact(ataiObj);
  check("第二次接到添灯油", QS.state(g, "lamp_oil") && g.mode === "talk", g.mode);
  g.mode = "play"; g.dialog = null;
  check("没做完不能交", !QS.ready(g, "lamp_oil"), "");
  for (i = 0; i < 11; i++) foeAt("rat", 900).damage(9e9, 1, g);
  check("击杀累计", QS.state(g, "lamp_oil").n === 11 && !QS.ready(g, "lamp_oil"), QS.state(g, "lamp_oil").n);
  foeAt("rat", 900).damage(9e9, 1, g);
  check("目标达成", QS.ready(g, "lamp_oil") && g.toast.indexOf("添灯油") >= 0, g.toast);
  var sq = p.souls; g.interact(ataiObj);
  check("交任务拿奖励", QS.state(g, "lamp_oil").done && p.souls === sq + 300 && g.mode === "talk", p.souls);
  g.mode = "play"; g.dialog = null;
  sq = p.souls; g.interact(ataiObj);
  check("奖励不能重复领", p.souls === sq, p.souls);
  g.mode = "play"; g.dialog = null;

  p = arena("vanguard", "archive", [6, 9]); g.foes = [];
  g.interact(g.room.objects[0]); g.mode = "play"; g.dialog = null;
  g.flags.talk_wenqiu = true; g.enter("scribe", [6, 9]);
  var pts0 = W.Talents.points(p);
  g.interact(g.room.objects[0]);
  check("先读碑后接任务也算完成", QS.ready(g, "lost_names"), QS.state(g, "lost_names"));
  g.mode = "play"; g.dialog = null;
  g.interact(g.room.objects[0]);
  check("书记任务给天赋点", W.Talents.points(p) === pts0 + 1, W.Talents.points(p));
  g.mode = "play"; g.dialog = null;

  p = arena("vanguard", "fire1", [15, 17]); g.foes = [];
  g.interact(g.room.objects[2]);
  check("灰商先发任务", QS.state(g, "bad_debt") && g.mode === "talk", g.mode);
  g.mode = "play"; g.dialog = null;
  g.interact(g.room.objects[2]);
  check("之后打开商店", g.mode === "shop", g.mode);
  g.mode = "play";
  var el3 = new W.Enemy("wolf", p.x + 800, p.y, false, true); el3.slot = 99; g.foes.push(el3); el3.damage(9e9, 1, g);
  check("精英计入坏账", QS.state(g, "bad_debt").n === 1, QS.state(g, "bad_debt").n);

  // 委托板和日志
  p = arena("vanguard", "camp", [22, 12]); p.x -= 24; g.foes = []; g.flags.run_corridor1 = true;
  press("interact"); tick(2);
  check("打开委托板", g.mode === "quests" && g.questBoard, g.mode);
  g.cursor = 0; press("interact"); tick(2);
  check("委托板接取时已完成的算完成", QS.ready(g, "deep_walk"), QS.state(g, "deep_walk"));
  sq = p.souls; press("interact"); tick(2);
  check("委托板交付", QS.state(g, "deep_walk").done && p.souls === sq + 600, p.souls);
  g.cursor = QS.rows(g).length; press("interact"); tick(2);
  check("离开委托板", g.mode === "play", g.mode);
  press("pause"); tick(1); g.cursor = 2; press("interact"); tick(2);
  check("暂停菜单能看任务日志", g.mode === "quests" && !g.questBoard && QS.rows(g).length === 1, g.mode);
  press("pause"); tick(2);
  check("任务日志退回暂停菜单", g.mode === "pause" && g.cursor === 2, g.mode);
  g.mode = "play";
  g.writeSave();
  var reSave = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  check("任务进度进存档", reSave.flags.q_deep_walk && reSave.flags.q_deep_walk.done, "");

  /* ---------- 灯灵 ---------- */
  var PT = W.Pets;
  p = arena("vanguard", "camp", [39, 12]); p.x = 39.5 * T; g.foes = []; tick(1);
  check("灯灵窝可交互", g.nearObject() && g.nearObject().kind === "nest", g.prompt);
  press("interact"); tick(2);
  check("打开灯灵窝", g.mode === "pets", g.mode);
  W.Modes.pets.draw(document.createElement("canvas").getContext("2d"), g);
  p.souls = 100; g.cursor = 0; press("interact"); tick(2);
  check("钱不够领养不了", !p.pets.fox && p.souls === 100, p.souls);
  p.souls = 5000; press("interact"); tick(2);
  check("领养后自动跟随", p.pets.fox === 1 && p.pet === "fox" && p.souls === 4400, p.pet);
  press("interact"); tick(2);
  check("再按收回灯灵", p.pet === null, p.pet);
  press("interact"); tick(2);
  check("再按放出灯灵", p.pet === "fox", p.pet);
  press("skill"); tick(2);
  check("升级扣钱", p.pets.fox === 2 && p.souls === 3900, p.souls);
  press("skill"); tick(2); press("skill"); tick(2);
  check("满级不再扣钱", p.pets.fox === 3 && PT.cost(p, "fox") === 0 && p.souls === 1900, p.souls);
  g.mode = "play";
  g.writeSave();
  var petSave = new W.Player("vanguard", JSON.parse(localStorage.getItem("emberfall.rpg.v1")));
  check("灯灵进存档", petSave.pet === "fox" && petSave.pets.fox === 3, petSave.pet);

  p = arena("vanguard"); p.pets = { fox: 2 }; p.pet = "fox"; p.iframe = 99; e = foeAt("scaleguard", 150);
  tick(10);
  check("烬狐自动咬人", e.hp < e.maxHp, e.hp);
  var bit = e.hp; tick(30);
  check("烬狐有冷却", e.hp === bit, e.hp);
  e.x = p.x + 900; p.petS.cd = 0; bit = e.hp; tick(5);
  check("烬狐不追远处的敌人", e.hp === bit, e.hp);
  for (i = 0; i < 80; i++) tick();
  check("灯灵跟在主人身边", Math.abs(p.petS.x - p.x) < 90, p.petS.x - p.x);

  p = arena("vanguard"); p.pets = { moth: 3 }; p.pet = "moth"; p.hp = 100;
  foeAt("rat", 900).damage(9e9, 1, g);
  check("灯蛾击杀回血", Math.abs(p.hp - (100 + p.maxHp * 0.04)) < 0.01, p.hp);

  p = arena("vanguard"); p.pets = { turtle: 1 }; p.pet = "turtle"; e = foeAt("wolf", 60);
  hpBefore = p.hp; p.takeHit(40, e.x, g, e);
  check("石龟挡下一击", p.hp === hpBefore && p.petS.cd === 25, p.hp);
  p.iframe = 0; p.takeHit(40, e.x, g, e);
  check("石龟冷却中不再挡", p.hp === hpBefore - 40, p.hp);

  /* ---------- 打击反馈 ---------- */
  p = arena("vanguard"); p.flip = 1; e = foeAt("scaleguard", 60);
  press("attack");
  var kinds = {};
  for (i = 0; i < 20; i++) { tick(); g.fx.forEach(function (f) { kinds[f.kind] = 1; }); }
  check("挥砍产生刀光和火花", kinds.slash && kinds.star, Object.keys(kinds));

  p = arena("vanguard"); p.weapons.push("spear"); p.equip("spear"); p.flip = 1; e = foeAt("scaleguard", 120);
  g.fx = []; press("attack"); kinds = {};
  for (i = 0; i < 20; i++) { tick(); g.fx.forEach(function (f) { kinds[f.kind] = 1; }); }
  check("长枪是突刺特效", kinds.thrust && !kinds.slash, Object.keys(kinds));

  /* ---------- 切房与存档 ---------- */
  p = arena("vanguard", "gate", [36, 11]);
  g.input.right = true; tick(160); g.input.right = false;
  for (i = 0; i < 40; i++) tick();
  check("走到出口切换房间", g.room.id === "hall", g.room.id);

  p = arena("vanguard", "hall", [20, 12]);
  g.killed.hall = { 0: 1 };
  g.fire = { room: "gate", at: [4, 12] };
  g.enter("hall", [20, 12]);
  check("击杀记录保留：已死的怪不刷", g.foes.length === W.ROOMS.hall.foes.length - 1, g.foes.length);

  /* ---------- 修缮营地 ---------- */
  var BD = W.Build;
  p = arena("vanguard", "camp", [27, 12]); p.x = 27.5 * T; g.foes = []; tick(1);
  check("修缮台可交互", g.nearObject() && g.nearObject().kind === "build", g.prompt);
  press("interact"); tick(2);
  check("打开修缮台", g.mode === "build", g.mode);
  W.Modes.build.draw(document.createElement("canvas").getContext("2d"), g);
  p.souls = 5000; p.wicks = 1; g.cursor = 0; press("interact"); tick(2);
  check("残芯不够修不了", !p.build.forge && p.souls === 5000 && p.wicks === 1, p.wicks);
  p.souls = 100; p.wicks = 9; press("interact"); tick(2);
  check("龙魂不够修不了", !p.build.forge && p.wicks === 9, p.souls);
  var atk0 = p.atk; p.souls = 9000; p.wicks = 20; press("interact"); tick(2);
  check("修铁砧扣料涨攻击", p.build.forge === 1 && p.wicks === 18 && p.souls === 8200 && p.atk > atk0, p.atk);
  var fl0 = p.flaskMax; BD.raise(g, "still");
  check("药炉加药瓶上限并补满", p.flaskMax === fl0 + 1 && p.flasks === p.flaskMax, p.flaskMax);
  BD.raise(g, "forge"); BD.raise(g, "forge");
  check("修到顶后不再扣料", !BD.raise(g, "forge") && p.build.forge === 3 && BD.next(p, "forge") === null, p.wicks);
  var buildSave = JSON.parse(localStorage.getItem("emberfall.rpg.v1"));
  check("修缮进度和残芯进存档", buildSave.build.forge === 3 && buildSave.wicks === p.wicks, buildSave.wicks);

  p = arena("vanguard"); p.build = { watch: 2 };
  g.run = { id: "corridor1", def: W.TUNE.RUNS.corridor1, floor: 4 };
  W.Run.finish(g, true);
  check("副本结算发残芯，望火台加龙魂", g.result.wicks === 2 && g.result.souls === 1040 && p.wicks === 2, g.result.souls);
  W.Modes.runend.draw(document.createElement("canvas").getContext("2d"), g);
  p = arena("vanguard"); g.run = { id: "corridor1", def: W.TUNE.RUNS.corridor1, floor: 2 };
  W.Run.finish(g, false);
  check("失败不发残芯", g.result.wicks === 0 && p.wicks === 0, g.result.wicks);
  p = arena("vanguard"); g.run = { id: "arena", def: W.TUNE.RUNS.arena, floor: 12 };
  W.Run.finish(g, false);
  check("竞技场每 5 波一个残芯", g.result.wicks === 2, g.result.wicks);
  g.run = null;

  /* ---------- 决斗彩头 ---------- */
  p = arena("vanguard"); g.flags.duel_day = null;
  var paid = [0, 1, 2, 3].map(function () {
    g.duel = { round: 1, me: 2, them: 0, count: 0, over: false };
    W.Duel.end(g, true);
    return g.result.souls;
  });
  check("决斗彩头每天 3 次，第 4 次不发", paid.join() === "300,300,300,0" && g.result.capped && p.wicks === 3, paid.join());
  check("没彩头也记胜场", g.flags.duel_wins >= 4, g.flags.duel_wins);
  g.flags.duel_day = "昨天"; g.duel = { round: 1, me: 2, them: 0, count: 0, over: false };
  W.Duel.end(g, true);
  check("隔天彩头恢复", g.result.souls === 300, g.result.souls);
  g.duel = { round: 1, me: 0, them: 2, count: 0, over: false }; W.Duel.end(g, false);
  check("输家没有彩头也不算领完", g.result.souls === 0 && !g.result.capped, g.result.capped);
  g.duel = { round: 2, me: 1, them: 1, count: 0, over: false }; W.Duel.nextRound(g);
  check("局数从比分算，同时倒下不跳号", g.duel.round === 3, g.duel.round);
  g.duel = null;

  /* ---------- 联机插值 ---------- */
  var NS = W.NetSync;
  // 同一段匀速移动，带抖动地收包，比较每帧位移的波动。旧做法 20Hz 向最新位置 lerp，新做法 30Hz 插值
  function jitterRun(gap, step) {
    var seed = 7, pk = [], x0 = 0, out = [], i = 0;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var ts = 0; ts < 4000; ts += gap) pk.push({ ts: ts, at: ts + 40 + rnd() * 30, x: ts * 0.262 });
    pk.sort(function (a, b) { return a.at - b.at; });
    var st = {};
    for (var now = 100; now < 3900; now += 1000 / 60) {
      while (i < pk.length && pk[i].at <= now) step.recv(st, pk[i++], now);
      var x = step.frame(st, now);
      out.push(x - x0); x0 = x;
    }
    out = out.slice(20);
    var mean = out.reduce(function (a, b) { return a + b; }, 0) / out.length;
    return Math.sqrt(out.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / out.length);
  }
  var oldJit = jitterRun(50, {
    recv: function (st, q) { st.t = q.x; },
    frame: function (st) { st.x = (st.x || 0) + ((st.t || 0) - (st.x || 0)) * (16 / 60); return st.x; }
  });
  var newJit = jitterRun(1000 / 30, {
    recv: function (st, q, now) { st.c = st.c || NS.clock(); st.r = st.r || NS.track(); NS.note(st.c, q.ts, now); NS.push(st.r, q.ts, q.x, 0); },
    frame: function (st, now) { var a = st.r && NS.sample(st.r, NS.at(st.c, now)); return a ? a.x : 0; }
  });
  check("抖动网络下逐帧位移波动至少减半", newJit < oldJit * 0.5, "旧 " + oldJit.toFixed(2) + " 新 " + newJit.toFixed(2));

  var tr = NS.track();
  check("空轨迹不给位置", NS.sample(tr, 100) === null, "");
  NS.push(tr, 100, 10, 0);
  check("只有一帧时停在原地", NS.sample(tr, 500).x === 10, "");
  NS.push(tr, 200, 20, 0);
  check("两帧之间走直线", NS.sample(tr, 150).x === 15, NS.sample(tr, 150).x);
  check("快照断档时外推有上限", NS.sample(tr, 9999).x === 30, NS.sample(tr, 9999).x);
  NS.push(tr, 300, 900, 0);
  check("传送不滑行", NS.sample(tr, 250).x === 900 && tr.buf.length === 1, NS.sample(tr, 250).x);
  var ck = NS.clock();
  NS.note(ck, 0, 5080); NS.note(ck, 33, 5095); NS.note(ck, 66, 5190);
  check("时钟差取最小值，不被一次卡顿带偏", ck.skew === 5062, ck.skew);
  check("空列表推进弹道不报错", (NS.drift([], 1), true), "");
  var sh = [[0, 0, 100, 50]]; NS.drift(sh, 0.5);
  check("弹道按速度前推", sh[0][0] === 50 && sh[0][1] === 25, sh[0]);

  p = arena("vanguard");
  var wire = 0, oldWs = W.Net.ws;
  W.Net.ws = { readyState: 1, send: function (s) { wire = s.length; } };
  W.Net.playerState(g);
  W.Net.ws = oldWs;
  var fat = {};
  for (var fk in p) if (typeof p[fk] === "number" || typeof p[fk] === "boolean") fat[fk] = p[fk];
  var fatLen = JSON.stringify({ t: "p", s: fat, b: [], pet: null }).length;
  check("玩家状态包至少减半", wire > 0 && wire < fatLen / 2, wire + " / " + fatLen);

  /* ---------- 人物技能 ---------- */
  var SK = W.Skills;
  function learned(hero, level, skills) {
    var q = arena(hero); q.level = level; q.skills = skills; q.ember = 100; q.flip = 1; g.foes = [];
    return q;
  }
  check("每位英雄 6 招", ["vanguard", "ranger", "mage"].every(function (h) { return SK.list(h).length === 6; }), "");
  p = arena("mage");
  check("开局只装原技能", p.skills[0] === "meteor" && p.skills[1] === null, p.skills);
  check("空槽放不出来", !SK.ready(p, 1) && SK.cost(p, 1) === Infinity, SK.cost(p, 1));
  check("没到等级不能装", !SK.equip(g, "chain", 1) && p.skills[1] === null, p.skills);
  p.level = 9;
  check("到等级能装第二槽", SK.equip(g, "chain", 1) && p.skills[1] === "chain", p.skills);
  SK.equip(g, "chain", 0);
  check("装到另一槽时两槽互换", p.skills[0] === "chain" && p.skills[1] === "meteor", p.skills);
  check("别人的技能装不上", !SK.equip(g, "quake", 0), p.skills);
  check("读档恢复技能", new W.Player("mage", { level: 9, skills: ["nova", "blink"] }).skills.join() === "nova,blink,,", "");
  check("旧存档默认原技能", new W.Player("ranger", { level: 5 }).skills.join() === "pierce,,,", "");
  check("坏存档不装陌生技能", new W.Player("mage", { skills: ["quake", 7] }).skills.join() === "meteor,,,", "");
  p = learned("vanguard", 9, ["quake", "bash"]); p.ember = 10; press("skill2"); tick(1);
  check("余烬不够放不出第二技能", p.ember === 10, p.ember);

  p = learned("vanguard", 9, ["quake", "bash"]); e = foeAt("scaleguard", 120); hp = e.hp; var x0b = p.x;
  press("skill2"); tick(1);
  check("盾冲按第二技能键放出", p.ember < 100 && e.hp < hp && p.iframe > 0, p.ember);
  tick(20);
  check("盾冲向前位移", p.x > x0b + 60, p.x - x0b);
  p = learned("vanguard", 9, ["cry", null]); var pow0 = p.power(); SK.cast(p, g, 0);
  check("战吼加攻击", Math.abs(p.power() / pow0 - 1.25) < 0.01, p.power() / pow0);
  tick(380);
  check("战吼到时结束", p.cryT === 0, p.cryT);
  p = learned("vanguard", 9, ["whirl", null]); e = foeAt("scaleguard", -100); hp = e.hp; SK.cast(p, g, 0);
  var after1 = e.hp; tick(20);
  check("旋斩打到身后并连斩两次", after1 < hp && e.hp < after1, hp + "/" + after1 + "/" + e.hp);
  p = learned("ranger", 9, ["smoke", null]); var pow1 = p.power(); SK.cast(p, g, 0);
  check("烟步无敌并标记下一箭", p.iframe >= 0.6 && p.power() > pow1 * 1.7, p.iframe);
  p = learned("ranger", 9, ["snare", null]); e = foeAt("wolf", 120); SK.cast(p, g, 0); tick(4);
  check("钉锁定住普通敌人", e.state === "recover" && e.chillT > 0, e.state);
  p = learned("ranger", 9, ["snare", null]); e = foeAt("wolf", 120); e.isBoss = true; var st0 = e.state; g.chillFoe(e, 3, 2);
  check("定身对首领只减速", e.state === st0 && e.chillT === 3, e.state);
  var fired = 0, realShoot = g.shoot;
  g.shoot = function (o) { fired++; realShoot.call(g, o); };
  p = learned("ranger", 9, ["rain", null]); SK.cast(p, g, 0); tick(40);
  check("箭雨落下 5 支", fired === 5 && p.later.length === 0, fired);
  g.shoot = realShoot;
  p = learned("ranger", 9, ["rain", null]); SK.cast(p, g, 0); p.downed = true; tick(2);
  check("倒下后排队的技能作废", p.later.length === 0, p.later.length);
  p = learned("mage", 9, ["blink", null]); var bx = p.x; SK.cast(p, g, 0);
  check("闪现向前瞬移", p.x > bx + 100 && p.iframe > 0, p.x - bx);
  p = learned("mage", 9, ["blink", null]); g.room.rects.push({ x: p.x + 60, y: 0, w: 48, h: 2000, gate: true }); bx = p.x; SK.cast(p, g, 0);
  g.room.rects.pop();
  check("闪现穿不过封门", p.x < bx + 60, p.x - bx);
  p = learned("mage", 9, ["nova", null]); e = foeAt("scaleguard", 100); hp = e.hp; SK.cast(p, g, 0);
  check("冰环伤害并减速", e.hp < hp && e.chillT > 0, e.chillT);
  p = learned("mage", 9, ["chain", null]); var c1 = foeAt("scaleguard", 80), c2 = foeAt("scaleguard", 160), c3 = foeAt("scaleguard", 240), c4 = foeAt("scaleguard", 300);
  SK.cast(p, g, 0);
  check("烬链打最近 3 个", c1.hp < c1.maxHp && c3.hp < c3.maxHp && c4.hp === c4.maxHp, c4.hp);
  p = learned("mage", 9, ["chain", null]); SK.cast(p, g, 0);
  check("烬链身边没敌人不报错", p.ember === 60, p.ember);
  W.Modes.skills.draw(document.createElement("canvas").getContext("2d"), g);

  // 决斗：技能走同一条上报通道
  function duelCast(hero, skill, dist) {
    var q = learned(hero, 9, [skill, null]), out = [], ws = W.Net.ws;
    g.ghost = W.Net.makeGhost("ranger"); g.ghost.x = q.x + dist; g.ghost.y = q.y;
    g.duel = { round: 1, me: 0, them: 0, count: 0, over: false };
    W.Net.ws = { readyState: 1, send: function (s) { out.push(JSON.parse(s)); } };
    SK.cast(q, g, 0);
    W.Net.ws = ws; g.duel = null; g.ghost = null;
    return out.filter(function (m) { return m.t === "dhit"; });
  }
  check("裂地能打到决斗对手", duelCast("vanguard", "quake", 90).length === 1, "");
  check("烬链能打到决斗对手", duelCast("mage", "chain", 120).length === 1, "");
  check("冰环能打到决斗对手", duelCast("mage", "nova", 100).length === 1, "");
  p = learned("vanguard", 9, ["cry", null]); p.cryT = 3;
  check("战吼算进决斗倍率", SK.duelMul(p) === 1.25, SK.duelMul(p));

  /* ---------- 天赋二选一 ---------- */
  function full(hero, ids) { var q = arena(hero); q.level = 30; ids.forEach(function (id) { TL.learn(q, id); }); return q; }
  check("每位英雄 24 个节点", ["vanguard", "ranger", "mage"].every(function (h) {
    return TL.branches(h).reduce(function (n, b) { return n + b.nodes.length; }, 0) === 24;
  }), "");
  check("新节点的效果都有描述和数值", ["vanguard", "ranger", "mage"].every(function (h) {
    return TL.branches(h).every(function (b) { return b.nodes.every(function (n) { return n.desc && Object.keys(n.mods).length; }); });
  }), "");
  var M4 = ["m1", "m2", "m3", "m4"], G4 = ["g1", "g2", "g3", "g4"];
  p = full("vanguard", ["m1", "m2", "m3"]);
  check("第 4 层没学不能选第 5 层", !TL.learn(p, "m5a"), p.talents.length);
  p = full("vanguard", M4);
  check("学完第 4 层能选第 5 层", TL.learn(p, "m5a"), p.talents.length);
  check("同层另一项不能再学", !TL.learn(p, "m5b") && TL.taken(p, "m5b"), p.talents.length);
  check("选了任一项都能进第 6 层", TL.learn(p, "m6b"), p.talents.length);
  check("二选一后第 6 层也互斥", !TL.learn(p, "m6a"), p.talents.length);
  p.souls = 500;
  check("重置后能换另一项", TL.reset(p) && M4.every(function (id) { return TL.learn(p, id); }) && TL.learn(p, "m5b"), p.talents.length);
  check("旧存档的天赋照常读", new W.Player("vanguard", { level: 5, talents: ["m1", "g1"] }).tal("atk") === 1.1, "");
  var maxPts = TL.branches("mage").reduce(function (n, b) { return n + TL.ROWS; }, 0);
  check("点满 18 点", maxPts === 18, maxPts);

  // 菜单
  p = full("vanguard", M4); g.mode = "talents"; g.tcur = { col: 0, row: 4, side: 0 };
  press("right"); tick(1);
  check("二选一行右键先到右项", g.tcur.col === 0 && g.tcur.side === 1, JSON.stringify(g.tcur));
  press("interact"); tick(1);
  check("菜单学到右项", p.talents.indexOf("m5b") >= 0, p.talents);
  press("right"); tick(1);
  check("再按右键换列", g.tcur.col === 1 && g.tcur.side === 0, JSON.stringify(g.tcur));
  press("left"); tick(1);
  check("左键回来落在右项", g.tcur.col === 0 && g.tcur.side === 1, JSON.stringify(g.tcur));
  g.tcur = { col: 1, row: 5, side: 1 }; press("down"); tick(1);
  check("移到底行后不留左右状态", g.tcur.row === 6 && !g.tcur.side, JSON.stringify(g.tcur));
  W.HUD.talents(document.createElement("canvas").getContext("2d"), g);
  press("interact"); tick(1);
  check("底行返回", g.mode === "rest", g.mode);
  g.mode = "play";

  // 效果
  p = full("vanguard", M4.concat("m5a")); e = foeAt("scaleguard", 70);
  var st = p.power(); g.hitFoe(e, 1, 1); g.hitFoe(e, 1, 1); g.hitFoe(e, 1, 1); p.startAttack(g, {});
  check("连斩：三连后下一击加伤", Math.abs(p.power() / st - 1.4) < 0.01 && p.streakN === 0, p.power() / st);
  p.startAttack(g, {});
  check("连斩只算一击", Math.abs(p.power() / st - 1) < 0.01, p.power() / st);
  p = full("vanguard", G4.concat("g5a")); p.hp = 5; p.iframe = 0; p.takeHit(999, p.x + 50, g, null);
  check("不屈留 1 血", p.hp === 1 && !p.downed, p.hp);
  p.iframe = 0; p.takeHit(999, p.x + 50, g, null);
  check("不屈只有一次", p.downed, p.hp);
  g.mode = "play"; g.stain = null;
  p = full("vanguard", G4.concat("g5a")); p.hp = 5; p.iframe = 0; g.duel = { round: 1, me: 0, them: 0, count: 0, over: false };
  var gMode = W.Duel.lost; W.Duel.lost = function () {};
  p.takeHit(999, p.x + 50, g, { duel: true, state: "act", atkDir: -1 });
  W.Duel.lost = gMode; g.duel = null;
  check("不屈决斗里无效", p.downed, p.hp);
  p = full("vanguard", G4.concat("g5b")); var q0 = arena("vanguard"); q0 = null;
  p = full("vanguard", G4.concat("g5b")); p.hp = 1000; p.maxHp = 2000; p.iframe = 0; p.takeHit(100, p.x + 50, g, null);
  check("铁骨减伤", Math.round(1000 - p.hp) === 88, 1000 - p.hp);
  p = full("vanguard", ["v1", "v2", "v3", "v4", "v5b"]); e = foeAt("scaleguard", 70); hp = e.hp;
  p.flip = 1; p.guardT = 1; p.guard = true; p.perfectT = 0; p.iframe = 0; e.state = "act"; e.atkDir = -1; p.takeHit(40, e.x, g, e);
  check("荆棘反弹", e.hp < hp, e.hp);
  p = full("vanguard", ["v1", "v2", "v3", "v4", "v5a", "v6a"]); p.skills = ["quake", null]; p.flip = 1; p.ember = 100; g.foes = []; e = foeAt("scaleguard", 300); hp = e.hp;
  SK.cast(p, g, 0);
  check("余震扩大裂地范围", e.hp < hp, e.hp);
  p = full("ranger", ["r1", "r2", "r3", "r4", "r5a"]); g.shots = []; p.shotN = 2; p.flip = 1; fired = 0;
  g.shoot = function (o) { fired++; realShoot.call(g, o); };
  p.startAttack(g, {}); tick(30);
  g.shoot = realShoot;
  check("连珠第 3 箭多一支", fired === 2, fired);
  p = full("ranger", ["r1", "r2", "r3", "r4", "r5b"]); e = foeAt("scaleguard", 70); e.chillT = 3; hp = e.hp; g.hitFoe(e, 100, 1);
  check("猎手对减速敌人加伤", Math.round(hp - e.hp) === 135, hp - e.hp);
  p = full("ranger", ["r1", "r2", "r3", "r4", "r5a", "r6b"]); p.skills = ["smoke", null]; p.ember = 100; p.stam = 1; SK.cast(p, g, 0);
  check("回气回满耐力", p.stam === p.maxStam, p.stam);
  p = full("mage", ["s1", "s2", "s3", "s4", "s5b"]); p.ember = 80; g.shots = []; p.flip = 1; p.startAttack(g, {}); tick(30);
  var hot = g.shots[0] && g.shots[0].dmg; p = arena("mage"); p.ember = 80; g.shots = []; p.flip = 1; p.startAttack(g, {}); tick(30);
  check("过载法球加伤", hot > g.shots[0].dmg, hot);
  g.shots = [];

  window.__mossCases({ g: g, W: W, T: T, check: check, tick: tick, arena: arena, foeAt: foeAt });

  CB.feint = savedFeint; CB.unblockElite = savedUnblock;
  try { localStorage.removeItem("emberfall.rpg.v1"); } catch (err) { results.push({ name: "storage", pass: false, info: err.message }); }
  return results;
})()
