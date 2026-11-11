from pathlib import Path
import math, json
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent
SOURCES = {
    'epic': Path(r'C:\Users\李宇盟\.codex\generated_images\01a1c497-f26c-7880-90aa-247b304b1629\exec-c14cf5d3-5a66-46a7-b202-9212b5a24b80.png'),
    'legendary': Path(r'C:\Users\李宇盟\.codex\generated_images\01a1c497-f26c-7880-90aa-247b304b1629\exec-1562f8e4-1db6-45fa-ad62-f04ff399e13f.png'),
}
# The generated art cells mirror the existing weapon atlas order.
WEAPONS = ['iron_sword','greatsword','spear','twin_daggers','bow','staff','frost_wand']
CELL = (384,512)


def remove_flat_background(rgb):
    arr=np.asarray(rgb.convert('RGB'))
    lo=arr.min(axis=2).astype(np.int16); hi=arr.max(axis=2).astype(np.int16)
    # Keep pale metal enclosed by outlines; remove only near-neutral bright regions connected to canvas edges.
    candidate=((hi-lo)<36)&(arr.mean(axis=2)>178)
    n, labels=cv2.connectedComponents(candidate.astype(np.uint8), 8)
    edge=np.unique(np.concatenate((labels[0],labels[-1],labels[:,0],labels[:,-1])))
    bg=np.isin(labels,edge) & candidate
    alpha=np.where(bg,0,255).astype(np.uint8)
    # Soften only the boundary where removed background meets opaque painted pixels.
    kernel=np.ones((3,3),np.uint8)
    inner=cv2.erode((~bg).astype(np.uint8),kernel,iterations=1).astype(bool)
    boundary=(~bg)&(~inner)
    alpha[boundary]=192
    rgba=np.dstack((arr,alpha))
    # Defringe the single antialias ring toward neighboring opaque colors.
    return Image.fromarray(rgba,'RGBA')


def make_atlas(kind, source):
    im=remove_flat_background(Image.open(source))
    w,h=im.size
    atlas=Image.new('RGBA',(1536,1024),(0,0,0,0))
    for idx,name in enumerate(WEAPONS):
        col,row=idx%4,idx//4
        x0=round(col*w/4); x1=round((col+1)*w/4)
        y0=round(row*h/2); y1=round((row+1)*h/2)
        crop=im.crop((x0,y0,x1,y1))
        crop.thumbnail((352,460),Image.Resampling.LANCZOS)
        x=(CELL[0]-crop.width)//2; y=(CELL[1]-crop.height)//2
        tile=Image.new('RGBA',CELL,(0,0,0,0)); tile.alpha_composite(crop,(x,y))
        atlas.alpha_composite(tile,(col*CELL[0],row*CELL[1]))
    # Keep the established shield art in cell eight, including its original transparent pixels.
    base=Image.open(ROOT.parent/'heroes'/'weapons-v3.png').convert('RGBA')
    atlas.alpha_composite(base.crop((1152,512,1536,1024)),(1152,512))
    out=ROOT/kind/'weapons.png'; atlas.save(out)
    return out

PALETTES={
 'iron_sword':((40,220,255),(100,70,255)), 'greatsword':((255,92,22),(250,25,88)),
 'spear':((255,70,55),(255,188,52)), 'twin_daggers':((190,50,255),(255,64,120)),
 'bow':((70,255,142),(40,175,255)), 'staff':((255,130,45),(255,45,100)),
 'frost_wand':((95,220,255),(120,145,255)),
}

def rgba(c,a): return (*c,int(max(0,min(255,a))))
def blend(a,b,t): return tuple(round(a[i]*(1-t)+b[i]*t) for i in range(3))

def glow_frame(color1,color2,i,n):
    im=Image.new('RGBA',(512,512)); glow=Image.new('RGBA',im.size); gd=ImageDraw.Draw(glow)
    pulse=.55+.45*math.sin(2*math.pi*i/n)
    cx,cy=256,256
    for r,a,c in [(135,13,color2),(88,20,color1),(48,24,color2),(22,50,color1)]:
        gd.ellipse((cx-r,cy-r,cx+r,cy+r),fill=rgba(c,a*pulse))
    glow=glow.filter(ImageFilter.GaussianBlur(20)); im.alpha_composite(glow)
    d=ImageDraw.Draw(im)
    phase=2*math.pi*i/n
    for k in range(8):
        ang=phase+k*math.pi/4
        r=118+16*math.sin(phase+k)
        x=cx+math.cos(ang)*r; y=cy+math.sin(ang)*r
        c=blend(color1,color2,k/8)
        d.polygon([(x,y-10),(x+4,y),(x,y+10),(x-4,y)],fill=rgba(c,100+int(90*pulse)))
    d.ellipse((cx-9,cy-9,cx+9,cy+9),fill=rgba((255,255,245),int(200*pulse)))
    return im

