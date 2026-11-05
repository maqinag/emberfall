/* 主循环：输入、切房、战斗结算、存档、状态切换 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T, P = W.Physics;
  var SAVE_KEY = W.Net.SAVE_KEY;
  var cv = document.getElementById("game");
  var ctx = cv.getContext("2d");
  var K = W.Stage.K;
  cv.width = 1280 * K; cv.height = 720 * K;

  var SET = W.Settings;

  function Game() {
    this.mode = "title"; this.time = 0; this.input = {}; this.cursor = 0; this.portraits = {};
    this.cam = { x: 0, y: 0 }; this.fx = []; this.slowT = 0; this.flashA = 0; this.bannerT = 0; this.foes = []; this.shots = []; this.parts = []; this.nums = []; this.rocks = [];
    this.shakeV = 0; this.stop = 0; this.fadeA = 0; this.areaT = 0; this.toastT = 0;
    this.flags = {}; this.visited = {}; this.killed = {}; this.save = this.readSave();
    this.refreshTitle();
  }
  var p = Game.prototype;

  p.refreshTitle = function () {
    this.titleItems = (this.save ? ["继续", "选择英雄"] : ["新的旅程"]).concat(["设置"]);
  };

  p.openSettings = function () {
    this.settingsBack = this.mode;
    this.mode = "settings";
    this.cursor = 0;
  };

  p.leaveSettings = function () {
    this.mode = this.settingsBack || "title";
    this.cursor = this.mode === "pause" ? 1 : this.titleItems.length - 1;
  };

  p.readSave = function () {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
  };

  p.writeSave = function () {
    var pl = this.player;
    this.save = {
      hero: pl.id, fire: this.fire, souls: pl.souls, level: pl.level, up: pl.up, abilities: pl.abilities,
      herbs: pl.herbs, kit: pl.kit, kitSel: pl.kitSel, job: pl.job, gear: pl.gear, bag: pl.bag, dust: pl.dust, runes: pl.runes, socket: pl.socket, relics: pl.relics, worn: pl.worn, shards: pl.shards, talents: pl.talents, bonusPts: pl.bonusPts, pets: pl.pets, pet: pl.pet, wicks: pl.wicks, build: pl.build, skills: pl.skills,
      weapons: pl.weapons, wlevels: pl.wlevels, equipped: pl.weaponId,
      flags: this.flags, visited: this.visited, stain: this.stain || null, savedAt: Date.now()
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {
      if (window.console) console.warn("[save] 写入失败", e);
    }
  };

  p.newGame = function (heroId) {
    this.player = new W.Player(heroId);
    this.flags = {}; this.visited = {}; this.killed = {}; this.stain = null; this.run = null;
    this.fire = { room: W.START.room, at: W.START.at };
    this.mode = "intro"; this.introT = 0;
  };

  p.loadGame = function () {
    var s = this.save;
    this.player = new W.Player(s.hero, s);
    this.flags = s.flags || {}; this.visited = s.visited || {}; this.stain = s.stain; this.fire = s.fire;
    this.killed = {}; this.run = null;
    W.Rotate.refresh(this);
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
    W.Gear.sweep(this);
    this.foes = []; this.shots = []; this.rocks = []; this.fx = []; this.parts = []; this.boss = null; this.gate = null; this.arena = null;
    if (this.ghost) { this.ghost._combatEcho = null; if (this.ghost._rig) this.ghost._rig.trail = []; }
    var killed = this.killed[id] || {};
    room.foes.forEach(function (f, i) {
      if (!killed[i]) {
        var e = new W.Enemy(f[0], f[1] * T, f[2] * T, false, !!f[3]);
        e.slot = i;
        W.Affix.dress(this, e);
        W.NewPlus.dress(this, e);
        this.foes.push(e);
      }
    }, this);
    if (room.boss && !this.flags[room.boss + "_dead"]) {
      this.boss = new W.Enemy(room.boss, room.w * T * 0.72, room.floor * T, true);
      W.NewPlus.dress(this, this.boss);
      this.foes.push(this.boss);
    }
    room.rects = room.rects.filter(function (r) { return !r.gate; });
    W.Mechs.prepare(this, room);
    W.Moss.prepare(this, room);
    if (id === "throne" && !this.flags.ashlord_dead) {
      room.rects.push({ x: (room.w - 2) * T, y: 9 * T, w: 2 * T, h: 4 * T, gate: true });
    }
    if (!this.visited[id]) { this.visited[id] = 1; this.areaT = 3; }
    if (room.area === "moss") this.flags.elements = true;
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
    var tx = pl.x - VW / 2 + this.look, ty = this.footY - VH * 0.62 - (r.camUp || 0);
    tx = pw <= VW ? (pw - VW) / 2 : U.clamp(tx, 0, pw - VW);
    ty = ph <= VH ? (ph - VH) / 2 : U.clamp(ty, 0, ph - VH);
    this.cam.x = U.lerp(this.cam.x, tx, k);
    this.cam.y = U.lerp(this.cam.y, ty, k === 1 ? 1 : k * 0.6);
  };

  W.Combat(p);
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

    W.Mechs.update(this, dt);
    W.Moss.update(this, dt);
    W.Gear.tick(this, dt);
    W.Encounter.update(this, dt);
    W.Run.update(this, dt);
    W.Duel.update(this, dt);
    W.Pets.update(this, dt);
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
    this.prompt = this.promptFor(near) || W.Moves.prompt(this);
    if (near && this.input.interactPress) this.interact(near);
    if (this.input.mapPress) {
      this.mode = room.id === "camp" ? "hub" : "map";
      this.cursor = 0;
    }
    if (this.input.pausePress) { this.mode = "pause"; this.cursor = 0; }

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
    // 同一面墙可以有上下两个出口，按脚下所在的行区分
    var row = pl.y / T;
    var ex = r.exits.filter(function (x) { return x.side === side && (!x.rows || (row > x.rows[0] && row <= x.rows[1] + 0.1)); })[0];
    if (ex) this.go(ex);
  };

  p.updateShots = function (dt) {
    var pl = this.player;
    for (var i = this.shots.length - 1; i >= 0; i--) {
      var s = this.shots[i];
      s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      W.Moss.shot(this, s);
      var box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 }, gone = s.life <= 0;
      if (!s.ground) {
        for (var k = 0; k < this.room.rects.length && !gone; k++) {
          if (P.overlap(box.x, box.y, box.w, box.h, this.room.rects[k])) {
            gone = true;
            if (s.owner === "hero") W.Mechs.strike(this, box, !!s.heavy);
          }
        }
      }
      if (s.owner === "hero") {
        s.hit = s.hit || [];
        for (var f = 0; f < this.foes.length; f++) {
          var e = this.foes[f];
          if (e.dead || s.hit.indexOf(e) >= 0) continue;
          if (P.overlap(e.x - e.w / 2, e.y - e.h, e.w, e.h, box)) {
            s.hit.push(e);
            this.hitFoe(e, s.dmg, s.vx > 0 ? 1 : -1, !!s.heavy, !s.split); // 分裂出来的箭不再分裂
            W.Status.shot(this, e, s);
            if (s.chill) this.chillFoe(e, s.chill, s.root);
            if (!s.pierce) gone = true;
          }
        }
        if (this.duel && !s.landed && W.Duel.hit(this, box, s.dmg, s.vx > 0 ? 1 : -1, !!s.heavy)) {
          s.landed = true;
          if (!s.pierce) gone = true;
        }
      } else if (this.ghost && !this.ghost.downed && P.overlap(this.ghost.tx - pl.w / 2, this.ghost.ty - pl.h, pl.w, pl.h, box)) {
        this.ghost.takeHit(s.dmg, s.x, this, s.src);
        if (s.kind !== "wave") gone = true;
      } else if (!pl.downed && P.overlap(pl.x - pl.w / 2, pl.y - pl.h, pl.w, pl.h, box)) {
        var wasHp = pl.hp;
        pl.takeHit(s.dmg, s.x, this, s.src);
        if (s.web && pl.hp < wasHp) pl.webT = 1.6;
        if (s.kind !== "wave") gone = true;
      }
      if (gone) {
        if (s.puff) W.Moss.puff(this, s.x, s.y);
        if (s.blast) this.hitArea(s.x - s.blast, s.y - s.blast, s.blast * 2, s.blast * 2, s.dmg * (s.blastMul || 1), 0);
        this.burst(s.x, s.y, s.owner === "hero" ? "#ffcf8a" : "#ff7a3a", s.blast ? 34 : 6);
        if (s.blast) this.shake(8);
        W.Feel.impact(this, s);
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
    W.Net.tick(this, dt);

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
          if (this.cursor === this.titleItems.length - 1) this.openSettings();
          else if (this.save && this.cursor === 0) this.loadGame();
          else { this.mode = "select"; this.cursor = 0; this.drawPortraits(); }
        }
        break;
      case "select":
        this.menu(3, "left", "right");
        var heroId = G.HEROES[this.cursor].id;
        if (inp.interactPress) { W.Slots.choose(this, heroId); this.selArm = null; }
        else if (inp.skillPress && W.Slots.info(heroId)) {
          // 按两次才算，防止手滑
          if (this.selArm === heroId) { W.Slots.restart(this, heroId); this.selArm = null; } else this.selArm = heroId;
        }
        break;
      case "intro":
        this.introT += dt;
        if (this.introT > 5.2 || inp.interactPress) {
          this.enter(W.START.room, W.START.at);
          this.mode = "play";
          this.toast = SET.label("left") + " " + SET.label("right") + " 移动    " + SET.label("jump") + " 跳跃    " + SET.label("attack") + " 攻击    " + SET.label("dodge") + " 闪避    " + SET.label("interact") + " 交互    Esc 菜单";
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
      case "travel":
        W.Camp.travelMenu(this);
        break;
      case "shop":
        W.Camp.shopMenu(this);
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
        this.menu(5, "up", "down");
        if (inp.pausePress || (inp.interactPress && this.cursor === 0)) this.mode = "play";
        else if (inp.interactPress && this.cursor === 1) this.openSettings();
        else if (inp.interactPress && this.cursor === 2) W.Quests.open(this, false);
        else if (inp.interactPress && this.cursor === 3) this.mode = "roster";
        else if (inp.interactPress && this.run) {
          // 深根没有通关一说，中途退出也按打到的层数结算
          if (this.run.def.kind === "deep") W.Run.finish(this, false); else W.Run.exit(this);
        }
        else if (inp.interactPress) {
          this.writeSave();
          this.mode = "title";
          this.refreshTitle();
          this.cursor = 0;
        }
        break;
      case "settings":
        SET.menu(this);
        break;
      case "keys":
        SET.keysMenu(this);
        break;
      case "dead":
        this.deadT += dt;
        this.player.update(dt, this);
        if (this.deadT > 2.6) this.respawn();
        break;
      case "ending":
        this.endT += dt;
        if (this.endT > 3.5 && inp.interactPress) {
          if (this.room.area) W.Names.finish(this);
          else { this.mode = "arrival"; this.arriveT = 0; }
        }
        break;
      default:
        if (W.Modes[this.mode]) W.Modes[this.mode].update(this, dt);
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
    if ((this.mode === "settings" || this.mode === "keys") && this.settingsBack === "title") {
      HUD[this.mode](ctx, this);
      return;
    }
    if (this.mode === "select") { HUD.select(ctx, this); return; }
    if (this.mode === "intro") { HUD.intro(ctx, this); return; }

    this.kick = (this.kick || 0) * 0.82;
    var t = this.time, cam = { x: this.cam.x + this.kick + U.rand(-1, 1) * this.shakeV, y: this.cam.y + U.rand(-1, 1) * this.shakeV };
    W.Stage.drawBack(ctx, this.room, cam, t);
    ctx.save();
    ctx.scale(W.Stage.Z, W.Stage.Z);
    ctx.translate(-cam.x, -cam.y);
    if (this.room.id === "camp") W.HubArt.scene(ctx, this, t);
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
    W.Encounter.drawGates(ctx, this);
    W.Mechs.draw(ctx, this, t);
    W.Moss.draw(ctx, this, t);
    W.Moves.draw(ctx, this, t);
    W.Gear.draw(ctx, this, t);
    this.foes.forEach(function (e) { G.Art.drawMonster(ctx, e, t); W.Props.foeMarks(ctx, e, g, t); });
    var pl = this.player;
    if (pl.iframe <= 0 || pl.rollT > 0 || pl.execT > 0 || Math.floor(t * 18) % 2 === 0) G.Art.drawHero(ctx, pl, t);
    W.Props.charge(ctx, pl, t);
    W.Pets.draw(ctx, pl, t);
    W.Net.draw(ctx, this, t);
    this.shots.forEach(function (q) { W.Props.shot(ctx, q, t); });
    W.Moss.drawFog(ctx, this, t);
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
      if (typeof n.n !== "number" || SET.data.numbers) ctx.fillText(n.n, n.x, n.y);
    });
    ctx.restore();

    var lights = [[pl.x, pl.y - 40, 330, 0.95]], r = this.room;
    r.torches.forEach(function (c) { lights.push([c[0] * T, c[1] * T - 10, 420, 1]); });
    (r.glow || []).forEach(function (c) { lights.push([c[0] * T, c[1] * T, c[2], 1]); });
    var fl = this.flags;
    r.objects.forEach(function (o) { if (o.kind === "fire" && (!o.needs || fl[o.needs])) lights.push([o.x * T, o.y * T - 30, 420, 1]); });
    this.shots.forEach(function (s) { lights.push([s.x, s.y, 110, 0.8]); });
    W.Stage.drawDark(ctx, r, cam, lights, r.open ? 0.3 : 0.52);
    W.Stage.drawFront(ctx, r, cam, t);
    W.Stage.drawAir(ctx, r, cam, t);

    HUD.play(ctx, this);
    W.Duel.hud(ctx, this);
    W.Net.hud(ctx, this);
    if (this.mode === "talk") HUD.talk(ctx, this);
    else if (this.mode === "rest") HUD.rest(ctx, this);
    else if (this.mode === "relics") HUD.relics(ctx, this);
    else if (this.mode === "talents") HUD.talents(ctx, this);
    else if (this.mode === "weapons") HUD.weapons(ctx, this);
    else if (this.mode === "travel" || this.mode === "shop") HUD[this.mode](ctx, this);
    else if (this.mode === "map") HUD.map(ctx, this);
    else if (this.mode === "pause") HUD.pause(ctx, this);
    else if (this.mode === "settings" || this.mode === "keys") HUD[this.mode](ctx, this);
    else if (this.mode === "dead") HUD.dead(ctx, this);
    else if (this.mode === "ending") HUD.ending(ctx, this);
    else if (W.Modes[this.mode]) W.Modes[this.mode].draw(ctx, this);

    if (this.flashA > 0) {
      ctx.fillStyle = "rgba(255,240,215," + this.flashA.toFixed(3) + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
    if (this.fadeA > 0) {
      ctx.fillStyle = "rgba(0,0,0," + (this.fadeA < 1 ? this.fadeA : 2 - this.fadeA) + ")";
      ctx.fillRect(0, 0, 1280, 720);
    }
  };

  SET.load();
  var game = new Game();
  window.__game = game;

  window.addEventListener("keydown", function (ev) {
    var raw = (ev.key || "").toLowerCase();
    // 改键时下一次按键归它，不触发游戏动作
    if (game.listening) {
      ev.preventDefault();
      if (raw !== "escape") SET.bind(game.listening, raw);
      game.listening = null;
      return;
    }
    var k = SET.action(raw);
    if (!k) return;
    ev.preventDefault();
    if (ev.repeat) return;
    game.input[k] = true;
    game.input[k + "Press"] = true;
    G.Sound.unlock();
    SET.apply();
  });
  window.addEventListener("keyup", function (ev) {
    var k = SET.action((ev.key || "").toLowerCase());
    if (k) game.input[k] = false;
  });
  window.addEventListener("blur", function () { game.input = {}; });

  // 菜单里滚轮等于上下键。攒够一格才动，触控板不会一下滑到底
  var WHEEL_STEP = 60, wheel = 0;
  window.addEventListener("wheel", function (ev) {
    if (game.mode === "play") return;
    wheel += ev.deltaY;
    if (Math.abs(wheel) < WHEEL_STEP) return;
    game.input[wheel > 0 ? "downPress" : "upPress"] = true;
    wheel = 0;
  }, { passive: true });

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
