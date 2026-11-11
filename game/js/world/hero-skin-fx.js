/* Skin-only VFX. These sprites are draw-only and never enter a hit test. */
(function () {
  "use strict";
  var W = window.G.World, DIR = "assets/art-drafts-processed/legendary-hero-fx/";
  var THEMES = {
    "vanguard-ice": "#a9eaff", "vanguard-sun": "#ffd36e", "vanguard-ash-knight": "#ff743d",
    "ranger-forest": "#80dd83", "ranger-raven": "#b3a3f8", "ranger-moonlit": "#89baff",
    "mage-astral": "#b2a1ff", "mage-ember": "#ff9452", "mage-frost": "#b8f4ff"
  };
  var CACHE = {};
  function frame(key, t, count, fps) {
    var index = Math.floor(t * fps) % count, id = key + ":" + index, item = CACHE[id];
    if (!item) {
      var img = new Image();
      item = CACHE[id] = { image: img, ready: false };
      img.onload = function () { item.ready = true; };
      img.onerror = function () { item.failed = true; };
      img.src = DIR + key + "_" + String(index + 1).padStart(2, "0") + ".png";
    }
    return item.ready ? item.image : null;
  }
  W.HeroSkinFX = {
    color: function (id) { return THEMES[id] || null; },
    draw: function (ctx, h, t) {
      var id = h.heroSkin, effect = id && ({ "vanguard-ash-knight": "ash-knight", "ranger-moonlit": "moonlit", "mage-frost": "frost" })[id];
      if (!effect) return;
      var aura = frame(effect + "_aura", t, 8, 10), circle = frame(effect + "_circle", t + 0.2, 8, 12);
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      if (circle) { ctx.globalAlpha = 0.52; ctx.drawImage(circle, -38, -12, 76, 24); }
      if (aura) { ctx.globalAlpha = h.downed ? 0.22 : 0.34; ctx.drawImage(aura, -34, -67, 68, 68); }
      ctx.restore();
      if (Math.abs(h.vx || 0) > 110 || h.rollT > 0) {
        var trail = frame(effect + "_trail", t * 1.3, 6, 16);
        if (trail) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.52; ctx.scale(h.vx < 0 ? -1 : 1, 1); ctx.drawImage(trail, -39, -39, 54, 54); ctx.restore(); }
      }
    }
  };
})();
