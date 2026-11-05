/* 厚涂怪物素材与纯视觉技能。兼容旧分层素材、现有动作时间轴和本地直接打开。 */
(function () {
  'use strict';
  var G=window.G, W=G.World=G.World||{}, TAU=Math.PI*2;
  function rgba(c,a){return G.U.rgba(c,a);}
  function path(c,p,fill,stroke,width){c.beginPath();p.forEach(function(v,i){if(i)c.lineTo(v[0],v[1]);else c.moveTo(v[0],v[1]);});if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1;c.stroke();}}
  function ellipse(c,x,y,rx,ry,col,line){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);if(line){c.strokeStyle=col;c.lineWidth=line;c.stroke();}else{c.fillStyle=col;c.fill();}}
  var colors={ash:'#eaa15a',forest:'#b3cf7e',magma:'#ff9c39',frost:'#b7e5f4',nest:'#f1b46c'};
  function theme(e){var id=e&&e.def?e.def.id:e&&e.key;var data=G.MONSTER_ART&&G.MONSTER_ART.sprites[id];return data?data.theme:'ash';}
  function scale(m){return(m.def.size/48)*(m.depthScale||1)*(m.boss?1.8:1.62);}
  G.MonsterArt={
    load:function(id,ready,failed){
      var data=G.MONSTER_ART&&G.MONSTER_ART.sprites[id];if(!data)return false;
      var im=new Image(),sp={img:im,box:{x:0,y:0,w:data.width,h:data.height},monsterArt:true,theme:data.theme};
      im.onload=function(){if(!im.naturalWidth){failed(new Error('怪物素材为空 '+id));return;}ready(sp);};
      im.onerror=function(){failed(new Error('怪物素材解码失败 '+id));};im.src=data.src;
      if(data.attackSrc){var action=new Image();action.onload=function(){sp.attack={img:action,w:data.attackWidth,h:data.attackHeight,scale:data.attackScale||1};};action.onerror=function(){console.warn('[monster-art] 攻击帧缺失，使用主图',id);};action.src=data.attackSrc;}
      return true;
    },
    draw:function(c,m,t,pose,sp){
      var h=m.h?m.h/scale(m):G.Sprites.heightFor(m.def.id,m.def.shape);
      var moving=m.moving&&!pose.dead&&!(m.freeze>0),cycle=t*(m.def.shape==='beast'?10:6)+(m.seed||0);
      var gait=moving?Math.sin(cycle):0,robe=m.def.shape==='wraith',soft=m.def.shape==='blob',dead=pose.dead;
      c.save();c.scale(-1,1); // 原图朝右；外层 Art 的本地坐标默认朝左。
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      c.translate(0,dead?0:-Math.abs(gait)*Math.min(1.4,h*.022));
      if(soft&&!dead){var b=Math.sin(t*2+(m.seed||0))*.018;c.scale(1-b,1+b);}
      // 连续窄条形变保留整幅厚涂细节，脚部步态、袍摆和上身呼吸各有不同权重。
      var heavy=m.def.shape==='golem'||m.def.id==='yeti'||m.def.id==='magma'||m.def.id==='dragonspawn'||m.def.id==='scaleguard';
      var mix=dead||m.freeze>0?0:heavy?Math.max(0,Math.min(1,(pose.wind-.18)/.4)):m.atkAnim>0?Math.min(1,m.atkAnim/.07):Math.max(0,Math.min(1,(pose.lunge-.12)*2));
      if(!sp.attack)mix=0;
      // 关键姿态直接切换，避免两套手臂叠成重影；外层姿态时间轴仍连续运动。
      mix=mix>=.5?1:0;
      function paint(img,pw,ph,opacity,frameScale){
       if(opacity<=0)return;c.save();c.globalAlpha*=opacity;var fh=h*ph/sp.box.h*(frameScale||1),fw=h*pw/sp.box.h*(frameScale||1),strips=24,sh=ph/strips;
       for(var i=0;i<strips;i++){
        var q=i/strips,sy=i*sh,pad=i===strips-1?0:Math.min(.7,ph-sy-sh);
        var step=Math.max(0,(q-.62)/.38),sway=dead||m.freeze>0?0:robe?Math.sin(t*2.8+q*4)*q*q*h*.012:gait*step*step*h*.017;
        c.drawImage(img,0,sy,pw,sh+pad,-fw/2+sway,-fh+q*fh,fw,(sh+pad)/ph*fh);
       }
       c.restore();
      }
      paint(sp.img,sp.box.w,sp.box.h,1-mix);
      if(mix)paint(sp.attack.img,sp.attack.w,sp.attack.h,mix,sp.attack.scale);
      c.restore();
    }
  };
  W.MonsterFX={
    theme:theme,
    projectile:function(c,s,t){
      if(s.owner!=='foe'||['fire','web','wave','rock'].indexOf(s.kind)<0)return false;
      // 现有弹道快照不携带来源，使用稳定配色保证房主/客机完全一致。
      var r=s.r||10,dir=(s.vx||0)<0?-1:1,col='#efa45b',a=Math.atan2(s.vy||0,s.vx||1);
      c.save();c.translate(s.x,s.y);
      if(s.kind==='wave'){
        c.scale(dir,1);var floor=r*.85;
        path(c,[[-r*2,floor],[-r*1.3,-r*.1],[-r*.7,-r*.7],[-r*.3,-r*.35],[r*.2,-r],[r*.7,-r*.1],[r,floor]],'#4b3630',col,1.2);
        path(c,[[-r*1.6,floor-2],[-r*.7,r*.25],[-r*.25,-r*.15],[r*.2,r*.35],[r*.7,floor-3]],null,'#ffe3a1',1.7);
        for(var k=0;k<4;k++){var x=-r*(.6+k*.6),y=floor-4-Math.abs(Math.sin(t*11+k))*r*.6;path(c,[[x-3,y],[x,y-5],[x+4,y+1]],k%2?'#695147':'#a16e49');}
      }else if(s.kind==='web'){
        c.rotate(a+t*.45);c.strokeStyle='#d7e2b7';c.lineWidth=1;
        for(var j=0;j<6;j++){var ang=j*TAU/6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(ang)*r,Math.sin(ang)*r);c.stroke();}
        for(var ring=1;ring<=2;ring++){var points=[];for(var z=0;z<6;z++){var aa=z*TAU/6;points.push([Math.cos(aa)*r*ring/2,Math.sin(aa)*r*ring/2]);}points.push(points[0]);path(c,points,null,rgba('#d9e8bd',.85),.8);}
        ellipse(c,0,0,r*.22,r*.2,'#93b76c');
      }else{
        c.rotate(a);
        if(s.kind==='fire'){
          var grad=c.createLinearGradient(-r*4,0,r,0);grad.addColorStop(0,'rgba(255,94,28,0)');grad.addColorStop(1,'#f3943f');
          path(c,[[-r*4,0],[-r*1.7,-r*.45],[-r*2,-r*.8],[-r*.3,-r*.7],[r,0],[-r*.5,r*.7],[-r*2,r*.5]],grad);
          path(c,[[-r*.65,-r*.4],[-r*.1,-r*.72],[r*.65,-r*.3],[r*.8,r*.2],[r*.2,r*.65],[-r*.6,r*.4]],'#6a3020','#ffbc5c',1.4);
          path(c,[[-r*.5,0],[0,-r*.35],[r*.35,-r*.1],[r*.1,r*.3]],'#ffe2a0');
          for(var f=0;f<3;f++){var fx=-r*(1.3+f*.65),fy=Math.sin(t*14+f*2)*r*.45;ellipse(c,fx,fy,1.2,.8,'#ffc96c');}
        }else{
          path(c,[[-r,-r*.45],[-r*.4,-r*.85],[r*.5,-r*.7],[r,.2*r],[r*.35,r*.8],[-r*.65,r*.6]],'#55443d','#aa8063',1.2);
          path(c,[[-r*.75,-r*.4],[-r*.3,-r*.65],[r*.3,-r*.4],[-r*.05,0]],'#977765');
          path(c,[[-r*.25,-r*.6],[r*.1,-r*.15],[-r*.2,r*.5]],null,'#e8aa66',1.4);
        }
      }
      c.restore();return true;
    },
    actor:function(c,e,t){
      if(e.dead||!e.def)return;
      var th=theme(e),col=colors[th],dir=e.atkDir||1,wind=e.windup>0?Math.max(0,Math.min(1,1-e.windup/(e.windupMax||1))):0;
      var lunge=e.lungeT>0?1-e.lungeT/(e.lungeMax||.3):-1,heavy=e.t&&(e.t.ai==='heavy'||e.isBoss);
      c.save();c.translate(e.x,e.y);c.scale(dir,1);
      if(e.windup>0){
        c.globalAlpha*=.3+wind*.55;
        var reach=heavy?(e.isBoss?250:e.t.hit||110):e.w/2+10;
        // 只预告已有的近身判定；远程以手部聚能表达，不制造虚假的落点范围。
        if(heavy&&!e.isBoss){path(c,[[0,1],[reach,1]],null,col,1.4);for(var k=0;k<6;k++){var x=k*reach/5;path(c,[[x,-2],[x+5,-6],[x+10,-2]],null,col,.7);}ellipse(c,reach*.5,0,reach*.5,5,col,1);}
        // 首领招式选择没有同步给客机：只给聚能提示，避免把震波/落石误画成近战判定。
        if(e.isBoss)ellipse(c,e.w*.2,-e.h*.64,5+wind*8,5+wind*8,rgba(col,.65),1.2);
        var py=-Math.min(e.h*.65,48),px=heavy?e.w*.3:0;
        if(e.t&&e.t.ai==='ranged'){
          for(var n=0;n<5;n++){var angle=n*TAU/5-t*2;ellipse(c,px+Math.cos(angle)*(13-wind*7),py+Math.sin(angle)*(13-wind*7),1.4,1.4,col);}
        }else if(!heavy){path(c,[[-e.w*.3,-4],[-e.w*.2,-8],[e.w*.25,-4]],null,col,1.3);}
      }
      if(lunge>=0&&lunge<=1){
        c.globalAlpha*=Math.sin(Math.PI*lunge)*.85;
        if(heavy){var extent=e.isBoss?(e.key==='oath'?170:250):(e.t.hit||110);var hit=extent*.65;
          path(c,[[10,-1],[hit*.4,-3],[hit*.55,1],[hit*.8,-4],[hit,-1]],null,'#4c3730',5);
          path(c,[[10,-1],[hit*.4,-3],[hit*.55,1],[hit*.8,-4],[hit,-1]],null,col,1.5);
          for(var b=0;b<7;b++){var bx=hit*(b+1)/8,by=-Math.sin(lunge*Math.PI)*(8+b%3*10);path(c,[[bx-3,by],[bx+1,by-6],[bx+5,by+1]],b%2?'#9d8067':'#5a4b40');}
          ellipse(c,hit*.6,-2,hit*.6,5,rgba(col,.4),1);
        }else if(e.def.shape==='beast'){
          for(var j=0;j<3;j++)path(c,[[e.w*.35+j*3,-e.h*.6],[e.w*.7+j*2,-e.h*.35]],null,rgba(col,.75),1);
        }
      }
      c.restore();
    },
    rockWarning:function(c,r,floor,t){
      c.save();c.strokeStyle='rgba(244,163,83,.65)';c.lineWidth=1.5;
      ellipse(c,r.x,floor-1,24,5,'#f1a35d',1.3);
      for(var i=0;i<3;i++){var y=floor-15-i*14-((t*20)%14);path(c,[[r.x-4,y-5],[r.x,y],[r.x+4,y-5]],null,'rgba(255,195,112,.65)',1);}
      c.restore();
    }
  };
})();
