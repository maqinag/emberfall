/* 敌人 AI：所有攻击先蓄力给预警。字段名对齐 Art.drawMonster / puppet.js 的约定 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var W = (G.World = G.World || {});
  var U = G.U;
  var GRAV = W.TUNE.PLAYER.gravity;

  var TYPES = W.TUNE.FOES, BOSS = W.TUNE.BOSSES;

  function Enemy(id, x, y, isBoss) {
    var t = isBoss ? BOSS[id] : TYPES[id];
    var monsterId = isBoss ? t.def : id;
    this.key = id; this.t = t;
    this.def = G.MONSTERS[monsterId] || G.BOSSES[monsterId];
    this.boss = !!isBoss;
    this.isBoss = !!isBoss; this.name = t.name;
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.w = t.w; this.h = t.h;
    this.maxHp = this.hp = t.hp;
    this.depthScale = isBoss ? t.scale : 0.56;
    this.seed = U.randInt(0, 99999);
    this.home = x; this.dir = U.chance(0.5) ? 1 : -1; this.patrolT = U.rand(1, 3);
    this.state = "idle"; this.timer = 0; this.cd = U.rand(0.3, 1);
    this.windup = 0; this.windupMax = 0.5; this.lungeT = 0; this.lungeMax = 0.18; this.lungeDir = 1; this.atkDir = 1;
    this.hurtT = 0; this.hurtDir = 1; this.deathT = 0; this.deathMax = isBoss ? 1.4 : 0.55; this.deathDir = 1;
    this.hitFlash = 0; this.atkAnim = 0; this.freeze = 0; this.elite = false; this.dead = false;
    this.moving = false; this.target = null; this.stagger = 0; this.phase2 = false; this.queue = [];
    this.active = !isBoss;
  }

  Enemy.prototype.isAlive = function () { return !this.dead; };

  Enemy.prototype.damage = function (dmg, dir, g, heavy) {
    if (this.dead) return;
    this.hp -= dmg;
    this.hitFlash = 0.18;
    g.number(this.x, this.y - this.h - 12, Math.round(dmg), "#ffe08a");
    if (!this.t.poise && !this.isBoss) {
      this.hurtT = 0.22; this.hurtDir = dir || 1;
      this.vx = (dir || 0) * 300;
      if (this.onGround) this.vy = -90;
      this.windup = 0; this.state = "recover"; this.timer = 0.3;
    } else {
      this.stagger += dmg * (heavy ? 2.4 : 1); // 重武器破架势
      if (this.stagger > this.maxHp * 0.16) {
        this.stagger = 0; this.hurtT = 0.2; this.hurtDir = dir || 1;
        this.windup = 0; this.state = "recover"; this.timer = 0.7;
      }
    }
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.deathT = this.deathMax;
      this.deathDir = dir || 1; this.windup = 0;
      g.onKill(this);
    }
  };

  Enemy.prototype.startWind = function (time, next, face) {
    this.state = "wind"; this.windup = this.windupMax = time; this.next = next;
    this.atkDir = face; this.lungeDir = face;
  };

  // 单次攻击判定框，打中一次就收手
  Enemy.prototype.strike = function (g, x, y, w, h, dmg) {
    var p = g.player;
    if (W.Physics.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, { x: x, y: y, w: w, h: h })) p.takeHit(dmg, this.x, g, this);
  };

  Enemy.prototype.update = function (dt, g) {
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.lungeT = Math.max(0, this.lungeT - dt);
    this.atkAnim = Math.max(0, this.atkAnim - dt);
    if (this.dead) {
      this.deathT = Math.max(0, this.deathT - dt);
      this.vx *= 0.9;
      this.vy += GRAV * dt;
      W.Physics.move(this, g.room, dt);
      return;
    }
    // 减速：行动节奏和移动一起变慢
    this.chillT = Math.max(0, (this.chillT || 0) - dt);
    this.freeze = this.chillT > 0 ? this.chillT : 0;
    var slow = this.chillT > 0 ? 0.55 : 1;
    var p = g.player;
    this.target = p;
    var dx = p.x - this.x, ad = Math.abs(dx), face = dx >= 0 ? 1 : -1;
    var near = ad < this.t.aggro && Math.abs(p.y - this.y) < 200 && !p.downed;
    this.moving = false;

    if (this.isBoss) { if (this.active) this.bossThink(dt * slow, g, dx, ad, face); }
    else this.think(dt * slow, g, dx, ad, face, near);
    if (slow < 1 && this.state !== "act") this.vx *= slow;

    this.vy = Math.min(900, this.vy + GRAV * dt);
    W.Physics.move(this, g.room, dt);

    // 身体碰撞也算轻伤，逼玩家别贴脸
    if (!p.downed && W.Physics.overlap(p.x - p.w / 2, p.y - p.h, p.w, p.h, { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h })) {
      p.takeHit(this.t.dmg * 0.4, this.x, g, this);
    }
  };

  Enemy.prototype.think = function (dt, g, dx, ad, face, near) {
    var t = this.t, room = g.room;
    this.cd = Math.max(0, this.cd - dt);
    if (this.state === "wind") {
      this.vx *= Math.pow(0.0005, dt);
      this.windup -= dt;
      if (this.windup <= 0) { this.windup = 0; this.next.call(this, g); }
      return;
    }
    if (this.state === "act") {
      this.timer -= dt;
      if (this.actHit) this.actHit.call(this, g);
      if (this.timer <= 0) { this.state = "recover"; this.timer = 0.55; this.actHit = null; }
      return;
    }
    if (this.state === "recover") {
      this.vx *= Math.pow(0.004, dt);
      this.timer -= dt;
      if (this.timer <= 0) { this.state = "idle"; this.cd = U.rand(0.25, 0.8); }
      return;
    }
    if (near) {
      this.dir = face;
      if (t.ai === "ranged") {
        if (ad < 200 && W.Physics.groundAhead(this, room, -face)) { this.vx = -face * t.speed; this.moving = true; } else this.vx = 0;
        if (this.cd <= 0 && ad < t.reach) this.startWind(t.wind, this.throwFire, face);
        return;
      }
      if (ad <= t.reach && this.cd <= 0) {
        if (t.ai === "pounce") this.startWind(t.wind, this.pounce, face);
        else if (t.ai === "hop") this.startWind(t.wind, this.hopAttack, face);
        else this.startWind(t.wind, this.bash, face);
        return;
      }
      if (ad > t.reach * 0.6 && W.Physics.groundAhead(this, room, face)) { this.vx = face * t.speed; this.moving = true; } else this.vx = 0;
      return;
    }
    // 巡逻：走到边或墙就掉头
    this.patrolT -= dt;
    if (this.patrolT <= 0) { this.patrolT = U.rand(1.2, 3); this.dir = -this.dir; }
    if (this.hitWall || !W.Physics.groundAhead(this, room, this.dir)) { this.dir = -this.dir; this.vx = 0; }
    this.vx = this.dir * t.speed * 0.42;
    this.moving = true;
  };

  Enemy.prototype.pounce = function () {
    this.vx = this.atkDir * this.t.speed * 2.5;
    this.vy = -300;
    this.lungeT = this.lungeMax = 0.3;
    this.state = "act"; this.timer = 0.42; this.done = false;
    this.actHit = function (g) {
      if (this.done) return;
      var p = g.player, was = p.hp;
      this.strike(g, this.x - this.w / 2 - 10, this.y - this.h, this.w + 20, this.h, this.t.dmg);
      if (p.hp !== was) this.done = true;
    };
  };

  Enemy.prototype.hopAttack = function () {
    this.vx = this.atkDir * 280; this.vy = -520;
    this.lungeT = this.lungeMax = 0.3;
    this.state = "act"; this.timer = 0.55; this.done = false;
    this.actHit = function (g) {
      if (this.done) return;
      var p = g.player, was = p.hp;
      this.strike(g, this.x - this.w / 2, this.y - this.h, this.w, this.h, this.t.dmg);
      if (p.hp !== was) this.done = true;
    };
  };

  Enemy.prototype.bash = function (g) {
    this.vx = this.atkDir * 180;
    this.lungeT = this.lungeMax = 0.26;
    this.state = "act"; this.timer = 0.2;
    var x = this.atkDir > 0 ? this.x : this.x - 110;
    this.strike(g, x, this.y - this.h, 110, this.h, this.t.dmg);
    g.shake(4);
    G.Sound.play("heavy");
  };

  Enemy.prototype.throwFire = function (g) {
    var p = g.player, sx = this.x + this.atkDir * 20, sy = this.y - 44;
    var a = Math.atan2(p.y - 40 - sy, p.x - sx);
    g.shoot({ x: sx, y: sy, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, r: 10, dmg: this.t.dmg, owner: "foe", kind: "fire", life: 2, src: this });
    this.atkAnim = 0.3;
    this.state = "recover"; this.timer = 1.1;
    G.Sound.play("fire");
  };

  /* ------------------------------ Boss ------------------------------ */

  Enemy.prototype.bossThink = function (dt, g, dx, ad, face) {
    var t = this.t;
    if (!this.phase2 && this.hp < this.maxHp * 0.5) {
      this.phase2 = true;
      g.bossPhase(this);
    }
    var speedK = this.phase2 ? 1.28 : 1;
    this.cd = Math.max(0, this.cd - dt);
    if (this.state === "wind") {
      this.vx *= Math.pow(0.0005, dt);
      this.windup -= dt / speedK * speedK;
      if (this.windup <= 0) { this.windup = 0; this.next.call(this, g); }
      return;
    }
    if (this.state === "act") {
      this.timer -= dt;
      if (this.actHit) this.actHit.call(this, g);
      if (this.timer <= 0) {
        this.actHit = null;
        if (this.queue.length) { this.startWind(0.42 / speedK, this.queue.shift(), face); return; }
        this.state = "recover"; this.timer = 0.9 / speedK;
      }
      return;
    }
    if (this.state === "recover") {
      this.vx *= Math.pow(0.004, dt);
      this.timer -= dt;
      if (this.timer <= 0) { this.state = "idle"; this.cd = 0.2; }
      return;
    }
    if (this.cd <= 0) {
      if (this.key === "oath") this.oathPick(ad, face, speedK);
      else this.ashPick(ad, face, speedK);
      return;
    }
    this.vx = face * t.speed * speedK;
    this.moving = true;
  };

  Enemy.prototype.oathPick = function (ad, face, k) {
    if (ad > 300) this.startWind(0.75 / k, this.charge, face);
    else {
      this.queue = this.phase2 ? [this.swing, this.swing] : [this.swing];
      this.startWind(0.6 / k, this.swing, face);
    }
  };

  Enemy.prototype.ashPick = function (ad, face, k) {
    var r = Math.random();
    if (ad < 230 && r < 0.6) this.startWind(0.85 / k, this.punch, face);
    else if (r < 0.8) this.startWind(1 / k, this.wave, face);
    else this.startWind(0.9 / k, this.rocks, face);
  };

  Enemy.prototype.swing = function (g) {
    var reach = 170;
    this.vx = this.atkDir * 340;
    this.lungeT = this.lungeMax = 0.24;
    this.state = "act"; this.timer = 0.24;
    this.strike(g, this.atkDir > 0 ? this.x : this.x - reach, this.y - this.h, reach, this.h, this.t.dmg);
    g.shake(5);
    G.Sound.play("heavy");
  };

  Enemy.prototype.charge = function () {
    this.vx = this.atkDir * 640;
    this.lungeT = this.lungeMax = 0.6;
    this.state = "act"; this.timer = 0.65; this.done = false;
    this.actHit = function (g) {
      this.vx = this.atkDir * 640;
      if (this.done) return;
      var p = g.player, was = p.hp;
      this.strike(g, this.x - this.w / 2 - 14, this.y - this.h, this.w + 28, this.h, this.t.dmg * 1.1);
      if (p.hp !== was) this.done = true;
    };
  };

  Enemy.prototype.punch = function (g) {
    var reach = 250;
    this.lungeT = this.lungeMax = 0.3;
    this.state = "act"; this.timer = 0.3;
    this.strike(g, this.atkDir > 0 ? this.x : this.x - reach, this.y - this.h, reach, this.h, this.t.dmg);
    g.shake(10);
    g.burst(this.x + this.atkDir * 170, this.y, "#ff8a3d", 22);
    G.Sound.play("heavy");
  };

  Enemy.prototype.wave = function (g) {
    this.lungeT = this.lungeMax = 0.2;
    this.state = "act"; this.timer = 0.3;
    [-1, 1].forEach(function (d) {
      g.shoot({ x: this.x + d * 80, y: this.y - 24, vx: d * 400, vy: 0, r: 24, dmg: this.t.dmg * 0.7, owner: "foe", kind: "wave", life: 2.6, src: this, ground: true });
    }, this);
    g.shake(12);
    G.Sound.play("meteor");
  };

  Enemy.prototype.rocks = function (g) {
    var n = this.phase2 ? 6 : 4, p = g.player;
    this.state = "act"; this.timer = 0.5;
    for (var i = 0; i < n; i++) {
      var x = p.x + (i - (n - 1) / 2) * 150 + U.rand(-30, 30);
      g.warnRock(x, 0.8 + i * 0.1, this.t.dmg * 0.8, this);
    }
    G.Sound.play("charge");
  };

  W.Enemy = Enemy;
})();
