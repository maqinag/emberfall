// 图集离线技术切分与打包。原始生成图和提示词保存在 output/monster-art。
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {inflateSync,deflateSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const packedManifest=join(root,'game/assets/monsters/manifest.json');
if(process.argv.includes('--pack-only') || (!existsSync(join(root,'output/monster-art/manifest.json'))&&existsSync(packedManifest))){
 const metadata=JSON.parse(readFileSync(packedManifest,'utf8')),sprites={};
 for(const [id,data] of Object.entries(metadata.sprites))sprites[id]={...data,src:'data:image/png;base64,'+readFileSync(join(root,'game/assets/monsters',id+'.png')).toString('base64'),attackSrc:'data:image/png;base64,'+readFileSync(join(root,'game/assets/monsters',id+'_attack.png')).toString('base64')};
 writeFileSync(join(root,'game/js/monster-art-bundle.js'),'/* 由 game/assets/build-monster-art.mjs 生成；透明原画支持 file://。 */\nwindow.G = window.G || {};\nwindow.G.MONSTER_ART = '+JSON.stringify({version:metadata.version,sprites})+';\n');
 console.log('已从项目内50张PNG重新打包25种怪物');
 process.exit(0);
}
const manifest=JSON.parse(readFileSync(join(root,'output/monster-art/manifest.json'),'utf8'));
function crc(b){let c=0xffffffff;for(const v of b){c^=v;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(name,b){const n=Buffer.from(name),out=Buffer.alloc(b.length+12);out.writeUInt32BE(b.length);n.copy(out,4);b.copy(out,8);out.writeUInt32BE(crc(Buffer.concat([n,b])),b.length+8);return out}
function decode(b){let i=8,w,h,compressed=[];while(i<b.length){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),data=b.subarray(i+8,i+8+n);if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);if(data[8]!==8||data[9]!==6||data[12]!==0)throw Error('需要非交错 RGBA8 PNG')}if(type==='IDAT')compressed.push(data);i+=n+12}
 const raw=inflateSync(Buffer.concat(compressed)),pixels=Buffer.alloc(w*h*4),stride=w*4;let p=0;
 const paeth=(a,b,c)=>{const q=a+b-c,aa=Math.abs(q-a),bb=Math.abs(q-b),cc=Math.abs(q-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c};
 for(let y=0;y<h;y++){const f=raw[p++];for(let x=0;x<stride;x++){const at=y*stride+x,a=x>=4?pixels[at-4]:0,c=y&&x>=4?pixels[at-stride-4]:0,up=y?pixels[at-stride]:0;const filter=[0,a,up,Math.floor((a+up)/2),paeth(a,up,c)][f];if(filter===undefined)throw Error('非法PNG过滤器');pixels[at]=(raw[p++]+filter)&255}}
 return{w,h,pixels};}
function encode(w,h,pixels){const hdr=Buffer.alloc(13);hdr.writeUInt32BE(w);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=6;const rows=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)pixels.copy(rows,y*(w*4+1)+1,y*w*4,(y+1)*w*4);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))])}
const sprites={},metrics=[];mkdirSync(join(root,'game/assets/monsters'),{recursive:true});
for(const pose of ['', '-attack']) {
for(const chapter of manifest.chapters){const im=decode(readFileSync(join(root,'output/monster-art/atlases',chapter.key+pose+'.png')));
 // 按真实连通轮廓分组，而不是硬切格子：王冠、尾巴、披风偶尔越过图集的虚拟格线。
 const owners=new Int8Array(im.w*im.h).fill(-1),visited=new Uint8Array(im.w*im.h),queue=new Int32Array(im.w*im.h),groups=chapter.ids.map(()=>[]);
 for(let start=0;start<visited.length;start++){
  if(visited[start]||im.pixels[start*4+3]<32)continue;
  let head=0,tail=1,sumX=0,sumY=0;queue[0]=start;visited[start]=1;
  while(head<tail){const at=queue[head++],x=at%im.w,y=Math.floor(at/im.w);sumX+=x;sumY+=y;
   for(let yy=Math.max(0,y-1);yy<=Math.min(im.h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(im.w-1,x+1);xx++){const to=yy*im.w+xx;if(!visited[to]&&im.pixels[to*4+3]>=32){visited[to]=1;queue[tail++]=to;}}
  }
  if(tail<12)continue;
  const col=Math.min(2,Math.floor(sumX/tail/(im.w/3))),row=Math.min(1,Math.floor(sumY/tail/(im.h/2))),n=row*3+col;
  if(n>=chapter.ids.length)continue;
  for(let j=0;j<tail;j++){owners[queue[j]]=n;groups[n].push(queue[j]);}
 }
 for(let n=0;n<chapter.ids.length;n++){const id=chapter.ids[n],row=Math.floor(n/3),col=n%3;
  let x0=im.w,y0=im.h,x1=-1,y1=-1,solid=groups[n].length;
  for(const at of groups[n]){const x=at%im.w,y=Math.floor(at/im.w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(solid<100)throw Error('空素材 '+id);x0=Math.max(0,x0-3);x1=Math.min(im.w-1,x1+3);y0=Math.max(0,y0-3);y1=Math.min(im.h-1,y1+3);
  const w=x1-x0+1,h=y1-y0+1,p=Buffer.alloc(w*h*4);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const at=y*im.w+x;if(!im.pixels[at*4+3])continue;
   let belongs=owners[at]===n;
   if(owners[at]===-1)for(let yy=Math.max(0,y-2);!belongs&&yy<=Math.min(im.h-1,y+2);yy++)for(let xx=Math.max(0,x-2);xx<=Math.min(im.w-1,x+2);xx++)if(owners[yy*im.w+xx]===n){belongs=true;break;}
   if(belongs)im.pixels.copy(p,((y-y0)*w+x-x0)*4,at*4,at*4+4);
  }
  const png=encode(w,h,p);writeFileSync(join(root,'game/assets/monsters',id+(pose?'_attack':'')+'.png'),png);
  if(!pose)sprites[id]={src:'data:image/png;base64,'+png.toString('base64'),width:w,height:h,theme:chapter.key};
  else Object.assign(sprites[id],{attackSrc:'data:image/png;base64,'+png.toString('base64'),attackWidth:w,attackHeight:h});
  metrics.push({id,pose:pose?'attack':'idle',w,h,bytes:png.length,solid,cellEdge:x0===0||x1===im.w-1||y0===0||y1===im.h-1});
 }
}
}
const override=join(root,'output/monster-art/atlases/golem-attack-override.png');
if(existsSync(override)){
 const im=decode(readFileSync(override));let x0=im.w,y0=im.h,x1=0,y1=0,solid=0;
 for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++)if(im.pixels[(y*im.w+x)*4+3]>=32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);solid++;}
 x0=Math.max(0,x0-3);y0=Math.max(0,y0-3);x1=Math.min(im.w-1,x1+3);y1=Math.min(im.h-1,y1+3);
 const w=x1-x0+1,h=y1-y0+1,pixels=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)im.pixels.copy(pixels,y*w*4,((y+y0)*im.w+x0)*4,((y+y0)*im.w+x0+w)*4);
 const png=encode(w,h,pixels);writeFileSync(join(root,'game/assets/monsters/golem_attack.png'),png);
 Object.assign(sprites.golem,{attackSrc:'data:image/png;base64,'+png.toString('base64'),attackWidth:w,attackHeight:h,attackScale:sprites.golem.height*1.15/h});
 metrics[metrics.findIndex(m=>m.id==='golem'&&m.pose==='attack')]={id:'golem',pose:'attack',w,h,bytes:png.length,solid,cellEdge:x0===0||y0===0||x1===im.w-1||y1===im.h-1,source:'独立补绘，保留完整抬拳'};
}
writeFileSync(join(root,'game/js/monster-art-bundle.js'),'/* 由 game/assets/build-monster-art.mjs 生成；透明原画支持 file://。 */\nwindow.G = window.G || {};\nwindow.G.MONSTER_ART = '+JSON.stringify({version:manifest.version,sprites})+';\n');
writeFileSync(packedManifest,JSON.stringify({version:manifest.version,sprites:Object.fromEntries(Object.entries(sprites).map(([id,s])=>{const {src,attackSrc,...meta}=s;return[id,meta]}))},null,2));
writeFileSync(join(root,'output/monster-art/asset-metrics.json'),JSON.stringify(metrics,null,2));
console.log('已打包 '+Object.keys(sprites).length+' 种怪物 / '+metrics.length+' 张关键帧，PNG总量 '+Math.round(metrics.reduce((s,m)=>s+m.bytes,0)/1024)+' KiB');
console.log('需目视检查单元边缘: '+metrics.filter(m=>m.cellEdge).map(m=>m.id).join(', '));
