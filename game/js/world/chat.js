/* 聊天：收发、频率、头顶气泡、左下角聊天框。文字和图片都只画在 Canvas 上，不进 DOM */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U;
  var KEEP = 30, ROWS = 6, BUBBLE_LIFE = 6000, BOX_LIFE = 12000, LINE = 14, MAX_LINES = 3, MAX_SIDE = 1024;
  var TEXT_GAP = 1000, IMG_GAP = 5000, MAX_TEXT = 120, MAX_IMG = 96 * 1024, ROW_CHARS = 19;
  var IMG_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

  function now() { return Date.now(); }

  // 按字符拆，不能把 emoji 切成两半
  function chars(s) { return Array.from(String(s || "")); }

  function decode(entry, src) {
    var im = new Image();
    im.onload = function () {
      // 小文件也可能解出超大图，这种直接扔掉
      if (im.naturalWidth > MAX_SIDE || im.naturalHeight > MAX_SIDE || !im.naturalWidth) { entry.img = null; entry.text = "（图片太大，已拦截）"; return; }
      entry.img = im;
    };
    im.onerror = function () { entry.img = null; entry.text = "（图片无法显示）"; };
    entry.img = null;
    entry.loading = true;
    im.src = src;
  }

  // 返回气泡中心的 x。美术的气泡尾巴在左下角，框向右展开，让尾巴对准头顶
  function bubbleBox(ctx, x, y, w, h) {
    if (W.ArtPack.nine(ctx, "bubble", x - 18, y - h, w + 12, h + 12, [32, 20, 20, 24], 0.5)) return x - 12 + w / 2;
    ctx.fillStyle = "rgba(14,10,16,0.86)";
    ctx.strokeStyle = "rgba(255,217,138,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(x - w / 2, y - h, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 8);
    ctx.closePath();
    ctx.fill();
    return x;
  }

  var C = W.Chat = {
    EMOTES: ["😀", "😂", "😍", "😎", "😭", "😡", "🤔", "😱", "👍", "👎", "👏", "🙏", "🔥", "💀", "🎉", "❤️"],
    MAX_TEXT: MAX_TEXT, MAX_IMG: MAX_IMG, IMG_OK: IMG_OK,
    log: [], bubbles: {}, textAt: 0, imgAt: 0, lastAt: 0,

    ready: function (g) {
      if (W.Net.status !== "on") return false;
      return !!g.coop || !!g.duel || (W.Hall.active(g) && W.Hall.joined);
    },

    wrap: function (text) {
      var c = chars(text), out = [];
      for (var i = 0; i < c.length && out.length < MAX_LINES; i += LINE) out.push(c.slice(i, i + LINE).join(""));
      if (c.length > LINE * MAX_LINES) out[MAX_LINES - 1] = chars(out[MAX_LINES - 1]).slice(0, LINE - 1).join("") + "…";
      return out;
    },

    add: function (g, m, key) {
      var actor = key === "me" ? g.player : W.Hall.others[key] || g.ghost;
      var e = { key: key, hero: actor && actor.id, name: m.name || "", text: m.text || "", emo: m.emo, at: now(), img: null };
      if (m.img) {
        if (IMG_OK.test(m.img) && m.img.length <= MAX_IMG) decode(e, m.img);
        else e.text = "（图片无法显示）";
      }
      this.log.push(e);
      if (this.log.length > KEEP) this.log.shift();
      this.bubbles[key] = e;
      this.lastAt = e.at;
      return e;
    },

    // 超频时提示一下，服务器还会再查一次
    send: function (g, body) {
      if (!this.ready(g)) return false;
      var t = now(), img = !!body.img;
      if (t - (img ? this.imgAt : this.textAt) < (img ? IMG_GAP : TEXT_GAP)) {
        g.toast = "发太快了";
        g.toastT = 1.5;
        return false;
      }
      if (img) this.imgAt = t; else this.textAt = t;
      W.Net.send(Object.assign({ t: "chat" }, body));
      this.add(g, Object.assign({ name: W.Hall.myName(g) }, body), "me");
      return true;
    },

    say: function (g, text) {
      var s = chars(String(text || "").trim()).slice(0, MAX_TEXT).join("");
      return s ? this.send(g, { text: s }) : false;
    },

    emote: function (g, i) { return this.send(g, { emo: i }); },
    image: function (g, url) { return this.send(g, { img: url }); },

    receive: function (g, m) { this.add(g, m, m.id); },

    actor: function (g, key) {
      if (key === "me") return g.player;
      return W.Hall.others[key] || g.ghost || null;
    },

    live: function (e) { return !!e && now() - e.at < BUBBLE_LIFE; },

    drawBubbles: function (ctx, g) {
      var self = this;
      Object.keys(this.bubbles).forEach(function (key) {
        var e = self.bubbles[key], a = self.actor(g, key);
        if (!self.live(e)) { delete self.bubbles[key]; return; }
        if (a) self.bubble(ctx, a, e);
      });
    },

    bubble: function (ctx, a, e) {
      var x = a.x, y = a.y - a.h - 40;
      if (e.img) {
        var k = 96 / Math.max(e.img.naturalWidth, e.img.naturalHeight), w = e.img.naturalWidth * k, h = e.img.naturalHeight * k;
        var ix = bubbleBox(ctx, x, y, w + 12, h + 12);
        ctx.drawImage(e.img, ix - w / 2, y - h - 6, w, h);
        return;
      }
      ctx.textAlign = "center";
      if (e.emo !== undefined && e.emo !== null) {
        var ex = bubbleBox(ctx, x, y, 72, 72);
        var pic = W.ArtPack.img("emote_" + (e.emo < 10 ? "0" : "") + e.emo);
        if (pic) { ctx.drawImage(pic, ex - 28, y - 64, 56, 56); return; }
        ctx.font = "48px sans-serif";
        ctx.fillStyle = "#fff";
        ctx.fillText(this.EMOTES[e.emo] || "", ex, y - 20);
        return;
      }
      var lines = this.wrap(e.text), wide = 0;
      ctx.font = "600 16px sans-serif";
      lines.forEach(function (l) { wide = Math.max(wide, ctx.measureText(l).width); });
      var tx = bubbleBox(ctx, x, y, wide + 28, lines.length * 22 + 16);
      ctx.font = "600 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = W.ArtPack.img("bubble") ? "#3a2a1c" : "#efe2c4"; // 美术的气泡是浅色羊皮纸
      lines.forEach(function (l, i) { ctx.fillText(l, tx, y - (lines.length - i) * 22 + 8); });
    },

    visible: function (g) {
      return !!this.log.length && (!!g.chatOpen || now() - this.lastAt < BOX_LIFE);
    },

    drawBox: function (ctx, g) {
      if (!this.visible(g)) return;
      var K = W.HUD.kit, list = this.log.slice(-ROWS), left = BOX_LIFE - (now() - this.lastAt);
      var y = 626, x = 24;
      ctx.save();
      ctx.globalAlpha = g.chatOpen ? 1 : U.clamp(left / 2000, 0, 1);
      var h = list.reduce(function (s, e) { return s + (e.img ? 48 : 24); }, 10);
      if (!W.ArtPack.nine(ctx, "chat_box", x - 12, y - h + 8, 348, h + 8, [16, 16, 16, 16])) {
        ctx.fillStyle = "rgba(10,8,14,0.55)";
        ctx.fillRect(x - 8, y - h + 12, 340, h);
      }
      for (var i = list.length - 1; i >= 0; i--) {
        var e = list[i], name = e.name + "：", head = e.key === "me" ? "#8ed0a0" : "#ffd98a";
        var avatar = e.hero && W.ArtPack.img("avatar_" + e.hero), nameX = x;
        if (avatar) { ctx.drawImage(avatar, x, y - 18, 20, 20); nameX += 23; }
        K.text(ctx, name, nameX, y, "600 14px " + K.SANS, head);
        var nx = nameX + ctx.measureText(name).width;
        if (e.img) {
          var k = 42 / Math.max(e.img.naturalWidth, e.img.naturalHeight);
          ctx.drawImage(e.img, nx, y - 34, e.img.naturalWidth * k, e.img.naturalHeight * k);
          y -= 48;
          continue;
        }
        var body = e.emo !== undefined && e.emo !== null ? this.EMOTES[e.emo] || "" : chars(e.text).slice(0, ROW_CHARS).join("") + (chars(e.text).length > ROW_CHARS ? "…" : "");
        K.text(ctx, body, nx, y, "400 14px " + K.SANS, "#efe2c4");
        y -= 24;
      }
      ctx.restore();
    }
  };
})();
