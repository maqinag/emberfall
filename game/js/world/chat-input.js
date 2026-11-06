/* 聊天输入栏：真实输入框才能打中文。只用 textContent，别人的内容不会进这里 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var MAX_SIDE = 256, MAX_FILE = 20 * 1024 * 1024, QUALITY = [0.8, 0.6, 0.4, 0.25];
  var bar, field, panel, picker, game;

  function make(tag, css, text) {
    var n = document.createElement(tag);
    n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  // 按钮不抢焦点，否则打字的按键会漏回游戏
  function button(label, fn) {
    var b = make("button", "font-size:18px;width:38px;height:34px;background:#2a2230;color:#efe2c4;border:1px solid #6e6450;cursor:pointer", label);
    b.type = "button";
    b.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
    b.addEventListener("click", fn);
    return b;
  }

  function fail(msg) { game.toast = msg; game.toastT = 2.5; }

  function encode(im) {
    var k = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    var x = c.getContext("2d");
    x.fillStyle = "#1c1820"; // JPEG 没有透明，透明底默认会变黑
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    for (var i = 0; i < QUALITY.length; i++) {
      var url = c.toDataURL("image/jpeg", QUALITY[i]);
      if (url.length <= W.Chat.MAX_IMG) return url;
    }
    return null;
  }

  var I = W.ChatInput = {
    open: function (g) {
      game = g;
      if (!W.Chat.ready(g)) { fail("联网进入大厅后才能聊天"); return false; }
      this.build();
      g.input = {};
      g.chatOpen = true;
      this.place();
      bar.style.display = "flex";
      field.value = "";
      field.focus();
      return true;
    },

    close: function (g) {
      (g || game).chatOpen = false;
      if (!bar) return;
      bar.style.display = "none";
      panel.style.display = "none";
      field.blur();
    },

    refocus: function () { if (field) field.focus(); },

    // 画面有黑边时要跟着 Canvas 实际位置走
    place: function () {
      var r = document.getElementById("game").getBoundingClientRect(), k = r.width / 1280;
      bar.style.left = Math.round(r.left + 16 * k) + "px";
      bar.style.top = Math.round(r.top + 640 * k) + "px";
    },

    submit: function () {
      var v = field.value;
      if (v.trim()) W.Chat.say(game, v);
      this.close(game);
    },

    // 选文件和粘贴共用。本地重新编码，照片里的定位信息不会发出去
    file: function (f) {
      if (!f) return Promise.resolve(false);
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { fail("只支持 PNG、JPEG、WebP、GIF"); return Promise.resolve(false); }
      if (f.size > MAX_FILE) { fail("图片太大"); return Promise.resolve(false); }
      return new Promise(function (done) {
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
          URL.revokeObjectURL(url);
          var data = encode(im);
          if (!data) { fail("图片太大"); done(false); return; }
          done(W.Chat.image(game, data));
          I.close(game);
        };
        im.onerror = function () { URL.revokeObjectURL(url); fail("这张图片打不开"); done(false); };
        im.src = url;
      });
    },

    build: function () {
      if (bar) return;
      bar = make("div", "position:fixed;display:none;gap:6px;align-items:center;z-index:20");
      field = make("input", "width:260px;height:32px;padding:0 8px;font-size:16px;background:#14101a;color:#efe2c4;border:1px solid #6e6450;outline:none");
      field.maxLength = W.Chat.MAX_TEXT;
      field.placeholder = "Enter 发送  Esc 关闭";
      panel = make("div", "position:absolute;bottom:42px;left:0;display:none;grid-template-columns:repeat(8,38px);gap:4px;padding:6px;background:#14101a;border:1px solid #6e6450");
      picker = make("input", "display:none");
      picker.type = "file";
      picker.accept = "image/png,image/jpeg,image/webp,image/gif";
      W.Chat.EMOTES.forEach(function (e, i) {
        var b = button(e, function () { W.Chat.emote(game, i); I.close(game); }), pic = W.ArtPack.img("emote_" + (i < 10 ? "0" : "") + i);
        if (pic) { b.textContent = ""; b.title = e; b.style.padding = "0"; var im = make("img", "width:34px;height:30px;object-fit:contain;pointer-events:none"); im.src = pic.src; b.appendChild(im); }
        panel.appendChild(b);
      });
      field.addEventListener("keydown", function (ev) {
        // 输入法选词时的 Enter 是选字，不是发送
        if (ev.isComposing || ev.keyCode === 229) return;
        if (ev.key === "Enter") { ev.preventDefault(); I.submit(); }
        if (ev.key === "Escape") { ev.preventDefault(); I.close(game); }
      });
      field.addEventListener("paste", function (ev) {
        var items = (ev.clipboardData && ev.clipboardData.items) || [];
        for (var i = 0; i < items.length; i++) {
          if (items[i].kind === "file" && items[i].type.indexOf("image/") === 0) { ev.preventDefault(); I.file(items[i].getAsFile()); return; }
        }
      });
      picker.addEventListener("change", function () { I.file(picker.files[0]); picker.value = ""; });
      bar.appendChild(panel);
      bar.appendChild(field);
      bar.appendChild(button("😀", function () { panel.style.display = panel.style.display === "grid" ? "none" : "grid"; field.focus(); }));
      bar.appendChild(button("图", function () { picker.click(); }));
      bar.appendChild(picker);
      document.body.appendChild(bar);
      window.addEventListener("resize", function () { if (game && game.chatOpen) I.place(); });
    }
  };
})();
