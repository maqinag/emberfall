/* 苔庭首领：三位守根者和林中古王。选招函数名是 key + "Pick"，bossThink 按名字找 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, U = G.U, E = W.Enemy.prototype;
  var FAN = 0.28, HOVER_Y = 170, STAB_GAP = 150;

  function minions(g, key) {
    return g.foes.filter(function (f) { return f.key === key && !f.dead; }).length;
  }

  function call(g, boss, key, x, y) {
    var e = new W.Enemy(key, x, y, false, false);
    e.slot = 400 + g.foes.length;
    e.hunt = true;
    e.summoned = true;
    e.t = Object.assign({}, e.t, { souls: 0 });
    g.foes.push(e);
    g.burst(x, y - 30, "#a8d070", 18);
  }

  function act(e, t) { e.state = "act"; e.timer = t; e.lungeT = e.lungeMax = 0.24; }

  // 飞行首领靠这个回到玩家头顶
  E.hover = function (g, dt) {
    var p = g.foeTarget(this), k = 1 - Math.pow(0.03, dt), v = this.t.speed;
    var tx = p.x + Math.sin(g.time * 0.9) * 220, ty = p.y - HOVER_Y;
    this.vx = U.lerp(this.vx, U.clamp((tx - this.x) * 2, -v, v), k);
    this.vy = U.lerp(this.vy, U.clamp((ty - this.y) * 2, -v, v), k);
  };

  /* 孢母：慢，靠雾和散射压走位 */
  E.sporemotherPick = function (ad, face, k) {
    var r = Math.random();
    if (ad < 220 && r < 0.55) this.attackWind(0.7 / k, this.swing, face, 0.2);
    else if (this.phase2 && r < 0.8) this.attackWind(0.85 / k, this.sporeRing, face, 0);
    else this.attackWind(0.75 / k, this.sporeFan, face, 0);
  };

  E.sporeFan = function (g) {
    var p = g.foeTarget(this), sx = this.x + this.atkDir * 40, sy = this.y - this.h * 0.6;
    var a = Math.atan2(p.y - 30 - sy, p.x - sx), n = this.phase2 ? 5 : 3;
    for (var i = 0; i < n; i++) {
      var b = a + (i - (n - 1) / 2) * FAN;
      g.shoot({ x: sx, y: sy, vx: Math.cos(b) * 340, vy: Math.sin(b) * 340, r: 13, dmg: this.t.dmg * 0.6, owner: "foe", kind: "spore", life: 1.8, src: this, puff: true });
    }
    act(this, 0.4);
    G.Sound.play("wind");
  };

  E.sporeRing = function (g) {
    [-260, -130, 130, 260].forEach(function (d) { W.Moss.puff(g, this.x + d, this.y); }, this);
    this.strike(g, this.x - 170, this.y - this.h, 340, this.h, this.t.dmg * 0.8);
    act(this, 0.4);
    g.shake(8);
    G.Sound.play("heavy");
  };

  /* 老树精：近身重击，离远了就冲；半血叫虫群 */
  E.oldtreePick = function (ad, face, k) {
    var r = Math.random();
    if (this.phase2 && !this.called) { this.called = true; this.attackWind(0.9 / k, this.callBugs, face, 0); return; }
    if (ad > 320) this.attackWind(0.8 / k, this.charge, face, 1);
    else if (this.phase2 && r < 0.3) this.attackWind(0.9 / k, this.rocks, face, 0);
    else if (r < 0.65) {
      this.queue = this.phase2 ? [this.swing] : [];
      this.attackWind(0.7 / k, this.swing, face, 0.15);
    } else this.attackWind(0.85 / k, this.wave, face, 0);
  };

  E.callBugs = function (g) {
    [-1, 1].forEach(function (d) { call(g, this, "swarm", this.x + d * 120, this.y - 120); }, this);
    act(this, 0.5);
    G.Sound.play("charge");
  };

  /* 噬光虫后：飞在头顶，俯冲和扇形电弧。破防时会掉下来，这是输出窗口 */
  E.lightqueenPick = function (ad, face, k) {
    var r = Math.random();
    if (this.phase2 && r < 0.3 && minions(this.game, "swarm") < 2) this.attackWind(0.8 / k, this.callBugs, face, 0);
    else if (r < 0.6) this.attackWind(0.7 / k, this.dive, face, 0.2);
    else this.attackWind(0.65 / k, this.zap, face, 0);
  };

  E.zap = function (g) {
    var p = g.foeTarget(this), a = Math.atan2(p.y - 30 - this.y, p.x - this.x), n = this.phase2 ? 5 : 3;
    for (var i = 0; i < n; i++) {
      var b = a + (i - (n - 1) / 2) * FAN * 0.8;
      g.shoot({ x: this.x, y: this.y - 30, vx: Math.cos(b) * 420, vy: Math.sin(b) * 420, r: 10, dmg: this.t.dmg * 0.55, owner: "foe", kind: "spark", life: 1.6, src: this, web: true });
    }
    act(this, 0.3);
    G.Sound.play("ice");
  };

  /* 林中古王 */
  E.forestkingPick = function (ad, face, k) {
    var r = Math.random();
    this.pickN = (this.pickN || 0) + 1;
    if (this.phase2 && this.pickN % 4 === 0) { this.attackWind(1.1 / k, this.bloom, face, 0); return; }
    if (r < 0.2 && minions(this.game, "treant") < 1) { this.attackWind(1 / k, this.growTreant, face, 0); return; }
    if (ad < 300 && r < 0.65) this.attackWind(1 / k, this.sweep, face, 1);
    else this.attackWind(0.8 / k, this.rootStabs, face, 0);
  };

  // 贴地横扫，挡不住，要跳或闪
  E.sweep = function (g) {
    var reach = W.TUNE.BOSS_MOSS.sweepReach, low = W.TUNE.BOSS_MOSS.sweepHigh;
    this.strike(g, this.atkDir > 0 ? this.x : this.x - reach, this.y - low, reach, low, this.t.dmg);
    act(this, 0.4);
    W.Feel.dust(g, this.x + this.atkDir * 200, this.y, 12);
    g.shake(8);
    G.Sound.play("heavy");
  };

  E.rootStabs = function (g) {
    var p = g.foeTarget(this), n = this.phase2 ? 5 : 3, B = W.TUNE.BOSS_MOSS;
    for (var i = 0; i < n; i++) {
      W.Moss.stab(g, p.x + (i - (n - 1) / 2) * STAB_GAP, B.stabWarn + i * 0.12, this.t.dmg * 0.8, this);
    }
    act(this, 0.5);
    G.Sound.play("charge");
  };

  E.growTreant = function (g) {
    var d = g.player.x > this.x ? -1 : 1;
    call(g, this, "treant", U.clamp(this.x + d * 200, 3 * T, (g.room.w - 3) * T), g.room.floor * T);
    act(this, 0.5);
  };

  E.bloom = function (g) {
    W.Moss.bloom(g);
    act(this, 0.5);
    g.toast = "孢子涌起来了，躲到火边";
    g.toastT = 3;
    G.Sound.play("wind");
  };

  // 首领倒下时，叫来的东西一起散掉
  W.BossMoss = {
    down: function (g) {
      g.foes.forEach(function (f) { if (f.summoned && !f.dead) { f.dead = true; f.deathT = f.deathMax; } });
      W.Moss.unseal(g);
      if (W.Classes.open(g) && !g.player.job && !g.flags.jobs_told) {
        g.flags.jobs_told = true;
        g.toast = "进阶已开放，到篝火选择";
        g.toastT = 6;
      }
    }
  };
})();
