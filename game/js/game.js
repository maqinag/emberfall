/* 核心模拟：单人地牢推进、动作战斗、武器与存档 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var C = G.CONFIG;

  var RARITY_ORDER = { common: 0, rare: 1, epic: 2, legend: 3 };
  var RARITY_SALVAGE = [1, 1.8, 3, 4.5];
  var ROOM_POOL = ["battle", "elite", "treasure", "shop", "rest", "event", "cursed", "trial"];

  function forgeWeights(highest) {
    var h = Math.max(1, Math.floor(Number(highest) || 1));
    return [
      { key: "common", w: Math.max(12, 46 - h * 1.4) },
      { key: "rare", w: 32 },
      { key: "epic", w: 15 + h * 0.55 },
      { key: "legend", w: 2 + h * 0.4 }
    ];
  }

  function Game(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.buffer = document.createElement("canvas");
    this.buffer.width = Math.round(C.width * C.renderScale);
    this.buffer.height = Math.round(C.height * C.renderScale);
    this.bctx = this.buffer.getContext("2d");
    this.bctx.imageSmoothingEnabled = true;

    this.bloom = document.createElement("canvas");
    this.bloom.width = Math.round(C.width * 0.32);
    this.bloom.height = Math.round(C.height * 0.32);
    this.bloomCtx = this.bloom.getContext("2d");
    this.vignette = null;
    this.grain = null;

    this.visualTime = 0;
    this.state = "menu";
    this.paused = false;
    this.modalOpen = false;
    this.speed = 1;
    this.fx = new G.FX();

    this.heroes = [];
    this.player = null;
    this.monsters = [];
    this.projectiles = [];
    this.pickups = [];
    this.objects = [];
    this.doors = [];
    this.timers = [];
    this.zones = [];
    this.uidSeq = 1;

    this.input = {
      keys: {},
      attackHeld: false,
      attackBtnHeld: false
    };
    this.aim = 0;

    this.room = { type: "start", depth: 0, floor: 1, cleared: true, fighting: false };
    this.floor = 1;
    this.biomeIndex = 0;
    this.biome = G.BIOMES[0];
    this.roomBg = null;
    this.bgCache = {};
    this.prompt = null;
    this.doorLock = 0;
    this.roomIntro = 0;
    this.clearTimer = 0;
    this.hitStop = 0;

    this.expedition = true;
    this.world = { width: C.world.width, camX: 0 };
    this.camX = 0;
    this.camps = [];
    this.heat = 0;
    this.heatHunter = null;
    this.hunterCd = 0;
    this.worldBossActive = false;
    this.worldBoss = null;
    this.bossGate = null;
    this.bossClearT = 0;
    this.activeBounds = null;

    this.energy = C.player.energyMax;
    this.flasks = C.player.flasks;
    this.weapons = [];
    this.weaponIndex = 0;

    this.level = 1;
    this.xp = 0;
    this.xpNeed = this.xpNeedFor(1);
    this.gold = 0;
    this.kills = 0;
    this.bossKills = 0;
    this.clearedRooms = 0;
    this.search = null;
    this.boons = {};
    this.mods = null;
    this.ult = 0;
    this.ultFx = 0;
    this.ultReadyShown = false;
    this.undyingUsed = false;

    this.boonChoices = [];
    this.boonTimer = 0;
    this.pendingFloor = false;
    this.shopStock = [];

    this.pendingClass = "vanguard";
    this.ambientTimer = 0;
    this.saveTimer = 0;
    this.savePulse = 0;
    this.savedAt = 0;
    this.lastNoEnergy = -10;

    this.data = this.loadSave();
    this.meta = this.data.meta;
    this.savedRun = this.data.run;
    this.freshSave = this.meta.souls <= 0 && this.meta.highest <= 0 && !this.savedRun;
    this.savedAt = this.data.savedAt || 0;
    this.speed = this.meta.speed || 1;
    G.Sound.setMuted(!!this.meta.muted);

    this.resetRun(this.savedRun, this.savedRun ? this.savedRun.heroId : this.pendingClass);
    this.syncBiome();
    this.roomBg = this.buildBg("hall");
    this.player.x = C.heroStart.x;
    this.player.y = C.heroStart.y;
    this.state = "menu";
  }

  Game.hpScale = function (power) {
    var n = Math.max(0, power - 1);
    return 1 + C.scale.hp * n + C.scale.hpQuad * n * n;
  };

  Game.atkScale = function (power) {
    var n = Math.max(0, power - 1);
    return 1 + C.scale.atk * n + C.scale.atkQuad * n * n;
  };

  /* ---------------------------- 存档 ---------------------------- */

  Game.prototype.loadSave = function () {
    var def = {
      meta: {
        souls: 0, highest: 0, camp: {}, muted: false, speed: 1,
        forged: [], heirloom: -1, supplies: {}
      },
      run: null,
      savedAt: 0
    };
    try {
      var raw = window.localStorage.getItem(C.saveKey);
      if (!raw) return def;
      var d = JSON.parse(raw);
      if (!d || typeof d !== "object") return def;
      var meta = d.meta || {};
      def.meta.souls = Math.max(0, Math.floor(Number(meta.souls) || 0));
      def.meta.highest = Math.max(0, Math.floor(Number(meta.highest) || 0));
      def.meta.camp = (meta.camp && typeof meta.camp === "object") ? meta.camp : {};
      def.meta.muted = !!meta.muted;
      def.meta.speed = [1, 2, 3].indexOf(Number(meta.speed)) >= 0 ? Number(meta.speed) : 1;

      var forged = Array.isArray(meta.forged) ? meta.forged : [];
      for (var f = 0; f < forged.length && def.meta.forged.length < G.FORGE.slots; f++) {
        var fw = forged[f];
        if (!fw || !G.WEAPONS.bases[fw.baseId]) continue;
        var rarityOk = false;
        for (var rr = 0; rr < G.WEAPONS.rarities.length; rr++) {
          if (G.WEAPONS.rarities[rr].key === fw.rarity) rarityOk = true;
        }
        if (!rarityOk) continue;
        def.meta.forged.push({
          baseId: fw.baseId,
          rarity: fw.rarity,
          tier: Math.max(1, Math.min(G.FORGE.maxTier, Math.floor(Number(fw.tier) || 1))),
          name: typeof fw.name === "string" && fw.name ? fw.name.slice(0, 40) : "",
          cost: Math.max(0, Math.floor(Number(fw.cost) || 0))
        });
      }
      var hi = Math.floor(Number(meta.heirloom));
      if (hi >= 0 && hi < def.meta.forged.length) def.meta.heirloom = hi;
      for (var s = 0; s < G.SUPPLIES.length; s++) {
        var sd = G.SUPPLIES[s];
        var sv = meta.supplies && meta.supplies[sd.id];
        def.meta.supplies[sd.id] = Math.max(0, Math.min(sd.max, Math.floor(Number(sv) || 0)));
      }

      def.savedAt = Number(d.savedAt) || 0;
      var r = d.run;
      if (r && typeof r === "object" && Number(r.floor) >= 1) {
        var hero = null;
        for (var i = 0; i < G.HEROES.length; i++) {
          if (G.HEROES[i].id === r.heroId) hero = G.HEROES[i];
        }
        def.run = {
          heroId: hero ? hero.id : G.HEROES[0].id,
          floor: Math.max(1, Math.floor(Number(r.floor) || 1)),
          gold: Math.max(0, Math.floor(Number(r.gold) || 0)),
          level: Math.max(1, Math.floor(Number(r.level) || 1)),
          xp: Math.max(0, Number(r.xp) || 0),
          kills: Math.max(0, Math.floor(Number(r.kills) || 0)),
          bossKills: Math.max(0, Math.floor(Number(r.bossKills) || 0)),
          ult: Math.max(0, Math.min(C.ultMax, Number(r.ult) || 0)),
          flasks: Math.max(0, Math.min(C.player.flasks, Math.floor(Number(r.flasks) || 0))),
          energy: Math.max(0, Math.min(C.player.energyMax, Number(r.energy) || 0)),
          boons: (r.boons && typeof r.boons === "object") ? r.boons : {},
          weapons: Array.isArray(r.weapons) ? r.weapons : null,
          bag: Array.isArray(r.bag) ? r.bag : null,
          weaponIndex: Number(r.weaponIndex) || 0,
          runHighest: Math.max(1, Math.floor(Number(r.runHighest) || Number(r.floor) || 1)),
          runSeed: Math.max(1, Math.floor(Number(r.runSeed) || 1)),
          clearedRooms: Math.max(0, Math.floor(Number(r.clearedRooms) || 0)),
          pendingFloor: !!r.pendingFloor,
          wardCharges: Math.max(0, Math.min(3, Math.floor(Number(r.wardCharges) || 0)))
        };
      }
      return def;
    } catch (e) {
      return def;
    }
  };

  Game.prototype.snapshot = function () {
    return {
      heroId: this.player ? this.player.id : this.pendingClass,
      floor: this.floor,
      gold: Math.floor(this.gold),
      level: this.level,
      xp: Math.floor(this.xp),
      kills: this.kills,
      bossKills: this.bossKills,
      ult: Math.round(this.ult),
      flasks: this.flasks,
      energy: Math.round(this.energy),
      boons: this.boons,
      weapons: this.weapons,
      bag: this.bag,
      weaponIndex: this.weaponIndex,
      runHighest: this.runHighest,
      runSeed: this.runSeed,
      clearedRooms: this.clearedRooms,
      pendingFloor: !!this.pendingFloor,
      wardCharges: this.wardCharges
    };
  };

  Game.prototype.saveNow = function () {
    var data = {
      v: 2,
      savedAt: Date.now(),
      meta: {
        souls: this.meta.souls,
        highest: this.meta.highest,
        camp: this.meta.camp,
        muted: this.meta.muted,
        speed: this.speed,
        forged: this.meta.forged,
        heirloom: this.meta.heirloom,
        supplies: this.meta.supplies
      },
      run: null
    };
    if (this.state === "playing" || this.state === "boon") data.run = this.snapshot();
    else if (this.state === "menu" && this.savedRun) data.run = this.savedRun;
    try {
      window.localStorage.setItem(C.saveKey, JSON.stringify(data));
      this.savePulse = 1.8;
      this.savedAt = data.savedAt;
    } catch (e) {
      /* 存储不可用时静默降级为单局游戏 */
    }
  };

  /* ---------------------------- 构筑与武器 ---------------------------- */

  Game.prototype.heroDef = function (id) {
    for (var i = 0; i < G.HEROES.length; i++) {
      if (G.HEROES[i].id === id) return G.HEROES[i];
    }
    return G.HEROES[0];
  };

  Game.prototype.rarityDef = function (key) {
    var list = G.WEAPONS.rarities;
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === key) return list[i];
    }
    return list[0];
  };

  Game.prototype.makeWeapon = function (baseId, rarityKey, tier) {
    var base = G.WEAPONS.bases[baseId] || G.WEAPONS.bases.iron_sword;
    var rarity = this.rarityDef(rarityKey);
    tier = Math.max(1, Math.floor(tier || 1));
    var tierMul = 1 + 0.1 * (tier - 1);
    var prefixes = G.WEAPONS.prefixes[rarity.key] || [""];
    var prefix = U.pick(prefixes);
    return {
      id: base.id + "_" + Math.random().toString(36).slice(2, 7),
      baseId: base.id,
      base: base,
      rarity: rarity.key,
      rarityName: rarity.name,
      color: rarity.color,
      glyph: base.glyph,
      name: prefix + "·" + base.name,
      tier: tier,
      dmgMul: base.dmg * rarity.mult * tierMul,
      power: Math.round(base.dmg * 100 * rarity.mult * tierMul + base.aspd * 18),
      desc: base.desc
    };
  };

  Game.prototype.rollWeapon = function (tier, minRarity) {
    minRarity = minRarity || 0;
    var list = G.WEAPONS.rarities;
    var picked = U.weighted(list, function (r, i) {
      var idx = list.indexOf(r);
      if (idx < minRarity) return 0;
      return r.weight * (1 + tier * 0.02 * idx);
    });
    var baseIds = [];
    for (var key in G.WEAPONS.bases) {
      if (Object.prototype.hasOwnProperty.call(G.WEAPONS.bases, key)) baseIds.push(key);
    }
    return this.makeWeapon(U.pick(baseIds), picked ? picked.key : "common", tier);
  };

  Game.prototype.activeWeapon = function () {
    return this.weapons[this.weaponIndex] || this.weapons[0] || null;
  };

  Game.prototype.salvageValue = function (weapon) {
    if (!weapon) return 0;
    var idx = RARITY_ORDER[weapon.rarity] || 0;
    return Math.round((16 + this.floor * 7) * RARITY_SALVAGE[idx] * (1 + (weapon.tier || 1) * 0.1));
  };

  Game.prototype.bagValue = function () {
    var total = 0;
    for (var i = 0; i < this.bag.length; i++) total += this.salvageValue(this.bag[i]);
    return Math.round(total);
  };

  Game.prototype.haulValue = function () {
    return Math.max(0, Math.floor(this.gold)) + this.bagValue();
  };

  Game.prototype.riskMultiplier = function () {
    return 1 + G.EXTRACT.riskPerRoom * this.clearedRooms;
  };

  Game.prototype.extractSouls = function () {
    return Math.round(this.haulValue() * G.EXTRACT.soulRate * this.riskMultiplier());
  };

  Game.prototype.deathSouls = function () {
    var base = Math.max(3, this.floor * 4 + this.room.depth + Math.floor(this.level / 3) + this.bossKills * 3);
    return base + Math.round(this.extractSouls() * G.EXTRACT.deathRate);
  };

  Game.prototype.countClearedRoom = function () {
    if (!this.room || this.room.counted || !this.room.cleared) return;
    this.room.counted = true;
    if (this.room.type !== "start") this.clearedRooms++;
  };

  Game.prototype.bagFull = function () {
    return this.bag.length >= C.bagSize;
  };

  Game.prototype.selectWeaponSlot = function (slot) {
    if (this.state !== "playing") return false;
    if (!this.weapons[slot]) return false;
    if (this.weaponIndex !== slot) {
      this.weaponIndex = slot;
      if (this.player) this.player.weapon = this.weapons[slot];
      G.Sound.play("click");
      this.saveNow();
    }
    if (G.UI) G.UI.refreshGear(this);
    return true;
  };

  Game.prototype.equipFromBag = function (index, slot) {
    if (this.state !== "playing") return false;
    var w = this.bag[index];
    if (!w) return false;
    slot = typeof slot === "number" ? slot : this.weaponIndex;
    if (slot < 0 || slot >= this.weapons.length) return false;
    var old = this.weapons[slot] || null;
    this.weapons[slot] = w;
    this.bag.splice(index, 1);
    if (old) this.bag.push(old);
    this.weaponIndex = slot;
    if (this.player) this.player.weapon = w;
    G.Sound.play("loot");
    if (G.UI) G.UI.refreshGear(this);
    this.saveNow();
    return true;
  };

  Game.prototype.salvageBag = function (index) {
    if (this.state !== "playing") return 0;
    var w = this.bag[index];
    if (!w) return 0;
    var gain = this.salvageValue(w);
    this.bag.splice(index, 1);
    this.addGold(gain);
    G.Sound.play("loot");
    if (G.UI) G.UI.loot(w, true, gain);
    this.saveNow();
    return gain;
  };

  Game.prototype.recomputeStats = function (keepRatio) {
    var mods = this.collectMods();
    this.mods = mods;
    var hero = this.player;
    if (!hero) return;
    var base = hero.def.base;
    var lv = this.level - 1;
    var stats = {
      maxHp: base.maxHp * (1 + 0.11 * lv) * (1 + mods.hpPct),
      atk: base.atk * (1 + 0.15 * lv) * (1 + mods.atkPct),
      def: base.def + lv * 1.4 + mods.def,
      aspd: base.aspd,
      crit: Math.min(0.75, base.crit + mods.crit),
      critDmg: base.critDmg,
      regen: base.regen + mods.regen,
      lifesteal: Math.min(0.3, mods.lifesteal),
      thorns: mods.thorns,
      skillPower: 1 + mods.skillPower,
      dmgPct: mods.dmgPct,
      dmgTaken: Math.max(-0.7, mods.dmgTaken),
      execute: Math.min(1.2, mods.execute),
      cdr: Math.min(0.5, mods.cdr),
      haste: Math.min(1.6, mods.haste),
      ultGain: 1 + mods.ultGain,
      ultPower: 1 + mods.ultPower,
      twin: mods.twin,
      moveSpeed: C.player.moveSpeed * (1 + (mods.moveSpeed || 0)),
      undying: mods.undying
    };
    hero.applyStats(stats, !!keepRatio);
    if (this.weapons[this.weaponIndex]) hero.weapon = this.weapons[this.weaponIndex];
  };

  Game.prototype.collectMods = function () {
    var m = {
      atkPct: 0, hpPct: 0, def: 0, crit: 0, haste: 0, lifesteal: 0, thorns: 0,
      skillPower: 0, regen: 0, goldPct: 0, execute: 0, dmgPct: 0, dmgTaken: 0,
      cdr: 0, ultGain: 0, ultPower: 0, twin: 0, moveSpeed: 0, undying: false
    };
    for (var id in this.boons) {
      if (!Object.prototype.hasOwnProperty.call(this.boons, id)) continue;
      var count = this.boons[id] || 0;
      if (count <= 0) continue;
      var boon = null;
      for (var b = 0; b < G.BOONS.length; b++) {
        if (G.BOONS[b].id === id) { boon = G.BOONS[b]; break; }
      }
      if (!boon) continue;
      for (var key in boon.mods) {
        if (!Object.prototype.hasOwnProperty.call(boon.mods, key)) continue;
        if (key === "undying") m.undying = true;
        else if (key === "twin") m.twin = Math.min(0.75, m.twin + boon.mods.twin);
        else m[key] += boon.mods[key] * count;
      }
    }
    for (var c = 0; c < G.CAMP.length; c++) {
      var camp = G.CAMP[c];
      var lv = Math.max(0, Math.floor(Number(this.meta.camp[camp.id]) || 0));
      m[camp.statKey] += camp.step * lv;
    }
    return m;
  };

  Game.prototype.resetRun = function (data, heroId) {
    heroId = heroId || (data && data.heroId) || this.pendingClass || "vanguard";
    var def = this.heroDef(heroId);
    this.pendingClass = def.id;

    this.heroes = [];
    var hero = new G.Hero(def, C.heroStart);
    hero.isPlayer = true;
    hero.facing = 1;
    hero.flip = 1;
    this.player = hero;
    this.heroes.push(hero);

    if (this.input) {
      this.input.keys = {};
      this.input.attackHeld = false;
      this.input.attackBtnHeld = false;
    }
    this.aim = 0;
    this.monsters = [];
    this.projectiles = [];
    this.pickups = [];
    this.objects = [];
    this.doors = [];
    this.timers = [];
    this.zones = [];
    this.fx = new G.FX();
    this.prompt = null;
    this.hitStop = 0;
    this.doorLock = 0;
    this.roomIntro = 0;
    this.clearTimer = 0;

    this.floor = data ? Math.max(1, Math.floor(data.floor || 1)) : 1;
    this.gold = data ? Math.max(0, Math.floor(data.gold || 0)) : 0;
    this.level = data ? Math.max(1, Math.floor(data.level || 1)) : 1;
    this.xp = data ? Math.max(0, Number(data.xp) || 0) : 0;
    this.xpNeed = this.xpNeedFor(this.level);
    this.kills = data ? Math.max(0, Math.floor(data.kills || 0)) : 0;
    this.bossKills = data ? Math.max(0, Math.floor(data.bossKills || 0)) : 0;
    this.boons = data && data.boons ? data.boons : {};
    this.ult = data ? Math.max(0, Math.min(C.ultMax, Number(data.ult) || 0)) : 0;
    this.ultFx = 0;
    this.ultReadyShown = false;
    this.undyingUsed = false;
    this.wardCharges = data
      ? Math.max(0, Math.min(3, Math.floor(Number(data.wardCharges) || 0))) : 0;

    this.flasks = data && typeof data.flasks === "number"
      ? Math.max(0, Math.min(C.player.flasks, data.flasks)) : C.player.flasks;
    this.energy = data && typeof data.energy === "number"
      ? Math.max(0, Math.min(C.player.energyMax, data.energy)) : C.player.energyMax;

    this.weapons = [];
    var saved = data && data.weapons;
    if (saved && saved.length) {
      for (var i = 0; i < saved.length && i < 2; i++) {
        var raw = saved[i];
        if (raw && raw.baseId && G.WEAPONS.bases[raw.baseId]) {
          var loadedWeapon = this.makeWeapon(raw.baseId, raw.rarity, raw.tier);
          if (raw.name) loadedWeapon.name = raw.name;
          this.weapons.push(loadedWeapon);
        }
      }
    }
    if (!this.weapons.length) {
      var heir = this.heirloomWeapon();
      if (heir) this.weapons.push(heir);
      for (var l = 0; l < def.loadout.length && this.weapons.length < 2; l++) {
        if (heir && def.loadout[l] === heir.baseId) continue;
        this.weapons.push(this.makeWeapon(def.loadout[l], "common", 1));
      }
      for (var lf = 0; lf < def.loadout.length && this.weapons.length < 2; lf++) {
        this.weapons.push(this.makeWeapon(def.loadout[lf], "common", 1));
      }
    }
    this.bag = [];
    var savedBag = data && data.bag;
    if (savedBag && savedBag.length) {
      for (var g = 0; g < savedBag.length && g < C.bagSize; g++) {
        var bagRaw = savedBag[g];
        if (bagRaw && bagRaw.baseId && G.WEAPONS.bases[bagRaw.baseId]) {
          var bagWeapon = this.makeWeapon(bagRaw.baseId, bagRaw.rarity, bagRaw.tier);
          if (bagRaw.name) bagWeapon.name = bagRaw.name;
          this.bag.push(bagWeapon);
        }
      }
    }
    this.weaponIndex = data ? Math.max(0, Math.min(this.weapons.length - 1, Number(data.weaponIndex) || 0)) : 0;
    this.runHighest = data ? Math.max(this.floor, Math.floor(Number(data.runHighest) || this.floor)) : this.floor;
    this.runSeed = data && data.runSeed ? Math.max(1, Math.floor(data.runSeed)) : Math.floor(Math.random() * 900000) + 1;
    this.clearedRooms = data ? Math.max(0, Math.floor(Number(data.clearedRooms) || 0)) : 0;
    this.search = null;
    this.pendingFloor = !!(data && data.pendingFloor);
    this.floorMod = null;
    this.hazards = [];
    this.trial = null;
    this.eventChoices = null;
    this.lockTarget = null;
    this.expedition = true;
    this.world = { width: C.world.width, camX: 0 };
    this.camX = 0;
    this.camps = [];
    this.heat = 0;
    this.heatHunter = null;
    this.hunterCd = 0;
    this.worldBossActive = false;
    this.worldBoss = null;
    this.bossGate = null;
    this.bossClearT = 0;
    this.activeBounds = {
      left: 70,
      right: C.world.width - 70,
      top: C.player.bounds.top,
      bottom: C.player.bounds.bottom
    };
    hero.weapon = this.weapons[this.weaponIndex];

    this.recomputeStats(false);
    hero.hp = hero.maxHp;
    this.meta.highest = Math.max(this.meta.highest, this.floor);
  };

  Game.prototype.syncBiome = function () {
    var info = this.stageInfo(this.floor);
    this.biomeIndex = info.chapterIndex;
    this.biome = info.biome;
  };

  Game.prototype.stageInfo = function (floor) {
    var per = G.MAP.stagesPerChapter;
    var roundSize = G.MAP.roundSize || per * G.BIOMES.length;
    var abs = Math.max(1, Math.floor(Number(floor) || 1));
    var round = Math.floor((abs - 1) / roundSize);
    var idx = (abs - 1) % roundSize;
    var chapterIndex = Math.floor(idx / per);
    var stageIndex = idx % per;
    return {
      abs: abs,
      round: round + 1,
      chapterIndex: chapterIndex,
      chapter: chapterIndex + 1,
      stage: stageIndex + 1,
      biome: G.BIOMES[chapterIndex % G.BIOMES.length],
      boss: G.BOSSES[(G.BIOMES[chapterIndex % G.BIOMES.length] || {}).boss],
      label: (chapterIndex + 1) + "-" + (stageIndex + 1)
    };
  };

  Game.prototype.stageFloor = function (chapterIndex, stageIndex, round) {
    var per = G.MAP.stagesPerChapter;
    var roundSize = G.MAP.roundSize || per * G.BIOMES.length;
    var r = Math.max(1, Math.floor(round || 1));
    return (r - 1) * roundSize + Math.max(0, Math.floor(chapterIndex)) * per + Math.max(0, Math.floor(stageIndex)) + 1;
  };

  Game.prototype.floorModifier = function (floor) {
    if (!G.FLOOR_MODS || !G.FLOOR_MODS.length) return null;
    var rng = U.seeded((this.runSeed || 1) ^ U.hash(Math.max(1, Math.floor(floor || 1)) * 7919));
    return G.FLOOR_MODS[Math.floor(rng() * G.FLOOR_MODS.length) % G.FLOOR_MODS.length];
  };

  Game.prototype.buildBg = function (type) {
    var key = this.biome.id + ":" + type;
    if (!this.bgCache[key]) {
      // 房间贴图是 2x 超采样画布（约 15MB/张），限制缓存数量防止长期游玩内存膨胀
      this.bgKeys = this.bgKeys || Object.keys(this.bgCache);
      if (this.bgKeys.length >= 8) {
        var oldest = this.bgKeys.shift();
        delete this.bgCache[oldest];
      }
      var opts = type === "hall" ? { plain: true, hall: true } : null;
      this.bgCache[key] = G.Art.buildRoom(this.biome, type, opts);
      this.bgKeys.push(key);
    }
    return this.bgCache[key];
  };

  Game.prototype.xpNeedFor = function (level) {
    return Math.floor(G.XP.base * Math.pow(G.XP.growth, level - 1));
  };

  /* ---------------------------- 运行控制 ---------------------------- */

  Game.prototype.startRun = function () {
    if (this.state !== "menu") return;
    G.Sound.unlock();
    if (this.savedRun) {
      var d = this.savedRun;
      var pending = !!d.pendingFloor;
      this.savedRun = null;
      this.resetRun(d, d.heroId);
      this.state = "playing";
      this.beginFloor(this.floor);
      if (pending && this.expedition) {
        this.floor += 1;
        this.beginFloor(this.floor, { heal: 0.35 });
      } else {
        this.pendingFloor = pending;
      }
    } else {
      this.startNewRun();
    }
    this.saveNow();
    if (G.UI) G.UI.onRunStarted(this);
  };

  Game.prototype.startNewRun = function () {
    G.Sound.unlock();
    this.resetRun(null, this.pendingClass);
    this.applySupplies();
    this.state = "playing";
    this.beginFloor(1);
    this.saveNow();
    if (G.UI) G.UI.onRunStarted(this);
  };

  Game.prototype.discardSave = function () {
    this.savedRun = null;
    this.resetRun(null, this.pendingClass);
    this.state = "menu";
    this.syncBiome();
    this.roomBg = this.buildBg("start");
    this.saveNow();
    if (G.UI) G.UI.refreshMenu(this);
  };

  Game.prototype.togglePause = function () {
    if (this.state !== "playing" || this.modalOpen) return;
    this.paused = !this.paused;
    G.Sound.play("click");
    if (G.UI) G.UI.setPaused(this.paused);
  };

  Game.prototype.cycleSpeed = function () {
    var idx = C.speedSteps.indexOf(this.speed);
    this.setSpeed(C.speedSteps[(idx + 1) % C.speedSteps.length]);
  };

  Game.prototype.setSpeed = function (n) {
    if (C.speedSteps.indexOf(n) < 0) return;
    this.speed = n;
    this.meta.speed = n;
    G.Sound.play("click");
    this.saveNow();
    if (G.UI) G.UI.setSpeed(this.speed);
  };

  Game.prototype.toggleMute = function () {
    this.meta.muted = !this.meta.muted;
    G.Sound.setMuted(this.meta.muted);
    if (!this.meta.muted) G.Sound.play("click");
    this.saveNow();
    if (G.UI) G.UI.setMuted(this.meta.muted);
  };

  Game.prototype.setModal = function (open) {
    this.modalOpen = !!open;
  };

  /* ---------------------------- 楼层与房间 ---------------------------- */

  Game.prototype.powerFor = function (depth) {
    return (this.floor - 1) * 4 + depth * 0.9 + 0.6;
  };

  Game.prototype.beginFloor = function (floor, opts) {
    this.floor = Math.max(1, floor);
    this.meta.highest = Math.max(this.meta.highest, this.floor);
    this.runHighest = Math.max(this.runHighest || 1, this.floor);
    this.floorMod = this.floorModifier(this.floor);
    this.syncBiome();
    if (opts && opts.heal && this.player) {
      this.player.heal(this.player.maxHp * (opts.heal === true ? 0.35 : opts.heal), null, true);
      this.flasks = C.player.flasks;
      this.energy = C.player.energyMax;
    }
    this.pendingFloor = false;
    this.enterExpedition();
  };

  Game.prototype.roomTypeName = function (type) {
    if (type === "start") return "入口";
    if (type === "expedition") return "远征";
    if (type === "boss") return "首领门";
    var t = G.ROOMS.types[type];
    return t ? t.name : type;
  };

  /* ---------------------------- 连续远征 ---------------------------- */

  Game.prototype.enterExpedition = function () {
    var W = C.world.width;
    this.room = {
      type: "expedition",
      depth: 0,
      floor: this.floor,
      cleared: true,
      fighting: false,
      counted: false
    };
    this.monsters = [];
    this.projectiles = [];
    this.pickups = [];
    this.objects = [];
    this.doors = [];
    this.rift = null;
    this.timers = [];
    this.zones = [];
    this.fx = new G.FX();
    this.prompt = null;
    this.hitStop = 0;
    this.doorLock = 0;
    this.roomIntro = 0.55;
    this.clearTimer = 0;
    this.hazards = [];
    this.trial = null;
    this.eventChoices = null;
    this.search = null;
    this.camps = [];
    this.heat = 0;
    this.heatHunter = null;
    this.hunterCd = 0;
    this.worldBossActive = false;
    this.worldBoss = null;
    this.bossGate = null;
    this.bossClearT = 0;
    this.world = { width: W, camX: 0 };
    this.camX = 0;
    this.roomBg = this.buildBg("hall");

    var p = this.player;
    p.x = 230;
    p.y = C.heroStart.y;
    p.vx = 0;
    p.vy = 0;
    p.rollT = 0;
    p.dashT = 0;
    p.dashKind = "";
    p.comboStep = 0;
    p.comboTimer = 0;
    p.attackCd = 0.2;
    p.invuln = Math.max(p.invuln, 0.8);

    var layout = [
      { x: 980, count: 4, elite: false, name: "拾荒者营地", depth: 1 },
      { x: 2140, count: 5, elite: true, name: "血月哨团", depth: 2 },
      { x: 3060, count: 5, elite: false, name: "断刃营地", depth: 3 },
      { x: 4150, count: 6, elite: true, name: "余烬战团", depth: 4 }
    ];
    for (var i = 0; i < layout.length; i++) this.spawnCamp(layout[i]);

    // 荒路游荡者：营地与营地之间的路面遭遇，不挡路，但挡在你想走的那条线上
    var roam = [
      { x: 1700, n: 1 }, { x: 2450, n: 2 }, { x: 2880, n: 1 },
      { x: 3920, n: 2 }, { x: 4450, n: 1 }
    ];
    for (var r = 0; r < roam.length; r++) {
      for (var q = 0; q < roam[r].n; q++) {
        var rx = roam[r].x + (q - (roam[r].n - 1) / 2) * 58 + U.rand(-16, 16);
        var ry = 588 + (q % 2) * 34 + U.rand(-8, 8);
        var rm = this.spawnMonster(U.pick(this.biome.pool), { x: rx, y: ry, depth: 2 });
        if (!rm) continue;
        rm.name = "荒路游荡者 · " + rm.name;
        rm.patrol = {
          homeX: rx, homeY: ry, range: U.rand(54, 86),
          aggro: 230, leash: 560, active: false,
          pauseT: U.rand(0.4, 2), wanderX: null
        };
      }
    }

    // 灰烬罐：普通营地放在石台上沿（不惊动营地），精英营地放在警戒圈内（贪心要付代价）
    for (var c = 0; c < this.camps.length; c++) {
      var camp = this.camps[c];
      var cacheY = camp.elite ? 548 : 500;
      this.objects.push({ kind: "cache", x: camp.x - 150, y: cacheY, opened: false, seed: U.rand(0, 9) });
      this.objects.push({ kind: "cache", x: camp.x + 160, y: cacheY, opened: false, seed: U.rand(0, 9) });
    }
    this.objects.push({ kind: "cache", x: 1560, y: 608, opened: false, seed: 2 });
    this.objects.push({ kind: "cache", x: 2500, y: 612, opened: false, seed: 5 });
    this.objects.push({ kind: "cache", x: 3780, y: 610, opened: false, seed: 7 });

    this.objects.push({ kind: "chest", x: 1610, y: 600, opened: false });
    this.objects.push({ kind: "chest", x: 4560, y: 600, opened: false });
    this.objects.push({ kind: "rest", x: 2590, y: 600, used: false });
    this.objects.push({ kind: "cursed", x: 2140, y: 602, opened: false });
    this.objects.push({ kind: "shop", x: 3660, y: 600 });
    this.rollShopStock();

    this.objects.push({ kind: "extract", x: 1340, y: 600, label: "撤离祭坛" });
    this.objects.push({ kind: "extract", x: 3380, y: 600, label: "撤离祭坛" });

    var bd = G.BOSSES[this.biome.boss];
    this.bossGate = {
      kind: "bossgate", x: 4880, y: 604, started: false,
      label: "首领门 · " + bd.name
    };
    this.objects.push(this.bossGate);

    var info = this.stageInfo(this.floor);
    var fm = this.floorMod;
    if (G.UI) {
      G.UI.banner("EXPEDITION " + info.label, this.biome.name,
        fm ? fm.name + " · " + fm.desc : "4 座营地 · 2 处撤离祭坛 · 最东端是首领门");
    }
    G.Sound.play("wave");
    this.saveNow();
  };

  Game.prototype.spawnCamp = function (cfg) {
    var camp = {
      x: cfg.x,
      y: 588,
      name: cfg.elite ? cfg.name + " · 精英" : cfg.name,
      elite: !!cfg.elite,
      depth: cfg.depth || 1,
      awake: false,
      cleared: false,
      members: []
    };
    this.camps.push(camp);
    var n = cfg.count;
    for (var i = 0; i < n; i++) {
      var lead = cfg.elite && i === 0;
      var mx = cfg.x + (i - (n - 1) / 2) * 54 + U.rand(-14, 14);
      var my = 548 + (i % 3) * 30 + U.rand(-6, 6);
      var m = this.spawnMonster(U.pick(this.biome.pool), {
        x: mx,
        y: my,
        depth: cfg.depth,
        elite: lead
      });
      if (!m) continue;
      m.camp = camp;
      m.dormant = true;
      m.returning = false;
      m.homeX = mx;
      m.homeY = my;
      m.yOffset = 0;
      if (lead) m.name = "营地首领 · " + m.name;
      camp.members.push(m);
    }
    return camp;
  };

  Game.prototype.wakeCamp = function (camp) {
    if (!camp || camp.awake || camp.cleared) return;
    camp.awake = true;
    for (var i = 0; i < camp.members.length; i++) {
      var m = camp.members[i];
      if (!m.isAlive()) continue;
      m.dormant = false;
      m.returning = false;
      m.retarget = 0;
      m.atkTimer = Math.min(m.atkTimer, 0.45);
    }
    this.fx.ring(camp.x, 560, "#ff8a6a", 96, 0.7, 3, { flat: true });
    this.fx.flash("#ff8a6a", 0.07, 0.3);
    G.Sound.play("wave");
    if (G.UI) G.UI.toast(camp.name + " 察觉了你", "danger");
  };

  Game.prototype.onCampCleared = function (camp) {
    camp.cleared = true;
    camp.awake = false;
    this.clearedRooms++;
    var fm = this.floorMod || {};
    var goldMul = (1 + (this.mods ? this.mods.goldPct : 0)) * (1 + (fm.goldPct || 0));
    var bonus = Math.round((26 + this.floor * 10 + camp.depth * 16) * goldMul);
    this.addGold(bonus);
    var w = null;
    if (camp.elite) {
      w = this.rollWeapon(this.floor, 1);
      this.spawnPickup(camp.x + 26, 588, w);
    }
    this.fx.flash("#ffd280", 0.1, 0.35);
    this.fx.shakeScreen(3.5);
    this.fx.text(camp.x, 498, "营地肃清 +" + U.fmt(bonus), "#ffcf6e", { size: 14, life: 1.2 });
    this.fx.embers(camp.x, 540, "#ffcf8a", 14, 24, 52);
    G.Sound.play("level");
    if (G.UI) {
      G.UI.toast("营地肃清 · " + camp.name + " · 深入倍率 +12%", "gold");
      if (w) G.UI.loot(w, false, 0);
      G.UI.refreshObjective(this);
    }
    this.openBoon(false);
  };

  Game.prototype.awakeNear = function (x, y, radius) {
    for (var i = 0; i < this.monsters.length; i++) {
      var m = this.monsters[i];
      if (!m.isAlive() || m.dormant || m.returning) continue;
      if (m.patrol && !m.patrol.active) continue;
      if (U.dist(x, y, m.x, m.y - 20) <= radius) return m;
    }
    return null;
  };

  Game.prototype.expeditionInfo = function () {
    var W = (this.world && this.world.width) || C.world.width;
    var p = this.player;
    var px = p ? p.x : 0;
    var camps = this.camps || [];
    var campsCleared = 0;
    var nextCamp = null;
    for (var i = 0; i < camps.length; i++) {
      if (camps[i].cleared) campsCleared++;
      else if (!nextCamp) nextCamp = camps[i];
    }
    var nextExtract = null;
    var extractDist = Infinity;
    for (var o = 0; o < this.objects.length; o++) {
      var obj = this.objects[o];
      if (obj.kind !== "extract") continue;
      var d = Math.abs(obj.x - px);
      if (obj.x >= px - 80 && d < extractDist) {
        extractDist = d;
        nextExtract = obj;
      }
    }
    if (!nextExtract) {
      for (var o2 = 0; o2 < this.objects.length; o2++) {
        if (this.objects[o2].kind !== "extract") continue;
        var d2 = Math.abs(this.objects[o2].x - px);
        if (d2 < extractDist) { extractDist = d2; nextExtract = this.objects[o2]; }
      }
    }
    var gate = this.bossGate;
    return {
      campsCleared: campsCleared,
      campsTotal: camps.length,
      nextCamp: nextCamp,
      nextExtract: nextExtract,
      extractDist: Math.round(extractDist / 12),
      bossGate: gate,
      gateDist: gate ? Math.round(Math.abs(gate.x - px) / 12) : 0,
      progress: Math.round(U.clamp(px / (W - 300), 0, 1) * 100),
      heat: this.heat,
      hunter: this.heatHunter && this.heatHunter.isAlive() ? this.heatHunter : null,
      bossActive: !!this.worldBossActive
    };
  };

  Game.prototype.startBossFight = function () {
    if (this.worldBossActive) return false;
    this.worldBossActive = true;
    this.bossClearT = 0;
    if (this.bossGate) this.bossGate.started = true;
    this.room.type = "boss";
    this.room.depth = C.room.bossDepth;
    this.room.fighting = true;
    this.room.cleared = false;
    this.room.counted = false;
    var gx = this.bossGate ? this.bossGate.x : this.world.width - 240;
    this.worldBoss = this.spawnMonster(this.biome.boss, {
      boss: true, x: gx - 210, y: 566, depth: C.room.bossDepth
    });
    var adds = 2 + Math.floor(this.floor / 2);
    for (var i = 0; i < adds; i++) {
      this.spawnMonster(U.pick(this.biome.pool), {
        x: gx - 380 + i * 58,
        y: U.clamp(C.groundTop + 40 + i * 24, C.groundTop + 20, C.groundBottom - 12),
        depth: C.room.bossDepth - 1
      });
    }
    this.cancelSearch();
    this.fx.flash("#ff5a3c", 0.14, 0.6);
    this.fx.shakeScreen(6);
    G.Sound.play("boss");
    var bd = G.BOSSES[this.biome.boss];
    if (G.UI) {
      G.UI.banner("BOSS · " + bd.name, bd.title, "击败它 · 这一层才算走完");
      G.UI.toast("首领门已开", "danger");
    }
    this.saveNow();
    return true;
  };

  Game.prototype.spawnHunter = function () {
    var p = this.player;
    if (!p) return null;
    var hx = U.clamp(p.x - 640, 90, this.world.width - 120);
    var m = this.spawnMonster(U.pick(this.biome.pool), {
      x: hx,
      y: U.clamp(p.y - 20, C.groundTop + 40, C.groundBottom - 10),
      depth: 3,
      elite: true
    });
    if (!m) return null;
    m.hunter = true;
    m.name = "追猎者 · " + m.name;
    m.maxHp = Math.round(m.maxHp * 1.45);
    m.hp = m.maxHp;
    m.speed *= 1.18;
    m.atk *= 1.1;
    m.dormant = false;
    m.camp = null;
    this.heatHunter = m;
    this.hunterCd = 14;
    this.fx.flash("#ff5a3c", 0.12, 0.45);
    this.fx.shakeScreen(5);
    this.fx.ring(m.x, m.y - 20, "#ff6a5c", 110, 0.9, 3, { flat: true });
    G.Sound.play("boss");
    if (G.UI) {
      G.UI.banner("PURSUIT · 追猎者", m.name, "血味引来了猎手 · 击杀它平息热度");
      G.UI.toast("追猎者循着血味而来", "danger");
    }
    return m;
  };

  Game.prototype.updateExpedition = function (dt) {
    var p = this.player;
    if (!p || !this.world) return;
    var W = this.world.width;

    var targetCam = U.clamp(p.x - C.width / 2 + p.facing * 60, 0, W - C.width);
    this.camX += (targetCam - this.camX) * Math.min(1, C.world.camLerp * dt);
    this.world.camX = this.camX;

    this.heat = Math.max(0, this.heat - C.world.heatDecay * dt);
    if (this.hunterCd > 0) this.hunterCd = Math.max(0, this.hunterCd - dt);
    if (!this.worldBossActive && this.heat >= C.world.heatHunter && this.hunterCd <= 0 &&
      (!this.heatHunter || !this.heatHunter.isAlive())) {
      this.spawnHunter();
    }

    for (var i = 0; i < this.camps.length; i++) {
      var camp = this.camps[i];
      if (camp.cleared) continue;
      var alive = 0;
      for (var j = 0; j < camp.members.length; j++) {
        if (camp.members[j].isAlive()) alive++;
      }
      if (alive === 0) {
        this.onCampCleared(camp);
        continue;
      }
      if (!camp.awake) {
        if (Math.abs(p.x - camp.x) < C.world.aggroX && Math.abs(p.y - camp.y) < C.world.aggroY) {
          this.wakeCamp(camp);
        }
      } else if (Math.abs(p.x - camp.x) > C.world.leash) {
        camp.awake = false;
        for (var k = 0; k < camp.members.length; k++) {
          var mm = camp.members[k];
          if (!mm.isAlive()) continue;
          mm.returning = true;
          mm.windup = 0;
          mm.windupTarget = null;
        }
        if (G.UI) G.UI.toast("脱离警戒 · 营地放弃了追击", "");
      }
    }

    if (this.worldBossActive && !this.room.cleared) {
      if (!this.worldBoss || !this.worldBoss.isAlive()) {
        this.bossClearT += dt;
        if (this.bossClearT >= C.room.clearDelay) this.clearRoom();
      }
    }
  };

  Game.prototype.enterRoom = function (type, depth) {
    this.room = {
      type: type,
      depth: Math.max(0, depth || 0),
      floor: this.floor,
      cleared: false,
      fighting: false,
      counted: false
    };
    this.monsters = [];
    this.projectiles = [];
    this.pickups = [];
    this.objects = [];
    this.doors = [];
    this.rift = null;
    this.timers = [];
    this.zones = [];
    this.fx = new G.FX();
    this.prompt = null;
    this.hitStop = 0;
    this.doorLock = 0.65;
    this.roomIntro = 0.5;
    this.clearTimer = 0;
    this.hazards = [];
    this.trial = null;
    this.eventChoices = null;
    this.search = null;
    if (type === "battle" || type === "elite" || type === "cursed" || type === "trial") this.buildHazards();
    if (type === "battle" || type === "elite" || type === "cursed" || type === "trial" || type === "boss") this.spawnCaches(type);
    this.roomBg = this.buildBg(type);

    var p = this.player;
    p.x = C.heroStart.x;
    p.y = C.heroStart.y;
    p.vx = 0;
    p.vy = 0;
    p.rollT = 0;
    p.dashT = 0;
    p.dashKind = "";
    p.comboStep = 0;
    p.comboTimer = 0;
    p.attackCd = 0.18;
    p.invuln = Math.max(p.invuln, 0.35);

    var tdef = G.ROOMS.types[type];
    var depthText = this.floor + "-" + this.room.depth;

    if (type === "start") {
      this.room.cleared = true;
      this.openDoors();
      var info = this.stageInfo(this.floor);
      var fm = this.floorMod;
      if (G.UI) G.UI.banner("STAGE " + info.label, this.biome.name, fm ? fm.name + " · " + fm.desc : "选择一扇门 · " + this.biome.sub);
      G.Sound.play("wave");
    } else if (type === "battle" || type === "elite") {
      this.room.fighting = true;
      this.spawnRoomMonsters(type === "elite");
      if (G.UI) G.UI.banner(depthText + " · " + tdef.name, type === "elite" ? "精英战斗" : "遭遇战", tdef.desc);
      G.Sound.play(type === "elite" ? "boss" : "wave");
    } else if (type === "boss") {
      this.room.fighting = true;
      this.spawnBossRoom();
      var bd = G.BOSSES[this.biome.boss];
      if (G.UI) G.UI.banner("BOSS · " + bd.name, bd.title, "击败它，前往下一层");
      G.Sound.play("boss");
    } else if (type === "treasure") {
      // 与出生点错开，避免角色完全挡住交互物
      this.objects.push({ kind: "chest", x: 740, y: 600, opened: false });
      if (G.UI) G.UI.banner(depthText + " · 宝箱", "无人看守的宝箱", "靠近并按 F 开启");
      G.Sound.play("loot");
    } else if (type === "shop") {
      this.objects.push({ kind: "shop", x: 740, y: 600 });
      this.room.cleared = true;
      this.rollShopStock();
      this.openDoors();
      if (G.UI) G.UI.banner(depthText + " · 商店", "面具商人", "金币在这里能换来活路");
      G.Sound.play("click");
    } else if (type === "rest") {
      this.objects.push({ kind: "rest", x: 740, y: 600, used: false });
      this.room.cleared = true;
      this.openDoors();
      if (G.UI) G.UI.banner(depthText + " · 篝火", "短暂的安宁", "按 F 休息 · 回复生命与药剂");
      G.Sound.play("heal");
    } else if (type === "event") {
      this.objects.push({ kind: "altar", x: 740, y: 600, used: false });
      this.eventChoices = this.rollEventChoices();
      if (G.UI) G.UI.banner(depthText + " · 祭坛", "低语的祭坛", "按 F 聆听 · 以代价换取力量");
      G.Sound.play("click");
    } else if (type === "cursed") {
      this.room.fighting = true;
      this.objects.push({ kind: "cursed", x: 740, y: 600, opened: false });
      this.spawnRoomMonsters(true);
      if (G.UI) G.UI.banner(depthText + " · 诅咒宝箱", "被诅咒的守卫", "清空守卫，再决定是否付代价");
      G.Sound.play("boss");
    } else if (type === "trial") {
      this.room.fighting = true;
      this.trial = { limit: C.room.trialTime, left: C.room.trialTime, state: "active" };
      this.spawnTrialEnemies();
      if (G.UI) G.UI.banner(depthText + " · 试炼", "限时 " + C.room.trialTime + " 秒", "沙漏流尽前击败守关者");
      G.Sound.play("boss");
    } else {
      this.room.cleared = true;
      this.openDoors();
    }
    this.saveNow();
  };

  Game.prototype.pickRoomType = function (avoid) {
    var weights = [];
    for (var i = 0; i < ROOM_POOL.length; i++) {
      var key = ROOM_POOL[i];
      var def = G.ROOMS.types[key];
      weights.push({ key: key, w: def ? def.weight : 1 });
    }
    for (var tryIdx = 0; tryIdx < 10; tryIdx++) {
      var picked = U.weighted(weights, function (x) { return x.w; });
      if (!picked) break;
      if (picked.key !== avoid) return picked.key;
    }
    return "battle";
  };

  Game.prototype.spawnExtractGate = function () {
    for (var i = this.objects.length - 1; i >= 0; i--) {
      if (this.objects[i].kind === "extract") this.objects.splice(i, 1);
    }
    if (!this.room.cleared || this.room.type === "start" || this.room.type === "boss") return;
    if (this.extractSouls() <= 0) return;
    this.objects.push({ kind: "extract", x: 860, y: 640 });
  };

  Game.prototype.openDoors = function () {
    if (this.expedition) return;
    this.doors = [];
    this.rift = null;
    for (var r = this.objects.length - 1; r >= 0; r--) {
      if (this.objects[r].kind === "rift") this.objects.splice(r, 1);
    }
    this.countClearedRoom();
    if (this.room.type === "boss") return;
    this.doorLock = Math.max(this.doorLock, 0.8);

    if (this.room.depth >= C.room.bossDepth - 1) {
      var bd = G.BOSSES[this.biome.boss];
      this.doors.push({
        x: 640, y: C.room.doorY, type: "boss",
        label: "首领 · " + bd.name,
        color: G.ROOMS.types.boss.color,
        reward: G.ROOMS.types.boss.reward,
        risk: G.ROOMS.types.boss.risk,
        grade: G.ROOMS.types.boss.grade,
        target: { type: "boss", depth: C.room.bossDepth }
      });
      this.spawnExtractGate();
      return;
    }

    var t1 = this.pickRoomType();
    var t2 = this.pickRoomType(t1);
    if ((t1 === "shop" && t2 === "rest") || (t1 === "rest" && t2 === "shop")) t2 = "battle";
    var d1 = G.ROOMS.types[t1];
    var d2 = G.ROOMS.types[t2];
    this.doors.push({
      x: C.room.doorX[0], y: C.room.doorY, type: t1,
      label: d1.name, color: d1.color,
      reward: d1.reward, risk: d1.risk, grade: d1.grade,
      target: { type: t1, depth: this.room.depth + 1 }
    });
    this.doors.push({
      x: C.room.doorX[1], y: C.room.doorY, type: t2,
      label: d2.name, color: d2.color,
      reward: d2.reward, risk: d2.risk, grade: d2.grade,
      target: { type: t2, depth: this.room.depth + 1 }
    });

    var pool = G.ROOMS.challengePool || ["elite", "cursed", "trial"];
    var weights = pool.map(function (key) {
      var def = G.ROOMS.types[key];
      return { key: key, w: def ? def.weight : 1 };
    });
    var rt = null;
    for (var attempt = 0; attempt < 8; attempt++) {
      var pick = U.weighted(weights, function (x) { return x.w; });
      if (!pick) break;
      rt = pick.key;
      if (rt !== t1 && rt !== t2) break;
    }
    if (!rt) rt = "elite";
    var rd = G.ROOMS.types[rt];
    var rift = {
      kind: "rift", x: 640, y: 536, type: rt,
      label: "挑战裂隙 · " + rd.name, color: rd.color,
      reward: rd.reward, risk: rd.risk, grade: rd.grade,
      desc: rd.desc,
      target: { type: rt, depth: this.room.depth + 1 }
    };
    this.rift = rift;
    this.objects.push(rift);
    this.spawnExtractGate();
  };

  Game.prototype.spawnCaches = function (type) {
    var count = type === "elite" || type === "cursed" || type === "boss" ? 3 : 2;
    var spots = [[300, 610], [980, 610], [430, 650], [180, 650]];
    for (var i = 0; i < count && i < spots.length; i++) {
      this.objects.push({
        kind: "cache", x: spots[i][0], y: spots[i][1],
        opened: false, seed: U.rand(0, 9)
      });
    }
  };

  Game.prototype.spawnMonster = function (id, opts) {
    opts = opts || {};
    var def = opts.boss ? G.BOSSES[id] : G.MONSTERS[id];
    if (!def) return null;
    var depth = opts.depth != null ? opts.depth : (this.room.depth || 0);
    var m = new G.Monster(def, this.powerFor(depth), opts);
    m.uid = this.uidSeq++;
    m.powerDepth = depth;
    if (opts.dormant) m.dormant = true;
    if (opts.camp) m.camp = opts.camp;
    var fm = this.floorMod;
    if (fm) {
      if (fm.enemyHp) {
        m.maxHp = Math.round(m.maxHp * (1 + fm.enemyHp));
        m.hp = m.maxHp;
      }
      if (fm.enemyAtk) m.atk *= 1 + fm.enemyAtk;
      if (fm.enemySpeed) m.speed *= 1 + fm.enemySpeed;
    }
    this.monsters.push(m);
    if (opts.boss) {
      this.fx.flash("#ff5a3c", 0.12, 0.6);
      this.fx.shakeScreen(5);
      G.Sound.play("boss");
      if (G.UI) G.UI.toast("灾厄降临 · " + def.name, "danger");
    }
    return m;
  };

  Game.prototype.spawnRoomMonsters = function (elite) {
    var pool = this.biome.pool;
    var count;
    if (elite) {
      count = Math.min(6, 3 + Math.floor(this.floor * 0.4));
    } else {
      count = Math.min(9, 4 + Math.floor((this.floor - 1) * 0.7) + Math.floor(this.room.depth * 0.6));
    }
    for (var i = 0; i < count; i++) {
      var lane = i % 3;
      var col = Math.floor(i / 3);
      this.spawnMonster(U.pick(pool), {
        elite: false,
        x: U.clamp(796 + col * 116 + U.rand(-30, 30), 756, 1164),
        y: U.clamp(C.groundTop + 56 + lane * 44 + U.rand(-12, 12), C.groundTop + 24, C.groundBottom - 6)
      });
    }
    if (elite) {
      this.spawnMonster(U.pick(pool), {
        elite: true,
        x: U.rand(820, 1080),
        y: U.rand(C.groundTop + 40, C.groundBottom - 10)
      });
    }
  };

  Game.prototype.spawnBossRoom = function () {
    this.spawnMonster(this.biome.boss, { boss: true, x: 1000, y: 566 });
    var adds = 2 + Math.floor(this.floor / 2);
    for (var i = 0; i < adds; i++) {
      this.spawnMonster(U.pick(this.biome.pool), {
        x: 770 + i * 46,
        y: U.rand(C.groundTop + 36, C.groundBottom - 12)
      });
    }
  };

  Game.prototype.spawnTrialEnemies = function () {
    var pool = this.biome.pool;
    var guard = this.spawnMonster(U.pick(pool), {
      elite: true,
      x: 1010,
      y: 568
    });
    if (guard) {
      guard.maxHp = Math.round(guard.maxHp * 1.2);
      guard.hp = guard.maxHp;
    }
    for (var i = 0; i < 2; i++) {
      this.spawnMonster(U.pick(pool), {
        x: 830 + i * 56,
        y: U.rand(C.groundTop + 40, C.groundBottom - 14)
      });
    }
  };

  /* ---------------------------- 章节机关 ---------------------------- */

  Game.prototype.buildHazards = function () {
    var def = G.HAZARDS[this.biome.id];
    if (!def) return;
    var rng = U.seeded((this.runSeed || 1) ^ U.hash(this.floor * 131 + this.room.depth * 17 + 7));
    var top = C.groundTop + 46;
    var bottom = C.groundBottom - 24;
    for (var i = 0; i < def.count; i++) {
      var leftSide = i % 2 === 0;
      var x = leftSide ? 190 + rng() * 320 : 770 + rng() * 320;
      var y = top + rng() * Math.max(1, bottom - top);
      var period = def.period || 0;
      this.hazards.push({
        kind: def.kind,
        name: def.name,
        color: def.color,
        x: x,
        y: y,
        r: def.radius * (0.9 + rng() * 0.2),
        dmg: def.dmg || 0,
        warn: def.warn || 0,
        active: def.active || 0,
        period: period,
        phase: period ? "idle" : "active",
        t: period ? rng() * period : 0,
        hit: false,
        tick: 0,
        seed: Math.floor(rng() * 9999)
      });
    }
  };

  Game.prototype.hazardAt = function (x, y, kind) {
    for (var i = 0; i < this.hazards.length; i++) {
      var h = this.hazards[i];
      if (kind && h.kind !== kind) continue;
      if (h.kind === "breath") {
        if (Math.abs(y - h.y) <= 54) return h;
      } else if (U.dist(x, y, h.x, h.y) <= h.r) {
        return h;
      }
    }
    return null;
  };

  Game.prototype.updateHazards = function (dt) {
    if (!this.hazards.length) return;
    var p = this.player;
    if (!p || p.downed) return;
    for (var i = 0; i < this.hazards.length; i++) {
      var h = this.hazards[i];
      if (h.period > 0) {
        h.t -= dt;
        if (h.phase === "idle" && h.t <= 0) {
          if (h.warn > 0) {
            h.phase = "warn";
            h.t = h.warn;
          } else {
            h.phase = "active";
            h.t = h.active;
            h.hit = false;
            this.hazardBurst(h);
          }
        } else if (h.phase === "warn" && h.t <= 0) {
          h.phase = "active";
          h.t = h.active;
          h.hit = false;
          this.hazardBurst(h);
        } else if (h.phase === "active" && h.t <= 0) {
          h.phase = "idle";
          h.t = h.period;
        }
        if (h.phase === "active" && !h.hit) {
          var inZone = h.kind === "breath"
            ? Math.abs(p.y - h.y) <= 54
            : U.dist(p.x, p.y, h.x, h.y) <= h.r;
          if (inZone) {
            h.hit = true;
            this.damageHero(h.dmg, null);
            this.fx.ring(p.x, p.y - 20, h.color, 46, 0.4, 2);
            if (G.UI) G.UI.toast(h.name + " · 灼伤", "danger");
          }
        }
      } else if (h.kind === "thorn") {
        h.tick = Math.max(0, h.tick - dt);
        if (h.tick <= 0 && U.dist(p.x, p.y, h.x, h.y) <= h.r) {
          h.tick = 0.9;
          this.damageHero(h.dmg, null);
          this.fx.embers(p.x, p.y - 20, h.color, 4, 12, 22);
        }
      }
    }
  };

  Game.prototype.hazardBurst = function (h) {
    if (h.kind === "breath") {
      this.fx.shakeScreen(3);
      this.fx.flash(h.color, 0.06, 0.2);
      return;
    }
    this.fx.ring(h.x, h.y - 6, h.color, h.r * 1.25, 0.45, 3, { flat: true });
    this.fx.embers(h.x, h.y - 10, h.color, 8, 26, 60);
    this.fx.shakeScreen(1.6);
  };

  Game.prototype.trialFail = function () {
    if (!this.trial || this.trial.state !== "active") return;
    this.trial.state = "failed";
    this.trial.left = 0;
    this.fx.flash("#e2605a", 0.08, 0.3);
    G.Sound.play("death");
    if (G.UI) G.UI.toast("试炼失败 · 清空敌人后离场", "danger");
  };

  Game.prototype.trialSuccess = function () {
    if (!this.trial || this.trial.state !== "active") return;
    this.trial.state = "success";
    var fm = this.floorMod || {};
    var bonus = Math.round((70 + this.floor * 38) * (1 + (this.mods ? this.mods.goldPct : 0)) * (1 + (fm.goldPct || 0)));
    this.addGold(bonus);
    var w = this.rollWeapon(this.floor, Math.min(3, 2 + (fm.loot || 0)));
    this.spawnPickup(760, 552, w);
    this.fx.flash("#ffd280", 0.12, 0.5);
    this.fx.ring(640, 548, "#ffd36a", 110, 0.8, 3, { flat: true });
    G.Sound.play("level");
    if (G.UI) {
      G.UI.toast("试炼达成 · +" + U.fmt(bonus) + " 金币 · " + w.name, "gold");
      G.UI.loot(w, false, 0);
    }
  };

  /* ---------------------------- 祭坛事件 ---------------------------- */

  Game.prototype.rollEventChoices = function () {
    var p = this.player;
    var bloodCost = p ? Math.max(1, Math.round(p.maxHp * 0.25)) : 25;
    var goldCost = 60 + this.floor * 35;
    return [
      { id: "blood", glyph: "血", tone: "danger", name: "以血为祭", desc: "损失 " + bloodCost + " 生命，立刻获得一项祝福", cost: bloodCost },
      { id: "gold", glyph: "金", tone: "", name: "献上金币", desc: "支付 " + goldCost + " 金币，获得一件稀有兵器", cost: goldCost },
      { id: "calm", glyph: "静", tone: "", name: "静心冥想", desc: "回复 30% 生命、补满能量与一瓶药剂" }
    ];
  };

  Game.prototype.pickEvent = function (index) {
    if (!this.eventChoices || !this.eventChoices.length) return false;
    var choice = this.eventChoices[index] || this.eventChoices[0];
    var p = this.player;
    var altar = null;
    for (var i = 0; i < this.objects.length; i++) {
      if (this.objects[i].kind === "altar") { altar = this.objects[i]; break; }
    }
    if (!altar || altar.used) return false;

    if (choice.id === "blood") {
      p.hp = Math.max(1, p.hp - choice.cost);
      this.fx.text(p.x, p.y - 80, "-" + choice.cost, "#ff9a8a", { size: 12, life: 0.8 });
      var boons = this.rollBoons(false);
      var b = boons[0];
      if (b) {
        this.boons[b.id] = (this.boons[b.id] || 0) + 1;
        this.recomputeStats(true);
        if (G.UI) G.UI.toast("祭坛回应 · " + b.name, "gold");
      }
      this.fx.ring(640, 560, "#b9a6ff", 70, 0.7, 3);
    } else if (choice.id === "gold") {
      if (this.gold < choice.cost) {
        if (G.UI) G.UI.toast("金币不足 · 祭坛沉默", "danger");
        G.Sound.play("click");
        return false;
      }
      this.gold -= choice.cost;
      var w = this.rollWeapon(this.floor, 2);
      this.spawnPickup(700, 552, w);
      if (G.UI) {
        G.UI.toast("祭坛赐予 · " + w.name, "gold");
        G.UI.loot(w, false, 0);
      }
      this.fx.ring(640, 560, "#ffd36a", 70, 0.7, 3);
    } else {
      var healed = p.heal(p.maxHp * 0.3, this, true);
      this.energy = C.player.energyMax;
      this.flasks = Math.min(C.player.flasks, this.flasks + 1);
      this.fx.ring(p.x, p.y - 26, "#9fe0a0", 60, 0.7, 3, { fill: true });
      G.Sound.play("heal");
      if (G.UI) G.UI.toast("冥想 · +" + Math.round(healed) + " 生命 · 能量与药剂已补充", "gold");
    }

    altar.used = true;
    this.room.cleared = true;
    this.openDoors();
    G.Sound.play("loot");
    if (G.UI) G.UI.closeEvent();
    this.saveNow();
    return true;
  };

  Game.prototype.clearRoom = function () {
    if (this.room.cleared) return;
    this.room.cleared = true;
    this.room.fighting = false;
    this.clearTimer = 0;

    var reward = Math.round((18 + this.floor * 10 + this.room.depth * 5) * (1 + (this.mods ? this.mods.goldPct : 0)) * (1 + ((this.floorMod && this.floorMod.goldPct) || 0)));
    this.addGold(reward);
    if (this.player) {
      this.fx.text(this.player.x, this.player.y - 112, "+" + U.fmt(reward) + " 金币", "#ffcf6e", { size: 13, life: 1 });
    }

    if (this.room.type === "elite") {
      var w = this.rollWeapon(this.floor, 1);
      this.spawnPickup(780, 552, w);
    }
    if (this.room.type === "boss") {
      this.floorCleared();
      return;
    }

    if (this.room.type === "trial" && this.trial) {
      if (this.trial.state === "active") this.trialSuccess();
      else if (G.UI) G.UI.toast("试炼未达成 · 无额外奖励", "danger");
      this.trial = null;
    }

    this.openDoors();
    if (this.room.type === "battle" || this.room.type === "elite") {
      this.openBoon(false);
    } else {
      this.saveNow();
    }
  };

  Game.prototype.floorCleared = function () {
    var fm = this.floorMod || {};
    this.countClearedRoom();
    this.runHighest = Math.max(this.runHighest || 1, this.floor + 1);
    var bonus = Math.round((80 + this.floor * 40) * (1 + (this.mods ? this.mods.goldPct : 0)) * (1 + (fm.goldPct || 0)));
    this.addGold(bonus);
    var w = this.rollWeapon(this.floor, Math.min(3, 2 + (fm.loot || 0)));
    if (!this.bagFull()) {
      this.bag.push(w);
      if (G.UI) {
        G.UI.toast("首领遗物 · " + w.name + "（已入行囊）", "gold");
        G.UI.loot(w, false, 0);
      }
    } else {
      var value = this.salvageValue(w);
      this.addGold(value);
      if (G.UI) {
        G.UI.toast("行囊已满 · 首领遗物自动分解 +" + U.fmt(value), "gold");
        G.UI.loot(w, true, value);
      }
    }
    this.fx.flash("#ffd280", 0.16, 0.8);
    this.fx.shakeScreen(6);
    G.Sound.play("level");
    this.pendingFloor = true;
    this.openBoon(true);
  };

  Game.prototype.nextFloor = function () {
    this.pendingFloor = false;
    var p = this.player;
    if (p) {
      p.heal(p.maxHp * 0.35, null, true);
      p.invuln = Math.max(p.invuln, 1);
    }
    this.flasks = C.player.flasks;
    this.energy = C.player.energyMax;
    this.beginFloor(this.floor + 1, null);
    if (G.UI) G.UI.toast("深入 · " + this.stageInfo(this.floor).label, "gold");
    this.saveNow();
  };

  Game.prototype.enterStage = function (floor) {
    if (this.state !== "playing") return false;
    floor = Math.max(1, Math.floor(Number(floor) || 1));
    var advancing = this.pendingFloor && floor === this.runHighest && floor > this.floor;
    var current = floor === this.floor && this.room && this.room.type === "start" && !this.pendingFloor;
    this.pendingFloor = false;
    if (current) {
      this.saveNow();
      return true;
    }
    var p = this.player;
    if (advancing && p) {
      p.heal(p.maxHp * 0.35, null, true);
      p.invuln = Math.max(p.invuln, 1);
      this.flasks = C.player.flasks;
      this.energy = C.player.energyMax;
    }
    this.beginFloor(floor, null);
    if (G.UI) {
      G.UI.toast((advancing ? "深入 · " : "重访 · ") + this.stageInfo(floor).label, "gold");
      G.UI.refreshGear(this);
      G.UI.refreshSkill(this);
    }
    this.saveNow();
    return true;
  };

  /* ---------------------------- 祝福 ---------------------------- */

  Game.prototype.boonCap = function (b) {
    if (b.repeatable) return Infinity;
    if (b.unique) return 1;
    return b.tier === 2 ? 2 : 3;
  };

  Game.prototype.rollBoons = function (preferTier2) {
    var pool = G.BOONS.filter(function (b) {
      if (b.repeatable) return false;
      return (this.boons[b.id] || 0) < this.boonCap(b);
    }, this);
    var picks = [];
    var prefer = !!preferTier2;
    while (picks.length < 3 && pool.length > 0) {
      var chosen = U.weighted(pool, function (b) {
        var w = b.tier === 2 ? (prefer ? 4 : 1.1) : (prefer ? 0.7 : 3);
        if (picks.indexOf(b) >= 0) w = 0;
        return w;
      });
      if (!chosen || picks.indexOf(chosen) >= 0) break;
      picks.push(chosen);
      if (prefer && chosen.tier === 2) prefer = false;
    }
    if (picks.length === 0) {
      var ember = null;
      for (var i = 0; i < G.BOONS.length; i++) if (G.BOONS[i].id === "ember") ember = G.BOONS[i];
      picks.push(ember || G.BOONS[0]);
    }
    return picks;
  };

  Game.prototype.openBoon = function (preferTier2) {
    this.boonChoices = this.rollBoons(!!preferTier2);
    this.boonTimer = C.boonTime;
    this.state = "boon";
    this.paused = false;
    this.saveNow();
    if (G.UI) G.UI.showBoon(this, this.boonChoices);
  };

  Game.prototype.pickBoon = function (index) {
    if (this.state !== "boon" || !this.boonChoices.length) return;
    var boon = this.boonChoices[index] || this.boonChoices[0];
    this.boons[boon.id] = (this.boons[boon.id] || 0) + 1;
    this.recomputeStats(true);
    if (this.player) {
      this.fx.ring(this.player.x, this.player.y - 34, boon.tier === 2 ? "#ffca6a" : "#e9c98b", 54, 0.65, 2);
    }
    this.fx.flash(boon.tier === 2 ? "#ffca6a" : "#e9c98b", 0.1, 0.3);
    G.Sound.play(boon.tier === 2 ? "level" : "loot");
    if (G.UI) {
      G.UI.hideBoon();
      G.UI.toast("获得祝福 · " + boon.name, boon.tier === 2 ? "gold" : "");
    }
    this.state = "playing";
    this.boonChoices = [];
    if (this.pendingFloor) {
      this.saveNow();
      var opened = G.UI ? G.UI.openExtract(this, { afterBoss: true }) : false;
      if (!opened) {
        if (G.UI) G.UI.openStageMap(this, { mandatory: true, afterBoss: true, select: this.runHighest });
        else this.nextFloor();
      }
    } else {
      this.saveNow();
    }
  };

  /* ---------------------------- 主循环 ---------------------------- */

  Game.prototype.update = function (realDt) {
    var dt = Math.min(0.05, realDt || 0.016);
    this.visualTime += dt;
    this.savePulse = Math.max(0, this.savePulse - dt);

    if (this.state === "boon") {
      this.boonTimer -= dt;
      this.fx.update(dt * 0.4);
      this.ultFx = Math.max(0, this.ultFx - dt);
      if (this.boonTimer <= 0) this.pickBoon(0);
      return;
    }

    if (this.state === "playing" && !this.paused && !this.modalOpen) {
      if (this.hitStop > 0) {
        this.hitStop = Math.max(0, this.hitStop - dt);
        this.fx.update(dt * 0.4);
        return;
      }
      var scaled = dt * this.speed;
      var steps = Math.max(1, Math.min(10, Math.round(scaled * 60)));
      for (var i = 0; i < steps; i++) {
        if (this.state !== "playing" || this.paused || this.modalOpen) break;
        this.simulate(1 / 60);
      }
    } else {
      this.fx.update(dt * 0.5);
      this.updateAmbient(dt * 0.6);
    }
  };

  Game.prototype.simulate = function (dt) {
    this.updateAmbient(dt);
    this.updateTimers(dt);
    if (this.expedition) this.updateExpedition(dt);
    this.updateRoom(dt);
    this.updateHazards(dt);
    this.updateHeroes(dt);
    this.updateSearch(dt);
    this.updateMonsters(dt);
    this.updateZones(dt);
    this.updateProjectiles(dt);
    this.purgeDead(dt);
    this.fx.update(dt);
    this.ultFx = Math.max(0, this.ultFx - dt);
    if (this.saveTimer > C.saveInterval) {
      this.saveTimer = 0;
      this.saveNow();
    } else {
      this.saveTimer += dt;
    }
  };

  Game.prototype.updateAmbient = function (dt) {
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = U.rand(0.3, 0.8);
      var cam = this.expedition ? this.camX : 0;
      this.fx.embers(U.rand(cam + 90, cam + 1190), U.rand(520, 660), this.biome.mote, 1, 8, 22);
    }
  };

  Game.prototype.updateTimers = function (dt) {
    for (var i = this.timers.length - 1; i >= 0; i--) {
      var t = this.timers[i];
      t.t -= dt;
      if (t.t <= 0) {
        this.timers.splice(i, 1);
        try { t.fn(); } catch (err) { /* 单个定时效果失败不影响主循环 */ }
      }
    }
  };

  Game.prototype.after = function (delay, fn) {
    this.timers.push({ t: delay, fn: fn });
  };

  Game.prototype.updateRoom = function (dt) {
    if (this.roomIntro > 0) this.roomIntro = Math.max(0, this.roomIntro - dt);
    if (this.doorLock > 0) this.doorLock = Math.max(0, this.doorLock - dt);

    if (this.trial && this.room.fighting && this.trial.state === "active") {
      this.trial.left = Math.max(0, this.trial.left - dt);
      if (this.trial.left <= 0) this.trialFail();
    }

    var anyAlive = false;
    for (var am = 0; am < this.monsters.length; am++) {
      if (this.monsters[am].isAlive()) { anyAlive = true; break; }
    }
    if (this.room.fighting && !anyAlive) {
      this.clearTimer += dt;
      if (this.clearTimer >= C.room.clearDelay) {
        this.clearRoom();
        return;
      }
    }

    this.prompt = this.findInteractable();
    if (this.search && this.search.target) {
      var pct = Math.max(0, Math.min(100, Math.round((1 - this.search.t / this.search.max) * 100)));
      this.prompt = {
        kind: "search", x: this.search.target.x, y: this.search.target.y,
        label: "搜刮中 · " + pct + "%", target: this.search.target
      };
    }
  };

  Game.prototype.updateHeroes = function (dt) {
    var h = this.player;
    if (!h || h.downed) return;
    h.update(dt);
    this.updatePlayer(dt, h);
  };

  /* ---------------------------- 主角操控 ---------------------------- */

  Game.prototype.aimAngle = function () {
    var p = this.player;
    if (!p) return 0;
    var t = this.nearestMonster(p, this.expedition ? 760 : 1000);
    this.lockTarget = t || null;
    if (t) {
      return Math.atan2((t.y - t.def.size * 0.35) - (p.y - 42), t.x - p.x);
    }
    var k = this.input.keys || {};
    var dx = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    var dy = (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
    if (dx || dy) return Math.atan2(dy, dx);
    return p.facing < 0 ? Math.PI : 0;
  };

  Game.prototype.updatePlayer = function (dt, p) {
    var b = (this.expedition && this.activeBounds) ? this.activeBounds : C.player.bounds;
    var k = this.input.keys || {};

    if (this.search && (p.dashT > 0 || p.rollT > 0)) this.cancelSearch();

    if (p.dashT > 0) {
      p.dashT = Math.max(0, p.dashT - dt);
      p.x = U.clamp(p.x + p.dashDirX * p.dashSpeed * dt, b.left, b.right);
      p.y = U.clamp(p.y + p.dashDirY * p.dashSpeed * dt, b.top, b.bottom);
      p.vx = p.dashDirX * p.dashSpeed * 0.4;
      p.vy = p.dashDirY * p.dashSpeed * 0.4;
      p.rollTrail -= dt;
      if (p.rollTrail <= 0) {
        p.rollTrail = 0.04;
        var dashCol = p.dashKind === "shadow" ? "#6fd6a0" : p.def.accent;
        this.fx.embers(p.x - p.dashDirX * 16, p.y - 26 - U.rand(0, 18), dashCol, p.dashKind === "shadow" ? 2 : 1, 10, 16);
        if (p.dashKind === "shadow") {
          this.fx.burst(p.x, p.y - 34, "#2f6b52", 1, {
            glow: false, speedMin: 10, speedMax: 46,
            lifeMin: 0.3, lifeMax: 0.6, sizeMin: 2.4, sizeMax: 4.2
          });
        }
      }
      if (p.dashKind === "charge" && p.dashHits) {
        for (var dm = 0; dm < this.monsters.length; dm++) {
          var mm = this.monsters[dm];
          if (!mm.isAlive() || p.dashHits.indexOf(mm) >= 0) continue;
          if (U.dist(p.x, p.y - 26, mm.x, mm.y - 22) > p.dashRadius + mm.def.size * 0.34) continue;
          p.dashHits.push(mm);
          var dinfo = this.heroRawDamage(p.dashMult);
          this.damageMonster(mm, dinfo.dmg, { crit: dinfo.crit, source: p, execute: p.stats.execute });
          if (!mm.boss && p.dashKnock) mm.kbx += (mm.x >= p.x ? 1 : -1) * p.dashKnock;
          if (p.dashStun) {
            mm.stun = Math.max(mm.stun, p.dashStun);
            mm.windup = 0;
            mm.windupTarget = null;
          }
          this.fx.impact(mm.x, mm.y - 28, p.def.accent, 1.3);
          this.fx.ring(mm.x, mm.y - 20, "#ffd9a0", 38, 0.26, 2.2, { flat: true });
          this.fx.shakeScreen(2.2);
          G.Sound.play("hit");
        }
      }
      if (p.dashT <= 0) this.endDash(p);
    } else if (p.rollT > 0) {
      p.rollT = Math.max(0, p.rollT - dt);
      p.x = U.clamp(p.x + p.rollDirX * C.player.rollSpeed * dt, b.left, b.right);
      p.y = U.clamp(p.y + p.rollDirY * C.player.rollSpeed * 0.5 * dt, b.top, b.bottom);
      p.vx = p.rollDirX * 120;
      p.vy = p.rollDirY * 120;
      p.rollTrail -= dt;
      if (p.rollTrail <= 0) {
        p.rollTrail = 0.035;
        this.fx.embers(p.x, p.y - 26, p.def.accent, 1, 8, 10);
      }
      if (p.rollT <= 0) {
        this.fx.burst(p.x, p.y - 2, "#b9a58c", 6, {
          angle: Math.PI, spread: 1.1, speedMin: 20, speedMax: 90,
          lifeMin: 0.24, lifeMax: 0.5, sizeMin: 2, sizeMax: 4.4,
          gravity: 30, drag: 2.8, glow: false, lift: 12
        });
        this.fx.ring(p.x, p.y - 2, "#cbb89c", 24, 0.22, 1.6, { flat: true });
      }
    } else {
      var nx = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
      var ny = (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
      var len = Math.sqrt(nx * nx + ny * ny);
      if (len > 0 && this.search) this.cancelSearch();
      var speed = p.stats.moveSpeed || C.player.moveSpeed;
      var tvx = 0;
      var tvy = 0;
      if (len > 0) {
        tvx = nx / len * speed;
        tvy = ny / len * speed;
      }
      var slipping = this.hazardAt(p.x, p.y, "ice") ? true : false;
      if (slipping && len > 0) {
        tvx *= 1.06;
        tvy *= 1.06;
      }
      var accel = Math.min(1, (slipping ? 3.4 : 16) * dt);
      p.vx = U.lerp(p.vx, tvx, accel);
      p.vy = U.lerp(p.vy, tvy, accel);
      p.x = U.clamp(p.x + p.vx * dt, b.left, b.right);
      p.y = U.clamp(p.y + p.vy * dt, b.top, b.bottom);
    }

    if (!p.downed) {
      this.energy = Math.min(C.player.energyMax, this.energy + C.player.energyRegen * dt);
    }

    // 跑动脚步扬尘：与移动速度挂钩，不打断攻击动作
    var runSpd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (runSpd > 140 && p.dashT <= 0 && p.rollT <= 0) {
      p.stepT -= dt;
      if (p.stepT <= 0) {
        p.stepT = 0.23;
        this.fx.burst(p.x + U.rand(-5, 5), p.y - 1, "#b9a58c", 1, {
          angle: Math.PI, spread: 0.55, speedMin: 8, speedMax: 42,
          lifeMin: 0.24, lifeMax: 0.5, sizeMin: 1.6, sizeMax: 3.4,
          gravity: -6, drag: 3, glow: false, lift: 7
        });
      }
    } else {
      p.stepT = Math.min(p.stepT, 0.08);
    }

    var ang = this.aimAngle();
    this.aim = ang;
    p.aim = ang;
    if (p.atkAnim > 0) {
      // 出招期间锁朝向，避免挥到一半因目标移动而转身
      p.facing = Math.cos(p.atkAng || 0) >= 0 ? 1 : -1;
    } else {
      p.facing = Math.cos(ang) >= 0 ? 1 : -1;
    }
    p.flip = p.facing;

    if ((this.input.attackHeld || this.input.attackBtnHeld) && p.dashT <= 0) this.playerAttack();
  };

  Game.prototype.endDash = function (p) {
    p.dashT = 0;
    p.dashHits = null;
    if (p.dashKind === "charge") {
      var ca = Math.atan2(p.dashDirY, p.dashDirX);
      this.fx.slam(p.x, p.y - 4, 0, "#ffcf8a", 98, { life: 0.34 });
      this.fx.crack(p.x, p.y + 2, ca, "#ffb066", 122);
      this.fx.crack(p.x, p.y + 2, ca + U.rand(-0.9, 0.9), "#ffb066", 76);
      this.fx.ring(p.x, p.y - 6, "#ffd9a0", 108, 0.42, 3.4, { flat: true, fill: true });
      this.fx.ring(p.x, p.y - 6, "#ffb066", 58, 0.26, 2.2, { flat: true });
      this.fx.burst(p.x, p.y - 2, "#9c8a74", 16, {
        glow: false, speedMin: 60, speedMax: 220, lifeMin: 0.3, lifeMax: 0.6, gravity: 140
      });
      this.fx.shakeScreen(4.4);
      G.Sound.play("heavy");
    } else if (p.dashKind === "shadow") {
      this.fx.ring(p.x, p.y - 18, "#9fe8c0", 64, 0.4, 2.4, { flat: true });
      this.fx.burst(p.x, p.y - 28, "#6fd6a0", 10, {
        speedMin: 30, speedMax: 140, lifeMin: 0.25, lifeMax: 0.55, gravity: -40
      });
      G.Sound.play("shadow");
    }
    p.dashKind = "";
  };

  Game.prototype.heroRawDamage = function (mult) {
    var p = this.player;
    var atk = p.stats.atk * (1 + p.buffPct("atk"));
    var crit = Math.random() < Math.min(0.75, p.stats.crit);
    var dmg = atk * mult * (crit ? p.stats.critDmg : 1) * (1 + p.stats.dmgPct);
    return { dmg: dmg, crit: crit };
  };

  Game.prototype.attackFx = function (base, ang, idx) {
    var p = this.player;
    var color = base.color || p.def.accent;
    var style = base.style || "slash";
    var flip = Math.cos(ang) < 0;
    var ox = p.x;
    var oy = p.y - (style === "pierce" ? 88 : 66);
    var reach = base.reach || 140;
    var cosA = Math.cos(ang);
    var sinA = Math.sin(ang);
    var cx = ox + cosA * reach * 0.2;
    var cy = oy + sinA * reach * 0.1;
    var tipX = ox + cosA * reach;
    var tipY = oy + sinA * reach;

    if (style === "pierce") {
      this.fx.thrust(ox, oy, ang, color, reach * 1.05, 5 + idx * 1.4, { life: 0.17 });
      this.fx.thrust(ox, oy, ang, U.mix(color, "#ffffff", 0.65), reach * 0.9, 1.6, { life: 0.12 });
      this.fx.burst(tipX, tipY, color, 3 + idx * 2, {
        angle: ang, spread: 0.34, speedMin: 40, speedMax: 170,
        lifeMin: 0.12, lifeMax: 0.3, sizeMin: 1, sizeMax: 2.2,
        gravity: 60, shape: "spark"
      });
      if (idx === 2) {
        this.fx.ring(tipX, tipY, color, 26, 0.24, 2.4);
        this.fx.shakeScreen(1.2);
      }
    } else if (style === "slam") {
      var ix = p.x + cosA * reach * 0.62;
      var iy = p.y + sinA * reach * 0.34 - 4;
      this.fx.slam(ix, iy, ang, color, 92 + idx * 26, {
        life: 0.26 + idx * 0.05, width: 11 + idx * 3
      });
      this.fx.crack(ix, iy, ang, U.mix(color, "#ffe6b8", 0.35), 84 + idx * 38);
      this.fx.ring(ix, iy, color, reach * 0.52, 0.4, 4.2, { flat: true });
      this.fx.ring(ix, iy, "#ffe9c0", reach * 0.3, 0.2, 2.2, { flat: true });
      this.fx.burst(ix, iy, "#d8c4a4", 10 + idx * 5, {
        angle: ang, spread: 1.15, speedMin: 50, speedMax: 230,
        lifeMin: 0.32, lifeMax: 0.8, sizeMin: 2.4, sizeMax: 5.6,
        gravity: 170, drag: 2.2, glow: false
      });
      this.fx.embers(ix, iy - 8, color, 3 + idx, 24, 28);
      this.fx.shakeScreen(2.4 + idx * 0.9);
    } else if (style === "flurry") {
      var off = idx === 1 ? -1 : 1;
      var jabA = ang + 0.13 * off;
      var jabB = ang - 0.16 * off;
      var jx = ox + cosA * 10;
      var jy = oy + sinA * 5;
      this.fx.thrust(jx, jy, jabA, color, reach * 0.92, 4.4, { life: 0.12 });
      this.fx.thrust(ox, oy, jabB, U.mix(color, "#ffffff", 0.55), reach * 0.68, 2.4, { life: 0.1 });
      this.fx.burst(ox + cosA * reach * 0.8, oy + sinA * reach * 0.8, color, 3, {
        angle: ang, spread: 0.75, speedMin: 80, speedMax: 260,
        lifeMin: 0.1, lifeMax: 0.22, sizeMin: 1, sizeMax: 2,
        gravity: 100, shape: "spark"
      });
      if (idx === 2) this.fx.ring(cx, cy, color, reach * 0.42, 0.2, 2.2);
    } else {
      var tilt = idx === 1 ? -0.46 : idx === 2 ? 0 : 0.46;
      var span = idx === 2 ? 2.5 : 1.9;
      this.fx.slash(cx, cy, ang + tilt, color, 1, idx === 1 ? !flip : flip, {
        radius: reach * (idx === 2 ? 0.82 : 0.72),
        span: span, width: 5 + idx * 1.6, life: 0.2 + idx * 0.03
      });
      if (idx === 2) {
        this.fx.slash(cx, cy, ang, U.mix(color, "#ffffff", 0.55), 1, flip, {
          radius: reach * 0.62, span: 1.7, width: 2.4, life: 0.16
        });
        this.fx.ring(cx, cy, color, reach * 0.46, 0.26, 2.6);
      }
    }
    this.fx.embers(cx + cosA * reach * 0.3, cy + sinA * reach * 0.2, color, 2 + idx, 14, 24);
  };

  Game.prototype.playerAttack = function () {
    var p = this.player;
    if (!p || p.downed || this.state !== "playing" || this.paused || this.modalOpen) return false;
    if (p.attackCd > 0) return false;
    if (this.roomIntro > 0.15) return false;
    if (this.search) this.cancelSearch();
    var w = this.activeWeapon();
    if (!w) return false;
    var base = w.base;

    var haste = p.stats.haste + p.buffPct("haste") + p.buffPct("chill");
    if (haste < -0.5) haste = -0.5;
    var aspd = Math.max(0.35, base.aspd * p.stats.aspd * (1 + haste));
    var style = base.style || "slash";
    var timingKey = base.kind === "ranged" ? (base.id === "bow" ? "bow" : "staff") : style;
    var timing = (G.ATTACK_TIMING && G.ATTACK_TIMING[timingKey]) || { dur: 0.32, wind: 0.32 };
    p.attackCd = 1 / aspd;
    var animDur = timing.dur;
    if (animDur > p.attackCd - 0.02) animDur = Math.max(0.2, p.attackCd - 0.02);
    p.atkAnim = animDur;
    p.atkAnimMax = animDur;

    var idx = p.comboTimer > 0 ? (p.comboStep % 3) : 0;
    p.swingSide = idx;
    var combo = (base.combo && base.combo[idx]) || 1;
    p.comboStep = (idx + 1) % 3;
    p.comboTimer = C.player.comboWindow;

    var ang = this.aimAngle();
    this.aim = ang;
    p.atkAng = ang;
    p.facing = Math.cos(ang) >= 0 ? 1 : -1;
    p.flip = p.facing;

    // 伤害在武器真正扫到的帧结算，而不是按键瞬间
    var strikeDelay = animDur * timing.hit;
    var self = this;
    if (base.kind === "ranged") {
      this.after(strikeDelay, function () {
        if (self.state !== "playing" || self.paused || self.modalOpen) return;
        if (!self.player || self.player.downed) return;
        self.fireWeapon(base, w, ang, combo, idx);
      });
      return true;
    }

    this.after(strikeDelay, function () {
      self.resolveHeroStrike(ang, w, base, idx, combo);
    });
    return true;
  };

  Game.prototype.resolveHeroStrike = function (ang, w, base, idx, combo) {
    var p = this.player;
    if (!p || p.downed || this.state !== "playing" || this.paused || this.modalOpen) return;
    var style = base.style || "slash";
    var color = base.color || p.def.accent;
    this.attackFx(base, ang, idx);
    var hits = 0;
    var jy = p.y - 42;
    var cosA = Math.cos(ang);
    var sinA = Math.sin(ang);
    var swing = style === "slash" ? (idx === 1 ? -0.32 : idx === 2 ? 0 : 0.32) : 0;
    var slamX = p.x + cosA * base.reach * 0.62;
    var slamY = p.y + sinA * base.reach * 0.34 - 4;

    for (var i = 0; i < this.monsters.length; i++) {
      var m = this.monsters[i];
      if (!m.isAlive()) continue;
      var dx = m.x - p.x;
      var dy = (m.y - m.def.size * 0.32) - jy;
      var d = Math.sqrt(dx * dx + dy * dy);
      var a = Math.atan2(dy, dx);
      var diff = a - ang;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      var jabs = 1;
      var hit = false;
      if (style === "pierce") {
        var along = dx * cosA + dy * sinA;
        var perp = -dx * sinA + dy * cosA;
        hit = along > -m.def.size * 0.35 && along < base.reach + m.def.size * 0.5 &&
              Math.abs(perp) < (base.hitWidth || 26) + m.def.size * 0.32;
      } else if (style === "slam") {
        var gx = m.x - slamX;
        var gy = m.y - slamY;
        hit = Math.sqrt(gx * gx + gy * gy) < base.reach * 0.4 + m.def.size * 0.5;
        if (!hit && d < base.reach * 0.55 + m.def.size * 0.5 && Math.abs(diff) < 0.85) hit = true;
      } else if (style === "flurry") {
        jabs = idx === 2 ? 3 : 2;
        hit = d < base.reach + m.def.size * 0.5 && Math.abs(diff) < base.arc;
      } else {
        hit = d < base.reach + m.def.size * 0.5 && Math.abs(diff - swing) < base.arc;
      }
      if (!hit) continue;

      for (var j = 0; j < jabs; j++) {
        var info = this.heroRawDamage(w.dmgMul * combo / jabs);
        this.damageMonster(m, info.dmg, { crit: info.crit, source: p, execute: p.stats.execute });
        if (j === 0) this.energy = Math.min(C.player.energyMax, this.energy + C.player.energyPerHit);
        var ha = ang + (jabs > 1 ? (j - (jabs - 1) / 2) * 0.16 : 0);
        var hy = m.y - m.def.size * 0.42;
        var power = (info.crit ? 1.45 : 1) * (idx === 2 ? 1.35 : 1) / Math.sqrt(jabs);
        this.fx.hitSpark(m.x, hy, ha, color, power);
      }
      if (base.knock) m.kbx = (m.x >= p.x ? 1 : -1) * base.knock;
      if (idx === 2) m.stun = Math.max(m.stun, 0.2);
      if (idx === 2) this.fx.ring(m.x, m.y - m.def.size * 0.42, color, 34, 0.28, 2.6);
      hits++;
    }

    var lunge = base.lunge != null ? base.lunge : 8;
    var lb = (this.expedition && this.activeBounds) ? this.activeBounds : C.player.bounds;
    p.x = U.clamp(p.x + cosA * lunge, lb.left, lb.right);
    p.y = U.clamp(p.y + sinA * lunge * 0.5, lb.top, lb.bottom);
    this.fx.burst(p.x - cosA * 6, p.y - 1, "#b9a58c", style === "slam" ? 7 : 4, {
      angle: -cosA * 0.6, spread: 0.7, speedMin: 18, speedMax: 90,
      lifeMin: 0.2, lifeMax: 0.45, sizeMin: 2, sizeMax: 4.6,
      gravity: 90, drag: 2.6, glow: false, lift: 8
    });
    if (hits) {
      p.recoilT = 0.14;
      this.fx.kick(2.2 + idx * 1.1, ang);
    }
    if (base.shake && hits) this.fx.shakeScreen(base.shake);
    if (idx === 2 && hits) this.fx.shakeScreen(1.6);
    var swingSfx = style === "slam" ? "heavy" : (style === "pierce" || style === "flurry") ? "stab" : "melee";
    G.Sound.play(hits ? swingSfx : "melee");

    if (hits && this.mods && this.mods.twin > 0 && Math.random() < this.mods.twin) {
      var info2 = this.heroRawDamage(w.dmgMul * combo * 0.8);
      var t = this.nearestMonster(p, base.reach + 40);
      if (t) {
        this.damageMonster(t, info2.dmg, { crit: info2.crit, source: p, execute: p.stats.execute });
        this.fx.slash(t.x - 6, t.y - 38, U.rand(-0.3, 0.3), p.def.accent, 1, true);
      }
    }
  };

  Game.prototype.fireWeapon = function (base, w, ang, combo, idx) {
    var p = this.player;
    var proj = base.proj || { kind: "arrow", speed: 1000, size: 10, radius: 11, color: "#b8f5c8" };
    var info = this.heroRawDamage(w.dmgMul * combo);
    var pierce = base.id === "bow" && idx === 2 ? 1 : 0;
    // 出弹点对齐画面上的武器：法球从杖头晶石发出，箭从弓把前方发出
    var sx, sy;
    if ((base.id === "staff" || base.id === "frost_wand") && p._castTipBase === base.id && p._castTip) {
      sx = p._castTip[0];
      sy = p._castTip[1];
    } else if (base.id === "bow" && p._handBase === "bow" && p._handWorld) {
      sx = p._handWorld[0] + Math.cos(ang) * 16;
      sy = p._handWorld[1] + Math.sin(ang) * 8;
    } else {
      sx = p.x + Math.cos(ang) * 20;
      sy = p.y - 58 + Math.sin(ang) * 10;
    }
    var pp = this.spawnProjectileAt(sx, sy, ang, {
      kind: proj.kind,
      speed: proj.speed,
      size: proj.size,
      radius: proj.radius,
      color: proj.color || base.color,
      damage: info.dmg,
      crit: info.crit,
      pierce: pierce,
      splash: proj.splash || 0,
      chill: proj.chill || 0
    });
    if (pp && base.knock) pp.knock = base.knock;
    var pcol = proj.color || base.color;
    this.fx.muzzle(sx, sy, ang, pcol, proj.kind);
    if (proj.kind === "arrow") {
      this.fx.thrust(sx, sy, ang, pcol, 110, 2.4, { life: 0.1 });
    } else if (proj.kind === "fireball") {
      this.fx.embers(sx, sy, "#ffb066", 6, 10, 34);
      this.fx.shakeScreen(1.2);
    } else if (proj.kind === "ice") {
      this.fx.ring(sx, sy, "#bfefff", 30, 0.28, 2.2);
      this.fx.burst(sx, sy, "#eaffff", 6, {
        angle: ang, spread: 0.8, speedMin: 60, speedMax: 200,
        lifeMin: 0.2, lifeMax: 0.42, sizeMin: 1.6, sizeMax: 3,
        gravity: 120, shape: "shard"
      });
    }
    if (idx === 2) {
      this.fx.ring(sx, sy, pcol, 32, 0.3, 2.4);
      if (proj.kind === "fireball") this.fx.shakeScreen(1.6);
    }
    G.Sound.play(proj.kind === "fireball" ? "fire" : proj.kind === "ice" ? "ice" : "arrow");
  };

  Game.prototype.spawnProjectileAt = function (x, y, ang, opts) {
    var speed = opts.speed || 900;
    var p = new G.Projectile({
      x: x, y: y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      speed: speed,
      kind: opts.kind || "orb",
      team: "hero",
      damage: opts.damage || 0,
      source: this.player,
      color: opts.color || "#ffffff",
      size: opts.size || 10,
      radius: opts.radius || 12,
      pierce: opts.pierce || 0,
      splash: opts.splash || 0,
      chill: opts.chill || 0,
      life: opts.life || 2.4
    });
    p.crit = !!opts.crit;
    p.angle = ang;
    this.projectiles.push(p);
    return p;
  };

  Game.prototype.castSkill = function (index) {
    var p = this.player;
    if (!p || p.downed || this.state !== "playing" || this.paused || this.modalOpen) return false;
    var sk = p.skills[index || 0];
    if (!sk) return false;
    if (sk.cd > 0) {
      G.Sound.play("click");
      return false;
    }
    var def = sk.def;
    if (this.energy < def.energy) {
      if (this.visualTime - this.lastNoEnergy > 0.9) {
        this.lastNoEnergy = this.visualTime;
        G.Sound.play("click");
        if (G.UI) G.UI.toast("能量不足 · " + Math.round(def.energy) + " 点", "danger");
      }
      return false;
    }
    this.energy -= def.energy;
    sk.cd = def.cd;
    sk.flash = 0.4;
    p.atkAnim = Math.max(p.atkAnim, def.type === "meteor" ? 0.42 : 0.3);

    var ang = this.aimAngle();
    this.aim = ang;
    p.facing = Math.cos(ang) >= 0 ? 1 : -1;
    p.flip = p.facing;
    var power = p.stats.skillPower;

    if (def.type === "aoeNear") {
      var targets = this.monstersInRadius(p.x, p.y - 34, def.radius);
      var info = this.heroRawDamage(def.mult * power);
      for (var i = 0; i < targets.length; i++) {
        var m = targets[i];
        this.damageMonster(m, info.dmg, { crit: info.crit, source: p, execute: p.stats.execute });
        if (def.knock && !m.boss) m.kbx = (m.x >= p.x ? 1 : -1) * def.knock;
        if (def.stun) {
          m.stun = Math.max(m.stun, def.stun);
          m.windup = 0;
          m.windupTarget = null;
        }
      }
      this.fx.ring(p.x, p.y - 28, p.def.accent, def.radius, 0.45, 4, { flat: true, fill: true });
      this.fx.ring(p.x, p.y - 28, "#fff3d0", def.radius * 0.66, 0.3, 2.2, { flat: true });
      for (var s = 0; s < 8; s++) {
        this.fx.slash(p.x + U.rand(-54, 54), p.y - 34 + U.rand(-18, 18), U.rand(0, Math.PI * 2), p.def.color, 1.5, s % 2 === 0, { span: 1.5 });
      }
      for (var c = 0; c < 3; c++) {
        this.fx.crack(p.x, p.y - 4, U.rand(0, Math.PI * 2), "#ffcf8a", U.rand(54, 90));
      }
      this.fx.burst(p.x, p.y - 4, "#9c8a74", 10, {
        glow: false, speedMin: 60, speedMax: 200, lifeMin: 0.25, lifeMax: 0.5, gravity: 120
      });
      this.fx.shakeScreen(3.4);
      G.Sound.play("heavy");
    } else if (def.type === "pierce") {
      var info2 = this.heroRawDamage(def.mult * power);
      var count = def.count || 3;
      for (var k = 0; k < count; k++) {
        var a = ang + (k - (count - 1) / 2) * (def.spread || 0.14);
        var pp = this.spawnProjectileAt(p.x + Math.cos(a) * 18, p.y - 42, a, {
          kind: "arrow", speed: def.speed || 1200, size: 11, radius: 13,
          color: "#c8ffd8", damage: info2.dmg, crit: info2.crit, pierce: 3, life: 1.6
        });
        if (pp) pp.skill = true;
      }
      this.fx.thrust(p.x, p.y - 42, ang, "#d8ffe8", 190, 4, { life: 0.16 });
      this.fx.ring(p.x + Math.cos(ang) * 28, p.y - 42 + Math.sin(ang) * 8, "#a8ffd0", 34, 0.24, 2);
      this.fx.burst(p.x + Math.cos(ang) * 22, p.y - 42, "#c8ffd8", 10, {
        angle: ang, spread: 0.3, speedMin: 60, speedMax: 230,
        lifeMin: 0.14, lifeMax: 0.34, sizeMin: 1, sizeMax: 2.4, gravity: 20, shape: "spark"
      });
      this.fx.flash("#a8ffd0", 0.05, 0.15);
      G.Sound.play("arrow");
    } else if (def.type === "nova") {
      var targets2 = this.monstersInRadius(p.x, p.y - 30, def.radius);
      var info3 = this.heroRawDamage(def.mult * power);
      for (var j = 0; j < targets2.length; j++) {
        targets2[j].freeze = Math.max(targets2[j].freeze, def.freeze || 1.5);
        this.damageMonster(targets2[j], info3.dmg, { crit: info3.crit, source: p, execute: p.stats.execute });
      }
      this.fx.ring(p.x, p.y - 10, "#8fd8ff", def.radius, 0.65, 5, { flat: true, fill: true });
      this.fx.ring(p.x, p.y - 10, "#e8fbff", def.radius * 0.72, 0.44, 2.2, { flat: true });
      this.fx.burst(p.x, p.y - 14, "#d8f6ff", 18, {
        speedMin: 80, speedMax: 280, lifeMin: 0.3, lifeMax: 0.72,
        sizeMin: 1.2, sizeMax: 2.6, gravity: 30, shape: "shard"
      });
      this.fx.flash("#bfefff", 0.08, 0.25);
      this.fx.shakeScreen(2.5);
      G.Sound.play("ice");
    } else if (def.type === "charge") {
      this.startCharge(p, def, ang);
    } else if (def.type === "guard") {
      var duration = def.duration || 5;
      p.addShield(p.maxHp * (def.shieldPct || 0.3), duration);
      p.addBuff("thorns", def.thorns || 0.5, duration);
      var hex = [];
      for (var h = 0; h <= 6; h++) {
        var ha = -Math.PI / 2 + h * Math.PI / 3;
        hex.push([p.x + Math.cos(ha) * 56, p.y - 42 + Math.sin(ha) * 70]);
      }
      this.fx.beams.push({ points: hex, color: "#ffd27a", life: 0.55, max: 0.55, width: 2.6 });
      this.fx.ring(p.x, p.y - 12, "#ffd27a", 92, 0.5, 3.6, { flat: true, fill: true });
      this.fx.ring(p.x, p.y - 42, "#ffe8b0", 54, 0.36, 2.4);
      this.fx.embers(p.x, p.y - 44, "#ffe0a0", 16, 40, 56);
      this.fx.burst(p.x, p.y - 8, "#d8b46e", 8, {
        glow: false, speedMin: 30, speedMax: 120, lifeMin: 0.3, lifeMax: 0.6, gravity: 80
      });
      this.fx.text(p.x, p.y - 112, "誓约", "#ffd27a", { size: 13, life: 0.9 });
      this.fx.shakeScreen(2);
      G.Sound.play("guard");
    } else if (def.type === "bladeStorm") {
      var count2 = def.count || 10;
      var step = Math.PI * 2 / count2;
      for (var bl = 0; bl < count2; bl++) {
        var ba = ang + bl * step + U.rand(-0.07, 0.07);
        var binfo = this.heroRawDamage(def.mult * power);
        var bp = this.spawnProjectileAt(p.x + Math.cos(ba) * 26, p.y - 34 + Math.sin(ba) * 16, ba, {
          kind: "wind", speed: def.speed || 640, size: 13, radius: def.radius || 15,
          color: "#9fe8c0", damage: binfo.dmg, crit: binfo.crit, pierce: 1, life: 0.95
        });
        if (bp) bp.skill = true;
      }
      this.fx.ring(p.x, p.y - 30, "#9fe8c0", 80, 0.36, 2.8);
      for (var w = 0; w < 6; w++) {
        this.fx.slash(p.x, p.y - 34, U.rand(0, Math.PI * 2), "#d8ffcf", 1.05, w % 2 === 0, { life: 0.2, span: 1.15 });
      }
      this.fx.burst(p.x, p.y - 30, "#c8ffd8", 12, {
        speedMin: 40, speedMax: 200, lifeMin: 0.2, lifeMax: 0.5, gravity: 40
      });
      this.fx.shakeScreen(2);
      G.Sound.play("wind");
    } else if (def.type === "shadowStep") {
      p.rollT = 0;
      p.dashKind = "shadow";
      p.dashT = def.dashTime || 0.18;
      p.dashSpeed = (def.distance || 210) / p.dashT;
      p.dashDirX = -Math.cos(ang);
      p.dashDirY = -Math.sin(ang) * 0.55;
      p.dashHits = null;
      p.dashMult = 0;
      p.invuln = Math.max(p.invuln, 0.42);
      p.addBuff("haste", def.haste || 0.35, def.duration || 4);
      this.fx.ring(p.x, p.y - 20, "#9fe8c0", 58, 0.35, 2.2, { flat: true });
      this.fx.burst(p.x, p.y - 26, "#6fd6a0", 14, {
        speedMin: 30, speedMax: 130, lifeMin: 0.2, lifeMax: 0.45, gravity: -20
      });
      this.fx.text(p.x, p.y - 100, "逐影", "#9fe8c0", { size: 12, life: 0.8 });
      G.Sound.play("shadow");
    } else if (def.type === "meteor") {
      this.castMeteor(p, def, ang);
    } else if (def.type === "vortex") {
      var range = 260;
      var target = this.lockTarget && this.lockTarget.isAlive() ? this.lockTarget : null;
      var vx, vy;
      if (target && U.dist(p.x, p.y, target.x, target.y) < range) {
        vx = target.x;
        vy = target.y - 8;
      } else {
        vx = p.x + Math.cos(ang) * 170;
        vy = p.y - 18 + Math.sin(ang) * 94;
      }
      vx = U.clamp(vx, this.expedition ? 60 : 120, this.expedition ? this.world.width - 60 : 1160);
      vy = U.clamp(vy, 500, 650);
      var vdur = def.duration || 1.3;
      this.zones.push({
        x: vx, y: vy, radius: def.radius || 170, color: "#b58cff",
        life: vdur, max: vdur, tick: 0.08, interval: def.interval || 0.2,
        mult: def.mult * power, pull: def.pull || 140, source: p
      });
      this.fx.zone(vx, vy, def.radius || 170, "#b58cff", vdur);
      this.fx.ring(vx, vy, "#d8c0ff", 42, 0.4, 3, { flat: true });
      this.fx.burst(vx, vy - 10, "#c9a6ff", 16, {
        speedMin: 20, speedMax: 120, lifeMin: 0.3, lifeMax: 0.7, gravity: -30
      });
      this.fx.shakeScreen(2.4);
      G.Sound.play("void");
    }
    return true;
  };

  Game.prototype.castClassSkill = function () {
    return this.castSkill(0);
  };

  Game.prototype.startCharge = function (p, def, ang) {
    p.rollT = 0;
    p.dashKind = "charge";
    p.dashT = def.dashTime || 0.2;
    p.dashSpeed = (def.distance || 240) / p.dashT;
    p.dashDirX = Math.cos(ang);
    p.dashDirY = Math.sin(ang) * 0.55;
    p.dashHits = [];
    p.dashMult = def.mult * p.stats.skillPower;
    p.dashKnock = def.knock || 240;
    p.dashStun = def.stun || 0;
    p.dashRadius = def.radius || 70;
    p.invuln = Math.max(p.invuln, p.dashT + 0.06);
    this.fx.thrust(p.x, p.y - 52, ang, "#ffd9a0", 220, 12, { life: 0.2 });
    this.fx.ring(p.x, p.y - 2, "#ffcf8a", 54, 0.3, 3, { flat: true });
    this.fx.burst(p.x, p.y - 2, "#a69078", 12, {
      glow: false, speedMin: 40, speedMax: 150, lifeMin: 0.25, lifeMax: 0.5, gravity: 60
    });
    this.fx.shakeScreen(2.6);
    G.Sound.play("charge");
  };

  Game.prototype.castMeteor = function (p, def, ang) {
    var self = this;
    var range = def.range || 300;
    var target = this.lockTarget && this.lockTarget.isAlive() ? this.lockTarget : null;
    var tx, ty;
    if (target && U.dist(p.x, p.y, target.x, target.y) <= range + 80) {
      tx = target.x;
      ty = target.y - 10;
    } else {
      tx = p.x + Math.cos(ang) * range;
      ty = p.y - 18 + Math.sin(ang) * range * 0.55;
    }
    tx = U.clamp(tx, this.expedition ? 60 : 120, this.expedition ? this.world.width - 60 : 1160);
    ty = U.clamp(ty, 500, 650);
    this.fx.telegraph(tx, ty, def.radius * 0.9, 0.32);
    this.fx.ring(tx, ty, "#ff9a4d", def.radius * 0.9, 0.3, 2.6, { flat: true });
    this.fx.zone(tx, ty, def.radius * 0.9, "#ff9a4d", 0.34);
    this.fx.embers(tx, ty - 16, "#ffb066", 8, 30, 60);
    G.Sound.play("fire");
    this.after(0.32, function () {
      if (self.state !== "playing") return;
      var targets = self.monstersInRadius(tx, ty, def.radius);
      var info = self.heroRawDamage(def.mult * p.stats.skillPower);
      for (var i = 0; i < targets.length; i++) {
        var m = targets[i];
        self.damageMonster(m, info.dmg, { crit: info.crit, source: p, execute: p.stats.execute });
        if (m.isAlive() && def.burn) {
          m.burn = Math.max(m.burn, def.burn);
          m.burnDps = Math.max(m.burnDps || 0, p.stats.atk * 0.55 * p.stats.skillPower);
        }
      }
      self.fx.thrust(tx, ty, -Math.PI / 2, "#ffb066", 340, 17, { life: 0.17 });
      self.fx.slam(tx, ty, 0, "#ff9a4d", 150, { life: 0.42 });
      self.fx.ring(tx, ty, "#ffb066", def.radius, 0.5, 5, { flat: true, fill: true });
      self.fx.ring(tx, ty, "#ffe0a8", def.radius * 0.6, 0.34, 3, { flat: true });
      for (var c = 0; c < 4; c++) {
        self.fx.crack(tx, ty, U.rand(0, Math.PI * 2), "#ffb066", U.rand(80, 150));
      }
      self.fx.burst(tx, ty - 6, "#ffb066", 28, {
        speedMin: 90, speedMax: 380, lifeMin: 0.3, lifeMax: 0.8,
        sizeMin: 1.6, sizeMax: 4, gravity: 220, lift: 60
      });
      self.fx.embers(tx, ty - 20, "#ffcf8a", 26, 60, 110);
      self.fx.flash("#ffb064", 0.16, 0.3);
      self.fx.shakeScreen(7);
      G.Sound.play("meteor");
    });
  };

  Game.prototype.castRoll = function () {
    var p = this.player;
    if (!p || p.downed || this.state !== "playing" || this.paused || this.modalOpen) return false;
    if (p.rollCd > 0 || p.rollT > 0) return false;
    var k = this.input.keys || {};
    var dx = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    var dy = (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
    if (!dx && !dy) {
      dx = p.facing;
      dy = 0;
    }
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    p.rollDirX = dx / len;
    p.rollDirY = dy / len;
    p.rollT = C.player.rollTime;
    p.rollMax = C.player.rollTime;
    p.rollCd = C.player.rollCd;
    p.rollTrail = 0;
    p.invuln = Math.max(p.invuln, C.player.rollInvuln);
    this.fx.ring(p.x, p.y - 20, p.def.accent, 42, 0.35, 2, { flat: true });
    this.fx.burst(p.x, p.y - 30, p.def.accent, 8, { speedMin: 20, speedMax: 90, lifeMin: 0.2, lifeMax: 0.4 });
    G.Sound.play("arrow");
    return true;
  };

  Game.prototype.useFlask = function () {
    var p = this.player;
    if (!p || p.downed || this.state !== "playing" || this.paused || this.modalOpen) return false;
    if (this.flasks <= 0) {
      if (G.UI) G.UI.toast("药剂已用尽 · 在篝火处补充", "danger");
      G.Sound.play("click");
      return false;
    }
    if (p.hp >= p.maxHp - 1) {
      if (G.UI) G.UI.toast("生命已满", "");
      G.Sound.play("click");
      return false;
    }
    this.flasks--;
    var healed = p.heal(p.maxHp * C.player.flaskHeal, this, true);
    p.addShield(p.maxHp * 0.1, 4);
    this.fx.ring(p.x, p.y - 30, "#8fe6a0", 44, 0.6, 2.5, { fill: true });
    this.fx.text(p.x, p.y - 96, "+" + Math.round(healed), "#8fe6a0", { size: 14, life: 0.9 });
    G.Sound.play("heal");
    return true;
  };

  Game.prototype.swapWeapon = function () {
    if (this.state !== "playing" || this.paused || this.modalOpen) return false;
    if (this.weapons.length < 2) return false;
    this.weaponIndex = (this.weaponIndex + 1) % this.weapons.length;
    this.player.weapon = this.weapons[this.weaponIndex];
    var w = this.activeWeapon();
    if (G.UI) {
      G.UI.toast("切换 · " + w.name, "");
      G.UI.refreshGear(this);
    }
    G.Sound.play("click");
    return true;
  };

  /* ---------------------------- 交互 ---------------------------- */

  Game.prototype.findInteractable = function () {
    var p = this.player;
    if (!p) return null;
    var best = null;
    var bestD = C.room.interactRange;
    var i;
    for (i = 0; i < this.pickups.length; i++) {
      var pk = this.pickups[i];
      var d = U.dist(p.x, p.y - 20, pk.x, pk.y - 20);
      if (d < bestD) {
        bestD = d;
        best = { kind: "pickup", x: pk.x, y: pk.y, label: "拾取 · " + pk.weapon.name, target: pk };
      }
    }
    for (i = 0; i < this.objects.length; i++) {
      var o = this.objects[i];
      if (o.kind === "chest" && o.opened) continue;
      if (o.kind === "rest" && o.used) continue;
      if (o.kind === "altar" && o.used) continue;
      if (o.kind === "cursed" && o.opened) continue;
      if (o.kind === "cache" && o.opened) continue;
      if (o.kind === "bossgate" && o.started) continue;
      var d2 = U.dist(p.x, p.y - 20, o.x, o.y - 20);
      if (o.kind === "rift" || o.kind === "extract" || o.kind === "bossgate") {
        if (d2 > (o.kind === "bossgate" ? 185 : 145)) continue;
        d2 *= o.kind === "bossgate" ? 0.55 : 0.72;
      }
      if (d2 < bestD) {
        bestD = d2;
        var label = o.kind === "chest" ? "开启宝箱 · 一件未知武器"
          : o.kind === "rest" ? "休息 · 回复生命与药剂"
            : o.kind === "altar" ? "聆听祭坛"
              : o.kind === "cursed" ? "开启诅咒宝箱 · 生命代价"
                : o.kind === "cache" ? "搜刮 · 灰烬罐"
                  : o.kind === "extract" ? "撤离 · 带回战利品"
                    : o.kind === "bossgate" ? "迎战 · " + G.BOSSES[this.biome.boss].name
                      : o.kind === "rift" ? "踏入挑战裂隙 · " + G.ROOMS.types[o.type].name
                        : "交易";
        best = { kind: o.kind, x: o.x, y: o.y, label: label, target: o };
      }
    }
    if (!this.expedition && this.room.cleared && this.doorLock <= 0) {
      for (i = 0; i < this.doors.length; i++) {
        var door = this.doors[i];
        var dd = U.dist(p.x, p.y - 20, door.x, door.y);
        if (dd >= bestD) continue;
        bestD = dd;
        best = {
          kind: "door", x: door.x, y: door.y,
          label: door.type === "boss" ? "迎战 · " + G.BOSSES[this.biome.boss].name : "进入 · " + door.label,
          target: door
        };
      }
    }
    return best;
  };

  Game.prototype.interact = function () {
    if (this.state !== "playing" || this.paused || this.modalOpen) return false;
    var it = this.prompt || this.findInteractable();
    if (!it) return false;
    var p = this.player;

    if (it.kind === "pickup") {
      if (this.bagFull()) {
        if (G.UI) G.UI.toast("行囊已满 · 按 B 整理或分解装备", "danger");
        G.Sound.play("click");
        return false;
      }
      var w = it.target.weapon;
      this.bag.push(w);
      var n = this.pickups.indexOf(it.target);
      if (n >= 0) this.pickups.splice(n, 1);
      G.Sound.play("loot");
      if (G.UI) {
        G.UI.toast("收入行囊 · " + w.name + "（按 B 装备）", "gold");
        G.UI.loot(w, false, 0);
      }
      this.fx.ring(p.x, p.y - 34, w.color, 46, 0.55, 2);
      this.saveNow();
      return true;
    }

    if (it.kind === "cache") {
      if (this.search) return false;
      var cache = it.target;
      var dur;
      if (this.expedition) {
        dur = this.awakeNear(cache.x, cache.y, 420) ? 1.35 : this.worldBossActive ? 1.1 : 0.7;
      } else {
        dur = this.room.cleared ? 0.55 : 0.95;
      }
      this.search = { target: cache, t: dur, max: dur };
      this.fx.ring(cache.x, cache.y - 18, "#d8c090", 34, 0.5, 2, { flat: true });
      this.fx.embers(cache.x, cache.y - 26, "#b8a888", 4, 10, 26);
      G.Sound.play("search");
      return true;
    }

    if (it.kind === "extract") {
      if (this.expedition && this.awakeNear(it.target.x, it.target.y, 320)) {
        if (G.UI) G.UI.toast("追兵还在附近 · 先摆脱敌人再撤离", "danger");
        G.Sound.play("click");
        return false;
      }
      this.cancelSearch();
      G.Sound.play("click");
      if (G.UI) G.UI.openExtract(this);
      return true;
    }

    if (it.kind === "bossgate") {
      G.Sound.play("click");
      return this.startBossFight();
    }

    if (it.kind === "rift") {
      var rift = it.target;
      G.Sound.play("boss");
      this.enterRoom(rift.target.type, rift.target.depth);
      return true;
    }

    if (it.kind === "door") {
      var door = it.target;
      G.Sound.play("click");
      this.enterRoom(door.target.type, door.target.depth);
      return true;
    }

    if (it.kind === "chest") {
      var chest = it.target;
      chest.opened = true;
      var loot = this.rollWeapon(this.floor, 1);
      if (this.expedition) {
        this.spawnPickup(chest.x, chest.y - 14, loot);
      } else {
        this.spawnPickup(760, 552, loot);
        this.room.cleared = true;
        this.openDoors();
      }
      this.fx.flash("#ffd280", 0.08, 0.3);
      G.Sound.play("loot");
      if (G.UI) G.UI.toast("宝箱开启 · " + loot.name, "gold");
      this.saveNow();
      return true;
    }

    if (it.kind === "rest") {
      var fire = it.target;
      fire.used = true;
      var healed = p.heal(p.maxHp * 0.5, this, true);
      this.flasks = C.player.flasks;
      this.energy = C.player.energyMax;
      this.fx.ring(p.x, p.y - 26, "#ffb066", 64, 0.7, 3, { fill: true });
      this.fx.embers(p.x, p.y - 40, "#ffcf8a", 14, 24, 44);
      G.Sound.play("heal");
      if (G.UI) G.UI.toast("休整 · +" + Math.round(healed) + " 生命 · 药剂已补满", "gold");
      this.saveNow();
      return true;
    }

    if (it.kind === "shop") {
      if (G.UI) G.UI.openShop(this);
      G.Sound.play("click");
      return true;
    }

    if (it.kind === "altar") {
      if (G.UI) G.UI.openEvent(this);
      G.Sound.play("click");
      return true;
    }

    if (it.kind === "cursed") {
      var cursed = it.target;
      if (cursed.opened) return false;
      var guarded = this.expedition
        ? !!this.awakeNear(cursed.x, cursed.y, 360)
        : !this.room.cleared;
      if (guarded) {
        if (G.UI) G.UI.toast("先清空守卫，宝箱的锁才会松动", "danger");
        G.Sound.play("click");
        return false;
      }
      cursed.opened = true;
      var cost = Math.max(1, Math.round(p.maxHp * 0.15));
      p.hp = Math.max(1, p.hp - cost);
      this.fx.text(p.x, p.y - 80, "-" + cost, "#ff9a8a", { size: 12, life: 0.85 });
      this.fx.flash("#ff7a9a", 0.06, 0.25);
      var fm = this.floorMod || {};
      var cursedLoot = this.rollWeapon(this.floor, Math.min(3, 2 + (fm.loot || 0)));
      if (this.expedition) {
        this.spawnPickup(cursed.x, cursed.y - 14, cursedLoot);
      } else {
        this.spawnPickup(760, 552, cursedLoot);
        this.room.cleared = true;
        this.openDoors();
      }
      G.Sound.play("loot");
      if (G.UI) {
        G.UI.toast("诅咒宝箱 · 付出 " + cost + " 生命 · " + cursedLoot.name, "danger");
        G.UI.loot(cursedLoot, false, 0);
      }
      this.saveNow();
      return true;
    }
    return false;
  };

  Game.prototype.cancelSearch = function (reason) {
    if (!this.search) return false;
    this.search = null;
    if (reason && G.UI) G.UI.toast(reason, "danger");
    return true;
  };

  Game.prototype.updateSearch = function (dt) {
    var s = this.search;
    if (!s) return;
    if (!s.target || s.target.opened || this.state !== "playing") {
      this.search = null;
      return;
    }
    s.t -= dt;
    if (s.t > 0) return;
    this.search = null;
    s.target.opened = true;
    var gold = Math.round((G.EXTRACT.cacheGold + this.floor * 6 + this.room.depth * 4) * U.rand(0.8, 1.35));
    this.addGold(gold);
    this.fx.ring(s.target.x, s.target.y - 18, "#ffcf8a", 44, 0.55, 2.6, { flat: true });
    this.fx.embers(s.target.x, s.target.y - 24, "#ffcf8a", 12, 20, 44);
    this.fx.text(s.target.x, s.target.y - 64, "+" + U.fmt(gold), "#ffcf6e", { size: 13, life: 0.9 });
    var got = null;
    if (Math.random() < G.EXTRACT.cacheWeaponChance) {
      var w = this.rollWeapon(this.floor, 0);
      if (!this.bagFull()) {
        this.bag.push(w);
        got = w;
      } else {
        var value = this.salvageValue(w);
        this.addGold(value);
        if (G.UI) G.UI.toast("行囊已满 · " + w.name + " 自动分解 +" + U.fmt(value), "gold");
      }
    }
    G.Sound.play("loot");
    if (G.UI) {
      G.UI.toast(got ? "搜到 · " + got.name + " · 金币 +" + U.fmt(gold) : "搜刮 · 金币 +" + U.fmt(gold), "gold");
      if (got) G.UI.loot(got, false, 0);
    }
    this.saveNow();
  };

  Game.prototype.spawnPickup = function (x, y, weapon) {
    var maxX = this.expedition ? this.world.width - 140 : 1140;
    this.pickups.push({
      kind: "pickup",
      x: U.clamp(x, 140, maxX),
      y: U.clamp(y, C.groundTop + 60, C.groundBottom),
      weapon: weapon,
      seed: U.rand(0, 6)
    });
  };

  Game.prototype.rollShopStock = function () {
    this.shopStock = [
      { kind: "weapon", weapon: this.rollWeapon(this.floor, 1), price: 70 + 45 * this.floor, sold: false },
      { kind: "heal", price: 45 + 22 * this.floor, sold: false },
      { kind: "boon", price: 110 + 40 * this.floor, sold: false }
    ];
  };

  Game.prototype.buyShop = function (index) {
    var it = this.shopStock[index];
    if (!it || it.sold) return false;
    if (it.kind === "weapon" && this.bagFull()) {
      G.Sound.play("click");
      if (G.UI) G.UI.toast("行囊已满 · 先整理或分解装备", "danger");
      return false;
    }
    if (this.gold < it.price) {
      G.Sound.play("click");
      if (G.UI) G.UI.toast("金币不足", "danger");
      return false;
    }
    this.gold -= it.price;
    it.sold = true;

    if (it.kind === "weapon") {
      this.bag.push(it.weapon);
      if (G.UI) {
        G.UI.toast("购入 · " + it.weapon.name + "（已入行囊）", "gold");
        G.UI.loot(it.weapon, false, 0);
      }
      G.Sound.play("loot");
    } else if (it.kind === "heal") {
      this.player.heal(this.player.maxHp * 0.6, this, true);
      this.fx.ring(this.player.x, this.player.y - 30, "#8fe6a0", 46, 0.6, 2);
      if (G.UI) G.UI.toast("饮下热汤 · 回复 60% 生命", "");
      G.Sound.play("heal");
    } else if (it.kind === "boon") {
      if (G.UI) G.UI.closeShop();
      this.openBoon(false);
      return true;
    }
    this.saveNow();
    return true;
  };

  /* ---------------------------- 战斗 ---------------------------- */

  Game.prototype.updateZones = function (dt) {
    for (var i = this.zones.length - 1; i >= 0; i--) {
      var z = this.zones[i];
      z.life -= dt;
      z.tick -= dt;
      var targets = this.monstersInRadius(z.x, z.y, z.radius);
      for (var t = 0; t < targets.length; t++) {
        var m = targets[t];
        var dx = z.x - m.x;
        var dy = (z.y - 14) - (m.y - 18);
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var pull = z.pull * (m.boss ? 0.32 : 1) * dt;
        m.x = U.clamp(m.x + dx / len * pull, this.expedition ? 60 : 104, this.expedition ? this.world.width - 60 : 1176);
        m.y = U.clamp(m.y + dy / len * pull * 0.62, 500, 650);
        m.moving = true;
      }
      if (targets.length && z.tick <= 0) {
        z.tick += z.interval;
        var info = this.heroRawDamage(z.mult);
        for (var d = 0; d < targets.length; d++) {
          this.damageMonster(targets[d], info.dmg, {
            crit: info.crit, source: z.source,
            execute: z.source && z.source.stats ? z.source.stats.execute : 0
          });
          this.fx.burst(targets[d].x, targets[d].y - 26, "#c9a6ff", 2, {
            speedMin: 20, speedMax: 80, lifeMin: 0.2, lifeMax: 0.4, gravity: 20
          });
        }
        for (var q = 0; q < 3; q++) {
          var qa = U.rand(0, Math.PI * 2);
          var qr = z.radius * U.rand(0.68, 0.98);
          this.fx.burst(z.x + Math.cos(qa) * qr, z.y + Math.sin(qa) * qr * 0.3, "#d8c0ff", 1, {
            angle: qa + Math.PI, spread: 0.22,
            speedMin: 100, speedMax: 190, lifeMin: 0.26, lifeMax: 0.5,
            gravity: 0, drag: 0.2, sizeMin: 1, sizeMax: 2.1
          });
        }
      }
      if (z.life <= 0) {
        this.fx.ring(z.x, z.y, "#b58cff", z.radius, 0.4, 2.6, { flat: true });
        this.fx.burst(z.x, z.y - 16, "#b58cff", 12, {
          speedMin: 30, speedMax: 170, lifeMin: 0.3, lifeMax: 0.6, gravity: -40
        });
        this.zones.splice(i, 1);
      }
    }
  };

  Game.prototype.updateMonsters = function (dt) {
    if (this.roomIntro > 0.12) return;
    var ms = this.monsters;
    for (var i = 0; i < ms.length; i++) {
      ms[i].update(dt, this);
    }
    // 轻量分离：避免怪群在一条线上叠成一团
    for (var a = 0; a < ms.length; a++) {
      var ma = ms[a];
      if (!ma.isAlive() || ma.boss || ma.dormant || ma.returning) continue;
      for (var b = a + 1; b < ms.length; b++) {
        var mb = ms[b];
        if (!mb.isAlive() || mb.dormant) continue;
        var dx = mb.x - ma.x;
        var dy = (mb.y - ma.y) * 1.8;
        var minD = (ma.def.size + mb.def.size) * 0.52 + 16;
        var d2 = dx * dx + dy * dy;
        if (d2 < 0.01 || d2 > minD * minD) continue;
        var d = Math.sqrt(d2);
        var push = (minD - d) / d * 0.5;
        var wa = mb.boss ? 0.04 : mb.def.size / (ma.def.size + mb.def.size);
        var wb = 1 - wa;
        ma.x -= dx * push * wa;
        mb.x += dx * push * wb;
        ma.y -= dy * push * wa * 0.4;
        mb.y += dy * push * wb * 0.4;
      }
    }
    var minX = this.expedition ? 60 : 90;
    var maxX = this.expedition ? this.world.width - 60 : 1190;
    for (var c = 0; c < ms.length; c++) {
      var mc = ms[c];
      if (!mc.isAlive()) continue;
      mc.x = U.clamp(mc.x, minX, maxX);
      mc.y = U.clamp(mc.y, C.groundTop + 16, C.groundBottom - 2);
    }
  };

  Game.prototype.updateProjectiles = function (dt) {
    for (var i = this.projectiles.length - 1; i >= 0; i--) {
      var p = this.projectiles[i];
      if (!p.update(dt)) { this.projectiles.splice(i, 1); continue; }
      if (p.team === "fx") continue;

      if (p.team === "hero") {
        var hit = null;
        for (var k = 0; k < this.monsters.length; k++) {
          var m = this.monsters[k];
          if (!m.isAlive() || p.hitSet[m.uid]) continue;
          if (U.dist(p.x, p.y, m.x, m.y - 26) <= p.radius + m.def.size * 0.22) { hit = m; break; }
        }
        if (hit) {
          p.hitSet[hit.uid] = true;
          this.damageMonster(hit, p.damage, {
            crit: p.crit,
            source: p.source,
            execute: p.source && p.source.stats ? p.source.stats.execute : 0
          });
          this.energy = Math.min(C.player.energyMax, this.energy + 4);
          this.fx.impact(p.x, p.y, p.color, p.kind === "fireball" ? 1.4 : 0.7);
          if (p.splash > 0) {
            this.fx.ring(hit.x, hit.y - 20, "#ff9a52", p.splash, 0.4, 3, { flat: true, fill: true });
            this.fx.burst(hit.x, hit.y - 24, "#ffb15e", 12, { speedMin: 30, speedMax: 170, lifeMin: 0.25, lifeMax: 0.6 });
            var splashTargets = this.monstersInRadius(hit.x, hit.y, p.splash);
            for (var s = 0; s < splashTargets.length; s++) {
              if (splashTargets[s] === hit) continue;
              this.damageMonster(splashTargets[s], p.damage * 0.7, { crit: false, source: p.source });
            }
            G.Sound.play("fire");
          } else if (p.chill) {
            hit.freeze = Math.max(hit.freeze, 1.1);
            this.fx.burst(hit.x, hit.y - 26, "#bff2ff", 6, { speedMin: 20, speedMax: 90, lifeMin: 0.3, lifeMax: 0.6, shape: "shard" });
          } else if (p.crit) {
            G.Sound.play("crit");
          } else {
            G.Sound.play("hit");
          }
          if (p.pierce > 0) p.pierce--;
          else p.life = 0;
        }
      } else if (p.team === "enemy") {
        var hero = this.player;
        if (hero && !hero.downed && U.dist(p.x, p.y, hero.x, hero.y - 40) <= p.radius + 14) {
          this.damageHero(p.damage, p.source);
          if (p.chill) hero.addBuff("chill", -0.35, 1.8);
          this.fx.impact(p.x, p.y, p.color, 0.8);
          p.life = 0;
        }
      }

      if (p.life <= 0) this.projectiles.splice(i, 1);
    }
  };

  Game.prototype.monsterAttack = function (m, target) {
    m.atkAnim = 0.3;
    if (m.ranged) {
      // 枪口跟着抬手时锁定的朝向走，弹道从长枪/杖尖出来，而不是永远在身体左侧
      var faceDir = m.atkDir || (target.x >= m.x ? 1 : -1);
      var gun = m.def.size * 0.34 + (m.boss ? 10 : 4);
      var sx = m.x + faceDir * gun;
      var sy = m.y - 30;
      var dx = target.x - sx;
      var dy = (target.y - 36) - sy;
      var len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      var ang = Math.atan2(dy, dx);
      var speed = 430;
      var kind = "orb";
      if (m.def.id === "imp") kind = "fireball";
      if (m.def.id === "wraith" || m.def.id === "frostspider" || m.def.id === "frostqueen") kind = "ice";
      this.fx.muzzle(sx, sy, ang, m.def.palette.accent, kind);
      this.projectiles.push(new G.Projectile({
        x: sx, y: sy,
        vx: dx / len * speed, vy: dy / len * speed,
        speed: speed,
        kind: kind,
        team: "enemy",
        damage: m.atk * 0.92,
        source: m,
        target: target,
        color: m.def.palette.accent,
        size: m.boss ? 16 : 8,
        radius: m.boss ? 18 : 10,
        chill: m.chillHit ? 1 : 0,
        life: 3
      }));
      G.Sound.play(m.def.id === "imp" ? "fire" : "arrow");
    } else {
      var ang2 = Math.atan2(target.y - 40 - (m.y - 34), target.x - m.x);
      // 三道错位的短爪痕，比一刀弧光更像撕扯
      for (var c = 0; c < 3; c++) {
        this.fx.slash(target.x - 3 + c * 2, target.y - 56 + c * 10, ang2 + 0.5 - c * 0.09,
          "#ff8f78", 0.5, false, { span: 0.85, radius: 16 + c * 1.5, width: 2.2, life: 0.14 + c * 0.03 });
      }
      this.fx.hitSpark(target.x - 2, target.y - 44, ang2, "#ffb49a", m.boss ? 1.35 : 1);
      this.damageHero(m.atk, m);
      G.Sound.play("hit");
    }
  };

  Game.prototype.castQuake = function (m) {
    var self = this;
    var cx = this.player ? this.player.x : 640;
    var cy = this.player ? this.player.y - 10 : 556;
    this.fx.telegraph(cx, cy, 235, 0.8, "rgba(255,110,90,0.9)");
    this.fx.shakeScreen(2);
    this.after(0.8, function () {
      if (self.state !== "playing" || !m.isAlive()) return;
      self.fx.shakeScreen(9);
      self.fx.flash("#ff6a4a", 0.14, 0.4);
      self.fx.ring(cx, cy, "#ff7a5c", 260, 0.5, 5, { flat: true, fill: true });
      self.fx.burst(cx, cy, "#ff9a5c", 24, {
        speedMin: 60, speedMax: 260, lifeMin: 0.3, lifeMax: 0.8, gravity: 280, angle: -Math.PI / 2, spread: 1.4
      });
      if (self.player && !self.player.downed && U.dist(self.player.x, self.player.y, cx, cy) <= 260) {
        self.damageHero(m.atk * 0.78, m);
      }
      G.Sound.play("boss");
    });
  };

  Game.prototype.summonFor = function (m) {
    var id = m.def.summon || "swarm";
    for (var i = 0; i < 2; i++) {
      this.spawnMonster(id, {
        summoned: true,
        x: Math.max(720, m.x - 50 + i * 42),
        y: U.clamp(m.y + U.rand(-40, 40), C.groundTop + 8, C.groundBottom - 8)
      });
    }
    this.fx.ring(m.x, m.y - 20, "#9fe07a", 60, 0.6, 2);
    this.fx.embers(m.x, m.y - 30, "#9fe07a", 8, 22, 30);
  };

  Game.prototype.healAllies = function (m) {
    var best = null;
    for (var i = 0; i < this.monsters.length; i++) {
      var o = this.monsters[i];
      if (!o.isAlive() || o === m) continue;
      if (U.dist(m.x, m.y, o.x, o.y) > 300) continue;
      if (!best || o.hp / o.maxHp < best.hp / best.maxHp) best = o;
    }
    if (!best || best.hp >= best.maxHp - 1) return;
    var amount = best.maxHp * 0.12;
    best.hp = Math.min(best.maxHp, best.hp + amount);
    this.fx.text(best.x, best.y - 66, "+" + Math.round(amount), "#b6ff8f", { size: 11, life: 0.8 });
    this.fx.lightning([[m.x, m.y - 30], [best.x, best.y - 30]], "#c1ffb0", 0.3, 1.4);
    G.Sound.play("heal");
  };

  Game.prototype.onBossEnrage = function (m) {
    this.fx.flash("#ff6a4a", 0.12, 0.4);
    this.fx.ring(m.x, m.y - 20, "#ff6a4a", 120, 0.7, 4, { flat: true });
    G.Sound.play("boss");
    if (G.UI) G.UI.toast(m.name + " 狂暴了 · 攻击加速", "danger");
  };

  Game.prototype.bossPhaseTwo = function (m) {
    if (!m || m.phase2 || !m.isAlive()) return;
    m.phase2 = true;
    m.atk *= 1.14;
    m.speed *= 1.1;
    this.fx.flash("#ff5a3c", 0.14, 0.5);
    this.fx.ring(m.x, m.y - 24, "#ff7a5c", 190, 0.9, 5, { flat: true, fill: true });
    this.fx.shakeScreen(7);
    this.fx.embers(m.x, m.y - 30, "#ff9a5c", 18, 30, 80);
    var adds = 2;
    for (var i = 0; i < adds; i++) {
      var sx = this.expedition
        ? U.clamp(m.x - 70 + i * 80, 60, this.world.width - 60)
        : U.clamp(m.x - 70 + i * 80, 760, 1140);
      this.spawnMonster(U.pick(this.biome.pool), {
        summoned: true,
        x: sx,
        y: U.clamp(m.y + U.rand(-36, 36), C.groundTop + 10, C.groundBottom - 10)
      });
    }
    G.Sound.play("boss");
    if (G.UI) {
      G.UI.banner("PHASE II · " + m.name, m.def.title || "第二阶段", "攻击与移速提升，援军抵达");
      G.UI.toast(m.name + " 进入第二阶段", "danger");
    }
  };

  Game.prototype.pickMonsterTarget = function () {
    return this.player && !this.player.downed ? this.player : null;
  };

  Game.prototype.monstersInRadius = function (x, y, radius) {
    var out = [];
    for (var i = 0; i < this.monsters.length; i++) {
      var m = this.monsters[i];
      if (!m.isAlive()) continue;
      if (U.dist(x, y, m.x, m.y - 20) <= radius) out.push(m);
    }
    return out;
  };

  Game.prototype.nearestMonster = function (hero, range) {
    var best = null;
    var bestScore = Infinity;
    for (var i = 0; i < this.monsters.length; i++) {
      var m = this.monsters[i];
      if (!m.isAlive() || m.dormant) continue;
      var dx = Math.abs(m.x - hero.x);
      if (dx > range + m.def.size * 0.3) continue;
      var score = dx + Math.abs(m.y - hero.y) * 0.2;
      if (score < bestScore) { bestScore = score; best = m; }
    }
    return best;
  };

  /* ---------------------------- 伤害 ---------------------------- */

  Game.prototype.damageMonster = function (m, raw, opts) {
    if (!m || !m.isAlive()) return 0;
    opts = opts || {};
    if (m.camp && !m.camp.cleared) this.wakeCamp(m.camp);
    if (m.patrol && !m.patrol.active) { m.patrol.active = true; m.patrol.pauseT = 0; }
    var execute = opts.execute || 0;
    var mult = 1;
    if (m.hp / m.maxHp < 0.35) mult += execute;
    var dmg = raw * mult * (100 / (100 + m.defense)) * (1 - (m.armor || 0));
    dmg = Math.max(1, dmg);
    if (!opts.noFx && !opts.silent) {
      var scale = m.def.size / 48;
      this.fx.text(m.x, m.y - 58 * scale, Math.round(dmg), opts.crit ? "#ffd36e" : "#f2e4cc", {
        size: opts.crit ? 18 : 13, crit: opts.crit
      });
      if (opts.crit) this.fx.impact(m.x, m.y - 30, "#ffcf6e", 1.7);
      this.fx.burst(m.x, m.y - 30 * scale, opts.crit ? "#ffd98a" : "#ffe6c0", opts.crit ? 10 : 5, {
        speedMin: 40, speedMax: opts.crit ? 190 : 120,
        lifeMin: 0.12, lifeMax: 0.3,
        sizeMin: 1, sizeMax: opts.crit ? 3 : 2,
        gravity: 120, drag: 3, shape: "spark"
      });
      this.hitStop = Math.max(this.hitStop, opts.crit ? 0.07 : 0.032);
      // 受击后仰：方向由伤害来源决定，让“被打退”和“打你的人在哪”对得上
      m.hurtT = m.boss ? 0.12 : 0.22;
      m.hurtDir = (opts.source && opts.source.x != null) ? (m.x >= opts.source.x ? 1 : -1) : 1;
    }
    var died = m.applyDamage(dmg);
    if (!died && m.boss && !m.phase2 && m.hp / m.maxHp <= 0.55) this.bossPhaseTwo(m);
    if (opts.source && opts.source.stats && opts.source.stats.lifesteal > 0) {
      var heal = dmg * opts.source.stats.lifesteal;
      if (heal > 0.5) {
        opts.source.heal(heal, this, true);
        if (Math.random() < 0.25) this.fx.embers(opts.source.x, opts.source.y - 40, "#8fe6a0", 2, 12, 26);
      }
    }
    if (died) this.killMonster(m);
    return dmg;
  };

  Game.prototype.damageHero = function (raw, source) {
    var hero = this.player;
    if (!hero || hero.downed || hero.invuln > 0) return 0;
    var dmg = raw * (100 / (100 + hero.stats.def)) * (1 + hero.stats.dmgTaken);
    dmg = Math.max(3, dmg);
    var shieldBefore = hero.shield;
    var rest = hero.applyDamage(dmg);
    if (this.search) this.cancelSearch("搜刮被打断");
    if (shieldBefore > 0 && rest < dmg) {
      this.fx.text(hero.x, hero.y - 86, "格挡 " + Math.round(dmg - rest), "#9fd8ff", { size: 11, life: 0.7 });
    }
    this.fx.text(hero.x, hero.y - 74, "-" + Math.round(dmg), "#ff9a8a", { size: 11, life: 0.65 });
    this.fx.impact(hero.x, hero.y - 40, "#ff7a6a", 0.7);
    this.fx.shakeScreen(2.2);
    this.hitStop = Math.max(this.hitStop, 0.045);
    if (source && source.x != null) {
      this.fx.kick(3.2, Math.atan2(hero.y - source.y, hero.x - source.x));
    } else {
      this.fx.kick(2.4, Math.PI);
    }
    if (source && source.isAlive && source.isAlive()) {
      var thorns = hero.stats.thorns + hero.buffPct("thorns");
      if (thorns > 0) {
        this.damageMonster(source, hero.stats.atk * thorns, { silent: true });
        this.fx.ring(hero.x, hero.y - 44, "#ffd27a", 34, 0.26, 2.2);
        this.fx.burst(source.x, source.y - 26, "#ffd27a", 4, {
          speedMin: 30, speedMax: 110, lifeMin: 0.15, lifeMax: 0.3, gravity: 60
        });
      }
    }
    if (hero.downed) {
      this.fx.burst(hero.x, hero.y - 30, "#ff7a6a", 14, { speedMin: 40, speedMax: 150, lifeMin: 0.4, lifeMax: 0.9 });
      this.fx.flash("#ff5a4a", 0.08, 0.25);
      G.Sound.play("death");
      this.checkDefeat();
    } else {
      G.Sound.play("hit");
    }
    return dmg;
  };

  Game.prototype.checkDefeat = function () {
    var hero = this.player;
    if (!hero || !hero.downed) return;
    if (this.mods && this.mods.undying && !this.undyingUsed) {
      this.undyingUsed = true;
      hero.revive();
      hero.hp = Math.round(hero.maxHp * 0.45);
      this.fx.ring(hero.x, hero.y - 30, "#ffe0a0", 80, 0.9, 3);
      this.fx.flash("#ffe0a0", 0.2, 0.7);
      G.Sound.play("revive");
      if (G.UI) G.UI.toast("不灭 · 以 45% 生命复活", "gold");
      return;
    }
    if (this.wardCharges > 0) {
      this.wardCharges--;
      hero.revive();
      hero.hp = Math.round(hero.maxHp * 0.45);
      this.fx.ring(hero.x, hero.y - 30, "#7fd6cc", 80, 0.9, 3);
      this.fx.flash("#7fd6cc", 0.2, 0.7);
      G.Sound.play("revive");
      if (G.UI) G.UI.toast("护心符 · 以 45% 生命复活", "gold");
      return;
    }
    this.defeat();
  };

  Game.prototype.defeat = function () {
    if (this.state === "gameover") return;
    this.state = "gameover";
    this.paused = false;
    this.search = null;
    this.pendingFloor = false;
    var haul = this.haulValue();
    var mul = this.riskMultiplier();
    var extract = this.extractSouls();
    var base = Math.max(3, this.floor * 4 + this.room.depth + Math.floor(this.level / 3) + this.bossKills * 3);
    var recovered = Math.round(extract * G.EXTRACT.deathRate);
    var gained = base + recovered;
    this.meta.souls += gained;
    this.meta.highest = Math.max(this.meta.highest, this.floor);
    this.savedRun = null;
    this.saveNow();
    G.Sound.play("death");
    this.fx.flash("#ff5a4a", 0.2, 1.2);
    if (G.UI) {
      G.UI.showGameOver(this, {
        floor: this.floor,
        depth: this.room.depth,
        level: this.level,
        kills: this.kills,
        souls: gained,
        haul: haul,
        mul: mul,
        extract: extract,
        recovered: recovered,
        base: base,
        deathRate: G.EXTRACT.deathRate
      });
    }
  };

  Game.prototype.extractRun = function () {
    if (this.state !== "playing") return false;
    var souls = this.extractSouls();
    var stats = {
      floor: this.floor,
      depth: this.room.depth,
      level: this.level,
      kills: this.kills,
      clearedRooms: this.clearedRooms,
      gold: Math.floor(this.gold),
      bagValue: this.bagValue(),
      haul: this.haulValue(),
      mul: this.riskMultiplier(),
      souls: souls,
      total: this.meta.souls + souls
    };
    this.meta.souls += souls;
    this.meta.highest = Math.max(this.meta.highest, this.floor);
    this.state = "gameover";
    this.paused = false;
    this.search = null;
    this.pendingFloor = false;
    this.savedRun = null;
    this.saveNow();
    G.Sound.play("extract");
    if (this.player) {
      this.fx.flash("#ffe0a0", 0.2, 0.9);
      this.fx.ring(this.player.x, this.player.y - 30, "#ffe0a0", 96, 1.1, 3);
      this.fx.embers(this.player.x, this.player.y - 40, "#ffcf8a", 22, 30, 80);
    }
    if (G.UI) G.UI.showExtractResult(this, stats);
    return true;
  };

  /* ---------------------------- 击杀成长 ---------------------------- */

  Game.prototype.killMonster = function (m) {
    if (m.dead) return;
    m.dead = true;
    // 尸体留在场上倒下去：从受击方向的反向倒地，播完再移除
    m.deathMax = m.boss ? 1.1 : 0.55;
    m.deathT = m.deathMax;
    m.deathDir = m.hurtDir || 1;
    m.windup = 0;
    m.windupTarget = null;
    m.lungeT = 0;
    this.kills++;
    if (m.boss) this.bossKills++;
    var power = this.powerFor(m.powerDepth != null ? m.powerDepth : this.room.depth);
    var fm = this.floorMod || {};
    var goldMul = (1 + (this.mods ? this.mods.goldPct : 0)) * (1 + (fm.goldPct || 0));
    var gold = m.gold * (1 + C.scale.gold * (power - 1)) *
      (m.elite ? 2.4 : 1) * (m.boss ? 6 : 1) * (m.summoned ? 0.25 : 1) * goldMul;
    var xp = m.xp * (1 + C.scale.xp * (power - 1)) *
      (m.elite ? 2.6 : 1) * (m.boss ? 6 : 1) * (m.summoned ? 0.35 : 1) * (1 + (fm.xpPct || 0));
    this.addGold(gold);
    this.addXp(xp);
    this.energy = Math.min(C.player.energyMax, this.energy + C.player.energyPerKill);

    var ultGain = (m.boss ? C.ultGain.boss : m.elite ? C.ultGain.elite : C.ultGain.normal) *
      (this.mods ? this.mods.ultGain : 1) * (m.summoned ? 0.3 : 1);
    this.ult = Math.min(C.ultMax, this.ult + ultGain);
    if (this.ult >= C.ultMax && !this.ultReadyShown) {
      this.ultReadyShown = true;
      if (G.UI) G.UI.toast("龙焰已就绪 · V 释放", "gold");
    }

    var pal = m.def.palette;
    var scale = m.def.size / 48;
    this.fx.burst(m.x, m.y - 22 * scale, pal.body, m.boss ? 34 : 12, {
      speedMin: 30, speedMax: m.boss ? 280 : 140,
      lifeMin: 0.3, lifeMax: m.boss ? 1.1 : 0.7
    });
    this.fx.embers(m.x, m.y - 20, pal.accent, m.boss ? 24 : 5, 20, 40);
    this.fx.burst(m.x, m.y - 3, "#bfae94", m.boss ? 14 : 7, {
      angle: Math.PI, spread: 2.6, speedMin: 20, speedMax: m.boss ? 130 : 70,
      lifeMin: 0.3, lifeMax: 0.7, sizeMin: 2, sizeMax: 4.4, gravity: -12, drag: 2.4
    });
    if (!m.boss) {
      this.fx.ring(m.x, m.y - 18, pal.accent, m.elite ? 70 : 34, m.elite ? 0.45 : 0.26, m.elite ? 2.4 : 1.4, { flat: true });
    }
    this.hitStop = Math.max(this.hitStop, m.boss ? 0.12 : m.elite ? 0.08 : 0.045);
    if (m.elite) this.fx.shakeScreen(3);
    if (m.elite || m.boss) {
      this.fx.ring(m.x, m.y - 20, m.boss ? "#ff7a5c" : "#ffca6a", m.boss ? 150 : 80, 0.8, 3, { flat: true });
      this.fx.text(m.x, m.y - 90 * scale, "+" + Math.round(gold), "#ffcf6e", { size: 14, life: 1 });
    }
    if (m.boss) {
      this.fx.flash("#ffca6a", 0.16, 0.7);
      this.fx.shakeScreen(7);
      G.Sound.play("boss");
    } else {
      G.Sound.play("death");
    }

    var chance = m.boss ? 1 : m.elite ? 0.45 : 0.035;
    if (Math.random() < chance) {
      var minRarity = m.boss ? 2 : m.elite ? 1 : 0;
      var w = this.rollWeapon(this.floor, minRarity);
      this.spawnPickup(m.x + U.rand(-24, 24), m.y - 16, w);
    }

    if (m.hunter) {
      this.heat = Math.max(0, this.heat - 42);
      this.hunterCd = 10;
      this.heatHunter = null;
      var hw = this.rollWeapon(this.floor, 1);
      this.spawnPickup(m.x, m.y - 14, hw);
      if (G.UI) G.UI.toast("追猎者倒下 · 热度消退 · " + hw.name, "gold");
    } else if (!m.boss && !m.summoned) {
      this.heat = Math.min(C.world.heatMax, this.heat + (m.elite ? C.world.heatElite : C.world.heatKill));
    }
  };

  Game.prototype.addGold = function (amount) {
    this.gold += Math.max(0, Math.round(amount));
  };

  Game.prototype.addXp = function (amount) {
    this.xp += amount;
    var leveled = false;
    var guard = 0;
    while (this.xp >= this.xpNeed && guard < 40) {
      this.xp -= this.xpNeed;
      this.level++;
      this.xpNeed = this.xpNeedFor(this.level);
      leveled = true;
      guard++;
    }
    if (leveled) {
      this.recomputeStats(true);
      var p = this.player;
      if (p) {
        p.heal(p.maxHp * 0.25, null, true);
        this.fx.ring(p.x, p.y - 34, "#ffe0a0", 70, 0.8, 2.4);
        this.fx.embers(p.x, p.y - 46, "#ffe0a0", 10, 16, 38);
      }
      this.fx.flash("#ffe0a0", 0.08, 0.35);
      G.Sound.play("level");
      if (G.UI) G.UI.toast("升至 Lv." + this.level, "gold");
    }
  };

  Game.prototype.campCost = function (campDef) {
    var lv = Math.max(0, Math.floor(Number(this.meta.camp[campDef.id]) || 0));
    return Math.floor(4 + lv * 4);
  };

  Game.prototype.buyCamp = function (id) {
    var def = null;
    for (var i = 0; i < G.CAMP.length; i++) {
      if (G.CAMP[i].id === id) { def = G.CAMP[i]; break; }
    }
    if (!def) return false;
    var cost = this.campCost(def);
    if (this.meta.souls < cost) {
      G.Sound.play("click");
      return false;
    }
    this.meta.souls -= cost;
    this.meta.camp[id] = Math.max(0, Math.floor(Number(this.meta.camp[id]) || 0)) + 1;
    this.recomputeStats(true);
    G.Sound.play("level");
    this.saveNow();
    if (G.UI) {
      G.UI.toast("营地强化 · " + def.name + " Lv." + this.meta.camp[id], "gold");
      G.UI.refreshCamp(this);
    }
    return true;
  };

  /* ---------------------------- 营地设施 ---------------------------- */

  Game.prototype.heirloomWeapon = function () {
    var list = this.meta.forged || [];
    var idx = this.meta.heirloom;
    var entry = idx >= 0 && idx < list.length ? list[idx] : null;
    if (!entry) return null;
    var weapon = this.makeWeapon(entry.baseId, entry.rarity, entry.tier);
    if (entry.name) weapon.name = entry.name;
    weapon.heirloom = true;
    return weapon;
  };

  Game.prototype.forgeCost = function () {
    return G.FORGE.baseCost + G.FORGE.costStep * (this.meta.forged ? this.meta.forged.length : 0);
  };

  Game.prototype.forgeOdds = function () {
    var list = forgeWeights(this.meta.highest);
    var total = 0;
    var i;
    for (i = 0; i < list.length; i++) total += list[i].w;
    var out = [];
    for (i = 0; i < list.length; i++) {
      var def = this.rarityDef(list[i].key);
      out.push({
        key: list[i].key,
        name: def.name,
        color: def.color,
        pct: Math.round(list[i].w / total * 100)
      });
    }
    return out;
  };

  Game.prototype.forgeWeapon = function () {
    var forged = this.meta.forged || (this.meta.forged = []);
    if (forged.length >= G.FORGE.slots) {
      return { ok: false, reason: "炉位已满 · 先熔回一件传家宝" };
    }
    var cost = this.forgeCost();
    if (this.meta.souls < cost) {
      return { ok: false, reason: "龙魂不足 · 需要 " + U.fmt(cost) };
    }
    var baseIds = [];
    for (var key in G.WEAPONS.bases) {
      if (Object.prototype.hasOwnProperty.call(G.WEAPONS.bases, key)) baseIds.push(key);
    }
    var tier = Math.min(G.FORGE.maxTier, 1 + Math.floor((this.meta.highest || 0) / 5));
    var picked = U.weighted(forgeWeights(this.meta.highest), function (row) { return row.w; });
    var weapon = this.makeWeapon(U.pick(baseIds), picked ? picked.key : "common", tier);
    var entry = {
      baseId: weapon.baseId,
      rarity: weapon.rarity,
      tier: weapon.tier,
      name: weapon.name,
      cost: cost
    };
    forged.push(entry);
    this.meta.souls -= cost;
    var equipped = false;
    if (this.meta.heirloom < 0) {
      this.meta.heirloom = forged.length - 1;
      equipped = true;
    }
    G.Sound.play("level");
    this.saveNow();
    return { ok: true, weapon: weapon, entry: entry, cost: cost, equipped: equipped };
  };

  Game.prototype.equipHeirloom = function (index) {
    var list = this.meta.forged || [];
    if (index < 0 || index >= list.length) return false;
    this.meta.heirloom = index;
    this.saveNow();
    return true;
  };

  Game.prototype.discardHeirloom = function (index) {
    var list = this.meta.forged || [];
    if (index < 0 || index >= list.length) return 0;
    var entry = list[index];
    var refund = Math.max(1, Math.floor((entry.cost || G.FORGE.baseCost) * G.FORGE.refund));
    list.splice(index, 1);
    if (this.meta.heirloom === index) this.meta.heirloom = -1;
    else if (this.meta.heirloom > index) this.meta.heirloom--;
    this.meta.souls += refund;
    this.saveNow();
    return refund;
  };

  Game.prototype.supplyTotal = function () {
    var s = this.meta.supplies || {};
    var total = 0;
    for (var i = 0; i < G.SUPPLIES.length; i++) {
      total += Math.max(0, Math.floor(Number(s[G.SUPPLIES[i].id]) || 0));
    }
    return total;
  };

  Game.prototype.buySupply = function (id) {
    var def = null;
    for (var i = 0; i < G.SUPPLIES.length; i++) {
      if (G.SUPPLIES[i].id === id) { def = G.SUPPLIES[i]; break; }
    }
    if (!def) return { ok: false, reason: "未知补给" };
    var s = this.meta.supplies || (this.meta.supplies = {});
    var have = Math.max(0, Math.floor(Number(s[def.id]) || 0));
    if (have >= def.max) return { ok: false, reason: "已达上限" };
    if (this.meta.souls < def.cost) return { ok: false, reason: "龙魂不足 · 需要 " + def.cost };
    this.meta.souls -= def.cost;
    s[def.id] = have + 1;
    G.Sound.play("loot");
    this.saveNow();
    return { ok: true, def: def, count: have + 1 };
  };

  Game.prototype.applySupplies = function () {
    var s = this.meta.supplies || (this.meta.supplies = {});
    var notes = [];
    var i;

    var purse = Math.max(0, Math.floor(Number(s.purse) || 0));
    if (purse > 0) {
      this.gold += purse * 200;
      notes.push("金币 +" + U.fmt(purse * 200));
      s.purse = 0;
    }

    var ember = Math.max(0, Math.floor(Number(s.ember) || 0));
    if (ember > 0) {
      this.ult = Math.min(C.ultMax, this.ult + ember * 40);
      notes.push("龙焰 +" + (ember * 40));
      s.ember = 0;
    }

    var ash = Math.max(0, Math.floor(Number(s.ash) || 0));
    if (ash > 0) {
      for (i = 0; i < ash; i++) {
        var pool = G.BOONS.filter(function (b) {
          return b.tier === 1 && (this.boons[b.id] || 0) < this.boonCap(b);
        }, this);
        var boon = pool.length ? U.pick(pool) : null;
        if (boon) this.boons[boon.id] = (this.boons[boon.id] || 0) + 1;
      }
      notes.push("祝福 ×" + ash);
      s.ash = 0;
    }

    var ward = Math.max(0, Math.floor(Number(s.ward) || 0));
    if (ward > 0) {
      this.wardCharges += ward;
      notes.push("护心符 ×" + ward);
      s.ward = 0;
    }

    if (!notes.length) return false;
    this.recomputeStats(false);
    if (this.player) this.player.hp = this.player.maxHp;
    if (G.UI) G.UI.toast("营地补给 · " + notes.join(" · "), "gold");
    return true;
  };

  Game.prototype.returnToCamp = function () {
    this.state = "menu";
    this.paused = false;
    this.savedRun = null;
    this.resetRun(null, this.pendingClass);
    this.syncBiome();
    this.roomBg = this.buildBg("start");
    this.player.x = C.heroStart.x;
    this.player.y = C.heroStart.y;
    this.saveNow();
    if (G.UI) G.UI.onReturnToCamp(this);
  };

  Game.prototype.castUltimate = function () {
    if (this.ult < C.ultMax || this.state !== "playing" || this.paused || this.modalOpen) return false;
    var p = this.player;
    if (!p || p.downed) return false;
    var cam = this.expedition ? this.camX : 0;
    this.ult = 0;
    this.ultReadyShown = false;
    this.ultFx = 1.15;
    var power = p.stats.atk * C.ultMult * (this.mods ? this.mods.ultPower : 1);
    this.fx.flash("#ffb064", 0.32, 0.6);
    this.fx.shakeScreen(9);
    G.Sound.play("ult");
    for (var k = 0; k < this.monsters.length; k++) {
      var m = this.monsters[k];
      if (!m.isAlive() || m.dormant) continue;
      this.damageMonster(m, power, { crit: false, source: p });
      if (m.isAlive()) {
        m.burn = 3;
        m.burnDps = p.stats.atk * 1.1 * (this.mods ? this.mods.ultPower : 1);
      }
    }
    for (var e = 0; e < 40; e++) {
      this.fx.embers(U.rand(cam + 150, cam + 1200), U.rand(360, 640), "#ffb46e", 1, 30, 90);
    }
    if (G.UI) {
      G.UI.toast("龙焰 · 焚尽", "gold");
      G.UI.flashUlt();
    }
    return true;
  };

  Game.prototype.purgeDead = function (dt) {
    if (this.monsters.length) {
      var alive = [];
      for (var i = 0; i < this.monsters.length; i++) {
        var m = this.monsters[i];
        if (m.isAlive()) { alive.push(m); continue; }
        if (m.deathT > 0) {
          m.deathT = Math.max(0, m.deathT - (dt || 0));
          if (m.deathT > 0) alive.push(m);
        }
      }
      this.monsters = alive;
    }
    if (this.projectiles.length) {
      var keep = [];
      var maxX = this.expedition ? this.world.width + 80 : 1360;
      for (var p = 0; p < this.projectiles.length; p++) {
        var pr = this.projectiles[p];
        if (pr.life > 0 && pr.x > -80 && pr.x < maxX && pr.y > 200 && pr.y < 760) keep.push(pr);
      }
      this.projectiles = keep;
    }
  };

  /* ---------------------------- 渲染 ---------------------------- */

  Game.prototype.render = function () {
    var ctx = this.ctx;
    var bctx = this.bctx;
    var t = this.visualTime;
    var S = C.renderScale;

    bctx.setTransform(S, 0, 0, S, 0, 0);
    bctx.imageSmoothingEnabled = true;
    bctx.clearRect(0, 0, C.width, C.height);

    var shake = this.fx.shake;
    var cam = this.expedition ? this.camX : 0;
    var cullL = cam - 260;
    var cullR = cam + C.width + 260;

    bctx.save();
    if (shake > 0.2) {
      bctx.translate(U.rand(-shake, shake) + this.fx.kickX, U.rand(-shake * 0.6, shake * 0.6) + this.fx.kickY);
    } else if (Math.abs(this.fx.kickX) > 0.05 || Math.abs(this.fx.kickY) > 0.05) {
      bctx.translate(this.fx.kickX, this.fx.kickY);
    }
    if (this.expedition) bctx.translate(-cam, 0);

    if (this.roomBg) {
      if (this.expedition) this.drawHall(bctx, t);
      else G.Art.drawRoom(bctx, this.roomBg, t, this.biome);
    }
    if (this.expedition) this.drawCampMarkers(bctx, t);
    if (this.hazards.length) G.Art.drawHazards(bctx, this.hazards, t);

    for (var d = 0; d < this.doors.length; d++) {
      G.Art.drawDoor(bctx, this.doors[d], t);
    }

    var list = [];
    if (this.player) list.push({ y: this.player.y, kind: "hero", ref: this.player });
    for (var i = 0; i < this.monsters.length; i++) {
      var rm = this.monsters[i];
      if ((rm.isAlive() || rm.deathT > 0) && rm.x > cullL && rm.x < cullR) {
        list.push({ y: rm.y, kind: "monster", ref: rm });
      }
    }
    for (var o = 0; o < this.objects.length; o++) {
      var ob = this.objects[o];
      if (ob.x < cullL || ob.x > cullR) continue;
      list.push({ y: ob.y, kind: "object", ref: ob });
    }
    for (var pk = 0; pk < this.pickups.length; pk++) {
      var pu = this.pickups[pk];
      if (!this.expedition || (pu.x > cullL && pu.x < cullR)) {
        list.push({ y: pu.y, kind: "pickup", ref: pu });
      }
    }
    list.sort(function (a, b) { return a.y - b.y; });

    for (var n = 0; n < list.length; n++) {
      var item = list[n];
      if (item.kind === "hero") G.Art.drawHero(bctx, item.ref, t);
      else if (item.kind === "monster") G.Art.drawMonster(bctx, item.ref, t);
      else if (item.kind === "pickup") G.Art.drawPickup(bctx, item.ref, t);
      else if (item.ref.kind === "chest" || item.ref.kind === "cursed") G.Art.drawChest(bctx, item.ref, t);
      else if (item.ref.kind === "rest") G.Art.drawCampfire(bctx, item.ref, t);
      else if (item.ref.kind === "shop") G.Art.drawShrine(bctx, item.ref, t);
      else if (item.ref.kind === "altar") G.Art.drawAltar(bctx, item.ref, t);
      else if (item.ref.kind === "cache") G.Art.drawCache(bctx, item.ref, t);
      else if (item.ref.kind === "extract") G.Art.drawExtract(bctx, item.ref, t);
      else if (item.ref.kind === "bossgate") G.Art.drawBossGate(bctx, item.ref, t);
      else if (item.ref.kind === "rift") G.Art.drawRift(bctx, item.ref, t);
    }

    for (var pr = 0; pr < this.projectiles.length; pr++) {
      var proj = this.projectiles[pr];
      if (proj.x < cullL || proj.x > cullR) continue;
      G.Art.drawProjectile(bctx, proj, t);
    }

    this.fx.drawUnder(bctx);
    this.fx.drawOver(bctx);
    if (this.lockTarget && this.lockTarget.isAlive()) this.drawLockMark(bctx, this.lockTarget);
    if (this.ultFx > 0) this.drawUlt(bctx);

    bctx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, C.width, C.height);
    ctx.drawImage(this.buffer, 0, 0, C.width, C.height);
    this.drawPost(ctx);
    this.fx.drawFlash(ctx, C.width, C.height);
    this.drawPrompt(ctx);
    this.drawTrialHud(ctx);
    this.drawExpeditionHud(ctx);
    ctx.restore();
  };

  Game.prototype.drawHall = function (ctx, t) {
    var chunk = C.world.chunk;
    var cam = this.camX;
    var first = Math.max(0, Math.floor(cam / chunk));
    var last = Math.floor((cam + C.width - 1) / chunk);
    for (var i = first; i <= last; i++) {
      ctx.save();
      if (i % 2 === 1) {
        ctx.translate(i * chunk + chunk, 0);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(i * chunk, 0);
      }
      G.Art.drawRoom(ctx, this.roomBg, t, this.biome);
      ctx.restore();
      G.Art.drawHallSection(ctx, i, t, this.biome);
    }
    for (var s = 1; s * chunk < this.world.width; s++) {
      G.Art.drawSeam(ctx, s * chunk, t, this.biome);
    }
    G.Art.drawSeam(ctx, this.world.width - 42, t, this.biome);
    if (this.bossGate) {
      var signs = [560, 1780, 2700, 3560, 4480];
      for (var sg = 0; sg < signs.length; sg++) {
        if (signs[sg] < cam - 200 || signs[sg] > cam + C.width + 200) continue;
        G.Art.drawWaySign(ctx, signs[sg], Math.round((this.bossGate.x - signs[sg]) / 12), t);
      }
    }
  };

  Game.prototype.drawCampMarkers = function (ctx, t) {
    var cam = this.camX;
    for (var i = 0; i < this.camps.length; i++) {
      var camp = this.camps[i];
      if (camp.x < cam - 200 || camp.x > cam + C.width + 200) continue;
      G.Art.drawCampMarker(ctx, camp, t, this.biome);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 11px 'Microsoft YaHei',sans-serif";
      var col = camp.cleared ? "rgba(150,140,160,0.55)" : camp.awake ? "#ff8a72" : "rgba(206,198,220,0.76)";
      ctx.fillStyle = col;
      ctx.fillText(camp.cleared ? camp.name + " · 已肃清" : camp.name, camp.x, 436);
      ctx.font = "500 8px 'Microsoft YaHei',sans-serif";
      ctx.fillStyle = camp.cleared ? "rgba(140,132,150,0.4)" : "rgba(160,152,178,0.62)";
      var state = camp.cleared ? "×" + camp.members.length : camp.awake ? "交战" : "潜伏 · 可绕行";
      ctx.fillText(state, camp.x, 452);
      ctx.restore();
    }
  };

  Game.prototype.drawExpeditionHud = function (ctx) {
    if (!this.expedition || this.state !== "playing" || !this.world || !this.camps) return;
    if (this.worldBossActive) return;
    var W = C.width;
    var w = 452;
    var h = 40;
    var x = (W - w) / 2;
    var y = 76;
    var p = this.player;
    var px = p ? p.x : 0;
    var worldW = this.world.width;
    var rx = x + 16;
    var rw = w - 32;
    var ry = y + 22;

    ctx.save();
    ctx.fillStyle = "rgba(8,7,12,0.6)";
    U.roundRect(ctx, x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = "rgba(233,201,139,0.16)";
    ctx.lineWidth = 1;
    U.roundRect(ctx, x, y, w, h, 9);
    ctx.stroke();

    ctx.font = "600 9px 'Microsoft YaHei',sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(233,201,139,0.86)";
    ctx.fillText("远征路线", x + 12, y + 11);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(214,200,178,0.75)";
    ctx.fillText("深入 ×" + this.riskMultiplier().toFixed(2) + "   热度 " + Math.round(this.heat), x + w - 12, y + 11);

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw, ry);
    ctx.stroke();

    var travel = U.clamp(px / worldW, 0, 1);
    ctx.strokeStyle = "rgba(233,201,139,0.62)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + rw * travel, ry);
    ctx.stroke();

    for (var i = 0; i < this.camps.length; i++) {
      var camp = this.camps[i];
      var cx = rx + rw * (camp.x / worldW);
      ctx.beginPath();
      ctx.arc(cx, ry, camp.elite ? 4.6 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = camp.cleared ? "#e9c98b" : camp.awake ? "#ff6a5c" : "rgba(14,12,18,0.9)";
      ctx.fill();
      ctx.strokeStyle = camp.cleared ? "rgba(233,201,139,0.9)" : camp.elite ? "#e2605a" : "rgba(170,162,190,0.7)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    for (var o = 0; o < this.objects.length; o++) {
      var obj = this.objects[o];
      if (obj.kind !== "extract") continue;
      var ex = rx + rw * (obj.x / worldW);
      ctx.save();
      ctx.translate(ex, ry);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(255,214,140,0.28)";
      ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
      ctx.strokeStyle = "rgba(255,214,140,0.86)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-2.8, -2.8, 5.6, 5.6);
      ctx.restore();
    }

    var gx = this.bossGate ? rx + rw * (this.bossGate.x / worldW) : 0;
    if (this.bossGate) {
      ctx.fillStyle = this.bossGate.started ? "rgba(255,106,92,0.9)" : "rgba(226,96,90,0.5)";
      ctx.fillRect(gx - 3.2, ry - 4.6, 6.4, 9.2);
      ctx.strokeStyle = "rgba(255,180,160,0.7)";
      ctx.lineWidth = 1;
      ctx.strokeRect(gx - 3.2, ry - 4.6, 6.4, 9.2);
    }

    var mx = rx + rw * travel;
    ctx.fillStyle = "#fff3d8";
    ctx.beginPath();
    ctx.moveTo(mx, ry - 8);
    ctx.lineTo(mx + 4.4, ry - 2);
    ctx.lineTo(mx - 4.4, ry - 2);
    ctx.closePath();
    ctx.fill();

    var heatPct = U.clamp(this.heat / C.world.heatMax, 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(rx, y + h - 6, rw, 2);
    ctx.fillStyle = heatPct > 0.62 ? "#ff6a5c" : "#c98a5a";
    ctx.fillRect(rx, y + h - 6, rw * heatPct, 2);

    ctx.textAlign = "left";
    ctx.font = "500 8px 'Microsoft YaHei',sans-serif";
    ctx.fillStyle = "rgba(150,142,164,0.72)";
    var info = this.expeditionInfo();
    var ahead = null;
    var aheadD = Infinity;
    for (var a = 0; a < this.camps.length; a++) {
      var ac = this.camps[a];
      if (ac.cleared || ac.x < px - 80) continue;
      var ad = ac.x - px;
      if (ad < aheadD) { aheadD = ad; ahead = ac; }
    }
    var nextTxt;
    if (ahead && aheadD < 900) {
      nextTxt = "前方营地 · " + ahead.name + " · " + Math.round(aheadD / 12) + "m";
    } else if (info.nextExtract && info.extractDist < info.gateDist) {
      nextTxt = "撤离祭坛 · " + info.extractDist + "m";
    } else {
      nextTxt = "首领门 · " + info.gateDist + "m";
    }
    ctx.fillText(nextTxt, x + 12, y + h - 12);
    ctx.restore();
  };

  Game.prototype.drawTrialHud = function (ctx) {
    if (!this.trial || this.state !== "playing") return;
    var failed = this.trial.state === "failed";
    var left = this.trial.left;
    var txt = failed ? "试炼失败 · 清空敌人后离场" : "试炼 · " + left.toFixed(1) + " 秒";
    var col = failed ? "#e2605a" : left <= 8 ? "#ff8a6a" : "#ffd36a";
    var x = C.width / 2;
    var y = 96;
    ctx.save();
    ctx.font = "700 15px 'Microsoft YaHei',sans-serif";
    var tw = ctx.measureText(txt).width;
    var w = Math.max(190, tw + 40);
    ctx.fillStyle = "rgba(8,7,12,0.82)";
    U.roundRect(ctx, x - w / 2, y - 17, w, 34, 7);
    ctx.fill();
    ctx.strokeStyle = failed ? "rgba(226,96,90,0.55)" : "rgba(255,211,106,0.5)";
    ctx.lineWidth = 1.4;
    U.roundRect(ctx, x - w / 2, y - 17, w, 34, 7);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, x, y + 1);
    if (!failed) {
      var ratio = U.clamp(left / this.trial.limit, 0, 1);
      ctx.fillStyle = "rgba(255,211,106,0.16)";
      ctx.fillRect(x - w / 2 + 10, y + 12, w - 20, 2);
      ctx.fillStyle = col;
      ctx.fillRect(x - w / 2 + 10, y + 12, (w - 20) * ratio, 2);
    }
    ctx.restore();
  };

  Game.prototype.buildVignette = function () {
    var c = document.createElement("canvas");
    c.width = 640;
    c.height = 360;
    var x = c.getContext("2d");
    var g = x.createRadialGradient(320, 176, 110, 320, 186, 430);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.55, "rgba(0,0,0,0.10)");
    g.addColorStop(0.82, "rgba(0,0,0,0.34)");
    g.addColorStop(1, "rgba(0,0,0,0.66)");
    x.fillStyle = g;
    x.fillRect(0, 0, 640, 360);
    var top = x.createLinearGradient(0, 0, 0, 90);
    top.addColorStop(0, "rgba(0,0,0,0.34)");
    top.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = top;
    x.fillRect(0, 0, 640, 90);
    this.vignette = c;
  };

  Game.prototype.buildGrain = function () {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var x = c.getContext("2d");
    var img = x.createImageData(256, 256);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = (Math.random() * 255) | 0;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 48;
    }
    x.putImageData(img, 0, 0);
    this.grain = c;
  };

  Game.prototype.drawPost = function (ctx) {
    var bc = this.bloomCtx;
    var bw = this.bloom.width;
    var bh = this.bloom.height;
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.clearRect(0, 0, bw, bh);
    if (bc.filter !== undefined) {
      bc.filter = "blur(6px) brightness(1.12) contrast(1.9)";
      bc.drawImage(this.buffer, 0, 0, bw, bh);
      bc.filter = "none";
    } else {
      bc.drawImage(this.buffer, 0, 0, bw, bh);
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.26;
    ctx.drawImage(this.bloom, 0, 0, C.width, C.height);
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    var g = ctx.createLinearGradient(0, 0, 0, C.height);
    g.addColorStop(0, "rgba(64,106,164,0.34)");
    g.addColorStop(0.5, "rgba(120,86,96,0.10)");
    g.addColorStop(1, "rgba(255,150,78,0.26)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.width, C.height);
    ctx.restore();

    if (!this.vignette) this.buildVignette();
    ctx.drawImage(this.vignette, 0, 0, C.width, C.height);

    // 细颗粒：压掉纯色块的塑料感，让画面更像手绘/胶片
    if (!this.grain) this.buildGrain();
    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    ctx.globalAlpha = 0.055;
    var gox = (Math.random() * 256) | 0;
    var goy = (Math.random() * 256) | 0;
    for (var gy = -256; gy < C.height; gy += 256) {
      for (var gx = -256; gx < C.width; gx += 256) {
        ctx.drawImage(this.grain, gx + gox, gy + goy);
      }
    }
    ctx.restore();
  };

  Game.prototype.drawUlt = function (ctx) {
    var prog = 1 - this.ultFx / 1.15;
    var front = U.lerp(130, 1190, U.easeOutCubic(prog));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    var g = ctx.createLinearGradient(front - 360, 0, front, 0);
    g.addColorStop(0, "rgba(255,80,20,0)");
    g.addColorStop(0.55, "rgba(255,120,30,0.26)");
    g.addColorStop(1, "rgba(255,235,180,0.72)");
    ctx.fillStyle = g;
    ctx.fillRect(front - 360, 300, 360, 340);
    for (var i = 0; i < 9; i++) {
      var cy = 330 + i * 36;
      var amp = 24 + Math.sin(i * 2.1 + this.visualTime * 14) * 18;
      ctx.strokeStyle = "rgba(255,180,100," + (0.12 + i * 0.02) + ")";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(front - 220, cy);
      ctx.quadraticCurveTo(front - 90, cy - amp, front, cy + amp * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  };

  Game.prototype.drawPrompt = function (ctx) {
    if (this.state !== "playing" || this.paused || this.modalOpen) return;
    var it = this.prompt;
    if (!it || !this.player) return;
    var viewX = this.expedition ? this.player.x - this.camX : this.player.x;
    var x = U.clamp(viewX, 170, 1110);
    var y = this.player.y - (it.kind === "door" ? 108 : 178);
    var info = it.target && it.target.reward
      ? "收益 · " + it.target.reward + "    风险 · " + it.target.risk
      : "";
    ctx.save();
    ctx.font = "700 15px 'Microsoft YaHei',sans-serif";
    var tw = ctx.measureText(it.label).width;
    if (info) {
      ctx.font = "500 10px 'Microsoft YaHei',sans-serif";
      tw = Math.max(tw, ctx.measureText(info).width + 8);
    }
    var boxW = tw + 62;
    var boxH = info ? 52 : 32;
    ctx.fillStyle = "rgba(8,7,12,0.88)";
    U.roundRect(ctx, x - boxW / 2, y - boxH / 2, boxW, boxH, 7);
    ctx.fill();
    ctx.strokeStyle = it.kind === "door" && it.target && it.target.color
      ? U.rgba(it.target.color, 0.72)
      : info ? "rgba(255,150,150,0.55)" : "rgba(255,214,140,0.55)";
    ctx.lineWidth = 1.5;
    U.roundRect(ctx, x - boxW / 2, y - boxH / 2, boxW, boxH, 7);
    ctx.stroke();

    var keyY = y - (info ? 8 : 0);
    ctx.fillStyle = "#ffd68c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    U.roundRect(ctx, x - boxW / 2 + 7, keyY - 11, 22, 22, 4);
    ctx.fillStyle = "rgba(255,214,140,0.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,214,140,0.7)";
    U.roundRect(ctx, x - boxW / 2 + 7, keyY - 11, 22, 22, 4);
    ctx.stroke();
    ctx.fillStyle = "#ffe2a8";
    ctx.font = "800 13px 'Microsoft YaHei',sans-serif";
    ctx.fillText("F", x - boxW / 2 + 18, keyY + 1);

    ctx.font = "700 15px 'Microsoft YaHei',sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#f2e4cc";
    ctx.fillText(it.label, x - boxW / 2 + 38, keyY + 1);
    if (info) {
      ctx.font = "500 10px 'Microsoft YaHei',sans-serif";
      ctx.fillStyle = "rgba(255,186,150,0.86)";
      ctx.fillText(info, x - boxW / 2 + 12, y + 15);
    }
    ctx.restore();
  };

  Game.prototype.drawLockMark = function (ctx, m) {
    var pulse = 0.7 + Math.sin(this.visualTime * 7) * 0.3;
    var x = m.x;
    var y = m.y - m.def.size * 0.98 - 20;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(255,214,140,0.22)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y - 2, m.def.size * 0.46, m.def.size * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(x, y);
    ctx.strokeStyle = "rgba(255,214,140," + (0.45 + pulse * 0.3).toFixed(3) + ")";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -8 - pulse * 2);
    ctx.lineTo(6 + pulse * 2, 0);
    ctx.lineTo(0, 8 + pulse * 2);
    ctx.lineTo(-6 - pulse * 2, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,236,190," + (0.35 + pulse * 0.3).toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  /* ---------------------------- 调试 ---------------------------- */

  Game.prototype.debugSim = function (seconds) {
    var step = 1 / 60;
    var steps = Math.min(36000, Math.floor(seconds / step));
    for (var i = 0; i < steps; i++) {
      if (this.state === "boon") this.pickBoon(0);
      if (this.state === "gameover") break;
      if (this.state === "playing") {
        if (this.ult >= C.ultMax) this.castUltimate();
        if (this.prompt) this.interact();
        this.playerAttack();
      }
      this.update(step);
    }
    return {
      state: this.state,
      floor: this.floor,
      depth: this.room.depth,
      room: this.room.type,
      level: this.level,
      gold: Math.floor(this.gold),
      kills: this.kills,
      souls: this.meta.souls,
      hp: this.player ? Math.round(this.player.hp) : 0,
      maxHp: this.player ? Math.round(this.player.maxHp) : 0,
      monsters: this.monsters.length,
      doors: this.doors.length,
      weapon: this.activeWeapon() ? this.activeWeapon().name : null
    };
  };

  G.Game = Game;
})();
