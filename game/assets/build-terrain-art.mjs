import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url), data={};
for(const file of readdirSync(new URL('assets/terrain/',root)).filter(f=>f.endsWith('.png'))) data[file.slice(0,-4)]='data:image/png;base64,'+readFileSync(new URL('assets/terrain/'+file,root)).toString('base64');
writeFileSync(new URL('js/terrain-art-bundle.js',root),'/* 由 game/assets/build-terrain-art.mjs 生成 */\n(function(){window.G.TERRAIN_ART='+JSON.stringify(data)+';})();\n');
console.log('打包素材:', Object.keys(data).join(', '));
