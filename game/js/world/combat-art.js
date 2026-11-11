/* 战斗绘制语言：武器轨迹、实体弹道、技能轮廓及真实姿态残影。只画图，不结算战斗。 */
(function () {
  "use strict";
  var G = window.G, W = G.World, U = G.U, TAU = Math.PI * 2;
  var PALETTE = {
    vanguard: { edge: "#fff4ce", body: "#eab85f", shade: "#ad603c" },
    ranger: { edge: "#f2ffe5", body: "#b3d59a", shade: "#668c71" },
    mage: { edge: "#f8e6ff", body: "#c49aef", shade: "#7753b2" },
    ice: { edge: "#f0ffff", body: "#a7e3f3", shade: "#4b96ba" }
  };
  function path(ctx, pts, fill, stroke, width) {
    ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.stroke(); }
  }
  function ellipse(ctx, x, y, rx, ry, col, width) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU);
    if (width) { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke(); }
    else { ctx.fillStyle = col; ctx.fill(); }
  }
  function glow(ctx, x, y, r, col, a) {
    var gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, U.rgba(col, a)); gr.addColorStop(1, U.rgba(col, 0));
    ctx.fillStyle = gr; ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function rune(ctx, x, y, r, col, t, squash) {
    ctx.save(); ctx.translate(x,y); ctx.scale(1,squash || 1); ctx.rotate(t * .3);
    ctx.strokeStyle = col; ctx.lineWidth = 1.4;
    for (var i=0;i<3;i++) { ctx.beginPath(); ctx.arc(0,0,r,i*TAU/3+.12,i*TAU/3+1.8); ctx.stroke(); }
    for (var k=0;k<8;k++) { var a=k*TAU/8; ctx.save();ctx.rotate(a);path(ctx,[[r-3,0],[r+3,-3],[r+8,0],[r+3,3]],null,col,1);ctx.restore(); }
    ctx.restore();
  }
  function crescent(ctx, reach, up, p, col, wide) {
    var start = up ? 1.08 : -1.08, end = start + (up ? -1 : 1) * 2.16 * Math.min(1, .28+p*2.7);
    var points=[], inner=[], n=24;
    for(var i=0;i<=n;i++) {
      var q=i/n, a=start+(end-start)*q, thickness=(wide?20:12)*Math.sin(q*Math.PI)*(.7+.3*(1-p));
      points.push([Math.cos(a)*reach,Math.sin(a)*reach*.73]);
      inner.unshift([Math.cos(a)*(reach-thickness),Math.sin(a)*(reach-thickness)*.73]);
    }
    path(ctx,points.concat(inner),U.rgba(col,.65*(1-p)));
    path(ctx,points,null,U.rgba("#fff9e8",.95*(1-p)),wide?2.8:1.7);
    // 断续的次级弧保留空隙，主斩击的尖端仍是视觉中心。
    ctx.strokeStyle=U.rgba(col,.25*(1-p));ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(0,0,reach*.91,reach*.66,0,start,end,up);ctx.stroke();
  }
  function ice(ctx, r, col) {
    path(ctx,[[-r,0],[-r*.2,-r*.7],[r,0],[-r*.2,r*.7]],col,"#f1ffff",.8);
    path(ctx,[[-r,0],[r,0],[-r*.2,-r*.7]],"#e4fcff");
  }
  function fissure(ctx, r, p, col) {
    var pts=[], age=1-p;
    for(var i=0;i<=20;i++) {
      var x=-r+i*r/10, y=Math.sin(i*3.7)*3+Math.sin(i*1.2)*2;
      pts.push([x,y]);
    }
    // 不规则地表裂口、细分叉和尘雾；亮边只占裂口的一部分。
    path(ctx,pts,null,U.rgba("#372b29",age),7);
    path(ctx,pts,null,U.rgba(col,age*.8),1.6);
    for(var j=2;j<19;j+=3) {
      var point=pts[j], side=j%2?1:-1;
      path(ctx,[point,[point[0]+8,point[1]-side*7],[point[0]+14,point[1]-side*9],[point[0]+17,point[1]-side*17]],null,U.rgba(col,age*.5),.85);
    }
    for(var k=0;k<11;k++) {
      var sx=-r+(k+.5)*r/5.5, h=(14+k%3*13)*Math.sin(Math.PI*Math.min(1,p*1.3));
      ctx.save();ctx.globalCompositeOperation='source-over';
      ellipse(ctx,sx,-3,12+p*18,4+p*6,U.rgba('#ab8a64',age*.12));ctx.restore();
      ctx.save();ctx.translate(sx,-h);ctx.rotate(k*.7+p*2);
      path(ctx,[[-5,0],[-3,-5],[3,-7],[6,-1],[2,4]],U.rgba('#817367',age));
      path(ctx,[[-3,-5],[3,-7],[6,-1],[0,0]],U.rgba('#c2ac88',age));ctx.restore();
    }
  }
  function wind(ctx, length, p, col) {
    for(var i=0;i<4;i++) {
      var y=(i-1.5)*10, start=-length*(.3+i*.12);
      ctx.beginPath();ctx.moveTo(start,y);ctx.quadraticCurveTo(-length*.25,y-5,length*.12,y*.3);
      ctx.strokeStyle=U.rgba(col,(1-p)*(.55-i*.08));ctx.lineWidth=i?1:2;ctx.stroke();
    }
  }
  W.CombatArt = {
    palette: function (id) { return PALETTE[id] || PALETTE.vanguard; },
    glow: glow,
    rune: rune,
    slash: function (ctx,f,p) {
      ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
      if(f.style==='flurry') {
        ctx.save();ctx.translate(4,-13);crescent(ctx,f.reach*.7,false,p,f.col,false);ctx.restore();
        ctx.save();ctx.translate(8,15);crescent(ctx,f.reach*.62,true,p,f.col,false);ctx.restore();
      } else crescent(ctx,f.reach,f.up,p,f.col,f.style==='slam'||f.big);
    },
    thrust: function (ctx,f,p) {
      if(f.style==='flurry') { this.slash(ctx,f,p);return; }
      ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
      var len=f.reach*Math.min(1,.4+p*2), gr=ctx.createLinearGradient(0,0,len,0);
      gr.addColorStop(0,U.rgba(f.col,0));gr.addColorStop(.8,U.rgba(f.col,.55*(1-p)));gr.addColorStop(1,U.rgba('#ffffff',1-p));
      path(ctx,[[0,-5],[len-15,-2],[len+3,0],[len-15,2],[0,5]],gr);
      wind(ctx,len*.6,p,f.col);
    },
    projectile: function (ctx,s,t) {
      if(s.owner!=='hero' || ['arrow','orb','ice','meteor','trap'].indexOf(s.kind)<0)return false;
      ctx.save();ctx.translate(s.x,s.y);var angle=Math.atan2(s.vy||0,s.vx||1),r=s.r||10;
      if(s.kind==='trap') {
        ellipse(ctx,0,7,26,7,'#31453d');ellipse(ctx,0,6,26,7,'#b3d59a',1.5);
        for(var k=0;k<6;k++){var a=k*TAU/6;path(ctx,[[Math.cos(a)*24,6+Math.sin(a)*6],[Math.cos(a)*20,-6],[Math.cos(a)*15,5]],'#a9b3a1','#d9e6ce',.7)}
        rune(ctx,0,6,18,U.rgba('#cfe4b5',.65),t,.3);ctx.restore();return true;
      }
      ctx.rotate(angle);
      var pal=PALETTE[s.kind==='ice'?'ice':s.kind==='arrow'?'ranger':'mage'], shotColor=W.HeroSkinFX&&W.HeroSkinFX.color(s.skin)||pal.body;
      ctx.globalCompositeOperation='lighter';
      glow(ctx,0,0,r*2.2,shotColor,.25);
      var tail=s.kind==='meteor'?105:s.kind==='arrow'?(r>9?90:40):48;
      var grad=ctx.createLinearGradient(-tail,0,7,0);grad.addColorStop(0,U.rgba(shotColor,0));grad.addColorStop(1,U.rgba(shotColor,.55));
      path(ctx,[[-tail,0],[-r,-r*.6],[r,0],[-r,r*.6]],grad);
      ctx.globalCompositeOperation='source-over';
      if(s.kind==='arrow') {
        ctx.strokeStyle='#bca986';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(8,0);ctx.stroke();
        path(ctx,[[13,0],[3,-3.5],[5,0],[3,3.5]],'#eaf1e4','#69817a',.6);
        path(ctx,[[-24,-1],[-30,-5],[-20,-4],[-16,-1]],'#b5c9a4');
        path(ctx,[[-24,1],[-30,5],[-20,4],[-16,1]],'#819575');
        if(r>9){ctx.globalCompositeOperation='lighter';wind(ctx,tail,(Math.sin(t*8)+1)*.2,shotColor);}
      } else if(s.kind==='ice') { ice(ctx,r*.95,'#84cbe7'); }
      else if(s.kind==='meteor') {
        path(ctx,[[-r,-r*.5],[-r*.5,-r],[r*.4,-r*.85],[r,0],[r*.5,r*.7],[-r*.6,r*.8]],'#44373b','#c07a54',1.4);
        path(ctx,[[-r*.65,-r*.4],[-2,-r*.7],[r*.4,-2],[0,r*.5]],'#d76b36');
        path(ctx,[[-r*.5,-r*.1],[0,-r*.25],[r*.5,0],[0,r*.25]],'#fff1b1');
        ctx.globalCompositeOperation='lighter';glow(ctx,-3,0,r*1.6,'#ffaf59',.4);
        for(var m=0;m<4;m++)path(ctx,[[-r-10-m*15,-6+m*4],[-r-25-m*15,-8+m*4]],null,U.rgba('#d3a5ef',.8-m*.15),1.8);
      } else {
        // 炎球：温暖火核、紫色外焰，与冰晶的实体轮廓区分。
        path(ctx,[[-r*1.5,0],[-r*.5,-r*.8],[r*.6,-r*.65],[r,0],[r*.5,r*.7],[-r*.4,r*.6]],'#9a69cb');
        ellipse(ctx,1,0,r*.6,r*.55,'#edac60');ellipse(ctx,3,-1,r*.28,r*.26,'#fff4c9');
        ctx.globalCompositeOperation='lighter';rune(ctx,0,0,r*1.1,U.rgba(shotColor,.7),t*5,1);
      }
      ctx.restore();return true;
    },
    effect: function (ctx,f,p) {
      var a=1-p, r=f.r||80, col=f.col||'#e9bd73';
      ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha*=a;
      var kind=f.kind;
      if(kind==='reactionArt'){W.ReactionArt.draw(ctx,f,p);ctx.restore();return;}
      if(kind==='seq'){if(W.ArtPack)W.ArtPack.drawFx(ctx,f,p);ctx.restore();return;}
      if(W.VanguardFx&&W.VanguardFx.has(kind)){W.VanguardFx.draw(ctx,f,p);ctx.restore();return;}
      if(kind==='quake') {ctx.translate((f.dir||1)*90,0);fissure(ctx,r,p,col);glow(ctx,0,-5,60,col,.25*a);}
      else if(kind==='whirl') {ctx.translate(0,-42);ctx.scale(f.dir||1,.55);crescent(ctx,r,false,p,col,true);ctx.rotate(Math.PI);crescent(ctx,r,true,p,col,true);}
      else if(kind==='bash') {
        ctx.scale(f.dir||1,1);
        var front=(f.reach||210)*(.45+.55*Math.min(1,p*3))-16;
        ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(front,-42,16,38,0,-1.25,1.25);ctx.stroke();
        ctx.translate(front,-40);wind(ctx,front,p,col);
      }
      else if(kind==='cry') {r*=.45+p*.55;ellipse(ctx,0,-35,r,r*.65,col,2);rune(ctx,0,0,r*.65,col,p,.28);}
      else if(kind==='pierce'||kind==='rain') {
        rune(ctx,0,-34,kind==='rain'?25:17,col,p,.65);
        if(kind==='pierce'){ctx.translate((f.dir||1)*28,-26);ctx.scale(f.dir||1,1);wind(ctx,60,p,col);}
      }
      else if(kind==='smoke') {
        ctx.globalCompositeOperation='source-over';
        for(var sm=0;sm<6;sm++){var sx=Math.sin(sm*2.1)*22, sy=-15-sm*7;ellipse(ctx,sx-p*(f.dir||1)*25,sy-p*14,14+p*16,12+p*13,U.rgba('#7c8b82',.34));}
      }
      else if(kind==='snare') {ctx.translate((f.dir||1)*(f.reach===undefined?120:f.reach),0);rune(ctx,0,-2,32,col,p,.28);}
      else if(kind==='meteor') {rune(ctx,0,-35,27,'#c5a1ed',p,.8);glow(ctx,0,-35,35,'#ffc278',.35*a);}
      else if(kind==='portal') {
        var rr=30*(.75+Math.sin(p*Math.PI)*.25);rune(ctx,0,-38,rr,col,f.t*6,.8);ellipse(ctx,0,-38,rr*.65,rr*1.2,col,1.1);
        for(var sh=0;sh<8;sh++){var sa=sh*TAU/8;ctx.save();ctx.translate(Math.cos(sa)*(rr+p*20),-38+Math.sin(sa)*(rr+p*20));ctx.rotate(sa+p);path(ctx,[[-2,0],[0,-4],[2,0],[0,4]],col);ctx.restore();}
      }
      else if(kind==='nova'||kind==='iceBurst') {
        var rr2=r*(kind==='nova'?.35+p*.65:.25+p*.5), count=kind==='nova'?16:9;
        if(kind==='nova')ellipse(ctx,0,-4,rr2,rr2*.28,col,2.2);
        for(var j=0;j<count;j++) {
          var aa=j*TAU/count;ctx.save();ctx.translate(Math.cos(aa)*rr2,-8+Math.sin(aa)*rr2*.32);ctx.rotate(aa-Math.PI/2);
          ice(ctx,(kind==='nova'?14:8)*(1-p*.5),col);ctx.restore();
        }
      }
      else if(kind==='chain') {rune(ctx,0,-35,22,col,p,.8);}
      else if(kind==='eruption') {
        if(f.airborne){
          var br=Math.min(r,120)*(.25+p*.65);glow(ctx,0,0,br,'#ffc16b',.45*a);
          ellipse(ctx,0,0,br,br,'#e8a258',2*(1-p)+.5);
          for(var ar=0;ar<10;ar++){var an=ar*TAU/10;path(ctx,[[Math.cos(an)*br*.3,Math.sin(an)*br*.3],[Math.cos(an)*br,Math.sin(an)*br]],null,U.rgba('#ffc281',a),1.5);}
        }else{
        var spread=r*(.25+p*.7);ellipse(ctx,0,2,spread,spread*.24,'#e8a258',3*(1-p)+.5);
        glow(ctx,0,-8,Math.min(85,r),'#ffc16b',.45*a);
        for(var z=0;z<9;z++){
          var dx=(z-4)*spread/5,dy=-Math.sin((z+.5)/9*Math.PI)*r*.65*Math.sin(p*Math.PI);
          path(ctx,[[dx-5,dy],[dx+Math.sin(z)*4,dy-14*a],[dx+5,dy+3]],z%2?'#f3b465':'#ad87cb');
        }
        fissure(ctx,r*.65,p,'#e9a45c');
        }
      }
      else if(kind==='parry') {rune(ctx,0,0,30+p*18,col,p,.9);for(var b=0;b<4;b++){ctx.rotate(Math.PI/2);path(ctx,[[8,0],[50+p*22,0]],null,col,1.5);}}
      else if(kind==='execute') {ctx.rotate(-.55);path(ctx,[[-r,0],[0,-6],[r,0],[0,6]],'#fff3ce');glow(ctx,0,0,70,col,.5*a);}
      else if(kind==='arrowHit') {ctx.scale(f.dir||1,1);for(var e=0;e<5;e++)path(ctx,[[p*12,-2],[-8-p*(18+e*4),(e-2)*7*p]],null,col,1);}
      ctx.restore();
    },
    // 记录最近三张真实绘制的姿态；不递归调用骨骼，也不推进布料第二次。
    echoes: function (ctx,h,t) {
      var st=h._combatEcho;
      if(!st)return;
      if(h.downed || st.weapon!==h.weaponId || Math.abs(h.x-st.x)+Math.abs(h.y-st.y)>140 || t<st.time) {st.frames.forEach(function(f){f.at=-100;});}
      st.x=h.x;st.y=h.y;st.time=t;
      st.frames.forEach(function(f){
        var age=t-f.at;if(age<0||age>.19)return;
        ctx.save();ctx.globalAlpha*=.22*(1-age/.19);ctx.translate(f.x-h.x,f.y-h.y);ctx.scale(f.dir*f.scale,f.scale);
        ctx.drawImage(f.canvas,-90,-125,180,160);ctx.restore();
      });
    },
    actor: function (ctx,h,t,scale,dir,paint) {
      if(!(h.rollT>0) || h.downed) {paint(ctx);return;}
      var st=h._combatEcho;
      if(!st){
        function cv(){var c=document.createElement('canvas');c.width=360;c.height=320;return c;}
        st=h._combatEcho={live:cv(),frames:[{canvas:cv(),at:-100},{canvas:cv(),at:-100},{canvas:cv(),at:-100}],next:0,last:-100,x:h.x,y:h.y,time:t,weapon:h.weaponId};
      }
      st.weapon=h.weaponId;
      var skinColor=W.HeroSkinFX&&W.HeroSkinFX.color(h.heroSkin), echoColor=skinColor||this.palette(h.id||h.def.id).body;
      var c=st.live.getContext('2d');c.clearRect(0,0,360,320);c.save();c.translate(180,250);c.scale(2,2);paint(c);c.restore();
      ctx.save();
      if(h.iframe>0){ctx.shadowColor=echoColor;ctx.shadowBlur=3;}
      ctx.drawImage(st.live,-90,-125,180,160);ctx.restore();
      if(t-st.last>=.055){
        var f=st.frames[st.next],fc=f.canvas.getContext('2d');fc.clearRect(0,0,360,320);fc.drawImage(st.live,0,0);
        fc.globalCompositeOperation='source-atop';fc.fillStyle=U.rgba(echoColor,.55);fc.fillRect(0,0,360,320);fc.globalCompositeOperation='source-over';
        f.at=t;f.x=h.x;f.y=h.y;f.dir=dir;f.scale=scale;st.next=(st.next+1)%3;st.last=t;
      }
      // 朝后收束的细风线；在人物局部坐标里绘制，不会改变真实位置。
      ctx.save();ctx.scale((Math.abs(h.vx)>10?Math.sign(h.vx):h.rollDirX||dir)*dir,1);ctx.translate(-3,-30);wind(ctx,38,1-Math.min(1,h.rollT/.34),echoColor);ctx.restore();
    }
  };
})();
