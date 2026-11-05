/* 敌人配合：攻击令牌、绕后、精英号令、远程掩护。只在房主和单机上跑 */
(function () {
  "use strict";

  var G = window.G, W = G.World;

  function C() { return W.TUNE.COMBO; }
  function melee(e) { return !e.dead && !e.isBoss && e.t.ai !== "ranged" && e.t.ai !== "fly"; }

  W.Tactics = {
    attackers: function (g, self) {
      return g.foes.filter(function (e) { return e !== self && melee(e) && (e.state === "wind" || e.state === "act"); }).length;
    },

    // 同时只有几只近战出手，其余去绕后。精英不排队
    mayAttack: function (g, e) {
      if (!C().tactics || e.elite || e.isBoss) return true;
      if (this.attackers(g, e) < (g.room.area === "moss" ? C().token.horde : C().token.max)) return true;
      e.flankT = C().token.wait;
      return false;
    },

    flank: function (g, e, dt) {
      var t = e.target, want = t.x - (t.flip || 1) * C().token.behind, d = want - e.x, dir = d > 0 ? 1 : -1;
      e.flankT -= dt;
      e.dir = dir;
      if (Math.abs(d) < 24 || !W.Physics.groundAhead(e, g.room, dir)) { e.vx = 0; return; }
      e.vx = dir * e.t.speed;
      e.moving = true;
    },

    // 同伴没压上去时先别开火。等太久照样开，防止同伴卡在别处
    mayShoot: function (g, e, dt) {
      var c = C().cover, t = e.target;
      if (!C().tactics) return true;
      var pals = g.foes.filter(function (o) { return melee(o) && Math.abs(o.x - t.x) < c.far; });
      var pressed = !pals.length || pals.some(function (o) { return Math.abs(o.x - t.x) < c.near; });
      e.holdT = (e.holdT || 0) + dt;
      if (!pressed && e.holdT < c.hold) return false;
      e.holdT = 0;
      return true;
    },

    rally: function (g, e) {
      var c = C().rally;
      if (!C().tactics || !e.elite || e.isBoss || (e.rallyCd || 0) > 0) return false;
      var near = g.foes.filter(function (o) { return o !== e && !o.dead && !o.isBoss && Math.abs(o.x - e.x) < c.r; });
      if (!near.length) return false;
      e.rallyCd = c.cd;
      near.forEach(function (o) { o.rallyT = c.time; });
      g.number(e.x, e.y - e.h - 30, "号令", "#ff9a52");
      W.Feel.ring(g, e.x, e.y - e.h / 2, c.r * 0.6, "#ff9a52");
      return true;
    },

    // 返回这一帧的节奏倍率
    tick: function (e, dt) {
      e.rallyCd = Math.max(0, (e.rallyCd || 0) - dt);
      e.rallyT = Math.max(0, (e.rallyT || 0) - dt);
      return e.rallyT > 0 ? C().rally.speed : 1;
    }
  };
})();
