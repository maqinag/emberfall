/* 已装备武器外观的逐帧发光、拖尾与命中特效。 */
(function () {
  'use strict';
  var G = window.G, cache = Object.create(null);

  function frames(skin, type) {
    if (!skin || skin.kind !== 'weapon' || (skin.tier !== 2 && skin.tier !== 3)) return null;
    var rarity = skin.tier === 2 ? 'epic' : 'legendary', key = rarity + '/' + skin.target;
    if (!cache[key]) {
      cache[key] = { glow: [], trail: [], hit: [] };
      ['glow', 'trail', 'hit'].forEach(function (effect) {
        var count = effect === 'glow' ? 8 : 6;
        for (var i = 1; i <= count; i++) {
          var image = new Image();
          image.src = 'assets/weapon-skins/fx/' + rarity + '/' + skin.target + '/' + skin.target + '_' + effect + '_' + ('0' + i).slice(-2) + '.png';
          cache[key][effect].push(image);
        }
      });
    }
    return cache[key][type];
  }

  function drawFrame(ctx, list, frame, x, y, size, alpha) {
    var image = list && list[frame];
    if (!image || !image.complete || !image.naturalWidth) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= alpha;
    ctx.drawImage(image, x, y, size, size);
    ctx.restore();
  }

  G.WeaponSkinFx = {
    draw: function (ctx, skin, time, phase) {
      if (!skin || skin.kind !== 'weapon') return;
      drawFrame(ctx, frames(skin, 'glow'), Math.floor(time * 9) % 8, -12, -36, 24, 0.58);
      if (!phase || !phase.striking) return;
      var frame = Math.min(5, Math.floor((phase.s || 0) * 6));
      drawFrame(ctx, frames(skin, 'trail'), frame, -40, -48, 80, 0.9);
      drawFrame(ctx, frames(skin, 'hit'), frame, -25, -72, 50, 0.72);
    }
  };
})();
