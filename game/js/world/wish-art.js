/* 抽奖揭晓与衣橱素材。缺图时返回 false，让 HUD 保留矢量回退。 */
(function () {
  'use strict';

  var W = window.G.World;
  var tiers = ['common', 'rare', 'epic', 'legendary'];
  var images = Object.create(null);

  function load(name) {
    if (!images[name]) {
      var image = new Image();
      image.src = 'assets/wish-art/' + name + '.png';
      images[name] = image;
    }
    return images[name];
  }
  function ready(image) { return !!image && image.complete && image.naturalWidth > 0; }
  function tierName(tier) { return tiers.indexOf(tier) >= 0 ? tier : 'common'; }
  function draw(ctx, image, x, y, width, height) {
    if (!ready(image)) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x, y, width, height);
    ctx.restore();
    return true;
  }
  function drawOverlay(ctx, image, x, y, width, height, alpha) {
    if (!ready(image)) return false;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x, y, width, height);
    ctx.restore();
    return true;
  }
  function preloadReveal(tier) {
    tier = tierName(tier);
    var count = tier === 'legendary' ? 16 : 8;
    for (var index = 1; index <= count; index++) load('open_' + tier + '_' + ('0' + index).slice(-2));
  }

  W.WishArt = {
    ready: function (name) { return ready(load(name)); },
    preloadReveal: preloadReveal,
    drawReveal: function (ctx, tier, elapsed) {
      tier = tierName(tier);
      var count = tier === 'legendary' ? 16 : 8;
      var time = Math.max(0, Math.min(2.199, Number(elapsed) || 0));
      var frame = Math.min(count, Math.floor(time * 8) + 1);
      preloadReveal(tier);
      var image = load('open_' + tier + '_' + ('0' + frame).slice(-2));
      if (ready(image)) return draw(ctx, image, 0, 0, 1280, 720);
      for (var back = frame - 1; back > 0; back--) {
        image = load('open_' + tier + '_' + ('0' + back).slice(-2));
        if (ready(image)) return draw(ctx, image, 0, 0, 1280, 720);
      }
      return false;
    },
    drawCard: function (ctx, tier, x, y, width, height, time) {
      tier = tierName(tier);
      var ok = draw(ctx, load('card_' + tier), x, y, width, height);
      if (tier === 'legendary') {
        var frame = Math.floor(Math.max(0, Number(time) || 0) * 9) % 8 + 1;
        drawOverlay(ctx, load('legendary_card_shine_' + ('0' + frame).slice(-2)), x, y, width, height);
      }
      return ok;
    },
    drawNameplate: function (ctx, tier, x, y, width, height) {
      return draw(ctx, load('nameplate_' + tierName(tier)), x, y, width, height);
    },
    drawPity: function (ctx, x, y, width, height, count, pity, time) {
      var rail = load('pity_bar');
      if (!draw(ctx, rail, x, y, width, height)) return false;
      var progress = pity > 0 ? Math.max(0, Math.min(1, (Number(count) || 0) / pity)) : 0;
      ctx.save();
      ctx.fillStyle = 'rgba(17,13,15,.88)';
      ctx.fillRect(x + 4, y + height * .34, width - 8, height * .32);
      var fill = ctx.createLinearGradient(x + 4, y, x + width - 4, y);
      fill.addColorStop(0, '#9c562e'); fill.addColorStop(.58, '#e2a852'); fill.addColorStop(1, '#ffe4a0');
      ctx.fillStyle = fill;
      ctx.fillRect(x + 4, y + height * .34, (width - 8) * progress, height * .32);
      ctx.restore();
      if (pity > 0 && count >= pity - 5 && count < pity) {
        var phase = Math.max(0, Number(time) || 0) * 8;
        var flash = Math.floor(phase) % 5 + 1;
        drawOverlay(ctx, load('pity_flash_' + ('0' + flash).slice(-2)), x, y, width, height, .35 + .45 * (phase % 1));
      }
      return true;
    },
    drawWardrobeSlot: function (ctx, tier, x, y, width, height) {
      return draw(ctx, load('wardrobe_slot_' + tierName(tier)), x, y, width, height);
    },
    drawWardrobeMarker: function (ctx, marker, x, y, size) {
      var name = marker === 'equipped' ? 'wardrobe_equipped' : marker === 'lock' ? 'wardrobe_lock' : marker === 'new' ? 'new_badge' : null;
      return name ? draw(ctx, load(name), x, y, size, size) : false;
    },
    drawWardrobeStage: function (ctx) { return draw(ctx, load('wardrobe_stage'), 0, 0, 1280, 720); },
    drawToast: function (ctx, tier, x, y, width, height) {
      return draw(ctx, load('toast_' + tierName(tier)), x, y, width, height);
    },
    drawRevealBackground: function (ctx, tier) {
      return draw(ctx, load('reveal_' + tierName(tier)), 0, 0, 1280, 720);
    },
    drawTenPullLayout: function (ctx) {
      return draw(ctx, load('ten_pull_layout'), 0, 0, 1280, 720);
    },
    drawNewBadge: function (ctx, x, y, size) {
      return this.drawWardrobeMarker(ctx, 'new', x, y, size);
    }
  };
})();
