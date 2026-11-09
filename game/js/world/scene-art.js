/* 手绘场景素材；缺图时保留程序绘制。 */
(function () {
  'use strict';
  var W = window.G.World, cache = {};
  var themes = { gate:'ruin', hall:'arcade', fire1:'shrine', cellar:'cellar', scribe:'study', archive:'study', crypt:'dungeon', oath:'dungeon', vault:'dungeon', rift:'dungeon', rift_a:'dungeon', rift_b:'dungeon', rift_c:'dungeon', belfry:'bell', wall:'rampart', fire2:'rampart', keep:'court', ante:'court', throne:'throne' };
  var moss = { moss_mouth:'moss_root', moss_hall:'moss_root', moss_fire:'moss_root', moss_bog:'moss_bog', moss_nursery:'moss_bog', moss_rot:'moss_bog', moss_hollow:'moss_hollow', moss_belly:'moss_hollow', moss_oldtree:'moss_hollow', moss_canopy:'moss_canopy', moss_wind:'moss_canopy', moss_nest:'moss_canopy', moss_cache_w:'moss_root', moss_cache_h:'moss_canopy', moss_cache_s:'moss_hollow', moss_ante:'moss_canopy', moss_king:'moss_canopy', moss_end:'moss_root' };
  function theme(room) { return moss[room.id] || themes[room.id] || (room.theme !== 'moss' && /^(ruin|arcade|shrine|cellar|study|dungeon|bell|rampart|court|throne)$/.test(room.theme || '') ? room.theme : null); }
  function entry(room) {
    var name = theme(room); if (!name) return null;
    if (!cache[name]) {
      var e = cache[name] = {version:0, images:{}};
      ['far','mid','floor','wall'].forEach(function (part) {
        var img = new Image(); e.images[part] = img;
        img.onload = function () { e.version++; };
        img.src = 'assets/scenes/' + name + '_' + part + '.png';
      });
    }
    return cache[name];
  }
  W.SceneArt = { theme:theme, version:function(room) { var e=entry(room); return e ? e.version : 0; }, get:function(room, part) { var e=entry(room), img=e && e.images[part]; return img && img.complete && img.naturalWidth ? img : null; },
    tile:function(ctx, room, part, w, h) { var img=this.get(room,part); if (!img) return false; var pattern=ctx.createPattern(img,'repeat'); if (!pattern) return false; ctx.fillStyle=pattern; ctx.fillRect(0,0,w,h); return true; },
    layer:function(ctx, room, cam, part, speed) { var img=this.get(room,part); if (!img) return false; var width=img.naturalWidth * 720 / img.naturalHeight, x= -(((cam.x * speed) % width + width) % width); for (; x<1280; x+=width) ctx.drawImage(img,x,0,width,720); return true; }
  };
})();
