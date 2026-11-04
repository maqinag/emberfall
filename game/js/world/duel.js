/* 决斗：两名玩家三局两胜。攻击方上报，受击方在本地判定，所以格挡、闪避和弹反都算数。
   血量和伤害基数统一，等级高不等于赢 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, K = W.HUD.kit;
  var ROOM = "rift_c", COUNT = 3, WIN_ROUNDS = 2, PARRY_STUN = 1;

  function spawn(g) { return W.Net.role === "host" ? [6, 12] : [23, 12]; }

  W.Duel = {
    begin: function (g) {
      var pl = g.player, rule = W.TUNE.DUEL;
      g.coop = true;
      g.netGuest = false; // 决斗没有敌人，双方对等
      g.ghost = W.Net.makeGhost(W.Net.peerHero || "ranger");
      g.netShots = []; g.netRocks = [];
      g.duel = { round: 0, me: 0, them: 0, count: 0, over: false };
      pl.boons = [];
      pl.recalc();
      pl.boons = [{ hp: rule.hp / pl.maxHp }];
      pl.recalc();
      g.enter(ROOM, spawn(g));
      g.foes = [];
      this.nextRound(g);
      g.mode = "play";
    },

    nextRound: function (g) {
      var d = g.duel, pl = g.player, at = spawn(g);
      d.round = d.me + d.them + 1; // 同时倒下会连走两次，局数从比分算才不跳号
      d.count = COUNT;
      pl.refill();
      pl.flasks = 0; // 喝药能拖成消耗战，决斗里不许
      pl.ember = 0;
      pl.place(at[0] * T + T / 2, at[1] * T);
      pl.flip = W.Net.role === "host" ? 1 : -1;
      if (g.ghost) g.ghost.downed = false;
      g.shots = [];
    },

    update: function (g, dt) {
      var d = g.duel;
      if (!d || d.over || d.count <= 0) return;
      d.count = Math.max(0, d.count - dt);
      g.player.stun = Math.max(g.player.stun, 0.06);
    },

    // 打中对手的判定框就上报。伤害换算成倍率，到对方那边再乘统一基数
    hit: function (g, box, dmg, dir, heavy) {
      var gh = g.ghost, d = g.duel;
      if (!gh || d.over || d.count > 0 || gh.downed) return false;
      if (!W.Physics.overlap(gh.x - gh.w / 2, gh.y - gh.h, gh.w, gh.h, box)) return false;
      W.Net.send({ t: "dhit", mul: dmg / g.player.power() * W.Skills.duelMul(g.player), x: g.player.x, dir: dir || g.player.flip, heavy: !!heavy });
      W.Feel.spark(g, gh.x, gh.y - gh.h * 0.55, dir || 1);
      g.shake(heavy ? 5 : 2);
      g.hitstop(heavy ? 0.07 : 0.04);
      G.Sound.play("hit");
      return true;
    },

    struck: function (g, m) {
      var pl = g.player, rule = W.TUNE.DUEL;
      if (!g.duel || g.duel.count > 0) return;
      pl.takeHit(m.mul * rule.base, m.x, g, { duel: true, state: "act", atkDir: m.dir, unblock: false });
    },

    parried: function (g) {
      var pl = g.player;
      pl.stun = PARRY_STUN;
      pl.atkAnim = 0;
      g.number(pl.x, pl.y - 96, "被弹反", "#ff9a6a");
      g.shake(6);
    },

    lost: function (g) {
      W.Net.send({ t: "dlose" });
      this.score(g, false);
    },

    score: function (g, won) {
      var d = g.duel;
      if (!d || d.over) return;
      if (won) d.me++; else d.them++;
      if (d.me >= WIN_ROUNDS || d.them >= WIN_ROUNDS) { this.end(g, won); return; }
      g.toast = won ? "这一局你赢了" : "这一局你输了";
      g.toastT = 2.4;
      this.nextRound(g);
    },

    end: function (g, won) {
      var d = g.duel, pl = g.player, prize = won ? W.Build.duelPrize(g) : { souls: 0, wicks: 0 };
      d.over = true;
      pl.souls += prize.souls;
      pl.wicks += prize.wicks;
      if (won) {
        g.flags.duel_wins = (g.flags.duel_wins || 0) + 1;
        W.Quests.event(g, "duel", null, 1);
      }
      g.result = { win: won, duel: true, name: "决斗", me: d.me, them: d.them, souls: prize.souls, wicks: prize.wicks, capped: won && !prize.souls, wins: g.flags.duel_wins || 0 };
      g.mode = "runend";
      g.cursor = 0;
      G.Sound.play(won ? "level" : "death");
    },

    hud: function (ctx, g) {
      var d = g.duel;
      if (!d) return;
      K.text(ctx, "第 " + d.round + " 局    " + d.me + " : " + d.them, 640, 92, "600 24px " + K.SERIF, "#efe2c4", "center");
      // 场地比一屏宽，对手跑出画面时要知道他在哪边
      var gh = g.ghost, sx = gh ? (gh.x - g.cam.x) * W.Stage.Z : 640;
      if (sx < 0 || sx > 1280) {
        var x = sx < 0 ? 30 : 1250, dir = sx < 0 ? -1 : 1;
        ctx.fillStyle = "#ff9a52";
        ctx.beginPath();
        ctx.moveTo(x + dir * 16, 360); ctx.lineTo(x - dir * 8, 342); ctx.lineTo(x - dir * 8, 378);
        ctx.closePath();
        ctx.fill();
        K.text(ctx, "对手", x - dir * 8, 402, "600 15px " + K.SANS, "#ff9a52", "center");
      }
      if (d.count > 0) K.text(ctx, String(Math.ceil(d.count)), 640, 300, "700 88px " + K.SERIF, "#ffd98a", "center");
    }
  };
})();