def trail_frame(color1,color2,i,n):
    im=Image.new('RGBA',(512,512)); layer=Image.new('RGBA',im.size); d=ImageDraw.Draw(layer)
    # A broad crescent sweeps clockwise, growing from a short spark to the full slash then fading.
    progress=(i+1)/n
    start=195-115*progress; end=195+135*progress
    box=(78,88,434,444)
    d.arc(box,start=start,end=end,fill=rgba(color2,75),width=44)
    d.arc(box,start=start+3,end=end-3,fill=rgba(color1,135),width=23)
    d.arc(box,start=start+5,end=end-5,fill=(255,248,226,190),width=7)
    # tapering streaks and scattered edge motes
    for k in range(7):
        ang=math.radians(start+(end-start)*(k+1)/8)
        r=178+(k%3)*13
        x=256+math.cos(ang)*r; y=266+math.sin(ang)*r
        rr=3+(k%3)*2
        c=blend(color1,color2,k/7)
        d.ellipse((x-rr,y-rr,x+rr,y+rr),fill=rgba(c,max(20,160-int(progress*75))))
    layer=layer.filter(ImageFilter.GaussianBlur(6)); im.alpha_composite(layer)
    return im

def hit_frame(color1,color2,i,n):
    im=Image.new('RGBA',(512,512)); glow=Image.new('RGBA',im.size); gd=ImageDraw.Draw(glow)
    p=(i+1)/n; cx=cy=256
    radius=20+110*p
    gd.ellipse((cx-radius,cy-radius,cx+radius,cy+radius),fill=rgba(color1,max(12,60-int(p*38))))
    glow=glow.filter(ImageFilter.GaussianBlur(17)); im.alpha_composite(glow)
    d=ImageDraw.Draw(im)
    # ring expands and thins; radial shards burst outward in an alternating pattern.
    d.ellipse((cx-radius,cy-radius,cx+radius,cy+radius),outline=rgba(color2,max(20,180-int(p*120))),width=max(2,9-int(p*6)))
    for k in range(12):
        ang=2*math.pi*k/12+i*.17
        inner=8+55*p; outer=38+142*p+(k%3)*8
        spread=.045+(k%2)*.025
        pts=[(cx+math.cos(ang-spread)*inner,cy+math.sin(ang-spread)*inner),
             (cx+math.cos(ang)*outer,cy+math.sin(ang)*outer),
             (cx+math.cos(ang+spread)*inner,cy+math.sin(ang+spread)*inner)]
        d.polygon(pts,fill=rgba(blend(color1,color2,k/12),max(24,220-int(p*145))))
    core=max(0,220-int(i*20))
    d.ellipse((cx-9,cy-9,cx+9,cy+9),fill=(255,255,245,core))
    return im

for kind,source in SOURCES.items():
    if not source.exists(): raise FileNotFoundError(source)
    make_atlas(kind,source)

manifest={"atlas":{"file":"weapons.png","size":[1536,1024],"columns":4,"rows":2,
                    "order":WEAPONS+["shield"],"baseReference":"../heroes/weapons-v3.png",
                    "gripGeometry":"Same atlas cell index and manifest part geometry as heroes/manifest.json; each crop is alpha-trimmed by HeroArt at runtime."},"effects":{}}
for weapon,(c1,c2) in PALETTES.items():
    for rarity in ('epic','legendary'):
        # Legendary gets stronger saturation and warmer secondary highlights while preserving type color.
        a,b=c1,c2
        if rarity=='legendary':
            a=tuple(min(255,int(x*1.08)) for x in c1); b=tuple(min(255,int(x*1.08)) for x in c2)
        for effect,count,fn in [('glow',8,glow_frame),('trail',6,trail_frame),('hit',6,hit_frame)]:
            folder=ROOT/'fx'/rarity/weapon
            folder.mkdir(parents=True,exist_ok=True)
            frames=[]
            for i in range(count):
                name=f'{weapon}_{effect}_{i+1:02d}.png'
                fn(a,b,i,count).save(folder/name)
                frames.append(name)
            manifest['effects'][f'{rarity}/{weapon}/{effect}']={"frames":frames,"size":[512,512],"anchor":[256,256],"order":"ascending frame index","background":"transparent"}
(ROOT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Built weapon atlases and FX sequences.')
