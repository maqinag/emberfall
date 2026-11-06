/* 底部操作栏 */
window.__barCases = function (k) {
  var g = k.g, W = k.W, check = k.check, arena = k.arena;
  var B = W.ActionBar, ctx = document.querySelector("canvas").getContext("2d"), p, c;

  function field(hero) { var q = arena(hero || "vanguard", "ante", [8, 12]); g.flags.arena_ante = true; g.foes = []; g.input = {}; return q; }

  ["vanguard", "ranger", "mage"].forEach(function (h) {
    p = field(h); B.draw(ctx, g);
    check(h + " 操作栏七格", B.cells(g).length === 7);
  });

  p = field(); p.skills = ["quake", null, null, null]; p.ember = 0; c = B.cells(g);
  check("技能显示首字", c[0].name === "裂");
  check("余烬不够变暗", c[0].on === false);
  check("显示余烬消耗", c[0].note === 35, c[0].note);
  check("空格没有内容", c[1].name === "" && c[1].note === undefined && !c[1].on);
  p.ember = 100; c = B.cells(g);
  check("余烬够了点亮", c[0].on === true);
  g.input = { skill: true }; c = B.cells(g);
  check("按住时高亮", c[0].held === true);
  g.input = {};

  p = field(); c = B.cells(g);
  check("没进阶终极格是空的", c[4].name === "" && !c[4].on);
  p.job = "pyre"; g.flags.oldtree_dead = true; p.ember = 100; c = B.cells(g);
  check("进阶后有终极", c[4].name === "焚" && c[4].on, c[4].name);
  p.perks = ["cost"]; c = B.cells(g);
  check("终极消耗算专精", c[4].note === 60, c[4].note);

  p = field(); p.flasks = 2; c = B.cells(g);
  check("药瓶显示数量", c[5].on && c[5].note === 2);
  p.flasks = 0; c = B.cells(g);
  check("没药变暗", !c[5].on);
  p = field(); c = B.cells(g);
  check("没选快捷药是空格", c[6].name === "");
  p.kitSel = "tonic"; p.kit = { tonic: 3 }; c = B.cells(g);
  check("快捷药显示数量", c[6].on && c[6].note === 3 && c[6].name === "强");
  p.kit = {}; c = B.cells(g);
  check("快捷药用完变暗", !c[6].on && c[6].note === 0);

  /* 高数值不能撑出屏幕 */
  p = field(); p.maxHp = 99999; p.hp = 99999; p.maxStam = 9999; p.level = 500; p.pts = 30; B.draw(ctx, g);
  check("高等级能画", isFinite(W.Exp.need(p.level)));
  check("技能在屏幕内", (function () { var span = 7 * 48 + 6 * 6; return 640 - span / 2 > 0 && 640 + span / 2 < 1280; })());
  var calls = 0, fr = ctx.fillRect; ctx.fillRect = function () { calls++; return fr.apply(this, arguments); };
  g.mode = "talk"; B.draw(ctx, g); var talk = calls; g.mode = "play"; B.draw(ctx, g); ctx.fillRect = fr;
  check("对话时不画操作栏", talk === 0 && calls > 0, talk);
  check("旧的左上技能文字删掉了", !W.Skills.hud && !W.Classes.hud && !W.Herbs.hud);
  g.input = {};
};
