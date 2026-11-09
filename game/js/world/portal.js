/* 烬门：外出时读条回营地，门留在营地，穿回去接着打。位置存在 flags.portal，下线也不丢 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T;

  function C() { return W.TUNE.PORTAL; }

  W.Portal = {
    can: function (g) {
      var boss = g.boss && g.boss.active && !g.boss.dead;
      return !!g.flags.act1_done && !g.run && !g.coop && !g.duel && !g.arena && !boss && g.room.id !== "camp";
    },

    start: function (g, p) {
      if (!this.can(g)) { g.toast = "现在开不了烬门"; g.toastT = 1.5; G.Sound.play("click"); return false; }
      p.portalT = C().time;
      G.Sound.play("charge");
      return true;
    },

    cancel: function (p) { p.portalT = 0; },

    tick: function (p, g, dt, inp) {
      if (inp.portalPress && !(p.portalT > 0)) { this.start(g, p); return; }
      if (!(p.portalT > 0)) return;
      if (p.stun > 0 || p.rollT > 0 || p.atkAnim > 0 || Math.abs(p.vx) > 40 || !p.onGround) { this.cancel(p); return; }
      p.portalT -= dt;
      if (p.portalT <= 0) this.open(g, p);
    },

    open: function (g, p) {
      p.portalT = 0;
      g.flags.portal = { room: g.room.id, at: [Math.floor(p.x / T), Math.round(p.y / T)] };
      g.enter("camp", [C().x, 12]);
      g.toast = "烬门开着，随时可以回去";
      g.toastT = 3;
      G.Sound.play("heal");
      g.writeSave();
    },

    back: function (g) {
      var to = g.flags.portal;
      if (!to) return false;
      g.flags.portal = null;
      g.go({ to: to.room, at: to.at });
      return true;
    },

    hud: function (ctx, p) {
      if (!(p.portalT > 0)) return;
      var K = W.HUD.kit, k = 1 - p.portalT / C().time;
      W.ReactionArt.charge(ctx, k);
      K.text(ctx, "烬门", 640, 520, "600 18px " + K.SERIF, "#ffd98a", "center");
      ctx.fillStyle = "#2e2a30";
      ctx.fillRect(540, 530, 200, 8);
      ctx.fillStyle = "#ff9a3a";
      ctx.fillRect(540, 530, 200 * k, 8);
    },

    art: function (ctx, x, y, t) {
      var im = W.ArtPack.cycle("emberdoor", t, 10);
      if (im) { ctx.drawImage(im, x - 64, y - 192, 128, 192); return; }
      var r = 34 + Math.sin(t * 3) * 3;
      ctx.save();
      ctx.translate(x, y - 56);
      ctx.scale(0.62, 1);
      ctx.fillStyle = "rgba(255,138,61,0.28)";
      ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#2a1208";
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = "#ffb04a";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
      ctx.restore();
    }
  };
})();
