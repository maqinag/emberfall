/* 对话、物件交互、篝火、宝箱、遗物：作为方法混入 Game */
(function () {
  "use strict";

  var G = window.G, W = G.World, T = W.T;

  W.Interact = function (p) {
  /* ------------------------------ 剧情与交互 ------------------------------ */

  p.say = function (key, repeat) {
    var src = W.TALK[key], list = src.lines;
    if (src.after && this.flags[src.after.flag]) list = src.after.lines;
    else if (repeat && src.repeat) list = src.repeat;
    var hero = this.player.id, names = this;
    var lines = list.map(function (l) {
      return { who: l[0] === "hero" ? hero : l[0], text: typeof l[1] === "string" ? l[1] : l[1][hero] };
    });
    this.dialog = { lines: lines, i: 0, shown: 0, back: this.mode === "talk" ? this.dialog && this.dialog.back : this.mode };
    this.mode = "talk";
    return names;
  };

  p.nearObject = function () {
    var pl = this.player, objs = this.room.objects, best = null;
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      if (Math.abs(o.x * T - pl.x) < 70 && Math.abs(o.y * T - pl.y) < 90) {
        if (o.needs && !this.flags[o.needs]) continue;
        if (o.kind === "altar" && pl.abilities[o.grants]) continue;
        if (o.kind === "rope" && this.coop) continue; // 苔庭还不进联机
        if (o.kind === "emberdoor" && !this.flags.portal) continue;
        if (o.kind === "nameroot" && this.flags["name_" + o.id]) continue;
        if (o.kind === "herb" && W.Herbs.cut(this, o)) continue;
        if (o.kind === "chest" && this.flags["chest_" + o.id]) continue;
        if (o.kind === "lever" && W.Mechs.pulled(this, o)) continue;
        best = o;
      }
    }
    return best;
  };

  p.promptFor = function (o) {
    if (!o) return "";
    return o.kind === "emberdoor" ? "穿过烬门" : o.kind === "rope" ? o.label : o.kind === "wishlamp" ? "祈火" : o.kind === "herb" ? "采集" : o.kind === "nameroot" ? "把手放在根上" : o.kind === "fire" ? "点火歇脚" : o.kind === "stele" ? "读碑文" : o.kind === "altar" ? "拾取" : o.kind === "chest" ? "打开" : o.kind === "lever" ? "拉动" : o.kind === "shop" ? "交易" : o.kind === "board" ? "查看委托" : o.kind === "portal" ? "走进裂隙" : o.kind === "netstone" ? "触摸同火石" : o.kind === "nest" ? "看看灯灵" : o.kind === "build" ? "修缮营地" : "交谈";
  };

  p.interact = function (o) {
    if (o.kind === "fire") { this.rest(o); return; }
    if (o.kind === "rope") { this.go({ to: o.to, at: o.at }); return; }
    if (o.kind === "emberdoor") { W.Portal.back(this); return; }
    if (o.kind === "nameroot") { W.Names.open(this, o.id); return; }
    if (o.kind === "wishlamp") { this.mode = "wish"; this.cursor = 0; this.wishOut = null; return; }
    if (o.kind === "herb") { W.Herbs.pick(this, o); return; }
    if (o.kind === "altar") {
      var ab = W.ABILITIES[o.grants];
      this.player.abilities[o.grants] = true;
      this.toast = "获得 " + ab.name + "：" + ab.desc;
      this.toastT = 5;
      this.burst(o.x * T, o.y * T - 30, "#ff9a52", 30);
      G.Sound.play("level");
      this.writeSave();
      return;
    }
    if (o.kind === "stele") { W.Quests.event(this, "read", o.talk, 1); this.say(o.talk); return; }
    if (o.kind === "chest") { this.openChest(o); return; }
    if (o.kind === "lever") { W.Mechs.pull(this, o); return; }
    if (o.kind === "shop") {
      if (!W.Quests.talk(this, "peddler")) { this.mode = "shop"; this.cursor = 0; }
      return;
    }
    if (o.kind === "board") { W.Quests.open(this, true); return; }
    if (o.kind === "nest") { this.mode = "pets"; this.cursor = 0; return; }
    if (o.kind === "build") { this.mode = "build"; this.cursor = 0; return; }
    if (o.kind === "portal") { this.mode = "challenge"; this.cursor = 0; return; }
    if (o.kind === "netstone") { W.Modes.netlobby.open(this); return; }
    if (!o.ending && !o.once && W.Quests.talk(this, o.who)) return;
    var seen = this.flags["talk_" + o.talk];
    this.flags["talk_" + o.talk] = true;
    if (o.once) this.flags[o.once] = true;
    this.say(o.talk, seen);
    if (o.ending) this.endAfterTalk = true;
  };

  // 宝箱和商店共用的发放逻辑，返回提示文字
  p.grant = function (gv) {
    if (gv.oil) W.Wish.give(this, gv.oil);
    var pl = this.player, arm = gv.weaponSlot ? W.Arms.give(pl, gv.weaponSlot) : null;
    if (arm) return "获得武器 " + arm.name + "：" + arm.desc + "（E 切换）";
    if (gv.rune) {
      W.Runes.give(pl, gv.rune);
      return "获得符文 " + W.Runes.def(gv.rune).name + "：" + W.Runes.def(gv.rune).desc + "（在篝火镶嵌）";
    }
    if (gv.gear !== undefined) {
      var made = W.Gear.roll(gv.gear);
      W.Gear.take(this, made);
      return "获得 " + made.name + "（在篝火穿戴）";
    }
    if (gv.relic) {
      var r = W.TUNE.RELICS[gv.relic];
      pl.relics.push(gv.relic);
      return "获得遗物 " + r.name + "：" + r.desc + "（在篝火佩戴）";
    }
    if (gv.flask) {
      pl.shards += gv.flask; pl.flaskMax += gv.flask; pl.flasks += gv.flask;
      return "药瓶上限 +1";
    }
    if (gv.talent) {
      pl.bonusPts += gv.talent;
      return "获得 " + gv.talent + " 点天赋（在篝火分配）";
    }
    pl.souls += gv.souls;
    return "获得 " + gv.souls + " 龙魂";
  };

  p.openChest = function (o) {
    this.flags["chest_" + o.id] = true;
    this.toast = this.grant(o.gives);
    this.toastT = 5;
    this.burst(o.x * T, o.y * T - 24, "#ffd98a", 26);
    G.Sound.play("loot");
    this.writeSave();
  };

  p.toggleRelic = function (id) {
    var pl = this.player, i = pl.worn.indexOf(id);
    if (i >= 0) pl.worn.splice(i, 1);
    else if (pl.worn.length < W.TUNE.RELIC_SLOTS) pl.worn.push(id);
    else { G.Sound.play("click"); return; }
    var ratio = pl.hp / pl.maxHp;
    pl.recalc();
    pl.hp = Math.round(pl.maxHp * ratio);
    G.Sound.play("click");
    this.writeSave();
  };

  p.levelCost = function () { var E = W.TUNE.ECONOMY;
    return Math.round(E.levelBase * Math.pow(E.levelGrowth, this.player.level - 1)); };

  p.rest = function (o) {
    var self = this, pl = this.player;
    pl.refill();
    this.fire = { room: this.room.id, at: [o.x, o.y] };
    this.flags["fire_" + o.id] = true;
    this.killed = {};
    W.Herbs.garden(this);
    W.Cloud.flush();
    this.mode = "rest"; this.cursor = 0;
    G.Sound.play("heal");
    function up(key, label, val) {
      return {
        label: label, val: val, act: function () {
          var c = self.levelCost();
          if (pl.souls < c) { G.Sound.play("click"); return; }
          pl.souls -= c; pl.level++; pl.up[key]++; pl.recalc(); pl.refill();
          var fresh = W.Skills.newAt(pl);
          self.toast = "升到 " + pl.level + " 级，获得 1 点天赋" + (fresh ? "，学会技能 " + fresh.name : "");
          self.toastT = 3;
          G.Sound.play("level");
          self.writeSave();
        }
      };
    }
    this.restItems = [
      up("hp", "强健生命", function () { return pl.maxHp; }),
      up("atk", "磨砺力量", function () { return pl.atk; }),
      up("stam", "锤炼耐力", function () { return Math.round(pl.maxStam); }),
      {
        label: "天赋", val: function () { var n = W.Talents.points(pl); return n > 0 ? n + " 点可用" : "无可用点数"; },
        act: function () { self.mode = "talents"; self.tcur = { col: 0, row: 0 }; }
      },
      { label: "武器", val: function () { return pl.wdef.name; }, act: function () { self.mode = "weapons"; self.cursor = 0; } },
      { label: "遗物", val: function () { return pl.worn.length + " / " + W.TUNE.RELIC_SLOTS; }, act: function () { self.mode = "relics"; self.cursor = 0; } },
      { label: "传送", val: function () { return W.Camp.fires(self).length + " 处篝火"; }, act: function () { W.Camp.openTravel(self); } },
      { label: "技能", val: function () { return pl.skills.filter(Boolean).length + " / 4"; }, act: function () { self.mode = "skills"; self.cursor = 0; } },
      { label: "起身", act: function () { self.enter(self.room.id, self.fire.at); self.mode = "play"; self.writeSave(); } }
    ];
    if (this.flags.elements) {
      this.restItems.splice(8, 0, { label: "装备", val: function () { return pl.bag.length + " 件在包里"; }, act: function () { self.mode = "gear"; self.gearFrom = null; self.gearTab = 0; self.cursor = 0; } });
      this.restItems.splice(9, 0, { label: "炼药", val: function () { return pl.kitSel ? W.TUNE.HERBS.potions[pl.kitSel].name : "未设快捷药"; }, act: function () { self.mode = "alchemy"; self.cursor = 0; } });
    }
    if (W.Para.open(this)) this.restItems.splice(this.restItems.length - 1, 0, { label: "余火", val: function () { return pl.para.lv + " 级  " + W.Para.free(pl) + " 点"; }, act: function () { self.mode = "paragon"; self.cursor = 0; } });
    if (this.flags.act2_done) this.restItems.splice(this.restItems.length - 1, 0, { label: "焚度", val: function () { return W.Tier.now(self) + " / " + W.Tier.max(self); }, act: function () { self.mode = "tier"; } });
    if (W.Classes.open(this)) {
      this.restItems.splice(10, 0, { label: "进阶", val: function () { var j = W.Classes.def(pl); return j ? j.name : "可以选择"; }, act: function () { self.mode = "jobs"; self.cursor = 0; } });
    }
  };
  };
})();
