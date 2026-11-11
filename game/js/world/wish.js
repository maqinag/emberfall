/* 祈火：灯油抽奖。大奖是外观和传奇，随机数可以传进来，用例才能验证概率和保底 */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T, U = G.U;

  function C() { return W.TUNE.WISH; }
  function pick(list, rnd) { return list[Math.floor(rnd() * list.length)]; }

  function unowned(table, have) {
    return Object.keys(table).filter(function (id) { return !have[id]; });
  }

  // 每档返回给玩家看的一句话
  var GIVE = [
    function (g, rnd) {
      var p = g.player, H = W.TUNE.HERBS, kind = rnd();
      if (kind < 0.45) {
        var herb = pick(Object.keys(H.list), rnd), n = 2 + Math.floor(rnd() * 2);
        p.herbs[herb] = (p.herbs[herb] || 0) + n;
        return H.list[herb].name + " ×" + n;
      }
      var potion = pick(Object.keys(H.potions), rnd);
      if (kind < 0.7 && (p.kit[potion] || 0) < H.carry) {
        p.kit[potion] = (p.kit[potion] || 0) + 1;
        return H.potions[potion].name;
      }
      var dust = 3 + Math.floor(rnd() * 4);
      p.dust += dust;
      return "残料 ×" + dust;
    },
    function (g, rnd) {
      if (rnd() < 0.5) {
        var id = pick(W.Runes.ids(), rnd);
        W.Runes.give(g.player, id);
        return "符文 " + W.Runes.def(id).name;
      }
      var it = W.Gear.roll(rnd() < 0.7 ? 1 : 2);
      W.Gear.take(g, it);
      return it.name;
    },
    function (g, rnd) {
      var kind = rnd(), p = g.player;
      var skins = W.HeroSkins.list(p.id).filter(function (d) { return d.rarity === "epic" && !W.HeroSkins.owns(p, d.id); });
      if (kind < 0.15 && skins.length) {
        var skin = pick(skins, rnd); if (W.HeroSkins.unlock(g, skin.id)) g.newHeroSkinId = skin.id; return "角色皮肤 " + skin.name;
      }
      if (kind < 0.6) {
        var it = W.Gear.roll(3);
        W.Gear.take(g, it);
        return it.name;
      }
      if (kind < 0.85) { p.wicks += 1; return "残芯 ×1"; }
      p.bonusPts += 1;
      return "天赋点 ×1";
    },
    function (g, rnd) {
      var p = g.player, c = C(), all = [];
      W.Legend.ids(p.id).forEach(function (id) { if (!W.Roster.has("legends", id)) all.push(["legend", id]); });
      unowned(c.looks, p.looks).forEach(function (id) { all.push(["look", id]); });
      unowned(c.decor, p.decor).forEach(function (id) { all.push(["decor", id]); });
      W.HeroSkins.list(p.id).forEach(function (d) { if (d.rarity === "legendary" && !W.HeroSkins.owns(p, d.id)) all.push(["skin", d.id]); });
      if (!all.length) { p.dust += c.legendDust; return "残料 ×" + c.legendDust + "（大奖已拿齐）"; }
      var r = pick(all, rnd);
      if (r[0] === "legend") {
        var it = W.Legend.make(r[1]);
        W.Gear.take(g, it);
        return it.name;
      }
      if (r[0] === "look") {
        p.looks[r[1]] = 1;
        if (!p.petLook) p.petLook = r[1];
        return "灯灵外观 " + c.looks[r[1]].name;
      }
      if (r[0] === "skin") {
        var skin = W.HeroSkins.def(r[1]); if (W.HeroSkins.unlock(g, r[1])) g.newHeroSkinId = r[1];
        return "角色皮肤 " + skin.name;
      }
      p.decor[r[1]] = 1;
      return "营地装饰 " + c.decor[r[1]].name;
    }
  ];

  W.Wish = {
    load: function (p, save) {
      var s = save || {};
      p.oil = s.oil || 0;
      p.wishN = s.wishN || 0;
      p.looks = s.looks || {};
      p.petLook = s.petLook || null;
      p.decor = s.decor || {};
    },

    open: function (g) { return !!g.flags.elements; },

    give: function (g, n) {
      g.player.oil += n;
      g.number(g.player.x, g.player.y - 110, "灯油 +" + n, "#ffb04a");
    },

    tier: function (rnd) {
      var r = rnd(), sum = 0, list = C().tiers;
      for (var i = 0; i < list.length; i++) {
        sum += list[i].rate;
        if (r < sum) return i;
      }
      return 0;
    },

    pull: function (g, rnd, floor) {
      var p = g.player, c = C(), t = Math.max(this.tier(rnd), floor || 0);
      p.wishN++;
      if (p.wishN >= c.pity) t = c.tiers.length - 1;
      if (t === c.tiers.length - 1) p.wishN = 0;
      var pool = Object.keys(W.Skins.LIST).filter(function (id) {
        var d = W.Skins.LIST[id];
        return d.tier === t && !p.skinOwned[id] && (d.kind === "hero" ? d.target === p.id : (W.TUNE.HERO_WEAPONS[p.id] || []).indexOf(d.target) >= 0);
      });
      if (pool.length && rnd() < 0.2) {
        var id = pick(pool, rnd), def = W.Skins.LIST[id]; W.Skins.grant(p, id);
        return { tier: t, text: "皮肤 " + def.name, kind: "skin", skin: id };
      }
      return { tier: t, text: GIVE[t](g, rnd) };
    },

    // n 只能是 1 或 10。灯油不够返回空
    draw: function (g, n, rnd) {
      var p = g.player, c = C(), cost = n === 10 ? c.tenCost : c.cost, out = [], need = n === 10;
      if ((n !== 1 && n !== 10) || p.oil < cost) { G.Sound.play("click"); return null; }
      rnd = rnd || Math.random;
      p.oil -= cost;
      for (var i = 0; i < n; i++) {
        var r = this.pull(g, rnd, need && i === n - 1 ? c.tenFloor : 0);
        if (r.tier >= c.tenFloor) need = false;
        out.push(r);
      }
      p.recalcKeepRatio();
      G.Sound.play(out.some(function (x) { return x.tier === c.tiers.length - 1; }) ? "level" : "loot");
      g.writeSave();
      return out;
    },

    // 默认外观排在最前，循环切换
    nextLook: function (g) {
      var p = g.player, ids = [null].concat(Object.keys(p.looks)), i = ids.indexOf(p.petLook);
      p.petLook = ids[(i + 1) % ids.length];
      G.Sound.play("click");
      g.writeSave();
    },

    tint: function (ctx, owner) {
      var d = owner.petLook && C().looks[owner.petLook];
      if (d) ctx.filter = "hue-rotate(" + d.hue + "deg) saturate(1.3)";
    },

    art: function (ctx, x, y, t) {
      var f = 0.8 + Math.sin(t * 3) * 0.12;
      ctx.fillStyle = "#3a3038";
      ctx.fillRect(x - 5, y - 74, 10, 74);
      ctx.fillRect(x - 22, y - 8, 44, 8);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var gl = ctx.createRadialGradient(x, y - 96, 2, x, y - 96, 62);
      gl.addColorStop(0, "rgba(255,190,110," + f + ")");
      gl.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = gl;
      ctx.fillRect(x - 64, y - 160, 128, 128);
      ctx.restore();
      ctx.fillStyle = "#ffcf8a";
      ctx.beginPath();
      ctx.moveTo(x, y - 118);
      ctx.quadraticCurveTo(x + 15, y - 92, x, y - 76);
      ctx.quadraticCurveTo(x - 15, y - 92, x, y - 118);
      ctx.fill();
    },

    // 营地里拿到的装饰
    scene: function (ctx, g, t) {
      var d = g.player.decor || {}, top = 6 * T, x, i;
      if (d.lanterns) {
        ctx.strokeStyle = "#4a3a30";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12 * T, top);
        ctx.quadraticCurveTo(21 * T, top + 70, 30 * T, top);
        ctx.stroke();
        for (i = 1; i < 10; i++) {
          var k = i / 10, ly = top + 140 * k * (1 - k) * 1;
          ctx.fillStyle = U.rgba("#ffb04a", 0.7 + Math.sin(t * 2 + i) * 0.2);
          ctx.fillRect(12 * T + 18 * T * k - 6, ly, 12, 16);
        }
      }
      if (d.pennants) {
        for (x = 33 * T, i = 0; x < 46 * T; x += 44, i++) {
          ctx.fillStyle = ["#b8423a", "#d8a03a", "#4a7a9a"][i % 3];
          ctx.beginPath();
          ctx.moveTo(x, top + 40);
          ctx.lineTo(x + 30, top + 40);
          ctx.lineTo(x + 15, top + 72 + Math.sin(t * 2 + i) * 3);
          ctx.fill();
        }
      }
      if (d.fireflies) {
        ctx.fillStyle = "#e8f0a0";
        for (i = 0; i < 16; i++) {
          ctx.globalAlpha = 0.4 + Math.sin(t * 3 + i * 1.7) * 0.4;
          ctx.fillRect(8 * T + (i * 137) % (38 * T) + Math.sin(t * 0.7 + i) * 30, 8 * T + (i * 53) % (3 * T) + Math.cos(t * 0.9 + i) * 18, 3, 3);
        }
        ctx.globalAlpha = 1;
      }
    }
  };
})();
