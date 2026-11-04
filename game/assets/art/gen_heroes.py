"""Generate the layered hero art (3/4 view facing right, hero-local units, feet at y=0).
Run: python gen_heroes.py   ->  hero_<id>_<part>.svg next to this file.
Parts are stacked by the game: cape, legb, legf, body, [code arm], top."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OL = 'stroke="#3a2418" stroke-width="0.7" stroke-linejoin="round" stroke-linecap="round"'
THIN = 'stroke="#3a2418" stroke-width="0.4" stroke-linejoin="round" stroke-linecap="round"'


def lg(i, *stops, x2=0, y2=1):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


DEFS = "".join([
    lg("steel", (0, "#d5d9e0"), (.45, "#979ea9"), (1, "#565c68"), x2=.6),
    lg("steelD", (0, "#aab0ba"), (1, "#4c525d")),
    lg("gold", (0, "#ffe08a"), (.55, "#e0a92e"), (1, "#a8741c")),
    lg("skin", (0, "#ffe2c4"), (1, "#f2b98f")),
    lg("red", (0, "#c5333a"), (1, "#7e1a22")),
    lg("pants", (0, "#8a4a2c"), (1, "#5c2e1b")),
    lg("boot", (0, "#55525a"), (1, "#2c2a30")),
    lg("blond", (0, "#ffe08c"), (1, "#e0a23a")),
    lg("green", (0, "#4f8a4a"), (1, "#2c5a33")),
    lg("greenD", (0, "#336238"), (1, "#1c3f25")),
    lg("tunic", (0, "#5c9a4e"), (1, "#356c38")),
    lg("leather", (0, "#a9713f"), (1, "#6a4023")),
    lg("legging", (0, "#5a4032"), (1, "#3a281f")),
    lg("auburn", (0, "#c9743a"), (1, "#8a4522")),
    lg("purple", (0, "#8a48c8"), (1, "#572a94")),
    lg("purpleD", (0, "#6a35a6"), (1, "#3f1f70")),
    lg("lilac", (0, "#dcd6f0"), (1, "#9f96c6")),
])


def svg(comment, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -100 100 100" width="600" height="600">\n'
            f'<!-- {comment} -->\n<defs>{DEFS}</defs>\n{body}\n</svg>\n')


def face(eye, brow, cx=3, cy=-79):
    """Anime 3/4 face looking right: the far eye sits close to the cheek line."""
    return f'''
<path d="M{cx-10},{cy-3} C{cx-10},{cy+6} {cx-4},{cy+11.6} {cx+2.4},{cy+12} C{cx+7.6},{cy+11.4} {cx+10.4},{cy+5} {cx+10.2},{cy-3} Z" fill="url(#skin)" {OL}/>
<path d="M{cx-10},{cy-1} C{cx-9.6},{cy+6} {cx-4},{cy+11.4} {cx+2.4},{cy+11.8} C{cx-1},{cy+9} {cx-5},{cy+5} {cx-6},{cy-1} Z" fill="#eaa67c" opacity="0.5"/>
<ellipse cx="{cx-3}" cy="{cy+5.6}" rx="2.4" ry="1.2" fill="#ff9a8a" opacity="0.45"/>
<ellipse cx="{cx+8}" cy="{cy+5.4}" rx="1.3" ry="0.9" fill="#ff9a8a" opacity="0.4"/>
<g {THIN}>
  <ellipse cx="{cx+1.2}" cy="{cy+1.4}" rx="2.4" ry="3.2" fill="#fff"/>
  <ellipse cx="{cx+1.8}" cy="{cy+1.6}" rx="1.9" ry="2.8" fill="{eye}"/>
  <ellipse cx="{cx+7.6}" cy="{cy+1.4}" rx="1.6" ry="3" fill="#fff"/>
  <ellipse cx="{cx+7.9}" cy="{cy+1.6}" rx="1.3" ry="2.6" fill="{eye}"/>
</g>
<ellipse cx="{cx+2}" cy="{cy+2}" rx="1" ry="1.5" fill="#1d2a3a"/>
<ellipse cx="{cx+8}" cy="{cy+2}" rx="0.7" ry="1.4" fill="#1d2a3a"/>
<circle cx="{cx+1.2}" cy="{cy+0.4}" r="0.75" fill="#fff"/>
<circle cx="{cx+7.4}" cy="{cy+0.4}" r="0.55" fill="#fff"/>
<path d="M{cx-1.6},{cy-0.6} C{cx},{cy-2.6} {cx+2.6},{cy-2.6} {cx+3.8},{cy-1}" fill="none" stroke="#3a2418" stroke-width="0.8" stroke-linecap="round"/>
<path d="M{cx+6},{cy-0.8} C{cx+7},{cy-2.4} {cx+8.6},{cy-2.4} {cx+9.4},{cy-1}" fill="none" stroke="#3a2418" stroke-width="0.7" stroke-linecap="round"/>
<path d="M{cx-1.4},{cy-4} L{cx+3.4},{cy-4.4} M{cx+6.2},{cy-4.4} L{cx+9.2},{cy-3.8}" fill="none" stroke="{brow}" stroke-width="0.6" stroke-linecap="round"/>
<path d="M{cx+5.4},{cy+4.6} L{cx+5.9},{cy+5.4}" fill="none" stroke="#c98a66" stroke-width="0.4" stroke-linecap="round"/>
<path d="M{cx+2.8},{cy+7.6} C{cx+4},{cy+8.8} {cx+5.8},{cy+8.8} {cx+7},{cy+7.4}" fill="none" stroke="#8a4a38" stroke-width="0.5" stroke-linecap="round"/>'''


# 头身比对齐设定图（约 3.6 头身），同时把羽饰/兜帽收进画框
HEAD_IN = '<g transform="translate(2 -65) scale(0.84) translate(-2 65)">'
HEAD_OUT = "</g>"


def leg_plate(x, a):
    """Vanguard leg: trousers, knee cop, flared greave, gold-trimmed boot."""
    return f'''
<path d="M{x-5},-42 L{x+5},-42 L{x+4.6+a*.4},-24 L{x-4.4+a*.4},-24 Z" fill="url(#pants)" {OL}/>
<path d="M{x+1.4},-41 L{x+1.8+a*.4},-26" fill="none" stroke="#5c2e1b" stroke-width="0.5"/>
<path d="M{x-5+a*.6},-22 C{x-5.4+a*.6},-25.6 {x+5.4+a*.6},-25.6 {x+5+a*.6},-22 L{x+4.2+a},-7 L{x-4.2+a},-7 Z" fill="url(#steel)" {OL}/>
<path d="M{x+1.6+a*.7},-21 L{x+1.4+a},-8.4" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.8"/>
<path d="M{x-5.6+a*.5},-24.6 C{x-4.4+a*.5},-29 {x+4.8+a*.5},-29 {x+5.8+a*.5},-24.6 C{x+4.4+a*.5},-21.8 {x-4.2+a*.5},-21.8 {x-5.6+a*.5},-24.6 Z" fill="url(#steel)" {OL}/>
<path d="M{x-4.8+a},-7.6 L{x+4.6+a},-7.6 L{x+5+a},-5 L{x+10+a},-3 L{x+10.6+a},0 L{x-5.2+a},0 Z" fill="url(#boot)" {OL}/>
<path d="M{x-4.8+a},-6.6 L{x+4.8+a},-6.6" fill="none" stroke="url(#gold)" stroke-width="1.1"/>
<path d="M{x-5+a},-1 L{x+10.4+a},-1" fill="none" stroke="#17151a" stroke-width="0.7"/>'''


def leg_soft(x, a):
    """Ranger leg: slim leggings into a tall cuffed boot."""
    return f'''
<path d="M{x-4.4},-42 L{x+4.4},-42 L{x+3.6+a},-15 L{x-3.6+a},-15 Z" fill="url(#legging)" {OL}/>
<path d="M{x+1.4},-40 L{x+1.2+a},-17" fill="none" stroke="#7a5a48" stroke-width="0.5" opacity="0.7"/>
<path d="M{x-4.2+a},-14 L{x+4.2+a},-14 L{x+4.2+a},-5 L{x+9.4+a},-3 L{x+10+a},0 L{x-4.6+a},0 Z" fill="url(#leather)" {OL}/>
<path d="M{x-5+a},-18.4 L{x+5+a},-18.4 L{x+4.8+a},-13 L{x-4.8+a},-13 Z" fill="#b8824c" {OL}/>
<path d="M{x-4.4+a},-1.2 L{x+9.8+a},-1.2" fill="none" stroke="#3e2414" stroke-width="0.8"/>'''


def vanguard():
    cape = f'''
<path d="M-9,-64 C-18,-52 -25,-28 -27,-7 C-20,-3 -10,-4 -2,-5 L8,-6 C9,-26 9,-50 8,-64 Z" fill="url(#red)" {OL}/>
<path d="M-26.6,-9.4 C-20,-5 -10,-6.4 -2,-7.4 L7.8,-8.2 L8,-6 L-2,-5 C-10,-4 -20,-3 -27,-7 Z" fill="url(#gold)" {THIN}/>
<path d="M-12,-56 C-15,-40 -18,-24 -19,-9 M-3,-58 C-5,-40 -7,-24 -8,-8" fill="none" stroke="#6b141c" stroke-width="1.4" opacity="0.75"/>'''
    body = f'''
<path d="M-9,-46 L10,-46 L12,-36 L-11,-36 Z" fill="url(#pants)" {OL}/>
<path d="M-10.6,-44 L-3,-44 L-3.6,-36.4 L-11.6,-37.4 Z M1,-44 L10,-44 L11.4,-37.4 L1.4,-36.4 Z" fill="url(#steel)" {OL}/>
<path d="M-15,-61 C-15.6,-66.4 -7,-68 -4,-65 L-4.6,-58 C-8,-56.4 -13,-57 -15,-61 Z" fill="url(#steelD)" {OL}/>
<path d="M-12,-64 C-7,-67 8,-67 12.4,-64 C13.4,-58 12,-51 10,-46.4 L-9,-46.4 C-11.4,-51 -13,-58 -12,-64 Z" fill="url(#steel)" {OL}/>
<path d="M4.6,-64 C6,-58 6,-52 5,-47" fill="none" stroke="#fff" stroke-width="1" opacity="0.85"/>
<path d="M-7,-64 C-8.6,-58 -8,-52 -6.6,-47" fill="none" stroke="#7d8390" stroke-width="1"/>
<path d="M-6,-68 C-2,-65.6 5,-65.6 8,-68 L9,-64.6 C4,-62 -3,-62 -7,-64.6 Z" fill="#3a2a2a" {OL}/>
<path d="M-7.6,-64.6 C-3,-61.6 5,-61.6 9.6,-64.6" fill="none" stroke="url(#gold)" stroke-width="1.3"/>
<path d="M-10,-47.6 L11,-47.6 L11.4,-43.8 L-10.4,-43.8 Z" fill="url(#leather)" {OL}/>
<rect x="1.4" y="-48.4" width="5.6" height="5.2" rx="0.8" fill="url(#gold)" {THIN}/>
<rect x="3" y="-47" width="2.4" height="2.4" fill="#7a4f1c"/>
{HEAD_IN}
<path d="M-6,-97 C-13,-103 -22,-98 -27,-85 C-22,-89 -18,-90 -15,-88 C-19,-86 -21,-83 -22,-79 C-16,-85 -9,-88 -3,-92 Z" fill="url(#red)" {OL}/>
<path d="M-8,-95 C-14,-97 -20,-92 -23,-86" fill="none" stroke="#e8626a" stroke-width="0.7" opacity="0.8"/>
<path d="M-9,-85 C-12,-78 -11,-72 -8,-68 L-4,-72 L-2,-84 Z" fill="url(#blond)" {OL}/>
{face("#3f8fe0", "#c78a2e")}
<path d="M-8.6,-85 C-10,-78 -8.6,-74 -7,-71.6 L-6,-76 L-4.4,-73 L-4,-79 L-1.4,-76 L-0.6,-80.4 L2,-77.4 L3,-81 L6,-78 L7,-81 L9.6,-78 L12.6,-79 L13.4,-85 Z" fill="url(#blond)" {OL}/>
<path d="M-11.6,-84 C-13,-100 14,-103 15.6,-84 C8,-87 -4,-87 -11.6,-84 Z" fill="url(#steel)" {OL}/>
<path d="M4,-97.6 C8,-95.6 11,-92 12,-87" fill="none" stroke="#fff" stroke-width="1.1" opacity="0.85"/>
<path d="M-1,-98.4 C-3,-94 -3.6,-90 -3.2,-86.6" fill="none" stroke="#7d8390" stroke-width="0.8"/>
<path d="M-12.4,-86 C-4,-90 8,-90 16.4,-86 L16,-82.4 C8,-85.6 -4,-85.6 -12,-82.4 Z" fill="url(#gold)" {OL}/>
<circle cx="-9.6" cy="-83.4" r="2.8" fill="url(#gold)" {OL}/>
{HEAD_OUT}'''
    top = f'''
<path d="M2.6,-62 C2,-68.6 13,-70.2 17.6,-65 C19,-61.6 18.4,-58.6 16.4,-56.6 C12,-55 5,-56.6 2.6,-62 Z" fill="url(#steel)" {OL}/>
<path d="M3.4,-59.6 C7,-56.4 13,-56 17,-58" fill="none" stroke="url(#gold)" stroke-width="1.2"/>
<path d="M8,-67 C12,-67.4 15.4,-65.4 16.6,-62" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.85"/>'''
    return {"cape": cape, "legb": leg_plate(-5, -2), "legf": leg_plate(5, 2), "body": body, "top": top}


def ranger():
    cape = f'''
<path d="M-10,-66 C-18,-54 -25,-34 -28,-14 C-22,-9 -12,-10 -4,-12 L9,-13 C10,-30 10,-50 8,-66 Z" fill="url(#greenD)" {OL}/>
<path d="M-27,-16.4 C-21,-11.8 -12,-12.4 -4,-14.4 L9,-15.4" fill="none" stroke="#c9b05a" stroke-width="0.6" stroke-dasharray="1.4 0.8"/>
<path d="M-13,-58 C-16,-44 -18,-30 -20,-15 M-3,-60 C-5,-44 -6,-30 -7,-15" fill="none" stroke="#163220" stroke-width="1.3" opacity="0.7"/>'''
    body = f'''
<path d="M-17,-74 L-9,-71 L-11,-50 L-20,-53 Z" fill="url(#leather)" {OL}/>
<path d="M-11,-71 L-9,-71 L-11,-50 L-13,-51 Z" fill="#6a4023" opacity="0.8"/>
<g {THIN}><path d="M-16,-74 L-19,-82 L-14,-79 Z" fill="#f4efe4"/><path d="M-13,-73 L-14,-82 L-10,-77 Z" fill="#e6dfd0"/><path d="M-15,-73 L-16,-76 L-13,-75 Z" fill="#8a6a44"/></g>
<path d="M-10,-63 C-6,-66 7,-66 11,-63 L12,-46 L13,-30 C8,-27 3,-28 2,-30 L1,-32 L-1,-30 C-4,-28 -9,-28 -12,-30 L-10,-46 Z" fill="url(#tunic)" {OL}/>
<path d="M-11.6,-31.6 C-9,-29.6 -4,-29.8 -1,-31.8 M1.8,-31.8 C4,-29.6 9,-29.4 12.6,-31.8" fill="none" stroke="#d9c76a" stroke-width="0.8"/>
<path d="M1,-46 L1.4,-31" fill="none" stroke="#2c5a33" stroke-width="0.7"/>
<path d="M-8,-65 L9,-48" fill="none" stroke="#6a4023" stroke-width="2.2"/><path d="M-8,-65 L9,-48" fill="none" stroke="#a9713f" stroke-width="1.2"/>
<path d="M-10.8,-47.6 L12,-47.6 L12.4,-44 L-11.2,-44 Z" fill="url(#leather)" {OL}/>
<rect x="1" y="-48.2" width="5" height="4.8" rx="0.6" fill="url(#gold)" {THIN}/>
<rect x="2.4" y="-47" width="2.2" height="2.4" fill="#6a4023"/>
<path d="M7,-44.6 L13,-44.6 L12.6,-38.6 L7.4,-38.6 Z" fill="url(#leather)" {OL}/>
<path d="M-16,-61 C-16,-66 -8,-68 -5,-65 L-5.6,-58 C-9,-56.4 -14,-57 -16,-61 Z" fill="url(#leather)" {OL}/>
{HEAD_IN}
<path d="M-15,-74 C-19,-88 -12,-101 3,-100 C16,-99 21,-87 17,-72 C15,-66 8,-63 2,-63 C-6,-63 -13,-67 -15,-74 Z" fill="url(#green)" {OL}/>
<path d="M-8,-90 C-11,-82 -10,-74 -6,-70 L-3,-74 L-1,-84 Z" fill="url(#auburn)" {OL}/>
{face("#3f9a5a", "#8a4522")}
<path d="M-8,-85 C-9,-80 -8,-75 -6,-71.6 L-5,-76 L-3,-73 L-3,-79 L0,-76 L1,-81 L4,-78 L6,-82 L9,-79 L11,-81 L13,-77 L14,-85 C8,-92 -3,-92 -8,-85 Z" fill="url(#auburn)" {OL}/>
<path d="M-10,-78 C-11,-92 2,-97 9,-94 C15,-92 18,-84 15.6,-74 C16,-82 12,-90 4,-91 C-4,-92 -9,-87 -10,-78 Z" fill="url(#greenD)" {OL}/>
<path d="M-9.4,-79 C-8,-88 -2,-92 4,-91.6 C11,-91 15.6,-84 15.2,-76" fill="none" stroke="#d9c76a" stroke-width="0.5" stroke-dasharray="1.2 0.7"/>
{HEAD_OUT}
<circle cx="3" cy="-64.4" r="1.7" fill="url(#gold)" {THIN}/>'''
    top = f'''
<path d="M2.6,-61 C2,-67.6 12,-69 16.6,-64 C18,-60.6 17.4,-58 15.6,-56 C11,-54.6 5,-56 2.6,-61 Z" fill="url(#leather)" {OL}/>
<path d="M3.6,-59.4 C7,-56.6 12,-56.2 16,-58" fill="none" stroke="#e6c98a" stroke-width="0.5" stroke-dasharray="1.2 0.7"/>'''
    return {"cape": cape, "legb": leg_soft(-4.6, -1.6), "legf": leg_soft(4.6, 1.6), "body": body, "top": top}


def mage():
    body = f'''
<path d="M-7,-3 L-7,0 L-1,0 L-1,-3 Z M3,-3 L3,0 L12,0 L11,-3 Z" fill="url(#leather)" {OL}/>
<path d="M-10,-62 L11,-62 C14,-44 20,-22 22,-5 C14,-1.6 -13,-1.6 -21,-5 C-18,-22 -13,-44 -10,-62 Z" fill="url(#purple)" {OL}/>
<path d="M-21,-5 C-13,-1.6 14,-1.6 22,-5 L21.4,-9 C13,-5.6 -12,-5.6 -20.4,-9 Z" fill="url(#gold)" {THIN}/>
<path d="M-6,-44 C-8,-30 -11,-18 -12,-6.4 M1,-44 L1,-5.4 M7,-44 C9,-30 12,-18 13,-6.4" fill="none" stroke="#45207a" stroke-width="1.2" opacity="0.8"/>
<path d="M-10.8,-49 L12,-49 L12.6,-45 L-11.6,-45 Z" fill="url(#leather)" {OL}/>
<path d="M-17,-58 C-12,-66 13,-66 18,-58 C13,-52.6 -12,-52.6 -17,-58 Z" fill="url(#purpleD)" {OL}/>
<path d="M-16.4,-58.4 C-11,-53.6 12,-53.6 17.4,-58.4" fill="none" stroke="url(#gold)" stroke-width="1.2"/>
{HEAD_IN}
<path d="M-14,-76 C-18,-90 -11,-101 3,-100 C16,-99 20,-87 16,-73 C14,-67 8,-63 2,-63 C-6,-63 -12,-69 -14,-76 Z" fill="url(#purple)" {OL}/>
<path d="M-8,-88 C-11,-80 -10,-73 -6,-69 L-3,-73 L-1,-84 Z" fill="url(#lilac)" {OL}/>
{face("#3f8fe0", "#8a82b0")}
<path d="M-8,-85 C-9,-80 -8,-75 -6,-71 L-5,-76 L-3,-73 L-3,-79 L0,-76 L1,-81 L4,-78 L6,-82 L9,-79 L11,-81 L13,-77 L14,-85 C8,-92 -3,-92 -8,-85 Z" fill="url(#lilac)" {OL}/>
<path d="M-10,-78 C-11,-92 2,-97 9,-94 C15,-92 18,-84 15.6,-74 C16,-82 12,-90 4,-91 C-4,-92 -9,-87 -10,-78 Z" fill="url(#purpleD)" {OL}/>
{HEAD_OUT}
<path d="M-4,-66 C-1,-63 6,-63 9,-66" fill="none" stroke="url(#gold)" stroke-width="0.8"/>
<path d="M2.4,-64 L4.6,-61 L2.4,-58 L0.2,-61 Z" fill="#35c0d0" {THIN}/>
'''
    return {"body": body}


for hid, fn in (("vanguard", vanguard), ("ranger", ranger), ("mage", mage)):
    for part, content in fn().items():
        path = os.path.join(HERE, f"hero_{hid}_{part}.svg")
        with open(path, "w", encoding="utf8", newline="\n") as f:
            f.write(svg(f"{hid} / {part}: generated by gen_heroes.py", content))
print(sorted(n for n in os.listdir(HERE) if n.endswith(".svg")))
