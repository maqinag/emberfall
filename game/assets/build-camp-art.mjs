import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const data={};
for(const name of ['far','props']) data[name]='data:image/png;base64,'+readFileSync(new URL('assets/camp/'+name+'.png',root)).toString('base64');
writeFileSync(new URL('js/camp-art-bundle.js',root),'/* 由 game/assets/build-camp-art.mjs 生成 */\n(function(){window.G.CAMP_ART='+JSON.stringify(data)+';})();\n');
console.log('已打包营地远景与场景物件');
