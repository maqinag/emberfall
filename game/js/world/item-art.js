/* 展示层共享：具名物品图标、奖励文字映射、旧金卡片。只读取游戏数据。 */
(function () {
  'use strict';
  var G=window.G,W=G.World,K=W.HUD.kit,images={},pending=[];
  var data=G.COMPANION_ART&&G.COMPANION_ART.sprites||{};
  Object.keys(data).forEach(function(key){
    var im=new Image();images[key]=im;
    pending.push(new Promise(function(resolve){im.onload=resolve;im.onerror=resolve;}));
    im.src=data[key].src;
  });
  var A=W.ItemArt={
    ready:function(){return Promise.all(pending);},
    key:function(it){return it&&it.legend&&W.Legend.LIST[it.legend]?it.legend:it&&it.slot||'charm';},
    reward:function(r){
      var name=r.text||'',result={key:'dust',kind:'material'};
      Object.keys(W.Legend.LIST).some(function(id){if(name===W.Legend.LIST[id].name){result={key:id,kind:'gear',rarity:4};return true;}return false;});
      if(result.kind==='gear')return result;
      W.TUNE.GEAR.rarity.forEach(function(t,i){W.Gear.SLOTS.forEach(function(s){if(name===t.name+W.TUNE.GEAR.names[s])result={key:s,kind:'gear',rarity:i};});});
      if(result.kind==='gear')return result;
      var tables=[['herb',W.TUNE.HERBS.list],['potion',W.TUNE.HERBS.potions],['rune',W.TUNE.RUNES.list],['look',W.TUNE.WISH.looks],['decor',W.TUNE.WISH.decor]];
      tables.forEach(function(pair){Object.keys(pair[1]).forEach(function(id){var n=pair[1][id].name;if(name===n||name.indexOf(n+' ×')===0||name==='符文 '+n||name==='灯灵外观 '+n||name==='营地装饰 '+n)result={key:pair[0]+'_'+id,kind:pair[0]};});});
      if(name.indexOf('残芯')===0)result.key='wick';
      if(name.indexOf('天赋点')===0)result.key='talent';
      return result;
    },
    draw:function(c,key,x,y,size){
      var im=images[key];if(!im||!im.complete||!im.naturalWidth)return false;
      c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      var scale=size/Math.max(im.naturalWidth,im.naturalHeight);
      c.drawImage(im,x-im.naturalWidth*scale/2,y-im.naturalHeight*scale/2,im.naturalWidth*scale,im.naturalHeight*scale);c.restore();return true;
    }
  };
  function line(c,x,y,x2,y2,col,w){c.strokeStyle=col;c.lineWidth=w||1;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
  var U=W.UICraft={
    ink:'#e9dcc0',muted:'#a99b80',gold:'#ae8244',
    text:function(c,s,x,y,size,col,align){K.text(c,s,x,y,'400 '+size+'px '+K.SANS,col||U.ink,align);},
    title:function(c,s,x,y,size,col,align){K.text(c,s,x,y,'600 '+size+'px '+K.SERIF,col||U.ink,align);},
    glow:function(c,x,y,r,col,a){c.save();c.globalAlpha*=a===undefined?1:a;var gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-r,y-r,r*2,r*2);c.restore();},
    box:function(c,x,y,w,h,on,col){
      c.save();var g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,on?'#34281b':'#201b1c');g.addColorStop(.5,on?'#211b17':'#141216');g.addColorStop(1,'#100e12');c.fillStyle=g;c.fillRect(x,y,w,h);
      c.strokeStyle=col||(on?'#d1a25b':'#59452f');c.lineWidth=on?1.6:1;c.strokeRect(x+.5,y+.5,w-1,h-1);
      c.strokeStyle='rgba(219,181,116,.10)';c.strokeRect(x+4.5,y+4.5,w-9,h-9);
      for(var i=0;i<8;i++){var px=x+8+(i*97)%Math.max(1,w-16),py=y+8+(i*37)%Math.max(1,h-16);line(c,px,py,Math.min(x+w-8,px+14),py,'rgba(214,181,131,.04)');}
      [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]].forEach(function(p){line(c,p[0]+p[2]*2,p[1]+p[3]*12,p[0]+p[2]*12,p[1]+p[3]*2,on?'#e2b770':'#917044');});c.restore();
    },
    frame:function(c,g,title,subtitle){
      c.save();K.fade(c,.78);var gr=c.createLinearGradient(0,0,0,720);gr.addColorStop(0,'rgba(12,10,15,.96)');gr.addColorStop(.65,'rgba(16,12,16,.92)');gr.addColorStop(1,'rgba(26,17,17,.96)');c.fillStyle=gr;c.fillRect(44,40,1192,646);
      U.glow(c,640,720,540,'rgba(111,56,25,.18)');c.strokeStyle='#806039';c.lineWidth=1;c.strokeRect(44.5,40.5,1191,645);c.strokeStyle='#382b24';c.strokeRect(49.5,45.5,1181,635);
      U.title(c,'烬崖',76,80,21,'#b69b70');U.text(c,'EMBERFALL RIDGE',77,96,8,'#816e53');
      line(c,360,84,520,84,'#705333');line(c,760,84,920,84,'#705333');U.title(c,title,640,97,34,null,'center');
      if(subtitle)U.text(c,subtitle,640,126,13,U.muted,'center');
      for(var i=0;i<24;i++){var xx=80+(i*137)%1120,yy=160+((i*83-g.time*(6+i%4))%480+480)%480;c.fillStyle='rgba(234,152,73,'+(.12+.1*Math.sin(g.time+i))+')';c.fillRect(xx,yy,1,2);}c.restore();
    },
    section:function(c,s,x,y,w){U.title(c,s,x+w/2,y,17,'#c9b58f','center');line(c,x,y+12,x+w,y+12,'#4f3c2b');},
    icon:function(c,key,x,y,size,col){
      U.box(c,x-size/2,y-size/2,size,size,false,col||'#6a5034');U.glow(c,x,y,size*.65,'rgba(171,115,50,.10)');
      if(!A.draw(c,key,x,y,size*.92)){U.title(c,'◇',x,y+7,24,'#a98b5a','center');}
    },
    wrap:function(c,s,x,y,width,size,col,maxLines){
      c.save();c.font='400 '+size+'px '+K.SANS;var lines=[],row='';Array.from(s||'').forEach(function(ch){if(c.measureText(row+ch).width>width&&row){lines.push(row);row='';}row+=ch;});if(row)lines.push(row);
      var max=maxLines||lines.length;lines.slice(0,max).forEach(function(l,i){if(i===max-1&&lines.length>max){while(l&&c.measureText(l+'…').width>width)l=l.slice(0,-1);l+='…';}U.text(c,l,x,y+i*(size+5),size,col);});c.restore();return Math.min(lines.length,max)*(size+5);
    }
  };
})();
