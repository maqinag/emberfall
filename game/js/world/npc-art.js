/* NPC and dialogue portraits: missing images leave procedural art intact. */
(function () {
  "use strict";
  var W = window.G.World, images = {}, started = false;
  var npcs = ["atai", "wenqiu", "peddler", "refugee0", "refugee1", "refugee2"];
  var heroes = ["vanguard", "ranger", "mage"];
  function load(key, path) {
    var im = new Image();
    im.onload = function () { images[key] = im; };
    im.src = "assets/" + path + ".png";
  }
  function id(who, variant) { return who === "refugee" ? "refugee" + (variant >= 0 && variant <= 2 ? variant : 0) : who; }
  W.NpcArt = {
    start: function () {
      if (started) return;
      started = true;
      npcs.forEach(function (n) { load("npc_" + n, "sprites/npc_" + n); load("npc_" + n + "_talk", "sprites/npc_" + n + "_talk"); });
      npcs.concat(heroes).forEach(function (n) { load("portrait_" + n, "ui/portrait_" + n); });
    },
    sprite: function (who, talking, variant) {
      var key = "npc_" + id(who, variant);
      return (talking && images[key + "_talk"]) || images[key] || null;
    },
    portrait: function (who, variant) { return images["portrait_" + id(who, variant)] || null; },
    draw: function (ctx, g, o, x, y) {
      var who = o.kind === "shop" ? "peddler" : o.who;
      var d = g.mode === "talk" && g.dialog, line = d && d.lines[d.i];
      var talking = !!(d && d.object === o && line && line.who === who);
      var im = this.sprite(who, talking, o.v);
      if (!im) return false;
      var size = who === "wenqiu" ? 74 : who === "peddler" ? 110 : 90;
      ctx.drawImage(im, x - size / 2, y - size, size, size);
      return true;
    }
  };
})();
