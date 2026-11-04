/* 回归用例：在页面里跑，返回 [{name, pass, info}]。由 tests/run.mjs 注入 */
(function () {
  var g = __game, W = G.World, T = W.T, results = [];
  G.Sound.play = function () {};

  function tick(n) { for (var i = 0; i < (n || 1); i++) { g.update(1 / 60); g.stop = 0; } }
  function check(name, ok, info) { results.push({ name: name, pass: !!ok, info: info === undefined ? "" : String(info) }); }

  // 干净的竞技场：无怪，落地站稳
  function arena(hero, room, at) {
    g.input = {}; g.flags = {}; g.visited = {}; g.killed = {}; g.stain = null; g.toast = "";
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
  check("完美格挡让敌人长硬直", e.state === "recover" && e.timer > 1, e.state + "/" + e.timer);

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
  check("重武器累积架势更快", e.stagger === 24, e.stagger);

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

  try { localStorage.removeItem("emberfall.rpg.v1"); } catch (err) { results.push({ name: "storage", pass: false, info: err.message }); }
  return results;
})()
