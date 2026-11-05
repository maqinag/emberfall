/* 三位英雄各一份存档，加一份账号级名册。
   当前角色仍存在原来的键上，切换时才把它放进自己的格子，所以旧存档不用迁移 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var ACCOUNT = "emberfall.account.v1";

  function slotKey(h) { return W.Net.SAVE_KEY + "." + h; }

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) {
      if (window.console) console.warn("[slots] 写入失败", e);
      return false;
    }
  }

  W.Slots = {
    key: slotKey,
    ACCOUNT: ACCOUNT,

    info: function (h) {
      var active = read(W.Net.SAVE_KEY);
      return active && active.hero === h ? active : read(slotKey(h));
    },

    // 把当前角色收进自己的格子。写失败就不继续，不能丢档
    shelve: function () {
      var active = read(W.Net.SAVE_KEY);
      return !active || !active.hero || write(slotKey(active.hero), active);
    },

    choose: function (g, h) {
      var s = this.info(h);
      if (!this.shelve()) return false;
      if (s) {
        write(W.Net.SAVE_KEY, s);
        g.save = s;
        g.loadGame();
      } else g.newGame(h);
      return true;
    },

    // 重开前先留一份备份，手滑了还能找回
    restart: function (g, h) {
      var s = this.info(h);
      if (s && !write(slotKey(h) + ".bak", s)) return false;
      if (!this.shelve()) return false;
      try {
        localStorage.removeItem(slotKey(h));
        var active = read(W.Net.SAVE_KEY);
        if (active && active.hero === h) localStorage.removeItem(W.Net.SAVE_KEY);
      } catch (e) { return false; }
      g.save = null;
      g.newGame(h);
      return true;
    },

    all: function () {
      var out = {};
      G.HEROES.forEach(function (h) { var v = localStorage.getItem(slotKey(h.id)); if (v) out[h.id] = v; });
      return out;
    }
  };

  /* 名册：账号级，三位英雄共用 */
  function load() {
    var d = read(ACCOUNT) || {};
    return { names: d.names || {}, foes: d.foes || {}, legends: d.legends || {}, deep: d.deep || {} };
  }

  W.Roster = {
    data: load,
    has: function (kind, id) { return !!load()[kind][id]; },

    note: function (kind, id) {
      var d = load();
      if (d[kind][id]) return false;
      d[kind][id] = 1;
      write(ACCOUNT, d);
      return true;
    },

    rift: function (hero, n) {
      var d = load();
      d.rift = d.rift || {};
      if (n <= (d.rift[hero] || 0)) return;
      d.rift[hero] = n;
      write(ACCOUNT, d);
    },

    deep: function (hero, n) {
      var d = load();
      if (n <= (d.deep[hero] || 0)) return;
      d.deep[hero] = n;
      write(ACCOUNT, d);
    },

    counts: function () {
      var d = load();
      return {
        names: Object.keys(d.names).length, namesAll: Object.keys(W.Names.LIST).length,
        foes: Object.keys(d.foes).length, foesAll: Object.keys(W.TUNE.FOES).length + Object.keys(W.TUNE.BOSSES).length,
        legends: Object.keys(d.legends).length, legendsAll: Object.keys(W.Legend.LIST).length,
        deep: d.deep
      };
    }
  };
})();
