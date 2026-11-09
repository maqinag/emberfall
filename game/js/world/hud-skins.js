/* 衣橱：预览和装备当前角色、当前武器的外观。 */
(function () {
  'use strict';
  var G = window.G, W = G.World, K = W.HUD.kit;
  function rows(p) {
    var list = [{kind:'hero', id:null, name:'角色默认外观'}];
    W.Skins.ids('hero',p.id).forEach(function (id) { list.push({kind:'hero',id:id,name:W.Skins.LIST[id].name}); });
    list.push({kind:'weapon',id:null,name:'武器默认外观'});
    W.Skins.ids('weapon',p.weaponId).forEach(function (id) { list.push({kind:'weapon',id:id,name:W.Skins.LIST[id].name}); });
    list.push({kind:'back',name:'返回'}); return list;
  }
  function equipped(p, r) { return r.kind === 'hero' ? (p.heroSkin || null) === r.id : r.kind === 'weapon' && (p.weaponSkins[p.weaponId] || null) === r.id; }
  W.Modes.skins = {
    update: function (g) {
      var p=g.player, list=rows(p), inp=g.input;
      if (g.cursor >= list.length) g.cursor=list.length-1;
      g.menu(list.length,'up','down');
      var r=list[g.cursor];
      if (inp.pausePress || (inp.interactPress && r.kind === 'back')) { g.mode=g.skinBack || 'hub'; g.cursor=0; return; }
      if (!inp.interactPress) return;
      if (r.id && !W.Skins.equip(p,r.id)) { G.Sound.play('click'); return; }
      if (!r.id && r.kind === 'hero') p.heroSkin=null;
      if (!r.id && r.kind === 'weapon') delete p.weaponSkins[p.weaponId];
      G.Sound.play('click'); g.writeSave();
    },
    draw: function (ctx,g) {
      var p=g.player, list=rows(p), selected=list[Math.min(g.cursor,list.length-1)], top=Math.max(0,Math.min(g.cursor-5,list.length-7));
      K.fade(ctx,.75); K.panel(ctx,90,70,1100,570);
      K.text(ctx,'衣橱',640,120,'600 32px '+K.SERIF,'#efe2c4','center');
      K.text(ctx,'外观不影响属性 · 当前武器：'+p.wdef.name,640,153,'400 15px '+K.SANS,'#a89878','center');
      list.slice(top,top+7).forEach(function (r,j) {
        var i=top+j, y=195+j*55, on=i===g.cursor, locked=r.id&&!p.skinOwned[r.id];
        K.text(ctx,(on?'›  ':'')+r.name,155,y,'600 20px '+K.SERIF,locked?'#6e6450':on?'#ffd98a':'#c8b89a');
        var status=locked?'未拥有':equipped(p,r)?'已装备':r.id?W.TUNE.WISH.tiers[W.Skins.LIST[r.id].tier].name:'';
        K.text(ctx,status,615,y,'400 15px '+K.SANS,'#a89878','right');
      });
      var preview=Object.assign({},p,{x:880,y:520,scale:2.2,_rig:null,_combatEcho:null,isPlayer:false,weaponSkins:Object.assign({},p.weaponSkins)});
      if (selected.kind==='hero') preview.heroSkin=selected.id;
      if (selected.kind==='weapon') preview.weaponSkins[p.weaponId]=selected.id;
      G.Rig.draw(ctx,preview,g.time);
      K.text(ctx,'↑↓ 选择    '+K.key('interact')+' 装备    Esc 返回',640,604,'400 15px '+K.SANS,'#a89878','center');
    }
  };
})();
