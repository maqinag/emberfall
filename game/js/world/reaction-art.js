/* 战斗反馈仅负责显示，事件不参与判定或数值计算。 */
(function () {
  "use strict";
  var W = window.G.World, counts = { blast:8, shatter:8, steam:8, arc:8, rot:8, wither:8, guard:6, parry:6, crit:6 };
  var frames = {}, ring = null, started = false;
  var A = W.ReactionArt = {
    start: function () {
      if (started) return; started = true;
      Object.keys(counts).forEach(function (name) {
        frames[name] = new Array(counts[name]);
        for (var i=0;i<counts[name];i++) (function (index) {
          var im = new Image();
          im.onload = function () { frames[name][index] = im; };
          im.src = 'assets/fx/reaction_' + name + '_' + ('0' + (index + 1)).slice(-2) + '.png';
        })(i);
      });
      var im = new Image(); im.onload = function () { ring = im; }; im.src = 'assets/fx/portal_charge.png';
    },
    ready: function (name) {
      var f = frames[name];
      if (!f || f.length !== counts[name]) return false;
      for (var i=0;i<f.length;i++) if (!f[i]) return false;
      return true;
    },
    play: function (g, name, x, y, remote) {
      if (!this.ready(name)) return false;
      if (g.fx.length >= 220) g.fx.splice(0, g.fx.length - 219);
      g.fx.push({kind:'reactionArt',name:name,x:x,y:y,t:0,life:0.48});
      if (!remote && g.coop && W.Net) W.Net.fx(g, 'reaction_' + name, x, y, 1);
      return true;
    },
    draw: function (ctx, f, progress) {
      var list = frames[f.name], im = list && list[Math.min(list.length-1, Math.floor(progress*list.length))];
      if (!im) return;
      ctx.globalAlpha = Math.min(1,(1-progress)*4);
      ctx.drawImage(im,-100,-100,200,200);
    },
    charge: function (ctx, progress) {
      if (!ring) return false;
      ctx.save(); ctx.globalAlpha = 0.38; ctx.drawImage(ring, 594, 477, 92, 92); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.moveTo(640,523); ctx.arc(640,523,47,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,Math.min(1,progress))); ctx.closePath(); ctx.clip();
      ctx.drawImage(ring,594,477,92,92); ctx.restore(); return true;
    }
  };
})();
