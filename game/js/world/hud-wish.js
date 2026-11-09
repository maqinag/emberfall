/* 祈火界面。概率和保底直接写在上面 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;

  function rows(g) {
    var c = W.TUNE.WISH, p = g.player, look = p.petLook ? c.looks[p.petLook].name : "默认";
    var list = [
      { label: "祈火一次", info: c.cost + " 灯油", go: function () { g.wishOut = W.Wish.draw(g, 1); if(g.wishOut) g.wishAnim={elapsed:0}; } },
      { label: "祈火十次", info: c.tenCost + " 灯油，至少一件史诗", go: function () { g.wishOut = W.Wish.draw(g, 10); if(g.wishOut) g.wishAnim={elapsed:0}; } },
      { label: "灯灵外观", info: look + "（拥有 " + Object.keys(p.looks).length + " / " + Object.keys(c.looks).length + "）", go: function () { W.Wish.nextLook(g); } },
    ];
    if (W.Skins && W.Modes.skins) list.push({ label: "衣橱", info: "更换角色和武器外观", go: function () { g.mode="skins"; g.skinBack="wish"; g.cursor=0; } });
    list.push({ label: "离开", info: "", go: function () { g.mode="play"; } });
    return list;
  }

  function rewardArt(ctx, g, r, x, y, size) {
    var d = r.kind === "skin" && W.Skins && W.Skins.LIST[r.skin];
    if (!d || !G.Rig) { W.ItemArt.draw(ctx,W.ItemArt.reward(r).key,x,y,size); return; }
    var p=g.player, preview=Object.assign({},p,{x:x,y:y+size*.43,scale:size/105,_rig:null,_combatEcho:null,isPlayer:false,weaponSkins:Object.assign({},p.weaponSkins)});
    if (d.kind === "hero") preview.heroSkin=d.id;
    else { preview.weapon={base:d.target}; preview.weaponId=d.target; preview.weaponSkins[d.target]=d.id; }
    G.Rig.draw(ctx,preview,g.time);
  }

  function results(ctx, g) {
    var T = W.TUNE.WISH.tiers,U=W.UICraft,A=W.ItemArt;
    if(g.wishOut.length===1 && g.wishOut[0].kind==='skin') W.WishReveal.backdrop(ctx,g.wishOut[0].tier);
    U.title(ctx,'灯火回应了你',640,g.wishOut.length===1 && g.wishOut[0].kind==='skin'?112:145,26,null,'center');
    g.wishOut.forEach(function (r, i) {
      var one=g.wishOut.length===1,w=one?300:200,h=one?380:190,x=one?490:110+(i%5)*212,y=one?175:165+Math.floor(i/5)*204;
      var view=A.reward(r), color=view.rarity!==undefined?W.TUNE.GEAR.rarity[view.rarity].col:T[r.tier].col;
      if(!W.WishReveal.card(ctx,r.tier,x,y,w,h)) U.box(ctx,x,y,w,h,false,color);if(r.tier===3) W.WishReveal.shine(ctx,x,y,w,h,g.time);U.glow(ctx,x+w/2,y+h*.42,w*.65,'rgba(196,129,62,.14)');
      rewardArt(ctx,g,r,x+w/2,y+(one?155:72),one?(r.kind==='skin'?180:220):100);
      if(r.kind==='skin') U.text(ctx,'新',x+w-25,y+32,14,'#ffe2a0','center');
      U.title(ctx,r.text,x+w/2,y+(one?294:152),one?23:15,color,'center');
      U.text(ctx,T[r.tier].name,x+w/2,y+(one?329:177),12,T[r.tier].col,'center');
    });
    var skin=g.wishOut.filter(function(r){return r.kind==='skin';})[0];
    if(skin && W.WishReveal.banner(ctx,skin.tier,920,74,280,70)) U.text(ctx,'获得 '+skin.text,1060,112,13,'#f7e3bc','center');
    U.title(ctx,K.key('interact')+' 继续',640,633,18,'#d8ba87','center');
  }

  W.Modes.wish = {
    update: function (g, dt) {
      var inp = g.input;
      if (g.wishOut) {
        if(g.wishAnim && g.wishAnim.elapsed < 2.2){
          if(inp.interactPress||inp.pausePress)g.wishAnim.elapsed=2.2;
          else g.wishAnim.elapsed=Math.min(2.2,g.wishAnim.elapsed+(dt||0));
          return;
        }
        if (inp.interactPress || inp.pausePress) { g.wishOut = null; g.wishAnim=null; }
        return;
      }
      var list = rows(g);
      g.menu(list.length, "up", "down");
      if (inp.pausePress) { g.mode = "play"; return; }
      if (inp.interactPress) list[g.cursor].go();
    },
    draw: function (ctx, g) {
      var p = g.player, c = W.TUNE.WISH;
      var U=W.UICraft,A=W.ItemArt;
      U.frame(ctx,g,'祈火');
      if(g.wishOut && g.wishAnim && g.wishAnim.elapsed<2.2){
        var q=g.wishAnim.elapsed;
        U.glow(ctx,640,350,240,'rgba(240,136,49,'+(.18+q*.12)+')');
        ctx.save();ctx.translate(640,352);ctx.rotate(q*.35);ctx.strokeStyle='rgba(221,158,76,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,154,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(0,0,170,0,Math.PI*2);ctx.stroke();ctx.restore();
        A.draw(ctx,'wish_lamp',640,365,350);
        W.WishReveal.effect(ctx,g.wishOut,q);
        if(g.wishOut.length===10 && q>1.75){ctx.save();ctx.globalAlpha=Math.min(1,(q-1.75)*3);g.wishOut.forEach(function(r,i){W.WishReveal.cardBack(ctx,130+(i%5)*205,155+Math.floor(i/5)*205,170,190);});ctx.restore();}
        if(q>1 && !(g.wishOut.length===10 && q>1.75)){ctx.save();ctx.globalAlpha=Math.min(1,(q-1)*2);rewardArt(ctx,g,W.WishReveal.highlight(g.wishOut),640,280,105);ctx.restore();}
        U.title(ctx,q<.4?'注油':q<1?'聚火':q<1.6?'火光显现':'灯火回应了你',640,584,22,'#ecc68b','center');
        U.text(ctx,'F / Esc 跳过动画',640,643,13,U.muted,'center');return;
      }
      if (g.wishOut) { results(ctx, g); return; }
      U.glow(ctx,355,382,260,'rgba(241,126,44,.20)');
      ctx.save();ctx.translate(355,385);ctx.rotate(g.time*.07);ctx.strokeStyle='rgba(190,133,68,.4)';ctx.beginPath();ctx.arc(0,0,175,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(0,0,162,0,Math.PI*2);ctx.stroke();ctx.restore();
      A.draw(ctx,'wish_lamp',355,383,390);
      U.text(ctx,'灯油 '+p.oil+'    距保底传奇 '+Math.max(0,c.pity-p.wishN)+' 抽',640,133,16,'#dfb66f','center');
      ctx.save();if(!W.WishReveal.pityFrame(ctx,808,131,270,30)){ctx.fillStyle='#282020';ctx.fillRect(838,143,210,8);ctx.strokeStyle='#806039';ctx.strokeRect(837.5,142.5,211,9);}ctx.fillStyle='#dba152';ctx.fillRect(838,143,210*W.WishReveal.progress(p.wishN,c.pity),8);ctx.restore();
      U.section(ctx,'奖励预览',630,182,522);
      var previewLegend=W.Legend.ids(p.id)[0], previewName=previewLegend?W.Legend.LIST[previewLegend].name:'装备';
      [previewLegend||'head','body','head','charm'].forEach(function(key,i){U.icon(ctx,key,695+i*125,245,88);});
      [previewName,'皮甲','兜帽','护符'].forEach(function(n,i){U.title(ctx,n,695+i*125,319,15,'#d5bd92','center');});
      rows(g).forEach(function(r,i){var y=344+i*57,on=i===g.cursor;W.Mouse.row(i,648,y,484,48);U.box(ctx,648,y,484,48,on);U.title(ctx,(on?'›  ':'')+r.label,675,y+31,20,on?'#f1d298':'#cbb994');U.text(ctx,r.info,1110,y+30,13,U.muted,'right');});
      U.text(ctx,c.tiers.map(function(t){return t.name+' '+t.rate*100+'%';}).join('    '),640,606,13,U.muted,'center');
      U.text(ctx,'灯油来自今日委托、深根和首领。重复的大奖换成残料。不用真钱',640,630,12,U.muted,'center');
      U.text(ctx,K.nav('up','down')+'    Esc 离开',640,660,12,U.muted,'center');return;

    }
  };
})();
