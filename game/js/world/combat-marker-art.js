/* 战斗状态素材渲染；不修改战斗状态或判定。 */
(function () {
  'use strict';
  var G = window.G, W = G.World, sources = G.COMBAT_MARKER_ART || {}, images = {};
  var statusKeys = ['burn', 'poison', 'frost', 'shock'];
  var affixKeys = ['swift', 'armored', 'thorns', 'leech', 'split', 'volatile'];
  function frame(t, count, rate) { return Math.floor(Math.max(0, t || 0) * rate) % count; }
  function image(name) {
    if (!sources[name]) return null;
    var img = images[name];
    if (!img) { img = images[name] = new Image(); img.src = sources[name]; }
    return img.complete && img.naturalWidth ? img : null;
  }
  function ready(names) { return names.every(function (name) { return !!image(name); }); }
  function draw(ctx, name, x, y, w, h) { ctx.drawImage(image(name), x - w / 2, y - h / 2, w, h); }
  function f(n) { return ('0' + (n + 1)).slice(-2); }
  W.CombatMarkerArt = {
    statusKeys: statusKeys, affixKeys: affixKeys, frame: frame,
    status: function (ctx, e, t) {
      var active = statusKeys.filter(function (k, i) { return (e.stMask || 0) & (1 << i); });
      var n = frame(t, 4, 8), names = [];
      active.forEach(function (k) { names.push('status_' + k, 'overlay_' + k + '_' + f(n)); });
      if (!ready(names)) return false;
      ctx.save();
      active.forEach(function (k, i) {
        ctx.globalAlpha = 0.65;
        draw(ctx, 'overlay_' + k + '_' + f(n), e.x, e.y - e.h / 2, Math.max(e.w * 2, 60), e.h * 1.25);
        ctx.globalAlpha = 1;
        draw(ctx, 'status_' + k, e.x + (i - (active.length - 1) / 2) * 20, e.y - e.h - 18, 20, 20);
      });
      ctx.restore(); return true;
    },
    affix: function (ctx, e, t) {
      var active = (e.affix || []).filter(function (k) { return affixKeys.indexOf(k) >= 0; }), names = [];
      active.forEach(function (k) { names.push('affix_' + k, 'aura_' + k); });
      if (!ready(names)) return false;
      ctx.save();
      active.forEach(function (k, i) {
        ctx.globalAlpha = 0.35 + 0.08 * Math.sin(t * 4 + i);
        draw(ctx, 'aura_' + k, e.x, e.y - e.h / 2, Math.max(e.w * 2.2, 70), e.h * 1.3);
        ctx.globalAlpha = 1;
        draw(ctx, 'affix_' + k, e.x + (i - (active.length - 1) / 2) * 20, e.y - e.h - 40, 20, 20);
      });
      ctx.restore(); return true;
    },
    warning: function (ctx, e, t) {
      if (e.state !== 'wind') return true;
      var name = 'warning_' + (e.unblock ? 'unblockable' : 'guardable') + '_' + f(frame(t, 6, 12));
      if (!ready([name])) return false;
      draw(ctx, name, e.x, e.y - e.h - 66, 36, 36); return true;
    },
    broken: function (ctx, e) {
      var names = ['broken', 'execute']; if (!ready(names)) return false;
      draw(ctx, 'broken', e.x, e.y - e.h - 19, 34, 34);
      draw(ctx, 'execute', e.x - 36, e.y - e.h - 49, 24, 24);
      return true;
    }
  };
})();
