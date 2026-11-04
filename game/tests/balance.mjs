// 平衡检查：直接读数值表和地图，算出击杀次数、受击次数和龙魂经济。
// 运行：node game/tests/balance.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ["tuning", "rooms"]) vm.runInContext(readFileSync(join(here, "..", "js", "world", f + ".js"), "utf8"), sandbox);
const W = sandbox.window.G.World, T = W.TUNE;

const heroes = Object.entries(T.CLASS);
console.log("## 打几下死（普通攻击 / 第三段按 1.5 倍前的基础伤害）\n");
console.log("| 敌人 | 生命 | " + heroes.map(([k]) => k).join(" | ") + " |\n|---|---|---|---|---|");
for (const [id, f] of [...Object.entries(T.FOES), ...Object.entries(T.BOSSES)]) {
  console.log(`| ${id} | ${f.hp} | ` + heroes.map(([, c]) => Math.ceil(f.hp / c.atk)).join(" | ") + " |");
}

console.log("\n## 武器秒伤（连击平均；规则：同主角近战 > 远程）\n");
const dpsOf = (hero, id) => {
  const w = T.WEAPONS[id], atk = T.CLASS[hero].atk * w.atk;
  if (w.ranged) return atk / w.time;
  return atk * (2 + w.combo) / 3 / (w.time + 0.02);
};
for (const [hero, list] of Object.entries(T.HERO_WEAPONS)) {
  console.log(hero.padEnd(9) + list.map((id) => `${T.WEAPONS[id].name} ${dpsOf(hero, id).toFixed(0)}`).join("   "));
}
for (const [hero, list] of Object.entries(T.HERO_WEAPONS)) {
  const melee = list.filter((id) => !T.WEAPONS[id].ranged), far = list.filter((id) => T.WEAPONS[id].ranged);
  for (const m of melee) for (const f of far) {
    if (dpsOf(hero, m) <= dpsOf(hero, f)) { console.log(`违反规则：${hero} 的 ${m} 秒伤不高于 ${f}`); process.exitCode = 1; }
  }
}
if (dpsOf("vanguard", "iron_sword") <= dpsOf("mage", "staff") || dpsOf("mage", "staff") <= dpsOf("ranger", "bow")) {
  console.log("违反秒伤规则：长剑 > 炎杖 > 猎弓");
  process.exitCode = 1;
}

console.log("\n## 挨几下死\n");
console.log("| 敌人 | 伤害 | " + heroes.map(([k]) => k).join(" | ") + " |\n|---|---|---|---|---|");
for (const [id, f] of [...Object.entries(T.FOES), ...Object.entries(T.BOSSES)]) {
  console.log(`| ${id} | ${f.dmg} | ` + heroes.map(([, c]) => Math.ceil(c.hp / f.dmg)).join(" | ") + " |");
}

console.log("\n## 龙魂经济（主线路线、每个怪杀一次）\n");
const route = ["gate", "hall", "fire1", "cellar", "crypt", "oath", "belfry", "wall", "fire2", "keep", "ante", "throne"];
let total = 0, level = 1, spent = 0;
const cost = () => Math.round(T.ECONOMY.levelBase * Math.pow(T.ECONOMY.levelGrowth, level - 1));
for (const id of route) {
  const room = W.ROOMS[id];
  let got = room.foes.reduce((s, f) => s + T.FOES[f[0]].souls, 0);
  if (room.boss) got += T.BOSSES[room.boss].souls;
  total += got;
  let bought = 0;
  while (total - spent >= cost()) { spent += cost(); level++; bought++; }
  console.log(`${id.padEnd(8)} +${String(got).padStart(4)} 累计 ${String(total).padStart(5)}  可达等级 ${level}${bought ? "  (+" + bought + ")" : ""}`);
}
const tiers = ["hp", "atk", "stam"];
console.log(`\n第一幕结束最多约 ${level} 级，全加攻击时凯恩攻击 ${T.CLASS.vanguard.atk + (level - 1) * T.PLAYER.perLevel.atk}`);
console.log("(" + tiers.map((k) => k + " 每级 +" + T.PLAYER.perLevel[k]).join("，") + ")");
