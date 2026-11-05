// 只打包三张已确认图集；无需 npm 依赖。源 PNG 与骨骼坐标保留以便后续美术迭代。
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(path.join(here, "manifest.json"), "utf8"));
for (const hero of Object.values(data.heroes)) {
  hero.src = "data:image/png;base64," + readFileSync(path.join(here, hero.file)).toString("base64");
}
const out = path.join(here, "../../js/hero-art-bundle.js");
writeFileSync(out, "/* 由 assets/heroes/pack.mjs 生成；勿手改。 */\n(function(){\"use strict\";var G=window.G=window.G||{};G.HERO_ART=" + JSON.stringify(data) + ";})();\n");
console.log("已打包 " + Object.keys(data.heroes).length + " 张海报骨骼图集");
