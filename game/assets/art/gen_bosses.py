"""Boss art. Same conventions as gen_monsters.py: local units, feet at y=0, facing RIGHT.
Writes <id>_body.svg beside this file."""
import math
import os
import random

from gen_monsters import INK, clipped, cut, doc, fur, mix, tufts
from gen_monsters2 import eye, glowdef, grad, rim, shade, vein

OUT = os.path.dirname(os.path.abspath(__file__))


def facets(rng, box, n, hi, lo, size=6):
    """Random shards: reads as chipped rock once clipped to a silhouette."""
    x0, y0, x1, y1 = box
    out = []
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        s = size * rng.uniform(.5, 1.3)
        pts = " ".join(f"{x + math.cos(a) * s * rng.uniform(.5, 1):.1f},{y + math.sin(a) * s * rng.uniform(.5, 1):.1f}"
                       for a in (rng.uniform(0, 2), rng.uniform(2, 4), rng.uniform(4, 6.2)))
        t = min(1, max(0, (y - y0) / (y1 - y0)))
        col = mix(mix(hi, lo, t), rng.choice([hi, lo, "#0c0808"]), .45)
        out.append(f'<polygon points="{pts}" fill="{col}" opacity="{rng.uniform(.35, .8):.2f}"/>')
    return "".join(out)


def spike(x, y, h, w, ang, fill):
    return (f'<path d="M{x - w},{y} L{x},{y - h} L{x + w},{y} Z" transform="rotate({ang} {x} {y})" '
            f'fill="{fill}" stroke="#120a0c" stroke-width="0.4" stroke-linejoin="round"/>')


