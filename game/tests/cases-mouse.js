/* 鼠标：坐标换算、悬停和点击规则、各界面的可点区域和完整点击流程 */
window.__mouseCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var M = W.Mouse, K = W.HUD.kit, ctx = document.querySelector("canvas").getContext("2d"), p, i;

  function reset() { M.zones = []; M.x = -1; M.y = -1; M.moved = M.clicked = M.rightClicked = false; M.down = false; M.drag = null; M.dragged = null; g.input = {}; }
  // 把鼠标放到逻辑坐标，模拟移动或点击后跑一帧：先画（登记区域），再处理
  function at(x, y, how) {
    M.x = x; M.y = y;
    if (how === "move") M.moved = true;
    if (how === "click") { M.clicked = true; M.moved = true; }
    if (how === "right") M.rightClicked = true;
    g.update(1 / 60); g.stop = 0;
  }
  function draw() { g.render(); }
  function cleared() { g.input = {}; }
  function field(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; g.flags.elements = true; return q; }

  /* 坐标换算 */
  var cv = document.getElementById("game"), r = cv.getBoundingClientRect(), c = M.toLogical(r.left + r.width / 2, r.top + r.height / 2);
  check("画布中心是 640,360", Math.abs(c.x - 640) < 0.5 && Math.abs(c.y - 360) < 0.5, c.x + "," + c.y);
  c = M.toLogical(r.left, r.top);
  check("左上角是 0,0", Math.abs(c.x) < 0.5 && Math.abs(c.y) < 0.5);
  c = M.toLogical(r.left + r.width, r.top + r.height);
  check("右下角是 1280,720", Math.abs(c.x - 1280) < 0.5 && Math.abs(c.y - 720) < 0.5);
  var oldW = cv.style.width, oldH = cv.style.height;
  cv.style.width = "640px"; cv.style.height = "360px";
  r = cv.getBoundingClientRect(); c = M.toLogical(r.left + 320, r.top + 90);
  check("窗口缩小一半坐标仍对", Math.abs(c.x - 640) < 0.5 && Math.abs(c.y - 180) < 0.5, c.x + "," + c.y);
  cv.style.width = oldW; cv.style.height = oldH;

  /* 悬停和点击规则 */
  reset(); p = field(); g.mode = "pause"; g.cursor = 0;
  draw();
  check("暂停页登记了区域", M.zones.length >= 5, M.zones.length);
  var y1 = 168 + 54 + 20;
  at(260, y1, "");
  check("鼠标没动，悬停不改选择", g.cursor === 0, g.cursor);
  at(260, y1, "move");
  check("鼠标动了才悬停选中", g.cursor === 1, g.cursor);
  g.cursor = 3; draw(); at(260, y1, "");
  check("再次静止不抢回选择", g.cursor === 3, g.cursor);
  g.cursor = 0; draw(); cleared();
  at(260, y1, "click");
  check("左键选中并确认", g.mode === "settings", g.mode);
  g.mode = "pause"; cleared(); reset(); draw();
  at(10, 10, "click");
  check("点空白处无事发生", g.mode === "pause");
  at(640, y1, "right");
  check("右键返回", g.mode === "play", g.mode);

  /* 游戏中右键不会打开暂停 */
  reset(); field(); g.mode = "play"; g.input = {}; draw();
  at(300, 300, "right");
  check("游戏中右键不暂停", g.mode === "play", g.mode);

  /* 点哪儿都算继续的页面 */
  reset(); field(); g.mode = "talk"; g.dialog = { lines: [{ who: "atai", text: "你好" }, { who: "atai", text: "再见" }], i: 0, shown: 99 }; g.fadeA = 0; draw();
  at(400, 300, "click");
  check("对话点一下继续", g.dialog && g.dialog.i === 1 || g.mode === "play", g.dialog && g.dialog.i);
  g.dialog = null; g.mode = "play";

  /* 返回两个字自动可点 */
  reset(); field(); g.mode = "rest"; g.rest({ kind: "fire", id: "x", x: 8, y: 12 });
  M.begin(); K.text(ctx, "返回", 640, 500, "600 20px serif", "#fff", "center");
  var back = M.zones[M.zones.length - 1];
  check("返回自动登记区域", !!back && M.inside(back, 640, 495));
  check("普通文字不登记", (function () { M.begin(); K.text(ctx, "返回上一页再说", 640, 500, "600 20px serif", "#fff", "center"); return M.zones.length === 0; })());

  /* 拖动和滚轮 */
  reset(); var got = [], wheel = [];
  M.begin(); M.zone(100, 100, 400, 300, { drag: function (gg, dx, dy) { got.push([dx, dy]); }, wheel: function (gg, dy) { wheel.push(dy); } });
  M.x = 200; M.y = 200; M.px = 200; M.py = 200;
  M.press(0); M.x = 230; M.px = 200; M.y = 215; M.py = 200; M.down = true; M.dragged = { dx: 30, dy: 15 };
  g.mode = "pause"; g.update(1 / 60);
  check("按住拖动把增量交给区域", got.length === 1 && got[0][0] === 30 && got[0][1] === 15, JSON.stringify(got));
  M.release();
  check("松开后不再拖", M.drag === null && !M.down);
  check("滚轮被区域用掉", M.wheel(g, 120) === true && wheel[0] === 120);
  M.x = 5; M.y = 5;
  check("区域外的滚轮不拦截", M.wheel(g, 120) === false);

  /* 登记区域每帧重来 */
  M.begin();
  check("每帧清空区域", M.zones.length === 0);

  /* 各界面都登记了区域 */
  var cases = [
    ["标题", function () { g.mode = "title"; g.refreshTitle(); }],
    ["选人", function () { g.mode = "select"; g.drawPortraits(); }],
    ["篝火", function () { field(); g.rest({ kind: "fire", id: "x", x: 8, y: 12 }); }],
    ["暂停", function () { field(); g.mode = "pause"; }],
    ["设置", function () { field(); g.mode = "settings"; }],
    ["按键", function () { field(); g.mode = "keys"; }],
    ["商店", function () { field(); g.flags.act1_done = true; g.mode = "shop"; }],
    ["武器", function () { field(); g.mode = "weapons"; }],
    ["遗物", function () { field(); g.mode = "relics"; g.player.relics = ["ember_ring"]; }],
    ["技能", function () { field(); g.mode = "skills"; }],
    ["炼药", function () { field(); g.mode = "alchemy"; }],
    ["进阶", function () { field(); g.mode = "jobs"; }],
    ["装备", function () { field(); g.mode = "gear"; g.gearTab = 0; g.cursor = 0; }],
    ["符文", function () { field(); g.mode = "gear"; g.gearTab = 1; g.cursor = 0; }],
    ["属性", function () { field(); g.mode = "gear"; g.gearTab = 3; g.cursor = 0; }],
    ["焚度", function () { field(); g.flags.act2_done = true; g.mode = "tier"; }],
    ["余火", function () { field(); g.player.para.lv = 3; g.mode = "paragon"; }],
    ["挑战", function () { arena("vanguard", "camp", [22, 12]); g.flags = { act1_done: true }; g.mode = "challenge"; g.cursor = 0; }],
    ["开局方式", function () { arena("vanguard", "camp", [22, 12]); g.flags = { act1_done: true }; g.pick = W.Run.list(g)[0]; g.mode = "runpick"; g.cursor = 0; }],
    ["营地总览", function () { arena("vanguard", "camp", [22, 12]); g.flags = { act1_done: true }; g.mode = "hub"; g.cursor = 0; }],
    ["委托板", function () { arena("vanguard", "camp", [22, 12]); g.flags = { act1_done: true }; W.Quests.open(g, true); }],
    ["灯灵窝", function () { arena("vanguard", "camp", [22, 12]); g.flags = { act1_done: true }; g.mode = "pets"; g.cursor = 0; }],
    ["祝福", function () { field(); g.boonList = W.TUNE.BOONS.slice(0, 3); g.mode = "boon"; g.cursor = 0; }],
    ["世界地图", function () { field(); g.visited = { ante: true }; g.mode = "map"; g.cursor = 0; }],
    ["传送", function () { field(); g.flags.fire_fire1 = true; g.flags.fire_gate = true; g.mode = "travel"; g.cursor = 0; }],
    ["操作栏", function () { field(); g.mode = "play"; }]
  ];
  var bad = [];
  cases.forEach(function (cs) {
    reset();
    try { cs[1](); g.fadeA = 0; g.render(); if (M.zones.length < 1) bad.push(cs[0] + " 没有区域"); }
    catch (e) { bad.push(cs[0] + " " + e.message.slice(0, 60)); }
  });
  check("所有界面都有可点区域", !bad.length, bad.join("; "));

  /* 装备：点格子、点按钮、分解要点两次 */
  reset(); p = field(); p.gear = {}; p.bag = [W.Gear.roll(1, "head"), W.Gear.roll(2, "head"), W.Gear.roll(1, "body")]; p.dust = 500;
  var second = p.bag[1];
  g.mode = "gear"; g.gearTab = 0; g.cursor = 0; g.gearFrom = "play"; draw();
  at(595 + 55 + 20, 177 + 22, "move");
  check("悬停装备格选中它", g.cursor === 1, g.cursor);
  cleared(); draw(); at(595 + 55 + 20, 177 + 22, "click");
  check("点装备格选中", g.cursor === 1);
  cleared(); draw(); at(520 + 53, 644, "click");
  check("点穿上按钮装备", p.gear.head === second && p.bag.length === 2, p.bag.length);
  cleared(); draw(); g.cursor = 0; draw();
  var victim = p.bag[0];
  at(520 + 114 + 53, 644, "click");
  check("第一次点分解不会删除", p.bag.indexOf(victim) >= 0 && g.sellArm === victim.id, p.bag.length);
  cleared(); draw(); at(520 + 114 + 53, 644, "click");
  check("第二次点才分解", p.bag.indexOf(victim) < 0, p.bag.length);
  g.sellArm = null;
  check("分解得到残料", p.dust > 500, p.dust);
  cleared(); draw(); at(520 + 80 + 30, 118, "click");
  check("点页签切到符文", g.gearTab === 1, g.gearTab);
  cleared(); draw(); at(520 + 240 + 30, 118, "click");
  check("点页签切到属性", g.gearTab === 3);
  p.pts = 2; cleared(); draw(); at(200 + 118 + 20, 482, "click");
  check("属性页点加点", p.pts === 1 && p.up.atk === 1, p.pts);
  g.mode = "play"; g.gearFrom = null; g.gearTab = 0;

  /* 技能：点拿起、点槽放下 */
  reset(); p = field(); p.level = 30; p.skills = ["quake", null, null, null];
  g.mode = "skills"; g.cursor = 0; g.skillHold = null; draw();
  at(500, 232 + 1 * 50, "click");
  check("点技能拿起", g.skillHold === "bash", g.skillHold);
  cleared(); draw(); at(322 + 2 * 166 + 70, 528, "click");
  check("点槽放下", p.skills[2] === "bash" && !g.skillHold, p.skills.join());
  cleared(); draw(); at(322 + 2 * 166 + 70, 528, "click");
  check("点已装的槽拿起", g.skillHold === "bash");
  cleared(); draw(); at(322 + 70, 528, "right");
  check("右键先取消拿起", !g.skillHold && g.mode === "skills", g.mode);
  g.skillHold = null; cleared(); draw(); at(322 + 70, 528, "right");
  check("没拿起时右键返回", g.mode === "rest", g.mode);

  /* 设置：点数值两边调整 */
  reset(); field(); W.Settings.data.master = 0.5; g.mode = "settings"; g.cursor = 0; draw();
  var before = W.Settings.data.master;
  at(780, 196 - 8, "click");
  check("点数值左半边减小", W.Settings.data.master < before, W.Settings.data.master);
  before = W.Settings.data.master; cleared(); draw(); at(890, 196 - 8, "click");
  check("点数值右半边增大", W.Settings.data.master > before);
  W.Settings.data.master = 0.8;

  /* 操作栏：游戏中点技能格 */
  reset(); p = field(); p.skills = ["quake", null, null, null]; p.ember = 100; g.mode = "play"; g.input = {}; draw();
  var e0 = p.ember;
  at(454 + 24, 680, "click");
  check("点技能格放技能", p.ember < e0, p.ember);
  cleared(); p.flasks = 2; p.hp = 10; p.stam = p.maxStam; draw();
  at(454 + 5 * 54 + 24, 680, "click"); tick(2);
  check("点药瓶喝药", p.flasks === 1 || p.drink > 0, p.flasks);
  cleared(); draw(); at(300, 300, "click");
  check("游戏中点别处不触发菜单", g.mode === "play");

  /* 对话和结算外的菜单：点空白不确认 */
  reset(); field(); g.mode = "rest"; g.rest({ kind: "fire", id: "x", x: 8, y: 12 }); draw();
  var restMode = g.mode;
  at(30, 30, "click");
  check("篝火点空白不确认", g.mode === restMode);

  M.x = -1; M.y = -1; g.mode = "play"; g.input = {}; g.foes = []; g.skillHold = null; M.zones = [];
};
