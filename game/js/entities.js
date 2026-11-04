/* 实体：英雄、怪物、投射物 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;

  /* ------------------------------------------------------------------ */
  /* 英雄                                                                */
  /* ------------------------------------------------------------------ */

  function Hero(def, slot) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.cls = def.cls;
    this.x = slot.x;
    this.y = slot.y;
    this.scale = 1.38;
    this.isPlayer = true;
    this.facing = 1;
    this.flip = 1;
    this.aim = 0;
    this.attackCd = 0;
    this.comboStep = 0;
    this.comboTimer = 0;
    this.rollT = 0;
    this.rollCd = 0;
    this.rollDirX = 1;
    this.rollDirY = 0;
    this.rollTrail = 0;
    this.vx = 0;
    this.vy = 0;
    this.dashT = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.dashHits = null;
    this.phase = U.rand(0, Math.PI * 2);
    this.level = 1;
    this.stats = {
      maxHp: def.base.maxHp, atk: def.base.atk, def: def.base.def,
      aspd: def.base.aspd, range: def.base.range, crit: def.base.crit,
      critDmg: def.base.critDmg, regen: def.base.regen, lifesteal: 0, thorns: 0,
      skillPower: 1, dmgPct: 0, dmgTaken: 0, execute: 0, cdr: 0, haste: 0,
      ultGain: 1, ultPower: 1, twin: 0, undying: false
    };
    this.maxHp = def.base.maxHp;
    this.hp = def.base.maxHp;
    this.atkCharge = U.rand(0.25, 0.75);
    this.atkAnim = 0;
    this.atkAnimMax = 0.26;
    this.atkAng = 0;
    this.recoilT = 0;
    this.stepT = 0;
    this.swingSide = 0;
    this.hitFlash = 0;
    this.downed = false;
    this.reviveTimer = 0;
    this.invuln = 0;
    this.shield = 0;
    this.shieldTimer = 0;
    this.buffs = [];
    this.skills = def.skills.map(function (s) {
      return { def: s, cd: 0, maxCd: s.cd, flash: 0 };
    });
    this.target = null;
    this.dmgDealt = 0;
    this.healingDone = 0;
  }

  Hero.prototype.applyStats = function (stats, keepRatio) {
    var ratio = keepRatio ? (this.maxHp > 0 ? this.hp / this.maxHp : 1) : 1;
    this.stats = stats;
    this.maxHp = Math.round(stats.maxHp);
    this.hp = Math.max(1, Math.min(this.maxHp, Math.round(this.maxHp * ratio)));
    if (!keepRatio) this.hp = this.maxHp;
  };

  Hero.prototype.buffPct = function (type) {
    var total = 0;
    for (var i = 0; i < this.buffs.length; i++) {
      if (this.buffs[i].type === type) total += this.buffs[i].pct;
    }
    return total;
  };

  Hero.prototype.addBuff = function (type, pct, dur) {
    for (var i = 0; i < this.buffs.length; i++) {
      if (this.buffs[i].type === type) {
        this.buffs[i].pct = Math.max(this.buffs[i].pct, pct);
        this.buffs[i].t = Math.max(this.buffs[i].t, dur);
        return;
      }
    }
    this.buffs.push({ type: type, pct: pct, t: dur, max: dur });
  };

  Hero.prototype.addShield = function (amount, dur) {
    this.shield = Math.max(this.shield, amount);
    this.shieldTimer = Math.max(this.shieldTimer, dur || 6);
  };

  Hero.prototype.heal = function (amount, game, silent) {
    if (this.downed || amount <= 0) return 0;
    var before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    var healed = this.hp - before;
    this.healingDone += healed;
    if (!silent && healed >= 1 && game) {
      game.fx.text(this.x + U.rand(-8, 8), this.y - 84, "+" + Math.round(healed), "#8fe6a0", { size: 12, life: 0.7 });
    }
    return healed;
  };

  Hero.prototype.applyDamage = function (amount) {
    if (this.downed || this.invuln > 0) return 0;
    var absorbed = Math.min(this.shield, amount);
    this.shield -= absorbed;
    if (this.shield <= 0) { this.shield = 0; this.shieldTimer = 0; }
    var rest = amount - absorbed;
    this.hp -= rest;
    this.hitFlash = 0.18;
    if (this.hp <= 0) {
      this.hp = 0;
      this.down();
    }
    return rest;
  };

  Hero.prototype.down = function () {
    this.downed = true;
    this.atkAnim = 0;
    this.recoilT = 0;
    this.reviveTimer = G.CONFIG.reviveTime;
    this.shield = 0;
    this.buffs = [];
  };

  Hero.prototype.revive = function () {
    this.downed = false;
    this.hp = Math.round(this.maxHp * 0.35);
    this.invuln = 2.2;
    this.reviveTimer = 0;
    this.atkCharge = 0.4;
  };

  Hero.prototype.update = function (dt) {
    if (this.downed) return;
    this.atkAnim = Math.max(0, this.atkAnim - dt);
    this.recoilT = Math.max(0, this.recoilT - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.rollCd = Math.max(0, this.rollCd - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.comboStep = 0;
    if (this.shield > 0) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) this.shield = 0;
    }
    for (var i = this.buffs.length - 1; i >= 0; i--) {
      this.buffs[i].t -= dt;
      if (this.buffs[i].t <= 0) this.buffs.splice(i, 1);
    }
    var haste = this.stats.haste + this.buffPct("haste") + this.buffPct("chill");
    if (haste < -0.6) haste = -0.6;
    var cdr = this.stats.cdr;
    for (var s = 0; s < this.skills.length; s++) {
      this.skills[s].cd = Math.max(0, this.skills[s].cd - dt * (1 + cdr + Math.max(0, haste) * 0.55));
      this.skills[s].flash = Math.max(0, this.skills[s].flash - dt);
    }
    this.heal(this.stats.regen * dt, null, true);
  };

  Hero.prototype.cool = function (skillId) {
    for (var i = 0; i < this.skills.length; i++) {
      if (this.skills[i].def.id === skillId) return this.skills[i];
    }
    return null;
  };

  /* ------------------------------------------------------------------ */
  /* 怪物                                                                */
  /* ------------------------------------------------------------------ */

  function Monster(def, wave, opts) {
    opts = opts || {};
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.wave = wave;
    this.boss = !!opts.boss;
    this.elite = !!opts.elite;
    this.summoned = !!opts.summoned;

    var hpScale = G.Game.hpScale(wave);
    var atkScale = G.Game.atkScale(wave);
    var hpBase = def.hp;
    if (this.boss) hpBase = def.hp * (hpScale / G.Game.hpScale(10)) * 1.18;
    this.maxHp = Math.round(hpBase * (this.boss ? 1 : hpScale) * G.CONFIG.monsterHpMul * (this.elite ? 1.7 : 1) * (this.summoned ? 0.55 : 1));
    this.hp = this.maxHp;
    this.atk = def.atk * (this.boss ? 1 : atkScale) * (this.elite ? 1.3 : 1) * (this.summoned ? 0.6 : 1);
    if (this.boss) this.atk = def.atk * (G.Game.atkScale(wave) / G.Game.atkScale(10)) * 1.05;
    this.defense = def.def * (1 + 0.06 * (wave - 1)) * (this.elite ? 1.2 : 1);
    this.armor = def.armor || 0;
    this.speed = def.speed * G.CONFIG.monsterSpeed * (1 + Math.min(0.22, wave * 0.003));
    this.aspd = def.aspd;
    this.range = def.range;
    this.ranged = !!def.ranged;

    this.x = opts.x != null ? opts.x : G.CONFIG.spawnX + U.rand(0, 70);
    this.y = opts.y != null ? opts.y : U.rand(G.CONFIG.groundTop + 4, G.CONFIG.groundBottom - 4);
    this.yOffset = opts.y != null ? 0 : U.rand(-20, 20);
    this.depthScale = this.boss ? 1 : 0.9 + ((this.y - G.CONFIG.groundTop) / (G.CONFIG.groundBottom - G.CONFIG.groundTop)) * 0.18;
    this.seed = U.randInt(0, 99999);
    this.moving = true;
    this.dashing = 0;
    this.dashCd = U.rand(3.5, 6);
    this.atkTimer = U.rand(0.15, 0.5);
    this.atkAnim = 0;
    this.hitFlash = 0;
    this.hurtT = 0;
    this.hurtDir = 1;
    this.lungeT = 0;
    this.lungeMax = this.boss ? 0.26 : 0.18;
    this.lungeDir = 1;
    this.atkDir = 1;
    this.deathT = 0;
    this.deathMax = this.boss ? 1.1 : 0.5;
    this.deathDir = 1;
    this.freeze = 0;
    this.stun = 0;
    this.windup = 0;
    this.windupMax = 0;
    this.windupTarget = null;
    this.kbx = 0;
    this.chillHit = !!def.onHit;
    this.burn = 0;
    this.burnDps = 0;
    this.target = null;
    this.targetMode = def.id === "wolf" ? "far" : (this.ranged ? "random" : "near");
    this.retarget = U.rand(0.4, 1.2);
    this.dead = false;

    this.dormant = false;
    this.returning = false;
    this.camp = null;
    this.hunter = false;
    this.patrol = null;
    this.powerDepth = null;
    this.homeX = this.x;
    this.homeY = this.y;

    this.healCd = U.rand(2, 4.5);
    this.summonCd = U.rand(4, 7);
    this.quakeCd = U.rand(4.5, 6.5);
    this.enraged = false;
    this.traits = def.traits || [];
    this.xp = def.xp;
    this.gold = def.gold;
  }

  Monster.prototype.applyDamage = function (amount) {
    this.hp -= amount;
    this.hitFlash = 0.16;
    return this.hp <= 0;
  };

  Monster.prototype.isAlive = function () { return !this.dead && this.hp > 0; };

  Monster.prototype.patrolWander = function (dt) {
    var pt = this.patrol;
    this.moving = false;
    this.windup = 0;
    this.windupTarget = null;
    if (pt.pauseT > 0) {
      pt.pauseT -= dt;
      return;
    }
    if (pt.wanderX == null || Math.abs(pt.wanderX - this.x) < 8) {
      pt.wanderX = pt.homeX + U.rand(-pt.range, pt.range);
      pt.pauseT = U.rand(0.6, 2.2);
      return;
    }
    this.moving = true;
    this.x += (pt.wanderX > this.x ? 1 : -1) * this.speed * 0.42 * dt;
    this.y = U.lerp(this.y, pt.homeY, Math.min(1, 2.4 * dt));
  };

  Monster.prototype.update = function (dt, game) {
    if (this.dead) return;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.atkAnim = Math.max(0, this.atkAnim - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.lungeT = Math.max(0, this.lungeT - dt);
    if (this.kbx) {
      this.x += this.kbx * dt;
      this.kbx *= Math.exp(-7 * dt);
      if (Math.abs(this.kbx) < 4) this.kbx = 0;
    }

    if (this.burn > 0) {
      this.burn -= dt;
      this.burnDps = Math.max(0, this.burnDps - dt * 2);
      if (this.burnDps > 0) game.damageMonster(this, this.burnDps * dt, { silent: true, noCrit: true, noFx: true });
      if (this.dead) return;
    }

    if (this.freeze > 0) {
      this.freeze -= dt;
      this.moving = false;
      return;
    }

    if (this.stun > 0) {
      this.stun -= dt;
      this.moving = false;
      this.windup = 0;
      this.windupTarget = null;
      return;
    }

    if (this.dormant) {
      this.moving = false;
      return;
    }

    // 荒路游荡：没被惊动前只在住地附近踱步，靠近才扑上来
    if (this.patrol) {
      var hero = game.player;
      var hdx = hero && !hero.downed ? Math.abs(hero.x - this.x) : 1e9;
      if (!this.patrol.active) {
        if (hdx <= this.patrol.aggro) {
          this.patrol.active = true;
          this.atkTimer = Math.min(this.atkTimer, 0.5);
        } else {
          this.patrolWander(dt);
          return;
        }
      } else if (hdx > this.patrol.leash) {
        this.patrol.active = false;
        this.target = null;
        this.patrolWander(dt);
        return;
      }
    }

    // 脱战回营：不攻击，走回营地后重新潜伏
    if (this.returning) {
      var hx = this.homeX - this.x;
      var hy = this.homeY - this.y;
      if (Math.abs(hx) < 10 && Math.abs(hy) < 12) {
        this.returning = false;
        this.dormant = true;
        this.moving = false;
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.35);
        return;
      }
      this.moving = true;
      this.x += (hx > 0 ? 1 : -1) * this.speed * 1.35 * dt;
      this.y = U.lerp(this.y, this.homeY, Math.min(1, 3 * dt));
      return;
    }

    // 抬手结束：先扑出去，爪子扫到人身上那一帧才结算伤害
    if (this.windup > 0) {
      this.windup -= dt;
      this.moving = false;
      if (this.windup <= 0) {
        var wt = this.windupTarget;
        this.windupTarget = null;
        this.atkTimer = 1 / Math.max(0.2, this.aspd);
        var inReach = wt && !wt.downed && Math.abs(wt.x - this.x) <= this.range + 34;
        if (inReach) {
          this.lungeT = this.lungeMax;
          this.lungeDir = this.atkDir;
          if (game.fx) {
            // 蹬地扬尘：扑出去那一下脚底要有反作用力
            game.fx.burst(this.x, this.y - 2, "#bfae94", this.boss ? 6 : 3, {
              angle: this.lungeDir > 0 ? Math.PI : 0, spread: 0.8,
              speedMin: 16, speedMax: this.boss ? 110 : 60,
              lifeMin: 0.2, lifeMax: 0.45, sizeMin: 1.4, sizeMax: 3,
              gravity: -10, drag: 2.4
            });
          }
          if (this.ranged) {
            // 远程怪后坐一下，弹道从枪口而不是脚下飞出
            this.lungeDir = -this.atkDir;
            game.monsterAttack(this, wt);
          } else {
            var self = this;
            game.after(0.08, function () {
              if (self.dead || !wt || wt.downed) return;
              if (Math.abs(wt.x - self.x) > self.range + 64) return;
              game.monsterAttack(self, wt);
            });
          }
        } else if (game.fx) {
          game.fx.text(this.x, this.y - 62 * (this.def.size / 48), "落空", "#9aa4b2", { size: 10, life: 0.55 });
        }
      }
      return;
    }

    if (this.boss) {
      if (!this.enraged && this.hp / this.maxHp < 0.35) {
        this.enraged = true;
        game.onBossEnrage(this);
      }
      if (this.traits.indexOf("quake") >= 0) {
        this.quakeCd -= dt;
        if (this.quakeCd <= 0) {
          this.quakeCd = U.rand(7, 8.5);
          game.castQuake(this);
        }
      }
      if (this.def.summon && this.summonCd > 0) {
        this.summonCd -= dt;
        if (this.summonCd <= 0 && game.monsters.length < 32) {
          this.summonCd = U.rand(10, 13);
          game.summonFor(this);
        }
      }
    } else if (this.def.summon) {
      this.summonCd -= dt;
      if (this.summonCd <= 0) {
        this.summonCd = U.rand(9, 12);
        game.summonFor(this);
      }
    }

    if (this.def.healer) {
      this.healCd -= dt;
      if (this.healCd <= 0) {
        this.healCd = U.rand(4, 5);
        game.healAllies(this);
      }
    }

    this.retarget -= dt;
    if (!this.target || this.target.downed || this.retarget <= 0) {
      this.target = game.pickMonsterTarget(this);
      this.retarget = U.rand(2.6, 4.6);
    }
    if (!this.target) { this.moving = false; return; }

    var dx = this.target.x - this.x;
    var dist = Math.abs(dx);

    // 冲锋怪：周期性冲向最远的后排
    if (this.def.id === "wolf") {
      // 灰鬃狼会在贴近后短促突进
      if (this.dashing <= 0) {
        this.dashCd -= dt;
        if (this.dashCd <= 0) {
          this.dashCd = U.rand(4.5, 6.5);
          this.dashing = 0.55;
        }
      }
    }

    if (this.dashing > 0) {
      this.dashing -= dt;
      this.moving = true;
      var dir = this.x > this.target.x ? -1 : 1;
      this.x += dir * this.speed * 3.1 * dt;
      this.y = U.lerp(this.y, this.target.y + this.yOffset, 3 * dt);
      return;
    }

    var stopAt = this.range;
    if (dist > stopAt + 1) {
      this.moving = true;
      // 远距离全速行军，接近后收速，避免怪物永远死在冲锋路上
      var march = dist > stopAt + 90 ? 2.6 : 1;
      var spd = this.speed * march;
      this.x += (this.x > this.target.x ? -1 : 1) * spd * dt;
      this.y = U.lerp(this.y, this.target.y + this.yOffset, Math.min(1, 3.2 * dt));
    } else {
      this.moving = false;
      if (!this.arrived) {
        this.arrived = true;
        this.atkTimer = Math.min(this.atkTimer, 0.12);
      }
      this.atkTimer -= dt * (this.enraged ? 1.45 : 1);
      if (this.atkTimer <= 0) {
        this.atkTimer = 1 / Math.max(0.2, this.aspd);
        this.atkDir = this.target.x >= this.x ? 1 : -1;
        if (this.ranged) {
          // 远程也要有抬手：杖尖/枪口先亮，再吐弹
          this.windup = this.boss ? 0.48 : 0.36;
          this.windupMax = this.windup;
          this.windupTarget = this.target;
          if (game.fx) {
            game.fx.telegraph(this.x, this.y - 34 * (this.def.size / 48),
              20 + this.def.size * 0.18, this.windup, "rgba(255,150,90,0.7)");
          }
        } else {
          this.windup = this.boss ? 0.58 : 0.46;
          this.windupMax = this.windup;
          this.windupTarget = this.target;
          if (game.fx) {
            game.fx.telegraph(this.target.x, this.target.y - 4,
              48 + this.def.size * 0.35, this.windup, "rgba(255,96,80,0.85)");
          }
        }
      }
    }
  };

  /* ------------------------------------------------------------------ */
  /* 投射物                                                              */
  /* ------------------------------------------------------------------ */

  function Projectile(opts) {
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.speed = opts.speed || 600;
    this.kind = opts.kind || "orb";
    this.team = opts.team || "hero";
    this.color = opts.color || "#ffffff";
    this.size = opts.size || 10;
    this.radius = opts.radius || 12;
    this.damage = opts.damage || 0;
    this.source = opts.source || null;
    this.target = opts.target || null;
    this.homing = !!opts.homing;
    this.pierce = opts.pierce || 0;
    this.hitSet = {};
    this.splash = opts.splash || 0;
    this.freeze = opts.freeze || 0;
    this.chill = opts.chill || 0;
    this.lifesteal = opts.lifesteal || 0;
    this.angle = Math.atan2(this.vy, this.vx);
    this.life = opts.life || 2.4;
    this.age = 0;
    this.delay = opts.delay || 0;
    this.isRain = !!opts.isRain;
  }

  Projectile.prototype.update = function (dt) {
    this.age += dt;
    if (this.delay > 0) { this.delay -= dt; return true; }
    if (this.homing && this.target && this.target.isAlive && this.target.isAlive()) {
      var tx = this.target.x;
      var ty = this.target.y - 28;
      var desired = Math.atan2(ty - this.y, tx - this.x);
      var cur = Math.atan2(this.vy, this.vx);
      var diff = desired - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      var turn = Math.min(diff, 7 * dt);
      cur += turn;
      this.vx = Math.cos(cur) * this.speed;
      this.vy = Math.sin(cur) * this.speed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle = Math.atan2(this.vy, this.vx);
    this.life -= dt;
    return this.life > 0;
  };

  G.Hero = Hero;
  G.Monster = Monster;
  G.Projectile = Projectile;
})();
