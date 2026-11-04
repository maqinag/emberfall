/* 轻量合成音效：无外部资源，首次交互后解锁 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});

  var Sound = {
    ctx: null,
    master: null,
    noiseBuf: null,
    muted: false,
    last: {},
    gaps: {
      hit: 0.055, crit: 0.08, melee: 0.09, arrow: 0.07, fire: 0.1, ice: 0.12,
      lightning: 0.12, heal: 0.3, shield: 0.3, level: 0.4, loot: 0.12,
      boss: 1, ult: 1, death: 0.12, click: 0.03, coin: 0.08, wave: 0.8, revive: 0.3,
      search: 0.2, extract: 1
    },

    unlock: function () {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.17;
        this.master.connect(this.ctx.destination);
        this.sfx = this.ctx.createGain();
        this.music = this.ctx.createGain();
        this.sfx.connect(this.master);
        this.music.connect(this.master);
        this.bus = this.sfx;
        this.setVolumes(this.vol.master, this.vol.music, this.vol.sfx);
        var len = Math.floor(this.ctx.sampleRate * 0.6);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var data = this.noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch (e) {
        this.ctx = null;
      }
    },

    vol: { master: 0.8, music: 0.7, sfx: 0.8 },

    // 三档音量，音频没解锁时先记下来
    setVolumes: function (master, music, sfx) {
      this.vol = { master: master, music: music, sfx: sfx };
      if (!this.ctx) return;
      this.master.gain.value = this.muted ? 0 : 0.21 * master;
      this.music.gain.value = music;
      this.sfx.gain.value = sfx;
    },

    setMuted: function (muted) {
      this.muted = !!muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.17;
    },

    tone: function (freq, dur, type, gain, slideTo, delay) {
      var ctx = this.ctx;
      if (!ctx) return;
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    },

    noise: function (dur, filterType, freq, gain, delay, q) {
      var ctx = this.ctx;
      if (!ctx || !this.noiseBuf) return;
      var t0 = ctx.currentTime + (delay || 0);
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      var filter = ctx.createBiquadFilter();
      filter.type = filterType || "bandpass";
      filter.frequency.value = freq || 1000;
      filter.Q.value = q || 1;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.bus);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    },

    play: function (name) {
      if (!this.ctx || this.muted) return;
      var now = this.ctx.currentTime;
      var gap = this.gaps[name] || 0.05;
      if (this.last[name] && now - this.last[name] < gap) return;
      this.last[name] = now;

      switch (name) {
        case "hit":
          this.tone(150, 0.06, "square", 0.045, 80);
          this.noise(0.045, "highpass", 1100, 0.028);
          break;
        case "crit":
          this.tone(260, 0.11, "sawtooth", 0.065, 90);
          this.noise(0.09, "bandpass", 1800, 0.045, 0, 1.4);
          break;
        case "melee":
          this.noise(0.09, "lowpass", 700, 0.055);
          this.tone(105, 0.09, "triangle", 0.035, 60);
          break;
        case "heavy":
          this.noise(0.16, "lowpass", 480, 0.08);
          this.tone(70, 0.18, "triangle", 0.055, 42);
          break;
        case "stab":
          this.noise(0.055, "highpass", 1800, 0.04);
          this.tone(320, 0.05, "sawtooth", 0.02, 180);
          break;
        case "charge":
          this.noise(0.24, "lowpass", 620, 0.075);
          this.tone(120, 0.26, "sawtooth", 0.05, 55);
          break;
        case "guard":
          this.tone(196, 0.34, "triangle", 0.03);
          this.tone(294, 0.34, "triangle", 0.024, null, 0.04);
          this.tone(392, 0.4, "sine", 0.018, null, 0.08);
          this.noise(0.2, "lowpass", 420, 0.02);
          break;
        case "wind":
          this.noise(0.26, "bandpass", 1500, 0.05, 0, 2.2);
          this.tone(720, 0.2, "triangle", 0.02, 1180);
          break;
        case "shadow":
          this.noise(0.18, "highpass", 900, 0.03);
          this.tone(300, 0.16, "sine", 0.022, 140);
          break;
        case "meteor":
          this.tone(64, 0.5, "sawtooth", 0.065, 30);
          this.noise(0.42, "lowpass", 700, 0.075);
          this.noise(0.2, "highpass", 1600, 0.03, 0.04);
          break;
        case "void":
          this.tone(58, 0.6, "sawtooth", 0.045, 84);
          this.noise(0.5, "lowpass", 380, 0.045);
          this.tone(220, 0.4, "sine", 0.015, 110, 0.16);
          break;
        case "arrow":
          this.noise(0.08, "bandpass", 2100, 0.038, 0, 2);
          break;
        case "fire":
          this.tone(130, 0.32, "sawtooth", 0.04, 42);
          this.noise(0.34, "lowpass", 900, 0.07);
          break;
        case "ice":
          this.tone(1500, 0.18, "sine", 0.035, 2300);
          this.tone(2300, 0.12, "triangle", 0.018, 1500, 0.02);
          break;
        case "lightning":
          this.tone(72, 0.2, "sawtooth", 0.055, 38);
          this.noise(0.16, "highpass", 1400, 0.05);
          break;
        case "heal":
          this.tone(523, 0.24, "sine", 0.026);
          this.tone(659, 0.24, "sine", 0.022, null, 0.05);
          this.tone(784, 0.3, "sine", 0.02, null, 0.1);
          break;
        case "shield":
          this.tone(180, 0.26, "triangle", 0.045, 280);
          this.noise(0.12, "lowpass", 500, 0.025);
          break;
        case "level":
          [523, 659, 784, 1046].forEach(function (f, i) {
            Sound.tone(f, 0.22, "triangle", 0.032, null, i * 0.07);
          });
          break;
        case "loot":
          this.tone(880, 0.09, "triangle", 0.035);
          this.tone(1320, 0.12, "triangle", 0.028, null, 0.07);
          break;
        case "coin":
          this.tone(1180, 0.05, "sine", 0.025);
          this.tone(1560, 0.07, "sine", 0.02, null, 0.035);
          break;
        case "search":
          this.noise(0.15, "bandpass", 900, 0.024, 0, 1.6);
          this.tone(420, 0.08, "triangle", 0.014, 520);
          break;
        case "extract":
          this.tone(392, 0.5, "sine", 0.03, 523);
          this.tone(523, 0.6, "sine", 0.026, null, 0.1);
          this.tone(784, 0.8, "sine", 0.022, null, 0.2);
          this.noise(0.5, "highpass", 1400, 0.02, 0.05);
          break;
        case "boss":
          this.tone(55, 0.9, "sawtooth", 0.075, 36);
          this.noise(0.6, "lowpass", 320, 0.06);
          break;
        case "ult":
          this.tone(90, 0.8, "sawtooth", 0.085, 34);
          this.noise(0.75, "lowpass", 1200, 0.09);
          this.tone(220, 0.5, "square", 0.028, 60, 0.05);
          break;
        case "death":
          this.tone(220, 0.4, "sine", 0.045, 65);
          this.noise(0.24, "lowpass", 420, 0.03);
          break;
        case "revive":
          this.tone(330, 0.5, "sine", 0.03, 880);
          this.noise(0.3, "highpass", 900, 0.02);
          break;
        case "click":
          this.tone(620, 0.035, "triangle", 0.028);
          break;
        case "wave":
          this.tone(330, 0.5, "triangle", 0.035);
          this.tone(495, 0.6, "triangle", 0.025, null, 0.12);
          break;
        default:
          break;
      }
    }
  };

  G.Sound = Sound;
})();
