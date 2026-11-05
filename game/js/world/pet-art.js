/* 宠物素材的纯视觉绘制入口，素材未加载时调用方使用旧画法。 */
(function(){
  'use strict';
  var W=window.G.World,A=W.ItemArt;
  W.PetArt={
    draw:function(c,id,t,s){
      s=s||{};if(['fox','moth','turtle'].indexOf(id)<0)return false;
      var pose=s.bite>0||s.heal>0||s.guard>0?'skill':id==='moth'?(Math.sin(t*12)>0?'walk1':'walk2'):s.moving?(Math.sin(t*10)>0?'walk1':'walk2'):'idle';
      c.save();var y=id==='moth'?Math.sin(t*3)*3:0;var ok=A.draw(c,id+'_'+pose,0,y-(id==='moth'?0:20),id==='moth'?62:70);
      if(s.guard>0){c.strokeStyle='rgba(154,208,255,'+Math.min(.7,s.guard)+')';c.lineWidth=2;c.beginPath();c.arc(0,-19,35,Math.PI,Math.PI*2);c.stroke();}
      if(s.heal>0){c.fillStyle='rgba(255,220,145,'+Math.min(.8,s.heal)+')';for(var i=0;i<5;i++){var a=t*2+i*Math.PI*2/5;c.fillRect(Math.cos(a)*23,Math.sin(a)*12-5,2,2);}}
      c.restore();return ok;
    },
    drawNest:function(c,x,y){return A.draw(c,'pet_nest',x,y-35,110);}
  };
})();
