/* 主循环：输入、切房、战斗结算、存档、状态切换 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T, P = W.Physics;
  var SAVE_KEY = "emberfall.rpg.v1";
  var cv = document.getElementById("game");
  var ctx = cv.getContext("2d");
  var K = W.Stage.K;
  cv.width = 1280 * K; cv.height = 720 * K;

  var KEYS = {
    a: "left", arrowleft: "left", d: "right", arrowright: "right", w: "up", arrowup: "up", s: "down", arrowdown: "down",
    " ": "jump", k: "dodge", shift: "dodge", j: "attack", l: "special", q: "skill", r: "flask", f: "interact",
    m: "map", escape: "pause", e: "swap"
  };

  function Game() {
    this.mode = "title"; this.time = 0; this.input = {}; this.cursor = 0; this.portraits = {};
    this.cam = { x: 0, y: 0 }; this.fx = []; this.slowT = 0; this.flashA = 0; this.bannerT = 0; this.foes = []; this.shots = []; this.parts = []; this.nums = []; this.rocks = [];
    this.shakeV = 0; this.stop = 0; this.fadeA = 0; this.areaT = 0; this.toastT = 0;
    this.flags = {}; this.visited = {}; this.killed = {}; this.save = this.readSave();
    this.titleItems = this.save ? ["继续", "新的旅程"] : ["新的旅程"];
  }
  var p = Game.prototype;

  p.readSave = function () {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
  };

  p.writeSave = function () {
    var pl = this.player;
    this.save = {
      hero: pl.id, fire: this.fire, souls: pl.souls, level: pl.level, up: pl.up, abilities: pl.abilities,
      relics: pl.relics, worn: pl.worn, shards: pl.shards, talents: pl.talents,
      weapons: pl.weapons, wlevels: pl.wlevels, equipped: pl.weaponId,
      flags: this.flags, visited: this.visited, stain: this.stain || null
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {
      if (window.console) console.warn("[save] 写入失败", e);
    }
  };

  p.newGame = function (heroId) {
    this.player = new W.Player(heroId);
    this.flags = {}; this.visited = {}; this.killed = {}; this.stain = null;
    this.fire = { room: W.START.room, at: W.START.at };
    this.mode = "intro"; this.introT = 0;
  };

  p.loadGame = function () {
    var s = this.save;
    this.player = new W.Player(s.hero, s);
    this.flags = s.flags || {}; this.visited = s.visited || {}; this.stain = s.stain; this.fire = s.fire;
    this.killed = {};
    this.enter(this.fire.room, this.fire.at);
    this.mode = "play";
  };

  p.enter = function (id, at) {
    var room = W.ROOMS[id];
    P.compile(room, T);
    W.Stage.prepare(room);
    this.room = room;
    this.player.place(at[0] * T + T / 2, at[1] * T);
    this.safe = { x: this.player.x, y: this.player.y };
    this.foes = []; this.shots = []; this.rocks = []; this.boss = null; this.gate = null;
    var killed = this.killed[id] || {};
    room.foes.forEach(function (f, i) {
      if (!killed[i]) {
        var e = new W.Enemy(f[0], f[1] * T, f[2] * T, false);
        e.slot = i;
        this.foes.push(e);
      }
    }, this);
    if (room.boss && !this.flags[room.boss + "_dead"]) {
      this.boss = new W.Enemy(room.boss, room.w * T * 0.72, room.floor * T, true);
      this.foes.push(this.boss);
    }
    room.rects = room.rects.filter(function (r) { return !r.gate; });
    if (id === "throne" && !this.flags.ashlord_dead) {
      room.rects.push({ x: (room.w - 2) * T, y: 9 * T, w: 2 * T, h: 4 * T, gate: true });
    }
    if (!this.visited[id]) { this.visited[id] = 1; this.areaT = 3; }
    if (room.id === "belfry") this.flags.belfry_seen = this.flags.belfry_seen || false;
    this.camSnap();
  };

  p.go = function (exit) {
    var self = this;
    this.pending = function () { self.enter(exit.to, exit.at); };
    this.fadeA = 0.001;
  };

  p.camSnap = function () { this.camFollow(1); };

  p.camFollow = function (k) {
    var r = this.room, pl = this.player, pw = r.w * T, ph = r.h * T;
    var VW = 1280 / W.Stage.Z, VH = 720 / W.Stage.Z;
    // 朝向前瞻慢慢滑过去；竖直方向跟站立高度，普通跳跃镜头不动，出框才追
    this.look = k === 1 ? pl.flip * 70 : U.lerp(this.look || 0, pl.flip * 70, k * 0.35);
    if (k === 1 || pl.onGround || pl.y > this.footY + 70 || pl.y < this.footY - 190) this.footY = pl.y;
    var tx = pl.x - VW / 2 + this.look, ty = this.footY - VH * 0.62;
    tx = pw <= VW ? (pw - VW) / 2 : U.clamp(tx, 0, pw - VW);
    ty = ph <= VH ? (ph - VH) / 2 : U.clamp(ty, 0, ph - VH);
    this.cam.x = U.lerp(this.cam.x, tx, k);
    this.cam.y = U.lerp(this.cam.y, ty, k === 1 ? 1 : k * 0.6);
  };

  /* ------------------------------ 战斗接口 ------------------------------ */

  p.burst = function (x, y, col, n) {
    for (var i = 0; i < n; i++) {
      var a = U.rand(0, 6.28), v = U.rand(50, 240);
      this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: U.rand(0.25, 0.6), col: col, r: U.rand(1.2, 3) });
    }
  };
  p.shake = function (v) { this.shakeV = Math.max(this.shakeV, v); };
  p.hitstop = function (t) { this.stop = Math.max(this.stop, t); };
  p.number = function (x, y, n, col) { this.nums.push({ x: x, y: y, n: n, col: col, life: 0.8 }); };
  p.shoot = function (o) { this.shots.push(o); };

  p.hitFoe = function (e, dmg, dir, heavy) {
    e.damage(dmg, dir, this, heavy);
    this.kick = (dir || 0) * (heavy ? 10 : 5);
    if (G.Sound.ctx) {
      G.Sound.tone(heavy ? 74 : 96, 0.12, "sine", 0.55, 42);
      G.Sound.noise(0.05, "lowpass", 1400, 0.3);
    }
    this.player.ember = Math.min(100, this.player.ember + W.TUNE.PLAYER.emberPerHit * this.player.relicMul("ember") * this.player.tal("ember") * (this.player.wdef.ember || 1));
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
    return any;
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

  p.parried = function (src) {
    if (src && !src.dead) {
      src.damage(this.player.atk * 1.2, this.player.flip, this);
      // 伤害结算会写自己的硬直，弹反的长硬直要在它之后才算数
      src.windup = 0; src.state = "recover"; src.timer = W.TUNE.PLAYER.parryStun; src.hurtT = 0.2; src.actHit = null;
    }
    W.Feel.spark(this, this.player.x + this.player.flip * 26, this.player.y - 44, this.player.flip, "#fff3c4");
    this.burst(this.player.x + this.player.flip * 26, this.player.y - 44, "#fff3c4", 22);
    this.number(this.player.x, this.player.y - 96, "弹反", "#ffe08a");
    this.hitstop(0.1);
    this.shake(6);
    G.Sound.play("crit");
  };

  p.warnRock = function (x, delay, dmg) { this.rocks.push({ x: x, t: delay, dmg: dmg }); };

  p.onKill = function (e) {
    this.player.souls += Math.round(e.t.souls * this.player.relicMul("souls"));
    var kh = this.player.tal("killHeal");
    if (kh > 0) this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * kh);
    this.burst(e.x, e.y - e.h / 2, "#7fe0d0", 20);
    G.Sound.play("coin");
    if (!e.isBoss) {
      (this.killed[this.room.id] = this.killed[this.room.id] || {})[e.slot] = 1;
      return;
    }
    this.flags[e.key + "_dead"] = true;
    if (e.key === "oath") {
      var drop = W.Arms.give(this.player, 1);
      if (drop) { this.toast = "获得武器 " + drop.name + "：" + drop.desc + "（E 切换）"; this.toastT = 6; }
    }
    this.room.rects = this.room.rects.filter(function (r) { return !r.gate; });
    this.shake(16);
    this.hitstop(0.12);
    this.slowT = 1.4;
    this.flashA = 0.7;
    G.Sound.play("boss");
    this.say(e.key + "_dead");
    this.writeSave();
  };

  p.bossPhase = function (b) {
    if (b.key === "ashlord") this.say("ashlord_rage");
    this.burst(b.x, b.y - b.h / 2, "#ff8a3d", 40);
    this.shake(12);
  };

  p.onDeath = function () {
    var pl = this.player;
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

  W.Interact(p);

  /* ------------------------------ 更新 ------------------------------ */

  p.updatePlay = function (dt) {
    var pl = this.player, room = this.room, i;
    pl.update(dt, this);
    if (pl.onGround && !this.overSpike()) this.safe = { x: pl.x, y: pl.y };

    for (i = 0; i < room.spikeRects.length; i++) {
      var s = room.spikeRects[i];
      if (P.overlap(pl.x - pl.w / 2, pl.y - pl.h, pl.w, pl.h, s) && !pl.downed) {
        pl.iframe = 0;
        pl.takeHit(pl.maxHp * 0.2, pl.x + 1, this, null);
        if (!pl.downed) pl.place(this.safe.x, this.safe.y);
        break;
      }
    }

    for (i = this.foes.length - 1; i >= 0; i--) {
      var e = this.foes[i];
      e.update(dt, this);
      if (e.dead && e.deathT <= 0) this.foes.splice(i, 1);
    }

    this.updateShots(dt);
    this.updateRocks(dt);

    // 走进 Boss 房：先封门、放开战台词
    var b = this.boss;
    if (b && !b.active && !b.dead && pl.x > 6 * T) {
      b.active = true;
      room.rects.push({ x: 0, y: 7 * T, w: 2 * T, h: 7 * T, gate: true });
      G.Sound.play("boss");
      this.bannerT = 3;
      this.say(b.key + "_pre");
    }

    if (this.stain && this.stain.room === room.id && Math.abs(this.stain.x - pl.x) < 40 && Math.abs(this.stain.y - pl.y) < 80) {
      pl.souls += this.stain.souls;
      this.toast = "取回 " + this.stain.souls + " 龙魂"; this.toastT = 2.5;
      this.burst(pl.x, pl.y - 30, "#7fe0d0", 24);
      this.stain = null;
      G.Sound.play("coin");
    }

    var near = this.nearObject();
    this.prompt = this.promptFor(near);
    if (near && this.input.interactPress) this.interact(near);
    if (this.input.mapPress) this.mode = "map";
    if (this.input.pausePress) this.mode = "pause";

    this.checkExits();
    this.camFollow(1 - Math.pow(0.0015, dt));
  };

  p.overSpike = function () {
    var pl = this.player, sp = this.room.spikeRects;
    return sp.some(function (s) { return pl.x > s.x - 30 && pl.x < s.x + s.w + 30; });
  };

  p.checkExits = function () {
    var pl = this.player, r = this.room, pw = r.w * T, ph = r.h * T;
    var side = pl.x < 10 ? "L" : pl.x > pw - 10 ? "R" : pl.y - pl.h < 6 ? "T" : pl.y > ph + 40 ? "B" : null;
    if (!side || this.pending) return;
    var ex = r.exits.filter(function (x) { return x.side === side; })[0];
    if (ex) this.go(ex);
  };

  p.updateShots = function (dt) {
    var pl = this.player;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i];
      s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      var box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 }, gone = s.life <= 0;
      if (!s.ground) {
        for (var k = 0; k < this.room.rects.length && !gone; k++) {
          if (P.overlap(box.x, box.y, box.w, box.h, this.room.rects[k])) gone = true;
        }
      }
      if (s.owner === "hero") {
        s.hit = s.hit || [];
        for (var f = 0; f < this.foes.length; f++) {
          var e = this.foes[f];
          if (e.dead || s.hit.indexOf(e) >= 0) continue;
          if (P.overlap(e.x - e.w / 2, e.y - e.h, e.w, e.h, box)) {
            s.hit.push(e);
            this.hitFoe(e, s.dmg, s.vx > 0 ? 1 : -1);
            if (s.chill) e.chillT = s.chill;
            if (!s.pierce) gone = true;
          }
        }
      } else if (!pl.downed && P.overlap(pl.x - pl.w / 2, pl.y - pl.h, pl.w, pl.h, box)) {
        pl.takeHit(s.dmg, s.x, this, s.src);
        if (s.kind !== "wave") gone = true;
      }
      if (gone) {
        if (s.blast) this.hitArea(s.x - s.blast, s.y - s.blast, s.blast * 2, s.blast * 2, s.dmg * (s.blastMul || 1), 0);
        this.burst(s.x, s.y, s.owner === "hero" ? "#ffcf8a" : "#ff7a3a", s.blast ? 34 : 6);
        if (s.blast) this.shake(8);
        this.shots.splice(i, 1);
      }
    }
  };

  p.updateRocks = function (dt) {
    for (var i = this.rocks.length - 1; i >= 0; i--) {
      var r = this.rocks[i];
      r.t -= dt;
      if (r.t <= 0) {
        this.shoot({ x: r.x, y: 40, vx: 0, vy: 900, r: 22, dmg: r.dmg, owner: "foe", kind: "rock", life: 1.2 });
        this.rocks.splice(i, 1);
      }
    }
  };

  p.update = function (dt) {
    var inp = this.input;
    this.time += dt;
    this.shakeV *= Math.pow(0.002, dt);
    this.parts = this.parts.filter(function (q) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; return q.life > 0; });
    this.nums = this.nums.filter(function (n) { n.life -= dt; n.y -= 46 * dt; return n.life > 0; });
    this.areaT = Math.max(0, this.areaT - dt);
    this.toastT = Math.max(0, this.toastT - dt);
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.flashA = Math.max(0, this.flashA - dt * 1.2);
    W.Feel.update(this, dt);
    W.Music.tick(this, dt);

    if (this.fadeA > 0) {
      this.fadeA += dt * 5;
      if (this.fadeA >= 1 && this.pending) { this.pending(); this.pending = null; }
      if (this.fadeA >= 2) this.fadeA = 0;
      this.clearPress();
      return;
    }

    switch (this.mode) {
      case "title":
        this.menu(this.titleItems.length, "up", "down");
        if (inp.interactPress) {
          G.Sound.unlock();
          if (this.save && this.cursor === 0) this.loadGame();
          else { this.mode = "select"; this.cursor = 0; this.drawPortraits(); }
        }
        break;
      case "select":
        this.menu(3, "left", "right");
        if (inp.interactPress) this.newGame(G.HEROES[this.cursor].id);
        break;
      case "intro":
        this.introT += dt;
        if (this.introT > 5.2 || inp.interactPress) {
          this.enter(W.START.room, W.START.at);
          this.mode = "play";
          this.toast = "A D 移动    空格 跳跃    J 攻击    K 闪避    F 交互    Esc 查看全部按键";
          this.toastT = 9;
          this.writeSave();
        }
        break;
      case "play":
        if (this.stop > 0) { this.stop -= dt; break; }
        this.slowT = Math.max(0, this.slowT - dt);
        this.updatePlay(this.slowT > 0 ? dt * 0.3 : dt);
        break;
      case "talk":
        var d = this.dialog, line = d.lines[d.i];
        d.shown += dt * 34;
        if (inp.interactPress) {
          if (d.shown < line.text.length) d.shown = line.text.length;
          else if (++d.i >= d.lines.length) {
            this.mode = d.back === "talk" || !d.back ? "play" : d.back;
            if (this.endAfterTalk) { this.mode = "ending"; this.endT = 0; this.endAfterTalk = false; }
          } else d.shown = 0;
        }
        break;
      case "rest":
        this.menu(this.restItems.length, "up", "down");
        if (inp.interactPress) this.restItems[this.cursor].act();
        break;
      case "talents":
        W.Talents.menu(this);
        break;
      case "weapons":
        W.Arms.menu(this);
        break;
      case "relics":
        var owned = this.player.relics;
        this.menu(owned.length + 1, "up", "down");
        if (inp.interactPress) {
          if (this.cursor === owned.length) { this.mode = "rest"; this.cursor = 5; } else this.toggleRelic(owned[this.cursor]);
        }
        break;
      case "map":
        if (inp.mapPress || inp.pausePress) this.mode = "play";
        break;
      case "pause":
        if (inp.pausePress) this.mode = "play";
        break;
      case "dead":
        this.deadT += dt;
        this.player.update(dt, this);
        if (this.deadT > 2.6) this.respawn();
        break;
      case "ending":
        this.endT += dt;
        break;
    }
    this.clearPress();
  };

  p.menu = function (n, prev, next) {
    if (this.input[prev + "Press"]) { this.cursor = (this.cursor + n - 1) % n; G.Sound.play("click"); }
    if (this.input[next + "Press"]) { this.cursor = (this.cursor + 1) % n; G.Sound.play("click"); }
  };

  p.drawPortraits = function () {
    var self = this;
    G.HEROES.forEach(function (h) {
      var c = document.createElement("canvas");
      G.Rig.drawPortrait(c, h);
      self.portraits[h.id] = c;
    });
  };

  p.clearPress = function () {
    for (var k in this.input) if (k.slice(-5) === "Press") this.input[k] = false;
  };

  /* ------------------------------ 绘制 ------------------------------ */

  p.render = function () {
    var g = this;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 1280, 720);
    var HUD = W.HUD;
    if (this.mode === "title") { HUD.title(ctx, this); return; }
    if (this.mode === "select") { HUD.select(ctx, this); return; }
    if (this.mode === "intro") { HUD.intro(ctx, this); return; }

    this.kick = (this.kick || 0) * 0.82;
    var t = this.time, cam = { x: this.cam.x + this.kick + U.rand(-1, 1) * this.shakeV, y: this.cam.y + U.rand(-1, 1) * this.shakeV };
    W.Stage.drawBack(ctx, this.room, cam, t);
    ctx.save();
    ctx.scale(W.Stage.Z, W.Stage.Z);
    ctx.translate(-cam.x, -cam.y);
    this.room.objects.forEach(function (o) { W.Props.object(ctx, g, o, t); });
    if (this.stain && this.stain.room === this.room.id) {
      ctx.fillStyle = "rgba(127,224,208," + (0.55 + Math.sin(t * 4) * 0.25) + ")";
      ctx.beginPath();
      ctx.arc(this.stain.x, this.stain.y - 22 + Math.sin(t * 2) * 5, 9, 0, 7);
      ctx.fill();
    }
    this.rocks.forEach(function (r) {
      ctx.fillStyle = "rgba(255,120,60," + (0.25 + Math.sin(t * 20) * 0.1) + ")";
      ctx.fillRect(r.x - 26, 0, 52, g.room.floor * T);
    });
    this.foes.forEach(function (e) { G.Art.drawMonster(ctx, e, t); });
    var pl = this.player;
    if (pl.iframe <= 0 || pl.rollT > 0 || Math.floor(t * 18) % 2 === 0) G.Art.drawHero(ctx, pl, t);
    this.shots.forEach(function (q) { W.Props.shot(ctx, q); });
    W.Feel.draw(ctx, this);
    this.parts.forEach(function (q) {
      ctx.globalAlpha = Math.min(1, q.life * 3);
      ctx.fillStyle = q.col;
      ctx.fillRect(q.x, q.y, q.r, q.r);
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    this.nums.forEach(function (n) {
      ctx.font = "700 18px sans-serif";
      ctx.fillStyle = n.col;
      ctx.fillText(n.n, n.x, n.y);
    });
    ctx.restore();

    var lights = [[pl.x, pl.y - 40, 330, 0.95]], r = this.room;
    r.torches.forEach(function (c) { lights.push([c[0] * T, c[1] * T - 10, 420, 1]); });
    r.objects.forEach(function (o) { if (o.kind === "fire") lights.push([o.x * T, o.y * T - 30, 420, 1]); });
    this.shots.forEach(function (s) { lights.push([s.x, s.y, 110, 0.8]); });
    W.Stage.drawDark(ctx, r, cam, lights, r.open ? 0.3 : 0.52);
    W.Stage.drawFront(ctx, r, cam, t);
    W.Stage.drawAir(ctx, r, cam, t);

    HUD.play(ctx, this);
    if (this.mode === "talk") HUD.talk(ctx, this);
    else if (this.mode === "rest") HUD.rest(ctx, this);
    else if (this.mode === "relics") HUD.relics(ctx, this);
    else if (this.mode === "talents") HUD.talents(ctx, this);
    else if (this.mode === "weapons") HUD.weapons(ctx, this);
    else if (this.mode === "map") HUD.map(ctx, this);
    else if (this.mode === "pause") HUD.pause(ctx);
    else if (this.mode === "dead") HUD.dead(ctx, this);
    else if (this.mode === "ending") HUD.ending(ctx, this);

    if (this.flashA > 0) {
      ctx.fillStyle = "rgba(255,240,215," + this.flashA.toFixed(3) + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
    if (this.fadeA > 0) {
      ctx.fillStyle = "rgba(0,0,0," + (this.fadeA < 1 ? this.fadeA : 2 - this.fadeA) + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
  };

  var game = new Game();
  window.__game = game;

  window.addEventListener("keydown", function (ev) {
    var k = KEYS[(ev.key || "").toLowerCase()];
    if (!k) return;
    ev.preventDefault();
    if (ev.repeat) return;
    game.input[k] = true;
    game.input[k + "Press"] = true;
    G.Sound.unlock();
  });
  window.addEventListener("keyup", function (ev) {
    var k = KEYS[(ev.key || "").toLowerCase()];
    if (k) game.input[k] = false;
  });
  window.addEventListener("blur", function () { game.input = {}; });

  var last = U.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
