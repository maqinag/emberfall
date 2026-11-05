/* 敌人 AI：所有攻击先蓄力给预警。字段名对齐 Art.drawMonster / puppet.js 的约定 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var W = (G.World = G.World || {});
  var U = G.U;
  var GRAV = W.TUNE.PLAYER.gravity;

  var TYPES = W.TUNE.FOES, BOSS = W.TUNE.BOSSES, C = W.TUNE.COMBAT;

  function Enemy(id, x, y, isBoss, elite) {
    var t = isBoss ? BOSS[id] : TYPES[id];
    if (elite) {
      var E = W.TUNE.ELITE;
      t = Object.assign({}, t, { hp: t.hp * E.hp, dmg: t.dmg * E.dmg, souls: t.souls * E.souls, w: t.w * 1.15, h: t.h * 1.15, poise: 1 });
    }
    var monsterId = t.def || id;
    this.key = id; this.t = t;
    this.def = G.MONSTERS[monsterId] || G.BOSSES[monsterId];
    this.boss = !!isBoss;
    this.isBoss = !!isBoss; this.name = t.name;
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.w = t.w; this.h = t.h;
    this.maxHp = this.hp = t.hp;
    this.depthScale = isBoss ? t.scale : (t.scale || 0.56) * (elite ? W.TUNE.ELITE.size : 1);
    this.seed = U.randInt(0, 99999);
    this.home = x; this.dir = U.chance(0.5) ? 1 : -1; this.patrolT = U.rand(1, 3);
    this.state = "idle"; this.timer = 0; this.cd = U.rand(0.3, 1);
    this.windup = 0; this.windupMax = 0.5; this.lungeT = 0; this.lungeMax = 0.18; this.lungeDir = 1; this.atkDir = 1;
    this.hurtT = 0; this.hurtDir = 1; this.deathT = 0; this.deathMax = isBoss ? 1.4 : 0.55; this.deathDir = 1;
    this.hitFlash = 0; this.atkAnim = 0; this.freeze = 0; this.elite = !!elite; this.dead = false;
    this.moving = false; this.target = null; this.poiseV = 0; this.poiseMax = t.poiseMax || t.hp * C.poiseRatio; this.poiseT = 0; this.brokenT = 0; this.unblock = false; this.phase2 = false; this.queue = [];
    this.active = !isBoss;
  }

  Enemy.prototype.isAlive = function () { return !this.dead; };

  Enemy.prototype.damage = function (dmg, dir, g, heavy, ranged) {
    if (this.dead) return;
    if (g.netGuest) { W.Net.foeHit(g, this, dmg, dir, heavy); return; } // 血量归房主管
    dmg = W.Affix.hurt(this, dmg * W.Status.mul(this), g, ranged);
    this.hp -= dmg;
    this.hitFlash = 0.18;
    g.number(this.x, this.y - this.h - 12, Math.round(dmg), "#ffe08a");
    if (!this.t.poise && !this.isBoss) {
      this.hurtT = 0.22; this.hurtDir = dir || 1;
      this.vx = (dir || 0) * 300;
      if (this.onGround) this.vy = -90;
      this.windup = 0; this.state = "recover"; this.timer = 0.3;
    }
    if (this.hp <= 0) {
      this.hp = 0; this.dead = true; this.deathT = this.deathMax;
      this.deathDir = dir || 1; this.windup = 0;
      g.onKill(this);
      W.Affix.died(this, g);
      return;
    }
    this.addPoise(dmg * (heavy ? C.poiseHeavy : 1) * (this.isBoss ? C.bossPoise : 1) * g.player.relicMul("poise") * g.player.tal("poise"));
  };

  // 架势打满就跪地，留出处决的窗口。小怪几刀就死，不走这套
  Enemy.prototype.addPoise = function (v) {
    if (this.dead || this.brokenT > 0 || (!this.t.poise && !this.isBoss)) return;
    this.poiseV += v;
    this.poiseT = C.poiseDelay;
    if (this.poiseV >= this.poiseMax) {
      this.poiseV = this.poiseMax;
      this.brokenT = C.brokenTime;
      this.state = "broken"; this.windup = 0; this.actHit = null; this.queue = []; this.unblock = false;
      this.vx = 0;
    }
  };

  // 出招前的决定：蓄力时长浮动、是否不可格挡、是否假动作
  Enemy.prototype.attackWind = function (time, next, face, unblock) {
    var smart = this.elite || this.isBoss;
    if (smart) time *= U.rand(0.85, 1.35);
    var rate = unblock === undefined ? (this.t.unblock || 0) + (this.elite ? C.unblockElite : 0) : unblock;
    this.startWind(time, smart && Math.random() < C.feint ? this.feintEnd : next, face);
    this.unblock = this.next !== this.feintEnd && Math.random() < rate;
  };

  // 假动作：蓄满了却不出手，贪刀或提前闪避的人会吃亏
  Enemy.prototype.feintEnd = function () {
    this.queue = [];
    this.state = "recover";
    this.timer = 0.22;
    this.cd = 0;
  };

  Enemy.prototype.startWind = function (time, next, face) {
    this.state = "wind"; this.windup = this.windupMax = time; this.next = next; this.lastAtk = next;
    this.atkDir = face; this.lungeDir = face;
  };

  // 单次攻击判定框，打中一次就收手
  Enemy.prototype.strike = function (g, x, y, w, h, dmg) {
    var box = { x: x, y: y, w: w, h: h }, landed = false;
    g.allies().forEach(function (p) {
      // 队友画面比实际晚一点，判定用收到的最新位置
      var px = p.tx === undefined ? p.x : p.tx, py = p.ty === undefined ? p.y : p.ty;
      if (p.downed || !W.Physics.overlap(px - p.w / 2, py - p.h, p.w, p.h, box)) return;
      var was = p.hp;
      p.takeHit(dmg, this.x, g, this);
      if (p.hp !== was) { landed = true; W.Affix.landed(this, was - p.hp); }
    }, this);
    return landed;
  };

  Enemy.prototype.update = function (dt, g) {
    if (this.remote) { W.Net.foeTick(this, dt); return; }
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
    W.Status.tick(this, dt, g);
    if (this.dead) return;
    // 减速：行动节奏和移动一起变慢
    this.chillT = Math.max(0, (this.chillT || 0) - dt);
    this.freeze = this.chillT > 0 ? this.chillT : 0;
    var slow = (this.chillT > 0 ? 0.55 : 1) * W.Tactics.tick(this, dt);
    var p = g.foeTarget(this);
    this.target = p;
    var dx = p.x - this.x, ad = Math.abs(dx), face = dx >= 0 ? 1 : -1;
    var near = (this.hunt || (ad < this.t.aggro && Math.abs(p.y - this.y) < 200)) && !p.downed;
    if (this.poiseT > 0) this.poiseT -= dt;
    else if (this.poiseV > 0 && this.brokenT <= 0) this.poiseV = Math.max(0, this.poiseV - this.poiseMax * C.poiseDecay * dt);
    if (this.brokenT > 0) {
      this.brokenT -= dt;
      this.moving = false;
      this.vx *= Math.pow(0.001, dt);
      if (this.brokenT <= 0) { this.brokenT = 0; this.poiseV = 0; this.state = "recover"; this.timer = 0.4; }
      this.vy = Math.min(900, this.vy + GRAV * dt);
      W.Physics.move(this, g.room, dt);
      return;
    }
    this.moving = false;

    if (this.isBoss) { if (this.active) this.bossThink(dt * slow, g, dx, ad, face); }
    else if (this.t.ai === "fly") this.flyThink(dt * slow, g, dx, ad, face, near);
    else this.think(dt * slow, g, dx, ad, face, near);
    if (slow < 1 && this.state !== "act") this.vx *= slow;

    if (this.t.ai !== "fly") this.vy = Math.min(900, this.vy + GRAV * dt);
    W.Physics.move(this, g.room, dt);
    if (this.onGround) this.juggled = false;

    // 身体碰撞也算轻伤，逼玩家别贴脸
    g.allies().forEach(function (a) {
      if (!a.downed && W.Physics.overlap(a.x - a.w / 2, a.y - a.h, a.w, a.h, { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h })) {
        a.takeHit(this.t.dmg * 0.4, this.x, g, this);
      }
    }, this);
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
      if (this.timer <= 0) {
        this.actHit = null;
        // 精英连出两招，第二招预警更短
        if (this.elite && !this.didTwo) { this.didTwo = true; this.startWind(t.wind * 0.6, this.lastAtk, face); return; }
        this.didTwo = false;
        this.state = "recover"; this.timer = 0.55;
      }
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
        if (this.cd <= 0 && ad < t.reach && W.Tactics.mayShoot(g, this, dt)) this.startWind(t.wind, t.shot === "spore" ? this.spit : this.throwFire, face);
        return;
      }
      if (this.flankT > 0) { W.Tactics.flank(g, this, dt); return; }
      if (ad <= t.reach && this.cd <= 0) {
        if (!W.Tactics.mayAttack(g, this)) return;
        W.Tactics.rally(g, this);
        if (t.ai === "pounce") this.attackWind(t.wind, this.pounce, face);
        else if (t.ai === "hop") this.attackWind(t.wind, this.hopAttack, face);
        else this.attackWind(t.wind, this.bash, face);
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
      if (this.strike(g, this.x - this.w / 2 - 10, this.y - this.h, this.w + 20, this.h, this.t.dmg)) this.done = true;
    };
  };

  Enemy.prototype.hopAttack = function () {
    this.vx = this.atkDir * 280; this.vy = -520;
    this.lungeT = this.lungeMax = 0.3;
    this.state = "act"; this.timer = 0.55; this.done = false;
    this.actHit = function (g) {
      if (this.done) return;
      if (this.strike(g, this.x - this.w / 2, this.y - this.h, this.w, this.h, this.t.dmg)) this.done = true;
    };
  };

  Enemy.prototype.bash = function (g) {
    this.vx = this.atkDir * 180;
    this.lungeT = this.lungeMax = 0.26;
    this.state = "act"; this.timer = 0.2;
    var hit = this.t.hit || 110, x = this.atkDir > 0 ? this.x : this.x - hit;
    this.strike(g, x, this.y - this.h, hit, this.h, this.t.dmg);
    g.shake(4);
    G.Sound.play("heavy");
    if (this.t.quake) {
      g.shoot({ x: this.x + this.atkDir * 70, y: this.y - 20, vx: this.atkDir * 340, vy: 0, r: 20, dmg: this.t.dmg * 0.6, owner: "foe", kind: "wave", life: 1.6, src: this, ground: true });
      g.shake(8);
    }
  };

  Enemy.prototype.throwFire = function (g) {
    var p = g.foeTarget(this), sx = this.x + this.atkDir * 20, sy = this.y - 44;
    var a = Math.atan2(p.y - 40 - sy, p.x - sx);
    var web = this.t.shot === "web", v = web ? 300 : 360;
    g.shoot({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, dmg: this.t.dmg, owner: "foe", kind: web ? "web" : "fire", life: 2, src: this, web: web });
    this.atkAnim = 0.3;
    this.state = "recover"; this.timer = 1.1;
    G.Sound.play(web ? "wind" : "fire");
  };

  /* ------------------------------ Boss ------------------------------ */

  Enemy.prototype.bossThink = function (dt, g, dx, ad, face) {
    var t = this.t;
    if (!this.phase2 && this.hp < this.maxHp * 0.5) {
      this.phase2 = true;
      g.bossPhase(this);
    }
    var speedK = this.phase2 ? 1.28 : 1, flies = t.ai === "fly";
    this.cd = Math.max(0, this.cd - dt);
    if (flies && this.state !== "act") this.hover(g, dt);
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
      this.game = g;
      (this[this.key + "Pick"] || this.ashPick).call(this, ad, face, speedK);
      return;
    }
    if (!flies) this.vx = face * t.speed * speedK;
    this.moving = true;
  };

  Enemy.prototype.oathPick = function (ad, face, k) {
    if (ad > 300) this.attackWind(0.75 / k, this.charge, face, 1); // 冲锋挡不住，只能闪
    else {
      this.queue = this.phase2 ? [this.swing, this.swing] : [this.swing];
      this.attackWind(0.6 / k, this.swing, face, 0.15);
    }
  };

  Enemy.prototype.ashPick = function (ad, face, k) {
    var r = Math.random();
    if (ad < 230 && r < 0.6) this.attackWind(0.85 / k, this.punch, face, 0.4);
    else if (r < 0.8) this.attackWind(1 / k, this.wave, face, 0);
    else this.attackWind(0.9 / k, this.rocks, face, 0);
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
      if (this.strike(g, this.x - this.w / 2 - 14, this.y - this.h, this.w + 28, this.h, this.t.dmg * 1.1)) this.done = true;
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
    var n = this.phase2 ? 6 : 4, p = g.foeTarget(this);
    this.state = "act"; this.timer = 0.5;
    for (var i = 0; i < n; i++) {
      var x = p.x + (i - (n - 1) / 2) * 150 + U.rand(-30, 30);
      g.warnRock(x, 0.8 + i * 0.1, this.t.dmg * 0.8, this);
    }
    G.Sound.play("charge");
  };

  W.Enemy = Enemy;
})();