def ashlord():
    rng = random.Random(211)
    hi, lo, hot = "#7a5a52", "#1c100e", "#ff8a3d"
    parts = [
        ("l1", "M-18,-30 L-5,-30 L-4,-6 L1,0 L-22,0 L-19,-6 Z", True),
        ("l2", "M4,-30 L18,-30 L19,-6 L26,0 L2,0 L5,-6 Z", False),
        ("ab", "M-26,-76 L-42,-70 L-48,-46 L-42,-32 L-49,-20 L-42,-4 L-24,-6 L-20,-24 L-27,-38 L-22,-64 Z", True),
        ("t", "M-28,-74 L-12,-84 L14,-84 L32,-74 L27,-50 L18,-28 L-16,-28 L-24,-50 Z", False),
        ("h", "M-7,-92 L8,-94 L14,-85 L12,-78 L-5,-77 L-10,-84 Z", False),
        ("af", "M22,-82 L40,-76 L47,-52 L42,-36 L49,-22 L43,-4 L24,-6 L20,-24 L28,-38 L23,-66 Z", False),
    ]
    p = []
    for x, y, h, w, a in ((-34, -76, 15, 4, -28), (-25, -82, 18, 4, -14), (26, -82, 18, 4, 14), (36, -76, 15, 4, 28),
                          (-46, -60, 11, 3, -52), (46, -60, 11, 3, 52)):
        p.append(spike(x, y, h, w, a, "url(#obs)"))
    p.append(f'<g filter="url(#rough)" {INK}>')
    for k, d, dark in parts:
        p.append(cut({"l1": "legF", "l2": "legN", "ab": "armF", "t": "body", "h": "head", "af": "armN"}[k]))
        p.append(f'<path d="{d}" fill="{mix(hi, lo, .72) if dark else "url(#coat)"}"/>')
        p.append(clipped("c" + k, d, facets(rng, (-50, -96, 50, 0), 150 if k == "t" else 70, hi, lo, 7)))
        if k == "af":
            p.append(vein("M34,-62 L38,-46 L43,-34", hot, 1) + vein("M38,-22 L36,-10", hot, 1))
        if k == "ab":
            p.append(vein("M-30,-62 L-34,-46 L-39,-34", hot, 1) + vein("M-38,-22 L-36,-10", hot, 1))
    p.append("</g>")
    p.append(cut("core"))
    p.append('<circle cx="3" cy="-58" r="24" fill="url(#core)"/>')
    p.append('<path d="M-6,-68 L10,-69 L16,-58 L9,-46 L-5,-46 L-11,-57 Z" fill="#2a0d08" stroke="#120a0c" stroke-width="0.6"/>')
    p.append('<path d="M-1,-63 L7,-64 L11,-57 L6,-50 L-2,-50 L-6,-57 Z" fill="url(#heart)"/>')
    for d in ("M-11,-57 L-20,-62 L-26,-72", "M-6,-68 L-10,-80", "M10,-69 L14,-82", "M16,-58 L26,-62 L30,-72",
              "M9,-46 L14,-30", "M-5,-46 L-11,-30"):
        p.append(vein(d, hot, 1))
    p.append(cut("face"))
    for i, (x, h) in enumerate(((-11, 11), (-5, 15), (2, 18), (9, 15), (15, 11))):
        y = -92 + abs(i - 2) * .6
        p.append(f'<path d="M{x - 4},{y} C{x - 4},{y - h * .5} {x - 1},{y - h * .7} {x},{y - h} '
                 f'C{x + 2},{y - h * .6} {x + 4},{y - h * .4} {x + 4},{y} Z" fill="url(#flame)" stroke="#6b1e08" stroke-width="0.35"/>')
    p.append('<path d="M-11,-93 L15,-94 L14,-89 L-10,-88 Z" fill="url(#gold)" stroke="#120a0c" stroke-width="0.4"/>')
    p.append('<path d="M-1,-84.6 L11,-84" stroke="#0b0606" stroke-width="3.8" stroke-linecap="round"/>')
    p.append(eye(1.6, -84.4, 1.4, "#ffd98a") + eye(9, -84, 1.3, "#ffd98a"))
    p.append(cut("motes"))
    for _ in range(34):
        x, y = rng.uniform(-48, 48), rng.uniform(-100, -18)
        p.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rng.uniform(.2, .6):.2f}" fill="{rng.choice(["#ffd27a", "#ff8a3d"])}"/>')
    p.append(rim("M-28,-74 L-12,-84 L14,-84", "#ffc896", .7, .75))
    defs = (grad("coat", "#6a4c44", "#2a1715") + grad("obs", "#4a3a3a", "#120c0c") + grad("gold", "#ffd27a", "#8a5a1c")
            + grad("flame", "#fff0b0", "#ff4a12", "#ffa63a") + glowdef("#ff8a3d")
            + '<radialGradient id="core"><stop offset="0" stop-color="#ffa64a" stop-opacity=".75"/>'
              '<stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>'
              '<radialGradient id="heart"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffb04a"/>'
              '<stop offset="1" stop-color="#ff5a1a"/></radialGradient>')
    return doc("灰烬领主 · 手绘立绘", defs, "\n".join(p))


