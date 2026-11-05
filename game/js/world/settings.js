/* 设置：音量、震动、伤害数字、按键。单独存盘，和游戏进度无关 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var KEY = "emberfall.settings.v1";

  var ACTIONS = [
    ["left", "向左"], ["right", "向右"], ["up", "向上"], ["down", "向下"], ["jump", "跳跃"], ["dodge", "闪避"],
    ["attack", "攻击"], ["special", "格挡 / 专属"], ["skill", "技能"], ["skill2", "第二技能"], ["skill3", "第三技能"], ["skill4", "第四技能"], ["portal", "烬门回城"], ["bag", "背包"], ["chat", "聊天"], ["ult", "终极技能"], ["item", "快捷药"], ["flask", "喝药"], ["swap", "换武器"],
    ["interact", "交互 / 确认"], ["map", "地图"]
  ];
  var DEFAULT_KEYS = {
    left: "a", right: "d", up: "w", down: "s", jump: " ", dodge: "k", attack: "j", special: "l",
    skill: "q", skill2: "u", skill3: "o", skill4: "p", portal: "b", bag: "c", chat: "y", ult: "i", item: "t", flask: "r", swap: "e", interact: "f", map: "m"
  };
  // 固定别名：方向键、回车、Esc 永远能用，改键改坏了也能操作菜单
  var ALIAS = { arrowleft: "left", arrowright: "right", arrowup: "up", arrowdown: "down", enter: "interact", shift: "dodge", escape: "pause" };
  var NAMES = { " ": "空格", arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓", shift: "Shift", enter: "回车", tab: "Tab", control: "Ctrl", alt: "Alt" };

  function defaults() {
    return { master: 0.8, music: 0.7, sfx: 0.8, shake: 1, numbers: true, keys: Object.assign({}, DEFAULT_KEYS) };
  }

  function clamp(v) { return Math.round(Math.min(1, Math.max(0, v)) * 10) / 10; }

  var S = {
    data: defaults(),
    ACTIONS: ACTIONS,
    KEY: KEY,

    load: function () {
      var d = defaults();
      try {
        var raw = JSON.parse(localStorage.getItem(KEY));
        if (raw) { Object.assign(d, raw); d.keys = Object.assign({}, DEFAULT_KEYS, raw.keys); }
      } catch (e) {
        if (window.console) console.warn("[settings] 读取失败，用默认值", e);
      }
      this.data = d;
      this.apply();
    },

    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {
        if (window.console) console.warn("[settings] 保存失败", e);
      }
    },

    apply: function () { G.Sound.setVolumes(this.data.master, this.data.music, this.data.sfx); },

    reset: function () { this.data = defaults(); this.apply(); this.save(); },

    action: function (key) {
      var k = (key || "").toLowerCase(), keys = this.data.keys;
      for (var a in keys) if (keys[a] === k) return a;
      return ALIAS[k] || null;
    },

    // 改键：被占用时两个动作互换，不会出现没绑定的动作
    bind: function (action, key) {
      var k = (key || "").toLowerCase(), keys = this.data.keys;
      if (!k || k === "escape") return false;
      for (var a in keys) if (keys[a] === k && a !== action) keys[a] = keys[action];
      keys[action] = k;
      this.save();
      return true;
    },

    label: function (action) {
      var k = this.data.keys[action];
      return NAMES[k] || (k.length === 1 ? k.toUpperCase() : k);
    },

    rows: function () {
      var d = this.data, pct = function (v) { return Math.round(v * 100) + "%"; };
      return [
        { label: "总音量", key: "master", val: pct(d.master) },
        { label: "音乐", key: "music", val: pct(d.music) },
        { label: "音效", key: "sfx", val: pct(d.sfx) },
        { label: "屏幕震动", key: "shake", val: pct(d.shake) },
        { label: "伤害数字", key: "numbers", val: d.numbers ? "开" : "关" },
        { label: "按键设置", go: "keys" },
        { label: "恢复默认", go: "reset" },
        { label: "返回", go: "back" }
      ];
    },

    menu: function (g) {
      var inp = g.input, rows = this.rows(), r;
      g.menu(rows.length, "up", "down");
      r = rows[g.cursor];
      var dir = (inp.rightPress ? 1 : 0) - (inp.leftPress ? 1 : 0);
      if (dir && r.key === "numbers") this.data.numbers = !this.data.numbers;
      else if (dir && r.key) this.data[r.key] = clamp(this.data[r.key] + dir * 0.1);
      if (dir && r.key) { this.apply(); this.save(); G.Sound.play("click"); }
      if (inp.pausePress || (inp.interactPress && r.go === "back")) { g.leaveSettings(); return; }
      if (inp.interactPress && r.key === "numbers") { this.data.numbers = !this.data.numbers; this.save(); }
      if (inp.interactPress && r.go === "keys") { g.mode = "keys"; g.cursor = 0; g.listening = null; }
      if (inp.interactPress && r.go === "reset") { this.reset(); G.Sound.play("click"); }
    },

    keysMenu: function (g) {
      var inp = g.input;
      if (g.listening) return; // 等下一次按键，由 keydown 收走
      g.menu(ACTIONS.length + 1, "up", "down");
      var back = g.cursor === ACTIONS.length;
      if (inp.pausePress || (inp.interactPress && back)) { g.mode = "settings"; g.cursor = 5; return; }
      if (inp.interactPress) g.listening = ACTIONS[g.cursor][0];
    }
  };

  W.Settings = S;
})();
