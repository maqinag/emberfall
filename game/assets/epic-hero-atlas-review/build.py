from pathlib import Path
import json
import numpy as np
import cv2
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parent
project=root.parent.parent.parent
src=Path('D:/Desktop/emberfall-worktrees/integration-20261105/game/assets/art-drafts/hero/drafts/epic')
manifest=json.loads((project/'game/assets/heroes/manifest.json').read_text(encoding='utf-8'))

def bound(n): return int(np.floor(n*1254/4+0.5))
def extract(im, i):
 x,y=i%4,i//4
 return np.array(im.crop((bound(x),bound(y),bound(x+1),bound(y+1))))
def clean(a):
 alpha=a[:,:,3]
 core=(alpha>=128).astype(np.uint8)
 n,labels,stats,_=cv2.connectedComponentsWithStats(core,8)
 if n<2: raise ValueError('empty component')
 idx=1+np.argmax(stats[1:,cv2.CC_STAT_AREA])
 core=(labels==idx).astype(np.uint8)
 # Recover the antialiased edge only in the immediate vicinity of the solid object.
 mask=cv2.dilate(core,np.ones((5,5),np.uint8),iterations=1)
 a[:,:,3]=np.where(mask,alpha,0)
 a[:,:,:3][a[:,:,3]==0]=0
 return a
for hero,skin in [('vanguard','ice'),('vanguard','sun'),('ranger','forest'),('ranger','raven'),('mage','astral'),('mage','ember')]:
 source=src/f'{hero}-{skin}-cutout.png'
 if not source.exists(): source=src/f'{hero}-{skin}.png'
 im=Image.open(source).convert('RGBA')
 atlas=Image.new('RGBA',(1254,1254))
 pixels=np.array(im); core=(pixels[:,:,3]>=128).astype(np.uint8)
 n,labels,stats,_=cv2.connectedComponentsWithStats(core,8)
 cells=[]
 for name,g in manifest['heroes'][hero]['parts'].items():
  i=g[0]; col,row=i%4,i//4
  left,top,right,bottom=bound(col),bound(row),bound(col+1),bound(row+1)
  ids,counts=np.unique(labels[top:bottom,left:right],return_counts=True)
  choices=[(int(c),int(k)) for k,c in zip(ids,counts) if k]
  _,idx=max(choices)
  x,y,w,h,_=stats[idx]; pad=3
  x0=max(0,x-pad); y0=max(0,y-pad); x1=min(1254,x+w+pad); y1=min(1254,y+h+pad)
  patch=pixels[y0:y1,x0:x1].copy(); mask=cv2.dilate((labels[y0:y1,x0:x1]==idx).astype(np.uint8),np.ones((5,5),np.uint8),iterations=1)
  patch[:,:,3]=np.where(mask,patch[:,:,3],0); patch[:,:,:3][patch[:,:,3]==0]=0
  obj=Image.fromarray(patch); bbox=obj.getchannel('A').getbbox(); obj=obj.crop(bbox)
  cw,ch=right-left,bottom-top
  scale=min(1,(cw-8)/obj.width,(ch-8)/obj.height)
  if scale<1: obj=obj.resize((round(obj.width*scale),round(obj.height*scale)),Image.Resampling.LANCZOS)
  cell=Image.new('RGBA',(cw,ch)); ox=max(4,min(cw-obj.width-4,x0+bbox[0]-left)); oy=max(4,min(ch-obj.height-4,y0+bbox[1]-top)); cell.alpha_composite(obj,(ox,oy))
  if len(g)>5:
   # Keep the complete foot in the region selected by the production loader.
   region=g[5]; alpha=cell.getchannel('A'); box=alpha.getbbox(); obj=cell.crop(box)
   y0=round(region[1]*cell.height); avail=cell.height-y0-4
   if obj.height>avail:
    obj=obj.resize((round(obj.width*avail/obj.height),avail),Image.Resampling.LANCZOS)
   cell=Image.new('RGBA',cell.size); cell.alpha_composite(obj,((cell.width-obj.width)//2,y0+(avail-obj.height)//2+2))
  atlas.alpha_composite(cell,(bound(col),bound(row)))
  cells.append((name,cell))
 atlas.save(root/f'{hero}-{skin}-atlas.png')
 # Labeled inspection sheet, checkerboard background, crop exactly as loader does.
 sheet=Image.new('RGB',(800, 880),'#eeeeee'); d=ImageDraw.Draw(sheet)
 for j,(name,cell) in enumerate(cells):
  x=(j%4)*200;y=(j//4)*220
  for yy in range(y,y+190,20):
   for xx in range(x,x+200,20): d.rectangle((xx,yy,xx+19,yy+19),fill=('#d7d7d7' if ((xx-x)//20+(yy-y)//20)%2 else '#f4f4f4'))
  preview=cell.copy(); preview.thumbnail((180,180),Image.Resampling.LANCZOS)
  sheet.paste(preview,(x+(200-preview.width)//2,y+(190-preview.height)//2),preview)
  d.text((x+5,y+193),f'{j:02} {name}',fill='black')
 sheet.save(root/f'{hero}-{skin}-inspection.png')
 print(hero,skin,'16 cells')
