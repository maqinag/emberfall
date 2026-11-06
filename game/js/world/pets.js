/* 灯灵：末灯余温孵出的小东西。领养后跟着主人走主线、挑战和联机；决斗里只跟随，不参战 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, T = W.T, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var LIT = "#ffd98a", SOFT = "#a89878", HEAD = "#efe2c4";
  var MAX_LEVEL = 3, BITE_RANGE = 260;

  function state(owner) {
    if (!owner.petS) owner.petS = { x: owner.x - 50, y: owner.y, cd: 0, bite: 0, dir: 1 };
    return owner.petS;
  }

  function nearestFoe(g, pl) {
    var best = null, bd = BITE_RANGE;
    g.foes.forEach(function (e) {
      var d = Math.abs(e.x - pl.x);
      if (!e.dead && e.active !== false && d < bd && Math.abs(e.y - pl.y) < 140) { bd = d; best = e; }
    });
    return best;
  }

  var P = W.Pets = {
    def: function (id) { return W.TUNE.PETS[id]; },
    level: function (p, id) { return p.pets[id] || 0; },

    // 0 表示已满级
    cost: function (p, id) {
      var lv = this.level(p, id);
      if (lv >= MAX_LEVEL) return 0;
      return lv ? 500 * lv * lv : this.def(id).cost;
    },

    buy: function (g, id) {
      var pl = g.player, c = this.cost(pl, id);
      if (!c || pl.souls < c) { G.Sound.play("click"); return false; }
      pl.souls -= c;
      var first = !pl.pets[id];
      pl.pets[id] = this.level(pl, id) + 1;
      if (first) {
        if (!pl.pet) pl.pet = id;
        W.Quests.event(g, "pet", id, 1);
      }
      g.toast = first ? this.def(id).name + " 跟上了你" : this.def(id).name + " 升到 " + pl.pets[id] + " 级";
      g.toastT = 3;
      G.Sound.play("level");
      g.writeSave();
      return true;
    },

    equip: function (g, id) {
      var pl = g.player;
      if (!pl.pets[id]) return;
      pl.pet = pl.pet === id ? null : id;
      G.Sound.play("click");
      g.writeSave();
    },

    follow: function (owner, dt) {
      if (!owner.pet) return;
      var s = state(owner), fly = this.def(owner.pet).fly;
      var k = Math.min(1, dt * 6), oldX=s.x;
      s.x = U.lerp(s.x, owner.x - owner.flip * 54, k);
      s.y = U.lerp(s.y, owner.y - (fly ? 62 : 0), Math.min(1, dt * 10));
      s.dir = owner.flip;
      s.moving = Math.abs(s.x-oldX) > .15;
      s.bite = Math.max(0, s.bite - dt);
      s.heal = Math.max(0, (s.heal||0) - dt);
      s.guard = Math.max(0, (s.guard||0) - dt);
    },

    update: function (g, dt) {
      var pl = g.player;
      this.follow(pl, dt);
      if (g.ghost) this.follow(g.ghost, dt);
      if (!pl.pet || pl.downed) return;
      var s = state(pl), d = this.def(pl.pet), lv = this.level(pl, pl.pet);
      s.cd = Math.max(0, s.cd - dt);
      if (g.duel || d.skill !== "bite" || s.cd > 0) return;
      var e = nearestFoe(g, pl);
      if (!e) return;
      s.cd = d.gap;
      s.bite = 0.25;
      s.x = e.x - (e.x > pl.x ? 24 : -24);
      s.y = e.y;
      e.damage(pl.power() * d.mul[lv - 1], e.x > pl.x ? 1 : -1, g);
      g.burst(e.x, e.y - e.h / 2, "#ff9a52", 8);
    },

    // 石龟替主人挡一下。返回 true 表示这一击被吃掉了
    shield: function (pl, g) {
      if (!pl.pet || g.duel || !pl.pets) return false;
      var d = this.def(pl.pet);
      if (d.skill !== "guard") return false;
      var s = state(pl);
      if (s.cd > 0) return false;
      s.cd = d.gap[this.level(pl, pl.pet) - 1];
      s.guard = 0.7;
      pl.iframe = Math.max(pl.iframe, 0.5);
      g.burst(pl.x, pl.y - 40, "#9ad0ff", 22);
      g.number(pl.x, pl.y - 96, "石龟挡下", "#9ad0ff");
      G.Sound.play("guard");
      return true;
    },

    onKill: function (g) {
      var pl = g.player;
      if (!pl.pet || this.def(pl.pet).skill !== "heal") return;
      state(pl).heal = 0.7;
      pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * this.def(pl.pet).heal[this.level(pl, pl.pet) - 1]);
      g.burst(pl.x, pl.y - 40, "#ffe6a8", 8);
    },

    draw: function (ctx, owner, t) {
      if (!owner.pet) return;
      var s = state(owner);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.dir, 1);
      W.Wish.tint(ctx, owner);
      if (!W.PetArt.draw(ctx, owner.pet, t, s)) ART[owner.pet](ctx, t, s.bite > 0);
      ctx.filter = "none";
      ctx.restore();
    }
  };

  function flame(ctx, x, y, r, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, "rgba(255,190,110,0.85)");
    g.addColorStop(1, "rgba(255,120,50,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(t * 9) * 0.8, r * 0.2, r * 0.32, 0, 0, 7);
    ctx.fill();
  }

  var ART = {
    fox: function (ctx, t, bite) {
      var b = Math.abs(Math.sin(t * 8)) * 2;
      ctx.fillStyle = "#c8682c";
      ctx.beginPath();
      ctx.ellipse(-2, -15 - b, 15, 9, 0, 0, 7);
      ctx.fill();
      ctx.fillRect(-12, -9, 4, 9);
      ctx.fillRect(6, -9, 4, 9);
      ctx.beginPath();
      ctx.moveTo(10, -26 - b); ctx.lineTo(13, -36 - b); ctx.lineTo(18, -28 - b); ctx.lineTo(23, -36 - b); ctx.lineTo(24, -25 - b);
      ctx.lineTo(bite ? 34 : 30, -18 - b); ctx.lineTo(18, -13 - b);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1a1014";
      ctx.fillRect(21, -24 - b, 2.5, 2.5);
      flame(ctx, -21, -22 - b, 12, t);
    },
    moth: function (ctx, t) {
      var f = 0.5 + Math.abs(Math.sin(t * 13)) * 0.7, y = Math.sin(t * 2.4) * 5;
      flame(ctx, 0, y, 18, t);
      ctx.fillStyle = "rgba(240,220,180,0.85)";
      [-1, 1].forEach(function (d) {
        ctx.beginPath();
        ctx.ellipse(d * 10, y - 3, 11 * f, 7, d * 0.5, 0, 7);
        ctx.fill();
      });
      ctx.fillStyle = "#3a2a20";
      ctx.fillRect(-1.5, y - 8, 3, 15);
    },
    turtle: function (ctx, t) {
      var a = 0.5 + Math.sin(t * 2) * 0.3;
      ctx.fillStyle = "#5a5462";
      ctx.fillRect(-16, -7, 6, 7);
      ctx.fillRect(10, -7, 6, 7);
      ctx.beginPath();
      ctx.arc(21, -11, 6.5, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#3e3a46";
      ctx.beginPath();
      ctx.ellipse(0, -9, 19, 14, 0, 3.14, 6.29);
      ctx.fill();
      ctx.fillRect(-19, -10, 38, 4);
      ctx.strokeStyle = "rgba(150,210,255," + a + ")";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, -11); ctx.lineTo(-3, -19); ctx.lineTo(5, -12); ctx.lineTo(11, -17);
      ctx.stroke();
      ctx.fillStyle = "#1a1014";
      ctx.fillRect(23, -13, 2, 2);
    }
  };

  W.HubArt.nest = function (ctx, x, y, t) {
    if (W.PetArt.drawNest(ctx,x,y)) return;
    ctx.fillStyle = "#3a3640";
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 46, 13, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#6a5230";
    ctx.beginPath();
    ctx.ellipse(x, y - 15, 38, 9, 0, 0, 7);
    ctx.fill();
    [[-15, 0.1], [2, 1.7], [18, 3.1]].forEach(function (e) {
      var a = 0.6 + Math.sin(t * 2 + e[1]) * 0.3;
      ctx.fillStyle = "rgba(255,190,110," + a + ")";
      ctx.beginPath();
      ctx.ellipse(x + e[0], y - 23, 8, 11, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = "#3a2418";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });
    flame(ctx, x, y - 30, 40, t);
  };

  W.Modes.pets = {
    update: function (g) {
      var ids = Object.keys(W.TUNE.PETS), inp = g.input, pl = g.player;
      g.menu(ids.length + 1, "up", "down");
      if (inp.pausePress || (inp.interactPress && g.cursor === ids.length)) { g.mode = "play"; return; }
      var id = ids[g.cursor];
      if (!id) return;
      if (inp.interactPress) { if (pl.pets[id]) P.equip(g, id); else P.buy(g, id); }
      if (inp.skillPress && pl.pets[id]) P.buy(g, id);
    },
    draw: function (ctx, g) {
      var pl = g.player, ids = Object.keys(W.TUNE.PETS), V=W.UICraft;
      V.frame(ctx,g,'灯灵窝','末灯的余温孵出来的。认了你，就跟你走');
      V.glow(ctx,322,390,230,'rgba(217,132,48,.18)');
      W.ItemArt.draw(ctx,'pet_nest',320,380,360);
      V.title(ctx,'余温尚在，灯灵相伴',320,604,17,'#d9bc8e','center');
      V.text(ctx,'现有 '+pl.souls+' 龙魂',1115,149,15,'#d6b16c','right');
      ids.forEach(function (id, i) {
        var d = P.def(id), y = 182 + i * 132, on = i === g.cursor, lv = P.level(pl, id), c = P.cost(pl, id);
        W.Mouse.row(i, 550, y, 570, 116);
        V.box(ctx,550,y,570,116,on);
        ctx.save();
        ctx.translate(615, y + 77);
        ctx.scale(1.35,1.35);
        if (!W.PetArt.draw(ctx,id,g.time,{})) ART[id](ctx, g.time, false);
        ctx.restore();
        text(ctx, (on ? "›  " : "") + d.name + (lv ? "  " + lv + " 级" : ""), 690, y+40, "600 22px " + SERIF, on ? LIT : "#c8b89a");
        text(ctx, d.desc, 690, y+70, "400 15px " + SANS, "#a99b80");
        var tag = !lv ? c + " 龙魂领养" : pl.pet === id ? "跟随中" : "已领养";
        text(ctx, tag, 1092, y+40, "400 16px " + SANS, pl.pet === id ? "#e3b23c" : !lv && pl.souls < c ? "#a8584a" : SOFT, "right");
        if (lv) text(ctx, c ? K.key("skill") + " 升级 " + c + " 龙魂" : "已满级", 1092, y+72, "400 14px " + SANS, "#a99b80", "right");
      });
      var back = g.cursor === ids.length;
      V.title(ctx,(back?'›  ':'')+'离开',835,615,19,back?LIT:'#9a8c74','center');
      V.text(ctx,K.nav('up','down')+'    '+K.key('skill')+' 升级    Esc 离开',640,660,12,V.muted,'center');
    }
  };
})();
