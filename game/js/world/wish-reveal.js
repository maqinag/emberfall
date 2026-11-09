(function () {
  'use strict';
  var W = window.G.World, names = ['common', 'rare', 'epic', 'legendary'];
  var images = names.map(function (name) { var im = new Image(); im.src = 'assets/wish/' + name + '-source.png'; return im; });
  var cards = new Image(), banners = new Image(), backdrop = new Image(), kit = new Image();
  cards.src = 'assets/wish/cards.png'; banners.src = 'assets/wish/banners.png'; backdrop.src = 'assets/wish/reveal-tiers.png'; kit.src = 'assets/wish/interface.png';
  function ready(im) { return im.complete && im.naturalWidth > 0; }
  function drawPart(ctx, im, sx, sy, sw, sh, x, y, w, h) {
    if (!ready(im)) return false;
    ctx.save(); ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h); ctx.restore(); return true;
  }
  W.WishReveal = {
    tier: function (results) { return (results || []).reduce(function (n, r) { return Math.max(n, Math.min(3, Math.max(0, Number(r.tier) || 0))); }, 0); },
    highlight: function (results) { return (results||[]).reduce(function (best,r) { return !best || r.tier>best.tier ? r : best; },null); },
    progress: function (count, pity) { return pity > 0 ? Math.max(0, Math.min(1, count / pity)) : 0; },
    card: function (ctx, tier, x, y, w, h) {
      tier = Math.max(0, Math.min(3, tier | 0)); var sw = cards.naturalWidth / 2, sh = cards.naturalHeight / 2;
      return drawPart(ctx, cards, (tier % 2) * sw, Math.floor(tier / 2) * sh, sw, sh, x, y, w, h);
    },
    shine: function (ctx, x, y, w, h, time) {
      var pos=x+(((time||0)*.4)%1)*w*1.8-w*.4, grad=ctx.createLinearGradient(pos-w*.3,y,pos+w*.3,y+h);
      grad.addColorStop(0,'rgba(255,230,145,0)'); grad.addColorStop(.5,'rgba(255,230,145,.27)'); grad.addColorStop(1,'rgba(255,230,145,0)');
      ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); ctx.fillStyle=grad; ctx.fillRect(x,y,w,h); ctx.restore();
    },
    banner: function (ctx, tier, x, y, w, h) {
      tier = Math.max(0, Math.min(3, tier | 0)); var sh = banners.naturalHeight / 4;
      return drawPart(ctx, banners, 0, tier * sh, banners.naturalWidth, sh, x, y, w, h);
    },
    cardBack: function (ctx, x, y, w, h) { return drawPart(ctx, kit, kit.naturalWidth*.27, 0, kit.naturalWidth*.46, kit.naturalHeight*.50, x, y, w, h); },
    pityFrame: function (ctx, x, y, w, h) { return drawPart(ctx, kit, 0, kit.naturalHeight*.53, kit.naturalWidth, kit.naturalHeight*.11, x, y, w, h); },
    pedestal: function (ctx, x, y, w, h) { return drawPart(ctx, kit, 0, kit.naturalHeight*.68, kit.naturalWidth, kit.naturalHeight*.32, x, y, w, h); },
    backdrop: function (ctx, tier) { tier=Math.max(0,Math.min(3,tier|0)); var sw=backdrop.naturalWidth/2, sh=backdrop.naturalHeight/2; return drawPart(ctx,backdrop,(tier%2)*sw,Math.floor(tier/2)*sh,sw,sh,0,0,1280,720); },
    effect: function (ctx, results, elapsed) {
      var tier = this.tier(results), im = images[tier];
      if (!im.complete || !im.naturalWidth) return false;
      var p = Math.max(0, Math.min(1, (elapsed - .35) / .75));
      ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI / 2) * (elapsed > 1.9 ? Math.max(0, (2.2 - elapsed) / .3) : 1);
      var scale = .8 + .2 * p; ctx.translate(640, 360); ctx.scale(scale, scale);
      ctx.drawImage(im, -640, -360, 1280, 720); ctx.restore();
      if (tier >= 2 && elapsed > .7) {
        ctx.save(); ctx.translate(640,390); ctx.rotate(elapsed * (tier === 3 ? .8 : 1.3));
        ctx.strokeStyle = tier === 3 ? 'rgba(255,199,93,.65)' : 'rgba(217,156,255,.55)';
        ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0,0,260,75,0,0,Math.PI*2); ctx.stroke(); ctx.restore();
      }
      if (tier === 3 && elapsed > .65) {
        ctx.save(); ctx.fillStyle='#ffe3a1';
        for (var i=0; i<40; i++) { var px=(i*191)%1280, py=((i*79+elapsed*(90+i%5*20))%720); ctx.globalAlpha=.25+.55*(.5+.5*Math.sin(elapsed*8+i)); ctx.fillRect(px,py,2+(i%3),5+(i%4)*3); }
        ctx.restore();
      }
      if (tier === 3 && elapsed > 1 && elapsed < 1.3) { ctx.save(); ctx.globalAlpha = (1.3 - elapsed) * 1.2; ctx.fillStyle = '#fff1cf'; ctx.fillRect(0, 0, 1280, 720); ctx.restore(); }
      return true;
    }
  };
})();
