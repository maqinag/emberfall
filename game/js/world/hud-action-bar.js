/* 战斗快捷栏：素材未加载或损坏时保留原有文字 HUD。 */
(function () {
  "use strict";
  var W = window.G.World, K = W.HUD.kit, images = {};
  function image(name) {
    var src = window.G.ACTION_BAR_ART && window.G.ACTION_BAR_ART[name];
    if (!src) return null;
    if (!images[name]) { images[name] = new Image(); images[name].src = src; }
    return images[name];
  }
  function loaded(im) { return im && im.complete && im.naturalWidth > 0; }
  var frame = image("action_bar");
  var ids = ["quake", "bash", "cry", "whirl", "ripple", "sweep", "pierce", "smoke", "snare", "rain", "fan", "burst", "meteor", "blink", "nova", "chain", "blizzard", "inferno"];
  var ultIds = ["bulwark", "pyre", "shade", "hawk", "cinder", "frost"];
  ids.forEach(function (id) { image("skill_" + id); });
  ultIds.forEach(function (id) { image("skill_" + id); });
  function iconKey(p, slot) {
    if (slot === 4) { var job = W.Classes.def(p); return job && job.id || null; }
    var id = p.skills[slot], d = id && W.Skills.def(p.id, id);
    return d && d.id || null;
  }
  W.ActionBar = {
    iconKey: iconKey,
    draw: function (ctx, p) {
      if (!loaded(frame)) return false;
      var x = 400, y = 100, scale = 0.5, keys = ["skill", "skill2", "skill3", "skill4", "ult", "flask", "item"];
      var job = W.Classes.def(p), potion = p.kitSel && W.TUNE.HERBS.potions[p.kitSel];
      ctx.save();
      ctx.drawImage(frame, x, y, 960 * scale, 220 * scale);
      for (var i = 0; i < 7; i++) {
        var cx = x + (246 + i * 78) * scale, cy = y + 111 * scale;
        var id = i < 4 && p.skills[i], d = id && W.Skills.def(p.id, id);
        var icon = i < 4 ? d && images["skill_" + id] : i === 4 ? job && images["skill_" + job.id] : null;
        var label = d ? d.name : i < 4 ? "空" : i === 4 ? (job && job.ult.name || "终极") : i === 5 ? "药瓶" : (potion ? potion.name : "快捷药");
        if (icon && loaded(icon)) ctx.drawImage(icon, cx - 17, cy - 19, 34, 34);
        else K.text(ctx, label.slice(0, 1), cx, cy + 4, "700 18px " + K.SANS, "#e8d6a8", "center");
        var ready = i < 4 ? d && W.Skills.ready(p, i) : i === 4 ? job && p.ember >= W.Classes.ultCost(p) : i === 5 ? p.flasks > 0 : potion && p.kit[p.kitSel] > 0;
        if (!ready) { ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(cx - 17, cy - 19, 34, 34); }
        K.text(ctx, K.key(keys[i]), cx, cy + 17, "700 10px " + K.SANS, "#fff1d2", "center");
      }
      ctx.restore();
      return true;
    }
  };
})();
