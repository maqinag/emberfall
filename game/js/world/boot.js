/* 启动：建游戏对象、接输入、跑主循环 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, SET = W.Settings, Game = W.Game;

  // 登录框里打字时，按键不能变成游戏操作
  function typing(ev) { return !!ev.target && ev.target.tagName === "INPUT"; }

  SET.load();
  W.ArtPack.start();
  W.NpcArt.start();
  W.ReactionArt.start();
  var game = new Game();
  window.__game = game;

  window.addEventListener("keydown", function (ev) {
    if (typing(ev)) return;
    // 聊天栏开着但焦点被点走了：按键还给输入框，不能操作角色
    if (game.chatOpen) { W.ChatInput.refocus(); return; }
    var raw = (ev.key || "").toLowerCase();
    // 改键时下一次按键归它，不触发游戏动作
    if (game.listening) {
      ev.preventDefault();
      if (raw !== "escape") SET.bind(game.listening, raw);
      game.listening = null;
      return;
    }
    var k = SET.action(raw);
    if (!k) return;
    ev.preventDefault();
    if (ev.repeat) return;
    game.input[k] = true;
    game.input[k + "Press"] = true;
    G.Sound.unlock();
    SET.apply();
  });
  window.addEventListener("keyup", function (ev) {
    if (typing(ev)) return;
    var k = SET.action((ev.key || "").toLowerCase());
    if (k) game.input[k] = false;
  });
  window.addEventListener("blur", function () { game.input = {}; });

  // 菜单里滚轮等于上下键。攒够一格才动，触控板不会一下滑到底
  var WHEEL_STEP = 60, wheel = 0;
  window.addEventListener("wheel", function (ev) {
    if (game.mode === "play") return;
    if (W.Mouse.wheel(game, ev.deltaY)) return;
    wheel += ev.deltaY;
    if (Math.abs(wheel) < WHEEL_STEP) return;
    game.input[wheel > 0 ? "downPress" : "upPress"] = true;
    wheel = 0;
  }, { passive: true });

  // 鼠标只认画布上的操作，聊天栏这类真实网页控件自己处理
  var cvs = document.getElementById("game");
  window.addEventListener("mousemove", function (ev) { W.Mouse.move(ev.clientX, ev.clientY); });
  window.addEventListener("mousedown", function (ev) {
    if (ev.target !== cvs) return;
    G.Sound.unlock();
    W.Mouse.press(ev.button, ev.clientX, ev.clientY);
  });
  window.addEventListener("mouseup", function () { W.Mouse.release(); });
  window.addEventListener("contextmenu", function (ev) { if (ev.target === cvs) ev.preventDefault(); });

  var last = U.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
