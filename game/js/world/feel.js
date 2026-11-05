/* 短命世界特效：生成与回收。美术形状交由 CombatArt 绘制，不参与伤害判定。 */
(function () {
  "use strict";
  var G=window.G,W=G.World,U=G.U,A=W.CombatArt,MAX=220,TAU=Math.PI*2;
  function add(g,f) { if(g.fx.length>=MAX)g.fx.splice(0,g.fx.length-MAX+1);g.fx.push(f);return f; }
  function fx(g,kind,x,y,col,life,extra) {
    var f={kind:kind,x:x,y:y,col:col,t:0,life:life};
    if(extra)Object.keys(extra).forEach(function(k){f[k]=extra[k]});return add(g,f);
  }
  W.Feel={
    slash:function(g,x,y,dir,combo,look){
      look=look||{};var pal=A.palette(look.hero);
      fx(g,'slash',x,y,pal.body,.19,{dir:dir,up:combo===1,big:combo===2,reach:look.reach||(combo===2?100:80),style:look.style||'slash'});
    },
    thrust:function(g,x,y,dir,reach,look){
      look=look||{};fx(g,'thrust',x,y,A.palette(look.hero).body,.15,{dir:dir,reach:reach,style:look.style||'pierce'});
    },
    spark:function(g,x,y,dir,col){
      col=col||'#ffe3a1';fx(g,'star',x,y,col,.12,{r:21});
      for(var i=0;i<7;i++){
        var a=U.rand(-1,1)+(dir<0?Math.PI:0),v=U.rand(150,390);
        fx(g,'ray',x,y,col,U.rand(.12,.24),{vx:Math.cos(a)*v,vy:Math.sin(a)*v});
      }
    },
    dust:function(g,x,y,n,dir){
      for(var i=0;i<n;i++)fx(g,'dust',x+U.rand(-8,8),y-2,'#ab9b88',U.rand(.22,.42),{vx:(dir||U.rand(-1,1))*U.rand(20,90),vy:U.rand(-46,-8),r:U.rand(3,7)});
    },
    ring:function(g,x,y,r,col){fx(g,'ring',x,y,col,.32,{r:r});},
    bolt:function(g,x,y,x2,y2){
      var pts=[[x,y]];for(var i=1;i<8;i++)pts.push([x+(x2-x)*i/8+U.rand(-10,10),y+(y2-y)*i/8+U.rand(-12,12)]);pts.push([x2,y2]);
      fx(g,'bolt',x,y,'#c6a2ed',.22,{pts:pts});fx(g,'star',x2,y2,'#eee0ff',.14,{r:16});
    },
    skill:function(g,id,x,y,dir,opt,actor){
      opt=opt||{};
      var hero=['quake','bash','cry','whirl'].indexOf(id)>=0?'vanguard':['pierce','smoke','snare','rain'].indexOf(id)>=0?'ranger':'mage';
      var col=A.palette(hero).body, extra={dir:dir||1,r:opt.area||opt.reach||90,reach:opt.reach};
      if(id==='blink'){
        fx(g,'portal',opt.fromX===undefined?x:opt.fromX,opt.fromY===undefined?y:opt.fromY,col,.36);
        fx(g,'portal',x,y,col,.4);return;
      }
      if(id==='nova')col=A.palette('ice').body;
      if(id==='whirl')extra.actor=actor;
      if(id==='chain' && Array.isArray(opt.links)) {
        for(var link=0;link<Math.min(8,opt.links.length);link++) {
          var q=opt.links[link];
          if(Array.isArray(q)&&q.length===4&&q.every(Number.isFinite))this.bolt(g,q[0],q[1],q[2],q[3]);
        }
      }
      var life=id==='smoke'?.5:id==='quake'?.52:id==='cry'?.5:.36;
      fx(g,id,x,y,col,life,extra);
      if(id==='whirl')fx(g,id,x,y,col,.32,{dir:-dir,r:extra.r,t:-(opt.gap||.2),actor:actor});
      if(id==='quake')this.dust(g,x+dir*90,y,9,-dir);
    },
    impact:function(g,s){
      if(s.owner!=='hero')return;
      if(s.kind==='ice')fx(g,'iceBurst',s.x,s.y,'#bcefff',.3,{r:s.blast||38});
      else if(s.kind==='meteor'||s.blast)fx(g,'eruption',s.x,s.y,'#ffc281',.55,{r:s.blast||80});
      else if(s.kind==='orb')fx(g,'eruption',s.x,s.y,'#c59bec',.32,{r:42});
      else if(s.kind==='arrow')fx(g,'arrowHit',s.x,s.y,'#d1e6b5',.18,{dir:s.vx<0?-1:1});
      else if(s.kind==='trap')fx(g,'snare',s.x,s.y,'#d1e6b5',.3,{reach:0});
    },
    parry:function(g,x,y,dir){fx(g,'parry',x,y,'#ffe4a4',.28,{dir:dir});},
    execute:function(g,x,y,dir){fx(g,'execute',x,y,'#ffbc72',.3,{dir:dir,r:110});},
    update:function(g,dt){
      if(g.fx.length>MAX)g.fx.splice(0,g.fx.length-MAX);
      for(var i=g.fx.length-1;i>=0;i--){
        var f=g.fx[i];f.t+=dt;
        if(f.actor){f.x=f.actor.x;f.y=f.actor.y;}
        if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.pow(.006,dt);}
        if(f.t>=f.life)g.fx.splice(i,1);
      }
    },
    draw:function(ctx,g){
      for(var i=0;i<g.fx.length;i++){
        var f=g.fx[i];if(f.t<0)continue;var p=Math.min(1,f.t/f.life),a=1-p;
        ctx.save();ctx.globalCompositeOperation=f.kind==='dust'?'source-over':'lighter';
        if(f.kind==='dust'){
          ctx.fillStyle=U.rgba(f.col||'#ab9b88',.25*a);ctx.beginPath();ctx.ellipse(f.x,f.y,f.r*(1+p),f.r*(.7+p*.5),0,0,TAU);ctx.fill();
        }else if(f.kind==='slash')A.slash(ctx,f,p);
        else if(f.kind==='thrust')A.thrust(ctx,f,p);
        else if(f.kind==='ring'){
          ctx.strokeStyle=U.rgba(f.col,a*.7);ctx.lineWidth=3*a+.5;ctx.beginPath();ctx.ellipse(f.x,f.y+34,f.r*(.3+p*.7),f.r*(.3+p*.7)*.35,0,0,TAU);ctx.stroke();
        }else if(f.kind==='bolt'){
          for(var b=0;b<2;b++){
            ctx.strokeStyle=U.rgba(b?'#fff4ff':f.col,a*(b?.95:.28));ctx.lineWidth=b?1.3:7;ctx.beginPath();f.pts.forEach(function(q,k){if(k)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.stroke();
          }
        }else if(f.kind==='star'){
          var r=f.r*(.7+p*.5);ctx.fillStyle=U.rgba(f.col,a);ctx.translate(f.x,f.y);ctx.rotate(.4);
          for(var k=0;k<2;k++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(0,-r*.09);ctx.lineTo(r,0);ctx.lineTo(0,r*.09);ctx.closePath();ctx.fill();}
        }else if(f.kind==='ray'){
          ctx.strokeStyle=U.rgba(f.col,a);ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x-f.vx*.03,f.y-f.vy*.03);ctx.stroke();
        }else A.effect(ctx,f,p);
        ctx.restore();
      }
    }
  };
})();
