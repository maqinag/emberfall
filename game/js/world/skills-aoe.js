/* 清场技能：每位英雄两招大范围。伤害走 hitArea、shoot，联机和决斗不用单独处理 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var COL = { ripple: "#ffb04a", sweep: "#ffd27a", fan: "#d1e6b5", burst: "#ffc281", blizzard: "#bff2ff", inferno: "#ff8a3d" };

  function foesIn(g, x, y, r) {
    return g.foes.filter(function (e) { return !e.dead && e.active !== false && Math.abs(e.x - x) < r + e.w / 2 && Math.abs(e.y - y) < 170; });
  }

  W.SkillsAoe = {
    CAST: {
      ripple: function (p, g, pw, dir, d) {
        var x0 = p.x, y = p.y;
        function wave(i) {
          return function () {
            g.quake(x0 + dir * (i + 1) * d.step, y, d.step * 0.8, pw * d.mul);
            W.Feel.dust(g, x0 + dir * (i + 1) * d.step, y, 5);
          };
        }
        for (var i = 0; i < d.count; i++) W.Skills.later(p, i * d.gap, wave(i));
        G.Sound.play("heavy");
      },
      sweep: function (p, g, pw, dir, d) {
        g.hitArea(p.x - d.area, p.y - 120, d.area * 2, 130, pw * d.mul, dir, true);
        g.shake(10);
        G.Sound.play("heavy");
      },
      fan: function (p, g, pw, dir, d) {
        for (var i = 0; i < d.count; i++) {
          var a = (i / (d.count - 1) - 0.5) * d.spread;
          g.shoot({ x: p.x + dir * 30, y: p.y - 26, vx: dir * Math.cos(a) * 900, vy: Math.sin(a) * 900, r: 8, dmg: pw * d.mul, owner: "hero", kind: "arrow", vfx: "fan", life: 0.9, pierce: true });
        }
        G.Sound.play("arrow");
      },
      burst: function (p, g, pw, dir, d) {
        var v = W.Aim.velocity(g, p, dir, 820, p.x + dir * 30, p.y - 26);
        g.shoot({ x: p.x + dir * 30, y: p.y - 26, vx: v.vx, vy: v.vy, r: 12, dmg: pw * d.mul, owner: "hero", kind: "arrow", vfx: "burst", life: 1, blast: d.area, blastMul: 1, heavy: true });
        G.Sound.play("arrow");
      },
      blizzard: function (p, g, pw, dir, d, look) {
        var x = W.Aim.spot(g, p, dir, d.reach), y = p.y;
        if(look) look.centerX=x;
        function tick() {
          g.hitArea(x - d.area, y - 170, d.area * 2, 180, pw * d.mul, 0);
          foesIn(g, x, y, d.area).forEach(function (e) { g.chillFoe(e, d.chill); });
          W.Feel.ring(g, x, y - 40, d.area, COL.blizzard);
        }
        for (var i = 0; i < d.count; i++) W.Skills.later(p, i * d.gap, tick);
        G.Sound.play("ice");
      },
      inferno: function (p, g, pw, dir, d) {
        foesIn(g, p.x, p.y, d.area).forEach(function (e) { W.Status.add(g, e, "burn", pw * d.mul); });
        g.hitArea(p.x - d.area, p.y - 130, d.area * 2, 140, pw * d.mul, 0);
        g.shake(9);
        G.Sound.play("fire");
      }
    },

    // 只有画面。对方的技能也走这里
    fx: function (g, id, x, y, dir, look) {
      if (!COL[id]) return false;
      if (W.ArtPack.aoe(g, id, x, y, dir, look)) return true;
      var r = (look && look.area) || 200;
      W.Feel.ring(g, x, y - 40, r, COL[id]);
      W.Feel.ring(g, x, y - 40, r * 0.6, COL[id]);
      g.burst(x, y - 40, COL[id], 24);
      if(W.SkillVFX) W.SkillVFX.aoe(g,id,x,y,dir,look);
      return true;
    }
  };
})();
