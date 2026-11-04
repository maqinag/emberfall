/* 局域网联机客户端。房主跑敌人和流程并广播快照；每人跑自己的角色，受击在本地判定，格挡不吃延迟 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;
  var SEND_GAP = 0.05, REVIVE_TIME = 2, REVIVE_RANGE = 90;
  var SAVE_KEY = "emberfall.rpg.v1", DEFAULT_PORT = 5181, FORWARD_TRIES = 6;
  var FOE = ["x", "y", "vx", "dir", "state", "windup", "windupMax", "lungeT", "lungeMax", "lungeDir", "atkDir", "hurtT", "hurtDir",
    "hp", "maxHp", "poiseV", "poiseMax", "brokenT", "unblock", "moving", "dead", "deathT", "deathDir", "hitFlash", "atkAnim", "freeze", "phase2", "onGround"];

  var N = W.Net = {
    SAVE_KEY: SAVE_KEY,
    lan: false, ips: [], port: 0,
    ws: null, status: "off", role: null, peer: false, hero: "vanguard", peerHero: null,
    sendT: 0, reviveT: 0, myBoon: false, peerBoon: false,

    // 双击打开的文件和 localhost 是两个来源，浏览器不让它们共享存档。
    // 服务器开着时统一到 localhost，把这边的存档和设置带过去
    forward: function (tries) {
      var m = location.search.match(/[?&]lan=(\d{2,5})/);
      var base = "http://localhost:" + (m ? m[1] : DEFAULT_PORT) + "/";
      fetch(base + "net/info").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.lan) return;
        var pack = { save: localStorage.getItem(SAVE_KEY), settings: localStorage.getItem(W.Settings.KEY) };
        location.replace(base + "#import=" + encodeURIComponent(JSON.stringify(pack)));
      }).catch(function () {
        // 服务器可能还在启动；一直连不上就是单机打开，留在本页
        if (tries > 0) setTimeout(function () { N.forward(tries - 1); }, 500);
      });
    },

    importSave: function () {
      var m = location.hash.match(/^#import=(.+)$/);
      if (!m) return;
      history.replaceState(null, "", location.pathname);
      try {
        var pack = JSON.parse(decodeURIComponent(m[1]));
        var incoming = pack.save ? JSON.parse(pack.save) : null;
        var own = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
        var valid = incoming && G.HEROES.some(function (h) { return h.id === incoming.hero; });
        if (valid && (!own || (incoming.savedAt || 0) > (own.savedAt || 0))) localStorage.setItem(SAVE_KEY, pack.save);
        if (pack.settings && !localStorage.getItem(W.Settings.KEY)) {
          localStorage.setItem(W.Settings.KEY, pack.settings);
          W.Settings.load();
        }
      } catch (e) {
        if (window.console) console.warn("[net] 存档迁移失败，保留现有存档", e);
      }
    },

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
      this.status = "off"; this.role = null; this.peer = false; this.peerHero = null;
    },

    send: function (o) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o));
    },

    lost: function (g) {
      this.ws = null;
      this.status = "failed"; this.peer = false;
      if (g.coop) this.peerGone(g);
    },

    makeGhost: function (hero) {
      var gh = new W.Player(hero);
      gh.hitCd = 0;
      gh.tx = gh.x; gh.ty = gh.y; gh.shots = [];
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
      this.close();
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
        this.role = m.role; this.peer = m.peer; this.status = "on";
        this.send({ t: "hero", id: this.hero });
      },
      full: function () { this.status = "full"; },
      peer: function (g, m) {
        this.peer = m.on;
        if (m.role) this.role = m.role;
        if (m.on) this.send({ t: "hero", id: this.hero });
        else { this.peerHero = null; if (g.coop) this.peerGone(g); }
      },
      hero: function (g, m) { this.peerHero = m.id; },
      start: function (g, m) { this.peerHero = m.hero; this.begin(g, m.id); },
      duel: function (g, m) { this.peerHero = m.hero; W.Duel.begin(g); },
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
        var gh = g.ghost, s = m.s;
        if (!gh) return;
        var x = gh.x, y = gh.y, wid = s.weaponId;
        gh.tx = s.x; gh.ty = s.y;
        delete s.x; delete s.y; delete s.weaponId;
        Object.assign(gh, s);
        gh.x = x; gh.y = y;
        gh.shots = m.b || [];
        gh.pet = m.pet || null;
        if (wid && wid !== gh.weaponId && gh.weapons.indexOf(wid) < 0) gh.weapons.push(wid);
        if (wid && wid !== gh.weaponId) gh.equip(wid);
      },
      w: function (g, m) { this.applyWorld(g, m); },
      hit: function (g, m) {
        var e = this.foe(g, m.id);
        if (e) e.damage(m.dmg, m.dir, g, m.heavy);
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
        pl.souls += Math.round(m.souls * pl.relicMul("souls"));
        W.Pets.onKill(g);
        W.Quests.event(g, "kill", m.key, 1);
        if (m.elite) W.Quests.event(g, "elite", m.key, 1);
      }
    },

    applyWorld: function (g, m) {
      var seen = {};
      m.f.forEach(function (d) {
        var e = N.foe(g, d[0]);
        seen[d[0]] = 1;
        if (!e) {
          if (d[4 + FOE.indexOf("dead")]) return;
          e = new W.Enemy(d[1], d[4], d[5], !!d[2], !!d[3]);
          e.netId = d[0]; e.remote = true; e.active = true; e.target = g.player;
          e.tx = d[4]; e.ty = d[5];
          g.foes.push(e);
        }
        for (var i = 2; i < FOE.length; i++) e[FOE[i]] = d[4 + i];
        e.tx = d[4]; e.ty = d[5];
        if (e.isBoss) g.boss = e;
      });
      g.foes = g.foes.filter(function (e) { return seen[e.netId]; });
      if (g.boss && !seen[g.boss.netId]) g.boss = null;
      g.netShots = m.s;
      g.netRocks = m.r;
    },

    /* ---- 每帧 ---- */

    foeTick: function (e, dt) {
      var k = Math.min(1, dt * 16);
      e.x += (e.tx - e.x) * k;
      e.y += (e.ty - e.y) * k;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.hurtT = Math.max(0, e.hurtT - dt);
      e.lungeT = Math.max(0, e.lungeT - dt);
      e.atkAnim = Math.max(0, e.atkAnim - dt);
      if (e.dead) e.deathT = Math.max(0, e.deathT - dt);
    },

    foeHit: function (g, e, dmg, dir, heavy) {
      e.hitFlash = 0.18;
      g.number(e.x, e.y - e.h - 12, Math.round(dmg), "#ffe08a");
      this.send({ t: "hit", id: e.netId, dmg: dmg, dir: dir, heavy: !!heavy });
    },

    snapshot: function (g) {
      var f = g.foes.map(function (e) {
        var row = [e.netId, e.key, e.isBoss ? 1 : 0, e.elite ? 1 : 0];
        for (var i = 0; i < FOE.length; i++) row.push(e[FOE[i]]);
        return row;
      });
      var s = g.shots.filter(function (q) { return q.owner === "foe"; }).map(function (q) { return [q.x, q.y, q.vx, q.vy, q.r, q.kind]; });
      this.send({ t: "w", f: f, s: s, r: g.rocks.map(function (r) { return r.x; }) });
    },

    playerState: function (g) {
      var pl = g.player, s = {};
      for (var k in pl) if (typeof pl[k] === "number" || typeof pl[k] === "boolean") s[k] = pl[k];
      s.weaponId = pl.weaponId;
      var b = g.shots.filter(function (q) { return q.owner === "hero"; }).map(function (q) { return [q.x, q.y, q.vx, q.vy, q.r, q.kind]; });
      this.send({ t: "p", s: s, b: b, pet: pl.pet });
    },

    tick: function (g, dt) {
      if (!g.coop) return;
      var gh = g.ghost, pl = g.player;
      if (gh) {
        gh.hitCd = Math.max(0, gh.hitCd - dt);
        var far = Math.abs(gh.tx - gh.x) > 240;
        gh.x = far ? gh.tx : U.lerp(gh.x, gh.tx, Math.min(1, dt * 16));
        gh.y = far ? gh.ty : U.lerp(gh.y, gh.ty, Math.min(1, dt * 16));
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
      this.sendT -= dt;
      if (this.sendT > 0) return;
      this.sendT = SEND_GAP;
      this.playerState(g);
      if (!g.netGuest && !g.duel) this.snapshot(g);
    },

    draw: function (ctx, g, t) {
      (g.netRocks || []).forEach(function (x) {
        ctx.fillStyle = "rgba(255,120,60," + (0.25 + Math.sin(t * 20) * 0.1) + ")";
        ctx.fillRect(x - 26, 0, 52, g.room.floor * W.T);
      });
      (g.netShots || []).forEach(function (q) { W.Props.shot(ctx, { x: q[0], y: q[1], vx: q[2], vy: q[3], r: q[4], kind: q[5], owner: "foe" }); });
      var gh = g.ghost;
      if (!gh) return;
      G.Art.drawHero(ctx, gh, t);
      W.Pets.draw(ctx, gh, t);
      gh.shots.forEach(function (q) { W.Props.shot(ctx, { x: q[0], y: q[1], vx: q[2], vy: q[3], r: q[4], kind: q[5], owner: "hero" }); });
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

  N.importSave();
  N.probe();
})();
