/* 可回退的机关素材；不参与物理及交互判定。 */
(function () {
  'use strict';
  var G=window.G, W=G.World, images={};
  Object.keys(G.TERRAIN_ART || {}).forEach(function (key) {
    var im=new Image(); images[key]=im;
    im.onload=function(){ var game=window.__game; if((key === "spikes" || key.indexOf("platform_") === 0) && game && game.room && game.room.baked && W.Bake) W.Bake(game.room); };
    im.src=G.TERRAIN_ART[key];
  });
  W.TerrainArt={
    ready:function(key){ var im=images[key]; return !!(im && im.complete && im.naturalWidth && im.naturalHeight); },
    tile:function(ctx,key,x,y,w,h,tileWidth){
      var im=images[key];
      if(!im || !im.complete || !im.naturalWidth || !im.naturalHeight) return false;
      ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
      for(var at=0;at<w;at+=tileWidth) ctx.drawImage(im,x+at,y,tileWidth,h);
      ctx.restore(); return true;
    },
    draw:function(ctx,key,x,y,w,h){
      var im=images[key];
      if(!im || !im.complete || !im.naturalWidth || !im.naturalHeight) return false;
      ctx.drawImage(im,x,y,w,h); return true;
    }
  };
})();
