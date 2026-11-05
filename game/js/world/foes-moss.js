/* 第二幕敌人行为。虫群飞行、俯冲；孢囊妖的落点留雾 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, E = W.Enemy.prototype;
  var HOVER_X = 130, HOVER_Y = 120, DIVE_TIME = 0.42, DIVE_K = 3;

  function steer(e, tx, ty, speed, dt) {
    var k = 1 - Math.pow(0.02, dt);
    e.vx = U.lerp(e.vx, U.clamp((tx - e.x) * 3, -speed, speed), k);
    e.vy = U.lerp(e.vy, U.clamp((ty - e.y) * 3, -speed, speed), k);
  }

  E.flyThink = function (dt, g, dx, ad, face, near) {
    var t = this.t, p = this.target;
    this.cd = Math.max(0, this.cd - dt);
    if (this.state === "wind") {
      this.vx *= Math.pow(0.002, dt);
      this.vy *= Math.pow(0.002, dt);
      this.windup -= dt;
      if (this.windup <= 0) { this.windup = 0; this.next.call(this, g); }
      return;
    }
    if (this.state === "act") {
      this.timer -= dt;
      if (this.actHit) this.actHit.call(this, g);
      if (this.timer <= 0) { this.actHit = null; this.state = "recover"; this.timer = 0.7; }
      return;
    }
    if (this.state === "recover") {
      this.timer -= dt;
      steer(this, this.x - face * 80, p.y - HOVER_Y, t.speed, dt);
      if (this.timer <= 0) { this.state = "idle"; this.cd = U.rand(0.3, 0.9); }
      return;
    }
    this.moving = true;
    if (!near) {
      this.patrolT -= dt;
      if (this.patrolT <= 0) { this.patrolT = U.rand(1.2, 3); this.dir = -this.dir; }
      steer(this, this.home + this.dir * 110, this.y + Math.sin(g.time * 2 + this.seed) * 30, t.speed * 0.4, dt);
      return;
    }
    this.dir = face;
    steer(this, p.x - face * HOVER_X, p.y - HOVER_Y, t.speed, dt);
    if (this.cd <= 0 && ad < t.reach) this.attackWind(t.wind, this.dive, face);
  };

  // 朝蓄力结束时玩家的位置冲，闪开就空过去
  E.dive = function (g) {
    var p = g.foeTarget(this), a = Math.atan2(p.y - 30 - this.y, p.x - this.x), v = this.t.speed * DIVE_K;
    this.vx = Math.cos(a) * v;
    this.vy = Math.sin(a) * v;
    this.lungeT = this.lungeMax = DIVE_TIME;
    this.state = "act"; this.timer = DIVE_TIME; this.done = false;
    this.actHit = function (gm) {
      if (this.done) return;
      if (this.strike(gm, this.x - this.w / 2, this.y - this.h, this.w, this.h, this.t.dmg)) this.done = true;
    };
    G.Sound.play("wind");
  };

  E.spit = function (g) {
    var p = g.foeTarget(this), sx = this.x + this.atkDir * 20, sy = this.y - 40, a = Math.atan2(p.y - 30 - sy, p.x - sx), v = 320;
    g.shoot({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 12, dmg: this.t.dmg, owner: "foe", kind: "spore", life: 1.8, src: this, puff: true });
    this.atkAnim = 0.3;
    this.state = "recover"; this.timer = 1.4;
    G.Sound.play("wind");
  };
})();
