/* 战斗结算接口：特效、伤害、击杀、弹反、Boss 阶段。作为方法混入 Game */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T, P = W.Physics, SET = W.Settings;

  var C = W.TUNE.COMBAT;

  W.Combat = function (p) {
  p.allies = function () { return this.ghost ? [this.player, this.ghost] : [this.player]; };

  p.foeTarget = function (e) {
    var a = this.player, b = this.ghost;
    if (!b || b.downed) return a;
    if (a.downed) return b;
    return Math.abs(a.x - e.x) <= Math.abs(b.x - e.x) ? a : b;
  };

  // 离得够近、已经跪地的敌人
  p.executable = function (pl) {
    for (var i = 0; i < this.foes.length; i++) {
      var e = this.foes[i];
      if (!e.dead && e.brokenT > 0 && Math.abs(e.x - pl.x) < e.w / 2 + 96 && Math.abs(e.y - pl.y) < 110) return e;
    }
    return null;
  };

  p.executeHit = function (pl, e) {
    if (e.dead) return;
    var dmg = (e.isBoss ? e.maxHp * C.execBoss + pl.power() * 2 : pl.power() * C.execMul) * pl.tal("execDmg");
    this.hitFoe(e, dmg, pl.flip, true);
    if (this.netGuest) W.Net.send({ t: "exec", id: e.netId });
    e.brokenT = 0;
    e.poiseV = 0;
    e.state = "recover";
    e.timer = 0.6;
    pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * C.execHeal * pl.relicMul("execHeal"));
    pl.ember = Math.min(100, pl.ember + C.execEmber + pl.tal("execEmber"));
    this.number(e.x, e.y - e.h - 34, "处决", "#ff9a52");
    W.Feel.spark(this, e.x, e.y - e.h * 0.5, pl.flip, "#ffb04a");
    W.Feel.execute(this, e.x, e.y - e.h * 0.5, pl.flip);
    this.burst(e.x, e.y - e.h * 0.5, "#ff7a3a", 34);
    this.flashA = 0.22;
    this.slowT = Math.max(this.slowT, 0.45);
    this.shake(14);
    G.Sound.play("crit");
  };

  /* ------------------------------ 战斗接口 ------------------------------ */

  p.burst = function (x, y, col, n) {
    if (this.parts.length + n > 320) this.parts.splice(0, this.parts.length + n - 320);
    for (var i = 0; i < n; i++) {
      var a = U.rand(0, 6.28), v = U.rand(50, 240);
      this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: U.rand(0.25, 0.6), col: col, r: U.rand(1.2, 3) });
    }
  };
  p.shake = function (v) { this.shakeV = Math.max(this.shakeV, v * SET.data.shake); };
  p.hitstop = function (t) { this.stop = Math.max(this.stop, t); };
  p.number = function (x, y, n, col) { this.nums.push({ x: x, y: y, n: n, col: col, life: 0.8 }); };
  p.shoot = function (o) {
    if (o.owner === "hero" && this.player && this.player.heroSkin) o.skin = this.player.heroSkin;
    this.shots.push(o);
  };

  p.hitFoe = function (e, dmg, dir, heavy, ranged) {
    // 任何异常状态都算：减速、冰冻、元素附着、眩晕，三位英雄都有办法触发
    if (e.chillT > 0 || e.freeze > 0 || e.stun > 0 || (e.st && Object.keys(e.st).some(function (k) { return e.st[k]; }))) dmg *= this.player.tal("hunter");
    dmg = W.Loot.crit(this, dmg, e);
    if (this.player.tal("streak")) this.player.streakN = (this.player.streakN || 0) + 1;
    e.damage(dmg, dir, this, heavy, ranged);
    W.Moveset.onHit(this, e, dir);
    W.Loot.leech(this, dmg);
    W.Runes.onHit(this, e, dmg);
    W.Legend.fire(this, this.player, "hit", { e: e, dmg: dmg, heavy: heavy, ranged: ranged });
    this.kick = (dir || 0) * (heavy ? 10 : 5);
    if (G.Sound.ctx) {
      G.Sound.tone(heavy ? 74 : 96, 0.12, "sine", 0.55, 42);
      G.Sound.noise(0.05, "lowpass", 1400, 0.3);
    }
    this.player.ember = Math.min(100, this.player.ember + W.TUNE.PLAYER.emberPerHit * W.Horde.emberMul(this) * this.player.relicMul("ember") * this.player.tal("ember") * (this.player.wdef.ember || 1));
    W.Feel.spark(this, e.x - (dir || 0) * e.w * 0.3, e.y - e.h * 0.55, dir || 1);
    this.burst(e.x, e.y - e.h / 2, "#ffcf8a", 8);
    this.shake(heavy ? 6 : 3);
    this.hitstop(heavy ? 0.09 : 0.055);
    G.Sound.play("hit");
  };

  p.hitArea = function (x, y, w, h, dmg, dir, heavy) {
    var box = { x: x, y: y, w: w, h: h }, any = false;
    this.foes.forEach(function (e) {
      if (!e.dead && P.overlap(e.x - e.w / 2, e.y - e.h, e.w, e.h, box)) { this.hitFoe(e, dmg, dir, heavy === true); any = true; }
    }, this);
    if (this.duel && W.Duel.hit(this, box, dmg, dir, heavy === true)) any = true;
    return W.Mechs.strike(this, box, heavy === true) || any;
  };

  // 减速和定身归房主管，客机只是先把效果画出来
  p.chillFoe = function (e, t, root) {
    if (this.netGuest) {
      e.freeze = t;
      W.Net.send({ t: "chill", id: e.netId, c: t, root: root || 0 });
      return;
    }
    e.chillT = Math.max(e.chillT || 0, t);
    if (root && !e.isBoss && !e.dead) { e.windup = 0; e.vx = 0; e.state = "recover"; e.timer = root; }
  };

  p.quake = function (x, y, r, dmg) {
    this.hitArea(x - r, y - 90, r * 2, 100, dmg, this.player.flip);
    this.burst(x, y, "#ffb04a", 30);
    this.shake(9);
  };

  // 举盾时朝哪边：正在出招的敌人最优先，其次飞来的弹道，再次最近的敌人
  p.threatDir = function (pl) {
    var best = 0, bestD = 1e9;
    for (var i = 0; i < this.foes.length; i++) {
      var e = this.foes[i], d = Math.abs(e.x - pl.x);
      if (e.dead || e.active === false || d > 340 || Math.abs(e.y - pl.y) > 160) continue;
      if (e.state === "act" && e.atkDir) return -e.atkDir;
      if (e.state === "wind") d -= 200;
      if (d < bestD) { bestD = d; best = e.x > pl.x ? 1 : -1; }
    }
    for (var k = 0; k < this.shots.length; k++) {
      var s = this.shots[k], sd = Math.abs(s.x - pl.x);
      if (s.owner === "foe" && sd < 260 && (s.x - pl.x) * s.vx < 0 && sd - 100 < bestD) { bestD = sd - 100; best = s.x > pl.x ? 1 : -1; }
    }
    return best;
  };

  p.parryFoe = function (src, atk, dir) {
    src.damage(atk * 1.2, dir, this);
    src.addPoise(src.poiseMax * C.poiseParry);
    // 伤害结算会写自己的硬直，弹反的长硬直要在它之后才算数；破防优先
    if (src.brokenT <= 0) { src.windup = 0; src.state = "recover"; src.timer = W.TUNE.PLAYER.parryStun; src.hurtT = 0.2; src.actHit = null; }
  };

  p.parried = function (src) {
    if (src && !src.dead) {
      if (src.duel) W.Net.send({ t: "dparry" });
      else if (src.remote) W.Net.send({ t: "parry", id: src.netId, atk: this.player.atk, dir: this.player.flip });
      else this.parryFoe(src, this.player.atk, this.player.flip);
    }
    W.Feel.spark(this, this.player.x + this.player.flip * 26, this.player.y - 44, this.player.flip, "#fff3c4");
    W.ReactionArt.play(this, "parry", this.player.x + this.player.flip * 26, this.player.y - 44);
    W.Feel.parry(this, this.player.x + this.player.flip * 26, this.player.y - 44, this.player.flip);
    this.burst(this.player.x + this.player.flip * 26, this.player.y - 44, "#fff3c4", 22);
    this.number(this.player.x, this.player.y - 96, "弹反", "#ffe08a");
    W.Legend.fire(this, this.player, "parry");
    this.hitstop(0.1);
    this.shake(6);
    G.Sound.play("crit");
  };

  p.warnRock = function (x, delay, dmg) { this.rocks.push({ x: x, t: delay, dmg: dmg }); };

  p.onKill = function (e) {
    if (this.coop) W.Net.send({ t: "kill", key: e.key, elite: !!e.elite, souls: e.t.souls });
    this.player.souls += Math.round(e.t.souls * this.player.relicMul("souls"));
    W.Gear.onKill(this, e);
    W.Horde.onKill(this, e);
    W.Loot.killHeal(this);
    W.Exp.gain(this, e);
    W.Rift.onKill(this, e);
    if (e.isBoss && Math.random() < W.TUNE.RIFT.keyChance && this.flags.act2_done) W.Rift.addKey(this, 1);
    if (e.isBoss) W.Tier.onBoss(this);
    W.Roster.note("foes", e.key);
    W.Legend.fire(this, this.player, "kill", { e: e });
    var kh = this.player.tal("killHeal");
    if (kh > 0) this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * kh);
    this.burst(e.x, e.y - e.h / 2, "#7fe0d0", 20);
    G.Sound.play("coin");
    W.Pets.onKill(this);
    W.Quests.event(this, "kill", e.key, 1);
    if (e.elite) W.Quests.event(this, "elite", e.key, 1);
    if (this.run) {
      if (e.isBoss) { this.shake(16); this.hitstop(0.12); this.slowT = 1.2; this.flashA = 0.6; G.Sound.play("boss"); }
      return;
    }
    if (e.elite) this.eliteReward(e);
    if (!e.isBoss) {
      (this.killed[this.room.id] = this.killed[this.room.id] || {})[e.slot] = 1;
      return;
    }
    if (!this.flags[e.key + "_oil"]) { this.flags[e.key + "_oil"] = true; W.Wish.give(this, W.TUNE.WISH.oil.boss); }
    this.flags[e.key + "_dead"] = true;
    if (e.key === "oath") {
      var drop = W.Arms.give(this.player, 1);
      if (drop) { this.toast = "获得武器 " + drop.name + "：" + drop.desc + "（E 切换）"; this.toastT = 6; }
    }
    this.room.rects = this.room.rects.filter(function (r) { return !r.gate; });
    W.BossMoss.down(this);
    this.shake(16);
    this.hitstop(0.12);
    this.slowT = 1.4;
    this.flashA = 0.7;
    G.Sound.play("boss");
    this.say(e.key + "_dead");
    this.writeSave();
  };

  // 每只精英只奖励一次，篝火复活后再杀只给龙魂
  p.eliteReward = function (e) {
    var id = "elite_" + this.room.id + "_" + e.slot;
    if (this.flags[id]) return;
    this.flags[id] = true;
    this.player.bonusPts++;
    this.toast = "击败精英，获得 1 点天赋（到篝火学习）";
    this.toastT = 4;
    this.burst(e.x, e.y - e.h / 2, "#ffd27a", 34);
    G.Sound.play("level");
    this.writeSave();
  };

  p.bossPhase = function (b) {
    if ((b.key === "ashlord" || b.key === "forestking") && !this.run) this.say(b.key + "_rage");
    this.burst(b.x, b.y - b.h / 2, "#ff8a3d", 40);
    this.shake(12);
  };

  p.onDeath = function () {
    var pl = this.player;
    if (this.duel) { W.Duel.lost(this); return; }
    if (this.coop) { W.Net.down(this); return; }
    if (this.run) { W.Run.finish(this, false); return; }
    this.stain = pl.souls > 0 ? { room: this.room.id, x: this.safe.x, y: this.safe.y, souls: pl.souls } : null;
    pl.souls = 0;
    this.mode = "dead"; this.deadT = 0;
    G.Sound.play("death");
    this.writeSave();
  };

  p.respawn = function () {
    this.player.refill();
    this.player.ember = 0;
    this.killed = {};
    this.enter(this.fire.room, this.fire.at);
    this.mode = "play";
    this.writeSave();
  };
  };
})();
