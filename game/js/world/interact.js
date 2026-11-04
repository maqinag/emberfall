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
        if (o.kind === "chest" && this.flags["chest_" + o.id]) continue;
        best = o;
      }
    }
    return best;
  };

  p.promptFor = function (o) {
    if (!o) return "";
    return o.kind === "fire" ? "点火歇脚" : o.kind === "stele" ? "读碑文" : o.kind === "altar" ? "拾取" : o.kind === "chest" ? "打开" : "交谈";
  };

  p.interact = function (o) {
    if (o.kind === "fire") { this.rest(o); return; }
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
    if (o.kind === "stele") { this.say(o.talk); return; }
    if (o.kind === "chest") { this.openChest(o); return; }
    var seen = this.flags["talk_" + o.talk];
    this.flags["talk_" + o.talk] = true;
    if (o.once) this.flags[o.once] = true;
    this.say(o.talk, seen);
    if (o.ending) this.endAfterTalk = true;
  };

  p.openChest = function (o) {
    var pl = this.player, gv = o.gives;
    this.flags["chest_" + o.id] = true;
    var arm = gv.weaponSlot ? W.Arms.give(pl, gv.weaponSlot) : null;
    if (arm) {
      this.toast = "获得武器 " + arm.name + "：" + arm.desc + "（E 切换）";
    } else if (gv.relic) {
      var r = W.TUNE.RELICS[gv.relic];
      pl.relics.push(gv.relic);
      this.toast = "获得遗物 " + r.name + "：" + r.desc + "（在篝火佩戴）";
    } else if (gv.flask) {
      pl.shards += gv.flask; pl.flaskMax += gv.flask; pl.flasks += gv.flask;
      this.toast = "药瓶上限 +1";
    } else {
      pl.souls += gv.souls;
      this.toast = "获得 " + gv.souls + " 龙魂";
    }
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
    this.killed = {};
    this.mode = "rest"; this.cursor = 0;
    G.Sound.play("heal");
    function up(key, label, val) {
      return {
        label: label, val: val, act: function () {
          var c = self.levelCost();
          if (pl.souls < c) { G.Sound.play("click"); return; }
          pl.souls -= c; pl.level++; pl.up[key]++; pl.recalc(); pl.refill();
          self.toast = "升到 " + pl.level + " 级，获得 1 点天赋";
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
      { label: "起身", act: function () { self.enter(self.room.id, self.fire.at); self.mode = "play"; self.writeSave(); } }
    ];
  };
  };
})();
