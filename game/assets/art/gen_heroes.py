"""Generate per-bone hero art for the skeletal rig (js/rig.js).
Every part is authored in its own bone space: the joint it hangs from is (0,0) and
limbs extend along +y. Run: python gen_heroes.py -> hero_<id>_<part>.svg."""
import glob
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OL = 'stroke="#3a2418" stroke-width="0.6" stroke-linejoin="round" stroke-linecap="round"'
THIN = 'stroke="#3a2418" stroke-width="0.35" stroke-linejoin="round" stroke-linecap="round"'


def lg(i, *stops, x2=0, y2=1):
    s = "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{i}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


DEFS = "".join([
    lg("steel", (0, "#6b7280"), (.3, "#aab1bb"), (.58, "#e4e8ed"), (.78, "#a4abb5"), (1, "#5a606c"), x2=1, y2=.15),
    lg("steelV", (0, "#d5d9e0"), (.5, "#979ea9"), (1, "#565c68")),
    lg("gold", (0, "#ffe08a"), (.55, "#e0a92e"), (1, "#a8741c")),
    lg("skin", (0, "#ffe2c4"), (1, "#f2b98f")),
    lg("skinL", (0, "#d99a72"), (.5, "#f6c9a4"), (1, "#ffe2c4"), x2=1, y2=0),
    lg("red", (0, "#c5333a"), (1, "#7e1a22")),
    lg("redL", (0, "#7e1a22"), (.55, "#c5333a"), (1, "#a4262e"), x2=1, y2=0),
    lg("pants", (0, "#5c2e1b"), (.55, "#94522f"), (1, "#7a4226"), x2=1, y2=0),
    lg("boot", (0, "#5e5a63"), (1, "#2c2a30")),
    lg("blond", (0, "#ffe08c"), (1, "#e0a23a")),
    lg("green", (0, "#4f8a4a"), (1, "#2c5a33")),
    lg("greenD", (0, "#336238"), (1, "#1c3f25")),
    lg("tunic", (0, "#3c7240"), (.55, "#62a254"), (1, "#458246"), x2=1, y2=.2),
    lg("tunicV", (0, "#5c9a4e"), (1, "#356c38")),
    lg("leather", (0, "#a9713f"), (1, "#6a4023")),
    lg("leatherL", (0, "#6a4023"), (.55, "#b07a46"), (1, "#8a5a30"), x2=1, y2=0),
    lg("legging", (0, "#3a281f"), (.55, "#664a3a"), (1, "#4a3428"), x2=1, y2=0),
    lg("auburn", (0, "#c9743a"), (1, "#8a4522")),
    lg("purple", (0, "#8a48c8"), (1, "#572a94")),
    lg("purpleL", (0, "#57298f"), (.55, "#9152cf"), (1, "#6f38ab"), x2=1, y2=.2),
    lg("purpleD", (0, "#6a35a6"), (1, "#3f1f70")),
    lg("lilac", (0, "#dcd6f0"), (1, "#9f96c6")),
])


