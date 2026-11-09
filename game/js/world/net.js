/* 局域网联机客户端。房主跑敌人和流程并广播快照；每人跑自己的角色，受击在本地判定，格挡不吃延迟 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, S = W.NetSync;
  var SEND_GAP = 1 / 30, WORLD_GAP = 0.05, PING_GAP = 1, REVIVE_TIME = 2, REVIVE_RANGE = 90;
  var SAVE_KEY = "emberfall.rpg.v1", FORWARD_TRIES = 6;
  var FOE = ["x", "y", "vx", "dir", "state", "windup", "windupMax", "lungeT", "lungeMax", "lungeDir", "atkDir", "hurtT", "hurtDir",
    "stMask", "hp", "maxHp", "poiseV", "poiseMax", "brokenT", "unblock", "moving", "dead", "deathT", "deathDir", "hitFlash", "atkAnim", "freeze", "phase2", "onGround", "affix"];
  // 只发对方画得出来、用得上的字段。按位置发数组，不带键名
  var HERO = ["x", "y", "vx", "vy", "flip", "hp", "maxHp", "atkAnim", "atkAnimMax", "swingSide", "combo", "rollT", "hitFlash", "landT", "chargeT",
    "stun", "drink", "barrier", "guard", "downed", "air", "onGround"];
  var FLAGS = { guard: 1, downed: 1, air: 1, onGround: 1 };

  var N = W.Net = {
    SAVE_KEY: SAVE_KEY,
    lan: false, ips: [], port: 0,
    ws: null, status: "off", role: null, peer: false, hero: "vanguard", peerHero: null, id: 0, want: null, waitT: 0, queues: {},
    sendT: 0, worldT: 0, pingT: 0, rtt: 0, clock: S.clock(), rt: 0, reviveT: 0, myBoon: false, peerBoon: false,

    probe: function () {
      if (location.protocol === "file:") {
        if (!/[?&]local\b/.test(location.search)) this.forward(FORWARD_TRIES);
        return;
      }
      if (location.protocol.indexOf("http") !== 0) return;
      fetch("/net/info").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.lan) return;
        N.lan = true; N.ips = d.ips; N.port = d.port;
      }).catch(function () { N.lan = false; }); // 普通静态服务器没有这个接口，不算错误
    },

    connect: function (g) {
      if (!this.lan || this.ws) return;
      this.status = "connecting";
      var ws = new WebSocket("ws://" + location.host + "/ws");
      this.ws = ws;
      ws.onmessage = function (m) { N.receive(g, JSON.parse(m.data)); };
      ws.onclose = function () { if (N.ws === ws) N.lost(g); };
      ws.onerror = function () { N.status = "failed"; };
    },

    close: function () {
      var ws = this.ws;
      this.ws = null;
      if (ws) ws.close();
      this.status = "off"; this.role = null; this.peer = false; this.peerHero = null; this.id = 0; this.want = null;
      W.Hall.clear();
    },

    // 排队只能在营地开始，真正配对由服务器决定
    queue: function (g, run) {
      if (!this.lan || !g.flags.act1_done || g.room.id !== "camp") return false;
      this.hero = g.player.id;
      this.want = run;
      this.waitT = 0;
      g.mode = "queue";
      if (this.status === "on") this.sendQueue();
      else if (!this.ws) this.connect(g);
      return true;
    },

    sendQueue: function () { this.send({ t: "queue", run: this.want, hero: this.hero }); },

    unqueue: function (g) {
      this.send({ t: "unqueue" });
      this.want = null;
      g.mode = "challenge";
      g.cursor = g.pickCursor || 0;
    },

    // 排队途中断线不能把人留在等待页
    queueLost: function (g, msg) {
      this.want = null;
      if (g.mode !== "queue") return;
      g.mode = "play";
      g.toast = msg;
      g.toastT = 3;
    },

    send: function (o) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o));
    },

    lost: function (g) {
      this.ws = null;
      this.status = "failed"; this.peer = false; this.id = 0;
      W.Hall.clear();
      this.queueLost(g, "和服务器断开了");
      if (g.coop) this.peerGone(g);
    },

    makeGhost: function (hero) {
      var gh = new W.Player(hero);
      gh.hitCd = 0;
      gh.tx = gh.x; gh.ty = gh.y; gh.shots = [];
      gh.track = S.track();
      this.clock = S.clock();
      this.rtt = 0;
      // 房主的敌人打到队友时只发通知，判定在队友自己那边
      gh.takeHit = function (dmg, fromX, g, src) {
        if (this.hitCd > 0 || this.downed) return;
        this.hitCd = 0.35;
        N.send({ t: "hurt", dmg: dmg, x: fromX, id: src ? src.netId : 0, dir: src && src.state === "act" ? src.atkDir : 0, ub: !!(src && src.unblock) });
      };
      return gh;
    },

    begin: function (g, runId) {
      g.coop = true;
      g.netGuest = this.role === "guest";
      g.ghost = this.makeGhost(this.peerHero || "ranger");
      g.netShots = []; g.netRocks = [];
      this.myBoon = false; this.peerBoon = false; this.reviveT = 0;
      W.Run.start(g, runId);
      g.mode = "play";
    },

    host: function (g, runId) {
      if (runId === "duel") {
        this.send({ t: "duel", hero: this.hero });
        W.Duel.begin(g);
        return;
      }
      this.send({ t: "start", id: runId, hero: this.hero });
      this.begin(g, runId);
    },

    /* ---- Run 的钩子：非联机时全部什么都不做 ---- */

    floorStart: function (g) {
      if (!g.coop) return;
      g.run.hold = false;
      this.myBoon = false; this.peerBoon = false;
      this.revive(g);
      if (g.ghost) g.ghost.downed = false;
      if (!g.netGuest && g.run.floor > 1) this.send({ t: "floor", n: g.run.floor });
    },

    boonOpen: function (g) {
      if (!g.coop) return;
      g.run.hold = true;
      if (!g.netGuest) this.send({ t: "boon" });
    },

    // 返回 true 表示还在等队友，别进下一层
    boonDone: function (g) {
      if (!g.coop) return false;
      if (g.netGuest) { this.send({ t: "boonDone" }); return true; }
      this.myBoon = true;
      return !!g.ghost && !this.peerBoon;
    },

    runEnd: function (g, win) {
      if (g.coop && !g.netGuest) this.send({ t: "end", win: win });
    },

    leaveRun: function (g) {
      if (!g.coop) return;
      var won = g.result && g.result.win && !g.duel;
      g.coop = false; g.netGuest = false; g.duel = null; g.ghost = null; g.netShots = []; g.netRocks = [];
      this.send({ t: "endmatch" });
      this.role = null; this.peer = false; this.peerHero = null;
      if (won) W.Quests.event(g, "coop", null, 1);
    },

    down: function (g) {
      g.toast = g.ghost ? "你倒下了，等队友救援" : "";
      g.toastT = 3;
      G.Sound.play("death");
    },

    revive: function (g) {
      var pl = g.player;
      if (!pl.downed) return;
      pl.downed = false;
      pl.hp = Math.round(pl.maxHp * 0.4);
      pl.iframe = 1.6;
      pl.stun = 0;
    },

    peerGone: function (g) {
      g.toast = "队友断开了连接";
      g.toastT = 4;
      g.ghost = null;
      if (g.duel && !g.duel.over) { W.Duel.end(g, true); return; }
      if (!g.run || g.run.over) return;
      if (g.netGuest) { W.Run.finish(g, false); return; }
      if (g.run.hold && this.myBoon) W.Run.advance(g);
      else if (g.player.downed) W.Run.finish(g, false);
    },

    fx: function (g, id, x, y, dir, look) {
      if (g.coop) this.send({ t: "fx", k: id, x: Math.round(x), y: Math.round(y), d: dir, v: look });
    },

    /* ---- 收消息 ---- */

    receive: function (g, m) {
      var h = this.on[m.t];
      if (h) h.call(this, g, m);
    },

    foe: function (g, id) {
      for (var i = 0; i < g.foes.length; i++) if (g.foes[i].netId === id) return g.foes[i];
      return null;
    },

    on: {
      hello: function (g, m) {
        this.id = m.id; this.status = "on";
        if (this.want) this.sendQueue();
      },
      full: function (g) { this.status = "full"; this.queueLost(g, "大厅满了"); },
      queues: function (g, m) { this.queues = m.q || {}; },
      hall: function (g, m) { W.Hall.update(m); },
      gone: function (g, m) { W.Hall.gone(m.id); },
      chat: function (g, m) { W.Chat.receive(g, m); },
      // 配对成功：房主开局，队友等 start 或 duel
      match: function (g, m) {
        this.role = m.role; this.peer = true; this.peerHero = m.hero;
        W.Hall.clear();
        if (m.role === "host") { this.want = null; this.host(g, m.run); }
      },
      peer: function (g) {
        this.peer = false; this.peerHero = null;
        if (g.coop) { this.peerGone(g); return; }
        this.role = null;
        this.queueLost(g, "队友离开了");
      },
      start: function (g, m) { this.want = null; this.peerHero = m.hero; this.begin(g, m.id); },
      duel: function (g, m) { this.want = null; this.peerHero = m.hero; W.Duel.begin(g); },
      dhit: function (g, m) { W.Duel.struck(g, m); },
      dparry: function (g) { W.Duel.parried(g); },
      dlose: function (g) { W.Duel.score(g, true); },
      floor: function (g, m) {
        if (!g.run) return;
        g.mode = "play";
        g.run.floor = m.n - 1;
        W.Run.advance(g);
      },
      boon: function (g) { if (g.run) W.Run.offerBoons(g); },
      boonDone: function (g) {
        this.peerBoon = true;
        if (this.myBoon && g.run) W.Run.advance(g);
      },
      end: function (g, m) { if (g.run) W.Run.finish(g, m.win); },
      p: function (g, m) {
        var gh = g.ghost;
        if (!gh) return;
        var s = {};
        HERO.forEach(function (k, i) { s[k] = FLAGS[k] ? !!m.s[i] : m.s[i]; });
        S.note(this.clock, m.ts, performance.now());
        S.push(gh.track, m.ts, s.x, s.y, s);
        gh.tx = s.x; gh.ty = s.y;
        gh.shots = m.b || [];
        gh.pet = m.pet || null;
        var wid = (W.TUNE.HERO_WEAPONS[gh.id] || []).indexOf(m.w) >= 0 ? m.w : null;
        if (wid && wid !== gh.weaponId && gh.weapons.indexOf(wid) < 0) gh.weapons.push(wid);
        if (wid && wid !== gh.weaponId) gh.equip(wid);
        W.Skins.applyRemote(gh, m.appearance);
      },
      w: function (g, m) { this.applyWorld(g, m); },
      fx: function (g, m) {
        if (typeof m.k === "string" && m.k.indexOf("reaction_") === 0) { W.ReactionArt.play(g, m.k.slice(9), m.x, m.y, true); return; }
        var jobs=['bulwark','pyre','shade','hawk','cinder','frost'];
        if(m.k==='nova' && m.v && jobs.indexOf(m.v.job)>=0 && W.SkillVFX && W.SkillVFX.ultimate(g,m.v.job,m.x,m.y,m.d,m.v,g.ghost)) return;
        if(jobs.indexOf(m.k)>=0 && W.SkillVFX){W.Skills.show(g,m.k,m.x,m.y,m.d,m.v,g.ghost);W.SkillVFX.ultimate(g,m.k,m.x,m.y,m.d,m.v,g.ghost);return;}
        W.Skills.show(g, m.k, m.x, m.y, m.d, m.v, g.ghost);
      },
      st: function (g, m) {
        var e = g.foes.filter(function (f) { return f.netId === m.id; })[0];
        if (e) W.Status.add(g, e, m.k, m.p);
      },

      chill: function (g, m) {
        var e = this.foe(g, m.id);
        if (e) g.chillFoe(e, m.c, m.root);
      },
      ping: function (g, m) { this.send({ t: "pong", ts: m.ts }); },
      pong: function (g, m) {
        var d = performance.now() - m.ts;
        this.rtt = this.rtt ? this.rtt * 0.7 + d * 0.3 : d;
      },
      hit: function (g, m) {
        var e = this.foe(g, m.id);
        if (!e) return;
        e.damage(m.dmg, m.dir, g, m.heavy);
        W.Moveset.react(g, e, m.dir, m.mode);
      },
      exec: function (g, m) {
        var e = this.foe(g, m.id);
        if (e && !e.dead) { e.brokenT = 0; e.poiseV = 0; e.state = "recover"; e.timer = 0.6; }
      },
      parry: function (g, m) {
        var e = this.foe(g, m.id);
        if (e) g.parryFoe(e, m.atk, m.dir);
      },
      hurt: function (g, m) {
        var e = this.foe(g, m.id), src = e || null;
        // 招式方向和可否格挡以房主判定时为准，快照可能还没到
        if (e) { e.state = m.dir ? "act" : e.state; e.atkDir = m.dir || e.atkDir; e.unblock = m.ub; }
        g.player.takeHit(m.dmg, m.x, g, src);
      },
      revive: function (g) { this.revive(g); },
      // 击杀在房主那边结算，队友的龙魂和任务进度靠这条
      kill: function (g, m) {
        var pl = g.player;
        W.Exp.add(g, m.souls || 0);
        pl.souls += Math.round(m.souls * pl.relicMul("souls"));
        W.Pets.onKill(g);
        W.Quests.event(g, "kill", m.key, 1);
        if (m.elite) W.Quests.event(g, "elite", m.key, 1);
        // 掉落各算各的，对方杀的怪这边也掉一份
        W.Gear.onKill(g, { x: pl.x, y: pl.y, key: m.key, elite: m.elite });
      }
    },

    applyWorld: function (g, m) {
      var seen = {};
      S.note(this.clock, m.ts, performance.now());
      m.f.forEach(function (d) {
        var e = N.foe(g, d[0]);
        seen[d[0]] = 1;
        if (!e) {
          if (d[4 + FOE.indexOf("dead")]) return;
          e = new W.Enemy(d[1], d[4], d[5], !!d[2], !!d[3]);
          e.netId = d[0]; e.remote = true; e.active = true; e.target = g.player;
          e.track = S.track();
          g.foes.push(e);
        }
        var hp = e.hp;
        for (var i = 2; i < FOE.length; i++) e[FOE[i]] = d[4 + i];
        if (e.hpHold > 0 && e.hp > hp) e.hp = hp; // 这份快照还没算上刚打的那一下
        S.push(e.track, m.ts, d[4], d[5]);
        if (e.isBoss) g.boss = e;
      });
      g.foes = g.foes.filter(function (e) { return seen[e.netId]; });
      if (g.boss && !seen[g.boss.netId]) g.boss = null;
      g.netShots = m.s;
      g.netRocks = m.r;
    },

    /* ---- 每帧 ---- */

    foeTick: function (e, dt) {
      var at = S.sample(e.track, this.rt);
      if (at) { e.x = at.x; e.y = at.y; }
      ["hitFlash", "hurtT", "lungeT", "atkAnim", "windup", "brokenT", "freeze", "hpHold"].forEach(function (k) { e[k] = Math.max(0, (e[k] || 0) - dt); });
      if (e.dead) e.deathT = Math.max(0, e.deathT - dt);
    },

    foeHit: function (g, e, dmg, dir, heavy) {
      e.hitFlash = 0.18;
      // 血量以房主为准，这里只是先让血条动起来。不预测击杀，留 1 点等房主确认
      e.hp = Math.max(1, e.hp - dmg);
      e.hpHold = 0.3;
      g.number(e.x, e.y - e.h - 12, Math.round(dmg), "#ffe08a");
      this.send({ t: "hit", id: e.netId, dmg: dmg, dir: dir, heavy: !!heavy, mode: g.hitMode || null });
    },

    snapshot: function (g) {
      var f = g.foes.map(function (e) {
        var row = [e.netId, e.key, e.isBoss ? 1 : 0, e.elite ? 1 : 0];
        for (var i = 0; i < FOE.length; i++) row.push(S.round(e[FOE[i]]));
        return row;
      });
      var s = g.shots.filter(function (q) { return q.owner === "foe"; }).map(function (q) { return [q.x, q.y, q.vx, q.vy, q.r, q.kind]; });
      this.send({ t: "w", ts: performance.now(), f: f, s: s, r: g.rocks.map(function (r) { return r.x; }) });
    },

    playerState: function (g) {
      var pl = g.player;
      var s = HERO.map(function (k) { return FLAGS[k] ? (pl[k] ? 1 : 0) : S.round(pl[k] || 0); });
      var b = g.shots.filter(function (q) { return q.owner === "hero"; }).map(function (q) { var row=[Math.round(q.x), Math.round(q.y), q.vx, q.vy, q.r, q.kind]; if(['pierce','hawk','fan','burst'].indexOf(q.vfx)>=0)row.push(q.vfx); return row; });
      var msg = { t: "p", ts: performance.now(), s: s, w: pl.weaponId, pet: pl.pet, appearance: W.Skins.appearance(pl) };
      if (b.length) msg.b = b;
      this.send(msg);
    },

    tick: function (g, dt) {
      W.Hall.tick(g, dt);
      if (!g.coop) return;
      var gh = g.ghost, pl = g.player;
      this.rt = S.at(this.clock, performance.now());
      S.drift(g.netShots || [], dt);
      if (gh) {
        gh.hitCd = Math.max(0, gh.hitCd - dt);
        S.ghostStep(gh, this.rt, dt);
        if (!g.duel && gh.downed && !pl.downed && Math.abs(gh.x - pl.x) < REVIVE_RANGE && Math.abs(gh.y - pl.y) < 90) {
          this.reviveT += dt;
          if (this.reviveT >= REVIVE_TIME) { this.reviveT = 0; gh.downed = false; this.send({ t: "revive" }); }
        } else this.reviveT = 0;
      }
      if (!g.netGuest && g.run && !g.run.over && pl.downed && (!gh || gh.downed)) W.Run.finish(g, false);
      // 本地暂停不能让对方的世界停下来
      if (g.mode === "pause") {
        var keep = g.input;
        g.input = {};
        g.updatePlay(dt);
        g.input = keep;
      }
      this.sendT -= dt; this.worldT -= dt; this.pingT -= dt;
      if (this.pingT <= 0) { this.pingT = PING_GAP; this.send({ t: "ping", ts: performance.now() }); }
      if (this.sendT <= 0) { this.sendT += SEND_GAP; if (this.sendT < 0) this.sendT = SEND_GAP; this.playerState(g); }
      if (this.worldT <= 0 && !g.netGuest && !g.duel) { this.worldT = WORLD_GAP; this.snapshot(g); }
    },

    hud: function (ctx, g) {
      W.Chat.drawBox(ctx, g);
      if (!g.coop || !this.rtt) return;
      var ms = Math.round(this.rtt), K = W.HUD.kit;
      K.text(ctx, "延迟 " + ms + " ms", 1250, 72, "400 14px " + K.SANS, ms < 60 ? "#8fc98f" : ms < 120 ? "#e3b23c" : "#d8705a", "right");
    },

    draw: function (ctx, g, t) {
      W.Hall.draw(ctx, g, t);
      W.Chat.drawBubbles(ctx, g);
      (g.netRocks || []).forEach(function (x) {
        if (W.MonsterFX) { W.MonsterFX.rockWarning(ctx, { x: x }, g.room.floor * W.T, t); return; }
        ctx.fillStyle = "rgba(255,120,60," + (0.25 + Math.sin(t * 20) * 0.1) + ")";
        ctx.fillRect(x - 26, 0, 52, g.room.floor * W.T);
      });
      (g.netShots || []).forEach(function (q) { W.Props.shot(ctx, { x: q[0], y: q[1], vx: q[2], vy: q[3], r: q[4], kind: q[5], owner: "foe" }, t); });
      var gh = g.ghost;
      if (!gh) return;
      G.Art.drawHero(ctx, gh, t);
      W.Pets.draw(ctx, gh, t);
      gh.shots.forEach(function (q) { W.Props.shot(ctx, { x: q[0], y: q[1], vx: q[2], vy: q[3], r: q[4], kind: q[5], vfx: q[6], owner: "hero" }, t); });
      var top = gh.y - gh.h - 18;
      ctx.fillStyle = "rgba(6,4,10,0.7)";
      ctx.fillRect(gh.x - 26, top, 52, 6);
      ctx.fillStyle = "#6ec07a";
      ctx.fillRect(gh.x - 25, top + 1, 50 * U.clamp(gh.hp / gh.maxHp, 0, 1), 4);
      if (gh.downed) {
        ctx.font = "700 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffd98a";
        ctx.fillText(this.reviveT > 0 ? "救援中" : "靠近救援", gh.x, top - 10);
        ctx.strokeStyle = "#ffd98a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(gh.x, gh.y - 40, 46, -1.57, -1.57 + 6.283 * (this.reviveT / REVIVE_TIME));
        ctx.stroke();
      }
    }
  };

})();
