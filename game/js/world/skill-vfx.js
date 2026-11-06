/* 角色技能视觉层：只消费已有位置、范围和事件，不参与战斗。 */
(function(){
  'use strict';
  var G=window.G,W=G.World,U=G.U,TAU=Math.PI*2;
  var basic=['quake','bash','cry','whirl','pierce','smoke','snare','rain','meteor','blink','nova','chain'];
  var ultimate=['bulwark','pyre','shade','hawk','cinder','frost'];
  var sprites={},pending=[];
  Object.keys(G.SKILL_VFX_SPRITES||{}).forEach(function(id){var im=new Image();sprites[id]=im;pending.push(new Promise(function(resolve){im.onload=resolve;im.onerror=resolve;}));im.src=G.SKILL_VFX_SPRITES[id];});
  function sprite(c,id,x,y,w,h,opacity){var im=sprites[id];if(!im||!im.complete||!im.naturalWidth)return false;c.save();c.globalAlpha*=opacity===undefined?1:opacity;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,x-w/2,y-h/2,w,h);c.restore();return true;}
  function path(c,p,fill,stroke,width){c.beginPath();p.forEach(function(q,i){if(i)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);});if(fill){c.closePath();c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1;c.stroke();}}
  function ring(c,x,y,rx,ry,color,width){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.strokeStyle=color;c.lineWidth=width||1;c.stroke();}
  function glow(c,x,y,r,color,a){var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,U.rgba(color,a));g.addColorStop(1,U.rgba(color,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  function motes(c,n,r,t,color){for(var i=0;i<n;i++){var a=i*2.399+t*.9,rr=r*(.15+(i%7)/8),x=Math.cos(a)*rr,y=Math.sin(a)*rr*.32-t*(7+i%4);c.fillStyle=U.rgba(color,(1-t)*(.35+(i%3)*.2));c.fillRect(x,y,2+i%3,2+i%3);}}
  function arc(c,r,p,col,offset){c.beginPath();c.arc(0,-42,r,-1.45+offset,-1.45+offset+Math.PI*(.4+p*.9));c.strokeStyle=U.rgba(col,(1-p)*.8);c.lineWidth=8*(1-p)+1;c.stroke();c.strokeStyle=U.rgba('#fff7e0',(1-p)*.9);c.lineWidth=1.5;c.stroke();}
  function glyph(c,r,p,col){ring(c,0,0,r,r*.32,U.rgba(col,(1-p)*.7),1.5);ring(c,0,0,r*.82,r*.26,U.rgba(col,(1-p)*.45),1);for(var i=0;i<8;i++){var a=i*TAU/8+p;path(c,[[Math.cos(a)*r,Math.sin(a)*r*.32],[Math.cos(a)*(r+7),Math.sin(a)*(r+7)*.32]],null,U.rgba(col,1-p),1.2);}}
  function spike(c,x,y,w,h,color){path(c,[[x-w,y],[x-w*.25,y-h*.38],[x,y-h],[x+w*.45,y-h*.3],[x+w,y]],color,'rgba(255,238,206,.6)',1);}
  function add(g,id,x,y,dir,opt,actor){
    if(!g||!Array.isArray(g.fx)||!Number.isFinite(x)||!Number.isFinite(y))return false;
    opt=opt||{};var r=Number.isFinite(opt.area)?opt.area:Number.isFinite(opt.reach)?opt.reach:100;
    r=Math.max(12,Math.min(500,r));
    if(g.fx.length>=220)g.fx.splice(0,g.fx.length-219);
    var f={kind:'skillvfx',id:id,x:x,y:y,dir:dir===-1?-1:1,r:r,t:0,life:id==='smoke'?.52:id==='quake'?.55:id==='bulwark'?.8:.48};
    if((id==='whirl'||id==='bulwark')&&actor)f.actor=actor;
    if(id==='bulwark'&&actor&&Number.isFinite(opt.duration))f.life=Math.max(.1,Math.min(6,opt.duration));
    if(id==='blink'){f.fromX=Number.isFinite(opt.fromX)?opt.fromX:x;f.fromY=Number.isFinite(opt.fromY)?opt.fromY:y;}
    if(Array.isArray(opt.links))f.links=opt.links.slice(0,8).filter(function(v){return Array.isArray(v)&&v.length===4&&v.every(Number.isFinite);}).map(function(v){return v.slice();});
    g.fx.push(f);return true;
  }
  var V=W.SkillVFX={
    ready:function(){return Promise.all(pending);},
    projectileKey:function(s){return s&&s.kind==='arrow'&&['pierce','hawk','fan','burst'].indexOf(s.vfx)>=0?s.vfx:null;},
    ultimate:function(g,id,x,y,dir,opt,actor){return ultimate.indexOf(id)>=0&&add(g,id,x,y,dir,opt,actor);},
    aoe:function(g,id,x,y,dir,opt){
      if(['ripple','sweep','fan','burst','blizzard','inferno'].indexOf(id)<0)return false;
      opt=opt||{};var d=null;Object.keys(W.TUNE.SKILLS).some(function(hero){d=W.TUNE.SKILLS[hero].filter(function(s){return s.id===id;})[0];return !!d;});
      if(id==='ripple'){
        var step=Number.isFinite(opt.step)?opt.step:d.step,count=Math.min(8,Math.max(0,Number.isFinite(opt.count)?opt.count:d.count)),gap=Number.isFinite(opt.gap)?opt.gap:d.gap;
        if(!Number.isFinite(step)||step<0||step>300||!Number.isFinite(gap)||gap<0||gap>2)return false;
        for(var i=0;i<count;i++)if(add(g,id,x+(dir||1)*(i+1)*step,y,dir,{area:step*.8}))g.fx[g.fx.length-1].t=-i*gap;
      }else if(id==='blizzard'){
        if(!Number.isFinite(opt.centerX))return false;
        var ticks=Math.min(12,Math.max(0,Number.isFinite(opt.count)?opt.count:d.count)),delay=Number.isFinite(opt.gap)?opt.gap:d.gap;
        if(!Number.isFinite(delay)||delay<0||delay>2)return false;
        for(var j=0;j<ticks;j++)if(add(g,id,opt.centerX,y,dir,opt))g.fx[g.fx.length-1].t=-j*delay;
      }else add(g,id,x,y,dir,opt);
      return true;
    },
    draw:function(c,f,p){
      var id=f.id,r=f.r||100,a=1-p,fire='#ff9e4d',gold='#edbd6a',green='#cce6a5',ice='#bcefff',purple='#d2a1ff';
      c.save();c.translate(f.x,f.y);c.globalCompositeOperation='lighter';c.globalAlpha*=Math.max(0,a);c.scale(f.dir||1,1);
      if(id==='quake'){
        var reach=Math.min(r,220),spread=reach*(.3+p*.7);glow(c,70,0,95,fire,.3*a);
        path(c,[[-20,0],[20,-3],[40,2],[58,-4],[78,1],[105,-4],[spread,0]],null,U.rgba('#ffb65c',.95),3);
        for(var i=0;i<8;i++){var x=15+i*spread/8;spike(c,x,0,5+i%3*2,(10+i%4*9)*Math.sin(p*Math.PI),'#8d644e');path(c,[[x,0],[x+8,8],[x+18,11]],null,fire,1);}
        ring(c,spread*.48,0,spread*.48,9,gold,2);motes(c,25,spread,p,fire);
      }else if(id==='bash'){
        glow(c,40,-42,65,gold,.32);path(c,[[25,-80],[64,-70],[74,-41],[60,-12],[30,0],[22,-35]],U.rgba('#d1ac70',.16),gold,3);arc(c,55,p,gold,-.8);for(var j=0;j<4;j++)path(c,[[-j*19,-25-j*10],[50-j*5,-25-j*10]],null,U.rgba('#fff1c9',.55),2);
      }else if(id==='cry'||id==='bulwark'){
        var rr=(id==='cry'?80:58)*(0.5+p*.5);glyph(c,rr,p,gold);ring(c,0,-43,rr,rr*.65,U.rgba(gold,.6),2);for(var k=0;k<8;k++){var aa=k*TAU/8;spike(c,Math.cos(aa)*rr,-43+Math.sin(aa)*rr*.65,3,12,gold);}glow(c,0,-42,65,gold,.2);motes(c,20,rr,p,gold);
      }else if(id==='whirl'||id==='pyre'){
        var cr=id==='pyre'?fire:gold;arc(c,Math.min(r,190)*(.6+p*.35),p,cr,-1);arc(c,Math.min(r,190)*(.48+p*.32),p,cr,1.8);ring(c,0,-5,Math.min(r,190)*(.5+p*.45),13,U.rgba(cr,.7),2);motes(c,30,Math.min(r,190),p,cr);
      }else if(id==='pierce'||id==='hawk'){
        glow(c,12,-30,35,green,.25);ring(c,12,-30,12+p*10,16+p*8,U.rgba(green,.6),1.5);motes(c,12,30,p,green);
      }else if(id==='smoke'){
        c.globalCompositeOperation='source-over';for(var s=0;s<9;s++){var sx=-s*10-p*20,sy=-20-(s%3)*12-p*16;glow(c,sx,sy,24+s*2,'#839487',.14*a);}c.globalCompositeOperation='lighter';for(var w=0;w<4;w++)path(c,[[-120-w*8,-12-w*10],[-25,-18-w*9],[0,-25-w*7]],null,U.rgba(green,.45),1);
      }else if(id==='snare'){
        c.translate(Math.min(r,150),-8);glyph(c,35,p,green);for(var n=0;n<6;n++){var ax=n*TAU/6;spike(c,Math.cos(ax)*28,Math.sin(ax)*7,5,12,'#b9c5a6');}
      }else if(id==='rain'){
        glyph(c,38,p,green);motes(c,16,70,p,green);
      }else if(id==='meteor'){
        glyph(c,35,p,fire);glow(c,0,-58,75,fire,.25);for(var me=0;me<9;me++)path(c,[[0,-60],[Math.cos(me)*45,-90-Math.abs(Math.sin(me))*35]],null,U.rgba(fire,.6),1.5);motes(c,17,60,p,fire);
      }else if(id==='blink'){
        var dx=(f.fromX-f.x)*(f.dir||1),dy=f.fromY-f.y;glyph(c,40,p,purple);c.save();c.translate(dx,dy);glyph(c,35,p,purple);c.restore();path(c,[[dx,dy-32],[dx*.7,dy-38],[dx*.3,-22],[0,-32]],null,U.rgba(purple,.65),2);
      }else if(id==='nova'||id==='frost'){
        var radius=Math.min(r,250)*(.25+p*.75);glyph(c,radius,p,ice);for(var z=0;z<12;z++){var th=z*TAU/12,ix=Math.cos(th)*radius,iy=Math.sin(th)*radius*.24;spike(c,ix,iy,4,(10+z%4*7)*Math.sin(p*Math.PI),ice);}motes(c,24,radius,p,ice);
      }else if(id==='chain'||id==='shade'){
        var links=f.links||[];links.forEach(function(q){var x1=(q[0]-f.x)*(f.dir||1),y1=q[1]-f.y,x2=(q[2]-f.x)*(f.dir||1),y2=q[3]-f.y;var pts=[];for(var b=0;b<=10;b++){var n=b/10;pts.push([x1+(x2-x1)*n+Math.sin(b*7+p*20)*5,y1+(y2-y1)*n+Math.cos(b*5+p*18)*6]);}path(c,pts,null,id==='shade'?'#ba9bdc':'#d9b7ff',5);path(c,pts,null,'#fff4ff',1.5);glow(c,x2,y2,24,purple,.4);});glyph(c,28,p,purple);
      }else if(id==='cinder'){
        var crad=Math.min(r,250)*(.3+p*.7);glyph(c,crad,p,fire);for(var q=0;q<14;q++){var cx=-crad+q*crad/7;spike(c,cx,0,5,(12+q%4*8)*Math.sin(p*Math.PI),q%2?fire:'#ffe1a1');}motes(c,38,crad,p,fire);
      }else if(id==='ripple'){
        glow(c,0,-10,75,fire,.3);ring(c,0,0,r*(.3+p*.7),12,U.rgba(gold,.8),2);for(var ri=0;ri<7;ri++)spike(c,(ri-3)*r/5,0,5,(12+ri%3*10)*Math.sin(p*Math.PI),'#9a6749');motes(c,24,r,p,fire);
      }else if(id==='sweep'){
        arc(c,Math.min(r,250)*(.55+p*.4),p,gold,-1.2);arc(c,Math.min(r,250)*(.45+p*.35),p,gold,1.9);motes(c,28,Math.min(r,250),p,gold);
      }else if(id==='fan'){
        glow(c,5,-32,45,green,.25);for(var fa=0;fa<5;fa++){var angle=(fa-2)*.14;path(c,[[0,-30],[Math.cos(angle)*38,-30+Math.sin(angle)*38]],null,U.rgba(green,.7),1.4);}motes(c,15,55,p,green);
      }else if(id==='burst'){
        glow(c,10,-28,32,gold,.25);ring(c,10,-28,10+p*8,13+p*7,U.rgba(gold,.6),1);
      }else if(id==='blizzard'){
        glyph(c,Math.min(r,250),p,ice);for(var bz=0;bz<14;bz++){var bx=(bz-7)*Math.min(r,250)/8,by=-150+((bz*47+p*160)%150);spike(c,bx,by,2,6,ice);}motes(c,26,Math.min(r,250),p,ice);
      }else if(id==='inferno'){
        var ir=Math.min(r,300)*(.4+p*.6);glyph(c,ir,p,fire);for(var ib=0;ib<14;ib++)spike(c,-ir+ib*ir/7,0,7,(12+ib%4*9)*Math.sin(p*Math.PI),ib%2?fire:'#ffd18e');motes(c,38,ir,p,fire);
      }else if(id==='meteorAir'||id==='burstImpact'){
        var blast=Math.min(r,130)*(.25+p*.75);glow(c,0,0,blast,'#ff8a3d',.45);ring(c,0,0,blast,blast,'rgba(255,179,90,.7)',2);
        for(var mb=0;mb<12;mb++){var ma=mb*TAU/12;path(c,[[Math.cos(ma)*blast*.2,Math.sin(ma)*blast*.2],[Math.cos(ma)*blast,Math.sin(ma)*blast]],null,mb%2?'#ffb65c':'#ff7440',2);}
      }
      var strength=Math.min(1,p*7)*Math.min(1,(1-p)*3),size=Math.min(300,Math.max(100,r*1.3));
      if(['quake','cry','whirl','pyre','cinder','nova','frost'].indexOf(id)>=0){
        var mid=id==='quake'?Math.min(r,170)*.5:0;
        sprite(c,id,mid,-28,size,size*.68,.68*strength);
      }else if(id==='bash')sprite(c,id,45,-40,130,105,.7*strength);
      else if(id==='smoke')sprite(c,id,-35,-25,150,80,.65*strength);
      else if(id==='bulwark')sprite(c,id,0,-42,105,115,.6*strength);
      else if(id==='blink'){
        sprite(c,id,0,-38,82,115,.65*strength);
        sprite(c,id,(f.fromX-f.x)*(f.dir||1),f.fromY-f.y-38,82,115,.65*strength);
      }else if(id==='shade'){
        (f.links||[]).forEach(function(q){sprite(c,id,(q[2]-f.x)*(f.dir||1),q[3]-f.y,65,50,.7*strength);});
      }else if(id==='chain'){
        (f.links||[]).forEach(function(q){var x1=(q[0]-f.x)*(f.dir||1),y1=q[1]-f.y,x2=(q[2]-f.x)*(f.dir||1),y2=q[3]-f.y,dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);if(len<1||len>1000)return;c.save();c.translate((x1+x2)/2,(y1+y2)/2);c.rotate(Math.atan2(dy,dx));sprite(c,'chain',0,0,len,Math.min(80,len*.5),.6*strength);c.restore();});
      }else if(['ripple','sweep','inferno','blizzard'].indexOf(id)>=0){
        sprite(c,id,0,id==='blizzard'?-95:-28,size,id==='blizzard'?Math.min(230,size):size*.68,.72*strength);
      }else if(id==='fan')sprite(c,'fan',15,-35,100,76,.7*strength);
      else if(id==='burstImpact')sprite(c,'burst',0,0,Math.min(r*2,250),Math.min(r*2,250),.75*strength);
      c.restore();return true;
    }
  };
  var oldSkill=W.Feel.skill;W.Feel.skill=function(g,id,x,y,dir,opt,actor){
    oldSkill.apply(this,arguments);
    if(basic.indexOf(id)>=0){
      add(g,id,x,y,dir,opt,actor);
      if(id==='whirl'&&add(g,id,x,y,-dir,opt,actor))g.fx[g.fx.length-1].t=-((opt&&opt.gap)||.2);
    }
  };
  var oldImpact=W.Feel.impact;W.Feel.impact=function(g,s){
    oldImpact.apply(this,arguments);
    if(s.owner==='hero'&&(s.kind==='meteor'||(s.kind==='arrow'&&s.vfx==='burst'))){
      var rects=g.room&&g.room.rects||[],radius=s.r||0;
      var grounded=(s.vy||0)>0&&rects.some(function(rect){return s.x+radius>=rect.x&&s.x-radius<=rect.x+rect.w&&s.y<=rect.y&&s.y+radius>=rect.y;});
      var base=g.fx[g.fx.length-1];if(base&&base.kind==='eruption')base.airborne=!grounded;
      add(g,s.kind==='meteor'?'meteorAir':'burstImpact',s.x,s.y,1,{area:s.blast||80});
    }
  };
  var oldDraw=W.Feel.draw;W.Feel.draw=function(c,g){oldDraw.apply(this,arguments);g.fx.forEach(function(f){if(f.kind==='skillvfx'&&f.t>=0)V.draw(c,f,Math.min(1,f.t/f.life));});};
  // 强化已有弹道画法：附着真实弹道，而不是提前猜测落点。
  var projectile=W.CombatArt.projectile;
  W.CombatArt.projectile=function(c,s,t){
    var drawn=projectile.apply(this,arguments);
    if(!drawn||s.owner!=='hero'||(s.kind!=='arrow'&&s.kind!=='meteor'&&s.kind!=='trap'))return drawn;
    if(s.kind==='arrow'&&!V.projectileKey(s))return drawn;
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy||0,s.vx||1));c.globalCompositeOperation='lighter';
    if(s.kind==='trap'){
      sprite(c,'snare',0,0,75,48,.8);
    }else if(s.kind==='arrow'){
      var length=(s.r||0)>=10?78:42;
      for(var j=0;j<3;j++){c.beginPath();c.ellipse(-10-j*15,0,5+j*2,9+j*2,0,0,TAU);c.strokeStyle=U.rgba('#d8f5ad',.5-j*.12);c.lineWidth=1;c.stroke();}
      path(c,[[-length,0],[7,0]],null,U.rgba('#fff8d6',.65),1.2);
      sprite(c,s.vfx==='hawk'?'hawk':'pierce',-20,0,(s.vfx==='hawk'?125:105),48,.7);
    }else{
      for(var i=0;i<4;i++){var yy=(i-1.5)*5;path(c,[[-85-i*14,yy],[-35,yy*1.4],[-10,yy*.6]],null,U.rgba(i%2?'#ffb453':'#ff632f',.55),2-i*.3);}
      glow(c,0,0,35,'#ff8a3d',.2);
      c.save();c.rotate(-Math.PI/4);sprite(c,'meteor',-25,-25,115,115,.8);c.restore();
    }
    c.restore();return drawn;
  };
  // 壁垒沿用角色原有持续计时；只读状态，不创建判定。
  var rigDraw=G.Rig.draw;
  G.Rig.draw=function(c,h,t){
    rigDraw.apply(this,arguments);
    if(!(h.bulwarkT>0)||h.downed)return;
    c.save();c.globalCompositeOperation='lighter';c.translate(h.x,h.y-42);
    var pulse=.35+Math.sin(t*4)*.08;glow(c,0,0,75,'#e3c289',pulse*.25);
    ring(c,0,0,39,62,U.rgba('#f4dfaf',pulse),1.4);ring(c,0,0,45,67,U.rgba('#bca47c',pulse*.45),.8);
    for(var i=0;i<4;i++){var a=i*TAU/4+t*.3,x=Math.cos(a)*40,y=Math.sin(a)*60;path(c,[[x,y-5],[x+3,y],[x,y+5],[x-3,y]],U.rgba('#fff0cc',pulse));}
    c.restore();
  };
})();
