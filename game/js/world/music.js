/* 环境声和 Boss 鼓点：合成，不用音频文件。音频未解锁时什么都不做 */
(function () {
  "use strict";

  var G = window.G, W = G.World;
  var amb = null, beat = 0, beatN = 0, crackle = 0;

  function start() {
    var S = G.Sound, c = S.ctx;
    if (amb || !c || !S.noiseBuf) return;
    var gain = c.createGain();
    gain.gain.value = 0.0001;
    gain.connect(S.music);
    [[55, 0.32], [82.7, 0.16], [110.4, 0.07]].forEach(function (v) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = v[0]; g.gain.value = v[1];
      o.connect(g); g.connect(gain); o.start();
    });
    // 地牢里的风：循环噪声走低通
    var n = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = S.noiseBuf; n.loop = true;
    f.type = "lowpass"; f.frequency.value = 340;
    ng.gain.value = 0.34;
    n.connect(f); f.connect(ng); ng.connect(gain); n.start();
    gain.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 3);
    amb = gain;
  }

  W.Music = {
    tick: function (g, dt) {
      var S = G.Sound;
      if (!S.ctx) return;
      start();
      var b = g.boss;
      if (g.mode === "play" && b && b.active && !b.dead) {
        beat -= dt;
        if (beat <= 0) {
          beat = b.phase2 ? 0.46 : 0.62;
          beatN++;
          S.bus = S.music;
          S.tone(52, 0.34, "sine", 0.5, 34);
          if (beatN % 2 === 0) S.noise(0.08, "highpass", 1800, 0.06);
          if (beatN % 4 === 0) S.tone(b.phase2 ? 116 : 98, 0.5, "sawtooth", 0.05, b.phase2 ? 110 : 92);
          S.bus = S.sfx;
        }
      }
      // 靠近篝火有噼啪声
      var near = g.room && g.player && g.room.objects.some(function (o) { return o.kind === "fire" && (!o.needs || g.flags[o.needs]) && Math.abs(o.x * W.T - g.player.x) < 320; });
      if (near) {
        crackle -= dt;
        if (crackle <= 0) { crackle = 0.08 + Math.random() * 0.5; S.noise(0.03, "bandpass", 2400, 0.05); }
      }
    }
  };
})();
