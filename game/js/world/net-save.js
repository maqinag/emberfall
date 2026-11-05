/* 存档搬家：双击打开的页面和局域网页面是两个来源，服务器开着时把存档和设置带过去 */
(function () {
  "use strict";

  var G = window.G, W = G.World, N = W.Net;
  var SAVE_KEY = N.SAVE_KEY, DEFAULT_PORT = 5181;

  Object.assign(N, {
    // 双击打开的文件和 localhost 是两个来源，浏览器不让它们共享存档。
    // 服务器开着时统一到 localhost，把这边的存档和设置带过去
    forward: function (tries) {
      var m = location.search.match(/[?&]lan=(\d{2,5})/);
      var base = "http://localhost:" + (m ? m[1] : DEFAULT_PORT) + "/";
      fetch(base + "net/info").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.lan) return;
        var pack = { save: localStorage.getItem(SAVE_KEY), settings: localStorage.getItem(W.Settings.KEY), slots: W.Slots.all(), account: localStorage.getItem(W.Slots.ACCOUNT) };
        location.replace(base + "#import=" + encodeURIComponent(JSON.stringify(pack)));
      }).catch(function () {
        // 服务器可能还在启动；一直连不上就是单机打开，留在本页
        if (tries > 0) setTimeout(function () { N.forward(tries - 1); }, 500);
      });
    },

    importSave: function () {
      var m = location.hash.match(/^#import=(.+)$/);
      if (!m) return;
      history.replaceState(null, "", location.pathname);
      try {
        var pack = JSON.parse(decodeURIComponent(m[1]));
        var incoming = pack.save ? JSON.parse(pack.save) : null;
        var own = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
        var valid = incoming && G.HEROES.some(function (h) { return h.id === incoming.hero; });
        // 任何网页都能跳到这个地址带上假存档，所以已有存档时必须玩家确认，并留底
        var newer = valid && (!own || (incoming.savedAt || 0) > (own.savedAt || 0));
        if (newer && own && !window.confirm("要用另一个页面带来的存档替换这里的存档吗？不确定就选取消。")) return;
        if (newer && own) localStorage.setItem("emberfall.import.bak", localStorage.getItem(SAVE_KEY));
        if (newer) localStorage.setItem(SAVE_KEY, pack.save);
        // 这里还在脚本加载阶段，W.Slots 没定义，直接按键名写
        Object.keys(pack.slots || {}).forEach(function (h) {
          var key = SAVE_KEY + "." + h, mine = JSON.parse(localStorage.getItem(key) || "null"), theirs = JSON.parse(pack.slots[h]);
          if (theirs && theirs.hero === h && (!mine || (theirs.savedAt || 0) > (mine.savedAt || 0))) localStorage.setItem(key, pack.slots[h]);
        });
        if (pack.account && !localStorage.getItem("emberfall.account.v1")) localStorage.setItem("emberfall.account.v1", pack.account);
        if (pack.settings && !localStorage.getItem(W.Settings.KEY)) {
          localStorage.setItem(W.Settings.KEY, pack.settings);
          W.Settings.load();
        }
      } catch (e) {
        if (window.console) console.warn("[net] 存档迁移失败，保留现有存档", e);
      }
    }
  });

  N.importSave();
  N.probe();
})();
