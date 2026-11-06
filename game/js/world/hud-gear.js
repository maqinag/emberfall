/* 装备和符文界面。左右切页，装备页左边是穿着的，右边是背包 */
(function () {
  "use strict";

  var G = window.G, W = G.World, K = W.HUD.kit;
  var text = K.text, panel = K.panel, fade = K.fade, SERIF = K.SERIF, SANS = K.SANS;
  var PAGE = 8, SLOT_NAME = { head: "头部", body: "身体", hands: "手部", legs: "腿部", ring: "戒指", sigil: "武器铭刻", charm: "饰物" };

  var TABS = ["装备", "符文", "宝石", "属性"];

  // 从外面打开的回到游戏，从篝火打开的回到菜单
  function back(g) {
    if (g.gearFrom === "play") { g.gearFrom = null; g.mode = "play"; return; }
    g.mode = "rest";
    g.cursor = g.restItems.map(function (r) { return r.label; }).indexOf("装备");
  }

  function col(it) { return W.TUNE.GEAR.rarity[it.rarity].col; }

  // 返回下一行的 y，后面的内容接着排，不能写死位置
  function statsAt(ctx, it, x, y, brief) {
    var rows = W.Gear.lines(it);
    rows.forEach(function (l, i) { text(ctx, l, x, y + i * 20, "400 15px " + SANS, "#b8a888"); });
    if (it.legend) text(ctx, W.Legend.desc(it), x, y + rows.length * 20, "600 15px " + SANS, "#ff9a3a");
    var extra = it.legend ? 1 : 0, sets = it.set && !brief ? W.Sets.desc(it) : [];
    sets.forEach(function (l, i) { text(ctx, l, x, y + (rows.length + extra + i) * 20, "600 14px " + SANS, "#7ed08a"); });
    return y + (rows.length + extra + sets.length) * 20;
  }


  // 游标使用分组后的展示顺序，调用装备操作时映射回原背包索引。
  function ordered(p) {
    var out=[];
    W.Gear.SLOTS.forEach(function(slot){p.bag.forEach(function(it,i){if(it.slot===slot)out.push(i);});});
    p.bag.forEach(function(it,i){if(out.indexOf(i)<0)out.push(i);});
    return out;
  }

  function gearPage(ctx,g) {
    var p=g.player,U=W.UICraft,A=W.ItemArt,order=ordered(p),cur=p.bag[order[g.cursor]],tip=null;
    U.section(ctx,'角色装备',76,151,420);U.section(ctx,'装备背包',520,151,684);
    U.glow(ctx,341,390,210,'rgba(185,106,46,.16)');
    // 只绘制当前职业的基础角色姿态，不让装备改变角色外观。
    var preview=g._gearPreview;
    if(!preview||Object.getPrototypeOf(preview)!==p){
      preview=g._gearPreview=Object.create(p);
      // 预览保留自己的动画状态，不能继承并改写世界角色的骨骼和残影。
      preview._rig=null;preview._combatEcho=null;
    }
    preview.x=0;preview.y=0;preview.isPlayer=false;preview.downed=false;
    preview.hitFlash=0;preview.rollT=0;preview.atkAnim=0;preview.moving=false;preview.flip=1;
    preview.vx=0;preview.vy=0;preview.air=false;preview.chargeT=0;preview.dashT=0;preview.landT=0;
    ctx.save();ctx.translate(354,532);ctx.scale(2.25,2.25);G.Rig.draw(ctx,preview,g.time);ctx.restore();
    W.Gear.SLOTS.forEach(function(slot,i){var it=p.gear[slot],y=178+i*58;
      U.box(ctx,78,y,210,51,false,it?col(it):null);U.icon(ctx,it?A.key(it):slot,104,y+25,43,it?col(it):null);if(it)W.ArtPack.badge(ctx,it,104,y+25,43);else W.ArtPack.emptySlot(ctx,slot,104,y+25,39);
      U.text(ctx,SLOT_NAME[slot],132,y+18,10,U.muted);if(it)for(var hj=0;hj<W.Gems.holes(it);hj++)W.GemUI.pip(ctx,262+hj*16,y+13,10,W.Gems.on(it)[hj]);U.wrap(ctx,it?it.name:'空',132,y+39,150,13,it?col(it):U.muted,1);
    });
    W.Gear.SLOTS.forEach(function(slot,row){
      var y=177+row*48,entries=order.filter(function(i){return p.bag[i].slot===slot;});
      U.box(ctx,520,y,684,44,false);U.title(ctx,SLOT_NAME[slot],557,y+28,13,'#d0b990','center');
      var selected=cur&&cur.slot===slot?entries.indexOf(order[g.cursor]):-1;
      var start=selected>=10?selected-9:0;
      entries.slice(start,start+10).forEach(function(index,j){var item=p.bag[index],on=index===order[g.cursor];if(W.Mouse.x>=595+j*55&&W.Mouse.x<=635+j*55&&W.Mouse.y>=y+2&&W.Mouse.y<=y+42)tip=item;W.Mouse.zone(595+j*55,y+2,40,40,{hover:function(gg){gg.cursor=order.indexOf(index);},click:function(gg){gg.cursor=order.indexOf(index);}});
        U.icon(ctx,A.key(item),615+j*55,y+22,37,on?'#f2cc83':col(item));W.ArtPack.badge(ctx,item,615+j*55,y+22,37);
        if(on){ctx.strokeStyle='#f2cc83';ctx.lineWidth=2;ctx.strokeRect(595+j*55,y+2,40,40);}
      });
      if(!entries.length)U.text(ctx,'暂无装备',615,y+28,12,U.muted);
      if(entries.length>10)U.text(ctx,(start+1)+'–'+Math.min(start+10,entries.length)+' / '+entries.length,1192,y+28,10,U.muted,'right');
    });
    U.box(ctx,520,520,684,112,false);
    if(cur){A.draw(ctx,A.key(cur),584,572,95);U.title(ctx,cur.name,650,543,18,col(cur));
      var compare=W.Loot.compare(p,cur),line=W.Loot.enchantKey(cur,g.encLine);
      U.text(ctx,SLOT_NAME[cur.slot]+' · 强度 '+(cur.ipow||1)+' '+(compare>0?'▲':compare<0?'▼':'='),650,561,11,U.muted);
      W.Gear.lines(cur).forEach(function(l,i){U.text(ctx,'◇ '+l,650+(i%2)*230,580+Math.floor(i/2)*16,11,'#cbbda1');});
      for(var hk=0;hk<W.Gems.holes(cur);hk++)W.GemUI.pip(ctx,1168-hk*18,543,12,W.Gems.on(cur)[hk]);if(line)U.text(ctx,'附魔：'+W.TUNE.GEAR.stats[line].name+' · '+W.Loot.enchantCost(cur)+' 残料',1168,561,10,U.muted,'right');
      if(cur.legend)U.wrap(ctx,W.Legend.desc(cur),650,613,510,10,'#eda45a',2);
      else if(cur.set)U.wrap(ctx,W.Sets.desc(cur).join('  ·  '),650,613,510,10,'#7ed08a',2);
    }else U.text(ctx,'选择背包装备以查看详情',862,575,16,U.muted,'center');
    var back=g.cursor===p.bag.length;U.title(ctx,(back?'›  ':'')+'返回',292,625,17,back?'#ffd98a':U.muted,'center');
    var bi=order[g.cursor],arm=function(){return !!cur&&g.sellArm===cur.id;};
    [['穿上',function(gg){W.Gear.equip(gg,bi);gg.sellArm=null;}],
     ['分解',function(gg){if(arm()){W.Gear.salvage(gg,bi);gg.sellArm=null;}else gg.sellArm=cur.id;}],
     ['重铸',function(gg){W.Gear.forge(gg,bi);}],
     ['选词缀',function(gg){gg.encLine=(gg.encLine||0)+1;G.Sound.play('click');}],
     ['附魔',function(gg){W.Loot.enchant(gg,bi,gg.encLine);}],
     ['批量分解',function(gg){W.Loot.salvageBelow(gg,2);}]].forEach(function(b,k){
      var hot=k===1&&arm();
      K.button(ctx,hot?'再点确认':b[0],520+k*114,632,106,26,{click:b[1],disabled:!cur&&k!==5,danger:hot});
    });
    U.text(ctx,'鼠标：点格子选中，点按钮操作    键盘：'+K.key('interact')+' 穿上  '+K.key('skill')+' 分解  '+K.key('skill2')+' 重铸  '+K.key('skill3')+' 选词缀  '+K.key('skill4')+' 附魔  '+K.key('ult')+' 批量分解',640,676,11,U.muted,'center');if(tip)K.tooltip(ctx,W.Mouse.x,W.Mouse.y,[tip.name].concat(W.Gear.lines(tip)),col(tip));

  }

  function runePage(ctx, g) {
    var p = g.player, R = W.Runes, ids = R.ids(), holes = R.sockets(p), U = W.UICraft, A = W.ItemArt;
    U.section(ctx, '武器镶嵌', 76, 151, 420);
    U.section(ctx, '符文背包', 520, 151, 684);
    U.glow(ctx, 286, 300, 180, 'rgba(165,114,55,.14)');
    U.title(ctx, p.wdef.name, 286, 205, 23, '#e7d5ae', 'center');
    U.text(ctx, '当前武器 · 符文槽', 286, 230, 13, U.muted, 'center');
    for (var i = 0; i < W.TUNE.RUNES.slots; i++) {
      var d = holes[i] && R.def(holes[i]);
      var x = 196 + i * 180;
      U.box(ctx, x - 72, 260, 144, 146, false, d ? d.col : null);
      U.icon(ctx, d ? 'rune_' + holes[i] : '', x, 315, 75, d ? d.col : null);
      U.title(ctx, d ? d.name : '空孔', x, 386, 18, d ? d.col : U.muted, 'center');
    }
    U.box(ctx, 100, 440, 372, 100, false);
    U.title(ctx, '元素共鸣', 122, 468, 16, '#d6bf92');
    U.wrap(ctx, '两颗不同元素的符文，攻击会交替打出两种状态，触发反应。', 122, 494, 325, 13, U.muted, 2);
    ids.forEach(function (id, n) {
      var r = R.def(id), y = 177 + n * 69, on = n === g.cursor, have = p.runes[id] || 0;
      U.box(ctx, 520, y, 684, 62, on);
      W.Mouse.row(n, 520, y, 684, 62);
      U.icon(ctx, 'rune_' + id, 558, y + 31, 51, have ? r.col : '#594d3d');
      U.title(ctx, (on ? '›  ' : '') + r.name, 600, y + 26, 18, on ? '#ffd98a' : have ? r.col : '#817564');
      U.text(ctx, r.desc, 600, y + 48, 13, U.muted);
      U.text(ctx, '拥有 × ' + have, 1178, y + 36, 14, have ? '#d6c3a2' : '#817564', 'right');
    });
    [['取下全部', function (gg) { R.clear(gg); }]].concat(W.Build.level(p, 'runeforge') ? [['3 换 1', function (gg) { R.fuse(gg, ids[gg.cursor]); }]] : []).forEach(function (b, k) {
      K.button(ctx, b[0], 520 + k * 114, 632, 106, 26, { click: b[1] });
    });
    var b = g.cursor === ids.length;

    U.title(ctx, (b ? '›  ' : '') + '返回', 862, 626, 18, b ? '#ffd98a' : U.muted, 'center');
    U.text(ctx, K.nav('up','down') + '    ' + K.key('interact') + ' 镶嵌    ' + K.key('skill') + ' 取下全部    ' + K.key('left') + ' ' + K.key('right') + ' 切换页面    ' + (W.Build.level(p,'runeforge') ? K.key('skill2') + ' 3 换 1    ' : '') + 'Esc 返回', 640, 666, 12, U.muted, 'center');

  }

  W.Modes.gear = {
    update: function (g) {
      var inp = g.input, p = g.player, tab = +g.gearTab || 0, rune = tab === 1, n = tab === 3 ? W.Exp.KEYS.length : tab === 2 ? W.GemUI.count(g) : rune ? W.Runes.ids().length : p.bag.length;
      g.menu(n + 1, "up", "down");
      if (inp.leftPress || inp.rightPress) { g.gearTab = (tab + (inp.rightPress ? 1 : TABS.length - 1)) % TABS.length; g.cursor = 0; G.Sound.play("click"); return; }
      if (inp.pausePress || (inp.bagPress && g.gearFrom === "play") || (inp.interactPress && g.cursor === n)) { back(g); return; }
      if (tab === 2) { W.GemUI.update(g); return; }
      if (g.cursor >= n) return;
      if (tab === 3) { if (inp.interactPress) W.Exp.addPoint(g, W.Exp.KEYS[g.cursor]); return; }
      if (rune) {
        if (inp.interactPress) W.Runes.insert(g, W.Runes.ids()[g.cursor]);
        if (inp.skillPress) W.Runes.clear(g);
        if (inp.skill2Press) W.Runes.fuse(g, W.Runes.ids()[g.cursor]);
        return;
      }
      var bagIndex=ordered(p)[g.cursor];
      if (inp.interactPress) W.Gear.equip(g, bagIndex);
      if (inp.skillPress) W.Gear.salvage(g, bagIndex);
      if (inp.skill2Press) W.Gear.forge(g, bagIndex);
      if (inp.skill3Press) { g.encLine = (g.encLine || 0) + 1; G.Sound.play("click"); }
      if (inp.skill4Press) W.Loot.enchant(g, bagIndex, g.encLine);
      if (inp.ultPress) W.Loot.salvageBelow(g, 2);
    },
    draw: function (ctx, g) {
      var p = g.player, tab=+g.gearTab||0;
      W.UICraft.frame(ctx,g,TABS[tab]);
      K.tabs(ctx,TABS,tab,520,108,function(gg,i){gg.gearTab=i;gg.cursor=0;G.Sound.play('click');},74);
      text(ctx, "残料 " + p.dust + "    背包 " + p.bag.length + " / " + W.TUNE.GEAR.bag, 1200, 94, "400 14px " + SANS, "#a89878", "right");
      if (tab===3) W.Stats.draw(ctx,g); else if (tab===2) W.GemUI.draw(ctx,g); else if (tab===1) runePage(ctx,g); else gearPage(ctx,g);
    }
  };
})();
