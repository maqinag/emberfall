/* 主角：移动手感、闪避、连击、专属动作、技能。绘制交给 rig.js */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var W = (G.World = G.World || {});
  var U = G.U;

  var CLASS = W.TUNE.CLASS, N = W.TUNE.PLAYER, C = W.TUNE.COMBAT;

  function Player(heroId, save) {
    var def = G.HEROES.filter(function (h) { return h.id === heroId; })[0];
    var c = CLASS[heroId];
    this.def = def; this.id = heroId; this.cls = c;
    this.scale = 0.62; this.isPlayer = true; this.noRing = true;
    this.phase = 0; this.flip = 1; this.buffs = []; this.shield = 0;
    this.weapons = (save && save.weapons) || [c.base];
    this.wlevels = (save && save.wlevels) || {};
    this.equip((save && save.equipped) || c.base);
    this.w = 26; this.h = 66;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.level = (save && save.level) || 1;
    this.up = (save && save.up) || { hp: 0, atk: 0, stam: 0 };
    this.souls = (save && save.souls) || 0;
    this.abilities = (save && save.abilities) || {};
    this.talents = (save && save.talents) || [];
    this.bonusPts = (save && save.bonusPts) || 0;
    this.pets = (save && save.pets) || {};
    this.pet = (save && save.pet) || null;
    this.wicks = (save && save.wicks) || 0;
    this.build = (save && save.build) || {};
    W.Skills.load(this, save);
    this.relics = (save && save.relics) || [];
    this.worn = (save && save.worn) || [];
    this.shards = (save && save.shards) || 0;
    this.flasks = this.flaskMax = N.flasks + this.shards;
    this.recalc();
    this.hp = this.maxHp; this.stam = this.maxStam; this.ember = 0;
    this.coyote = 0; this.jumpBuf = 0; this.airJumps = 0;
    this.atkAnim = 0; this.atkAnimMax = N.attackTime; this.swingSide = 0; this.combo = 0; this.comboT = 0;
    this.atkHit = false; this.rollT = 0; this.rollMax = N.dodgeTime; this.rollDirX = 1;
    this.iframe = 0; this.hitFlash = 0; this.stun = 0; this.stamWait = 0;
    this.drink = 0; this.guardT = 0; this.barrier = 0; this.lockT = 0; this.pogo = false;
    this.downed = false; this.air = false;
  }

  Player.prototype.recalc = function () {
    var c = this.cls, u = this.up;
    this.maxHp = Math.round((c.hp + u.hp * N.perLevel.hp) * this.relicMul("hp") * this.tal("hp"));
    this.atk = Math.round((c.atk + u.atk * N.perLevel.atk) * this.relicMul("atk") * this.tal("atk") * W.Build.atkMul(this));
    this.maxStam = (c.stam + u.stam * N.perLevel.stam) * this.tal("stam");
    this.flaskMax = N.flasks + this.shards + this.tal("flasks") + W.Build.flasks(this);
    if (this.flasks > this.flaskMax) this.flasks = this.flaskMax;
  };

  Player.prototype.equip = function (id) {
    this.weaponId = id;
    this.wdef = W.Arms.def(id);
    this.weapon = { base: id };
    this.atkAnim = 0;
    this._combatEcho = null;
    if (this._rig) this._rig.trail = [];
  };

  // 重武器在出手前到命中这段不会被打断
  Player.prototype.armored = function () {
    if (!this.wdef.armor || this.atkAnim <= 0) return false;
    return 1 - this.atkAnim / this.atkAnimMax < G.ATTACK_TIMING[this.wdef.style].hit;
  };

  Player.prototype.tal = function (key) { return W.Talents.value(this, key); };

  // 属性上限变化时保持血量比例，不白送也不白扣
  Player.prototype.recalcKeepRatio = function () {
    var r = this.hp / this.maxHp;
    this.recalc();
    this.hp = Math.round(this.maxHp * r);
    this.stam = Math.min(this.stam, this.maxStam);
  };

  // 本次出手的基础伤害：残血之怒和反击都算在这里
  Player.prototype.power = function () {
    var v = this.atk * W.Arms.levelMul(this);
    if (this.hp < this.maxHp * 0.35) v *= this.tal("wrath");
    if (this.riposteT > 0) v *= 1 + this.tal("riposte");
    if (this.cryT > 0) v *= W.TUNE.SKILL_RULES.cry;
    if (this.markT > 0) v *= W.TUNE.SKILL_RULES.mark;
    if (this.streakOn) v *= 1.4;
    return v;
  };

  Player.prototype.skillCost = function () { return W.Skills.cost(this, 0); };

  Player.prototype.maxAir = function () { return this.abilities.djump ? 1 + this.tal("airJump") : 0; };

  // 佩戴中的遗物倍率连乘，没有该属性时为 1
  Player.prototype.relicMul = function (key) {
    var m = 1;
    for (var i = 0; i < (this.worn || []).length; i++) m *= W.TUNE.RELICS[this.worn[i]][key] || 1;
    // 挑战里的祝福和遗物同一套字段
    for (var k = 0; k < (this.boons || []).length; k++) m *= this.boons[k][key] || 1;
    return m;
  };

  Player.prototype.place = function (x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.rollT = 0; this.atkAnim = 0;
    this._combatEcho = null;
    if (this._rig) this._rig.trail = [];
  };

  Player.prototype.refill = function () {
    this.hp = this.maxHp; this.stam = this.maxStam; this.flasks = this.flaskMax;
    this.downed = false; this.iframe = 0; this.stun = 0; this.undyingUsed = false;
  };

  Player.prototype.spend = function (n) {
    if (this.stam <= 0) return false;
    this.stam = Math.max(0, this.stam - n);
    this.stamWait = N.staminaDelay;
    return true;
  };

  Player.prototype.busy = function () { return this.stun > 0 || this.drink > 0 || this.execT > 0; };

  Player.prototype.update = function (dt, g) {
    var inp = g.input, room = g.room;
    this.iframe = Math.max(0, this.iframe - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 3);
    this.stun = Math.max(0, this.stun - dt);
    this.comboT = Math.max(0, this.comboT - dt);
    this.lockT = Math.max(0, this.lockT - dt);
    this.barrier = Math.max(0, this.barrier - dt);
    this.riposteT = Math.max(0, (this.riposteT || 0) - dt);
    this.webT = Math.max(0, (this.webT || 0) - dt);
    this.cryT = Math.max(0, (this.cryT || 0) - dt);
    this.markT = Math.max(0, (this.markT || 0) - dt);
    this.stamWait = Math.max(0, this.stamWait - dt);
    if (this.stamWait === 0) this.stam = Math.min(this.maxStam, this.stam + N.staminaRegen * dt);
    if (this.downed) { this.later.length = 0; this.vx *= 0.9; this.vy += N.gravity * dt; W.Physics.move(this, room, dt); return; }
    W.Skills.tick(this, dt);

    if (this.drink > 0) {
      this.drink -= dt;
      if (this.drink <= 0) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * (N.flaskHeal + this.tal("heal")));
        g.burst(this.x, this.y - 40, "#ffd98a", 16);
        G.Sound.play("heal");
      }
    }

    var dirIn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    var attacking = this.atkAnim > 0;

    if (this.rollT > 0) {
      this.rollT -= dt;
      this.vx = this.rollDirX * N.dodgeSpeed * (0.45 + 0.55 * this.rollT / N.dodgeTime);
    } else if (this.stun > 0) {
      this.vx *= Math.pow(0.002, dt);
    } else {
      var slow = this.drink > 0 ? 0.35 : this.guardT > 0 ? 0.25 : attacking && this.onGround ? this.wdef.slow : this.chargeT > 0 ? 0.35 : 1;
      var target = dirIn * N.run * this.tal("run") * slow * (this.webT > 0 ? 0.55 : 1);
      var rate = this.onGround ? N.groundAccel : N.airAccel;
      var dv = target - this.vx;
      this.vx += U.clamp(dv, -rate * dt, rate * dt);
      // 举盾时后退不转身，盾始终朝着敌人
      if (dirIn && !attacking && this.lockT <= 0 && !this.guard) this.flip = dirIn;
    }

    // 跳跃：土狼时间 + 预输入，松手截断跳高
    this.coyote = this.onGround ? 0.1 : Math.max(0, this.coyote - dt);
    if (inp.jumpPress) this.jumpBuf = 0.13;
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.onGround) this.airJumps = this.maxAir();
    if (this.jumpBuf > 0 && !this.busy() && this.rollT <= 0) {
      if (inp.down && this.onGround && this.onPlat(room)) {
        this.dropping = 0.2;
        this.jumpBuf = 0;
      } else if (this.coyote > 0) {
        this.vy = -N.jump; this.coyote = 0; this.jumpBuf = 0;
        W.Feel.dust(g, this.x, this.y, 5);
        G.Sound.play("click");
      } else if (this.airJumps > 0) {
        this.airJumps--; this.vy = -N.jump2; this.jumpBuf = 0;
        g.burst(this.x, this.y, "#ff9a52", 12);
        G.Sound.play("wind");
      }
    }
    if (this.dropping) this.dropping = Math.max(0, this.dropping - dt) || false;

    // 上升、顶点、下落用不同重力：起跳有力，顶点有滞空，落下不飘；松手就是小跳
    var gv = N.gravity;
    if (this.vy > 90) gv *= N.fallGravity;
    else if (this.vy > -90) gv *= N.apexGravity;
    else if (!inp.jump) gv *= N.cutGravity;
    this.vy = Math.min(N.fallMax, this.vy + gv * dt);
    var fallV = this.vy, wasAir = this.air;
    W.Physics.move(this, room, dt);
    this.air = !this.onGround;
    // 落地缓冲：下落越快蹲得越深；跑动时脚下扬灰
    this.landT = Math.max(0, (this.landT || 0) - dt * 5);
    if (wasAir && this.onGround && fallV > 260) {
      this.landT = Math.min(1, fallV / 800);
      W.Feel.dust(g, this.x, this.y, 8);
      G.Sound.play("click");
    }
    this.dustT = (this.dustT || 0) - dt;
    if (this.onGround && Math.abs(this.vx) > 200 && this.dustT <= 0) {
      this.dustT = 0.15;
      W.Feel.dust(g, this.x, this.y, 1, -Math.sign(this.vx));
    }

    // 输入缓冲：动作还没结束时按的键先记着，能出手的第一帧就出
    this.atkBuf = inp.attackPress ? N.attackBuffer : Math.max(0, (this.atkBuf || 0) - dt);
    this.dodgeBuf = inp.dodgePress ? N.dodgeBuffer : Math.max(0, (this.dodgeBuf || 0) - dt);
    var chain = !attacking || 1 - this.atkAnim / this.atkAnimMax >= (this.wdef.chain || N.chainAt);

    if (!this.busy() && this.rollT <= 0) {
      if (this.dodgeBuf > 0 && this.stam > 0) {
        this.dodgeBuf = 0;
        this.spend(N.dodgeCost * this.relicMul("dodge") * this.tal("dodge"));
        W.Feel.dust(g, this.x, this.y, 6, -(dirIn || this.flip));
        this.rollT = this.rollMax = N.dodgeTime;
        this.rollDirX = dirIn || this.flip;
        this.flip = this.rollDirX;
        this.iframe = Math.max(this.iframe, N.dodgeIframe + this.tal("iframe"));
        this.atkAnim = 0; this.guardT = 0;
        G.Sound.play("wind");
      } else if (this.atkBuf > 0 && chain && g.executable(this)) {
        this.atkBuf = 0;
        this.execute(g, g.executable(this));
      } else if (this.atkBuf > 0 && chain && this.stam > 0 && !(this.id === "vanguard" && inp.special)) {
        this.atkBuf = 0;
        this.startAttack(g, inp);
      } else if (inp.specialPress) {
        this.special(g);
      } else if (inp.skillPress && W.Skills.ready(this, 0)) {
        W.Skills.cast(this, g, 0);
      } else if (inp.skill2Press && W.Skills.ready(this, 1)) {
        W.Skills.cast(this, g, 1);
      } else if (inp.swapPress && !attacking && W.Arms.cycle(this)) {
        g.toast = "切换为 " + this.wdef.name;
        g.toastT = 1.5;
        G.Sound.play("click");
      } else if (inp.flaskPress && this.flasks > 0 && this.hp < this.maxHp) {
        this.flasks--; this.drink = N.flaskTime * this.tal("drink");
      }
    }
    if (this.id === "vanguard") {
      if (inp.specialPress) this.perfectT = N.parryWindow + this.tal("parry");
      this.perfectT = Math.max(0, (this.perfectT || 0) - dt);
      if (inp.special && this.rollT <= 0 && this.stun <= 0) {
        // 举盾优先级最高：挥刀中按下也立刻举盾，不等这一刀结束
        if (this.atkAnim > 0) { this.atkAnim = 0; attacking = false; }
        this.guardT += dt;
        var threat = g.threatDir(this);
        if (threat) this.flip = threat;
      } else {
        this.guardT = 0;
      }
    }
    this.guard = this.guardT > 0;

    // 处决：定身无敌，到点结算
    if (this.execT > 0) {
      this.execT -= dt;
      this.vx = 0;
      if (this.execTarget && this.execT < 0.2) { g.executeHit(this, this.execTarget); this.execTarget = null; }
    }

    // 蓄力：挥刀结束后继续按住攻击，松手打出重击
    var holdOk = inp.attack && this.atkAnim <= 0 && !this.busy() && this.rollT <= 0 && !this.guard && this.stam > 0;
    if (holdOk) {
      this.holdT = (this.holdT || 0) + dt;
      if (this.holdT > 0.12) {
        var was = this.chargeT || 0, full = C.chargeMin * this.tal("chargeTime");
        this.chargeT = Math.min(full + 0.1, was + dt);
        if (was < full && this.chargeT >= full) { g.burst(this.x, this.y - 40, "#ffd98a", 14); G.Sound.play("charge"); }
      }
    } else {
      if (this.chargeT >= C.chargeMin * this.tal("chargeTime") && !inp.attack && !this.busy() && this.rollT <= 0) this.startAttack(g, inp, true);
      this.chargeT = 0;
      this.holdT = 0;
    }

    if (this.atkAnim > 0) this.tickAttack(dt, g);
  };

  Player.prototype.onPlat = function (room) {
    for (var i = 0; i < room.platRects.length; i++) {
      var r = room.platRects[i];
      if (Math.abs(this.y - r.y) < 2 && this.x > r.x && this.x < r.x + r.w) return true;
    }
    return false;
  };

  Player.prototype.execute = function (g, e) {
    this.flip = e.x > this.x ? 1 : -1;
    this.execT = 0.42;
    this.execTarget = e;
    this.iframe = Math.max(this.iframe, 0.9);
    this.combo = 2;
    this.swingSide = 0;
    this.atkAnim = this.atkAnimMax = 0.42;
    this.atkHit = true;
    this.chargeT = 0;
    G.Sound.play("charge");
  };

  Player.prototype.startAttack = function (g, inp, charged) {
    var w = this.wdef;
    this.charged = !!charged;
    this.streakOn = this.tal("streak") > 0 && (this.streakN || 0) >= 3;
    if (this.streakOn) this.streakN = 0;
    this.spend(N.attackCost * w.stam * (charged ? 2 : 1));
    this.combo = this.comboT > 0 ? (this.combo + 1) % 3 : 0;
    this.comboT = 0.62;
    this.swingSide = this.combo % 2;
    this.atkAnim = this.atkAnimMax = w.time + (!w.ranged && this.combo === 2 ? 0.06 : 0);
    this.atkHit = false;
    this.pogo = !w.ranged && !this.onGround && inp.down;
    if (charged) {
      // 蓄力时已经举起来了，跳过前摇直接挥下
      this.combo = 2;
      this.swingSide = 0;
      this.atkAnim = this.atkAnimMax * (1 - G.ATTACK_TIMING[w.style].wind);
    }
    var d = inp.right ? 1 : inp.left ? -1 : 0;
    if (d) this.flip = d;
    this.lockT = 0.2;
    G.Sound.play(w.ranged ? (w.ranged === "arrow" ? "arrow" : w.ranged === "ice" ? "ice" : "fire") : w.heavy || this.combo === 2 ? "heavy" : "melee");
  };

  Player.prototype.tickAttack = function (dt, g) {
    this.atkAnim = Math.max(0, this.atkAnim - dt);
    var p = 1 - this.atkAnim / this.atkAnimMax;
    // 判定落在挥刀画面的中段，看到砍中和伤害同一时刻
    var w = this.wdef, tm = G.ATTACK_TIMING[w.style];
    var hitAt = (tm.wind + tm.hit) / 2;
    if (this.pogo && !this.atkHit) {
      if (g.hitArea(this.x - 34, this.y - 14, 68, 74, this.power(), 0, "hero")) {
        this.atkHit = true;
        this.vy = -520;
        this.iframe = Math.max(this.iframe, 0.18);
        this.airJumps = this.maxAir();
      }
      return;
    }
    if (this.atkHit || p < hitAt) return;
    this.atkHit = true;
    var dir = this.flip;
    if (w.ranged) {
      var pw = this.power() * w.atk * (this.charged ? C.chargeMul * this.tal("chargeDmg") : 1);
      this.markT = 0;
      if (w.ranged !== "arrow" && this.ember > 60) pw *= this.tal("overload");
      if (w.ranged === "arrow") {
        this.shotN = (this.shotN || 0) + 1;
        if (this.tal("volley") && this.shotN % 3 === 0) g.shoot({ x: this.x + dir * 30, y: this.y - 42, vx: dir * 900, vy: 0, r: 7, dmg: pw, owner: "hero", kind: "arrow", life: 1 });
        g.shoot({ x: this.x + dir * 30, y: this.y - 26, vx: dir * 900, vy: 0, r: this.charged ? 11 : 7, dmg: pw, owner: "hero", kind: "arrow", life: 1, pierce: this.charged || this.tal("pierce") > 0, heavy: this.charged });
      } else {
        g.shoot({
          x: this.x + dir * 34, y: this.y - 26, vx: dir * (w.ranged === "ice" ? 680 : 560), vy: 0, r: 12, dmg: pw, owner: "hero", kind: w.ranged, life: 1.1,
          blast: this.tal("orbBlast") || (this.charged ? 90 : 0), blastMul: 0.5, chill: w.chill || this.tal("orbChill"), heavy: this.charged
        });
      }
      return;
    }
    var mul = w.atk * (this.combo === 2 ? w.combo + this.tal("finisher") : 1);
    var reach = w.reach;
    if (this.charged) { mul = w.atk * C.chargeMul * this.tal("chargeDmg"); reach *= C.chargeReach; }
    if (!this.onGround) this.vx += dir * 60;
    else this.vx = dir * (w.step || 200);
    var look = { style: w.style, hero: this.id, reach: Math.max(20, reach - 26) };
    if (w.style === "pierce" || w.style === "flurry") W.Feel.thrust(g, this.x + dir * 30, this.y - 40, dir, Math.max(20, reach - 30), look);
    else W.Feel.slash(g, this.x + dir * 26, this.y - 40, dir, w.heavy || this.charged ? 2 : this.combo, look);
    var tall = w.tall, top = this.y - 44 - tall / 2;
    if (tall >= 76) top = this.y - tall;
    g.hitArea(dir > 0 ? this.x - 8 : this.x - reach, top, reach + 8, tall, this.power() * mul, dir, !!w.heavy || this.charged || this.combo === 2 || this.riposteT > 0);
    this.riposteT = 0;
    this.markT = 0;
  };

  Player.prototype.special = function (g) {
    if (this.id === "ranger" && this.stam > 0) {
      this.spend(18);
      this.vx = -this.flip * 420;
      this.vy = this.onGround ? -180 : this.vy;
      this.iframe = Math.max(this.iframe, 0.2);
      if (this.wdef.ranged) {
        g.shoot({ x: this.x, y: this.y - 26, vx: this.flip * 900, vy: 0, r: 7, dmg: this.atk * 0.8, owner: "hero", kind: "arrow", life: 1 });
        G.Sound.play("arrow");
      }
    } else if (this.id === "mage" && this.stam > 0) {
      this.spend(26);
      this.barrier = 0.65 + this.tal("barrier");
      G.Sound.play("shield");
    }
  };

  Player.prototype.skill = function (g) { W.Skills.cast(this, g, 0); };

  // 返回实际结算：格挡、弹反、护罩都在这里
  Player.prototype.takeHit = function (dmg, fromX, g, src) {
    if (this.iframe > 0 || this.downed) return;
    if (W.Pets.shield(this, g)) return;
    // 敌人出招时按招式方向算，扑过身也算正面；其余按相对位置
    var dir = src && src.state === "act" && src.atkDir ? src.atkDir : fromX < this.x ? 1 : -1;
    var unblock = !!(src && src.unblock);
    if (this.barrier > 0 && !unblock) { this.barrier = 0; this.iframe = 0.4; this.ember = Math.min(100, this.ember + this.tal("barrierEmber")); g.burst(this.x, this.y - 40, "#c79bff", 18); G.Sound.play("guard"); return; }
    if (this.guard && dir === -this.flip && !unblock) {
      if (this.perfectT > 0) {
        this.iframe = 0.3; this.ember = Math.min(100, this.ember + 25);
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.tal("parryHeal"));
        if (this.tal("riposte") > 0) this.riposteT = 3;
        g.parried(src, this);
        return;
      }
      this.spend(dmg * N.guardStamina * this.tal("guardCost"));
      if (this.tal("thorns") && src && src.damage) g.hitFoe(src, dmg * this.tal("thorns"), this.flip, false);
      dmg *= N.guardReduce * this.tal("guard") * this.wdef.guard;
      this.vx = dir * 120;
      W.Feel.spark(g, this.x + this.flip * 24, this.y - 42, this.flip, "#e8ecf1");
      g.shake(3);
      G.Sound.play("guard");
    } else if (this.armored()) {
      dmg *= 0.7;
      this.hitFlash = 0.3;
      g.shake(4);
      G.Sound.play("hit");
    } else {
      this.stun = 0.28; this.vx = dir * 300; this.vy = -240; this.chargeT = 0;
      this.atkAnim = 0; this.drink = 0;
      this.hitFlash = 0.5;
      g.shake(7); g.hitstop(0.05);
      G.Sound.play("hit");
    }
    // 决斗的血量和伤害是统一的，减伤和保命天赋不算
    var fair = !!(src && src.duel);
    if (!fair) dmg *= this.tal("taken") * (this.ember >= 100 ? this.tal("emberArmor") : 1);
    this.hp -= dmg;
    this.iframe = N.hurtIframe;
    g.number(this.x, this.y - 80, Math.round(dmg), "#ff7a6a");
    if (this.hp <= 0 && !fair && this.tal("undying") && !this.undyingUsed) {
      this.undyingUsed = true;
      this.hp = 1;
      this.iframe = 1.2;
      g.number(this.x, this.y - 104, "不屈", "#ffd98a");
      g.burst(this.x, this.y - 40, "#ffd98a", 26);
      return;
    }
    if (this.hp <= 0) { this.hp = 0; this.downed = true; g.onDeath(); }
  };

  G.World.Player = Player;
  G.World.CLASS = CLASS;
})();
