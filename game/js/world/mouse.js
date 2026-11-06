/* 鼠标：界面在绘制时登记可点区域，下一帧统一处理。键盘永远可用，鼠标只在真的动了或点了才改选择 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var LW = 1280, LH = 720;
  // 点一下就算确认的页面，没有别的区域吃掉这次点击时才生效
  var ANYWHERE = { talk: 1, intro: 1, dead: 1, ending: 1, arrival: 1, runend: 1 };
  var BACK = /^(›\s+)?(返回|离开|起身)$/;

  function press(g, name) { g.input[name + "Press"] = true; }

  // 数字 i 的默认处理：悬停选中，左键确认，右键返回
  function rowHandler(i) {
    return {
      hover: function (g) { if (g.cursor !== i) { g.cursor = i; G.Sound.play("click"); } },
      click: function (g) { g.cursor = i; press(g, "interact"); }
    };
  }

  var M = W.Mouse = {
    x: -1, y: -1, moved: false, clicked: false, rightClicked: false,
    down: false, drag: null, last: null, zones: [], hot: null,

    begin: function () { this.zones = []; },

    // handler 是数字（默认行）或 {hover, click, right, drag, wheel, play}
    zone: function (x, y, w, h, handler) {
      if (typeof handler === "number") handler = rowHandler(handler);
      this.zones.push({ x: x, y: y, w: w, h: h, h2: handler || {} });
    },

    row: function (i, x, y, w, h) { this.zone(x, y, w, h, i); },

    // 返回、离开、起身这几个字自动变成可点的，点了等于按 Esc
    back: function (ctx, s, x, y) {
      var w = ctx.measureText(s).width, left = ctx.textAlign === "center" ? x - w / 2 : ctx.textAlign === "right" ? x - w : x;
      this.zone(left - 24, y - 24, w + 48, 36, { click: function (g) { press(g, "pause"); }, nohover: true });
    },
    isBack: function (s) { return BACK.test(s); },

    // 窗口坐标换成 1280×720 的逻辑坐标，画面有黑边时按画布的实际位置算
    toLogical: function (cx, cy) {
      var cv = document.getElementById("game");
      if (!cv) return { x: -1, y: -1 };
      var r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return { x: -1, y: -1 };
      return { x: (cx - r.left) * LW / r.width, y: (cy - r.top) * LH / r.height };
    },

    inside: function (z, x, y) { return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h; },

    // 后登记的盖在上面
    at: function (x, y, play) {
      for (var i = this.zones.length - 1; i >= 0; i--) {
        var z = this.zones[i];
        if (play && !z.h2.play) continue;
        if (this.inside(z, x, y)) return z;
      }
      return null;
    },

    move: function (cx, cy) {
      var p = this.toLogical(cx, cy);
      if (p.x === this.x && p.y === this.y) return;
      this.last = this.last || p;
      this.px = this.x; this.py = this.y;
      this.x = p.x; this.y = p.y;
      this.moved = true;
      if (this.down && this.drag && this.drag.h2.drag && this.px >= 0) this.dragged = { dx: this.x - this.px, dy: this.y - this.py };
    },

    press: function (button, cx, cy) {
      if (cx !== undefined) this.move(cx, cy);
      if (button === 2) this.rightClicked = true;
      else if (button === 0) {
        this.down = true;
        this.clicked = true;
        this.drag = this.at(this.x, this.y, false);
        this.downAt = { x: this.x, y: this.y };
      }
    },

    // releaseClick 的区域在松开时才算点击，按下后拖动就不算，这样能从节点上开始拖
    release: function () {
      var z = this.drag;
      if (z && z.h2.releaseClick && this.downAt && Math.hypot(this.x - this.downAt.x, this.y - this.downAt.y) <= 6) this.relClick = z;
      this.down = false; this.drag = null; this.dragged = null;
    },

    // 返回 true 表示滚轮被悬停的区域用掉了，菜单不要再当成上下键
    wheel: function (g, dy) {
      var z = this.at(this.x, this.y, g.mode === "play");
      if (!z || !z.h2.wheel) return false;
      z.h2.wheel(g, dy, this.x, this.y);
      return true;
    },

    // 淡入淡出和换页时不处理点击，免得下一帧补发
    flush: function () { this.moved = false; this.clicked = false; this.rightClicked = false; },

    update: function (g) {
      var play = g.mode === "play", z = this.x >= 0 ? this.at(this.x, this.y, play) : null;
      var cv = document.getElementById("game");
      if (cv) cv.style.cursor = z && !z.h2.nohover || (z && z.h2.click) ? "pointer" : "default";
      // 拖动：按住时每次移动把增量交给最初按下的区域
      if (this.dragged && this.drag && this.drag.h2.drag) this.drag.h2.drag(g, this.dragged.dx, this.dragged.dy);
      this.dragged = null;
      if (this.moved && z && z.h2.hover) z.h2.hover(g, this.x, this.y);
      if (this.clicked) {
        // 拖动超过几个像素就不算点击
        var far = this.downAt && Math.hypot(this.x - this.downAt.x, this.y - this.downAt.y) > 6;
        if (z && z.h2.click && !z.h2.releaseClick) z.h2.click(g, this.x, this.y);
        else if (!(z && (z.h2.click || z.h2.releaseClick)) && !play && ANYWHERE[g.mode]) press(g, "interact");
        this.moveAfterDown = far;
      }
      if (this.relClick) {
        var rz = this.relClick;
        this.relClick = null;
        if (rz.h2.click) rz.h2.click(g, this.x, this.y);
      }
      if (this.rightClicked && !play) {
        if (z && z.h2.right) z.h2.right(g, this.x, this.y);
        else press(g, "pause");
      }
      this.moved = false; this.clicked = false; this.rightClicked = false;
    }
  };
})();
