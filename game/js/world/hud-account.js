/* 账号界面。输入框用 DOM，这样中文输入法和密码管理器都能用。文字一律走 textContent，不拼 HTML */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var box = null, msg = null;

  function el(tag, css, text) {
    var n = document.createElement(tag);
    n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  function button(text, fn, main) {
    var b = el("button", "flex:1;padding:10px;font-size:16px;cursor:pointer;border:1px solid #8a7c64;background:" + (main ? "#6e4a22" : "#2a2230") + ";color:#efe2c4", text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  function input(type, label, auto) {
    var i = el("input", "display:block;width:100%;box-sizing:border-box;margin:6px 0 14px;padding:10px;font-size:16px;background:#14121a;color:#efe2c4;border:1px solid #6e6450");
    i.type = type;
    i.placeholder = label;
    i.autocomplete = auto;
    i.setAttribute("aria-label", label);
    return i;
  }

  function shell(title) {
    close();
    box = el("div", "position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);z-index:10;font-family:serif");
    var card = el("div", "width:min(420px,calc(100vw - 32px));padding:24px;background:#1a1620;border:1px solid #8a7c64;color:#c8b89a");
    card.appendChild(el("h2", "margin:0 0 16px;text-align:center;color:#efe2c4;font-weight:600", title));
    box.appendChild(card);
    document.body.appendChild(box);
    return card;
  }

  function close() {
    if (box) box.remove();
    box = null;
    msg = null;
  }

  function leave(g) {
    close();
    if (g.mode === "account") g.mode = g.accountBack || "title";
    g.refreshTitle();
  }

  function summary(p) {
    var a = null;
    try { a = JSON.parse(p.active); } catch (e) { a = null; }
    if (!a) return "没有当前角色";
    var h = G.HEROES.filter(function (x) { return x.id === a.hero; })[0];
    return (h ? h.name : "?") + " Lv." + (a.level || 1) + "  " + (a.savedAt ? new Date(a.savedAt).toLocaleString() : "");
  }

  function signIn(g) {
    var card = shell("账号");
    var name = input("text", "用户名", "username"), pw = input("password", "密码", "current-password");
    card.appendChild(name);
    card.appendChild(pw);
    msg = el("p", "min-height:20px;margin:0 0 10px;color:#d8705a;font-size:14px");
    card.appendChild(msg);
    var row = el("div", "display:flex;gap:10px");
    function go(path) {
      msg.textContent = "连接中……";
      W.Cloud.enter(g, path, name.value.trim(), pw.value).then(function (err) {
        pw.value = "";
        if (err) { if (msg) msg.textContent = err; return; }
        if (!W.Cloud.conflict) leave(g);
      });
    }
    row.appendChild(button("登录", function () { go("/api/login"); }, true));
    row.appendChild(button("注册", function () { go("/api/register"); }));
    row.appendChild(button("返回", function () { leave(g); }));
    card.appendChild(row);
    card.appendChild(el("p", "margin:14px 0 0;font-size:13px;color:#8a7c64", "存档保存在开服务器的那台电脑上。局域网没有加密，请不要用你在别处用过的密码。忘记密码目前无法找回。"));
    card.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") go("/api/login");
      if (ev.key === "Escape") leave(g);
    });
    name.focus();
  }

  function signedIn(g) {
    var card = shell(W.Cloud.state.name);
    card.appendChild(el("p", "text-align:center;margin:0 0 16px", W.Cloud.label()));
    var row = el("div", "display:flex;gap:10px");
    row.appendChild(button("立即同步", function () { W.Cloud.reconcile(g).then(function () { if (!W.Cloud.conflict) leave(g); }); }, true));
    row.appendChild(button("退出登录", function () { W.Cloud.logout(g).then(function () { leave(g); }); }));
    row.appendChild(button("返回", function () { leave(g); }));
    card.appendChild(row);
    card.appendChild(el("p", "margin:14px 0 0;font-size:13px;color:#8a7c64", "退出登录不会删除这台设备上的存档。"));
  }

  // 没连上服务器时说清楚怎么办，别让入口消失
  function noServer(g) {
    var card = shell("账号");
    card.appendChild(el("p", "margin:0 0 12px", "账号要连上游戏服务器才能用，现在这个页面没有连上。"));
    card.appendChild(el("p", "margin:0 0 16px", "请关掉这个页面，双击项目文件夹里的“开始联机.bat”启动脚本，等浏览器打开后再点“账号”。"));
    var row = el("div", "display:flex;gap:10px");
    row.appendChild(button("知道了", function () { leave(g); }, true));
    card.appendChild(row);
  }

  W.Account = {
    open: function (g) {
      g.accountBack = g.mode;
      g.mode = "account";
      if (!W.Cloud.available()) noServer(g);
      else if (W.Cloud.signedIn()) signedIn(g);
      else signIn(g);
    },

    showConflict: function (g) {
      var c = W.Cloud.conflict, card = shell("两边的存档不一样");
      if (g.mode !== "account") { g.accountBack = g.mode; g.mode = "account"; }
      card.appendChild(el("p", "margin:0 0 6px", "这台设备：" + summary(c.local)));
      card.appendChild(el("p", "margin:0 0 16px", "云端：" + summary(c.remote)));
      var row = el("div", "display:flex;gap:10px");
      row.appendChild(button("用云端", function () { close(); g.mode = g.accountBack || "title"; W.Cloud.resolve(g, true); }, true));
      row.appendChild(button("用这台设备", function () { close(); g.mode = g.accountBack || "title"; W.Cloud.resolve(g, false); }));
      card.appendChild(row);
      card.appendChild(el("p", "margin:14px 0 0;font-size:13px;color:#8a7c64", "没选中的那份不会马上消失：本地留一份备份，服务器保留最近 5 个版本。"));
    },

    close: close
  };

  // 打开时游戏停住，只画暗幕
  W.Modes.account = { update: function () {}, draw: function (ctx) { W.HUD.kit.fade(ctx, 0.5); } };
})();
