/* 图片立绘：assets/sprites/<id>.png 存在就用图，缺图的角色继续走程序化画法 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var DIR = "assets/sprites/";
  var EXTRA_FRAMES = ["attack", "hurt"];

  // 立绘在角色本地坐标里的身高（脚底为 0，向上为负）。
  // 数值对齐原程序化画法的体量，怪物外层的 def.size / boss 缩放照常生效。
  var SHAPE_HEIGHT = {
    blob: 40, beast: 52, biped: 70, spider: 42,
    golem: 80, wraith: 78, dragon: 64, hero: 92
  };
  var ID_HEIGHT = {
    swarm: 46, frostwisp: 60, rat: 40, salamander: 40, whelp: 58, magma: 60
  };

  // 手绘分层立绘：画在角色本地坐标里，不裁边、不按身高缩放，才能和代码画的手臂/武器对齐。
  // 分层是为了让披风和双腿能各自摆动。用户放了同名 PNG 时 PNG 优先。
  var ART_FRAME = [-50, -100, 100, 100];
  // 英雄按骨骼拆件：每件以自己的关节为原点，由 js/rig.js 组装
  var BONE_FRAME = [-40, -50, 80, 90];
  var HERO_BONES = ["head", "torso", "pelvis", "thigh", "shin", "foot", "upper", "fore", "hand", "pauld"];
  var ART = {
    hero_vanguard: HERO_BONES,
    hero_ranger: HERO_BONES.concat(["back"]),
    hero_mage: ["head", "torso", "pelvis", "foot", "upper", "fore", "hand"]
  };
  for (var pid in G.PUPPETS) ART[pid] = G.PUPPETS[pid].parts;
  // 手绘怪物相对本地坐标的缩放：对齐原画法的体量，血条和判定才落在身上
  var ART_SCALE = {
    golem: 0.74, treant: 0.74, yeti: 0.74, wraith: 0.8, dragonspawn: 0.8,
    scaleguard: 0.9, whelp: 0.9, imp: 1.2,
    ashlord: 1.136, forestking: 1.136, frostqueen: 1.136, magma: 1, abyssdragon: 0.95
  };
  var ART_PX = 6; // 每个本地单位栅格化成 6 像素，2 倍渲染时也不糊

  var store = {};

  // 立绘只占画框一小块，裁到内容范围能省掉大部分透明像素的绘制开销。
  // file:// 下读不了像素，退回整框绘制：只是慢一点，画面一样。
  function trimArt(c, frame, px) {
    var full = { canvas: c, x: frame[0], y: frame[1], w: frame[2], h: frame[3] };
    try {
      var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      var minX = c.width, minY = c.height, maxX = -1, maxY = -1;
      for (var y = 0; y < c.height; y++) {
        for (var x = 0; x < c.width; x++) {
          if (d[(y * c.width + x) * 4 + 3] > 2) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return full;
      var w = maxX - minX + 1, h = maxY - minY + 1;
      var t = document.createElement("canvas");
      t.width = w; t.height = h;
      t.getContext("2d").drawImage(c, minX, minY, w, h, 0, 0, w, h);
      return {
        canvas: t, x: frame[0] + minX / px, y: frame[1] + minY / px,
        w: w / px, h: h / px
      };
    } catch (e) {
      return full;
    }
  }

  function band(c, y0, y1) {
    var d = document.createElement("canvas");
    d.width = c.width; d.height = c.height;
    d.getContext("2d").drawImage(c, 0, y0, c.width, y1 - y0, 0, y0, c.width, y1 - y0);
    return d;
  }

  function topOf(parts) {
    var top = 0;
    for (var k in parts) {
      var p = parts[k].upper || parts[k];
      if (p.y < top) top = p.y;
    }
    return top;
  }

  // 远侧肢体压暗一档，前后层次靠这个读出来
  function shaded(c) {
    var d = document.createElement("canvas");
    d.width = c.width; d.height = c.height;
    var x = d.getContext("2d");
    x.drawImage(c, 0, 0);
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "rgba(24,14,30,0.34)";
    x.fillRect(0, 0, d.width, d.height);
    return d;
  }

  function loadArt(id, entry, legacy) {
    if (!legacy && G.HeroArt && G.HeroArt.load(id, function (art) {
      entry.art = art;
      entry.waiters.splice(0).forEach(function (fn) { fn(); });
    }, function (err) {
      if (window.console) console.warn("[heroes] 新素材加载失败，使用原骨骼素材", err);
      loadArt(id, entry, true);
    })) return;
    var names = ART[id];
    if (!names) return;
    var parts = {};
    var left = names.length;
    var bones = id.indexOf("hero_") === 0;
    var frame = bones ? BONE_FRAME : ART_FRAME;
    var px = bones ? 10 : ART_PX;
    names.forEach(function (name) {
      var svg = G.ART_SVG && G.ART_SVG[id + "_" + name];
      var src = svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) : "assets/art/" + id + "_" + name + ".svg";
      var img = new Image();
      img.onload = function () {
        // 每帧画 SVG 会反复栅格化，先烘焙到画布
        var c = document.createElement("canvas");
        c.width = Math.round(frame[2] * px);
        c.height = Math.round(frame[3] * px);
        try {
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        } catch (e) {
          if (window.console) console.warn("[sprites] 立绘栅格化失败：", id, name, e);
          return;
        }
        var limb = !bones && G.PUPPETS[id].limbs && G.PUPPETS[id].limbs[name];
        if (limb) {
          // 带关节的肢体在膝/肘处切成上下两段，IK 分别转
          var cutY = (limb.pts[1][1] - frame[1]) * px;
          parts[name] = {
            upper: trimArt(band(c, 0, cutY + 2), frame, px),
            lower: trimArt(band(c, cutY - 2, c.height), frame, px)
          };
        } else {
          parts[name] = trimArt(c, frame, px);
        }
        if (bones) parts[name].dark = shaded(parts[name].canvas);
        left--;
        if (left > 0) return;
        // 分层到齐才启用，否则会闪出缺腿的半成品
        entry.art = { frame: frame, parts: parts, top: topOf(parts), box: { x: 0, y: 0, w: c.width, h: c.height } };
        entry.waiters.splice(0).forEach(function (fn) { fn(); });
      };
      img.onerror = function () {
        if (window.console) console.warn("[sprites] 立绘加载失败：", id, name);
      };
      img.src = src;
    });
  }

  // 裁掉四周透明边，脚底才能准确踩在影子上；file:// 下 getImageData 会被跨域拦截，退回整张图
  function measure(img) {
    var w = img.naturalWidth, h = img.naturalHeight;
    var box = { x: 0, y: 0, w: w, h: h };
    try {
      var c = document.createElement("canvas");
      var step = Math.max(1, Math.floor(Math.max(w, h) / 256));
      var sw = Math.ceil(w / step), sh = Math.ceil(h / step);
      c.width = sw; c.height = sh;
      var x = c.getContext("2d");
      x.drawImage(img, 0, 0, sw, sh);
      var data = x.getImageData(0, 0, sw, sh).data;
      var minX = sw, minY = sh, maxX = -1, maxY = -1;
      for (var yy = 0; yy < sh; yy++) {
        for (var xx = 0; xx < sw; xx++) {
          if (data[(yy * sw + xx) * 4 + 3] > 10) {
            if (xx < minX) minX = xx;
            if (xx > maxX) maxX = xx;
            if (yy < minY) minY = yy;
            if (yy > maxY) maxY = yy;
          }
        }
      }
      if (maxX >= 0) {
        box.x = Math.max(0, (minX - 1) * step);
        box.y = Math.max(0, (minY - 1) * step);
        box.w = Math.min(w, (maxX + 2) * step) - box.x;
        box.h = Math.min(h, (maxY + 2) * step) - box.y;
      }
    } catch (e) {
      if (window.console) console.info("[sprites] 无法读取像素，按整张图对齐：", img.src, e.name);
    }
    return box;
  }

  function load(name, onReady) {
    var img = new Image();
    img.onload = function () {
      if (!img.naturalWidth || !img.naturalHeight) return;
      onReady({ img: img, box: measure(img) });
    };
    img.onerror = function () { /* 缺图是正常情况：继续用程序化画法 */ };
    img.src = DIR + name + ".png";
  }

  function register(id) {
    if (!id || store[id]) return;
    var entry = (store[id] = { base: null, art: null, frames: {}, waiters: [] });
    if (G.MonsterArt) G.MonsterArt.load(id, function (sp) { if (!entry.base) entry.base = sp; }, function (err) { console.warn('[monster-art]', id, err.message); });
    loadArt(id, entry);
    load(id, function (sp) {
      entry.base = sp;
      // 主图到位后再探测可选动作帧，避免缺图角色多打一串 404
      EXTRA_FRAMES.forEach(function (f) {
        load(id + "_" + f, function (fsp) { entry.frames[f] = fsp; });
      });
    });
  }

  function init() {
    var ids = [];
    var k;
    if (G.HERO_ART && G.HERO_ART.heroes.weapons) {
      loadArt("hero_weapons", (store.hero_weapons = { base: null, art: null, frames: {}, waiters: [] }));
    }
    if (G.MONSTERS) for (k in G.MONSTERS) ids.push(G.MONSTERS[k].id);
    if (G.BOSSES) for (k in G.BOSSES) ids.push(G.BOSSES[k].id);
    if (G.HEROES) {
      for (var i = 0; i < G.HEROES.length; i++) {
        var hid = "hero_" + G.HEROES[i].id;
        loadArt(hid, (store[hid] = { base: null, art: null, frames: {}, waiters: [] }));
      }
    }
    ids.forEach(register);
  }

  // pose: { atk, wind, lunge, hurt }，按动作挑帧；缺帧回落到主图
  function pick(id, pose) {
    var e = store[id];
    if (!e) return null;
    if (!e.base) return e.art;
    if (pose) {
      if (pose.hurt > 0.15 && e.frames.hurt) return e.frames.hurt;
      if ((pose.lunge > 0.2 || pose.atk > 0) && e.frames.attack) return e.frames.attack;
    }
    return e.base;
  }

  function heightFor(id, shape) {
    if (ID_HEIGHT[id]) return ID_HEIGHT[id];
    return SHAPE_HEIGHT[shape] || 60;
  }

  function drawPart(ctx, sp, name) {
    var c = sp.parts[name];
    if (!c) return;
    ctx.drawImage(c.canvas, c.x, c.y, c.w, c.h);
  }

  // 分层立绘还没到位时登记回调（选人头像比立绘先画）
  function whenArt(id, fn) {
    var e = store[id];
    if (e && !e.art && ART[id]) e.waiters.push(fn);
  }

  // 在当前变换下画立绘：脚底中点落在原点。flip=true 时水平镜像（立绘统一朝右）。
  function draw(ctx, sp, height, flip, alpha) {
    var b = sp.box;
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    if (alpha != null && alpha < 1) ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (sp.frame) {
      drawPart(ctx, sp, "body");
    } else {
      var h = height;
      var w = h * (b.w / b.h);
      ctx.drawImage(sp.img, b.x, b.y, b.w, b.h, -w / 2, -h, w, h);
    }
    ctx.restore();
  }

  G.Sprites = {
    init: init, pick: pick, draw: draw, drawPart: drawPart, whenArt: whenArt,
    artOf: function (id) { return store[id] ? store[id].art : null; },
    artScale: function (id) { return ART_SCALE[id] || 1; },
    heightFor: heightFor, _store: store
  };
  init();
})();
