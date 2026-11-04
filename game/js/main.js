/* 启动：画布缩放、主循环、键鼠输入与自动存档 */
(function () {
  "use strict";

  var G = window.G;
  var C = G.CONFIG;
  var U = G.U;

  var canvas = document.getElementById("stageCanvas");
  var game = new G.Game(canvas);

  function fitCanvas() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(C.width * dpr);
    var h = Math.round(C.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    game.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.ctx.imageSmoothingEnabled = true;
  }

  fitCanvas();
  window.addEventListener("resize", fitCanvas);
  window.addEventListener("orientationchange", fitCanvas);

  G.UI.init(game);
  window.__emberfall = game;

  function combatReady() {
    return game.state === "playing" && !game.paused && !game.modalOpen;
  }

  canvas.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

  function clearHeld() {
    game.input.keys = {};
    game.input.attackHeld = false;
    game.input.attackBtnHeld = false;
  }
  window.addEventListener("blur", clearHeld);

  var last = U.now();
  game.frameCount = 0;
  function frame(now) {
    var dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.1) dt = 0.1;
    game.frameCount++;
    game.update(dt);
    game.render();
    G.UI.update(game, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  var unlocked = false;
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    G.Sound.unlock();
  }
  window.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });

  document.addEventListener("keydown", function (ev) {
    if (ev.repeat) return;
    var k = ev.key;
    var lk = (k || "").toLowerCase();

    if (lk === "w" || lk === "a" || lk === "s" || lk === "d" ||
        lk === "arrowup" || lk === "arrowdown" || lk === "arrowleft" || lk === "arrowright") {
      game.input.keys[lk] = true;
      if (lk.indexOf("arrow") === 0) ev.preventDefault();
      return;
    }
    if (lk === "q") {
      if (combatReady()) { ev.preventDefault(); game.castSkill(0); }
      return;
    }
    if (lk === "x") {
      if (combatReady()) { ev.preventDefault(); game.castSkill(1); }
      return;
    }
    if (lk === "z") {
      if (combatReady()) { ev.preventDefault(); game.castSkill(2); }
      return;
    }
    if (lk === "e") {
      if (combatReady()) { ev.preventDefault(); game.swapWeapon(); }
      return;
    }
    if (lk === "r") {
      if (combatReady()) { ev.preventDefault(); game.useFlask(); }
      return;
    }
    if (lk === "f") {
      if (combatReady()) { ev.preventDefault(); game.interact(); }
      return;
    }
    if (lk === "v") {
      if (combatReady()) { ev.preventDefault(); game.castUltimate(); }
      return;
    }
    if (lk === "j") {
      if (combatReady()) { ev.preventDefault(); game.input.attackHeld = true; game.playerAttack(); }
      return;
    }
    if (lk === "c" || lk === "tab") {
      if (game.state === "playing") {
        ev.preventDefault();
        G.UI.toggleSheet();
        clearHeld();
      }
      return;
    }
    if (lk === "b") {
      if (game.state === "playing") {
        ev.preventDefault();
        G.UI.toggleBag();
        clearHeld();
      }
      return;
    }
    if (lk === "t") {
      if (game.state === "playing") {
        ev.preventDefault();
        G.UI.toggleStageMap();
        clearHeld();
      }
      return;
    }
    if (k === " " || k === "Spacebar") {
      if (combatReady()) {
        ev.preventDefault();
        game.castRoll();
      }
      return;
    }
    if (k === "p" || k === "P") {
      if (game.state === "playing" && !G.UI.sheetOpen && !G.UI.bagOpen && !G.UI.mapOpen && !G.UI.eventOpen) {
        game.togglePause();
        clearHeld();
      }
      return;
    }
    if (k >= "1" && k <= "3") {
      var n = Number(k);
      if (game.state === "boon") {
        ev.preventDefault();
        game.pickBoon(n - 1);
      } else if (G.UI.eventOpen) {
        ev.preventDefault();
        game.pickEvent(n - 1);
      } else if (game.state === "playing" && !game.modalOpen) {
        ev.preventDefault();
        game.setSpeed(n);
      }
      return;
    }
    if (k === "m" || k === "M") {
      game.toggleMute();
      return;
    }
    if (k === "Escape") {
      if (G.UI.closeTop()) return;
      if (game.state === "playing" && !game.paused) {
        game.togglePause();
        clearHeld();
      }
    }
  });

  document.addEventListener("keyup", function (ev) {
    var lk = (ev.key || "").toLowerCase();
    if (lk in game.input.keys) delete game.input.keys[lk];
    if (lk === "j") game.input.attackHeld = false;
  });

  window.addEventListener("beforeunload", function () { game.saveNow(); });
  window.addEventListener("pagehide", function () { game.saveNow(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      clearHeld();
      game.saveNow();
    }
  });
})();
