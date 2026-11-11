/* 宝石图鉴、孔位与镶嵌/合成特效素材；只负责展示，不改变宝石数据。 */
(function () {
  "use strict";
  var G = window.G, W = G.World, images = {}, pending = [];
  var colors = { red: "ruby", amber: "amber", jade: "jade", blue: "sapphire", violet: "amethyst", white: "diamond" };
  var tiers = ["cracked", "normal", "flawless", "perfect", "royal"];
  var keys = [];
  Object.keys(colors).forEach(function (c) { tiers.forEach(function (t) { keys.push("gem_" + colors[c] + "_" + t); }); });
  keys = keys.concat(["gem_bag", "gem_chest_fine", "gem_chest_treasured", "gem_chest_legendary", "socket_empty", "socket_filled", "socket_hover"]);
  for (var i = 1; i <= 6; i++) keys.push("gem_socket_" + (i < 10 ? "0" : "") + i);
  for (i = 1; i <= 8; i++) keys.push("gem_fuse_" + (i < 10 ? "0" : "") + i);
  keys.forEach(function (key) {
    var im = new Image(); images[key] = im;
    pending.push(new Promise(function (resolve) { im.onload = resolve; im.onerror = resolve; }));
    im.src = "assets/" + (key.indexOf("gem_socket_") === 0 || key.indexOf("gem_fuse_") === 0 ? "fx/" : "ui/") + key + ".png";
  });
  function draw(ctx, key, x, y, size) {
    var im = images[key];
    if (!im || !im.complete || !im.naturalWidth) return false;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    var scale = size / Math.max(im.naturalWidth, im.naturalHeight);
    ctx.drawImage(im, x - im.naturalWidth * scale / 2, y - im.naturalHeight * scale / 2, im.naturalWidth * scale, im.naturalHeight * scale); ctx.restore(); return true;
  }
  function frameIndex(kind, elapsed) { var step = kind === "socket" ? .065 : .07, count = kind === "socket" ? 6 : 8; return Math.min(count - 1, Math.max(0, Math.floor(Math.max(0, elapsed) / step))); }
  W.GemArt = {
    ready: function () { return Promise.all(pending); },
    idKey: function (id) { var d = W.Gems.parse(id); return d ? "gem_" + colors[d.color] + "_" + tiers[d.tier - 1] : ""; },
    socketKey: function (state) { return "socket_" + state; },
    draw: draw,
    frameCount: function (kind) { return kind === "socket" ? 6 : kind === "fuse" ? 8 : 0; },
    frameIndex: frameIndex,
    drawFrame: function (ctx, kind, frame, x, y, size) { return draw(ctx, "gem_" + kind + "_" + (frame + 1 < 10 ? "0" : "") + (frame + 1), x, y, size); },
    trigger: function (g, kind, id, slot, index, resultId) { g.gemFx = { kind: kind, id: id, slot: slot || null, index: index, resultId: resultId || null, started: g.time || 0 }; }
  };
})();
