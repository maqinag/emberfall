/* 远程索敌和战士特效 */
window.__aimCases = function (k) {
  var g = k.g, W = k.W, T = k.T, check = k.check, tick = k.tick, arena = k.arena, foeAt = k.foeAt;
  var A = W.Aim, p, e, v;

  function field(hero) { var q = arena(hero, "ante", [8, 12]); g.foes = []; g.shots = []; g.flags.arena_ante = true; q.flip = 1; return q; }
  function shoot(q) {
    q.stam = 100; g.shots = [];
    q.startAttack(g, {});
    for (var i = 0; i < 40 && !g.shots.length; i++) tick(1);
    return g.shots[0];
  }

  /* 瞄准 */
  p = field("ranger");
  v = A.velocity(g, p, 1, 900, p.x + 30, p.y - 26);
  check("没目标水平射", v.vx === 900 && v.vy === 0, JSON.stringify(v));
  e = foeAt("swarm", 260); e.y = p.y - 200; e.cd = 99;
  var s = shoot(p);
  check("射手瞄准头顶飞虫", s && s.vy < -100, s && s.vy);
  var hp = e.hp; e.cd = 99;
  for (var i = 0; i < 40 && e.hp === hp; i++) { e.cd = 99; e.x = g.foes[0].x; tick(1); }
  check("箭真的打中飞虫", e.hp < hp, hp - e.hp);
  p = field("mage"); e = foeAt("swarm", 240); e.y = p.y - 180; e.cd = 99;
  s = shoot(p);
  check("法师法球也瞄准", s && s.vy < -80, s && s.vy);
  check("速度大小不变", s && Math.abs(Math.hypot(s.vx, s.vy) - 560) < 1, s && Math.hypot(s.vx, s.vy));

  p = field("ranger"); e = foeAt("scaleguard", -200); e.cd = 99; p.flip = 1;
  s = shoot(p);
  check("身后的敌人会转身", p.flip === -1 && s && s.vx < 0, p.flip);
  p = field("ranger"); e = foeAt("scaleguard", -200); e.cd = 99; p.flip = -1; p.stam = 100; g.shots = [];
  p.startAttack(g, { right: true }); for (i = 0; i < 40 && !g.shots.length; i++) tick(1);
  check("朝左时身后判断也对", (function () { var q = field("ranger"), a = foeAt("scaleguard", 400), b = foeAt("scaleguard", -250); a.cd = b.cd = 99; q.flip = -1; return A.find(g, q, 0) === b; })());
  p = field("ranger"); e = foeAt("scaleguard", -200); e.cd = 99; p.flip = -1; p.stam = 100; g.shots = [];
  p.startAttack(g, { right: true }); for (i = 0; i < 40 && !g.shots.length; i++) tick(1);
  check("按住方向不被抢", p.flip === 1 && g.shots[0] && g.shots[0].vx > 0, p.flip);
  p = field("ranger"); var near = foeAt("scaleguard", 120), far = foeAt("scaleguard", 500); near.cd = far.cd = 99;
  check("选最近的", A.find(g, p, 1) === near);
  near.dead = true;
  check("死的不算", A.find(g, p, 1) === far);
  far.active = false;
  check("没开打的首领不算", A.find(g, p, 1) === null);
  p = field("ranger"); e = foeAt("scaleguard", 900); e.cd = 99;
  check("太远不索敌", A.find(g, p, 1) === null);
  p = field("ranger"); e = foeAt("scaleguard", 5); e.y = p.y - 300; e.cd = 99;
  check("正上方太陡不算", A.find(g, p, 1) === null);

  /* 墙后的不瞄 */
  p = arena("ranger", "moss_mouth", [14, 17]); g.foes = []; g.shots = []; p.flip = 1;
  e = foeAt("scaleguard", 12 * T); e.y = 17 * T; e.cd = 99;
  check("隔墙不索敌", A.find(g, p, 1) === null);

  /* 决斗 */
  p = field("ranger"); g.duel = { round: 1 }; g.ghost = { x: p.x + 200, y: p.y - 150, tx: p.x + 200, ty: p.y - 150, downed: false };
  var hit = A.find(g, p, 1);
  check("决斗瞄准对手", hit && hit.x === p.x + 200);
  g.duel = null; g.ghost = null;

  /* 落点技能 */
  p = field("mage"); e = foeAt("scaleguard", 420); e.cd = 99; p.skills = ["meteor", null]; p.ember = 100; g.shots = [];
  W.Skills.cast(p, g, 0);
  check("陨星砸目标", Math.abs(g.shots[0].x + g.shots[0].vx * 0.6 - e.x) < 80, g.shots[0].x - e.x);
  p = field("mage"); p.skills = ["meteor", null]; p.ember = 100; g.shots = []; W.Skills.cast(p, g, 0);
  check("没目标陨星落前方", Math.round(g.shots[0].x - p.x) === 240, g.shots[0].x - p.x);
  p = field("ranger"); e = foeAt("swarm", 300); e.y = p.y - 160; e.cd = 99; p.skills = ["pierce", null]; p.ember = 100; g.shots = []; W.Skills.cast(p, g, 0);
  check("贯穿箭瞄准", g.shots[0].vy < -100, g.shots[0].vy);
  g.shots = [];

  /* 近战不受影响 */
  p = field("vanguard"); e = foeAt("scaleguard", -150); e.cd = 99; p.flip = 1; p.stam = 100; p.startAttack(g, {});
  check("战士不自动转身", p.flip === 1);
  var ctx = document.querySelector("canvas").getContext("2d");
  p = field("ranger"); e = foeAt("scaleguard", 200); e.cd = 99; A.draw(ctx, g, 1);
  p.wdef = W.Arms.def("spear"); A.draw(ctx, g, 1);
  g.foes = [];

  /* 特效 */
  var bad = [];
  ["quake", "bash", "cry", "whirl", "pyre", "bulwark"].forEach(function (id) {
    for (var q = 0; q <= 1.0001; q += 0.1) {
      try {
        ctx.save();
        W.CombatArt.effect(ctx, { kind: id, x: 400, y: 400, dir: q > 0.5 ? -1 : 1, col: "#ffd27a", r: 170, reach: 210, t: 0, life: 1 }, q);
        ctx.restore();
      } catch (err) { bad.push(id + " " + err.message); ctx.restore(); }
    }
  });
  check("战士六种特效全过程能画", bad.length === 0, bad[0]);
  p = field("vanguard"); p.cryT = 3; p.bulwarkT = 3; W.VanguardFx.aura(ctx, p, 1);
  check("持续光环能画", true);
  p.job = "pyre"; g.flags.oldtree_dead = true; p.ember = 100; g.fx = []; W.Classes.cast(p, g);
  check("焚天斩有专属特效", g.fx.some(function (f) { return f.kind === "pyre"; }));
  p = field("vanguard"); p.job = "bulwark"; p.ember = 100; g.fx = []; W.Classes.cast(p, g);
  check("誓约壁垒有专属特效", g.fx.some(function (f) { return f.kind === "bulwark"; }));
  g.fx = []; W.Skills.show(g, "pyre", 100, 100, 1);
  check("联机能收到终极特效", g.fx.some(function (f) { return f.kind === "pyre"; }));
  g.fx = []; W.Skills.show(g, "cinder", 100, 100, 1);
  check("别的职业终极不崩", g.fx.length >= 0);
  g.fx = []; g.foes = []; g.shots = []; g.input = {};
};