def forestking():
    rng = random.Random(223)

    def moss(x, y, r):
        blob = "".join(f'<circle cx="{x + rng.uniform(-r, r):.1f}" cy="{y + rng.uniform(-r * .55, r * .55):.1f}" '
                       f'r="{rng.uniform(1.3, 3.2):.1f}" fill="{rng.choice(["#6f9a48", "#4e7a3a", "#8fb56a", "#3a5f2e"])}"/>' for _ in range(13))
        return f'<g filter="url(#rough)">{blob}</g>'

    hi, lo = "#7d6548", "#20170f"
    coat = shade(lo, hi)
    bark = lambda x, y: math.pi / 2 + math.sin(x * .2) * .25
    parts = [
        ("l1", "M-20,-32 L-6,-32 C-6,-20 -8,-10 -14,-4 L-30,0 L-6,0 L-1,-4 C0,-14 0,-24 0,-32 Z", True),
        ("l2", "M4,-32 L19,-32 C19,-20 20,-10 26,-5 L38,0 L6,0 L2,-4 C2,-14 3,-24 4,-32 Z", False),
        ("ab", "M-24,-74 C-38,-72 -44,-56 -45,-40 C-46,-30 -48,-22 -46,-10 L-41,-14 L-38,-6 L-33,-14 L-29,-8 L-27,-20 C-26,-34 -24,-48 -20,-60 Z", True),
        ("t", "M-26,-72 C-16,-84 14,-84 28,-72 C31,-56 24,-40 18,-28 L-17,-28 C-23,-42 -29,-56 -26,-72 Z", False),
        ("h", "M-8,-88 C-5,-96 12,-96 16,-88 C17,-80 13,-74 4,-73 C-4,-74 -9,-80 -8,-88 Z", False),
        ("af", "M22,-76 C36,-74 44,-58 45,-42 C46,-30 48,-22 46,-10 L41,-14 L38,-6 L33,-14 L29,-8 L27,-20 C26,-34 24,-48 18,-60 Z", False),
    ]
    p = [cut("head0"), '<g fill="none" stroke="#2c1e12" stroke-linecap="round" filter="url(#rough)">'
         '<path stroke-width="3.4" d="M-4,-92 C-10,-98 -20,-100 -34,-96"/><path stroke-width="2.2" d="M-16,-98 L-22,-104 M-25,-98 L-32,-104"/>'
         '<path stroke-width="3.4" d="M10,-92 C16,-98 26,-100 40,-96"/><path stroke-width="2.2" d="M24,-98 L30,-104 M33,-98 L40,-104"/>'
         '<path stroke-width="2.6" d="M3,-94 L3,-103"/></g>']
    p.append(f'<g filter="url(#rough)" {INK}>')
    for k, d, dark in parts:
        p.append(cut({"l1": "legF", "l2": "legN", "ab": "armF", "t": "body", "h": "head", "af": "armN"}[k]))
        p.append(f'<path d="{d}" fill="{mix(hi, lo, .72) if dark else "url(#coat)"}"/>')
        p.append(clipped("c" + k, d, fur(rng, (-50, -98, 50, 0), 420 if k == "t" else 170, bark, 4.2, coat, .42, .78)))
        # 苔藓和蘑菇长在肢体上，跟着一起动
        for x, y, r in {"ab": ((-37, -62, 6), (-44, -30, 4)), "af": ((37, -62, 6), (44, -32, 4)),
                        "l1": ((-15, -32, 6),), "l2": ((14, -31, 6),)}.get(k, ()):
            p.append(moss(x, y, r))
        for x, y in {"ab": ((-34, -44), (-30, -37)), "af": ((33, -40),)}.get(k, ()):
            p.append(f'<path d="M{x - 2.4},{y} C{x - 2.4},{y - 3} {x + 2.4},{y - 3} {x + 2.4},{y} Z" fill="#c9b878" stroke="#3a2a14" stroke-width="0.3"/>')
    p.append("</g>")
    p.append(cut("core"))
    p.append('<path d="M-6,-68 C-12,-58 -10,-46 1,-40 C11,-46 15,-58 9,-68 C4,-71 -2,-71 -6,-68 Z" fill="#0d0a06" stroke="#120a0c" stroke-width="0.7"/>')
    p.append('<circle cx="1.5" cy="-55" r="20" fill="url(#eyeglow)"/>')
    p.append('<path d="M1.5,-64 C8,-68 12,-59 1.5,-47 C-9,-59 -5,-68 1.5,-64 Z" fill="url(#heart)"/>')
    for x, y, r in ((-20, -76, 8), (21, -76, 8), (5, -94, 6)):
        p.append(moss(x, y, r))
    for x, y, ln in ((-12, -72, 16), (16, -74, 20)):
        p.append(f'<path d="M{x},{y} C{x + 2},{y + ln * .4} {x - 2},{y + ln * .7} {x + 1},{y + ln}" fill="none" stroke="#3f6a32" stroke-width="0.9"/>')
    p.append(cut("face"))
    p.append('<path d="M-1,-86 L10,-85" stroke="#0a0705" stroke-width="3.6" stroke-linecap="round"/>')
    p.append(eye(0.6, -86, 1.4, "#e0ffae") + eye(8.8, -85.6, 1.3, "#e0ffae"))
    p.append(cut("motes"))
    for _ in range(26):
        p.append(f'<circle cx="{rng.uniform(-46, 46):.1f}" cy="{rng.uniform(-100, -10):.1f}" r="{rng.uniform(.2, .55):.2f}" fill="#d8ff9e" opacity="0.8"/>')
    p.append(rim("M-26,-72 C-16,-84 14,-84 26,-74", "#ffd9a0", .6, .6))
    defs = (grad("coat", "#6b5338", "#2a1e14") + glowdef("#9fe07a")
            + '<radialGradient id="heart"><stop offset="0" stop-color="#f4ffd0"/><stop offset=".55" stop-color="#9fe07a"/>'
              '<stop offset="1" stop-color="#3f8a3a"/></radialGradient>')
    return doc("林中古王 · 手绘立绘", defs, "\n".join(p))


