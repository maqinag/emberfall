/* Role skins are cosmetic IDs attached to the existing hero rig. */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var ART = G.HERO_SKIN_ART || {};
  var NAMES = {
    "vanguard-ice": ["霜刃先锋", "epic"], "vanguard-sun": ["烈阳先锋", "epic"], "vanguard-ash-knight": ["灰烬骑士", "legendary"],
    "ranger-forest": ["林影游侠", "epic"], "ranger-raven": ["夜鸦游侠", "epic"], "ranger-moonlit": ["月下游侠", "legendary"],
    "mage-astral": ["星界法师", "epic"], "mage-ember": ["烬焰法师", "epic"], "mage-frost": ["霜语法师", "legendary"]
  };

  W.HeroSkins = {
    list: function (heroId) {
      return Object.keys(ART).filter(function (id) { return !heroId || ART[id].hero === heroId; }).map(function (id) {
        return { id: id, hero: ART[id].hero, src: ART[id].src, name: NAMES[id][0], rarity: NAMES[id][1] };
      });
    },
    def: function (id) {
      if (!ART[id] || !NAMES[id]) return null;
      return { id: id, hero: ART[id].hero, src: ART[id].src, name: NAMES[id][0], rarity: NAMES[id][1] };
    },
    validForHero: function (heroId, id) {
      return !id || !!(ART[id] && ART[id].hero === heroId);
    },
    load: function (p, save) {
      var s = save || {}, owned = {}, self = this;
      Object.keys(s.heroSkins || {}).forEach(function (id) {
        if (self.validForHero(p.id, id) && s.heroSkins[id]) owned[id] = 1;
      });
      p.heroSkins = owned;
      // Keep legacy W.Skins selections when this save has no new atlas-skin data.
      if (Object.keys(s.heroSkins || {}).length || self.validForHero(p.id, s.heroSkin))
        p.heroSkin = this.validForHero(p.id, s.heroSkin) && owned[s.heroSkin] ? s.heroSkin : null;
      p._heroSkinArt = null;
    },
    owns: function (p, id) {
      return id == null || this.validForHero(p.id, id) && !!(p.heroSkins && p.heroSkins[id]);
    },
    unlock: function (g, id) {
      var p = g.player;
      if (!this.validForHero(p.id, id) || !id) return false;
      p.heroSkins = p.heroSkins || {};
      if (p.heroSkins[id]) return false;
      p.heroSkins[id] = 1;
      g.writeSave();
      return true;
    },
    equip: function (g, id) {
      var p = g.player;
      if (id != null && !this.owns(p, id)) return false;
      p.heroSkin = id || null;
      p._heroSkinArt = null;
      G.Sound.play("click");
      g.writeSave();
      return true;
    },
    art: function (p) {
      var id = p.heroSkin;
      if (!id || !this.validForHero(p.id, id) || (!p.isRemote && !this.owns(p, id)) || !G.HeroArt) return null;
      var state = p._heroSkinArt;
      if (state && state.id === id) return state.art || null;
      state = p._heroSkinArt = { id: id, art: null, loading: true };
      var accepted = G.HeroArt.load("hero_" + p.id, function (art) {
        if (p._heroSkinArt === state) { state.art = art; state.loading = false; }
      }, function () {
        if (p._heroSkinArt === state) { state.loading = false; state.failed = true; }
      }, id);
      if (!accepted) state.loading = false;
      return state.art;
    }
  };
})();
