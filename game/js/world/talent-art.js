/* 天赋节点图标映射：复用已经制作并随 action bar bundle 发布的技能图标。 */
(function () {
  "use strict";
  var G = window.G, W = G.World;
  var map = {
    m1: "pierce", m2: "cinder", m3: "pyre", m4: "rain",
    m5a: "whirl", m5b: "burst", m6a: "quake", m6b: "chain",
    g1: "bulwark", g2: "blink", g3: "rain", g4: "frost",
    g5a: "hawk", g5b: "cry", g6a: "smoke", g6b: "frost",
    v1: "bulwark", v2: "blizzard", v3: "chain", v4: "quake",
    v5a: "bash", v5b: "snare", v6a: "ripple", v6b: "cry",
    r1: "sweep", r2: "blink", r3: "pierce", r4: "hawk",
    r5a: "fan", r5b: "snare", r6a: "rain", r6b: "smoke",
    s1: "cinder", s2: "burst", s3: "frost", s4: "meteor",
    s5a: "blizzard", s5b: "pyre", s6a: "chain", s6b: "inferno"
  };
  var images = {}, pending = [];
  Object.keys(map).forEach(function (id) {
    var key = map[id];
    if (images[key]) return;
    var im = new Image(); images[key] = im;
    pending.push(new Promise(function (resolve) { im.onload = resolve; im.onerror = resolve; }));
    im.src = G.ACTION_BAR_ART && G.ACTION_BAR_ART["skill_" + key] || "";
  });
  W.TalentArt = {
    key: function (id) { return map[id] || null; },
    ready: function () { return Promise.all(pending); },
    draw: function (ctx, id, x, y, size) {
      var key = map[id], src = key && G.ACTION_BAR_ART && G.ACTION_BAR_ART["skill_" + key];
      if (!src) return false;
      if (!images[key]) { images[key] = new Image(); images[key].src = src; }
      var im = images[key];
      if (!im.complete || !im.naturalWidth) return false;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      var scale = size / Math.max(im.naturalWidth, im.naturalHeight);
      ctx.drawImage(im, x - im.naturalWidth * scale / 2, y - im.naturalHeight * scale / 2,
        im.naturalWidth * scale, im.naturalHeight * scale);
      ctx.restore();
      return true;
    }
  };
})();
