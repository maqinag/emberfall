/* 快照插值：画面比收到的快照晚一点，在两帧之间走直线，网络抖动就看不出来了。
   时间都由调用方传入，方便用例回放同一组快照 */
(function () {
  "use strict";

  var W = window.G.World;
  var DELAY = 70;    // 毫秒。要盖住一个发送间隔加常见抖动
  var EXTRAP = 100;  // 快照断档时，顺着速度最多猜这么久
  var GAP_WINDOW = 90, KEEP = 12, JUMP = 240;
  var TIMERS = ["atkAnim", "rollT", "hitFlash", "stun", "drink", "barrier"];

  W.NetSync = {
    DELAY: DELAY,

    // 两台机器的时钟不同步。收发时差的窗口最小值近似“零排队时的时差”
    clock: function () { return { gaps: [], skew: 0 }; },

    note: function (c, ts, now) {
      c.gaps.push(now - ts);
      if (c.gaps.length > GAP_WINDOW) c.gaps.shift();
      c.skew = Math.min.apply(null, c.gaps);
    },

    // 该画对方哪个时刻，用对方的时钟表示
    at: function (c, now) { return now - c.skew - DELAY; },

    track: function () { return { buf: [] }; },

    push: function (tr, ts, x, y, state) {
      var last = tr.buf[tr.buf.length - 1];
      // 换房间或传送：不能画成一路滑过去
      if (last && Math.abs(x - last.x) + Math.abs(y - last.y) > JUMP) tr.buf.length = 0;
      tr.buf.push({ t: ts, x: x, y: y, s: state });
      if (tr.buf.length > KEEP) tr.buf.shift();
    },

    sample: function (tr, rt) {
      var b = tr.buf, n = b.length;
      if (!n) return null;
      if (rt <= b[0].t) return { x: b[0].x, y: b[0].y };
      for (var i = 1; i < n; i++) {
        if (rt <= b[i].t) {
          var k = (rt - b[i - 1].t) / ((b[i].t - b[i - 1].t) || 1);
          return { x: b[i - 1].x + (b[i].x - b[i - 1].x) * k, y: b[i - 1].y + (b[i].y - b[i - 1].y) * k };
        }
      }
      var z = b[n - 1];
      if (n < 2) return { x: z.x, y: z.y };
      var p = b[n - 2], span = (z.t - p.t) || 1, over = Math.min(rt - z.t, EXTRAP) / span;
      return { x: z.x + (z.x - p.x) * over, y: z.y + (z.y - p.y) * over };
    },

    // 已经轮到显示的最新一帧，动作状态跟位置走同一条时间线
    due: function (tr, rt) {
      for (var i = tr.buf.length - 1; i >= 0; i--) if (tr.buf[i].t <= rt) return tr.buf[i];
      return null;
    },

    // 弹道收包之间按速度走，不然 20Hz 一跳一跳
    drift: function (list, dt) {
      for (var i = 0; i < list.length; i++) { list[i][0] += list[i][2] * dt; list[i][1] += list[i][3] * dt; }
    },

    // 位置走插值；动作状态等轮到那一帧才生效，收包之间计时器自己往下走，动画才不会一顿一顿
    ghostStep: function (gh, rt, dt) {
      var at = this.sample(gh.track, rt), due = this.due(gh.track, rt);
      this.drift(gh.shots, dt);
      TIMERS.forEach(function (k) { gh[k] = Math.max(0, (gh[k] || 0) - dt); });
      if (due && due !== gh.shown) {
        gh.shown = due;
        Object.assign(gh, due.s);
      }
      if (at) { gh.x = at.x; gh.y = at.y; }
    },

    round: function (v) { return typeof v === "number" ? Math.round(v * 100) / 100 : v; }
  };
})();
