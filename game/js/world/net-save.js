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
        var pack = { save: localStorage.getItem(SAVE_KEY), settings: localStorage.getItem(W.Settings.KEY) };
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
        if (valid && (!own || (incoming.savedAt || 0) > (own.savedAt || 0))) localStorage.setItem(SAVE_KEY, pack.save);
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
