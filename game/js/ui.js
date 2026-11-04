/* 界面层：选职业、HUD、武器槽、商店、营地与提示 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var C = G.CONFIG;

  function $(id) { return document.getElementById(id); }

  function clock(ts) {
    var d = new Date(ts);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function mk(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var UI = {
    game: null,
    els: {},
    classes: [],
    gear: [],
    flaskPips: [],
    campOpen: false,
    helpOpen: false,
    shopOpen: false,
    eventOpen: false,
    sheetOpen: false,
    bagOpen: false,
    bagSel: -1,
    bagArmSalvage: -1,
    bagArmTimer: 0,
    bagMsgTimer: 0,
    mapOpen: false,
    mapMandatory: false,
    mapIntro: false,
    mapSel: 1,
    mapMsgTimer: 0,
    extractOpen: false,
    extractAfterBoss: false,
    extractResultOpen: false,
    forgeOpen: false,
    marketOpen: false,
    forgeArmMelt: -1,
    forgeArmTimer: 0,
    acc: 0,
    armNewRun: false,
    armTimer: 0,
    lastWeaponIndex: -1,
    lastWeaponCount: -1,
    lastRouteSig: "",
    lastBoonSig: null,
    lastObjSig: "",
    lastPortraitId: "",
    coachFirstRun: true,
    coachKey: ""
  };

  /* ---------------------------- 初始化 ---------------------------- */

  UI.init = function (game) {
    this.game = game;
    try {
      var done = window.localStorage.getItem("emberfall.coach.v1");
      this.coachFirstRun = !done && !!game.freshSave;
    } catch (err) {
      this.coachFirstRun = true;
    }
    var e = this.els;
    [
      "startOverlay", "classSelect", "startBtn", "continueHint", "newRunBtn",
      "hubSouls", "hubHighest", "hubSave", "hubSaveSub", "hubHeroHint",
      "hubHeirloomBtn", "hubHeirloomGlyph", "hubHeirloomName", "hubHeirloomSub",
      "forgeFacilityBtn", "forgeStatus", "forgeNext", "marketFacilityBtn", "marketStatus",
      "campFacilityBtn", "campStatus", "helpFacilityBtn",
      "hubRunKicker", "hubRunTitle", "hubRunDesc", "hubRunHighest", "hubRunSouls",
      "hubRunSupply", "hubRunHeir", "hubRoute",
      "boonOverlay", "boonCards", "boonTimerFill", "boonCountdown",
      "eventOverlay", "eventCards", "eventClose",
      "pauseOverlay", "resumeBtn", "pauseHelpBtn",
      "gameoverOverlay", "resFloor", "resFloorInline", "resLevel", "resKills",
      "resSouls", "soulNote", "retryBtn", "campReturnBtn",
      "resEyebrow", "resTitle", "resSub", "resHaulNote",
      "extractOverlay", "extractClose", "extractEyebrow", "extractTitle", "extractSub",
      "extractHaul", "extractMul", "extractSouls", "extractRooms", "extractRoomsLabel", "extractNote",
      "extractConfirmBtn", "extractDeeperBtn",
      "extractResultOverlay", "exrSub", "exrFloor", "exrRooms", "exrHaul", "exrMul",
      "exrSouls", "exrTotal", "exrNote", "exrRetryBtn", "exrCampBtn",
      "shopOverlay", "shopClose", "shopGold", "shopList",
      "campOverlay", "campClose", "campGold", "campList",
      "marketOverlay", "marketClose", "marketSouls", "marketList",
      "forgeOverlay", "forgeClose", "forgeSouls", "forgeBtn", "forgeChance",
      "forgeMsg", "forgeCount", "forgeGrid", "forgeTierNote",
      "sheetOverlay", "sheetClose", "sheetBtn", "sheetPortrait", "sheetName",
      "sheetClass", "sheetLv", "sheetXpFill", "sheetXpText", "sheetHpFill",
      "sheetHp", "sheetStats", "sheetWeapons", "sheetBoonCount", "sheetBoonList",
      "sheetCampList",
      "bagOverlay", "bagClose", "bagBtn", "bagPortrait", "bagHeroName",
      "bagHeroClass", "bagHeroLv", "bagGold", "bagCount", "bagSlots", "bagStats",
      "bagGrid", "bagDetail", "bagMsg",
      "mapOverlay", "mapClose", "mapBtn", "mapRound", "mapProgress",
      "mapChapters", "mapDetail", "mapMsg", "mapNote",
      "mapSub", "mapProgressPct", "mapProgressFill",
      "helpOverlay", "helpClose",
      "floorNum", "biomeName", "roomName", "bossWrap", "bossName", "bossPct",
      "bossFill", "goldVal", "soulVal", "lootVal", "lootMul", "saveLabel", "recordLabel",
      "chapterCrest", "chapterKicker", "waveDepth", "modChip", "modGlyph", "modName",
      "speedBtn", "pauseBtn", "muteBtn", "fullBtn",
      "waveBanner", "bannerKicker", "bannerTitle", "bannerSub", "coach", "coachText",
      "playerHud", "heroName", "heroLvl", "heroClass", "hpFill", "hpText",
      "energyFill", "energyText", "flaskPips", "weaponSlots",
      "hudPortrait", "statAtk", "statDef", "statCrit", "boonStrip",
      "objectiveCard", "objTitle", "objDesc", "objDepth",
      "routeBoard", "routeCards",
      "skillbar", "attackBtn", "rollBtn", "skillBtn", "skillGlyph",
      "skillName", "skillCd", "skillBtn2", "skillGlyph2", "skillName2", "skillCd2",
      "skillBtn3", "skillGlyph3", "skillName3", "skillCd3",
      "flaskBtn", "flaskCount", "swapBtn", "interactBtn",
      "ultBtn", "ultRing", "ultPct", "lootFeed", "toasts", "stage",
      "campBtn", "helpBtn"
    ].forEach(function (id) { e[id] = $(id); });

    this.buildClasses();
    this.buildGear();
    this.buildFlasks();
    this.buildObjDepth(game);
    this.bind();
    this.fitHub();
    this.setSpeed(game.speed);
    this.setMuted(game.meta.muted);
    this.setPaused(false);
    this.refreshMenu(game);
    this.refreshGear(game);
    this.refreshSkill(game);
    this.update(game, 1, true);
  };

  UI.fitHub = function () {
    var stage = this.els.stage;
    var hub = document.querySelector(".hub");
    if (!stage || !hub) return;
    var apply = function () {
      var w = stage.clientWidth;
      if (w > 0) hub.style.setProperty("--hub-scale", (w / 1244).toFixed(4));
    };
    apply();
    new ResizeObserver(apply).observe(stage);
  };

  /* ---------------------------- 选职业 ---------------------------- */

  UI.buildClasses = function () {
    var host = this.els.classSelect;
    host.innerHTML = "";
    this.classes = [];

    G.HEROES.forEach(function (def, idx) {
      var card = document.createElement("button");
      card.type = "button";
      card.className = "class-card";
      card.style.setProperty("--cls-color", def.color);
      card.dataset.ord = ["壹", "贰", "叁", "肆"][idx] || "";

      var portrait = document.createElement("div");
      portrait.className = "cc-portrait";
      var cv = document.createElement("canvas");
      cv.width = 96;
      cv.height = 96;
      G.Art.drawPortrait(cv, def);
      portrait.appendChild(cv);

      var info = document.createElement("div");
      info.className = "cc-info";

      var head = document.createElement("div");
      head.className = "cc-head";
      var name = document.createElement("strong");
      name.textContent = def.name;
      var tag = document.createElement("span");
      tag.textContent = def.cls + " · " + def.title;
      head.appendChild(name);
      head.appendChild(tag);

      var blurb = document.createElement("p");
      blurb.className = "cc-blurb";
      blurb.textContent = def.blurb;

      var stats = document.createElement("div");
      stats.className = "cc-stats";
      var statMax = [800, 40, 40];
      [["生命", def.base.maxHp], ["攻击", def.base.atk], ["护甲", def.base.def]].forEach(function (row, si) {
        var cell = document.createElement("span");
        cell.className = "cc-stat";
        var pct = Math.max(8, Math.min(100, Math.round(row[1] / statMax[si] * 100)));
        cell.innerHTML = "<em>" + row[0] + "</em><b>" + row[1] + "</b>" +
          "<span class=\"cc-stat-bar\"><i style=\"width:" + pct + "%\"></i></span>";
        stats.appendChild(cell);
      });

      var weapons = document.createElement("div");
      weapons.className = "cc-load";
      def.loadout.forEach(function (id) {
        var base = G.WEAPONS.bases[id];
        var chip = document.createElement("span");
        chip.textContent = (base ? base.glyph + " " + base.name : id);
        weapons.appendChild(chip);
      });

      var hint = document.createElement("span");
      hint.className = "cc-pick";
      hint.textContent = "选择";

      info.appendChild(head);
      info.appendChild(blurb);
      info.appendChild(stats);
      info.appendChild(weapons);
      card.appendChild(portrait);
      card.appendChild(info);
      card.appendChild(hint);

      var self = this;
      card.addEventListener("click", function () {
        G.Sound.unlock();
        if (self.game.savedRun) {
          UI.toast("已有存档 · 继续远征沿用存档角色", "");
          G.Sound.play("click");
          return;
        }
        self.selectClass(def.id);
      });

      host.appendChild(card);
      this.classes.push({ id: def.id, el: card });
    }, this);
  };

  UI.selectClass = function (id) {
    var game = this.game;
    if (game.state !== "menu" || game.savedRun) return;
    game.pendingClass = id;
    game.resetRun(null, id);
    game.syncBiome();
    game.bgCache = {};
    game.roomBg = game.buildBg("start");
    game.player.x = C.heroStart.x;
    game.player.y = C.heroStart.y;
    this.refreshClasses();
    this.refreshGear(game);
    this.refreshSkill(game);
    this.refreshHub(game);
    this.update(game, 1, true);
    G.Sound.play("click");
  };

  UI.refreshClasses = function () {
    var game = this.game;
    var active = game.savedRun ? game.savedRun.heroId : game.pendingClass;
    var locked = !!game.savedRun;
    for (var i = 0; i < this.classes.length; i++) {
      var ref = this.classes[i];
      ref.el.classList.toggle("selected", ref.id === active);
      ref.el.classList.toggle("locked", locked);
      var hint = ref.el.querySelector(".cc-pick");
      if (hint) hint.textContent = locked ? "存档中" : "选择";
    }
  };

  /* ---------------------------- 武器与药剂 ---------------------------- */

  UI.buildGear = function () {
    var slots = this.els.weaponSlots.querySelectorAll(".weapon-slot");
    this.gear = [];
    for (var i = 0; i < slots.length; i++) {
      this.gear.push({
        el: slots[i],
        glyph: slots[i].querySelector(".ws-glyph"),
        name: slots[i].querySelector(".ws-name"),
        power: slots[i].querySelector(".ws-power")
      });
    }
  };

  UI.buildFlasks = function () {
    var host = this.els.flaskPips;
    host.innerHTML = "";
    this.flaskPips = [];
    for (var i = 0; i < C.player.flasks; i++) {
      var pip = document.createElement("i");
      host.appendChild(pip);
      this.flaskPips.push(pip);
    }
  };

  UI.refreshHudPortrait = function (game) {
    var cv = this.els.hudPortrait;
    var p = game.player;
    if (!cv || !p || !p.def) return;
    if (this.lastPortraitId !== p.def.id) {
      G.Art.drawPortrait(cv, p.def);
      this.lastPortraitId = p.def.id;
      this.els.playerHud.style.setProperty("--hero", p.def.color || "#e9c98b");
    }
  };

  UI.buildObjDepth = function (game) {
    var host = this.els.objDepth;
    if (!host) return;
    clear(host);
    var total = C.room.bossDepth;
    for (var i = 1; i <= total; i++) {
      var pip = mk("i", i === total ? "boss" : "");
      pip.title = i === total ? "首领层" : "第 " + i + " 层";
      if (i === total) pip.textContent = "王";
      host.appendChild(pip);
    }
  };

  UI.refreshObjective = function (game) {
    var e = this.els;
    if (!e.objTitle || !game.room) return;
    var room = game.room;
    var p = game.player;
    var alive = 0;
    var boss = null;
    for (var i = 0; i < game.monsters.length; i++) {
      var m = game.monsters[i];
      if (!m.isAlive()) continue;
      alive++;
      if (m.boss) boss = m;
    }

    var title = "探索";
    var desc = "深入烬崖，找到下一扇门";
    if (room.type === "start") {
      title = "选择路线";
      desc = game.rift ? "左右门 · 或踏入中央挑战裂隙" : "左右门 · 选择下一段路";
    } else if (boss) {
      var pct = Math.max(0, Math.round(boss.hp / boss.maxHp * 100));
      title = "击败首领";
      desc = boss.name + " · 剩余 " + pct + "%";
    } else if (game.expedition) {
      var info = game.expeditionInfo();
      if (info.bossActive) {
        title = "首领门";
        desc = "击败守门首领 · 然后决定撤离或继续深入";
      } else if (game.heatHunter && game.heatHunter.isAlive()) {
        title = "追猎者";
        desc = "热度 " + Math.round(game.heat) + " · 击杀追猎者平息血味";
      } else if (info.nextCamp) {
        var campDist = Math.round(Math.abs(info.nextCamp.x - p.x) / 12);
        title = "向东推进 · 营地 " + info.campsCleared + "/" + info.campsTotal;
        desc = info.nextCamp.name + " · " + campDist + "m · 可绕行，清空得祝福";
      } else if (info.nextExtract) {
        title = "撤离祭坛";
        desc = "按 F 撤离 · 或继续东行挑战首领";
      } else {
        title = "首领门";
        desc = "走到长路尽头 · 按 F 迎战";
      }
    } else if (game.trial) {
      if (game.trial.state === "failed") {
        title = "试炼失败";
        desc = "清空敌人后仍可离场";
      } else {
        title = "限时试炼";
        desc = "击败守关者 · 剩余 " + Math.max(0, Math.ceil(game.trial.left)) + " 秒 · 敌人 " + alive;
      }
    } else if (room.fighting) {
      title = "肃清敌人";
      desc = "剩余 " + alive + " 名敌人 · 清空后可择一祝福";
    } else {
      var chest = null, cursed = null, altar = null, rest = null;
      for (var o = 0; o < game.objects.length; o++) {
        var obj = game.objects[o];
        if (obj.kind === "chest" && !obj.opened) chest = obj;
        if (obj.kind === "cursed" && !obj.opened) cursed = obj;
        if (obj.kind === "altar" && !obj.used) altar = obj;
        if (obj.kind === "rest" && !obj.used) rest = obj;
      }
      if (room.type === "shop") {
        title = "面具商人";
        desc = "按 F 交易 · 金币能换来活路";
      } else if (cursed) {
        title = "诅咒宝箱";
        desc = "按 F 以生命为代价，换取稀有装备";
      } else if (chest) {
        title = "开启宝箱";
        desc = "按 F 拾取一件未知武器";
      } else if (altar) {
        title = "聆听祭坛";
        desc = "按 F 以代价换取三选一祝福";
      } else if (rest) {
        title = "篝火休整";
        desc = "按 F 回复生命 · 补满药剂";
      } else if (game.doors.length) {
        var bossDoor = false;
        for (var d = 0; d < game.doors.length; d++) if (game.doors[d].type === "boss") bossDoor = true;
        if (bossDoor) {
          title = "首领之门";
          desc = "走进中央门 · 迎战本层首领";
        } else {
          title = "选择路线";
          desc = "左右门或中央裂隙 · 点击路线卡直达";
        }
      }
    }

    if (e.objTitle.textContent !== title) e.objTitle.textContent = title;
    if (e.objDesc.textContent !== desc) e.objDesc.textContent = desc;

    var depth = room.depth || 0;
    var pips = e.objDepth ? e.objDepth.children : [];
    var exInfo = game.expedition ? game.expeditionInfo() : null;
    for (var k = 0; k < pips.length; k++) {
      var idx = k + 1;
      if (exInfo) {
        pips[k].className = (idx === C.room.bossDepth ? "boss " : "") +
          (idx <= exInfo.campsCleared ? "done" : idx === exInfo.campsCleared + 1 ? "next" : "");
      } else {
        pips[k].className = (idx === C.room.bossDepth ? "boss " : "") +
          (depth >= idx ? "done" : depth + 1 === idx ? "next" : "");
      }
    }
  };

  UI.refreshBoonStrip = function (game) {
    var host = this.els.boonStrip;
    if (!host) return;
    var ids = Object.keys(game.boons || {}).sort();
    var sig = ids.map(function (id) { return id + ":" + game.boons[id]; }).join("|");
    if (sig === this.lastBoonSig) return;
    this.lastBoonSig = sig;
    clear(host);
    if (!ids.length) {
      host.classList.add("hidden");
      return;
    }
    host.classList.remove("hidden");
    var label = mk("span", "boon-strip-label", "祝福");
    host.appendChild(label);
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var count = game.boons[id] || 0;
      if (count <= 0) continue;
      var def = null;
      for (var b = 0; b < G.BOONS.length; b++) if (G.BOONS[b].id === id) def = G.BOONS[b];
      if (!def) continue;
      var chip = mk("span", "boon-chip" + (def.tier === 2 ? " tier-2" : ""));
      var glyph = mk("i", null, def.glyph);
      var num = mk("b", null, "×" + count);
      chip.appendChild(glyph);
      chip.appendChild(num);
      chip.title = def.name + " ×" + count + "\n" + def.desc;
      host.appendChild(chip);
    }
  };

  UI.renderRouteBoard = function (game) {
    var e = this.els;
    if (!e.routeBoard || !game.room) return;
    var playable = game.state === "playing" && !game.paused && !game.modalOpen;
    var show = playable && game.room.cleared && !game.room.fighting &&
      (game.doors.length > 0 || !!game.rift);
    // 进入搜刮/撤离交互距离时让位，避免底部路线板挡住灰烬罐与祭坛
    if (show && game.player) {
      var interactR = (G.CONFIG.room.interactRange || 112) + 8;
      var r2 = interactR * interactR;
      for (var li = 0; li < game.objects.length; li++) {
        var lo = game.objects[li];
        if (lo.kind === "cache" && lo.opened) continue;
        if (lo.kind !== "cache" && lo.kind !== "extract") continue;
        var ldx = lo.x - game.player.x, ldy = lo.y - game.player.y;
        if (ldx * ldx + ldy * ldy < r2) {
          show = false;
          break;
        }
      }
    }
    if (!show) {
      e.routeBoard.classList.add("hidden");
      this.lastRouteSig = "";
      return;
    }
    var sigParts = [game.floor, game.room.type, game.room.depth];
    for (var d = 0; d < game.doors.length; d++) sigParts.push("d" + game.doors[d].type);
    if (game.rift) sigParts.push("r" + game.rift.type);
    var sig = sigParts.join("|");
    if (sig === this.lastRouteSig) {
      e.routeBoard.classList.remove("hidden");
      return;
    }
    this.lastRouteSig = sig;
    clear(e.routeCards);
    e.routeBoard.classList.remove("hidden");

    var self = this;
    var twoDoors = game.doors.length > 1;
    for (var i = 0; i < game.doors.length; i++) {
      (function (door, side) {
        var def = G.ROOMS.types[door.type] || {};
        var card = mk("button", "route-card grade-" + (door.grade || "normal"));
        card.type = "button";
        card.style.setProperty("--rc", door.color);
        var sideTag = mk("span", "rt-side", side);
        var medal = mk("span", "rt-medal", def.glyph || "门");
        var body = mk("span", "rt-body");
        body.appendChild(mk("b", null, def.name || door.label));
        body.appendChild(mk("em", "rt-reward", "收益 · " + (door.reward || "未知")));
        body.appendChild(mk("i", "rt-risk", "风险 · " + (door.risk || "未知")));
        var key = mk("span", "rt-key", "走入");
        card.appendChild(sideTag);
        card.appendChild(medal);
        card.appendChild(body);
        card.appendChild(key);
        card.addEventListener("click", function () {
          if (self.game.state !== "playing" || self.game.paused || self.game.modalOpen) return;
          self.game.enterRoom(door.target.type, door.target.depth);
        });
        e.routeCards.appendChild(card);
      })(game.doors[i], twoDoors ? (i === 0 ? "左路" : "右路") : "首领门");
    }
    if (game.rift) {
      (function (rift) {
        var def = G.ROOMS.types[rift.type] || {};
        var card = mk("button", "route-card rift grade-" + (rift.grade || "danger"));
        card.type = "button";
        card.style.setProperty("--rc", rift.color);
        var sideTag = mk("span", "rt-side", "秘径");
        var medal = mk("span", "rt-medal", def.glyph || "隙");
        var body = mk("span", "rt-body");
        body.appendChild(mk("b", null, def.name + " · 挑战裂隙"));
        body.appendChild(mk("em", "rt-reward", "收益 · " + (rift.reward || "未知")));
        body.appendChild(mk("i", "rt-risk", "风险 · " + (rift.risk || "未知")));
        var key = mk("span", "rt-key", "F 踏入");
        card.appendChild(sideTag);
        card.appendChild(medal);
        card.appendChild(body);
        card.appendChild(key);
        card.addEventListener("click", function () {
          if (self.game.state !== "playing" || self.game.paused || self.game.modalOpen) return;
          self.game.enterRoom(rift.target.type, rift.target.depth);
        });
        e.routeCards.appendChild(card);
      })(game.rift);
    }
  };

  UI.refreshGear = function (game) {
    for (var i = 0; i < this.gear.length; i++) {
      var ref = this.gear[i];
      var item = game.weapons[i];
      ref.el.classList.remove("r-common", "r-rare", "r-epic", "r-legend");
      if (item) {
        ref.el.classList.add("r-" + item.rarity);
        ref.el.classList.toggle("active", i === game.weaponIndex);
        ref.glyph.textContent = item.glyph;
        ref.name.textContent = item.name;
        ref.power.textContent = "强度 " + item.power;
        ref.el.title = item.name + "（" + item.rarityName + "）\n" + (item.desc || "") +
          "\n伤害 " + U.fixed(item.dmgMul * 100, 0) + "% · 攻速 " + U.fixed(item.base.aspd, 2);
      } else {
        ref.el.classList.add("empty");
        ref.glyph.textContent = "·";
        ref.name.textContent = "空";
        ref.power.textContent = "";
        ref.el.title = "击败精英或开启宝箱可获得武器";
      }
      if (item) ref.el.classList.remove("empty");
    }
    this.lastWeaponIndex = game.weaponIndex;
    this.lastWeaponCount = game.weapons.length;
    this.els.swapBtn.classList.toggle("no-swap", game.weapons.length < 2);
    if (this.els.swapBtn) {
      this.els.swapBtn.title = game.weapons.length < 2
        ? "需要两把武器才能切换"
        : "切换武器（E）";
    }
  };

  UI.refreshSkill = function (game) {
    var p = game.player;
    if (!p || !p.skills.length) return;
    var sets = [
      [this.els.skillBtn, this.els.skillGlyph, this.els.skillName, this.els.skillCd],
      [this.els.skillBtn2, this.els.skillGlyph2, this.els.skillName2, this.els.skillCd2],
      [this.els.skillBtn3, this.els.skillGlyph3, this.els.skillName3, this.els.skillCd3]
    ];
    for (var i = 0; i < sets.length; i++) {
      var btn = sets[i][0];
      if (!btn) continue;
      var sk = p.skills[i];
      if (!sk) {
        btn.classList.add("hidden-skill");
        continue;
      }
      btn.classList.remove("hidden-skill");
      var def = sk.def;
      sets[i][1].textContent = def.glyph;
      sets[i][2].textContent = def.name;
      btn.title = def.name + " · " + def.desc + "（能量 " + def.energy + "）";
    }
  };

  /* ---------------------------- 事件绑定 ---------------------------- */

  UI.bind = function () {
    var self = this;
    var game = this.game;
    var e = this.els;

    e.startBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.startRun();
    });

    e.newRunBtn.addEventListener("click", function () {
      if (!self.armNewRun) {
        self.armNewRun = true;
        e.newRunBtn.textContent = "确认舍弃？再次点击";
        e.newRunBtn.style.color = "#e2605a";
        clearTimeout(self.armTimer);
        self.armTimer = setTimeout(function () {
          self.armNewRun = false;
          e.newRunBtn.textContent = "舍弃存档 · 重新开始";
          e.newRunBtn.style.color = "";
        }, 4000);
        return;
      }
      self.armNewRun = false;
      clearTimeout(self.armTimer);
      e.newRunBtn.textContent = "舍弃存档 · 重新开始";
      e.newRunBtn.style.color = "";
      game.discardSave();
      self.refreshClasses();
      self.toast("存档已舍弃 · 重新选择行者", "");
    });

    e.retryBtn.addEventListener("click", function () {
      self.hide("gameoverOverlay");
      game.startNewRun();
    });

    e.resumeBtn.addEventListener("click", function () {
      if (game.paused) game.togglePause();
    });
    e.pauseHelpBtn.addEventListener("click", function () { self.openHelp(); });
    e.pauseBtn.addEventListener("click", function () {
      if (self.sheetOpen || self.bagOpen || self.mapOpen || self.eventOpen) return;
      game.togglePause();
    });
    e.speedBtn.addEventListener("click", function () { game.cycleSpeed(); });
    e.muteBtn.addEventListener("click", function () { game.toggleMute(); });
    e.fullBtn.addEventListener("click", function () { self.toggleFullscreen(); });

    e.ultBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.castUltimate();
    });

    e.attackBtn.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      G.Sound.unlock();
      if (game.state === "playing" && !game.paused && !game.modalOpen) {
        game.input.attackBtnHeld = true;
        game.playerAttack();
      }
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) {
      e.attackBtn.addEventListener(name, function () { game.input.attackBtnHeld = false; });
    });
    window.addEventListener("pointerup", function () {
      game.input.attackBtnHeld = false;
    });

    e.rollBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.castRoll();
    });
    [e.skillBtn, e.skillBtn2, e.skillBtn3].forEach(function (btn, idx) {
      if (!btn) return;
      btn.addEventListener("click", function () {
        G.Sound.unlock();
        game.castSkill(idx);
      });
    });
    e.flaskBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.useFlask();
    });
    e.swapBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.swapWeapon();
    });
    e.interactBtn.addEventListener("click", function () {
      G.Sound.unlock();
      game.interact();
    });

    e.campBtn.addEventListener("click", function () { self.openCamp(); });
    e.helpBtn.addEventListener("click", function () { self.openHelp(); });
    e.forgeFacilityBtn.addEventListener("click", function () { self.openForge(); });
    e.marketFacilityBtn.addEventListener("click", function () { self.openMarket(); });
    e.campFacilityBtn.addEventListener("click", function () { self.openCamp(); });
    e.helpFacilityBtn.addEventListener("click", function () { self.openHelp(); });
    e.hubHeirloomBtn.addEventListener("click", function () { self.openForge(); });
    e.forgeBtn.addEventListener("click", function () { self.forge(); });
    e.campReturnBtn.addEventListener("click", function () {
      self.hide("gameoverOverlay");
      game.returnToCamp();
    });
    e.extractConfirmBtn.addEventListener("click", function () { self.confirmExtract(); });
    e.extractDeeperBtn.addEventListener("click", function () { self.declineExtract(); });
    e.extractClose.addEventListener("click", function () { self.closeExtract(); });
    e.extractOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.extractOverlay) self.closeExtract();
    });
    e.exrRetryBtn.addEventListener("click", function () {
      self.closeExtractResult();
      game.startNewRun();
    });
    e.exrCampBtn.addEventListener("click", function () {
      self.closeExtractResult();
      game.returnToCamp();
    });
    e.sheetBtn.addEventListener("click", function () { self.toggleSheet(); });
    e.bagBtn.addEventListener("click", function () { self.toggleBag(); });
    e.mapBtn.addEventListener("click", function () { self.toggleStageMap(); });
    e.eventClose.addEventListener("click", function () { self.closeEvent(); });
    e.eventOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.eventOverlay) self.closeEvent();
    });
    e.campClose.addEventListener("click", function () { self.closeCamp(); });
    e.helpClose.addEventListener("click", function () { self.closeHelp(); });
    e.shopClose.addEventListener("click", function () { self.closeShop(); });
    e.marketClose.addEventListener("click", function () { self.closeMarket(); });
    e.forgeClose.addEventListener("click", function () { self.closeForge(); });
    e.sheetClose.addEventListener("click", function () { self.closeSheet(); });
    e.bagClose.addEventListener("click", function () { self.closeBag(); });
    e.mapClose.addEventListener("click", function () { self.closeStageMap(); });

    e.campOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.campOverlay) self.closeCamp();
    });
    e.helpOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.helpOverlay) self.closeHelp();
    });
    e.shopOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.shopOverlay) self.closeShop();
    });
    e.marketOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.marketOverlay) self.closeMarket();
    });
    e.forgeOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.forgeOverlay) self.closeForge();
    });
    e.sheetOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.sheetOverlay) self.closeSheet();
    });
    e.bagOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.bagOverlay) self.closeBag();
    });
    e.mapOverlay.addEventListener("click", function (ev) {
      if (ev.target === e.mapOverlay) self.closeStageMap();
    });

    document.addEventListener("fullscreenchange", function () {
      e.fullBtn.classList.toggle("on", !!document.fullscreenElement);
    });
  };

  /* ---------------------------- 弹窗 ---------------------------- */

  UI.show = function (id) {
    var el = $(id);
    if (el) el.classList.remove("hidden");
  };

  UI.hide = function (id) {
    var el = $(id);
    if (el) el.classList.add("hidden");
  };

  UI.syncModal = function () {
    if (!this.game) return;
    this.game.setModal(this.campOpen || this.helpOpen || this.shopOpen || this.sheetOpen ||
      this.bagOpen || this.mapOpen || this.eventOpen || this.forgeOpen || this.marketOpen ||
      this.extractOpen || this.extractResultOpen);
  };

  UI.openCamp = function () {
    if (this.game.state === "gameover" || this.eventOpen) return;
    if (this.mapOpen && !this.closeStageMap()) return;
    this.closeHelp();
    this.closeShop();
    this.closeSheet();
    this.closeBag();
    this.closeForge();
    this.closeMarket();
    this.campOpen = true;
    this.refreshCamp(this.game);
    this.show("campOverlay");
    this.syncModal();
  };

  UI.closeCamp = function () {
    this.campOpen = false;
    this.hide("campOverlay");
    this.syncModal();
    if (this.game && this.game.state === "menu") this.refreshHub(this.game);
  };

  UI.openHelp = function () {
    if (this.game.state === "gameover" || this.eventOpen) return;
    if (this.mapOpen && !this.closeStageMap()) return;
    this.closeCamp();
    this.closeShop();
    this.closeSheet();
    this.closeBag();
    this.closeForge();
    this.closeMarket();
    this.helpOpen = true;
    this.show("helpOverlay");
    this.syncModal();
  };

  UI.closeHelp = function () {
    this.helpOpen = false;
    this.hide("helpOverlay");
    this.syncModal();
    if (this.game && this.game.state === "menu") this.refreshHub(this.game);
  };

  UI.openShop = function (game) {
    if (this.eventOpen) return;
    if (this.mapOpen && !this.closeStageMap()) return;
    this.closeCamp();
    this.closeHelp();
    this.closeSheet();
    this.closeBag();
    this.closeForge();
    this.closeMarket();
    this.shopOpen = true;
    this.refreshShop(game);
    this.show("shopOverlay");
    this.syncModal();
  };

  UI.closeShop = function () {
    this.shopOpen = false;
    this.hide("shopOverlay");
    this.syncModal();
  };

  UI.openForge = function () {
    var game = this.game;
    if (!game || game.state !== "menu") return;
    this.closeCamp();
    this.closeHelp();
    this.closeShop();
    this.closeMarket();
    this.closeSheet();
    this.closeBag();
    this.forgeOpen = true;
    this.forgeArmMelt = -1;
    this.refreshForge(game);
    this.show("forgeOverlay");
    this.syncModal();
  };

  UI.closeForge = function () {
    this.forgeOpen = false;
    this.forgeArmMelt = -1;
    this.hide("forgeOverlay");
    this.syncModal();
    if (this.game && this.game.state === "menu") this.refreshHub(this.game);
  };

  UI.openMarket = function () {
    var game = this.game;
    if (!game || game.state !== "menu") return;
    this.closeCamp();
    this.closeHelp();
    this.closeShop();
    this.closeForge();
    this.closeSheet();
    this.closeBag();
    this.marketOpen = true;
    this.refreshMarket(game);
    this.show("marketOverlay");
    this.syncModal();
  };

  UI.closeMarket = function () {
    this.marketOpen = false;
    this.hide("marketOverlay");
    this.syncModal();
    if (this.game && this.game.state === "menu") this.refreshHub(this.game);
  };

  UI.closeTop = function () {
    if (this.extractResultOpen) {
      this.closeExtractResult();
      this.game.returnToCamp();
      return true;
    }
    if (this.extractOpen) { return this.closeExtract(); }
    if (this.mapOpen) { return this.closeStageMap(); }
    if (this.eventOpen) { return this.closeEvent(); }
    if (this.forgeOpen) { this.closeForge(); return true; }
    if (this.marketOpen) { this.closeMarket(); return true; }
    if (this.shopOpen) { this.closeShop(); return true; }
    if (this.helpOpen) { this.closeHelp(); return true; }
    if (this.campOpen) { this.closeCamp(); return true; }
    if (this.sheetOpen) { this.closeSheet(); return true; }
    if (this.bagOpen) { this.closeBag(); return true; }
    if (this.game.state === "playing" && this.game.paused) {
      this.game.togglePause();
      return true;
    }
    return false;
  };

  /* ---------------------------- 行者档案 ---------------------------- */

  UI.openSheet = function () {
    var game = this.game;
    if (!game || game.state !== "playing" || game.paused) return false;
    if (this.extractOpen || this.extractResultOpen) return false;
    if (this.campOpen || this.helpOpen || this.shopOpen || this.bagOpen || this.mapOpen || this.eventOpen) return false;
    this.sheetOpen = true;
    this.renderSheet(game);
    this.show("sheetOverlay");
    this.syncModal();
    return true;
  };

  UI.closeSheet = function () {
    if (!this.sheetOpen) return;
    this.sheetOpen = false;
    this.hide("sheetOverlay");
    this.syncModal();
  };

  UI.toggleSheet = function () {
    if (this.sheetOpen) { this.closeSheet(); return true; }
    return this.openSheet();
  };

  /* ---------------------------- 行囊与装备 ---------------------------- */

  UI.openBag = function () {
    var game = this.game;
    if (!game || game.state !== "playing" || game.paused) return false;
    if (this.extractOpen || this.extractResultOpen) return false;
    if (this.campOpen || this.helpOpen || this.shopOpen || this.sheetOpen || this.mapOpen || this.eventOpen) return false;
    this.bagOpen = true;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    clearTimeout(this.bagArmTimer);
    this.bagMessage("", "");
    this.renderBag(game);
    this.show("bagOverlay");
    this.syncModal();
    return true;
  };

  UI.closeBag = function () {
    if (!this.bagOpen) return;
    this.bagOpen = false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    clearTimeout(this.bagArmTimer);
    this.hide("bagOverlay");
    this.syncModal();
  };

  UI.toggleBag = function () {
    if (this.bagOpen) { this.closeBag(); return true; }
    return this.openBag();
  };

  /* ---------------------------- 远征地图 ---------------------------- */

  UI.stageState = function (game, floor) {
    if (floor > game.runHighest) return "locked";
    if (floor === game.floor && !game.pendingFloor) return "current";
    if (floor < game.runHighest) return "cleared";
    return "next";
  };

  UI.stageStateLabel = function (game, floor, state) {
    if (state === "locked") return "未解锁";
    if (state === "current") return floor < game.runHighest ? "重访中" : "当前关卡";
    if (state === "cleared") return "已通关";
    return "可进入";
  };

  UI.openStageMap = function (game, opts) {
    if (!game || game.state !== "playing") return false;
    if (this.eventOpen) return false;
    opts = opts || {};
    this.closeCamp();
    this.closeHelp();
    this.closeShop();
    this.closeSheet();
    this.closeBag();
    this.mapOpen = true;
    this.mapMandatory = !!(opts.mandatory || game.pendingFloor);
    this.mapIntro = !!opts.intro;
    var sel = Number(opts.select);
    if (!sel) sel = game.pendingFloor ? game.runHighest : game.floor;
    this.mapSel = Math.max(1, Math.min(game.runHighest, Math.floor(sel) || 1));
    this.renderStageMap(game);
    this.show("mapOverlay");
    this.syncModal();
    return true;
  };

  UI.closeStageMap = function () {
    if (!this.mapOpen) return false;
    if (this.mapMandatory) return false;
    this.mapOpen = false;
    this.mapIntro = false;
    this.hide("mapOverlay");
    this.syncModal();
    return true;
  };

  UI.toggleStageMap = function () {
    if (this.mapOpen) return this.closeStageMap();
    var game = this.game;
    if (!game || game.state !== "playing" || game.paused || this.eventOpen) return false;
    if (this.extractOpen || this.extractResultOpen) return false;
    if (game.expedition) {
      this.toast("本次远征是一整条长路 · 一路向东直到首领门", "");
      return false;
    }
    if (!game.room || game.room.type !== "start") {
      this.toast("只能在关卡起点查看远征地图", "");
      return false;
    }
    return this.openStageMap(game, null);
  };

  UI.enterSelectedStage = function () {
    var game = this.game;
    if (!game || !this.mapOpen) return false;
    var floor = this.mapSel;
    if (floor > game.runHighest) {
      this.stageMapMessage("尚未解锁 · 先通关前一关", "danger");
      return false;
    }
    if (!game.enterStage(floor)) return false;
    this.mapOpen = false;
    this.mapMandatory = false;
    this.mapIntro = false;
    this.hide("mapOverlay");
    this.syncModal();
    this.refreshGear(game);
    this.refreshSkill(game);
    return true;
  };

  UI.stageMapMessage = function (text, kind) {
    var el = this.els.mapMsg;
    if (!el) return;
    clearTimeout(this.mapMsgTimer);
    el.textContent = text || "";
    el.className = "map-msg" + (kind ? " " + kind : "");
    if (text) {
      this.mapMsgTimer = setTimeout(function () {
        el.textContent = "";
        el.className = "map-msg";
      }, 3200);
    }
  };

  UI.renderStageMap = function (game) {
    var e = this.els;
    var ref = Math.max(game.floor, game.runHighest);
    var refInfo = game.stageInfo(ref);
    var round = refInfo.round;
    var per = G.MAP.stagesPerChapter;
    var roundSize = G.MAP.roundSize || per * G.BIOMES.length;
    var frontierIdx = (Math.max(1, game.runHighest) - 1) % roundSize;
    var pct = Math.round((frontierIdx + 1) / roundSize * 100);
    var selInfo = game.stageInfo(this.mapSel);

    e.mapRound.textContent = "第 " + round + " 轮";
    e.mapSub.textContent = "第 " + selInfo.round + " 轮 · " + selInfo.biome.name + " · 选择下一段远征";
    e.mapProgress.textContent = game.pendingFloor
      ? "下一关 " + game.stageInfo(game.runHighest).label
      : "解锁至 " + game.stageInfo(game.runHighest).label;
    e.mapProgressPct.textContent = pct + "%";
    e.mapProgressFill.style.width = pct + "%";
    e.mapClose.style.display = this.mapMandatory ? "none" : "";
    e.mapNote.innerHTML = this.mapMandatory
      ? "首领已倒下 · 必须选择下一关继续远征"
      : "已通关关卡可重访刷取装备，进入关卡不会丢失当前构筑 · <kbd>T</kbd> 关闭";

    clear(e.mapChapters);
    var chapterNums = ["一", "二", "三", "四", "五"];
    var stageNums = ["Ⅰ", "Ⅱ", "Ⅲ"];
    for (var c = 0; c < G.MAP.chapters; c++) {
      var biome = G.BIOMES[c % G.BIOMES.length];
      var card = mk("section", "map-chapter");
      card.style.setProperty("--ch", biome.accent || biome.trim);
      var head = mk("header", "map-ch-head");
      var crest = mk("span", "map-ch-crest", chapterNums[c] || (c + 1));
      var title = mk("div", "map-ch-title");
      title.appendChild(mk("h4", null, biome.name));
      title.appendChild(mk("p", null, "守关 · " + (G.BOSSES[biome.boss] ? G.BOSSES[biome.boss].name : "首领")));
      var count = mk("span", "map-ch-count");
      head.appendChild(crest);
      head.appendChild(title);
      head.appendChild(count);
      card.appendChild(head);

      var route = mk("div", "map-route");
      route.appendChild(mk("i", "map-route-line"));
      var nodes = mk("div", "map-nodes");
      var allLocked = true;
      var clearedCount = 0;
      var chapterSelected = selInfo.chapterIndex === c;
      for (var s = 0; s < per; s++) {
        var floor = game.stageFloor(c, s, round);
        var state = this.stageState(game, floor);
        if (state !== "locked") allLocked = false;
        if (state === "cleared") clearedCount++;
        var node = mk("button", "map-node " + state + (floor === this.mapSel ? " active" : ""));
        node.type = "button";
        node.dataset.floor = String(floor);
        var medal = mk("span", "map-node-medal");
        medal.appendChild(mk("b", null, stageNums[s] || String(s + 1)));
        if (state === "cleared") medal.appendChild(mk("i", "map-node-check", "✓"));
        node.appendChild(medal);
        var info = mk("span", "map-node-info");
        info.appendChild(mk("b", null, (c + 1) + "-" + (s + 1)));
        info.appendChild(mk("em", null, this.stageStateLabel(game, floor, state)));
        node.appendChild(info);
        var mod = game.floorModifier(floor);
        if (mod && state !== "locked") {
          var dot = mk("span", "map-node-mod", mod.glyph);
          dot.style.borderColor = mod.color;
          dot.style.color = mod.color;
          dot.title = mod.name + " · " + mod.desc;
          node.appendChild(dot);
        }
        if (state === "locked") node.disabled = true;
        (function (target, self) {
          node.addEventListener("click", function () {
            self.mapSel = target;
            self.renderStageMap(game);
          });
        })(floor, this);
        nodes.appendChild(node);
      }
      route.appendChild(nodes);
      count.textContent = clearedCount + " / " + per;
      if (allLocked) card.classList.add("locked");
      else if (clearedCount >= per) card.classList.add("complete");
      if (chapterSelected) card.classList.add("focused");
      card.appendChild(route);
      e.mapChapters.appendChild(card);
    }

    this.renderStageDetail(game);
  };

  UI.renderStageDetail = function (game) {
    var host = this.els.mapDetail;
    clear(host);
    var floor = this.mapSel;
    var info = game.stageInfo(floor);
    var mod = game.floorModifier(floor);
    var state = this.stageState(game, floor);
    var biome = info.biome;
    var boss = G.BOSSES[biome.boss];

    host.style.setProperty("--ch", biome.accent || biome.trim);
    var hero = mk("div", "map-detail-hero");
    hero.appendChild(mk("span", "map-detail-medal", ["Ⅰ", "Ⅱ", "Ⅲ"][info.stage - 1] || String(info.stage)));
    var heroBody = mk("div", "map-detail-hero-body");
    heroBody.appendChild(mk("p", "map-detail-kicker", "第 " + info.round + " 轮 · 第 " + info.chapter + " 章 · 第 " + info.stage + " 关"));
    heroBody.appendChild(mk("h4", "map-detail-title", info.label + " · " + biome.name));
    heroBody.appendChild(mk("p", "map-detail-sub", biome.sub));
    hero.appendChild(heroBody);
    host.appendChild(hero);

    var statusRow = mk("div", "map-status-row");
    var pill = mk("span", "map-status " + state, this.stageStateLabel(game, floor, state));
    statusRow.appendChild(pill);
    statusRow.appendChild(mk("span", "map-status-fact", "首领 · " + (boss ? boss.name : "未知")));
    var hazard = G.HAZARDS[biome.id];
    if (hazard) statusRow.appendChild(mk("span", "map-status-fact", "机关 · " + hazard.name));
    host.appendChild(statusRow);

    var threat = Math.max(1, Math.min(5, 1 + info.chapterIndex + (info.stage >= 2 ? 1 : 0) + (mod ? 1 : 0)));
    var threatRow = mk("div", "map-threat-row");
    threatRow.appendChild(mk("span", "map-section-label", "威胁"));
    var threatPips = mk("span", "map-threat-pips");
    for (var tp = 0; tp < 5; tp++) threatPips.appendChild(mk("i", tp < threat ? "on" : ""));
    threatRow.appendChild(threatPips);
    threatRow.appendChild(mk("em", "map-threat-label", ["低", "中", "高", "极高", "致命"][threat - 1]));
    host.appendChild(threatRow);

    if (mod) {
      var modCard = mk("div", "map-mod-card");
      modCard.style.setProperty("--mod", mod.color);
      modCard.appendChild(mk("span", "map-mod-glyph", mod.glyph));
      var modBody = mk("div", "map-mod-body");
      modBody.appendChild(mk("b", null, "本关词缀 · " + mod.name));
      modBody.appendChild(mk("em", null, mod.desc));
      modCard.appendChild(modBody);
      host.appendChild(modCard);
    }

    var foes = (biome.pool || []).map(function (id) {
      return G.MONSTERS[id] ? G.MONSTERS[id].name : id;
    }).slice(0, 4);
    if (foes.length) {
      host.appendChild(mk("p", "map-section-label", "出没"));
      var foeList = mk("div", "map-foe-list");
      for (var f = 0; f < foes.length; f++) foeList.appendChild(mk("span", "map-foe", foes[f]));
      host.appendChild(foeList);
    }

    host.appendChild(mk("p", "map-section-label", "关卡结构"));
    var railWrap = mk("div", "map-depth-wrap");
    var rail = mk("div", "map-depth-rail");
    for (var dp = 1; dp <= C.room.bossDepth; dp++) {
      var pip = mk("i", dp === C.room.bossDepth ? "boss" : "", dp === C.room.bossDepth ? "王" : String(dp));
      rail.appendChild(pip);
    }
    railWrap.appendChild(rail);
    railWrap.appendChild(mk("em", null, C.room.bossDepth + " 层 · 第 " + C.room.bossDepth + " 层为首领战"));
    host.appendChild(railWrap);

    host.appendChild(mk("p", "map-section-label", "可能收获"));
    var rewards = mk("div", "map-reward-grid");
    var rewardData = [
      ["金", "金币经验"],
      ["装", "武器掉落"],
      ["福", "三选祝福"],
      ["王", "首领遗物"]
    ];
    for (var rw = 0; rw < rewardData.length; rw++) {
      var rc = mk("span", "map-reward");
      rc.appendChild(mk("i", null, rewardData[rw][0]));
      rc.appendChild(mk("em", null, rewardData[rw][1]));
      rewards.appendChild(rc);
    }
    host.appendChild(rewards);

    var btn = mk("button", "map-enter");
    btn.type = "button";
    if (state === "locked") {
      btn.textContent = "尚未解锁";
      btn.disabled = true;
    } else if (state === "next" || (state === "current" && floor > game.runHighest)) {
      btn.textContent = "进入下一关 · " + info.label;
    } else if (state === "cleared") {
      btn.textContent = "重访此关 · " + info.label;
    } else {
      btn.textContent = "进入关卡 · " + info.label;
    }
    var self = this;
    btn.addEventListener("click", function () { self.enterSelectedStage(); });
    var foot = mk("div", "map-detail-foot");
    foot.appendChild(btn);
    foot.appendChild(mk("p", "map-detail-hint",
      state === "locked" ? "通关「" + game.stageInfo(Math.max(1, floor - 1)).label + "」后解锁"
        : game.pendingFloor ? "选择后远征立即继续，进入下一关会恢复 35% 生命与药剂"
          : "已通关关卡可随时重访，构筑与行囊保持不变"));
    host.appendChild(foot);

    if (this.mapIntro) {
      this.stageMapMessage("远征开始 · 选择关卡进入", "");
      this.mapIntro = false;
    } else if (game.pendingFloor) {
      this.stageMapMessage("首领已倒下 · 选择下一关", "gold");
    }
  };

  UI.bagMessage = function (text, kind) {
    var el = this.els.bagMsg;
    if (!el) return;
    clearTimeout(this.bagMsgTimer);
    el.textContent = text;
    el.className = "bag-msg" + (kind ? " " + kind : "");
    if (!text) return;
    this.bagMsgTimer = setTimeout(function () {
      el.textContent = "";
      el.className = "bag-msg";
    }, 2600);
  };

  UI.equipSelected = function (game) {
    var idx = this.bagSel;
    var w = game.bag[idx];
    if (!w) return false;
    if (!game.equipFromBag(idx, game.weaponIndex)) return false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    clearTimeout(this.bagArmTimer);
    this.renderBag(game);
    this.refreshGear(game);
    this.bagMessage("已装备 · " + w.name, "gold");
    return true;
  };

  UI.salvageSelected = function (game) {
    var idx = this.bagSel;
    var w = game.bag[idx];
    if (!w) return false;
    if (this.bagArmSalvage !== idx) {
      this.bagArmSalvage = idx;
      this.renderBag(game);
      G.Sound.play("click");
      clearTimeout(this.bagArmTimer);
      this.bagArmTimer = setTimeout(function () {
        UI.bagArmSalvage = -1;
        if (UI.bagOpen) UI.renderBag(game);
      }, 2600);
      return true;
    }
    var gain = game.salvageBag(idx);
    if (!gain) return false;
    clearTimeout(this.bagArmTimer);
    this.bagArmSalvage = -1;
    this.bagSel = -1;
    this.renderBag(game);
    this.refreshGear(game);
    this.bagMessage("分解 · " + w.name + " · +" + U.fmt(gain) + " 金币", "gold");
    return true;
  };

  UI.renderBag = function (game) {
    var e = this.els;
    var p = game.player;
    if (!p || !p.def) return;
    var def = p.def;

    var cv = e.bagPortrait;
    if (cv.getAttribute("data-hero") !== def.id) {
      G.Art.drawPortrait(cv, def);
      cv.setAttribute("data-hero", def.id);
    }
    e.bagHeroName.textContent = def.name;
    e.bagHeroClass.textContent = def.cls + " · " + def.title;
    e.bagHeroLv.textContent = "Lv." + game.level;
    e.bagGold.textContent = U.fmt(game.gold);
    e.bagCount.textContent = game.bag.length + " / " + C.bagSize;

    var slots = e.bagSlots;
    slots.innerHTML = "";
    for (var i = 0; i < 2; i++) {
      (function (slotIdx, weapon) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "bag-slot" + (slotIdx === game.weaponIndex ? " active" : "") + (weapon ? "" : " empty");
        if (weapon) card.style.setProperty("--rare", weapon.color || "#e9c98b");
        card.disabled = !weapon;

        var glyph = document.createElement("span");
        glyph.className = "bs-glyph";
        glyph.textContent = weapon ? weapon.glyph : "·";

        var body = document.createElement("span");
        body.className = "bs-body";
        var name = document.createElement("b");
        name.textContent = weapon ? weapon.name : "空置";
        var sub = document.createElement("em");
        sub.textContent = weapon
          ? weapon.rarityName + (weapon.tier > 1 ? " +" + weapon.tier : "") + " · 强度 " + weapon.power
          : "从行囊中装备兵刃";
        body.appendChild(name);
        body.appendChild(sub);

        var tag = document.createElement("span");
        tag.className = "bs-tag";
        tag.textContent = slotIdx === game.weaponIndex ? "当前" : "待命";

        card.appendChild(glyph);
        card.appendChild(body);
        card.appendChild(tag);
        card.addEventListener("click", function () {
          if (!game.selectWeaponSlot(slotIdx)) return;
          UI.bagSel = -1;
          UI.bagArmSalvage = -1;
          UI.renderBag(game);
        });
        slots.appendChild(card);
      })(i, game.weapons[i]);
    }

    var stats = e.bagStats;
    stats.innerHTML = "";
    var S = p.stats;
    [["生命上限", Math.round(S.maxHp)],
      ["攻击力", Math.round(S.atk)],
      ["护甲", Math.round(S.def)],
      ["暴击率", Math.round(S.crit * 100) + "%"],
      ["攻速", U.fixed(S.aspd, 2) + "×"],
      ["移动速度", Math.round(S.moveSpeed)]].forEach(function (row) {
      var cell = document.createElement("div");
      cell.className = "bag-stat";
      var label = document.createElement("em");
      label.textContent = row[0];
      var value = document.createElement("b");
      value.textContent = String(row[1]);
      cell.appendChild(label);
      cell.appendChild(value);
      stats.appendChild(cell);
    });

    var grid = e.bagGrid;
    grid.innerHTML = "";
    for (var b = 0; b < C.bagSize; b++) {
      (function (bagIdx, weapon) {
        if (!weapon) {
          var empty = document.createElement("div");
          empty.className = "bag-cell empty";
          grid.appendChild(empty);
          return;
        }
        var cell = document.createElement("button");
        cell.type = "button";
        cell.className = "bag-cell r-" + weapon.rarity + (bagIdx === UI.bagSel ? " selected" : "");
        cell.style.setProperty("--rare", weapon.color || "#e9c98b");
        cell.title = weapon.name + " · " + weapon.rarityName +
          (weapon.tier > 1 ? " +" + weapon.tier : "") +
          "\n伤害 " + Math.round(weapon.dmgMul * 100) + "% · 攻速 " + U.fixed(weapon.base.aspd, 2) +
          "\n强度 " + weapon.power + (weapon.desc ? "\n" + weapon.desc : "");

        var glyph = document.createElement("span");
        glyph.className = "bc-glyph";
        glyph.textContent = weapon.glyph;
        var label = document.createElement("span");
        label.className = "bc-name";
        label.textContent = weapon.name;
        cell.appendChild(glyph);
        cell.appendChild(label);

        cell.addEventListener("click", function () {
          UI.bagSel = UI.bagSel === bagIdx ? -1 : bagIdx;
          UI.bagArmSalvage = -1;
          clearTimeout(UI.bagArmTimer);
          UI.renderBag(game);
          G.Sound.play("click");
        });
        grid.appendChild(cell);
      })(b, game.bag[b]);
    }

    var host = e.bagDetail;
    host.innerHTML = "";
    var sel = game.bag[this.bagSel];
    if (!sel) {
      var tip = document.createElement("p");
      tip.className = "bag-detail-empty";
      tip.textContent = game.bag.length
        ? "选择一件兵刃查看详情，再决定装备或分解。"
        : "行囊空空如也。击败精英、开启宝箱或光顾商人可获得兵刃。";
      host.appendChild(tip);
      return;
    }

    var head = document.createElement("div");
    head.className = "bag-detail-head";
    head.style.setProperty("--rare", sel.color || "#e9c98b");
    var hglyph = document.createElement("span");
    hglyph.className = "bd-glyph";
    hglyph.textContent = sel.glyph;
    var hbody = document.createElement("div");
    var hname = document.createElement("b");
    hname.textContent = sel.name;
    var hrare = document.createElement("em");
    hrare.textContent = sel.rarityName + (sel.tier > 1 ? " · +" + sel.tier : "");
    hbody.appendChild(hname);
    hbody.appendChild(hrare);
    head.appendChild(hglyph);
    head.appendChild(hbody);

    var desc = document.createElement("p");
    desc.className = "bag-detail-desc";
    desc.textContent = sel.desc || "";

    var meta = document.createElement("div");
    meta.className = "bag-detail-meta";
    [["伤害", Math.round(sel.dmgMul * 100) + "%"],
      ["攻速", U.fixed(sel.base.aspd, 2)],
      ["强度", sel.power]].forEach(function (row) {
      var span = document.createElement("span");
      span.textContent = row[0] + " ";
      var b = document.createElement("b");
      b.textContent = String(row[1]);
      span.appendChild(b);
      meta.appendChild(span);
    });
    var current = game.weapons[game.weaponIndex];
    if (current) {
      var delta = sel.power - current.power;
      var cmp = document.createElement("span");
      cmp.className = "bag-cmp" + (delta > 0 ? " up" : delta < 0 ? " down" : "");
      cmp.textContent = delta === 0 ? "与当前槽位强度持平" : "较当前槽位 " + (delta > 0 ? "+" : "") + delta + " 强度";
      meta.appendChild(cmp);
    }

    var actions = document.createElement("div");
    actions.className = "bag-actions";
    var equip = document.createElement("button");
    equip.type = "button";
    equip.className = "bag-act primary";
    equip.textContent = "装备到兵刃" + (game.weaponIndex === 0 ? "一" : "二");
    equip.addEventListener("click", function () { UI.equipSelected(game); });

    var salvage = document.createElement("button");
    salvage.type = "button";
    salvage.className = "bag-act danger" + (this.bagArmSalvage === this.bagSel ? " arm" : "");
    salvage.textContent = (this.bagArmSalvage === this.bagSel ? "确认分解 · +" : "分解 · +") +
      U.fmt(game.salvageValue(sel)) + " 金币";
    salvage.addEventListener("click", function () { UI.salvageSelected(game); });

    actions.appendChild(equip);
    actions.appendChild(salvage);

    host.appendChild(head);
    if (sel.desc) host.appendChild(desc);
    host.appendChild(meta);
    host.appendChild(actions);
  };

  UI.renderSheet = function (game) {
    var e = this.els;
    var p = game.player;
    if (!p || !p.def) return;
    var def = p.def;

    var cv = e.sheetPortrait;
    if (cv.getAttribute("data-hero") !== def.id) {
      G.Art.drawPortrait(cv, def);
      cv.setAttribute("data-hero", def.id);
    }

    e.sheetName.textContent = def.name;
    e.sheetClass.textContent = def.cls + " · " + def.title;
    e.sheetLv.textContent = "Lv." + game.level;

    var xpRatio = game.xpNeed > 0 ? U.clamp(game.xp / game.xpNeed, 0, 1) : 0;
    e.sheetXpFill.style.width = (xpRatio * 100).toFixed(1) + "%";
    e.sheetXpText.textContent = Math.floor(game.xp) + " / " + game.xpNeed;

    var hpRatio = p.maxHp > 0 ? U.clamp(p.hp / p.maxHp, 0, 1) : 0;
    e.sheetHpFill.style.width = (hpRatio * 100).toFixed(1) + "%";
    e.sheetHp.textContent = Math.ceil(Math.max(0, p.hp)) + " / " + Math.round(p.maxHp);

    var S = p.stats;
    var reduction = -S.dmgTaken;
    var reductionTxt = (reduction >= 0 ? "" : "+") + Math.round(Math.abs(reduction) * 100) + "%";
    var rows = [
      ["生命上限", Math.round(S.maxHp)],
      ["攻击力", Math.round(S.atk)],
      ["护甲", Math.round(S.def)],
      ["攻速倍率", U.fixed(S.aspd, 2) + "×"],
      ["暴击率", Math.round(S.crit * 100) + "%"],
      ["暴击伤害", U.fixed(S.critDmg, 2) + "×"],
      ["生命回复", U.fixed(S.regen, 1) + "/秒"],
      ["吸血", Math.round(S.lifesteal * 100) + "%"],
      ["反伤", Math.round(S.thorns * 100) + "% 攻击"],
      ["技能强度", U.fixed(S.skillPower, 2) + "×"],
      ["冷却缩减", Math.round(S.cdr * 100) + "%"],
      ["急速", Math.round(S.haste * 100) + "%"],
      ["减伤", reductionTxt],
      ["移动速度", Math.round(S.moveSpeed)],
      ["龙焰充能", U.fixed(S.ultGain, 2) + "×"],
      ["龙焰威力", U.fixed(S.ultPower, 2) + "×"],
      ["双击概率", S.twin > 0 ? Math.round(S.twin * 100) + "%" : "—"],
      ["处决伤害", S.execute > 0 ? "+" + Math.round(S.execute * 100) + "%" : "—"],
      ["全伤害加成", S.dmgPct > 0 ? "+" + Math.round(S.dmgPct * 100) + "%" : "—"],
      ["不灭", S.undying ? "已激活" : "—"]
    ];
    var grid = e.sheetStats;
    grid.innerHTML = "";
    for (var i = 0; i < rows.length; i++) {
      var cell = document.createElement("div");
      cell.className = "stat-cell";
      var label = document.createElement("em");
      label.textContent = rows[i][0];
      var value = document.createElement("b");
      value.textContent = String(rows[i][1]);
      cell.appendChild(label);
      cell.appendChild(value);
      grid.appendChild(cell);
    }

    var whost = e.sheetWeapons;
    whost.innerHTML = "";
    for (var w = 0; w < game.weapons.length; w++) {
      (function (weapon, idx) {
        var card = document.createElement("div");
        card.className = "sheet-weapon" + (idx === game.weaponIndex ? " active" : "");
        card.style.setProperty("--rare", weapon.color || "#e9c98b");

        var glyph = document.createElement("span");
        glyph.className = "sw-glyph";
        glyph.textContent = weapon.glyph;

        var body = document.createElement("div");
        body.className = "sw-body";
        var head = document.createElement("div");
        head.className = "sw-head";
        var name = document.createElement("b");
        name.textContent = weapon.name;
        var rarity = document.createElement("em");
        rarity.textContent = weapon.rarityName + (weapon.tier > 1 ? " · +" + weapon.tier : "");
        head.appendChild(name);
        head.appendChild(rarity);

        var desc = document.createElement("p");
        desc.className = "sw-desc";
        desc.textContent = weapon.desc || "";

        var meta = document.createElement("div");
        meta.className = "sw-meta";
        [["伤害", Math.round(weapon.dmgMul * 100) + "%"],
          ["攻速", U.fixed(weapon.base.aspd, 2)],
          ["强度", weapon.power]].forEach(function (row) {
          var span = document.createElement("span");
          span.textContent = row[0] + " ";
          var b = document.createElement("b");
          b.textContent = String(row[1]);
          span.appendChild(b);
          meta.appendChild(span);
        });

        body.appendChild(head);
        body.appendChild(desc);
        body.appendChild(meta);

        var tag = document.createElement("span");
        tag.className = "sw-tag";
        tag.textContent = idx === game.weaponIndex ? "当前" : "备用";

        card.appendChild(glyph);
        card.appendChild(body);
        card.appendChild(tag);
        whost.appendChild(card);
      })(game.weapons[w], w);
    }
    if (!game.weapons.length) whost.appendChild(this.emptyNote("尚未持有武器。"));

    var bagBtn = document.createElement("button");
    bagBtn.type = "button";
    bagBtn.className = "sheet-bag-btn";
    var bagBtnLabel = document.createElement("span");
    bagBtnLabel.textContent = "整理行囊 · 装备与分解";
    var bagBtnCount = document.createElement("em");
    bagBtnCount.textContent = game.bag.length + " / " + C.bagSize;
    bagBtn.appendChild(bagBtnLabel);
    bagBtn.appendChild(bagBtnCount);
    bagBtn.addEventListener("click", function () {
      UI.closeSheet();
      UI.openBag();
    });
    whost.appendChild(bagBtn);

    var bhost = e.sheetBoonList;
    bhost.innerHTML = "";
    var total = 0;
    for (var b = 0; b < G.BOONS.length; b++) {
      var boon = G.BOONS[b];
      var count = game.boons[boon.id] || 0;
      if (count <= 0) continue;
      total += count;

      var row = document.createElement("div");
      row.className = "boon-row" + (boon.tier === 2 ? " tier-2" : "");
      var bg = document.createElement("span");
      bg.className = "boon-glyph";
      bg.textContent = boon.glyph;
      var info = document.createElement("div");
      var nameRow = document.createElement("div");
      nameRow.className = "boon-name";
      var bn = document.createElement("b");
      bn.textContent = boon.name;
      var stack = document.createElement("em");
      stack.textContent = "×" + count;
      nameRow.appendChild(bn);
      nameRow.appendChild(stack);
      var bp = document.createElement("p");
      bp.textContent = boon.desc;
      info.appendChild(nameRow);
      info.appendChild(bp);
      var tier = document.createElement("span");
      tier.className = "boon-tier";
      tier.textContent = boon.tier === 2 ? "稀有" : "寻常";
      row.appendChild(bg);
      row.appendChild(info);
      row.appendChild(tier);
      bhost.appendChild(row);
    }
    e.sheetBoonCount.textContent = total + " 层";
    if (total <= 0) {
      bhost.appendChild(this.emptyNote("尚未拾取祝福。清空房间后可从三张卡中选择。"));
    }

    var chost = e.sheetCampList;
    chost.innerHTML = "";
    var campCount = 0;
    for (var c = 0; c < G.CAMP.length; c++) {
      var camp = G.CAMP[c];
      var lv = Math.max(0, Math.floor(Number(game.meta.camp[camp.id]) || 0));
      if (lv <= 0) continue;
      campCount++;
      var chip = document.createElement("div");
      chip.className = "camp-chip";
      var cg = document.createElement("span");
      cg.className = "cc-glyph";
      cg.textContent = camp.glyph;
      var cb = document.createElement("b");
      cb.textContent = camp.name + " Lv." + lv;
      var ce = document.createElement("em");
      ce.textContent = camp.desc + " +" + this.statText(camp.statKey, lv * camp.step);
      chip.appendChild(cg);
      chip.appendChild(cb);
      chip.appendChild(ce);
      chost.appendChild(chip);
    }
    var souls = Math.max(0, Math.floor(Number(game.meta.souls) || 0));
    if (souls > 0) {
      var soulChip = document.createElement("div");
      soulChip.className = "camp-chip soul";
      var sg = document.createElement("span");
      sg.className = "cc-glyph";
      sg.textContent = "魂";
      var sb = document.createElement("b");
      sb.textContent = "龙魂 ×" + U.fmt(souls);
      var se = document.createElement("em");
      se.textContent = "攻击与生命 +" + Math.round(souls * 2) + "%";
      soulChip.appendChild(sg);
      soulChip.appendChild(sb);
      soulChip.appendChild(se);
      chost.appendChild(soulChip);
      campCount++;
    }
    if (!campCount) {
      chost.appendChild(this.emptyNote("尚无营地传承。可在营地用龙魂换取永久强化。"));
    }
  };

  UI.emptyNote = function (text) {
    var p = document.createElement("p");
    p.className = "sheet-empty";
    p.textContent = text;
    return p;
  };

  UI.toggleFullscreen = function () {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
    } else {
      var stage = this.els.stage || $("stage");
      if (stage && stage.requestFullscreen) stage.requestFullscreen().catch(function () {});
    }
  };

  /* ---------------------------- 由 Game 调用 ---------------------------- */

  UI.refreshMenu = function (game) {
    var e = this.els;
    this.armNewRun = false;
    e.newRunBtn.textContent = "舍弃存档 · 重新开始";
    e.newRunBtn.style.color = "";
    e.recordLabel.textContent = "最深 · " + game.stageInfo(Math.max(1, game.meta.highest)).label;
    e.soulVal.textContent = U.fmt(game.meta.souls);
    this.refreshHub(game);
  };

  UI.entryWeapon = function (game, entry) {
    var weapon = game.makeWeapon(entry.baseId, entry.rarity, entry.tier);
    if (entry.name) weapon.name = entry.name;
    return weapon;
  };

  UI.refreshHub = function (game) {
    var e = this.els;
    var highest = game.stageInfo(Math.max(1, game.meta.highest || 1)).label;
    var run = game.savedRun;
    var supply = game.supplyTotal();
    var forged = game.meta.forged || [];
    var heir = game.meta.heirloom >= 0 ? forged[game.meta.heirloom] : null;
    var rarity = heir ? game.rarityDef(heir.rarity) : null;
    var heirColor = rarity ? rarity.color : "#b98a4a";

    e.hubSouls.textContent = U.fmt(game.meta.souls);
    e.hubHighest.textContent = highest;
    e.hubRunHighest.textContent = highest;
    e.hubRunSouls.textContent = U.fmt(game.meta.souls);
    e.hubRunSupply.textContent = supply > 0 ? "×" + supply : "无";

    if (run) {
      var hero = game.heroDef(run.heroId);
      var runLabel = game.stageInfo(run.floor).label;
      e.hubSave.textContent = runLabel;
      e.hubSaveSub.textContent = "继续远征";
      e.hubRunKicker.textContent = "SAVED EXPEDITION";
      e.hubRunTitle.textContent = "继续 · " + runLabel;
      e.hubRunDesc.textContent = (hero ? hero.name : "行者") + " 停在了第 " + runLabel +
        " 层。火还亮着，路还没走完。";
      e.startBtn.textContent = "继续远征 · " + runLabel;
      e.continueHint.textContent = "存档 · Lv." + run.level + " · 金币 " + U.fmt(run.gold) +
        " · 龙魂 " + U.fmt(game.meta.souls);
      e.newRunBtn.style.display = "";
      e.hubHeroHint.textContent = "存档中 · 沿用它";
    } else {
      var cls = game.heroDef(game.pendingClass);
      e.hubSave.textContent = "无";
      e.hubSaveSub.textContent = "新的旅程";
      e.hubRunKicker.textContent = "NEW EXPEDITION";
      e.hubRunTitle.textContent = "以 " + cls.name + " 出征 · 1-1";
      e.hubRunDesc.textContent = game.meta.highest > 1
        ? "崖口记得你走到过 " + highest + "。再点一次火，往下走。"
        : "选择行者，点亮篝火。每一次远征，营地都会记得。";
      e.startBtn.textContent = "点亮篝火 · 出发";
      e.continueHint.textContent = game.meta.highest > 1
        ? "最深抵达 · " + highest
        : "龙魂可在营地用于强化、打造与补给";
      e.newRunBtn.style.display = "none";
      e.hubHeroHint.textContent = "点击更换行者";
    }

    e.hubHeirloomGlyph.textContent = heir ? (G.WEAPONS.bases[heir.baseId] || {}).glyph || "兵" : "兵";
    e.hubHeirloomBtn.style.setProperty("--heir-color", heirColor);
    e.hubHeirloomName.textContent = heir ? heir.name : "尚未打造";
    e.hubHeirloomSub.textContent = heir
      ? rarity.name + " · 强度 " + this.entryWeapon(game, heir).power
      : "在打造台锻造一把传家武器";
    e.hubRunHeir.textContent = "传家宝 · " + (heir ? heir.name : "未装备");
    e.hubRunHeir.style.setProperty("--heir", heirColor);

    e.forgeStatus.textContent = "炉位 " + forged.length + " / " + G.FORGE.slots;
    e.forgeNext.textContent = forged.length >= G.FORGE.slots
      ? "炉位已满 · 熔回以腾位"
      : "下一炉 " + U.fmt(game.forgeCost()) + " 龙魂";
    e.marketStatus.textContent = supply > 0 ? "补给 ×" + supply : "暂无补给";

    var campLv = 0;
    for (var i = 0; i < G.CAMP.length; i++) {
      campLv += Math.max(0, Math.floor(Number(game.meta.camp[G.CAMP[i].id]) || 0));
    }
    e.campStatus.textContent = "传承 " + campLv + " 级";

    var routeRef = run ? run.floor : Math.max(1, game.meta.highest || 1);
    var routeInfo = game.stageInfo(routeRef);
    var routeNodes = e.hubRoute ? e.hubRoute.querySelectorAll(".hr-node") : [];
    var routeFill = e.hubRoute ? e.hubRoute.querySelector(".hr-track i") : null;
    for (var r = 0; r < routeNodes.length; r++) {
      var nodeFloor = game.stageFloor(routeInfo.chapterIndex, r, routeInfo.round);
      var nodeLabel = routeNodes[r].querySelector("b");
      if (nodeLabel) nodeLabel.textContent = routeInfo.chapter + "-" + (r + 1);
      routeNodes[r].classList.toggle("done", nodeFloor < routeRef);
      routeNodes[r].classList.toggle("active", nodeFloor === routeRef);
    }
    if (routeFill) routeFill.style.width = Math.max(8, (routeInfo.stage / 3) * 100) + "%";

    this.refreshClasses();
  };

  UI.refreshForge = function (game) {
    var e = this.els;
    e.forgeSouls.textContent = U.fmt(game.meta.souls);
    var forged = game.meta.forged || [];
    var full = forged.length >= G.FORGE.slots;
    var cost = game.forgeCost();
    e.forgeBtn.disabled = full || game.meta.souls < cost;
    e.forgeBtn.innerHTML = full ? "炉位已满" : "锻造 · <b>" + U.fmt(cost) + " 龙魂</b>";
    e.forgeCount.textContent = forged.length + " / " + G.FORGE.slots;

    var tier = Math.min(G.FORGE.maxTier, 1 + Math.floor((game.meta.highest || 0) / 5));
    var tierNames = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
    e.forgeTierNote.textContent = "当前兵阶 · " + tierNames[tier - 1] + "阶";

    var odds = game.forgeOdds();
    e.forgeChance.innerHTML = "";
    for (var o = 0; o < odds.length; o++) {
      var chip = document.createElement("span");
      chip.style.setProperty("--c", odds[o].color);
      chip.textContent = odds[o].name + " " + odds[o].pct + "%";
      e.forgeChance.appendChild(chip);
    }

    var self = this;
    e.forgeGrid.innerHTML = "";
    for (var i = 0; i < G.FORGE.slots; i++) {
      var entry = forged[i];
      if (!entry) {
        var empty = document.createElement("div");
        empty.className = "forge-empty";
        empty.dataset.slot = ("0" + (i + 1)).slice(-2);
        empty.setAttribute("aria-label", "空炉位");
        e.forgeGrid.appendChild(empty);
        continue;
      }
      (function (index, row) {
        var weapon = self.entryWeapon(game, row);
        var rar = game.rarityDef(row.rarity);
        var card = document.createElement("article");
        card.className = "forge-card r-" + row.rarity + (game.meta.heirloom === index ? " equipped" : "");
        card.style.setProperty("--fc", rar.color);

        var top = document.createElement("div");
        top.className = "fc-top";
        var glyph = document.createElement("span");
        glyph.className = "fc-glyph";
        glyph.textContent = weapon.glyph;
        var tag = document.createElement("em");
        tag.className = "fc-rarity";
        tag.textContent = rar.name + " · 阶" + row.tier;
        top.appendChild(glyph);
        top.appendChild(tag);

        var name = document.createElement("b");
        name.className = "fc-name";
        name.textContent = weapon.name;
        name.title = weapon.name;
        var stat = document.createElement("p");
        stat.className = "fc-stat";
        stat.textContent = "伤害 " + Math.round(weapon.dmgMul * 100) + "% · 攻速 " +
          U.fixed(weapon.base.aspd, 2) + " · 强度 " + weapon.power;

        var actions = document.createElement("div");
        actions.className = "fc-actions";
        var equip = document.createElement("button");
        equip.type = "button";
        equip.className = "fc-btn equip";
        var equipped = game.meta.heirloom === index;
        equip.textContent = equipped ? "已装备" : "装备";
        equip.disabled = equipped;
        equip.addEventListener("click", function () {
          if (!game.equipHeirloom(index)) return;
          G.Sound.play("click");
          UI.toast("已装备传家宝 · " + weapon.name, "gold");
          UI.refreshForge(game);
          UI.refreshHub(game);
        });

        var refund = Math.max(1, Math.floor((row.cost || G.FORGE.baseCost) * G.FORGE.refund));
        var melt = document.createElement("button");
        melt.type = "button";
        melt.className = "fc-btn melt" + (self.forgeArmMelt === index ? " armed" : "");
        melt.textContent = self.forgeArmMelt === index ? "确认熔回" : "熔回 +" + refund;
        melt.addEventListener("click", function () {
          if (self.forgeArmMelt !== index) {
            self.forgeArmMelt = index;
            clearTimeout(self.forgeArmTimer);
            self.forgeArmTimer = setTimeout(function () {
              self.forgeArmMelt = -1;
              if (self.forgeOpen) self.refreshForge(game);
            }, 3200);
            self.refreshForge(game);
            return;
          }
          self.forgeArmMelt = -1;
          clearTimeout(self.forgeArmTimer);
          var returned = game.discardHeirloom(index);
          G.Sound.play("loot");
          UI.toast("已熔回 · 返还 " + returned + " 龙魂", "");
          UI.refreshForge(game);
          UI.refreshHub(game);
        });

        actions.appendChild(equip);
        actions.appendChild(melt);
        card.appendChild(top);
        card.appendChild(name);
        card.appendChild(stat);
        card.appendChild(actions);
        e.forgeGrid.appendChild(card);
      })(i, entry);
    }
  };

  UI.forge = function () {
    var game = this.game;
    var res = game.forgeWeapon();
    if (!res.ok) {
      G.Sound.play("click");
      this.els.forgeMsg.textContent = res.reason;
      this.toast(res.reason, "danger");
      this.refreshForge(game);
      return;
    }
    this.els.forgeMsg.textContent = (res.equipped ? "锻成并装备 · " : "锻成 · ") + res.weapon.name;
    this.toast("锻成 · " + res.weapon.name + (res.equipped ? "（已装备）" : ""), "gold");
    this.refreshForge(game);
    this.refreshHub(game);
  };

  UI.refreshMarket = function (game) {
    var e = this.els;
    e.marketSouls.textContent = U.fmt(game.meta.souls);
    var host = e.marketList;
    host.innerHTML = "";
    var self = this;
    G.SUPPLIES.forEach(function (def) {
      var supplies = game.meta.supplies || {};
      var have = Math.max(0, Math.floor(Number(supplies[def.id]) || 0));
      var row = document.createElement("div");
      row.className = "camp-row supply-row";

      var info = document.createElement("div");
      var nameRow = document.createElement("div");
      nameRow.className = "camp-name";
      var glyph = document.createElement("span");
      glyph.className = "supply-glyph";
      glyph.style.setProperty("--sup", def.color);
      glyph.textContent = def.glyph;
      var name = document.createElement("b");
      name.textContent = def.name;
      var owned = document.createElement("em");
      owned.textContent = "持有 " + have + " / " + def.max;
      nameRow.appendChild(glyph);
      nameRow.appendChild(name);
      nameRow.appendChild(owned);
      var desc = document.createElement("div");
      desc.className = "camp-desc";
      desc.textContent = def.desc;
      info.appendChild(nameRow);
      info.appendChild(desc);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "buy-btn";
      if (have >= def.max) {
        btn.textContent = "已备足";
        btn.disabled = true;
      } else {
        btn.innerHTML = "购入<b>" + def.cost + " 龙魂</b>";
        btn.disabled = game.meta.souls < def.cost;
      }
      btn.addEventListener("click", function () {
        var res = game.buySupply(def.id);
        if (!res.ok) {
          G.Sound.play("click");
          UI.toast(res.reason, "danger");
        } else {
          UI.toast("已备好 · " + def.name + " ×" + res.count, "gold");
        }
        UI.refreshMarket(game);
        UI.refreshHub(game);
      });

      row.appendChild(info);
      row.appendChild(btn);
      host.appendChild(row);
    });
  };

  UI.onRunStarted = function (game) {
    ["startOverlay", "boonOverlay", "pauseOverlay", "gameoverOverlay",
      "campOverlay", "helpOverlay", "shopOverlay", "sheetOverlay", "bagOverlay", "mapOverlay", "eventOverlay",
      "forgeOverlay", "marketOverlay", "extractOverlay", "extractResultOverlay"].forEach(this.hide, this);
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.extractResultOpen = false;
    this.campOpen = false;
    this.helpOpen = false;
    this.shopOpen = false;
    this.eventOpen = false;
    this.forgeOpen = false;
    this.marketOpen = false;
    this.forgeArmMelt = -1;
    this.sheetOpen = false;
    this.bagOpen = false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    this.mapOpen = false;
    this.mapMandatory = false;
    this.mapIntro = false;
    game.setModal(false);
    this.refreshGear(game);
    this.refreshSkill(game);
    this.setPaused(false);
    this.setSpeed(game.speed);
    this.setMuted(game.meta.muted);
    this.update(game, 1, true);
    this.els.mapBtn.style.display = game.expedition ? "none" : "";
    if (game.expedition) {
      game.setModal(false);
    } else if (game.pendingFloor) {
      this.openStageMap(game, { mandatory: true, afterBoss: true, select: game.runHighest });
    } else {
      this.openStageMap(game, { intro: true, select: game.floor });
    }
  };

  UI.setPaused = function (paused) {
    var e = this.els;
    e.pauseOverlay.classList.toggle("hidden", !paused);
    e.pauseBtn.textContent = paused ? "▶" : "❚❚";
    e.pauseBtn.classList.toggle("on", !!paused);
  };

  UI.setSpeed = function (speed) {
    this.els.speedBtn.textContent = "×" + speed;
    this.els.speedBtn.classList.toggle("on", speed > 1);
  };

  UI.setMuted = function (muted) {
    this.els.muteBtn.classList.toggle("off", !!muted);
  };

  UI.toast = function (text, kind) {
    var host = this.els.toasts;
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.textContent = text;
    host.appendChild(el);
    while (host.children.length > 4) host.removeChild(host.firstChild);
    setTimeout(function () { el.classList.add("fade"); }, 2200);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2750);
  };

  UI.banner = function (kicker, title, sub) {
    var e = this.els;
    e.bannerKicker.textContent = kicker;
    e.bannerTitle.textContent = title;
    e.bannerSub.textContent = sub || "";
    e.waveBanner.classList.remove("show");
    void e.waveBanner.offsetWidth;
    e.waveBanner.classList.add("show");
  };

  /* ---------------------------- 首次远征指引 ---------------------------- */

  UI.coachHide = function () {
    if (this.els.coach) this.els.coach.classList.remove("show");
    this.coachKey = "";
  };

  UI.coachShow = function (key, html) {
    var e = this.els;
    if (!e.coach) return;
    if (this.coachKey === key) return;
    this.coachKey = key;
    e.coachText.innerHTML = html;
    e.coach.classList.add("show");
  };

  UI.coachMarkDone = function () {
    this.coachHide();
    if (!this.coachFirstRun) return;
    this.coachFirstRun = false;
    try { window.localStorage.setItem("emberfall.coach.v1", "1"); } catch (err) {}
  };

  UI.updateCoach = function (game) {
    if (!this.els.coach) return;
    if (game.state === "gameover") { this.coachMarkDone(); return; }
    if (!this.coachFirstRun || game.state !== "playing" || game.paused || game.modalOpen) {
      this.coachHide();
      return;
    }
    var it = game.prompt;
    if (it && it.kind === "cache") {
      this.coachShow("cache", "<kbd>F</kbd> 长按搜刮 · 移动或受击会打断");
      return;
    }
    if (it && it.kind === "extract") {
      this.coachShow("extract", "<kbd>F</kbd> 撤离并结算龙魂 · 继续深入收益更高也有风险");
      return;
    }
    if (game.expedition) {
      if (game.room.type === "boss") {
        this.coachShow("boss", "首领亮红蓄力时翻滚绕后 · 血量低于 35% 会进入二阶段");
      } else if (game.heatHunter && game.heatHunter.isAlive()) {
        this.coachShow("hunter", "热度已满 · 追猎者正赶来 · 击杀它或拉开距离");
      } else if (it && it.kind === "bossgate") {
        this.coachShow("bossgate", "<kbd>F</kbd> 迎战守门首领 · 击败后撤离或深入");
      } else {
        this.coachShow("world", "<kbd>WASD</kbd> 一路向东 · 营地可贴着台沿绕行 · <kbd>F</kbd> 搜刮 / 撤离");
      }
      return;
    }
    if (game.room.type === "start") {
      this.coachShow("start", "<kbd>WASD</kbd> 移动 · <kbd>J</kbd> 攻击 · <kbd>空格</kbd> 翻滚 · 靠近门按 <kbd>F</kbd> 出发");
      return;
    }
    if (game.room.type === "boss") {
      this.coachShow("boss", "首领亮红蓄力时翻滚绕后 · 血量低于 35% 会进入二阶段");
      return;
    }
    var gate = false;
    for (var i = 0; i < game.objects.length; i++) {
      if (game.objects[i].kind === "extract") { gate = true; break; }
    }
    if (gate) {
      this.coachShow("gate", "灰烬罐按 <kbd>F</kbd> 搜刮 · 祭坛按 <kbd>F</kbd> 撤离 · 门后是更深的层");
      return;
    }
    this.coachShow("battle", "按住 <kbd>J</kbd> 连击 · 红色预警圈出现时按 <kbd>空格</kbd> 翻滚");
  };

  UI.flashUlt = function () {
    var b = this.els.ultBtn;
    b.classList.remove("fire");
    void b.offsetWidth;
    b.classList.add("fire");
    setTimeout(function () { b.classList.remove("fire"); }, 540);
  };

  UI.loot = function (item, salvaged, gold) {
    var host = this.els.lootFeed;
    var el = document.createElement("div");
    el.className = "loot-item r-" + item.rarity;

    var dot = document.createElement("i");
    dot.className = "loot-dot";
    var name = document.createElement("b");
    name.textContent = item.name;
    var stat = document.createElement("span");
    stat.className = "loot-stat";
    stat.textContent = salvaged
      ? "分解 +" + U.fmt(gold)
      : "收入行囊 · 强度 " + item.power;

    el.appendChild(dot);
    el.appendChild(name);
    el.appendChild(stat);
    host.appendChild(el);
    while (host.children.length > 5) host.removeChild(host.firstChild);

    if (!salvaged && item.rarity === "legend") {
      this.toast("传说武器 · " + item.name, "gold");
    }

    setTimeout(function () { el.style.opacity = "0"; }, 5200);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 5750);
  };

  UI.statText = function (key, value) {
    if (key === "def") return Math.round(value) + " 护甲";
    return Math.round(value * 100) + "%";
  };

  UI.refreshCamp = function (game) {
    var e = this.els;
    e.campGold.textContent = U.fmt(game.meta.souls);
    var host = e.campList;
    host.innerHTML = "";
    for (var i = 0; i < G.CAMP.length; i++) {
      var def = G.CAMP[i];
      var lv = Math.max(0, Math.floor(Number(game.meta.camp[def.id]) || 0));
      var cost = game.campCost(def);

      var row = document.createElement("div");
      row.className = "camp-row";

      var info = document.createElement("div");
      var nameRow = document.createElement("div");
      nameRow.className = "camp-name";
      var b = document.createElement("b");
      b.textContent = def.name;
      var em = document.createElement("em");
      em.textContent = "Lv." + lv;
      nameRow.appendChild(b);
      nameRow.appendChild(em);
      var desc = document.createElement("div");
      desc.className = "camp-desc";
      desc.innerHTML = def.desc + " <b>+" + this.statText(def.statKey, (lv + 1) * def.step) + "</b>（下一级）";
      info.appendChild(nameRow);
      info.appendChild(desc);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "buy-btn";
      btn.innerHTML = "强化<b>" + U.fmt(cost) + " 龙魂</b>";
      btn.disabled = game.meta.souls < cost;
      (function (id, price) {
        btn.addEventListener("click", function () {
          if (!game.buyCamp(id)) {
            G.Sound.play("click");
            UI.toast("龙魂不足 · 需要 " + U.fmt(price), "danger");
          }
          UI.refreshCamp(game);
        });
      })(def.id, cost);

      row.appendChild(info);
      row.appendChild(btn);
      host.appendChild(row);
    }
  };

  UI.refreshShop = function (game) {
    var e = this.els;
    e.shopGold.textContent = U.fmt(game.gold);
    var host = e.shopList;
    host.innerHTML = "";
    for (var i = 0; i < game.shopStock.length; i++) {
      (function (idx, item) {
        var row = document.createElement("div");
        row.className = "camp-row shop-row";

        var info = document.createElement("div");
        var nameRow = document.createElement("div");
        nameRow.className = "camp-name";
        var b = document.createElement("b");
        var em = document.createElement("em");
        if (item.kind === "weapon") {
          b.textContent = item.weapon.name;
          em.textContent = item.weapon.rarityName + " · 强度 " + item.weapon.power;
        } else if (item.kind === "heal") {
          b.textContent = "热汤";
          em.textContent = "回复 60% 生命";
        } else {
          b.textContent = "祝福";
          em.textContent = "三选一";
        }
        nameRow.appendChild(b);
        nameRow.appendChild(em);

        var desc = document.createElement("div");
        desc.className = "camp-desc";
        if (item.kind === "weapon") desc.textContent = item.weapon.desc || "";
        else if (item.kind === "heal") desc.textContent = "商人亲手熬的，喝下去伤口会合。";
        else desc.textContent = "商人从灰里挑出的一点力量。";

        info.appendChild(nameRow);
        info.appendChild(desc);

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "buy-btn";
        btn.innerHTML = "购买<b>" + U.fmt(item.price) + " 金币</b>";
        btn.disabled = item.sold || game.gold < item.price;
        if (item.sold) btn.innerHTML = "已售出";
        (function (index) {
          btn.addEventListener("click", function () {
            if (game.buyShop(index)) UI.refreshShop(game);
            else UI.refreshShop(game);
          });
        })(idx);

        row.appendChild(info);
        row.appendChild(btn);
        host.appendChild(row);
      })(i, game.shopStock[i]);
    }
  };

  UI.showBoon = function (game, choices) {
    var host = this.els.boonCards;
    host.innerHTML = "";
    for (var i = 0; i < choices.length; i++) {
      (function (idx, b) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "boon-card" + (b.tier === 2 ? " tier-2" : "");

        var tag = document.createElement("span");
        tag.className = "tier-tag";
        tag.textContent = b.tier === 2 ? "稀有" : "寻常";
        var sig = document.createElement("span");
        sig.className = "sigil";
        sig.textContent = b.glyph;
        var h = document.createElement("h4");
        h.textContent = b.name;
        var p = document.createElement("p");
        p.textContent = b.desc;

        card.appendChild(tag);
        card.appendChild(sig);
        card.appendChild(h);
        card.appendChild(p);

        var have = game.boons[b.id] || 0;
        if (have > 0) {
          var stack = document.createElement("span");
          stack.className = "stack";
          stack.textContent = "已叠加 " + have + " 层";
          card.appendChild(stack);
        }
        var hint = document.createElement("span");
        hint.className = "pick-hint";
        hint.textContent = "选择 · " + (idx + 1);
        card.appendChild(hint);

        card.addEventListener("click", function () { game.pickBoon(idx); });
        host.appendChild(card);
      })(i, choices[i]);
    }
    this.els.boonCountdown.textContent = Math.ceil(C.boonTime);
    this.els.boonTimerFill.style.transform = "scaleX(1)";
    this.show("boonOverlay");
  };

  UI.hideBoon = function () {
    this.hide("boonOverlay");
  };

  UI.openEvent = function (game) {
    if (!game || game.state !== "playing" || !game.eventChoices) return false;
    var host = this.els.eventCards;
    host.innerHTML = "";
    for (var i = 0; i < game.eventChoices.length; i++) {
      (function (idx, choice) {
        var card = document.createElement("button");
        card.type = "button";
        card.className = "boon-card event-card" + (choice.tone === "danger" ? " danger" : "");
        var tag = document.createElement("span");
        tag.className = "tier-tag";
        tag.textContent = choice.id === "blood" ? "代价" : choice.id === "gold" ? "供奉" : "冥想";
        var sig = document.createElement("span");
        sig.className = "sigil";
        sig.textContent = choice.glyph;
        var h = document.createElement("h4");
        h.textContent = choice.name;
        var p = document.createElement("p");
        p.textContent = choice.desc;
        card.appendChild(tag);
        card.appendChild(sig);
        card.appendChild(h);
        card.appendChild(p);
        if (choice.id === "gold" && game.gold < choice.cost) {
          card.disabled = true;
          card.classList.add("disabled");
          var warn = document.createElement("span");
          warn.className = "pick-hint";
          warn.textContent = "金币不足";
          card.appendChild(warn);
        } else {
          var hint = document.createElement("span");
          hint.className = "pick-hint";
          hint.textContent = "选择 · " + (idx + 1);
          card.appendChild(hint);
          card.addEventListener("click", function () { game.pickEvent(idx); });
        }
        host.appendChild(card);
      })(i, game.eventChoices[i]);
    }
    this.eventOpen = true;
    this.show("eventOverlay");
    this.syncModal();
    return true;
  };

  UI.closeEvent = function () {
    if (!this.eventOpen) return false;
    this.eventOpen = false;
    this.hide("eventOverlay");
    this.syncModal();
    return true;
  };

  UI.showGameOver = function (game, stats) {
    var e = this.els;
    var sinfo = game.stageInfo(stats.floor);
    e.resEyebrow.textContent = "THE FIRE FADES";
    e.resTitle.textContent = "远征终结";
    e.resSub.textContent = "你倒在了 " + sinfo.label + " 的深度 " + stats.depth + "。龙魂会记住这一路。";
    e.resFloor.textContent = sinfo.label;
    e.resFloorInline.textContent = sinfo.label;
    e.resLevel.textContent = "Lv." + stats.level;
    e.resKills.textContent = U.fmt(stats.kills);
    e.resSouls.textContent = "+" + U.fmt(stats.souls);
    var kept = Math.round(stats.extract * stats.deathRate);
    e.resHaulNote.textContent = stats.haul > 0
      ? "散落战利品 " + U.fmt(stats.haul) + " · 深入倍率 ×" + stats.mul.toFixed(2) +
        " · 成功撤离可得 " + U.fmt(stats.extract) + " 龙魂\n倒下只保住 " +
        Math.round(stats.deathRate * 100) + "%（+" + U.fmt(kept) + "）· 深度基础 +" + U.fmt(stats.base)
      : "";
    e.soulNote.textContent = "本次获得 " + U.fmt(stats.souls) + " 龙魂 · 现有 " +
      U.fmt(game.meta.souls) + " 龙魂（营地强化 · 打造 · 补给）";
    this.hide("extractOverlay");
    this.hide("extractResultOverlay");
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.extractResultOpen = false;
    this.hide("pauseOverlay");
    this.hide("campOverlay");
    this.hide("helpOverlay");
    this.hide("shopOverlay");
    this.hide("sheetOverlay");
    this.hide("bagOverlay");
    this.hide("mapOverlay");
    this.hide("eventOverlay");
    this.hide("forgeOverlay");
    this.hide("marketOverlay");
    this.campOpen = false;
    this.helpOpen = false;
    this.shopOpen = false;
    this.eventOpen = false;
    this.forgeOpen = false;
    this.marketOpen = false;
    this.forgeArmMelt = -1;
    this.sheetOpen = false;
    this.bagOpen = false;
    this.mapOpen = false;
    this.mapMandatory = false;
    this.mapIntro = false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    this.els.pauseBtn.classList.remove("on");
    this.els.pauseBtn.textContent = "❚❚";
    this.show("gameoverOverlay");
  };

  /* ---------------------------- 撤离祭坛 ---------------------------- */

  UI.openExtract = function (game, opts) {
    if (!game || game.state !== "playing" || this.extractOpen) return false;
    if (this.campOpen || this.helpOpen || this.shopOpen || this.sheetOpen ||
      this.bagOpen || this.mapOpen || this.eventOpen || this.forgeOpen || this.marketOpen) return false;
    opts = opts || {};
    this.extractOpen = true;
    this.extractAfterBoss = !!opts.afterBoss;
    this.renderExtract(game);
    this.show("extractOverlay");
    this.syncModal();
    G.Sound.play("click");
    return true;
  };

  UI.renderExtract = function (game) {
    var e = this.els;
    var afterBoss = this.extractAfterBoss;
    var souls = game.extractSouls();
    var sinfo = game.stageInfo(game.floor);
    e.extractEyebrow.textContent = afterBoss ? "THE BOSS HAS FALLEN" : "THE EXTRACTION RITE";
    e.extractTitle.textContent = afterBoss ? "首领已陨落 · 见好就收？" : "撤离祭坛";
    e.extractSub.textContent = afterBoss
      ? "战利品此刻最值钱；再下一层，风险也会一起变重。"
      : "把金币与行囊交还给龙魂，活着回到崖口。";
    e.extractHaul.textContent = U.fmt(game.haulValue());
    e.extractMul.textContent = "×" + game.riskMultiplier().toFixed(2);
    e.extractSouls.textContent = "+" + U.fmt(souls);
    if (e.extractRoomsLabel) e.extractRoomsLabel.textContent = game.expedition ? "已肃清营地" : "已清房间";
    e.extractRooms.textContent = game.expedition
      ? game.clearedRooms + " 座 · " + sinfo.label + " · 进度 " + game.expeditionInfo().progress + "%"
      : game.clearedRooms + " 间 · " + sinfo.label + " · 深 " + game.room.depth;
    e.extractNote.textContent = afterBoss
      ? "撤离：结算 " + U.fmt(souls) + " 龙魂并结束本次远征。深入：保留全部战利品踏入下一条长路，倒下只剩 25%。"
      : "撤离会把战利品按 8% × 深入倍率化为龙魂并结束远征；倒下只保住 25%。被追兵缠身时祭坛无法启动。";
    e.extractConfirmBtn.textContent = afterBoss ? "撤离 · 结束本次远征" : "撤离 · 带回战利品";
    e.extractDeeperBtn.textContent = afterBoss ? "深入下一层 · 继续押注" : "再搜一会儿 · 留在本层";
    e.extractClose.style.display = afterBoss ? "none" : "";
  };

  UI.closeExtract = function () {
    if (!this.extractOpen) return false;
    if (this.extractAfterBoss) return false;
    this.extractOpen = false;
    this.hide("extractOverlay");
    this.syncModal();
    G.Sound.play("click");
    return true;
  };

  UI.confirmExtract = function () {
    if (!this.extractOpen) return false;
    var game = this.game;
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.hide("extractOverlay");
    this.syncModal();
    return game.extractRun();
  };

  UI.declineExtract = function () {
    if (!this.extractOpen) return false;
    var game = this.game;
    var afterBoss = this.extractAfterBoss;
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.hide("extractOverlay");
    this.syncModal();
    G.Sound.play("click");
    if (afterBoss && game.expedition) {
      game.nextFloor();
      this.toast("深入 · " + game.stageInfo(game.floor).label + " 的长路", "gold");
    } else if (afterBoss) {
      this.openStageMap(game, { mandatory: true, afterBoss: true, select: game.runHighest });
    } else {
      this.toast("留在这条长路上 · 祭坛随时可以回来", "");
    }
    return true;
  };

  UI.showExtractResult = function (game, stats) {
    var e = this.els;
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.hide("extractOverlay");
    this.hide("gameoverOverlay");
    this.hide("pauseOverlay");
    this.hide("campOverlay");
    this.hide("helpOverlay");
    this.hide("shopOverlay");
    this.hide("sheetOverlay");
    this.hide("bagOverlay");
    this.hide("mapOverlay");
    this.hide("eventOverlay");
    this.hide("forgeOverlay");
    this.hide("marketOverlay");
    this.campOpen = false;
    this.helpOpen = false;
    this.shopOpen = false;
    this.eventOpen = false;
    this.forgeOpen = false;
    this.marketOpen = false;
    this.sheetOpen = false;
    this.bagOpen = false;
    this.mapOpen = false;
    this.mapMandatory = false;
    this.mapIntro = false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    this.extractResultOpen = true;
    e.exrSub.textContent = "你从 " + game.stageInfo(stats.floor).label + " 的深度 " + stats.depth + " 活着回来。";
    e.exrFloor.textContent = game.stageInfo(stats.floor).label;
    e.exrRooms.textContent = stats.clearedRooms + " 间";
    e.exrHaul.textContent = U.fmt(stats.haul);
    e.exrMul.textContent = "×" + stats.mul.toFixed(2);
    e.exrSouls.textContent = "+" + U.fmt(stats.souls);
    e.exrTotal.textContent = U.fmt(stats.total);
    e.exrNote.textContent = "金币 " + U.fmt(stats.gold) + " · 行囊估值 " + U.fmt(stats.bagValue) +
      " · 龙魂可用于营地强化、打造与补给。";
    this.els.pauseBtn.classList.remove("on");
    this.els.pauseBtn.textContent = "❚❚";
    this.show("extractResultOverlay");
    this.syncModal();
  };

  UI.closeExtractResult = function () {
    if (!this.extractResultOpen) return false;
    this.extractResultOpen = false;
    this.hide("extractResultOverlay");
    this.syncModal();
    return true;
  };

  UI.onReturnToCamp = function (game) {
    this.hide("gameoverOverlay");
    this.hide("extractOverlay");
    this.hide("extractResultOverlay");
    this.extractOpen = false;
    this.extractAfterBoss = false;
    this.extractResultOpen = false;
    this.hide("pauseOverlay");
    this.hide("campOverlay");
    this.hide("helpOverlay");
    this.hide("shopOverlay");
    this.hide("sheetOverlay");
    this.hide("bagOverlay");
    this.hide("mapOverlay");
    this.hide("eventOverlay");
    this.hide("forgeOverlay");
    this.hide("marketOverlay");
    this.campOpen = false;
    this.helpOpen = false;
    this.shopOpen = false;
    this.eventOpen = false;
    this.forgeOpen = false;
    this.marketOpen = false;
    this.forgeArmMelt = -1;
    this.sheetOpen = false;
    this.bagOpen = false;
    this.mapOpen = false;
    this.mapMandatory = false;
    this.mapIntro = false;
    this.bagSel = -1;
    this.bagArmSalvage = -1;
    this.els.pauseBtn.classList.remove("on");
    this.els.pauseBtn.textContent = "❚❚";
    this.refreshGear(game);
    this.refreshSkill(game);
    this.refreshMenu(game);
    this.els.mapBtn.style.display = "";
    this.show("startOverlay");
    game.setModal(true);
    this.update(game, 1, true);
  };

  /* ---------------------------- 每帧刷新 ---------------------------- */

  UI.update = function (game, dt, force) {
    if (!this.game) return;
    this.acc += dt || 0;
    if (!force && this.acc < 0.085) return;
    this.acc = 0;

    var e = this.els;

    var sinfo = game.stageInfo(game.floor);
    var crests = ["壹", "贰", "叁", "肆", "伍"];
    if (e.floorNum.textContent !== sinfo.label) e.floorNum.textContent = sinfo.label;
    var crest = crests[sinfo.chapterIndex] || String(sinfo.chapter);
    if (e.chapterCrest.textContent !== crest) e.chapterCrest.textContent = crest;
    var kicker = "CHAPTER " + sinfo.chapter + (sinfo.round > 1 ? " · R" + sinfo.round : "");
    if (e.chapterKicker.textContent !== kicker) e.chapterKicker.textContent = kicker;
    if (e.biomeName.textContent !== game.biome.name) e.biomeName.textContent = game.biome.name;
    var roomTxt = game.roomTypeName(game.room.type);
    var exInfo = game.expedition ? game.expeditionInfo() : null;
    if (exInfo) {
      roomTxt = game.room.type === "boss"
        ? "首领门 · 交战"
        : "连续远征 · 营地 " + exInfo.campsCleared + " / " + exInfo.campsTotal;
    } else if (game.room.depth > 0 && game.room.type !== "start") {
      roomTxt += " · 深度 " + game.room.depth;
    }
    if (e.roomName.textContent !== roomTxt) e.roomName.textContent = roomTxt;
    var depthTxt;
    if (exInfo) {
      depthTxt = "进度 " + exInfo.progress + "% · 热度 " + Math.round(game.heat);
    } else {
      depthTxt = game.room.type === "boss" || game.room.depth >= C.room.bossDepth - 1
        ? "首领层 · 终点"
        : "深入 " + game.room.depth + " / " + (C.room.bossDepth - 1);
    }
    if (e.waveDepth.textContent !== depthTxt) e.waveDepth.textContent = depthTxt;

    var fm = game.floorMod;
    if (fm) {
      e.modChip.classList.remove("hidden");
      e.modChip.style.setProperty("--mod", fm.color);
      if (e.modGlyph.textContent !== fm.glyph) e.modGlyph.textContent = fm.glyph;
      if (e.modName.textContent !== fm.name) e.modName.textContent = fm.name;
      e.modChip.title = fm.name + " · " + fm.desc;
    } else {
      e.modChip.classList.add("hidden");
    }

    var boss = null;
    for (var i = 0; i < game.monsters.length; i++) {
      var m = game.monsters[i];
      if (m.boss && m.isAlive()) { boss = m; break; }
    }
    e.bossWrap.classList.toggle("show", !!boss);
    if (boss) {
      if (e.bossName.textContent !== boss.name) e.bossName.textContent = boss.name;
      var bp = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      e.bossFill.style.width = (bp * 100).toFixed(1) + "%";
      e.bossPct.textContent = Math.ceil(bp * 100) + "%";
    }

    var gold = U.fmt(game.gold);
    if (e.goldVal.textContent !== gold) e.goldVal.textContent = gold;
    var souls = U.fmt(game.meta.souls);
    if (e.soulVal.textContent !== souls) e.soulVal.textContent = souls;
    var loot = U.fmt(game.haulValue());
    if (e.lootVal.textContent !== loot) e.lootVal.textContent = loot;
    var mulTxt = "×" + game.riskMultiplier().toFixed(2);
    if (e.lootMul.textContent !== mulTxt) e.lootMul.textContent = mulTxt;
    e.lootMul.classList.toggle("hot", game.clearedRooms > 0);

    var record = "最深 · " + game.stageInfo(Math.max(1, game.meta.highest)).label;
    if (e.recordLabel.textContent !== record) e.recordLabel.textContent = record;

    var saveTxt;
    if (game.savePulse > 0) saveTxt = "已保存";
    else if (game.savedAt) saveTxt = "存档 " + clock(game.savedAt);
    else saveTxt = "未存档";
    if (e.saveLabel.textContent !== saveTxt) e.saveLabel.textContent = saveTxt;
    e.saveLabel.style.color = game.savePulse > 0 ? "var(--gold)" : "";

    var up = Math.min(1, game.ult / C.ultMax);
    e.ultRing.style.strokeDashoffset = (276.46 * (1 - up)).toFixed(2);
    var upTxt = Math.round(up * 100) + "%";
    if (e.ultPct.textContent !== upTxt) e.ultPct.textContent = upTxt;
    e.ultBtn.classList.toggle("ready", up >= 1 && game.state === "playing" && !game.paused);

    var playable = game.state === "playing" && !game.paused && !game.modalOpen;
    e.skillbar.classList.toggle("hidden", !playable);

    var p = game.player;
    if (p) {
      if (e.heroName.textContent !== p.name) e.heroName.textContent = p.name;
      e.heroLvl.textContent = "Lv." + game.level;
      var clsTxt = (p.cls || "行者") + (p.def && p.def.title ? " · " + p.def.title : "");
      if (e.heroClass.textContent !== clsTxt) e.heroClass.textContent = clsTxt;
      var atkTxt = String(Math.round(p.stats.atk));
      var defTxt = String(Math.round(p.stats.def));
      var critTxt = Math.round((p.stats.crit || 0) * 100) + "%";
      if (e.statAtk.textContent !== atkTxt) e.statAtk.textContent = atkTxt;
      if (e.statDef.textContent !== defTxt) e.statDef.textContent = defTxt;
      if (e.statCrit.textContent !== critTxt) e.statCrit.textContent = critTxt;
      this.refreshHudPortrait(game);

      var hpRatio = p.maxHp > 0 ? Math.max(0, p.hp / p.maxHp) : 0;
      e.hpFill.style.width = (hpRatio * 100).toFixed(1) + "%";
      var hpTxt = Math.ceil(Math.max(0, p.hp)) + " / " + Math.round(p.maxHp);
      if (e.hpText.textContent !== hpTxt) e.hpText.textContent = hpTxt;

      var enRatio = U.clamp(game.energy / C.player.energyMax, 0, 1);
      e.energyFill.style.width = (enRatio * 100).toFixed(1) + "%";
      var enTxt = String(Math.round(game.energy));
      if (e.energyText.textContent !== enTxt) e.energyText.textContent = enTxt;

      for (var f = 0; f < this.flaskPips.length; f++) {
        this.flaskPips[f].classList.toggle("on", f < game.flasks);
      }
      e.flaskCount.textContent = String(game.flasks);
      e.flaskBtn.classList.toggle("empty", game.flasks <= 0);

      if (this.lastWeaponIndex !== game.weaponIndex || this.lastWeaponCount !== game.weapons.length) {
        this.refreshGear(game);
      }

      var w = game.activeWeapon();
      if (w && w.base) {
        var haste = p.stats.haste + p.buffPct("haste") + p.buffPct("chill");
        var aspd = Math.max(0.35, w.base.aspd * p.stats.aspd * (1 + haste));
        var interval = 1 / aspd;
        var ar = U.clamp(p.attackCd / interval, 0, 1);
        e.attackBtn.style.setProperty("--cd", ar.toFixed(3));
        e.attackBtn.classList.toggle("ready", ar <= 0.02 && playable && !p.downed);
      }

      var rr = U.clamp(p.rollCd / C.player.rollCd, 0, 1);
      e.rollBtn.style.setProperty("--cd", rr.toFixed(3));
      e.rollBtn.classList.toggle("ready", rr <= 0.02 && playable && !p.downed);

      var skillBtns = [e.skillBtn, e.skillBtn2, e.skillBtn3];
      var skillCds = [e.skillCd, e.skillCd2, e.skillCd3];
      for (var si = 0; si < skillBtns.length; si++) {
        var sk = p.skills[si];
        var btn = skillBtns[si];
        if (!sk || !btn) {
          if (btn) btn.classList.add("hidden-skill");
          continue;
        }
        btn.classList.remove("hidden-skill");
        var cr = sk.maxCd > 0 ? U.clamp(sk.cd / sk.maxCd, 0, 1) : 0;
        btn.style.setProperty("--cd", cr.toFixed(3));
        var cdTxt = sk.cd > 0.05 ? (sk.cd < 10 ? sk.cd.toFixed(1) : String(Math.ceil(sk.cd))) : "";
        if (skillCds[si].textContent !== cdTxt) skillCds[si].textContent = cdTxt;
        var noEnergy = game.energy < sk.def.energy;
        btn.classList.toggle("no-energy", noEnergy);
        btn.classList.toggle("ready", cr <= 0.02 && !noEnergy && playable && !p.downed);
      }

      var interactReady = !!game.prompt && playable;
      e.interactBtn.classList.toggle("ready", interactReady);
      e.interactBtn.title = game.prompt
        ? game.prompt.label + "（F）"
        : "靠近宝箱 / 篝火 / 商人后按 F";
    }

    this.refreshBoonStrip(game);
    this.refreshObjective(game);
    this.renderRouteBoard(game);

    if (game.state === "boon" && !e.boonOverlay.classList.contains("hidden")) {
      var ratio = U.clamp(game.boonTimer / C.boonTime, 0, 1);
      e.boonTimerFill.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      var cd = Math.max(0, Math.ceil(game.boonTimer));
      if (e.boonCountdown.textContent !== String(cd)) e.boonCountdown.textContent = cd;
    }

    if (this.campOpen) e.campGold.textContent = U.fmt(game.meta.souls);
    if (this.shopOpen) e.shopGold.textContent = U.fmt(game.gold);
    this.updateCoach(game);
  };

  G.UI = UI;
})();
