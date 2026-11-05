/* ⚠️ SECURITY-SENSITIVE：账号登录和云存档同步。只在局域网方式打开时工作，不登录时什么都不做。
   宁可让玩家选，也不自动覆盖：两边都改过时一定弹冲突框 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var KEY = "emberfall.cloud.v1", BACKUP = "emberfall.cloud.bak", OWNER = "emberfall.cloud.owner";
  var RETRY = 30;

  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function fingerprint(pack) {
    var s = JSON.stringify([pack.active, pack.slots, pack.account]), h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36) + "." + s.length;
  }

  function isEmpty(pack) { return !pack.active && !Object.keys(pack.slots).length; }

  var C = W.Cloud = {
    state: null,      // {name, token, rev, fp}，密码永远不存
    status: "off",    // off | idle | busy | offline | conflict | relogin
    dirty: false,
    wait: 0,
    seen: false,
    conflict: null,

    available: function () { return !!W.Net.lan; },
    signedIn: function () { return !!(this.state && this.state.token); },

    load: function () {
      try { this.state = JSON.parse(ls(KEY)); } catch (e) { this.state = null; }
      if (this.state && typeof this.state.token !== "string") this.state = null;
    },

    keep: function () {
      try {
        if (this.state) localStorage.setItem(KEY, JSON.stringify(this.state));
        else localStorage.removeItem(KEY);
      } catch (e) {
        if (window.console) console.warn("[cloud] 登录状态写入失败", e.name);
      }
    },

    pack: function () {
      return { active: ls(W.Net.SAVE_KEY), slots: W.Slots.all(), account: ls(W.Slots.ACCOUNT) };
    },

    request: function (method, path, body) {
      var h = { "Content-Type": "application/json" };
      if (this.signedIn()) h.Authorization = "Bearer " + this.state.token;
      return fetch(path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; });
      });
    },

    // 登录和注册共用。返回错误提示，成功时返回空
    enter: function (g, path, name, password) {
      var self = this;
      return this.request("POST", path, { name: name, password: password }).then(function (r) {
        // 旧服务器没有账号接口，没有 JSON 错误信息
        if (r.status !== 200 && r.status !== 201) return (r.json && r.json.error) || "服务器是旧版本。请在任务栏找到 Emberfall server 窗口并关掉，再运行开始联机.bat";
        self.state = { name: r.json.name, token: r.json.token, rev: 0, fp: null };
        self.keep();
        return self.reconcile(g).then(function () {
          try { localStorage.setItem(OWNER, r.json.name); } catch (e) { self.status = "offline"; }
          return "";
        });
      }).catch(function () { return "连不上服务器"; });
    },

    logout: function (g) {
      var self = this, done = function () {
        self.state = null; self.keep(); self.status = "off"; self.dirty = false; self.conflict = null;
        g.refreshTitle();
      };
      return this.request("POST", "/api/logout", {}).then(done, done);
    },

    lost: function () {
      this.state.token = "";
      this.keep();
      this.status = "relogin";
    },

    // 对齐本地和云端。这是唯一会改本地存档的入口
    reconcile: function (g) {
      var self = this, st = this.state;
      if (!this.signedIn() || this.busy) return Promise.resolve();
      this.busy = true;
      this.status = "busy";
      return this.request("GET", "/api/saves").then(function (r) {
        self.busy = false;
        if (r.status === 401) { self.lost(); return null; }
        if (r.status !== 200) { self.status = "offline"; return null; }
        var local = self.pack(), lf = fingerprint(local), remote = r.json;
        if (!remote.data) {
          st.rev = remote.rev;
          if (isEmpty(local)) return self.settle(lf);
          // 这台设备上一次登录的是别人：别把别人的档悄悄传进新账号
          var owner = ls(OWNER);
          if (owner && owner !== st.name && !window.confirm("这台设备上的存档来自账号「" + owner + "」，要上传到「" + st.name + "」吗？")) return self.settle(lf);
          return self.push(g);
        }
        var rf = fingerprint(remote.data);
        if (rf === lf) { st.rev = remote.rev; return self.settle(lf); }
        var localClean = isEmpty(local) || lf === st.fp, remoteClean = remote.rev === st.rev;
        if (remoteClean) return self.push(g);
        // 正在游戏中不能把存档换掉，让玩家决定
        if (localClean && g.mode === "title") { self.apply(g, remote.data, remote.rev); return null; }
        self.conflict = { local: local, remote: remote.data, rev: remote.rev };
        self.status = "conflict";
        W.Account.showConflict(g);
        return null;
      }).catch(function () { self.busy = false; self.status = "offline"; });
    },

    settle: function (fp) {
      this.state.fp = fp;
      this.keep();
      // 上传途中又存了档，这次不算传完
      this.dirty = this.signedIn() && fingerprint(this.pack()) !== fp;
      this.status = "idle";
    },

    // 换成云端存档前，本地这份先留底
    apply: function (g, data, rev) {
      var old = this.pack();
      try {
        localStorage.setItem(BACKUP, JSON.stringify(old));
        if (data.active) localStorage.setItem(W.Net.SAVE_KEY, data.active);
        Object.keys(data.slots).forEach(function (h) { localStorage.setItem(W.Slots.key(h), data.slots[h]); });
        if (data.account) localStorage.setItem(W.Slots.ACCOUNT, data.account);
      } catch (e) {
        // 写一半失败时全部写回去，不留半新半旧的状态
        try {
          if (old.active) localStorage.setItem(W.Net.SAVE_KEY, old.active);
          Object.keys(old.slots).forEach(function (h) { localStorage.setItem(W.Slots.key(h), old.slots[h]); });
          if (old.account) localStorage.setItem(W.Slots.ACCOUNT, old.account);
        } catch (e2) {
          if (window.console) console.warn("[cloud] 回滚失败，备份在 " + BACKUP);
        }
        this.status = "offline";
        return false;
      }
      this.state.rev = rev;
      this.settle(fingerprint(this.pack()));
      g.save = g.readSave();
      g.refreshTitle();
      return true;
    },

    push: function (g) {
      var self = this, st = this.state, data = this.pack(), fp = fingerprint(data);
      if (isEmpty(data)) { this.dirty = false; return Promise.resolve(); }
      this.busy = true;
      this.status = "busy";
      return this.request("PUT", "/api/saves", { rev: st.rev, data: data }).then(function (r) {
        self.busy = false;
        if (r.status === 200) { st.rev = r.json.rev; self.settle(fp); return null; }
        if (r.status === 401) { self.lost(); return null; }
        if (r.status === 409) return self.reconcile(g);
        self.status = "offline";
        return null;
      }).catch(function () { self.busy = false; self.status = "offline"; });
    },

    resolve: function (g, useRemote) {
      var c = this.conflict;
      if (!c) return Promise.resolve();
      this.conflict = null;
      if (useRemote) {
        this.apply(g, c.remote, c.rev);
        // 游戏中换档要回到标题，内存里的进度已经作废
        if (g.mode !== "title") { g.mode = "title"; g.run = null; g.cursor = 0; }
        return Promise.resolve();
      }
      this.state.rev = c.rev;
      return this.push(g);
    },

    note: function () { if (this.signedIn()) this.dirty = true; },
    flush: function () { this.wait = 0; },

    tick: function (g, dt) {
      if (!this.available()) return;
      if (!this.seen) {
        this.seen = true;
        this.load();
        g.refreshTitle();
        if (this.signedIn()) this.reconcile(g);
        return;
      }
      this.wait = Math.max(0, this.wait - dt);
      if (!this.dirty || this.wait > 0 || this.busy || this.conflict || !this.signedIn()) return;
      this.wait = RETRY;
      this.push(g);
    },

    label: function () {
      if (!this.available()) return "";
      if (this.status === "relogin") return "云存档：登录已过期";
      if (!this.signedIn()) return "云存档未登录";
      var s = { idle: "已同步", busy: "同步中", offline: "离线，稍后再传", conflict: "有冲突待处理", off: "已登录" }[this.status];
      return this.state.name + " · " + (this.dirty && this.status === "idle" ? "待上传" : s);
    }
  };

  C.fingerprint = fingerprint;
})();
