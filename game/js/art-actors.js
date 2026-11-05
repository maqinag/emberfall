/* 程序化美术 · 日系赛璐璐：英雄、怪物、选人立绘 */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  var U = G.U;
  var K = (G.Art && G.Art.core) || {};
  var TAU = Math.PI * 2, INK = "#0a0710", SERIF = '"Noto Serif SC","Songti SC","STSong",serif';
  var cel = K.cel, grad = K.grad, ink = K.ink, limb = K.limb, celEllipse = K.celEllipse,
      glow = K.glow, sparkle = K.sparkle, star = K.star, runeRing = K.runeRing,
      groundShadow = K.groundShadow, ellipsePath = K.ellipsePath;

  var Art = G.Art;
  // 厚涂质感：描边细而偏暖褐、半透明，只勾形不压形；明暗用连续渐变而不是三段硬切
  var inkBase = ink;
  ink = function (x, w, color) {
    return inkBase(x, (w == null ? 1.8 : w) * 0.5, color || "rgba(24,14,16,0.82)");
  };
  var celBase = cel;
  cel = function (x, x0, y0, x1, y1, hi, base, shade, hp, sp) {
    hp = hp == null ? 0.22 : hp;
    sp = sp == null ? 0.68 : sp;
    var g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, mix(hi, "#fff4e0", 0.12));
    g.addColorStop(hp * 0.6, hi);
    g.addColorStop(Math.min(0.98, (hp + sp) * 0.5), base);
    g.addColorStop(Math.min(0.99, sp + 0.08), mix(base, shade, 0.7));
    g.addColorStop(1, mix(shade, "#06040a", 0.25));
    return g;
  };
  // art.js 的 limb / celEllipse 闭包里用的是硬切明暗和粗描边，角色这边换成上面的厚涂版本
  var limbPath = K.limbPath;
  limb = function (x, ax, ay, bx, by, aw, bw, hi, base, shade, inkW) {
    limbPath(x, ax, ay, bx, by, aw, bw);
    var dx = bx - ax, dy = by - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    x.fillStyle = cel(x, ax - nx * aw, ay - ny * aw, ax + nx * aw, ay + ny * aw, hi, base, shade, 0.34, 0.74);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  };
  celEllipse = function (x, cx, cy, rx, ry, hi, base, shade, rot, inkW) {
    ellipsePath(x, cx, cy, rx, ry, rot);
    x.fillStyle = cel(x, cx - rx, cy - ry, cx + rx * 0.9, cy + ry, hi, base, shade, 0.24, 0.7);
    x.fill();
    if (inkW !== 0) { ink(x, inkW == null ? 2 : inkW); x.stroke(); }
  };

  function rgba(c, a) { return U.rgba(c, a); }
  function mix(a, b, t) { return U.mix(a, b, t); }

  Art.drawHero = function (ctx, h, t) { G.Rig.draw(ctx, h, t); };

  /* ------------------------------ 怪物入口 ------------------------------ */

  // 用户放的 PNG 没有骨骼，步态靠整体起伏 + 轻微伸缩补；蓄力/前扑/受击/倒地由外层变换负责
  function drawMonsterSprite(ctx, m, t, pose, sprite) {
    if (sprite.monsterArt && G.MonsterArt) { G.MonsterArt.draw(ctx, m, t, pose, sprite); return; }
    if (sprite.frame) {
      G.Puppet.draw(ctx, m, t, pose, sprite, G.Sprites.artScale(m.def.id));
      return;
    }
    var gait = (m.moving && !pose.dead && !m.def.flying) ? Math.sin(t * 8.4 + m.seed) : 0;
    var breathe = pose.dead ? 0 : Math.sin(t * 1.9 + m.seed) * 0.014;
    ctx.save();
    ctx.translate(0, -Math.abs(gait) * 1.6);
    ctx.rotate(gait * 0.025);
    ctx.scale(1 - breathe * 0.5, 1 + breathe - Math.abs(gait) * 0.02);
    // 立绘统一朝右，本地坐标朝左，所以镜像
    G.Sprites.draw(ctx, sprite, G.Sprites.heightFor(m.def.id, m.def.shape), true);
    ctx.restore();
  }

  Art.drawMonster = function (ctx, m, t) {
    var def = m.def;
    var scale = (def.size / 48) * (m.depthScale || 1) * (m.boss ? 1.8 : 1.62);
    var bob = def.flying ? Math.sin(t * 2.4 + m.seed) * 5 : 0;
    var auraCol = def.palette.accent;

    // 一条时间轴驱动整段动作：抬手后坐蓄力 → 前扑 → 收势；受击与倒地独立叠加
    var windP = m.brokenT > 0 ? 0.95 : m.windup > 0 ? U.clamp(1 - m.windup / (m.windupMax || 0.5), 0, 1) : 0;
    var lungeP = (m.lungeT > 0 && m.lungeMax > 0) ? U.clamp(1 - m.lungeT / m.lungeMax, 0, 1) : 0;
    var lungeAmt = m.lungeT > 0 ? Math.sin(Math.min(1, lungeP * 1.06) * Math.PI) : 0;
    var hurtMax = m.boss ? 0.12 : 0.22;
    var hurtP = m.hurtT > 0 ? U.clamp(m.hurtT / hurtMax, 0, 1) : 0;
    var deathP = m.deathT > 0 ? U.clamp(1 - m.deathT / m.deathMax, 0, 1) : 0;
    var dead = !!m.dead || deathP > 0;
    var fade = dead ? 1 - U.clamp((deathP - 0.5) / 0.5, 0, 1) : 1;
    var fall = U.easeOutCubic(deathP);

    // 朝向：受击面向来敌，出手瞬间锁定，平时看玩家。
    // 立绘默认朝左，face=+1 不镜像；atkDir/hurtDir 的 +1 表示目标在右侧，所以要取反。
    var face;
    if (m.hurtT > 0) {
      face = m.hurtDir || 1;
    } else if (m.windup > 0 || m.lungeT > 0) {
      face = m.atkDir ? -m.atkDir : (m.target && m.target.x >= m.x ? -1 : 1);
    } else if (m.target && typeof m.target.x === "number") {
      face = m.target.x >= m.x ? -1 : 1;
    } else {
      face = m.atkDir ? -m.atkDir : 1;
    }

    var lungeW = m.lungeDir * lungeAmt * (m.boss ? 40 : 24) * (def.flying ? 0.6 : 1) * (m.ranged ? 0.5 : 1);
    var hurtW = m.hurtDir * hurtP * (m.boss ? 8 : 13);

    ctx.save();
    if (fade < 1) ctx.globalAlpha = fade;
    ctx.translate(m.x + lungeW + hurtW, m.y + bob - (def.flying ? 0 : lungeAmt * 4));

    // 影：倒地时收缩、变淡
    ctx.save();
    ctx.scale(1, 0.3);
    groundShadow(ctx, 0, 0, (22 + (m.boss ? 16 : 0)) * scale, 24 * scale,
      (def.flying ? 0.32 : 0.56) * (dead ? Math.max(0.18, 1 - deathP * 0.62) : 1));
    ctx.restore();

    // 冷光背辉 / 精英气场：贴地，不跟着尸体翻，只随时间熄灭
    var auraLife = dead ? Math.max(0, 1 - deathP * 1.7) : 1;
    if (auraLife > 0.02) {
      ctx.save();
      if (!m.boss) {
        glow(ctx, 0, -26 * scale, 27 * scale, U.mix(def.palette.accent, "#a9c8ff", 0.45),
          (m.elite ? 0.2 : 0.14) * auraLife, 1.05);
      }
      if (m.elite || m.boss) {
        var auraR = (m.boss ? 82 : 54) * scale;
        glow(ctx, 0, -30 * scale, auraR, m.boss ? auraCol : "#ffca6a",
          (m.boss ? 0.14 : 0.09) * auraLife);
        ctx.save();
        ctx.translate(0, -1);
        ctx.scale(1, 0.28);
        runeRing(ctx, 0, 0, 30 * scale, m.boss ? auraCol : "#ffca6a", t, m.boss ? 10 : 7, 0.28 * auraLife);
        ctx.restore();
      }
      ctx.restore();
    }

    // 倒地绕脚底翻向受击的反方向；这是世界方向，必须放在朝向镜像之前
    if (fall > 0) ctx.rotate(m.deathDir * fall * 1.42);

    ctx.scale(face * scale, scale);

    // 全身姿态：抬手后坐下压 → 扑出去前倾 → 挨打向后缩
    // 蓄力末段先微微起身，把“要扑了”的预兆做出来
    var pre = Math.max(0, (windP - 0.78) / 0.22);
    var coil = U.easeInOut(windP) - pre * 0.55;
    var lean = -coil * 0.23 + lungeAmt * 0.33 - hurtP * 0.2;
    var squash = 1 - coil * 0.14 - pre * 0.02 + lungeAmt * 0.08 + hurtP * 0.07;
    var widen = 1 + coil * 0.075 + pre * 0.03 - hurtP * 0.04;
    if (lean) ctx.rotate(lean);
    ctx.scale(widen, squash);

    // 蓄力红光
    if (m.windup > 0 && !dead) {
      glow(ctx, 0, -28, 42 + windP * 16, "#ff5a42", 0.1 + windP * 0.22);
    }

    var pose = {
      wind: windP, lunge: lungeAmt, hurt: hurtP,
      dead: dead, death: deathP,
      atk: m.atkAnim > 0 ? U.clamp(1 - m.atkAnim / 0.3, 0, 1) : 0
    };
    var sprite = G.Sprites ? G.Sprites.pick(def.id, pose) : null;
    if (m.hitFlash > 0.02 && !dead) ctx.filter = "brightness(2.6) saturate(0.4)";
    if (sprite) drawMonsterSprite(ctx, m, t, pose, sprite);
    ctx.filter = "none";

    // 扑击瞬间前方拖出的短速度线，不做整圈弧光
    if (!dead && lungeAmt > 0.28 && def.shape !== "wraith") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var streakCol = mix(def.palette.accent, "#fff4dc", 0.4);
      for (var sl = 0; sl < 3; sl++) {
        var sy = (m.boss ? -40 : -30) + sl * (m.boss ? 11 : 8);
        ctx.strokeStyle = rgba(streakCol, (0.22 - sl * 0.05) * lungeAmt);
        ctx.lineWidth = 1.7 - sl * 0.35;
        ctx.beginPath();
        ctx.moveTo(-16 - sl * 2.4, sy);
        ctx.quadraticCurveTo(-23 - sl * 3.2, sy - 1.2, -30 - sl * 4.4, sy - 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 精英标记
    if (m.elite && !m.boss && !dead) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "#ffd57a";
      ctx.beginPath();
      ctx.moveTo(-8, -64);
      ctx.lineTo(-5, -74);
      ctx.lineTo(0, -67);
      ctx.lineTo(5, -74);
      ctx.lineTo(8, -64);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 冰冻
    if (m.freeze > 0 && !dead) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(160,225,255,0.18)";
      ctx.strokeStyle = "rgba(200,245,255,0.6)";
      ctx.lineWidth = 1.2;
      for (var f = 0; f < 5; f++) {
        var fx = U.lerp(-20, 20, (f + 0.5) / 5);
        var fy = -8 - (f % 3) * 12;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 7);
        ctx.lineTo(fx + 4, fy);
        ctx.lineTo(fx, fy + 7);
        ctx.lineTo(fx - 4, fy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    if (dead) return;

    // 蓄力惊叹：越接近出手越亮
    if (m.windup > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35 + windP * 0.5 + Math.sin(t * 26) * 0.18;
      ctx.fillStyle = "#ff6a52";
      ctx.font = "700 16px " + SERIF;
      ctx.textAlign = "center";
      ctx.fillText("!", m.x + lungeW + hurtW, m.y + bob - 82 * scale);
      ctx.restore();
    }

    // 血条
    if (!m.boss && (m.hp < m.maxHp || m.elite)) {
      var bw = 34 * scale;
      // 手绘立绘的高矮各不相同，血条贴着头顶走；未裁边（file://）时量不出高度，用原值
      var barTop = 58;
      if (sprite && sprite.monsterArt && m.h) barTop = m.h / scale + 5;
      if (sprite && sprite.frame && sprite.top > sprite.frame[1]) {
        barTop = -sprite.top * G.Sprites.artScale(def.id) + 5;
      }
      var by = m.y + bob - barTop * scale;
      ctx.fillStyle = "rgba(4,3,8,0.6)";
      ctx.fillRect(m.x - bw / 2, by, bw, 3.5);
      ctx.fillStyle = m.elite ? "#ffca6a" : "#cf4a53";
      ctx.fillRect(m.x - bw / 2, by, bw * Math.max(0, m.hp / m.maxHp), 3.5);
      if (m.elite) {
        ctx.strokeStyle = "rgba(255,202,106,0.55)";
        ctx.lineWidth = 1;
        ctx.strokeRect(m.x - bw / 2, by - 0.5, bw, 4.5);
      }
    }
  };

  Art.drawPortrait = function (canvas, def) { G.Rig.drawPortrait(canvas, def); };
})();
