import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const skins = { version: 1, heroes: {} };
for (const [hero, skin] of [["vanguard", "ash-knight"], ["ranger", "moonlit"], ["mage", "frost"]]) {
  const file = path.join(root, "legendary-hero-atlas-review", `${hero}-${skin}-atlas.png`);
  skins.heroes[hero] = { [skin]: "data:image/png;base64," + readFileSync(file).toString("base64") };
}
writeFileSync(path.join(root, "../js/hero-skins-bundle.js"), "/* 由 assets/heroes/pack-skins.mjs 生成。 */\n(function(){\"use strict\";var G=window.G=window.G||{};G.HERO_SKINS=" + JSON.stringify(skins) + ";})();\n");
console.log("已打包 3 套传奇角色皮肤图集");
