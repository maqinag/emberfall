/* 外观只持有 ID，与战斗属性分离。美术到位后可注册替换图集。 */
(function () {
  'use strict';
  var W = window.G.World, LIST = Object.create(null);
  function valid(id, kind, target) { var d = typeof id === 'string' && LIST[id]; return !!d && d.kind === kind && d.target === target; }
  function register(d) {
    if (!d || typeof d.id !== 'string' || !/^[a-z0-9_]+$/.test(d.id) || LIST[d.id] ||
        ['hero','weapon'].indexOf(d.kind) < 0 || typeof d.target !== 'string' || !d.name ||
        !Number.isInteger(d.tier) || d.tier < 1 || d.tier > 3 ||
        (d.src !== undefined && (typeof d.src !== 'string' || !/^assets\/heroes\/skins\/[a-z0-9_]+\.png$/.test(d.src))) ||
        (d.hue !== undefined && (d.kind !== 'hero' || typeof d.hue !== 'number' || !Number.isFinite(d.hue))) ||
        (d.src === undefined && d.hue === undefined)) return false;
    LIST[d.id] = Object.assign({}, d); return true;
  }
  ['vanguard', 'ranger', 'mage'].forEach(function (hero) {
    [{name:'霜影',hue:155},{name:'暮紫',hue:265}].forEach(function (v, i) {
      register({id:hero+'_rare_'+(i+1), name:v.name, kind:'hero', target:hero, tier:1, hue:v.hue});
    });
  });
  var weaponVariants = {
    iron_sword: ['星痕长剑','辉耀裁决'],
    greatsword: ['裂烬巨刃','焚誓处刑刃'],
    spear: ['青鸢战枪','赤旗破阵枪'],
    twin_daggers: ['翠月双钩','红月钩刃'],
    bow: ['翡翠反曲弓','苍林追猎者'],
    staff: ['烈阳焰杖','烬冠炎杖'],
    frost_wand: ['寒晶霜枝','永霜枝杖']
  };
  Object.keys(weaponVariants).forEach(function (weapon) {
    var variants = weaponVariants[weapon];
    ['epic', 'legendary'].forEach(function (rarity, i) {
      var id = rarity + '_' + weapon;
      register({
        id:id, name:variants[i], kind:'weapon', target:weapon, tier:i+2,
        src:'assets/heroes/skins/' + id + '.png'
      });
    });
  });
  var heroCache = Object.create(null), weaponCache = Object.create(null), tintCache = new WeakMap();
  W.Skins = {
    LIST: LIST, register: register, valid: valid,
    tintArt: function (art, d) {
      if (!art || !d || typeof d.hue !== 'number') return art;
      var variants = tintCache.get(art);
      if (!variants) { variants = Object.create(null); tintCache.set(art, variants); }
      if (variants[d.id]) return variants[d.id];
      function tint(canvas) {
        if (!canvas) return canvas;
        var out = document.createElement('canvas'); out.width = canvas.width; out.height = canvas.height;
        var ctx = out.getContext('2d'); ctx.filter = 'hue-rotate(' + d.hue + 'deg) saturate(1.3)'; ctx.drawImage(canvas, 0, 0);
        return out;
      }
      var parts = {};
      Object.keys(art.parts).forEach(function (key) {
        var part = art.parts[key]; parts[key] = Object.assign({}, part, {canvas:tint(part.canvas), dark:tint(part.dark)});
      });
      return variants[d.id] = Object.assign({}, art, {parts:parts});
    },
    heroArt: function (d) {
      if (!d || !d.src || d.kind !== 'hero') return null;
      if (!heroCache[d.id]) {
        var entry = heroCache[d.id] = { art: null };
        window.G.HeroArt.load('hero_' + d.target, function (art) { entry.art = art; }, function () {}, d.src);
      }
      return heroCache[d.id].art;
    },
    weaponImage: function (d) {
      if (!d || !d.src || d.kind !== 'weapon') return null;
      if (!weaponCache[d.id]) { var img = new Image(); weaponCache[d.id] = img; img.src = d.src; }
      var image = weaponCache[d.id]; return image.complete && image.naturalWidth ? image : null;
    },
    ids: function (kind, target) { return Object.keys(LIST).filter(function (id) { return valid(id, kind, target); }); },
    load: function (p, save) {
      save = save || {}; p.skinOwned = Object.create(null);
      Object.keys(save.skinOwned && typeof save.skinOwned === 'object' ? save.skinOwned : {}).forEach(function (id) {
        if (/^[a-z0-9_]{1,64}$/.test(id) && save.skinOwned[id]) p.skinOwned[id] = 1;
      });
      p.heroSkin = p.skinOwned[save.heroSkin] && valid(save.heroSkin, 'hero', p.id) ? save.heroSkin : null;
      p.weaponSkins = {};
      var equipped = save.weaponSkins && typeof save.weaponSkins === 'object' ? save.weaponSkins : {};
      Object.keys(equipped).forEach(function (weapon) { var id = equipped[weapon]; if (p.skinOwned[id] && valid(id, 'weapon', weapon)) p.weaponSkins[weapon] = id; });
    },
    grant: function (p, id) { if (!LIST[id] || p.skinOwned[id]) return false; p.skinOwned[id] = 1; return true; },
    equip: function (p, id) {
      var d = LIST[id]; if (!d || !p.skinOwned[id]) return false;
      if (d.kind === 'hero' && d.target === p.id) { p.heroSkin = id; return true; }
      if (d.kind === 'weapon' && d.target === p.weaponId) { p.weaponSkins[d.target] = id; return true; }
      return false;
    },
    appearance: function (p) { return { hero: valid(p.heroSkin,'hero',p.id) ? p.heroSkin : null, weapon: p.weaponSkins && valid(p.weaponSkins[p.weaponId],'weapon',p.weaponId) ? p.weaponSkins[p.weaponId] : null }; },
    applyRemote: function (p, look) {
      look = look || {}; p.heroSkin = valid(look.hero,'hero',p.id) ? look.hero : null; p.weaponSkins = {};
      if (valid(look.weapon,'weapon',p.weaponId)) p.weaponSkins[p.weaponId] = look.weapon;
    }
  };
})();
