/* 营地大厅：通关第一幕后走进营地就上线，能看到其他玩家。只显示，不影响玩法 */
(function () {
  "use strict";

  var G = window.G, W = G.World, S = W.NetSync, N;
  var SEND_GAP = 0.1, RETRY_GAP = 3, TIMEOUT = 5;

  function name(g) {
    var st = W.Cloud.state;
    return st && st.name ? st.name : g.player.def.name;
  }

  W.Hall = {
    myName: name,
    others: {}, joined: false, sendT: 0, retryT: 0, lastDraw: 0,

    active: function (g) {
      N = W.Net;
      return !!N.lan && !!g.room && g.room.id === "camp" && !!g.flags.act1_done && !g.run && !g.coop && !g.duel && !!g.player && g.mode !== "title" && g.mode !== "intro";
    },

    count: function () { return Object.keys(this.others).length; },
    clear: function () { this.others = {}; this.joined = false; },

    tick: function (g, dt) {
      N = W.Net;
      var on = this.active(g);
      if (!on) {
        if (this.joined) { N.send({ t: "leave" }); this.clear(); }
        return;
      }
      if (!N.ws) {
        this.retryT -= dt;
        if (this.retryT <= 0 && N.status !== "full") { this.retryT = RETRY_GAP; N.hero = g.player.id; N.connect(g); }
        return;
      }
      if (N.status !== "on" || N.peer) return;
      this.sendT -= dt;
      if (this.sendT > 0) return;
      this.sendT = SEND_GAP;
      this.joined = true;
      var p = g.player;
      N.send({ t: "hall", name: name(g), hero: p.id, ts: performance.now(), x: Math.round(p.x), y: Math.round(p.y), vx: Math.round(p.vx), vy: Math.round(p.vy), flip: p.flip, air: !!p.air, onGround: !!p.onGround, w: p.weaponId, appearance: W.Skins.appearance(p) });
    },

    update: function (m) {
      var o = this.others[m.id], now = performance.now();
      if (!o || o.id !== m.hero) {
        var keep = o;
        o = this.others[m.id] = new W.Player(m.hero);
        o.track = S.track(); o.clock = S.clock(); o.shots = [];
        o.x = keep ? keep.x : m.x; o.y = keep ? keep.y : m.y;
      }
      if ((W.TUNE.HERO_WEAPONS[o.id] || []).indexOf(m.w) >= 0 && m.w !== o.weaponId) o.equip(m.w);
      W.Skins.applyRemote(o, m.appearance);
      o.netName = m.name;
      o.seen = now;
      S.note(o.clock, m.ts, now);
      S.push(o.track, m.ts, m.x, m.y, { vx: m.vx, vy: m.vy, flip: m.flip, air: m.air, onGround: m.onGround });
    },

    gone: function (id) { delete this.others[id]; },

    draw: function (ctx, g, t) {
      if (!this.active(g)) return;
      var now = performance.now(), dt = Math.min(0.1, (now - this.lastDraw) / 1000), self = this;
      this.lastDraw = now;
      Object.keys(this.others).forEach(function (id) {
        var o = self.others[id];
        if (now - o.seen > TIMEOUT * 1000) { delete self.others[id]; return; }
        S.ghostStep(o, S.at(o.clock, now), dt);
        G.Art.drawHero(ctx, o, t);
        ctx.font = "600 14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffd98a";
        ctx.fillText(o.netName || "", o.x, o.y - o.h - 22);
      });
    }
  };
})();
