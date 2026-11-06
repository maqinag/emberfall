/* 美术素材：清单齐全、缺图回退、序列帧取帧、九宫格 */
window.__artCases = function (k) {
  var g = k.g, W = k.W, check = k.check, arena = k.arena;
  var A = W.ArtPack, ctx = document.querySelector("canvas").getContext("2d");

  var list = A.files();
  check("加载清单 168 张加两张怪物", list.length === 168, list.length);
  check("文件名不重复", new Set(list.map(function (f) { return f[0]; })).size === list.length);
  check("开局就开始加载", A.started && A.stats().total === list.length);
  check("七种第三段都有序列", Object.keys(W.TUNE.COMBO.third).every(function (id) { return !!A.THIRD[W.TUNE.COMBO.third[id].kind]; }));

  /* 没到的图 */
  check("不存在的单图返回空", A.img("nope") === null);
  check("不存在的序列返回空", A.frame("nope", 0.5) === null && A.cycle("nope", 1, 8) === null);
  arena("vanguard", "ante", [8, 12]); g.fx = [];
  check("没这段序列不播放", A.play(g, "nope", 0, 0) === false && g.fx.length === 0);
  check("没这张图九宫格返回 false", A.nine(ctx, "nope", 0, 0, 10, 10, [1, 1, 1, 1]) === false);
  check("未知技能不接管", A.aoe(g, "quake", 0, 0, 1, {}) === false);

  /* 假图走完整路径 */
  var c = document.createElement("canvas"); c.width = 96; c.height = 96;
  var im = new Image();
  im.width = 96;
  var orig = A.img, seen = 0;
  A.frame = (function (f) { return function (n, p) { seen++; return f.call(A, n, p); }; })(A.frame);
  A.drawFx(ctx, { name: "levelup", w: 100, h: 100, dir: 1 }, 0.5);
  check("序列帧绘制不崩", seen === 1);
  delete A.frame;
  A.badge(ctx, null, 0, 0, 40);
  A.badge(ctx, { rarity: 3, set: "bloodwave" }, 100, 100, 40);
  A.emptySlot(ctx, "head", 100, 100, 40);
  A.emptySlot(ctx, "nope", 100, 100, 40);
  check("背包角标不崩", orig === A.img);
  g.fx = []; g.input = {};
};
