/* 挑战：副本爬塔、无尽竞技场、Boss 连战共用的流程。层间三选一祝福，祝福只在本次挑战内有效 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T;
  var ROOMS = ["rift_a", "rift_b", "rift_c"];
  var POOLS = [
    ["rat", "slime", "wolf"],
    ["wolf", "imp", "spider", "slime"],
    ["cinderhound", "imp", "spider", "dragonspawn"],
    ["dragonspawn", "scaleguard", "cinderhound", "spider"],
    ["golem", "scaleguard", "dragonspawn", "imp"]
  ];

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function A() { return W.TUNE.ARENA; }

  W.Run = {
    list: function (g) {
      var R = W.TUNE.RUNS;
      return Object.keys(R).map(function (id) {
        return { id: id, def: R[id], locked: !!R[id].needs && !g.flags[R[id].needs] };
      });
    },

    start: function (g, id) {
      var pl = g.player, def = W.TUNE.RUNS[id];
      var run = { id: id, def: def, floor: 0, wave: 0, waves: [], pause: 1.2, uid: 0, over: false, boss: null, bossUp: false };
      if (def.kind === "rift" && !W.Rift.begin(g, run)) { g.toast = "没有烬钥"; g.toastT = 2.5; G.Sound.play("click"); return false; }
      g.run = run;
      pl.boons = [];
      pl.recalc();
      pl.refill();
      pl.ember = 0;
      if (def.kind === "deep") g.run.floor = W.Deep.startFloor(g) - 1;
      this.advance(g);
    },

    // 不走挑战流程的入口，列在同一张表里
    extra: function (g) {
      return [
        { id: "ng", def: { kind: "ng", name: "再燃", desc: "保留养成，从城门重走主线，敌人更强", lock: "先走完第二幕" }, locked: !g.flags.act2_done },
        { id: "duel", def: { kind: "duel", name: "决斗", desc: "和匹配到的玩家三局两胜" }, locked: false }
      ];
    },

    bossFor: function (r) {
      var d = r.def;
      if (d.kind === "rift") return null;
      if (d.kind === "deep") return W.Deep.boss(r);
      if (d.kind === "rush") return d.stages[r.floor - 1];
      if (d.kind === "endless") return r.floor % A().bossEvery ? null : A().bosses[(r.floor / A().bossEvery - 1) % A().bosses.length];
      return d.kind === "tower" && r.floor === d.floors ? d.boss : null;
    },

    total: function (r) {
      var d = r.def;
      return d.kind === "rush" ? d.stages.length : d.kind === "tower" ? d.floors : Infinity;
    },

    // 打完一轮首领算一圈
    lap: function (r) { return Math.floor((r.floor - 1) / (A().bossEvery * A().bosses.length)); },

    arenaPower: function (r) {
      var a = A(), f = r.floor;
      return (1 + a.linear * (Math.min(f, a.linearTo) - 1)) * Math.pow(a.growth, Math.max(0, f - a.linearTo)) * (1 + a.lap * this.lap(r));
    },

    // 敌人强度随层数上涨；联机时再乘一个系数，两个人不能白打
    power: function (g, r) {
      var d = r.def;
      if (d.kind === "deep") return W.Deep.power(g, r);
      if (d.kind === "rift") return W.Rift.power(g, r);
      var k = d.kind === "endless" ? this.arenaPower(r) : 1 + 0.06 * (r.floor - 1);
      return d.scale * k * (g.coop ? W.TUNE.COOP_SCALE : 1);
    },

    advance: function (g) {
      var r = g.run, endless = r.def.kind === "endless";
      r.floor++;
      r.wave = 0; r.pause = 1.2; r.bossUp = false;
      r.boss = this.bossFor(r);
      r.waves = r.boss ? [] : this.waves(r);
      if (endless) g.boss = null; // 竞技场不换房，上一位首领的血条要自己清
      if (!endless || r.floor === 1) {
        g.enter(r.def.kind === "deep" ? W.Deep.room(r) : r.def.kind === "rift" ? W.Rift.room(r) : ROOMS[(r.floor - 1) % ROOMS.length], [5, 12]);
        g.foes = [];
      }
      g.toast = "第 " + r.floor + (endless ? " 波" : " 层") + (r.boss ? " · 首领" : "");
      g.toastT = 2.2;
      if (W.Net) W.Net.floorStart(g);
    },

    waves: function (r) {
      var d = r.def, endless = d.kind === "endless";
      if (d.kind === "deep") return W.Deep.waves(r);
      if (d.kind === "rift") return [];
      var pools = endless ? POOLS.concat(A().pools) : POOLS;
      var tier = Math.min(pools.length - 1, (d.pool || 0) + Math.floor((r.floor - 1) / (endless ? 3 : 2)));
      var out = [], rounds = endless ? (r.floor >= A().doubleFrom ? 2 : 1) : 2, rate = this.eliteRate(r);
      for (var i = 0; i < rounds; i++) {
        var list = [], n = endless ? this.waveSize(r) : 2 + i + (r.floor > 2 ? 1 : 0);
        for (var k = 0; k < n; k++) {
          // 两侧交替刷，别让人被包在中间躲不开
          list.push({ id: pick(pools[tier]), x: k % 2 ? U.rand(20, 26) : U.rand(4, 10), elite: r.floor >= A().eliteFrom && Math.random() < rate });
        }
        out.push(list);
      }
      return out;
    },

    waveSize: function (r) {
      var a = A();
      return r.floor < a.eliteFrom ? a.foes - 1 : Math.min(a.foesMax, a.foes + Math.floor(r.floor / a.foesEvery));
    },

    eliteRate: function (r) {
      var a = A();
      if (r.def.kind !== "endless") return 0.18;
      return Math.min(a.eliteMax, a.elite + a.eliteStep * Math.max(0, r.floor - a.eliteFrom));
    },

    affixCount: function (r) {
      return A().affixFrom.filter(function (w) { return r.floor >= w; }).length;
    },

    // 深根和烬渊的精英带一队小怪，词缀相同
    squad: function (g, e, r) {
      if (r.def.kind !== "deep" && r.def.kind !== "rift") return;
      for (var i = 0; i < W.TUNE.HORDE.squad; i++) {
        var m = new W.Enemy(W.TUNE.HORDE.minion, e.x + (i % 2 ? 60 : -60), e.y, false);
        this.adopt(g, m, r);
        if (e.affix) W.Affix.give(m, e.affix.slice());
      }
    },

    // 第二圈起首领带小怪
    escort: function (g, r) {
      if (r.def.kind !== "endless" || !this.lap(r)) return;
      var pools = A().pools, list = [];
      for (var i = 0; i < A().escort; i++) list.push({ id: pick(pools[pools.length - 1]), x: i % 2 ? 24 : 6, elite: false });
      this.spawn(g, list);
    },

    adopt: function (g, e, r) {
      var k = this.power(g, r);
      W.Tier.dress(g, e);
      e.maxHp *= k; e.hp = e.maxHp; e.poiseMax *= k;
      e.t = Object.assign({}, e.t, { dmg: e.t.dmg * (1 + (k - 1) * 0.5) });
      e.hunt = true;
      if (r.def.kind === "deep") W.Deep.dress(g, e, r);
      if (r.def.kind === "endless" && !e.isBoss && this.affixCount(r)) W.Affix.dress(g, e, this.affixCount(r), true);
      e.slot = 300 + r.uid;
      e.netId = ++r.uid;
      g.foes.push(e);
      g.burst(e.x, e.y - 20, "#ff9a52", 16);
    },

    spawn: function (g, list) {
      var r = g.run, fl = g.room.floor * T;
      list.forEach(function (f) {
        var e = new W.Enemy(f.id, f.x * T, fl, false, f.elite);
        this.adopt(g, e, r);
        if (f.elite) this.squad(g, e, r);
      }, this);
    },

    spawnBoss: function (g, id) {
      var b = new W.Enemy(id, g.room.w * T * 0.72, g.room.floor * T, true);
      b.active = true;
      this.adopt(g, b, g.run);
      g.boss = b;
      g.bannerT = 3;
      G.Sound.play("boss");
    },

    update: function (g, dt) {
      var r = g.run;
      if (!r || r.over || r.hold || g.netGuest) return;
      if (r.def.kind === "rift") { W.Rift.update(g, dt); return; }
      if (g.foes.some(function (e) { return !e.dead; })) return;
      r.pause -= dt;
      if (r.pause > 0) return;
      if (r.boss && !r.bossUp) { r.bossUp = true; this.spawnBoss(g, r.boss); this.escort(g, r); return; }
      if (r.wave < r.waves.length) { this.spawn(g, r.waves[r.wave++]); r.pause = 0.8; return; }
      this.floorClear(g);
    },

    floorClear: function (g) {
      var r = g.run, endless = r.def.kind === "endless";
      if (endless) W.Quests.event(g, "wave", null, r.floor);
      if (r.floor >= this.total(r)) { this.finish(g, true); return; }
      if ((endless || r.def.kind === "deep") && r.floor % 3) { this.advance(g); return; }
      this.offerBoons(g);
    },

    offerBoons: function (g) {
      var all = W.TUNE.BOONS.slice(), out = [];
      while (out.length < 3) out.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
      g.boonList = out;
      g.mode = "boon";
      g.cursor = 0;
      if (W.Net) W.Net.boonOpen(g);
    },

    takeBoon: function (g, b) {
      var pl = g.player;
      if (b.flask) pl.flasks = Math.min(pl.flaskMax, pl.flasks + b.flask);
      else pl.boons.push(b);
      pl.recalcKeepRatio();
      pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.25);
      g.mode = "play";
      G.Sound.play("level");
      if (W.Net && W.Net.boonDone(g)) return;
      this.advance(g);
    },

    finish: function (g, win) {
      var r = g.run, pl = g.player, d = r.def;
      if (r.over) return;
      r.over = true;
      var endless = d.kind === "endless";
      var bosses = endless ? Math.floor((r.floor - 1) / A().bossEvery) : 0;
      var souls = Math.round((endless ? (r.floor - 1) * 60 + bosses * A().bossSouls : win ? d.reward.souls : 0) * W.Build.soulMul(pl));
      var wicks = W.Build.runWicks(d, win, r.floor - 1), deep = d.kind === "deep" ? W.Deep.settle(g, r) : null;
      if (deep) { souls = deep.souls; wicks = deep.wicks; }
      var rift = d.kind === "rift" ? W.Rift.settle(g, r, win) : null;
      if (rift) { souls = rift.souls; wicks = 0; }
      pl.souls += souls;
      pl.wicks += wicks;
      if (win) { g.flags["run_" + r.id] = true; W.Quests.event(g, "run", r.id, 1); }
      if (endless) g.flags.arena_best = Math.max(g.flags.arena_best || 0, r.floor - 1);
      g.result = { win: win, name: d.name, bosses: bosses, floor: endless ? r.floor - 1 : r.floor, souls: souls, wicks: wicks, endless: endless, best: g.flags.arena_best || 0, deep: !!deep, anomaly: !!(deep && deep.anomaly) };
      if (deep) { g.result.floor = r.floor - 1; g.result.best = W.Deep.best(g); }
      if (rift) { g.result.rift = rift; g.result.floor = r.riftLv; }
      g.mode = "runend";
      g.cursor = 0;
      G.Sound.play(win ? "level" : "death");
      if (W.Net) W.Net.runEnd(g, win);
    },

    exit: function (g) {
      var pl = g.player;
      g.run = null;
      g.boss = null;
      W.Camp.resetRun(g);
      if (W.Net) W.Net.leaveRun(g);
      pl.boons = [];
      pl.recalc();
      pl.refill();
      g.enter(g.fire.room, g.fire.at);
      g.mode = "play";
      g.writeSave();
    },

    // 通关第一幕：大厅解锁，此后可以从任何篝火回来
    unlockCamp: function (g) {
      g.flags.act1_done = true;
      g.flags.fire_camp = true;
      g.fire = { room: "camp", at: [10, 12] };
      g.player.refill();
      g.killed = {};
      g.enter("camp", [10, 12]);
      g.mode = "play";
      g.toast = "按 " + W.Settings.label("map") + " 打开营地总览";
      g.toastT = 8;
      g.writeSave();
    }
  };
})();