def svg(comment, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -50 80 90" width="800" height="900">\n'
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


def head(inner):
    """Head art was composed around neck point (2,-65); the rig wants the neck at the origin."""
    return f'<g transform="scale(0.74) translate(-2 65)">{inner}</g>'


NECK = '<path d="M-2.6,-3 L3,-3 L3.6,2 L-2.8,2 Z" fill="#e0a57e" {OL}/>'.replace("{OL}", OL)
SHEEN = '<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" opacity="0.75" stroke-linecap="round"/>'


def vanguard():
    return {
        "head": NECK + head(f'''
<path d="M-9,-85 C-12,-78 -11,-72 -8,-68 L-4,-72 L-2,-84 Z" fill="url(#blond)" {OL}/>
{face("#3f8fe0", "#c78a2e")}
<path d="M-8.6,-85 C-10,-78 -8.6,-74 -7,-71.6 L-6,-76 L-4.4,-73 L-4,-79 L-1.4,-76 L-0.6,-80.4 L2,-77.4 L3,-81 L6,-78 L7,-81 L9.6,-78 L12.6,-79 L13.4,-85 Z" fill="url(#blond)" {OL}/>
<path d="M-11.6,-84 C-13,-100 14,-103 15.6,-84 C8,-87 -4,-87 -11.6,-84 Z" fill="url(#steelV)" {OL}/>
<path d="M4,-97.6 C8,-95.6 11,-92 12,-87" fill="none" stroke="#fff" stroke-width="1.1" opacity="0.85"/>
<path d="M-12.4,-86 C-4,-90 8,-90 16.4,-86 L16,-82.4 C8,-85.6 -4,-85.6 -12,-82.4 Z" fill="url(#gold)" {OL}/>
<circle cx="-9.6" cy="-83.4" r="2.8" fill="url(#gold)" {OL}/>'''),
        "torso": f'''
<path d="M-7.6,0 C-10,-5 -13,-13 -12.4,-20 C-9,-25 8.6,-25 13,-20.4 C14.4,-13 11.4,-5 8.4,0 Z" fill="url(#steel)" {OL}/>
<path d="M3.2,-23 C5,-16 5,-7 4,-1" fill="none" stroke="#6b7280" stroke-width="0.6"/>
{SHEEN.format(d="M6.4,-22 C8,-15 7.8,-8 6.4,-2", w=1)}
<path d="M-8.4,-3.4 C-3,-2 4,-2 9.4,-3.6 M-9.4,-6.4 C-3,-5 5,-5 10.4,-6.6" fill="none" stroke="#565c68" stroke-width="0.5"/>
<path d="M-6,-25.6 C-2,-23.4 5,-23.4 8,-25.6 L9,-22.4 C4,-20 -3,-20 -7,-22.4 Z" fill="#3a2a2a" {OL}/>
<path d="M-7.6,-22.4 C-3,-19.6 5,-19.6 9.6,-22.4" fill="none" stroke="url(#gold)" stroke-width="1.2"/>
<path d="M3.2,-17.6 L5.2,-14.6 L3.2,-11.6 L1.2,-14.6 Z" fill="url(#gold)" {THIN}/>''',
        "pelvis": f'''
<path d="M-8.6,-7 L9.4,-7 L10.8,3 L7,8 L3,4.6 L-1,8 L-5,4.6 L-9.6,7 L-10,3 Z" fill="url(#red)" {OL}/>
<path d="M-9.4,-3.4 L-3.4,-3.4 L-4.4,4.6 L-10.6,3.6 Z M2.4,-3.4 L10.2,-3.4 L11.4,3.6 L3,4.6 Z" fill="url(#steelV)" {OL}/>
<path d="M-9.2,-7.2 L10,-7.2 L10.4,-3.2 L-9.6,-3.2 Z" fill="url(#leather)" {OL}/>
<rect x="1" y="-8" width="5.6" height="5.2" rx="0.8" fill="url(#gold)" {THIN}/>
<rect x="2.6" y="-6.6" width="2.4" height="2.4" fill="#7a4f1c"/>''',
        "thigh": f'''
<path d="M-5.4,-1.5 C-6.2,5 -5.2,13 -3.8,20 L3.8,20 C5.2,13 6,5 5.2,-1.5 Z" fill="url(#pants)" {OL}/>
<path d="M-0.6,0.5 L5.6,0.5 C5.8,7 5,13 3.8,17.4 L0,17.4 C-1,12 -1,6 -0.6,0.5 Z" fill="url(#steel)" {OL}/>''',
        "shin": f'''
<path d="M-4.2,0.5 C-5.8,5 -5,12 -3.2,18.6 L3,18.6 C3.8,12 4.4,5 4,0.5 Z" fill="url(#steel)" {OL}/>
{SHEEN.format(d="M1.8,4 C2.4,9 2.2,13 1.6,16.6", w=.8)}
<path d="M-4.8,-2.4 C-3.2,-6.4 4.2,-6.4 6,-2 C6.4,1.8 3.2,4.6 0.2,4.4 C-3,4.2 -5,1.2 -4.8,-2.4 Z" fill="url(#steelV)" {OL}/>
<circle cx="1" cy="-1" r="0.9" fill="url(#gold)" {THIN}/>''',
        "foot": f'''
<path d="M-3.8,-2.6 L3.6,-2.6 L4.4,0.2 L10.2,1.4 L11.4,3.8 L-4.4,3.8 Z" fill="url(#boot)" {OL}/>
<path d="M-3.8,-1.4 L3.9,-1.4" fill="none" stroke="url(#gold)" stroke-width="1"/>
<path d="M-4.2,3 L11,3" fill="none" stroke="#17151a" stroke-width="0.6"/>''',
        "upper": f'''<path d="M-4,-1 C-4.6,4 -3.8,9 -3,13 L3,13 C3.8,9 4.6,4 4,-1 Z" fill="url(#redL)" {OL}/>''',
        "fore": f'''
<path d="M-3.2,-0.6 C-3.8,4 -3.2,8 -2.4,11.2 L2.4,11.2 C3.2,8 3.8,4 3.2,-0.6 Z" fill="url(#steel)" {OL}/>
<circle cx="0" cy="-0.4" r="3.2" fill="url(#steelV)" {OL}/>
<path d="M-2.6,9.6 L2.6,9.6" fill="none" stroke="url(#gold)" stroke-width="0.9"/>''',
        "hand": f'''<path d="M-2.6,-1 C-3.2,2 -2.4,4.6 0,4.8 C2.4,4.8 3.2,2 2.6,-1 Z" fill="url(#steelV)" {OL}/>''',
        "pauld": f'''<g transform="scale(.72) translate(2 0)">
<path d="M-6.4,2.4 C-8.4,-5 3.6,-9 8.8,-3.4 C10.4,0.4 9.4,3.8 7.2,5.4 C2,6.8 -4,6 -6.4,2.4 Z" fill="url(#steelV)" {OL}/>
<path d="M-5.6,3.4 C-2,6 3,6.4 8,4.6" fill="none" stroke="url(#gold)" stroke-width="1.1"/>
<path d="M-1,-4.6 C3,-5.4 6.4,-3.4 7.8,-0.4" fill="none" stroke="#fff" stroke-width="0.8" opacity="0.8"/></g>''',
    }


def ranger():
    hood = f'''
<path d="M-15,-74 C-19,-88 -12,-101 3,-100 C16,-99 21,-87 17,-72 C15,-66 8,-63 2,-63 C-6,-63 -13,-67 -15,-74 Z" fill="url(#green)" {OL}/>
<path d="M-8,-90 C-11,-82 -10,-74 -6,-70 L-3,-74 L-1,-84 Z" fill="url(#auburn)" {OL}/>
{face("#3f9a5a", "#8a4522")}
<path d="M-8,-85 C-9,-80 -8,-75 -6,-71.6 L-5,-76 L-3,-73 L-3,-79 L0,-76 L1,-81 L4,-78 L6,-82 L9,-79 L11,-81 L13,-77 L14,-85 C8,-92 -3,-92 -8,-85 Z" fill="url(#auburn)" {OL}/>
<path d="M-10,-78 C-11,-92 2,-97 9,-94 C15,-92 18,-84 15.6,-74 C16,-82 12,-90 4,-91 C-4,-92 -9,-87 -10,-78 Z" fill="url(#greenD)" {OL}/>
<path d="M-9.4,-79 C-8,-88 -2,-92 4,-91.6 C11,-91 15.6,-84 15.2,-76" fill="none" stroke="#d9c76a" stroke-width="0.5" stroke-dasharray="1.2 0.7"/>'''
    return {
        "head": NECK + head(hood),
        "back": f'''
<path d="M-15,-33 L-7,-30 L-10,-7 L-18,-10 Z" fill="url(#leather)" {OL}/>
<g {THIN}><path d="M-14,-33 L-17,-41 L-12,-38 Z" fill="#f4efe4"/><path d="M-11,-32 L-12,-41 L-8,-36 Z" fill="#e6dfd0"/></g>''',
        "torso": f'''
<path d="M-7.4,0 C-9.4,-6 -11.4,-14 -10.8,-20 C-7,-24.6 7,-24.6 11.4,-20 C12.4,-13 10.4,-6 8.2,0 Z" fill="url(#tunic)" {OL}/>
<path d="M0.6,-21 L1,-1" fill="none" stroke="#2c5a33" stroke-width="0.6"/>
<path d="M-8,-21 L9,-3" fill="none" stroke="#6a4023" stroke-width="2.2"/><path d="M-8,-21 L9,-3" fill="none" stroke="#a9713f" stroke-width="1.2"/>
<circle cx="2.6" cy="-22.4" r="1.7" fill="url(#gold)" {THIN}/>''',
        "pelvis": f'''
<path d="M-8.4,-7 L9.2,-7 L11,9 C7,11 3,10.4 1.6,8.6 L0.6,7 L-0.6,8.6 C-3,10.4 -8,11 -10.8,9 Z" fill="url(#tunicV)" {OL}/>
<path d="M-10.4,7.6 C-8,9.6 -3,9.2 -0.6,7.2 M1.6,7.2 C4,9.4 8,9.4 10.6,7.6" fill="none" stroke="#d9c76a" stroke-width="0.7"/>
<path d="M-9.2,-7.2 L10,-7.2 L10.4,-3.6 L-9.6,-3.6 Z" fill="url(#leather)" {OL}/>
<rect x="1" y="-7.8" width="5" height="4.8" rx="0.6" fill="url(#gold)" {THIN}/>
<path d="M6.4,-4 L11.6,-4 L11.2,2 L6.8,2 Z" fill="url(#leather)" {OL}/>''',
        "thigh": f'''<path d="M-4.8,-1.5 C-5.6,5 -4.8,13 -3.4,20 L3.4,20 C4.8,13 5.4,5 4.6,-1.5 Z" fill="url(#legging)" {OL}/>''',
        "shin": f'''
<path d="M-3.8,-1 C-5,4 -4.4,6 -3.8,8 L3.8,8 C4.4,6 4.6,4 3.6,-1 Z" fill="url(#legging)" {OL}/>
<path d="M-4.2,7 L4,7 L3.6,18.8 L-3.6,18.8 Z" fill="url(#leatherL)" {OL}/>
<path d="M-5,4.4 L5,4.4 L4.8,9.4 L-4.8,9.4 Z" fill="#b8824c" {OL}/>''',
        "foot": f'''
<path d="M-3.6,-2.6 L3.6,-2.6 L4.2,0.4 L9.8,1.6 L10.6,3.8 L-4,3.8 Z" fill="url(#leather)" {OL}/>
<path d="M-3.8,3 L10.2,3" fill="none" stroke="#3e2414" stroke-width="0.7"/>''',
        "upper": f'''
<path d="M-3.4,-1 C-3.8,3 -3.4,9 -2.6,13 L2.6,13 C3.4,9 3.8,3 3.4,-1 Z" fill="url(#skinL)" {OL}/>
<path d="M-3.8,-1.4 C-4.2,2 -4,5 -3.6,7.4 L3.6,7.4 C4,5 4.2,2 3.8,-1.4 Z" fill="url(#tunic)" {OL}/>''',
        "fore": f'''
<path d="M-2.8,-0.6 C-3.2,3 -2.8,8 -2.2,11 L2.2,11 C2.8,8 3.2,3 2.8,-0.6 Z" fill="url(#skinL)" {OL}/>
<path d="M-3.2,3 L3.2,3 L2.8,10 L-2.8,10 Z" fill="url(#leatherL)" {OL}/>''',
        "hand": f'''<path d="M-2.4,-1 C-3,2 -2.2,4.4 0,4.6 C2.2,4.6 3,2 2.4,-1 Z" fill="url(#skin)" {OL}/>''',
        "pauld": f'''<g transform="scale(.7) translate(2 0)">
<path d="M-6,2.2 C-7.6,-4.6 3,-8 8,-3 C9.4,0.4 8.6,3.2 6.8,4.8 C2,6 -3.6,5.4 -6,2.2 Z" fill="url(#leather)" {OL}/>
<path d="M-5,3 C-2,5.2 3,5.6 7.4,4" fill="none" stroke="#e6c98a" stroke-width="0.5" stroke-dasharray="1.2 0.7"/></g>''',
    }


def mage():
    hood = f'''
<path d="M-14,-76 C-18,-90 -11,-101 3,-100 C16,-99 20,-87 16,-73 C14,-67 8,-63 2,-63 C-6,-63 -12,-69 -14,-76 Z" fill="url(#purple)" {OL}/>
<path d="M-8,-88 C-11,-80 -10,-73 -6,-69 L-3,-73 L-1,-84 Z" fill="url(#lilac)" {OL}/>
{face("#3f8fe0", "#8a82b0")}
<path d="M-8,-85 C-9,-80 -8,-75 -6,-71 L-5,-76 L-3,-73 L-3,-79 L0,-76 L1,-81 L4,-78 L6,-82 L9,-79 L11,-81 L13,-77 L14,-85 C8,-92 -3,-92 -8,-85 Z" fill="url(#lilac)" {OL}/>
<path d="M-10,-78 C-11,-92 2,-97 9,-94 C15,-92 18,-84 15.6,-74 C16,-82 12,-90 4,-91 C-4,-92 -9,-87 -10,-78 Z" fill="url(#purpleD)" {OL}/>'''
    return {
        "head": NECK + head(hood),
        "torso": f'''
<path d="M-7.6,0 C-9.6,-6 -10.8,-14 -10,-20 C-7,-24 7,-24 11,-20 C11.6,-14 10.4,-6 8.4,0 Z" fill="url(#purpleL)" {OL}/>
<path d="M-15,-15 C-11,-24 12,-24 16,-15 C11,-10 -10,-10 -15,-15 Z" fill="url(#purpleD)" {OL}/>
<path d="M-14.4,-15.2 C-10,-10.8 11,-10.8 15.4,-15.2" fill="none" stroke="url(#gold)" stroke-width="1.1"/>
<path d="M-4,-23 C-1,-20.4 6,-20.4 9,-23" fill="none" stroke="url(#gold)" stroke-width="0.7"/>
<path d="M2.4,-21.4 L4.4,-18.6 L2.4,-15.8 L0.4,-18.6 Z" fill="#35c0d0" {THIN}/>''',
        "pelvis": f'''<path d="M-9.4,-7.2 L10,-7.2 L10.4,-3.2 L-9.8,-3.2 Z" fill="url(#leather)" {OL}/>''',
        "foot": f'''<path d="M-3,-1 L3.4,-1 L9,1.8 L9.6,3.8 L-3.4,3.8 Z" fill="url(#leather)" {OL}/>''',
        "upper": f'''<path d="M-4.2,-1 C-5,4 -4.6,9 -4,12.4 C-3,15.4 3,15.4 4,12.4 C4.6,9 5,4 4.2,-1 C3,-3.4 -3,-3.4 -4.2,-1 Z" fill="url(#purpleL)" {OL}/>''',
        "fore": f'''
<path d="M-3.8,-0.6 C-3,-3.2 3,-3.2 3.8,-0.6 C4.4,4 5.2,8 5.4,11.4 L-6,11.4 C-5.8,8 -4.8,4 -3.8,-0.6 Z" fill="url(#purpleL)" {OL}/>
<path d="M-6.2,9.4 L5.6,9.4 L5.6,11.8 L-6.2,11.8 Z" fill="url(#gold)" {THIN}/>''',
        "hand": f'''<path d="M-2.2,-1 C-2.8,2 -2,4.2 0,4.4 C2,4.4 2.8,2 2.2,-1 Z" fill="url(#skin)" {OL}/>''',
    }


if __name__ == "__main__":
    for old in glob.glob(os.path.join(HERE, "hero_*.svg")):
        os.remove(old)
    for hid, fn in (("vanguard", vanguard), ("ranger", ranger), ("mage", mage)):
        for part, content in fn().items():
            with open(os.path.join(HERE, f"hero_{hid}_{part}.svg"), "w", encoding="utf8", newline="\n") as f:
                f.write(svg(f"{hid} / {part}: generated by gen_heroes.py", content))
    print(len(glob.glob(os.path.join(HERE, "hero_*.svg"))), "hero parts")