def magma():
    rng = random.Random(227)
    hi, lo, hot = "#7a3a2c", "#1e0c08", "#ff6a2a"
    body = ("M26,-64 C10,-74 -18,-72 -34,-60 C-44,-52 -48,-40 -44,-28 C-40,-22 -30,-20 -22,-22 "
            "C-6,-26 8,-26 18,-24 C30,-28 38,-44 26,-64 Z")
    head = "M20,-62 C28,-72 40,-70 44,-60 L49,-50 C50,-46 47,-44 44,-44 L34,-42 C26,-38 18,-42 16,-50 Z"
    jaw = "M22,-42 L46,-38 C47,-33 44,-29 40,-29 L28,-30 C22,-32 20,-38 22,-42 Z"
    hind = "M-42,-40 C-30,-44 -20,-36 -22,-26 L-24,-10 L-16,-3 L-13,0 L-36,0 L-40,-10 C-46,-20 -46,-32 -42,-40 Z"
    front = "M8,-40 C18,-42 26,-34 24,-24 L22,-10 L30,-3 L33,0 L10,0 L6,-10 C4,-20 4,-32 8,-40 Z"
    p = []
    for x, y, h, w, a in ((-38, -58, 14, 4, -30), (-29, -65, 18, 4.4, -18), (-18, -70, 22, 5, -8), (-6, -72, 24, 5, 0),
                          (6, -71, 23, 5, 8), (17, -68, 18, 4.4, 16)):
        p.append(spike(x, y, h, w, a, "url(#spike)"))
    p.append(f'<g filter="url(#rough)" {INK}>')
    p.append(cut("legFH"))
    p.append(f'<g transform="translate(-9,-.5)"><path d="{hind}" fill="#35170f"/></g>')
    p.append(cut("legFF"))
    p.append(f'<g transform="translate(10,-.5)"><path d="{front}" fill="#35170f"/></g>')
    for k, d, box, n in (("b", body, (-48, -74, 38, -20), 170), ("h", hind, (-46, -44, -12, 0), 60), ("f", front, (4, -42, 34, 0), 60)):
        p.append(cut({"b": "body", "h": "legNH", "f": "legNF"}[k]))
        p.append(f'<path d="{d}" fill="url(#coat)"/>')
        p.append(clipped("c" + k, d, facets(rng, box, n, hi, lo, 6)))
        if k == "h":
            p.append(vein("M-34,-30 L-32,-14 L-26,-6", hot, 1.1))
        if k == "f":
            p.append(vein("M14,-32 L14,-14 L22,-6", hot, 1.1))
    p.append(cut("jaw"))
    p.append(f'<path d="{jaw}" fill="#2a100a"/>')
    p.append('<path d="M23,-43 L47,-46 L45,-38 L23,-41 Z" fill="url(#maw)" stroke="none"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(clipped("cd", head, facets(rng, (16, -72, 50, -40), 60, hi, lo, 5)))
    p.append('<path d="M24,-66 C20,-74 16,-78 10,-80 C14,-73 16,-68 18,-62 Z M34,-68 C33,-75 36,-80 41,-83 C41,-77 40,-71 39,-66 Z" fill="url(#spike)"/></g>')
    p.append(cut("back"))
    p.append('<circle cx="-8" cy="-46" r="20" fill="url(#eyeglow)" opacity="0.6"/>')
    for d in ("M-40,-46 L-30,-52 L-22,-44 L-12,-54 L-3,-46 L8,-54 L18,-48 L24,-56", "M-30,-52 L-28,-38", "M-12,-54 L-10,-34 L-16,-26",
              "M8,-54 L6,-36 L12,-28"):
        p.append(vein(d, hot, 1.1))
    p.append(cut("face"))
    p.append(vein("M28,-62 L34,-56 L41,-56", hot, 1.1))
    for x, y, h in ((27, -42, 3.4), (33, -43, 3.8), (39, -44, 3.4), (44, -45, 2.8)):
        p.append(f'<path d="M{x - 1},{y} L{x},{y + h} L{x + 1},{y} Z" fill="#f1e0c0" stroke="#2a100a" stroke-width="0.25"/>')
    p.append(cut("jaw2"))
    for x, y, ln in ((31, -30, 11), (38, -30, 16), (43, -32, 8)):
        p.append(f'<path d="M{x - 1.1},{y} C{x - 1.1},{y + ln * .7} {x - 1.8},{y + ln} {x},{y + ln} '
                 f'C{x + 1.8},{y + ln} {x + 1.1},{y + ln * .7} {x + 1.1},{y} Z" fill="url(#lava)"/>')
    p.append(cut("face2"))
    p.append('<path d="M31,-63 L40,-58" stroke="#0c0505" stroke-width="1.6" stroke-linecap="round"/>')
    p.append(eye(37, -58, 1.7, "#ffd070"))
    p.append(cut("rim"))
    p.append(rim("M-34,-60 C-18,-72 10,-74 26,-64", "#ffb878", .7, .7))
    defs = (grad("coat", "#6e3226", "#2c100a") + grad("spike", "#5a4038", "#140a08") + grad("lava", "#fff0a0", "#ff5a1a")
            + grad("maw", "#ffd070", "#ff4a12") + glowdef("#ff6a2a"))
    return doc("熔心巨兽 · 手绘立绘", defs, "\n".join(p))


def frostqueen():
    rng = random.Random(229)
    gown = ("M-9,-62 C-5,-66 9,-66 13,-62 C16,-48 18,-40 21,-34 C28,-22 38,-12 46,-4 L38,-6 L33,0 L26,-6 L18,0 L11,-6 "
            "L3,0 L-5,-6 L-13,0 L-20,-6 L-28,0 L-34,-6 L-44,-3 C-34,-14 -24,-24 -17,-34 C-13,-42 -11,-50 -9,-62 Z")
    hair = "M-6,-84 C-16,-80 -20,-66 -24,-50 C-27,-38 -33,-30 -38,-24 C-28,-28 -20,-34 -14,-44 C-10,-52 -6,-60 -4,-68 Z"
    p = ['<circle cx="2" cy="-58" r="42" fill="url(#eyeglow)" opacity="0.35"/>']
    p.append(f'<path d="{hair}" fill="url(#hair)" stroke="#20384c" stroke-width="0.45"/>')
    p.append('<path d="M38,-92 L38,-2" stroke="#0e2432" stroke-width="2.6" stroke-linecap="round"/>')
    p.append('<path d="M38,-92 L38,-2" stroke="#9fd8ee" stroke-width="1.6" stroke-linecap="round"/>')
    p.append('<circle cx="38" cy="-92" r="13" fill="url(#eyeglow)"/>')
    p.append('<path d="M38,-105 L45,-93 L38,-80 L31,-93 Z" fill="url(#ice)" stroke="#20384c" stroke-width="0.45"/>')
    p.append('<path d="M38,-105 L38,-80 M31,-93 L45,-93" stroke="#fff" stroke-width="0.35" opacity="0.8"/>')
    p.append(f'<g filter="url(#rough)"><path d="{gown}" fill="url(#coat)" fill-opacity="0.95" stroke="#142c3c" stroke-width="0.55"/></g>')
    folds = "".join(f'<path d="M{x * .3:.1f},-60 C{x * .5:.1f},-42 {x * .8:.1f},-22 {x * 1.2:.1f},-1" fill="none" '
                    f'stroke="{rng.choice(["#2a4a60", "#d6f6ff", "#3f6e8a"])}" stroke-width="{rng.uniform(.4, 1.3):.1f}" opacity="0.65"/>'
                    for x in range(-34, 40, 6))
    shards = "".join(f'<path d="M{x:.1f},{y:.1f} l{rng.uniform(1, 3):.1f},{-rng.uniform(4, 9):.1f} '
                     f'l{rng.uniform(1, 3):.1f},{rng.uniform(4, 9):.1f} Z" fill="#e8fbff" opacity="{rng.uniform(.4, .85):.2f}"/>'
                     for x, y in ((rng.uniform(-40, 40), rng.uniform(-14, -2)) for _ in range(30)))
    p.append(clipped("cg", gown, folds + shards))
    p.append('<path d="M-12,-64 C-6,-58 10,-58 16,-64 L18,-58 C10,-52 -6,-52 -14,-58 Z" fill="url(#ice)" stroke="#20384c" stroke-width="0.4"/>')
    p.append('<path d="M-10,-66 C-16,-64 -22,-58 -20,-50 L-16,-52 C-14,-56 -11,-59 -7,-60 Z" fill="#a9d4e6" stroke="#20384c" stroke-width="0.4"/>')
    p.append('<path d="M12,-62 C20,-60 28,-58 34,-60 L36,-56 C28,-53 18,-54 10,-57 Z" fill="#cfeaf4" stroke="#20384c" stroke-width="0.4"/>')
    p.append('<circle cx="36" cy="-58" r="2" fill="#e8f6fb" stroke="#20384c" stroke-width="0.3"/>')
    p.append('<path d="M-1,-72 L6,-72 L7,-65 L-2,-65 Z" fill="#c4dfea"/>')
    p.append('<path d="M-5,-82 C-5,-90 12,-92 13,-82 C14,-76 11,-71 6,-69 C1,-70 -4,-75 -5,-82 Z" fill="url(#skin)" stroke="#20384c" stroke-width="0.45"/>')
    p.append('<path d="M-7,-84 C-7,-92 4,-96 11,-92 C14,-90 15,-86 14,-83 C10,-87 4,-88 -1,-86 C-3,-82 -4,-76 -5,-72 C-8,-76 -8,-80 -7,-84 Z" fill="url(#hair)" stroke="#20384c" stroke-width="0.4"/>')
    p.append(eye(3.4, -80, 1.15, "#f2ffff") + eye(10, -80, 1, "#f2ffff"))
    p.append('<path d="M1.4,-82.6 L5.6,-82 M8.6,-82 L11.8,-82.6" stroke="#28485c" stroke-width="0.5" stroke-linecap="round"/>')
    p.append('<path d="M6,-73.6 L9,-73.8" stroke="#3a6a86" stroke-width="0.5" stroke-linecap="round"/>')
    for x, h, a in ((-7, 9, -20), (-2, 13, -8), (4, 17, 0), (10, 13, 8), (15, 9, 20)):
        p.append(spike(x, -91, h, 2.4, a, "url(#ice)"))
    for _ in range(26):
        x, y = rng.uniform(-46, 48), rng.uniform(-100, -6)
        p.append(f'<path d="M{x:.1f},{y - 1:.1f} l.6,1 l-.6,1 l-.6,-1 Z" fill="#e8fbff" opacity="0.85"/>')
    defs = (grad("coat", "#a9d4e6", "#1f3c50", "#5f94b2") + grad("ice", "#f6feff", "#7cc8e8") + grad("hair", "#eaf9ff", "#7fb3cf")
            + grad("skin", "#eaf6fb", "#b6d6e4") + glowdef("#bff2ff"))
    return doc("霜冠女王 · 手绘立绘", defs, "\n".join(p))


def abyssdragon():
    rng = random.Random(233)
    coat = shade("#3d1020", "#b84a5e")
    body = "M18,-52 C8,-60 -14,-58 -24,-46 C-30,-38 -28,-26 -18,-22 C-6,-18 8,-20 16,-26 C24,-32 26,-44 18,-52 Z"
    neck = "M8,-54 C10,-66 16,-76 26,-80 L36,-72 C28,-68 24,-60 24,-48 C24,-40 22,-34 18,-30 Z"
    head = "M22,-84 C28,-92 40,-90 43,-82 L52,-76 C53,-74 52,-72 50,-72 L40,-71 C34,-67 26,-69 23,-74 Z"
    tail = "M-24,-38 C-34,-32 -44,-22 -50,-8 C-53,-3 -47,-1 -42,-4 C-38,-12 -30,-20 -18,-24 Z"
    wing_b = ("M6,-58 C4,-74 -2,-90 -14,-100 C-14,-92 -16,-86 -20,-82 C-14,-82 -10,-78 -10,-72 C-6,-74 -2,-70 -1,-62 Z")
    wing_f = ("M-4,-56 C-12,-74 -26,-90 -46,-96 C-42,-88 -42,-82 -46,-74 C-40,-76 -37,-73 -37,-66 C-31,-69 -27,-65 -26,-58 "
              "C-20,-60 -15,-56 -13,-48 Z")
    p = [cut("wingF"), f'<g {INK}><path d="{wing_b}" fill="#2a0c16"/></g>', f'<g filter="url(#rough)" {INK}>']
    p.append(cut("tail"))
    p.append(f'<path d="{tail}" fill="url(#coat)"/>')
    p.append('<path d="M-50,-8 L-56,-13 L-49,-14 Z" fill="#ffb25e"/>')
    p.append(cut("legFH"))
    p.append('<path d="M-20,-26 L-23,-12 L-19,-3 L-15,0 L-30,0 L-33,-12 L-30,-26 Z" fill="#451826"/>')
    p.append(cut("legFF"))
    p.append('<path d="M6,-26 L4,-12 L8,-3 L12,0 L-3,0 L-6,-12 L-4,-26 Z" fill="#451826"/>')
    scales = "".join(f'<path d="M{x},{y} q1.6,1.9 3.2,0" fill="none" stroke="#2a0c16" stroke-width="0.4"/>'
                     for x in range(-32, 28, 3) for y in range(-62, -16, 3))
    p.append(cut("body"))
    for k, d in (("b", body), ("n", neck)):
        p.append(f'<path d="{d}" fill="url(#coat)"/>')
        p.append(clipped("c" + k, d, scales.replace("q1.6", "q1.6") + fur(rng, (-32, -84, 36, -16), 90, lambda x, y: 3.1, 1.5, coat, .25, .4)))
    belly = "M14,-52 C20,-44 20,-34 12,-27 C4,-22 -8,-22 -16,-25 C-6,-29 4,-34 8,-44 C10,-48 12,-50 14,-52 Z"
    p.append(f'<path d="{belly}" fill="url(#chest)"/>')
    p.append(clipped("cc", belly, "".join(f'<path d="M-18,{y} L24,{y - 6}" stroke="#7a2a12" stroke-width="0.6"/>' for y in range(-54, -18, 4))))
    p.append(cut("legNH"))
    p.append('<path d="M-12,-30 L-14,-12 L-10,-3 L-5,-1 L-5,0 L-21,0 L-24,-12 L-22,-28 C-20,-34 -14,-34 -12,-30 Z" fill="url(#coat)"/>')
    p.append(cut("legNF"))
    p.append('<path d="M16,-30 L14,-12 L18,-3 L23,-1 L23,0 L7,0 L4,-12 L6,-28 C8,-34 14,-34 16,-30 Z" fill="url(#coat)"/>')
    p.append(cut("wingN"))
    p.append(f'<path d="{wing_f}" fill="url(#wing)"/>')
    p.append('<path d="M-4,-56 L-46,-74 M-4,-56 L-37,-66 M-4,-56 L-26,-58 M-4,-56 C-14,-68 -28,-84 -46,-96" fill="none" stroke="#1e0810" stroke-width="0.8"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(clipped("cd", head, scales.replace("q1.6", "q1.2") + fur(rng, (22, -92, 53, -67), 60, lambda x, y: 3.1, 1.2, coat, .22, .45)))
    p.append('<path d="M26,-86 C20,-92 14,-96 6,-96 C12,-90 16,-86 23,-80 Z M33,-90 C32,-96 34,-101 39,-104 C39,-98 38,-93 38,-88 Z" fill="url(#horn)"/>')
    p.append('<path d="M40,-71 L51,-72 M42,-71 L43,-68.6 L44.4,-71.2 M47,-71.6 L48,-69.4 L49,-71.8" fill="none" stroke="#f1e0c0" stroke-width="0.55"/></g>')
    p.append(cut("spikes"))
    for x, y, h in ((12, -58, 8), (2, -60, 9), (-8, -59, 9), (-18, -54, 8), (-26, -44, 7), (-36, -30, 6)):
        p.append(spike(x, y, h, 2.4, -14, "url(#horn)"))
    p.append('<circle cx="10" cy="-38" r="17" fill="url(#eyeglow)"/>')
    p.append(vein("M12,-50 L8,-42 L12,-36 L6,-30", "#ffb25e", .9))
    p.append(vein("M18,-44 L14,-38", "#ffb25e", .7))
    p.append(cut("face"))
    p.append('<circle cx="46" cy="-72" r="7" fill="url(#eyeglow)" opacity="0.8"/>')
    p.append('<path d="M31,-85 L38,-82" stroke="#14060a" stroke-width="1.2" stroke-linecap="round"/>')
    p.append(eye(35, -82, 1.5, "#ffe8a8"))
    p.append(cut("wingN2"))
    p.append(rim("M-46,-95 C-26,-90 -12,-74 -5,-58", "#ffb878", .7, .7))
    p.append(cut("face2"))
    p.append(rim("M23,-85 C28,-91 39,-90 42,-83", "#ffc896", .6, .7))
    defs = (grad("coat", "#a33d52", "#4a1426") + grad("wing", "#7a2438", "#260a14") + grad("horn", "#e6c98a", "#3a2414")
            + grad("chest", "#ffc878", "#b8481c") + glowdef("#ffb25e"))
    return doc("深渊龙王 · 手绘立绘", defs, "\n".join(p))


if __name__ == "__main__":
    for name, fn in (("ashlord", ashlord), ("forestking", forestking), ("magma", magma),
                     ("frostqueen", frostqueen), ("abyssdragon", abyssdragon)):
        # 首领的王冠、权杖、龙翼都会探出 100x100 画框：整体缩进来，游戏里用 ART_SCALE 放大回去
        svg = fn().replace("</defs>\n", '</defs>\n<g transform="scale(0.88)">\n', 1).replace("\n</svg>", "\n</g>\n</svg>")
        with open(os.path.join(OUT, f"{name}_body.svg"), "w", encoding="utf8", newline="\n") as f:
            f.write(svg)
    print("5 bosses written")
