/* 支线：NPC 接取或委托板接取。进度放在 flags 里随存档走，事件由战斗和交互上报 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  var LIST = {
    lamp_oil: {
      giver: "atai", after: "talk_atai_first", title: "添灯油", who: "阿苔",
      desc: "灯油见底了。击败 12 只怪物，把灯油带回来。",
      goal: { ev: "kill", n: 12 }, reward: { souls: 300 }, offer: "q_lamp_offer", done: "q_lamp_done"
    },
    lost_names: {
      giver: "wenqiu", after: "talk_wenqiu", title: "烧掉的名字", who: "闻秋",
      desc: "书记说密室墙后还有一间书库。找到它，读那块碑。",
      goal: { ev: "read", key: "stele_archive", n: 1 }, reward: { talent: 1 }, offer: "q_names_offer", done: "q_names_done"
    },
    bad_debt: {
      giver: "peddler", title: "坏账", who: "灰商",
      desc: "有三个赖账的家伙。击败 3 只精英。",
      goal: { ev: "elite", n: 3 }, reward: { souls: 600 }, offer: "q_debt_offer", done: "q_debt_done"
    },
    deep_walk: {
      giver: "board", title: "下到回廊", who: "委托板",
      desc: "通关余烬回廊浅层。",
      goal: { ev: "run", key: "corridor1", n: 1 }, reward: { souls: 600 }
    },
    ten_waves: {
      giver: "board", title: "站到最后", who: "委托板",
      desc: "在燃烬竞技场撑过 10 波。",
      goal: { ev: "wave", n: 10, best: true }, reward: { flask: 1 }
    },
    two_kings: {
      giver: "board", title: "再杀一次", who: "委托板",
      desc: "通关 Boss 连战。",
      goal: { ev: "run", key: "rush", n: 1 }, reward: { talent: 1 }
    },
    together: {
      giver: "board", title: "同路人", who: "委托板",
      desc: "和朋友联机打完一次副本。",
      goal: { ev: "coop", n: 1 }, reward: { souls: 800 }
    },
    first_pet: {
      giver: "board", title: "认一只灯灵", who: "委托板",
      desc: "在灯灵窝领养一只灯灵。",
      goal: { ev: "pet", n: 1 }, reward: { souls: 300 }
    },
    first_duel: {
      giver: "board", title: "石上论高下", who: "委托板",
      desc: "在裂隙匹配一场决斗并赢下来。",
      goal: { ev: "duel", n: 1 }, reward: { souls: 500 }
    },
    first_build: {
      giver: "board", title: "第一根梁", who: "委托板",
      desc: "在修缮台修好任意一处。",
      goal: { ev: "build", n: 1 }, reward: { souls: 400 }
    },
    moss_bugs: {
      giver: "board", title: "灭光", who: "委托板", after: "elements",
      desc: "击败 10 群噬光虫。",
      goal: { ev: "kill", key: "swarm", n: 10 }, reward: { souls: 800 }
    },
    moss_wood: {
      giver: "board", title: "伐木", who: "委托板", after: "elements",
      desc: "击败 5 只苔甲树精。",
      goal: { ev: "kill", key: "treant", n: 5 }, reward: { talent: 1 }
    },
    moss_names: {
      giver: "board", title: "五个名字", who: "委托板", after: "elements",
      desc: "在苔庭找到全部 5 条名根。怎么处置它们，由你决定。",
      goal: { ev: "name", n: 5 }, reward: { souls: 1200 }
    },
    moss_king: {
      giver: "board", title: "问问树", who: "委托板", after: "elements",
      desc: "击败林中古王。",
      goal: { ev: "kill", key: "forestking", n: 1 }, reward: { talent: 2 }
    }
  };

  W.Quests = {
    LIST: LIST,

    state: function (g, id) { return g.flags["q_" + id]; },

    ready: function (g, id) {
      var s = this.state(g, id);
      return !!s && !s.done && s.n >= LIST[id].goal.n;
    },

    // 接取前就做到的事也算数，否则玩家得重跑一遍
    prior: function (g, q) {
      var e = q.goal;
      if (e.ev === "read") return g.flags["read_" + e.key] ? 1 : 0;
      if (e.ev === "run") return g.flags["run_" + e.key] ? 1 : 0;
      if (e.ev === "wave") return g.flags.arena_best || 0;
      if (e.ev === "pet") return Object.keys(g.player.pets).length ? 1 : 0;
      if (e.ev === "duel") return g.flags.duel_wins ? 1 : 0;
      if (e.ev === "build") return Object.keys(g.player.build).length ? 1 : 0;
      return 0;
    },

    start: function (g, id) {
      g.flags["q_" + id] = { n: Math.min(LIST[id].goal.n, this.prior(g, LIST[id])), done: false };
      g.toast = "新任务：" + LIST[id].title;
      g.toastT = 3.5;
      G.Sound.play("loot");
      g.writeSave();
    },

    turnIn: function (g, id) {
      this.state(g, id).done = true;
      g.toast = "任务完成：" + LIST[id].title + "。" + g.grant(LIST[id].reward);
      g.toastT = 5;
      G.Sound.play("level");
      g.writeSave();
    },

    // NPC 优先交任务，其次发新任务。返回 true 表示这次交谈被任务占用
    talk: function (g, who, object) {
      var ids = Object.keys(LIST), i, id, q;
      for (i = 0; i < ids.length; i++) {
        id = ids[i]; q = LIST[id];
        if (q.giver === who && this.ready(g, id)) { this.turnIn(g, id); g.say(q.done, false, object); return true; }
      }
      for (i = 0; i < ids.length; i++) {
        id = ids[i]; q = LIST[id];
        if (q.giver === who && !this.state(g, id) && (!q.after || g.flags[q.after])) { this.start(g, id); g.say(q.offer, false, object); return true; }
      }
      return false;
    },

    event: function (g, ev, key, amount) {
      if (ev === "read") g.flags["read_" + key] = true;
      Object.keys(LIST).forEach(function (id) {
        var q = LIST[id], s = this.state(g, id), e = q.goal;
        if (!s || s.done || e.ev !== ev || (e.key && e.key !== key) || s.n >= e.n) return;
        s.n = Math.min(e.n, e.best ? Math.max(s.n, amount) : s.n + (amount || 1));
        if (s.n >= e.n) { g.toast = "任务目标达成：" + q.title + "，回去找" + q.who; g.toastT = 4; G.Sound.play("loot"); }
      }, this);
    },

    board: function (g) {
      W.Rotate.refresh(g);
      return Object.keys(LIST).filter(function (id) { return LIST[id].giver === "board" && (!LIST[id].after || g.flags[LIST[id].after]); });
    },

    journal: function (g) {
      return Object.keys(LIST).filter(function (id) { return this.state(g, id); }, this);
    },

    // 能交付的排最前，已完成的沉到最后，其余保持原顺序
    rows: function (g) {
      var self = this, list = g.questBoard ? this.board(g) : this.journal(g);
      function rank(id) {
        var s = self.state(g, id);
        return self.ready(g, id) ? 0 : s && s.done ? 2 : 1;
      }
      return list.map(function (id, i) { return { id: id, i: i, r: rank(id) }; })
        .sort(function (a, b) { return a.r - b.r || a.i - b.i; })
        .map(function (x) { return x.id; });
    },

    open: function (g, board) {
      g.questBoard = board;
      g.questBack = g.mode;
      g.mode = "quests";
      g.cursor = 0;
      g.questTop = 0;
    }
  };
})();
