// 从项目内的透明 PNG 重建内嵌包，支持 file:// 直接打开。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const dir = fileURLToPath(new URL('./combat-markers/', import.meta.url));
const out = fileURLToPath(new URL('../js/combat-marker-art-bundle.js', import.meta.url));
const assets = Object.fromEntries(readdirSync(dir).filter(x => x.endsWith('.png')).sort().map(x => [x.slice(0,-4), 'data:image/png;base64,' + readFileSync(join(dir,x)).toString('base64')]));
writeFileSync(out, '/* 由 game/assets/build-combat-marker-art.mjs 生成。 */\nwindow.G = window.G || {};\nwindow.G.COMBAT_MARKER_ART = ' + JSON.stringify(assets) + ';\n');
console.log('已打包 ' + Object.keys(assets).length + ' 张战斗标记 PNG');
