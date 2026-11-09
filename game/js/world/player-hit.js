/* 玩家受击：格挡、弹反、减伤、不屈都在这里结算 */
(function () {
  "use strict";

  var G = window.G, W = G.World, U = G.U, N = W.TUNE.PLAYER, Player = W.Player;

  Player.prototype.takeHit = function (dmg, fromX, g, src) {
    if (this.iframe > 0 || this.downed) return;
    if (W.Pets.shield(this, g)) return;
    // 敌人出招时按招式方向算，扑过身也算正面；其余按相对位置
    var dir = src && src.state === "act" && src.atkDir ? src.atkDir : fromX < this.x ? 1 : -1;
    var unblock = !!(src && src.unblock);
    if (this.barrier > 0 && !unblock) { this.barrier = 0; this.iframe = 0.4; this.ember = Math.min(100, this.ember + this.tal("barrierEmber")); g.burst(this.x, this.y - 40, "#c79bff", 18); G.Sound.play("guard"); return; }
    if (this.guard && dir === -this.flip && !unblock) {
      if (this.perfectT > 0) {
        this.iframe = 0.3; this.ember = Math.min(100, this.ember + 25);
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * this.tal("parryHeal"));
        if (this.tal("riposte") > 0) this.riposteT = 3;
        g.parried(src, this);
        return;
      }
      this.spend(dmg * N.guardStamina * this.tal("guardCost"));
      if (this.tal("thorns") && src && src.damage) g.hitFoe(src, dmg * this.tal("thorns"), this.flip, false);
      dmg *= N.guardReduce * this.tal("guard") * this.wdef.guard;
      this.vx = dir * 120;
      W.ReactionArt.play(g, "guard", this.x + this.flip * 24, this.y - 42);
      W.Feel.spark(g, this.x + this.flip * 24, this.y - 42, this.flip, "#e8ecf1");
      g.shake(3);
      G.Sound.play("guard");
    } else if (this.armored()) {
      dmg *= 0.7;
      this.hitFlash = 0.3;
      g.shake(4);
      G.Sound.play("hit");
    } else {
      W.Moveset.broke(this);
      this.stun = 0.28; this.vx = dir * 300; this.vy = -240; this.chargeT = 0;
      this.atkAnim = 0; this.drink = 0;
      this.hitFlash = 0.5;
      g.shake(7); g.hitstop(0.05);
      G.Sound.play("hit");
    }
    // 决斗的血量和伤害是统一的，减伤和保命天赋不算
    var fair = !!(src && src.duel);
    if (!fair && this.bulwarkT > 0) dmg *= W.TUNE.JOBS.bulwarkTaken;
    if (!fair && W.Herbs.active(this, "skin")) dmg *= W.TUNE.HERBS.potions.skin.taken;
    if (!fair) dmg *= this.relicMul("taken") * this.tal("taken") * (this.ember >= 100 ? this.tal("emberArmor") : 1);
    this.hp -= dmg;
    this.iframe = N.hurtIframe;
    if (!fair) W.Legend.fire(g, this, "hurt", { src: src, dmg: dmg });
    g.number(this.x, this.y - 80, Math.round(dmg), "#ff7a6a");
    if (this.hp <= 0 && !fair && this.tal("undying") && !this.undyingUsed) {
      this.undyingUsed = true;
      this.hp = 1;
      this.iframe = 1.2;
      g.number(this.x, this.y - 104, "不屈", "#ffd98a");
      g.burst(this.x, this.y - 40, "#ffd98a", 26);
      return;
    }
    if (this.hp <= 0) { this.hp = 0; this.downed = true; g.onDeath(); }
  };
})();
