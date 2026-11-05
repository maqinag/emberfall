/* 末灯营地的手绘远景与可回退的静态场景素材。 */
(function(){
  'use strict';
  var G=window.G,W=G.World,assets=G.CAMP_ART||{},far=new Image(),props=new Image();
  function ready(im){return !!(im.complete&&im.naturalWidth&&im.naturalHeight);}
  props.onload=function(){
    var game=window.__game;
    if(game&&game.room&&game.room.id==='camp'&&game.room.baked&&W.Bake)W.Bake(game.room);
  };
  far.onload=function(){};
  far.src=assets.far||'';props.src=assets.props||'';
  W.CampArt={
    far:function(ctx,cam){
      if(!ready(far))return false;
      // 宽幅远景在整个营地镜头范围内移动，无重复贴图接缝。
      var width=1600, shift=Math.max(0,Math.min(width-1280,220+(cam.x||0)*.06));
      ctx.drawImage(far,-shift,0,width,720);return true;
    },
    prop:function(ctx,id,cx,floor,w,h){
      if(!ready(props)||id<0||id>2)return false;
      var boxes=[[.012,.14,.304,.70],[.35,.14,.30,.70],[.678,.14,.31,.70]],b=boxes[id];
      ctx.drawImage(props,b[0]*props.naturalWidth,b[1]*props.naturalHeight,b[2]*props.naturalWidth,b[3]*props.naturalHeight,cx-w/2,floor-h,w,h);
      return true;
    }
  };
})();
