"""Remaining regular monsters. Same conventions as gen_monsters.py:
monster-local units, feet at y=0, facing RIGHT (the game mirrors them). Writes <id>_body.svg."""
import math
import os
import random

from gen_monsters import INK, clipped, cut, doc, fur, mix, tufts

OUT = os.path.dirname(os.path.abspath(__file__))


def grad(i, top, bottom, mid=None):
    m = f'<stop offset="0.5" stop-color="{mid}"/>' if mid else ""
    return (f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>{m}'
            f'<stop offset="1" stop-color="{bottom}"/></linearGradient>')


def glowdef(col):
    return (f'<radialGradient id="eyeglow"><stop offset="0" stop-color="{col}" stop-opacity="0.9"/>'
            f'<stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient>')


def eye(x, y, r, core):
    return (f'<circle cx="{x}" cy="{y}" r="{r * 3}" fill="url(#eyeglow)"/>'
            f'<ellipse cx="{x}" cy="{y}" rx="{r * 1.3}" ry="{r * .85}" fill="{core}" stroke="#120a0c" stroke-width="0.25"/>'
            f'<circle cx="{x + r * .2}" cy="{y}" r="{r * .36}" fill="#120808"/>')


def vein(d, col, w=0.9):
    """Molten crack: a wide soft stroke under a thin hot core."""
    return (f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w * 2.8}" opacity="0.32" stroke-linecap="round"/>'
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>'
            f'<path d="{d}" fill="none" stroke="#fff3c4" stroke-width="{w * .32}" stroke-linecap="round"/>')


def shade(lo, hi):
    def f(x, y, r, y0=-50, span=30):
        return mix(mix(hi, lo, min(1, max(0, (y - y0) / span))), r.choice(["#0e0b0d", hi, lo]), 0.3)
    return f


def rim(d, col="#ffb878", w=0.5, o=0.7):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" opacity="{o}" stroke-linecap="round"/>'


def hound(seed, title, top, low, hot, core, char):
    rng = random.Random(seed)
    body = ("M16,-41 C6,-44.6 -8,-42.6 -18,-39 C-24,-37 -27,-32 -26,-27 C-25,-24 -23,-22 -20,-21 "
            "C-12,-23.6 -4,-24.4 4,-23 C9,-22 13,-21 15,-20 C20,-24 23,-30 23,-35 C23,-38 20,-40 16,-41 Z")
    head = "M15,-41 C20,-48 28,-49 32,-45 L41,-41 C42.6,-40 42,-38 40.6,-38 L33,-36.6 C28,-34.6 21,-33 17,-34 Z"
    jaw = "M24,-35 L38.4,-33.4 C39,-32.4 37.8,-31.2 36,-31.6 L27,-32 C24.4,-32.4 23.4,-33.6 24,-35 Z"
    hind = ("M-22,-34 C-14,-35 -11,-29 -12.4,-24 L-15.4,-14 L-11.4,-3 L-8,-1.8 L-7.6,0 L-15,0 L-20,-11.6 "
            "C-24,-18 -26,-27 -22,-34 Z")
    front = "M8,-30 C12,-30.4 14.6,-28 14.4,-24 L13.4,-9 L15.4,-3 L19,-1.8 L19.2,0 L11,0 L9.8,-8.6 C9.4,-16 7,-24 8,-30 Z"
    tail = "M-25,-35 C-33,-37 -38,-43 -41,-50 C-36,-46 -30,-42 -23,-31 Z"
    coat = shade(low, top)
    back = lambda x, y: math.pi + 0.1
    p = [f'<g filter="url(#rough)" {INK}>']
    p.append(cut("legFH"))
    p.append(f'<g transform="translate(-6,-.5)"><path d="{hind}" fill="{mix(low, "#000000", .45)}"/></g>')
    p.append(cut("legFF"))
    p.append(f'<g transform="translate(7,-.5)"><path d="{front}" fill="{mix(low, "#000000", .45)}"/></g>')
    for name, d, box, n in (("t", tail, (-42, -50, -22, -30), 40), ("b", body, (-27, -44, 24, -20), 330),
                            ("h", hind, (-26, -35, -8, 0), 100), ("f", front, (7, -31, 20, 0), 70)):
        p.append(cut({"t": "tail", "b": "body", "h": "legNH", "f": "legNF"}[name]))
        p.append(f'<path d="{d}" fill="url(#coat)"/>')
        p.append(clipped("c" + name, d, fur(rng, box, n, back, 1.7, coat, 0.28, 0.7)))
        if name == "h":
            p.append(vein("M-19,-22 L-18,-13 L-14,-6", hot, 0.7))
        if name == "f":
            p.append(vein("M11,-22 L12,-12 L14,-5", hot, 0.7))
    p.append(cut("jaw"))
    p.append(f'<path d="{jaw}" fill="{low}"/>')
    p.append(f'<path d="M24.6,-35.4 L39.8,-38 L38.2,-33.6 L24.6,-34.4 Z" fill="{mix(hot, "#300808", .6)}" stroke="none"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(clipped("cd", head, fur(rng, (15, -49, 42, -33), 80, back, 1.2, coat, 0.24, 0.7)))
    p.append(f'<path d="M18,-45.6 L15,-54 L24,-47.6 Z" fill="url(#coat)"/></g>')
    p.append(cut("back"))
    for d in ("M-20,-34 L-13,-30 L-9,-35 L-2,-31 L3,-37 L10,-33 L16,-37",
              "M-17,-26 L-12,-30 M-2,-31 L-1,-26 L5,-28 M10,-33 L12,-26"):
        p.append(vein(d, hot, 0.7))
    if char:
        for _ in range(26):
            x, y = rng.uniform(-24, 30), rng.uniform(-46, -24)
            p.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rng.uniform(.18, .5):.2f}" fill="{hot}"/>')
    p.append(cut("face"))
    p.append(f'<g {INK}>')
    for tx, ty, h in ((37.6, -37.6, 2.4), (34.2, -37, 1.8), (30.6, -36, 1.4)):
        p.append(f'<path d="M{tx - .7},{ty} L{tx},{ty + h} L{tx + .7},{ty} Z" fill="#f1e9d6" stroke-width="0.2"/>')
    p.append('<ellipse cx="41" cy="-39.6" rx="1.3" ry="1" fill="#0b0a0d"/></g>')
    p.append(eye(30, -43.4, 1.3, core))
    p.append('<path d="M26.4,-45.8 L32.6,-43.6" stroke="#0c0d11" stroke-width="0.9" stroke-linecap="round"/>')
    p.append(cut("rim"))
    p.append(rim("M-24,-37 C-12,-43 4,-44 14,-41.6"))
    return doc(title, grad("coat", top, low) + glowdef(core), "\n".join(p))


def spider(seed, title, hi, lo, mark, core, frost):
    rng = random.Random(seed)
    abdomen = "M-2,-26 C-6,-40 -24,-42 -32,-30 C-37,-22 -33,-10 -22,-8 C-11,-7 -1,-15 -2,-26 Z"
    legs = {
        "far": [((4, -24), (20, -44), (36, -2)), ((1, -25), (10, -46), (20, -1)),
                ((-1, -25), (-10, -46), (-20, -1)), ((-3, -24), (-22, -46), (-40, -2))],
        "near": [((8, -19), (28, -36), (44, 0)), ((5, -18), (16, -38), (27, 0)),
                 ((1, -18), (-6, -38), (-12, 0)), ((-2, -18), (-16, -38), (-30, 0))],
    }

    def leg(hip, knee, foot, col, w):
        ax, ay = hip
        bx, by = knee
        cx, cy = foot
        mx, my = bx + (cx - bx) * .55 + 2, by + (cy - by) * .4
        s = (f'<path d="M{ax},{ay} L{bx},{by}" stroke="{col}" stroke-width="{w}"/>'
             f'<path d="M{bx},{by} L{mx:.1f},{my:.1f}" stroke="{col}" stroke-width="{w * .78}"/>'
             f'<path d="M{mx:.1f},{my:.1f} L{cx},{cy}" stroke="{col}" stroke-width="{w * .46}"/>'
             f'<circle cx="{bx}" cy="{by}" r="{w * .62}" fill="{col}" stroke="none"/>')
        return s

    p = ['<g fill="none" stroke-linecap="round" filter="url(#rough)">']
    for i, spec in enumerate(legs["far"]):
        p.append(cut(f"lf{i}"))
        p.append(f'<g stroke="#0b090d">{leg(*spec, "#0b090d", 3.2)}</g>')
        p.append(leg(*spec, mix(lo, "#000000", .35), 2.4))
    for i, spec in enumerate(legs["near"]):
        p.append(cut(f"ln{i}"))
        if not frost:
            p.append(tufts(rng, [spec[1], spec[2]], 10, 1.5, -0.6, mix(hi, "#000000", .3), 0.3))
        p.append(leg(*spec, "#0b090d", 3.6))
        p.append(leg(*spec, lo, 2.8))
        (ax, ay), (bx, by), _ = spec
        p.append(rim(f"M{ax},{ay - 1} L{bx},{by - 1}", mix(hi, "#ffffff", .25), 0.5, 0.65))
    p.append("</g>")
    p.append(cut("body"))
    p.append(f'<g filter="url(#rough)" {INK}><path d="{abdomen}" fill="url(#coat)"/>')
    body = fur(rng, (-36, -42, -1, -7), 240, lambda x, y: math.pi + .3, 1.6, shade(lo, hi), 0.28, 0.75)
    body += (f'<path d="M-16,-36 L-11,-27 L-16,-14 L-22,-27 Z" fill="{mark}" opacity="0.9"/>'
             f'<path d="M-27,-30 L-24,-25 L-28,-19 M-6,-30 L-8,-25 L-5,-19" fill="none" stroke="{mark}" stroke-width="1.2"/>')
    p.append(clipped("ca", abdomen, body))
    p.append(f'<path d="M-3,-26 C0,-31 12,-32 17,-26 C20,-21 17,-15 10,-13 C3,-12 -3,-18 -3,-26 Z" fill="url(#coat)"/></g>')
    p.append(f'<g {INK}><path d="M15,-19 C18,-18 20,-14 18,-10 C16.6,-12 15,-14 13,-15 Z" fill="#17131a"/>'
             '<path d="M11,-17 C14,-16 15,-12 13.6,-9 C12,-11 10.6,-13 9,-14 Z" fill="#17131a"/></g>')
    if frost:
        for x, y, h, a in ((-24, -38, 9, -22), (-13, -40, 11, 8), (-3, -33, 7, 28), (4, -30, 6, 18), (-31, -30, 7, -48)):
            p.append(f'<path d="M{x - 2.4},{y + 2} L{x},{y - h} L{x + 2.4},{y + 2} Z" transform="rotate({a} {x} {y})" '
                     f'fill="url(#ice)" stroke="#20384c" stroke-width="0.35"/>')
    for x, y, r in ((13, -24, .9), (16, -23, .9), (10.6, -25, .6), (15, -26, .55)):
        p.append(eye(x, y, r, core))
    p.append(rim("M-30,-32 C-24,-41 -10,-41 -4,-32", mix(hi, "#ffb878", .6)))
    return doc(title, grad("coat", hi, lo) + glowdef(core) + grad("ice", "#f0fdff", "#7cc8e8"), "\n".join(p))


def colossus(seed, title, hi, lo, hot, core, wood):
    rng = random.Random(seed)

    def moss(x, y, r):
        blob = "".join(f'<circle cx="{x + rng.uniform(-r, r):.1f}" cy="{y + rng.uniform(-r * .5, r * .5):.1f}" '
                       f'r="{rng.uniform(1.2, 2.8):.1f}" fill="{rng.choice(["#6f9a48", "#4e7a3a", "#8fb56a"])}"/>'
                       for _ in range(9))
        return f'<g filter="url(#rough)">{blob}</g>'

    parts = {
        "b": ("M-22,-72 L-32,-66 L-35,-44 L-30,-30 L-36,-22 L-30,-12 L-18,-14 L-15,-26 L-20,-36 L-17,-62 Z", True),
        "l1": ("M-14,-30 L-3,-30 L-2,-4 L3,0 L-17,0 L-15,-4 Z", True),
        "l2": ("M2,-30 L14,-30 L15,-4 L21,0 L0,0 L3,-4 Z", False),
        "t": ("M-20,-70 L-8,-76 L12,-76 L24,-68 L21,-46 L14,-28 L-12,-28 L-18,-46 Z", False),
        "h": ("M-5,-86 L8,-88 L13,-80 L11,-73 L-3,-72 L-7,-78 Z", False),
        "f": ("M16,-74 L30,-70 L35,-48 L31,-34 L37,-24 L32,-12 L18,-14 L15,-26 L21,-36 L17,-62 Z", False),
    }
    coat = shade(lo, hi)
    tex = (lambda x, y: math.pi / 2) if wood else (lambda x, y: rng.uniform(0, 6.28))
    p = []
    if wood:
        p.append(f'<g fill="none" stroke="#2a1d14" stroke-width="2.6" stroke-linecap="round" filter="url(#rough)">'
                 '<path d="M-14,-74 C-18,-84 -24,-88 -30,-94 M-20,-82 L-30,-82"/><path d="M15,-74 C20,-84 24,-90 31,-95 M22,-84 L32,-84"/></g>')
    p.append(f'<g filter="url(#rough)" {INK}>')
    for k, (d, dark) in parts.items():
        p.append(cut({"b": "armF", "l1": "legF", "l2": "legN", "t": "body", "h": "head", "f": "armN"}[k]))
        fill = f'{mix(lo, "#000000", .3)}' if dark else "url(#coat)"
        p.append(f'<path d="{d}" fill="{fill}"/>')
        n = 220 if k == "t" else 90
        p.append(clipped("c" + k, d, fur(rng, (-37, -90, 38, 0), n * 2, tex, 3.2 if wood else 2.0, coat, 0.34, 0.65)))
        if wood:
            for x, y, r in {"b": ((-29, -60, 5),), "f": ((29, -60, 5),), "l1": ((-8, -30, 5),), "l2": ((9, -29, 5),)}.get(k, ()):
                p.append(moss(x, y, r))
        if not wood and k == "f":
            p.append(vein("M27,-66 L24,-54 L30,-44", hot, 0.9) + vein("M26,-28 L28,-20", hot, 0.9))
        if not wood and k == "b":
            p.append(vein("M-28,-62 L-26,-50 L-31,-40", hot, 0.9))
    p.append("</g>")
    p.append(cut("detail"))
    if wood:
        for x, y, r in ((-13, -72, 7), (15, -71, 6), (4, -82, 5)):
            p.append(moss(x, y, r))
        p.append(vein("M1,-68 C4,-60 -1,-52 2,-42", hot, 0.8))
    else:
        for d in ("M-8,-74 L-3,-62 L-9,-54 L-2,-44 L-6,-30", "M12,-74 L6,-64 L13,-54 L7,-42 L11,-30", "M-3,-62 L6,-64"):
            p.append(vein(d, hot, 0.9))
        p.append(f'<circle cx="3" cy="-55" r="11" fill="url(#eyeglow)"/>')
    p.append(cut("face"))
    p.append(f'<path d="M0,-80 L9,-79" stroke="#0b0809" stroke-width="3.4" stroke-linecap="round"/>')
    p.append(eye(2, -80, 1.2, core) + eye(8.4, -79.6, 1.1, core))
    p.append(cut("rim"))
    p.append(rim("M-20,-70 L-8,-76 L12,-76", "#ffc896", 0.6))
    return doc(title, grad("coat", hi, lo) + glowdef(hot if not wood else core), "\n".join(p))


def swarm():
    rng = random.Random(61)
    p = ['<ellipse cx="0" cy="-24" rx="30" ry="20" fill="url(#eyeglow)" opacity="0.5"/>']
    bugs = sorted(((rng.gauss(0, 13), rng.gauss(-24, 9)) for _ in range(95)), key=lambda b: b[1])
    for x, y in bugs:
        if y > -3:
            continue
        a = rng.uniform(-30, 30)
        s = rng.uniform(1.0, 1.9)
        col = mix("#d4a93c", "#4d4220", rng.random() * .8)
        p.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.0f}) scale({s:.2f})">'
                 '<ellipse cx="-.6" cy="-1" rx="2.2" ry="1" fill="#fff3b0" opacity="0.45" transform="rotate(-28)"/>'
                 '<ellipse cx=".5" cy="-1" rx="2" ry=".9" fill="#fff3b0" opacity="0.4" transform="rotate(24)"/>'
                 f'<ellipse rx="1.7" ry="1" fill="{col}" stroke="#1e180c" stroke-width="0.25"/>'
                 '<circle cx="1.5" cy="-.1" r=".65" fill="#241c0c"/><circle cx="1.8" cy="-.2" r=".22" fill="#ffe36e"/></g>')
    return doc("噬光虫群 · 手绘立绘", glowdef("#ffe36e"), "\n".join(p))


def imp():
    rng = random.Random(67)
    coat = shade("#632016", "#c95a3c")
    wing = "M-8,-50 C-20,-66 -32,-64 -38,-54 L-31,-52 L-30,-44 L-23,-47 L-20,-39 L-14,-43 Z"
    torso = "M-9,-50 C-5,-55 7,-55 10,-50 L9,-34 C7,-30 -5,-30 -8,-34 Z"
    p = [f'<g filter="url(#rough)" {INK}>',
         cut("wingN"), f'<path d="{wing}" fill="#5a1a14"/><path d="M-8,-50 L-31,-52 M-9,-48 L-23,-47 M-9,-46 L-14,-43" fill="none" stroke="#2a0b08" stroke-width="0.5"/>',
         cut("tail"), '<path d="M-6,-32 C-18,-30 -26,-22 -29,-12 L-33,-13 L-29,-6 L-23,-11 L-26,-12 C-22,-20 -15,-26 -4,-28 Z" fill="#7d2b1c"/>',
         cut("legF"), '<path d="M-6,-32 L-11,-20 L-5,-13 L-9,-2 L-13,0 L-2,0 L0,-12 L-2,-20 L1,-31 Z" fill="#4a1810"/>',
         cut("legN"), '<path d="M0,-32 L-2,-20 L6,-13 L3,-2 L0,0 L12,0 L10,-3 L12,-14 L7,-21 L8,-31 Z" fill="url(#coat)"/>',
         cut("body"), '<path d="M-7,-35 L8,-35 L9,-27 L1,-25 L-7,-27 Z" fill="#6a4023"/>',
         f'<path d="{torso}" fill="url(#coat)"/>']
    p.append(clipped("ct", torso, fur(rng, (-10, -55, 11, -30), 80, lambda x, y: 1.6, 1.2, coat, .24, .55)
                     + '<path d="M1,-52 L1,-37 M-5,-44 C-2,-42 4,-42 7,-44 M-5,-40 C-2,-38 4,-38 7,-40" fill="none" stroke="#4a140c" stroke-width="0.5"/>'))
    p += [cut("armF"), '<path d="M-7,-51 L-14,-42 L-13,-32 L-9,-33 L-9,-41 L-3,-47 Z" fill="#7d2b1c"/>',
          cut("armN"), '<path d="M7,-51 L16,-46 L24,-46 L25,-42 L14,-41 L5,-46 Z" fill="url(#coat)"/>',
          cut("head"), '<path d="M-7,-58 C-7,-68 11,-70 14,-60 L21,-57 L15,-53 C11,-49 -3,-49 -7,-58 Z" fill="url(#coat)"/>',
          '<path d="M-5,-64 C-9,-69 -9,-74 -6,-78 C-4,-73 -1,-69 1,-67 Z M5,-67 C6,-73 10,-76 14,-77 C13,-72 12,-68 10,-65 Z" fill="#2c1a14"/>',
          '<path d="M-7,-60 L-15,-65 L-10,-56 Z" fill="#a84a34"/></g>']
    p.append('<path d="M9,-55 C12,-53 16,-53 19,-56 L18,-54 L16,-54.8 L15,-53 L13,-54.8 L12,-53 Z" fill="#f1e9d6" stroke="#2a0b08" stroke-width="0.3"/>')
    p.append(eye(8, -60, 1.25, "#ffe08a"))
    p.append('<path d="M5,-62.6 L11,-60.6" stroke="#2a0b08" stroke-width="0.8" stroke-linecap="round"/>')
    p.append(cut("armN2"))
    p.append('<circle cx="29" cy="-46" r="11" fill="url(#fire)"/><circle cx="29" cy="-46" r="4" fill="#ffb05e"/><circle cx="28.4" cy="-46.6" r="2" fill="#fff3c4"/>')
    p.append(cut("face"))
    p.append(rim("M-7,-58 C-6,-67 8,-69 13,-61"))
    return doc("熔窟小鬼 · 手绘立绘", grad("coat", "#c95a3c", "#7d2b1c") + glowdef("#ffe08a")
               + '<radialGradient id="fire"><stop offset="0" stop-color="#ffb05e" stop-opacity=".95"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>',
               "\n".join(p))


def salamander():
    rng = random.Random(71)
    coat = shade("#6b2a12", "#d9743a")
    body = ("M14,-26 C4,-31 -12,-30 -22,-25 C-30,-21 -40,-16 -48,-4 C-38,-9 -30,-11 -22,-11 "
            "C-10,-9 4,-10 14,-12 C22,-14 26,-22 14,-26 Z")
    head = "M10,-27 C16,-33 25,-32 29,-27 L42,-22 C43,-20 42,-18 40,-18 L28,-16 C22,-14 14,-15 10,-19 Z"
    leg = "M{x},-16 L{a},-13 L{b},-6 L{c},-1.6 L{d},0 L{e},0 L{f},-6 Z"
    p = []
    for x, h in ((-20, 9), (-14, 12), (-8, 15), (-2, 16), (4, 15), (10, 12), (-27, 7), (-33, 5)):
        p.append(f'<path d="M{x - 3.4},-27 C{x - 4},{-27 - h * .6} {x},{-27 - h * .7} {x + .8},{-27 - h} '
                 f'C{x + 3},{-27 - h * .6} {x + 4},{-27 - h * .3} {x + 3.4},-27 Z" fill="url(#flame)"/>')
    p.append(f'<g filter="url(#rough)" {INK}>')
    for x in (-23, 6):
        p.append(cut("legFH" if x < 0 else "legFF"))
        p.append('<path d="' + leg.format(x=x, a=x - 3, b=x - 4, c=x - 1, d=x + 3, e=x - 7, f=x - 7) + '" fill="#4a1c0c"/>')
    p.append(cut("body"))
    p.append(f'<path d="{body}" fill="url(#coat)"/>')
    scales = "".join(f'<path d="M{x:.1f},{y:.1f} q1.2,1.4 2.4,0" fill="none" stroke="#3a1608" stroke-width="0.35"/>'
                     for x in range(-46, 16, 3) for y in range(-29, -10, 3))
    p.append(clipped("cb", body, fur(rng, (-48, -31, 18, -9), 150, lambda x, y: 3.1, 1.5, coat, .26, .5) + scales
                     + '<path d="M-44,-5 C-30,-10 0,-9 16,-13 L16,-10 L-44,-2 Z" fill="#f0b45a" opacity="0.55"/>'))
    for x in (-14, 15):
        p.append(cut("legNH" if x < 0 else "legNF"))
        p.append('<path d="' + leg.format(x=x, a=x + 4, b=x + 3, c=x + 6, d=x + 10, e=x - 1, f=x) + '" fill="url(#coat)"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append('<path d="M28,-20.6 L41,-20" fill="none" stroke="#2a0d05" stroke-width="0.6"/></g>')
    p.append(eye(23, -27.6, 1.3, "#fff0a0"))
    p.append('<path d="M20,-30 L26,-28" stroke="#2a0d05" stroke-width="0.9" stroke-linecap="round"/>')
    p.append(cut("rim"))
    p.append(rim("M-20,-26 C-10,-30 6,-30 14,-26"))
    return doc("焰脊火蜥 · 手绘立绘", grad("coat", "#d9743a", "#8a3a18") + glowdef("#ffd35e")
               + grad("flame", "#ffe89a", "#ff5a1a", "#ffa63a"), "\n".join(p))


def wraith():
    rng = random.Random(73)
    robe = ("M-11,-74 C-6,-92 12,-92 16,-74 C19,-56 21,-34 24,-14 L19,-4 L15,-12 L10,-1 L5,-10 L0,-2 L-5,-11 "
            "L-10,-1 L-14,-12 L-20,-5 C-18,-30 -15,-54 -11,-74 Z")
    p = ['<path d="M31,-90 L31,-6" stroke="#34506a" stroke-width="1.6" stroke-linecap="round"/>',
         '<circle cx="31" cy="-92" r="13" fill="url(#eyeglow)"/>',
         '<path d="M31,-101 L37,-92 L31,-82 L25,-92 Z" fill="url(#ice)" stroke="#20384c" stroke-width="0.4"/>',
         '<path d="M31,-101 L31,-82 M25,-92 L37,-92" stroke="#fff" stroke-width="0.3" opacity="0.7"/>']
    inner = "".join(f'<path d="M{x},-70 C{x + rng.uniform(-3, 3):.1f},-44 {x + rng.uniform(-4, 4):.1f},-24 {x * 1.3:.1f},-4" '
                    f'fill="none" stroke="#1e3548" stroke-width="{rng.uniform(.6, 1.6):.1f}" opacity="0.7"/>'
                    for x in (-9, -4, 1, 6, 11, 15))
    p.append(f'<g filter="url(#rough)"><path d="{robe}" fill="url(#coat)" fill-opacity="0.92" stroke="#142430" stroke-width="0.5"/>')
    p.append(clipped("cr", robe, inner) + "</g>")
    p.append('<path d="M-4,-74 C-3,-85 11,-85 13,-74 C13,-67 8,-63 4,-63 C0,-63 -4,-67 -4,-74 Z" fill="#071019"/>')
    p.append(eye(2.6, -74, 1.1, "#e8feff") + eye(9, -74, 1.1, "#e8feff"))
    p.append('<path d="M13,-56 C20,-54 26,-50 30,-48" stroke="#8fb9cf" stroke-width="3.6" fill="none" stroke-linecap="round"/>')
    p.append('<circle cx="30.6" cy="-48" r="2" fill="#bfe6f4" stroke="#20384c" stroke-width="0.3"/>')
    p.append(rim("M-10,-74 C-5,-90 11,-90 15,-76", "#d6f6ff", 0.6, 0.8))
    return doc("霜语幽魂 · 手绘立绘", grad("coat", "#8ab8d2", "#223a4c", "#4f7f9c") + glowdef("#bff2ff")
               + grad("ice", "#f4feff", "#7cc8e8"), "\n".join(p))


def frostwisp():
    p = ['<circle cx="0" cy="-44" r="26" fill="url(#eyeglow)"/>',
         '<path d="M-9,-30 C-14,-20 -8,-14 -11,-5 C-5,-9 -2,-13 0,-3 C2,-13 6,-9 11,-6 C8,-14 14,-20 9,-30 Z" fill="url(#tail)" stroke="#2a4c60" stroke-width="0.4"/>',
         '<path d="M-3,-62 C-3,-68 3,-68 3,-62" fill="none" stroke="#c8d9e2" stroke-width="1.3"/>',
         '<path d="M-9,-60 L9,-60 L7,-56 L-7,-56 Z" fill="#3a566a" stroke="#142430" stroke-width="0.4"/>',
         '<path d="M-7,-56 L-11,-36 L11,-36 L7,-56 Z" fill="#e8fbff" fill-opacity="0.45" stroke="#2a4c60" stroke-width="0.6"/>',
         '<path d="M-3,-56 L-4,-36 M3,-56 L4,-36" stroke="#3a566a" stroke-width="0.6"/>',
         '<path d="M-12,-36 L12,-36 L9,-31 L-9,-31 Z" fill="#3a566a" stroke="#142430" stroke-width="0.4"/>',
         '<path d="M0,-52 C5,-46 4,-40 0,-38 C-4,-40 -5,-46 0,-52 Z" fill="#f4feff"/>',
         '<ellipse cx="-2.6" cy="-45" rx="1" ry="1.5" fill="#21506a"/><ellipse cx="2.6" cy="-45" rx="1" ry="1.5" fill="#21506a"/>']
    return doc("霜灯 · 手绘立绘", glowdef("#bff2ff") + grad("tail", "#d6f6ff", "#3f7690"), "\n".join(p))


def yeti():
    rng = random.Random(79)
    coat = shade("#3b4c57", "#cfdde5")
    down = lambda x, y: math.pi / 2 + .15
    torso = ("M-22,-46 C-24,-68 -8,-82 10,-80 C24,-78 27,-60 23,-40 C21,-28 15,-20 10,-18 "
             "L-14,-18 C-20,-26 -22,-36 -22,-46 Z")
    head = "M4,-90 C-2,-86 -3,-74 3,-69 C8,-65 18,-66 22,-71 L27,-74 C28,-82 23,-92 14,-93 C10,-94 7,-92 4,-90 Z"
    arm_f = "M12,-74 C26,-76 34,-64 35,-46 L38,-22 L36,-14 L24,-14 L22,-26 C22,-40 16,-52 8,-58 Z"
    arm_b = "M-16,-72 C-28,-70 -35,-56 -35,-40 L-37,-20 L-33,-13 L-23,-15 L-21,-30 C-20,-44 -16,-54 -10,-60 Z"
    leg1 = "M-20,-26 L-3,-26 L-2,-5 L2,0 L-21,0 L-19,-6 Z"
    leg2 = "M0,-26 L17,-26 L17,-5 L23,0 L0,0 L1,-6 Z"
    p = [f'<g filter="url(#rough)" {INK}>']
    for k, d, box, n, dark in (("ab", arm_b, (-38, -72, -9, -13), 110, True), ("l1", leg1, (-22, -26, 3, 0), 90, True),
                               ("l2", leg2, (0, -26, 23, 0), 90, False), ("t", torso, (-24, -82, 27, -18), 420, False),
                               ("af", arm_f, (8, -76, 38, -14), 150, False), ("h", head, (-3, -94, 28, -65), 120, False)):
        p.append(cut({"ab": "armF", "l1": "legF", "l2": "legN", "t": "body", "af": "armN", "h": "head"}[k]))
        p.append(f'<path d="{d}" fill="{"#31404a" if dark else "url(#coat)"}"/>')
        p.append(clipped("c" + k, d, fur(rng, box, n, down, 3.4, coat, .42, .9)))
    p.append("</g>")
    p.append(cut("back"))
    p.append(tufts(rng, [(-22, -46), (-20, -70), (-6, -80), (8, -82)], 14, 3, -2.4, "#c4d3dc", .6))
    p.append(cut("face"))
    p.append('<path d="M8,-78 C13,-73 23,-73 26,-78 C27,-74 24,-68 17,-67 C11,-67 7,-72 8,-78 Z" fill="#26343d" stroke="#101a20" stroke-width="0.4"/>')
    p.append('<path d="M12,-70 L14,-73 L16,-70 L18,-73 L20,-70.4 C17,-68.6 14,-68.6 12,-70 Z" fill="#f1e9d6" stroke="#101a20" stroke-width="0.25"/>')
    p.append(eye(13, -76, 1.1, "#d6fbff") + eye(21, -76, 1, "#d6fbff"))
    p.append(cut("ice"))
    for x, y, h, a in ((-16, -74, 11, -20), (-8, -80, 13, -6), (1, -82, 10, 10), (17, -91, 8, 12), (32, -68, 8, 36)):
        p.append(f'<path d="M{x - 2.6},{y + 2} L{x},{y - h} L{x + 2.6},{y + 2} Z" transform="rotate({a} {x} {y})" '
                 'fill="url(#ice)" stroke="#20384c" stroke-width="0.35"/>')
    p.append('<g stroke="#3a2a1c" stroke-width="0.5"><path d="M-14,-44 L-2,-38 L-3,-36 L-15,-42 Z" fill="#e6dcc6"/>'
             '<circle cx="-15" cy="-43" r="1.4" fill="#e6dcc6"/><circle cx="-2" cy="-37" r="1.4" fill="#e6dcc6"/></g>')
    return doc("霜脊雪怪 · 手绘立绘", grad("coat", "#a9bcc8", "#4a5e6a") + glowdef("#9fe8ff")
               + grad("ice", "#f4feff", "#7cc8e8"), "\n".join(p))


def drake(seed, title, hi, lo, accent, core, armored):
    rng = random.Random(seed)
    coat = shade(lo, hi)
    tail = "M-8,-34 C-20,-34 -34,-26 -46,-12 C-34,-18 -22,-22 -6,-24 Z"
    torso = "M-10,-62 C-4,-68 8,-68 12,-61 L10,-42 L9,-30 L-9,-30 L-11,-42 Z"
    head = "M-4,-68 C-2,-77 8,-79 13,-74 L25,-69 C26,-67 25,-65 23,-65 L13,-63 C7,-60 -2,-61 -4,-68 Z"
    p = [cut("wep")]
    if armored:
        p.append(f'<g {INK} transform="translate(8 0)"><path d="M22,-90 L22,-18" stroke="#4a2c18" stroke-width="2.2"/>'
                 '<path d="M22,-86 C31,-90 37,-80 35,-66 C31,-71 27,-73 22,-72 Z" fill="url(#steel)"/>'
                 '<path d="M24,-84 C29,-84 33,-78 33.6,-71" fill="none" stroke="#f4f6fa" stroke-width="0.5"/></g>')
    else:
        p.append(f'<g {INK}><path d="M24,-92 L24,-1" stroke="#4a2c18" stroke-width="1.8"/>'
                 '<path d="M24,-103 L28,-90 L24,-84 L20,-90 Z" fill="url(#steel)"/></g>')
    p.append(f'<g filter="url(#rough)" {INK}>')
    p.append(cut("tail"))
    p.append(f'<path d="{tail}" fill="url(#coat)"/>')
    p.append('<path d="M-46,-12 L-53,-6 L-42,-7 Z" fill="%s"/>' % accent)
    p.append(cut("legF"))
    p.append(f'<path d="M-8,-32 L-13,-20 L-8,-12 L-12,-2 L-16,0 L-3,0 L-2,-12 L-4,-20 L1,-30 Z" fill="{mix(lo, "#000000", .35)}"/>')
    p.append(cut("legN"))
    p.append('<path d="M0,-32 L-1,-20 L7,-13 L4,-2 L1,0 L14,0 L12,-3 L14,-14 L9,-21 L10,-31 Z" fill="url(#coat)"/>')
    p.append(cut("body"))
    p.append(f'<path d="{torso}" fill="url(#coat)"/>')
    scales = "".join(f'<path d="M{x},{y} q1.4,1.6 2.8,0" fill="none" stroke="{lo}" stroke-width="0.4"/>'
                     for x in range(-12, 14, 3) for y in range(-68, -28, 3))
    p.append(clipped("ct", torso, scales + fur(rng, (-12, -68, 13, -29), 60, lambda x, y: 1.6, 1.2, coat, .2, .4)))
    if armored:
        p.append('<path d="M-10,-58 L11,-58 L10,-40 L1,-34 L-9,-40 Z" fill="url(#steel)"/>')
        p.append(vein("M-3,-56 L1,-48 L-2,-44 M5,-55 L1,-48", accent, 0.6))
        p.append('<path d="M-11,-65 C-11,-71 -2,-72 1,-68 L0,-60 C-4,-58 -9,-59 -11,-65 Z M5,-66 C7,-72 16,-71 17,-65 C16,-60 10,-59 6,-60 Z" fill="url(#steel)"/>')
    else:
        p.append(f'<path d="M-9,-36 L9,-36 L10,-29 L1,-24 L-8,-29 Z" fill="{mix(lo, "#1a0a0c", .4)}"/>')
    p.append(cut("armN"))
    p.append(f'<path d="M9,-61 L18,-54 L23,-52 L24,-48 L15,-49 L7,-55 Z" fill="url(#coat)"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(f'<path d="M0,-74 C-6,-80 -13,-82 -19,-81 C-14,-77 -9,-72 -3,-68 Z" fill="{accent}"/>')
    p.append(f'<path d="M6,-77 L3,-86 L11,-79 Z" fill="{accent}"/>')
    p.append('<path d="M14,-64.6 L24,-66 M16,-64.8 L17,-62.6 L18.4,-65 M20,-65.4 L21,-63.4 L22,-65.8" fill="none" stroke="#f1e9d6" stroke-width="0.45"/></g>')
    p.append(eye(9, -72, 1.15, core))
    p.append('<path d="M6,-74.4 L12,-72.6" stroke="#160608" stroke-width="0.8" stroke-linecap="round"/>')
    p.append(cut("shield"))
    if armored:
        p.append(f'<g {INK}><path d="M-26,-52 L-6,-52 L-6,-28 L-16,-18 L-26,-28 Z" fill="url(#shield)"/>'
                 f'<path d="M-16,-50 L-16,-22 M-24,-40 L-8,-40" stroke="{accent}" stroke-width="1"/></g>')
    p.append(cut("face"))
    p.append(rim("M-3,-70 C0,-77 9,-78 13,-74"))
    return doc(title, grad("coat", hi, lo) + glowdef(core) + grad("steel", "#c8ced6", "#565c68")
               + grad("shield", "#6e2a34", "#2a0d14"), "\n".join(p))


def whelp():
    rng = random.Random(83)
    coat = shade("#481b1a", "#b9544a")
    body = "M14,-34 C6,-40 -12,-38 -20,-30 C-26,-24 -24,-16 -16,-14 C-6,-12 8,-14 15,-18 C20,-22 20,-30 14,-34 Z"
    wing = "M-4,-36 C-12,-54 -26,-66 -42,-66 C-38,-60 -38,-56 -40,-50 C-35,-52 -33,-50 -33,-44 C-28,-47 -24,-44 -24,-38 C-18,-40 -12,-36 -10,-32 Z"
    head = "M14,-42 C18,-50 28,-50 32,-44 L42,-39 C43,-37 42,-35 40,-35 L30,-33 C24,-30 16,-31 13,-35 Z"
    p = [cut("wingF"), f'<g {INK}><path d="M6,-38 C2,-52 -8,-66 -22,-74 C-18,-66 -18,-60 -20,-56 C-14,-57 -12,-54 -12,-50 C-7,-51 -3,-46 -2,-40 Z" fill="#3a1416"/></g>',
         f'<g filter="url(#rough)" {INK}>',
         cut("tail"), '<path d="M-20,-26 C-30,-24 -40,-16 -46,-6 L-50,-4 L-42,-1 L-40,-5 C-34,-12 -26,-16 -16,-16 Z" fill="url(#coat)"/>',
         cut("legFH"), '<path d="M-14,-18 L-16,-8 L-13,-2 L-10,0 L-19,0 L-22,-9 L-20,-18 Z" fill="#2c1010"/>',
         cut("legFF"), '<path d="M8,-18 L7,-8 L10,-2 L13,0 L4,0 L2,-9 L3,-18 Z" fill="#2c1010"/>',
         cut("body"), f'<path d="{body}" fill="url(#coat)"/>']
    scales = "".join(f'<path d="M{x},{y} q1.3,1.5 2.6,0" fill="none" stroke="#3a1412" stroke-width="0.35"/>'
                     for x in range(-26, 20, 3) for y in range(-40, -12, 3))
    p.append(clipped("cb", body, scales + fur(rng, (-26, -40, 20, -12), 70, lambda x, y: 3.1, 1.3, coat, .22, .4)
                     + '<path d="M-14,-13 C-4,-12 8,-14 15,-18 L18,-26 C6,-20 -6,-18 -16,-18 Z" fill="#e8b878" opacity="0.6"/>'))
    p.append(cut("legNH"))
    p.append('<path d="M-10,-20 L-12,-9 L-8,-2 L-5,0 L-15,0 L-17,-8 L-15,-20 Z" fill="url(#coat)"/>')
    p.append(cut("legNF"))
    p.append('<path d="M13,-22 L12,-9 L15,-2 L18,0 L9,0 L7,-9 L8,-22 Z" fill="url(#coat)"/>')
    p.append(cut("wingN"))
    p.append(f'<path d="{wing}" fill="url(#wing)"/>')
    p.append('<path d="M-6,-36 L-40,-50 M-6,-36 L-33,-44 M-6,-36 L-24,-38" fill="none" stroke="#2a0d0e" stroke-width="0.6"/>')
    p.append(cut("head"))
    p.append('<path d="M8,-32 C10,-38 12,-40 16,-42 L18,-34 Z" fill="url(#coat)"/>')
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append('<path d="M16,-46 L8,-54 L21,-48.6 Z M21,-48 L16,-56 L26,-48 Z" fill="#e6c98a"/>')
    p.append('<path d="M30,-36 L42,-36.6 M33,-36 L34,-34 L35.4,-36.2 M38,-36.4 L39,-34.6 L40,-36.4" fill="none" stroke="#f1e9d6" stroke-width="0.45"/></g>')
    p.append('<circle cx="24" cy="-34" r="7" fill="url(#eyeglow)" opacity="0.65"/>')
    p.append(eye(25, -43, 1.2, "#fff0b0"))
    p.append('<path d="M22,-45.4 L28,-43.4" stroke="#1f0808" stroke-width="0.8" stroke-linecap="round"/>')
    p.append(cut("wingN2"))
    p.append(rim("M-40,-65 C-26,-65 -12,-54 -5,-38"))
    return doc("幼龙 · 手绘立绘", grad("coat", "#b9544a", "#6b2a26") + grad("wing", "#8f3c36", "#3f1616") + glowdef("#ffcf6e"),
               "\n".join(p))


def priest():
    rng = random.Random(89)
    robe = ("M-8,-66 C-2,-71 8,-71 13,-66 C16,-46 19,-22 21,-3 L16,-7 L11,-1 L6,-6 L0,0 L-6,-6 L-11,-1 "
            "L-16,-6 C-14,-26 -11,-46 -8,-66 Z")
    p = [f'<g {INK}><path d="M26,-82 L26,-1" stroke="#b8ae94" stroke-width="2"/>'
         '<path d="M26,-90 C33,-92 35,-84 31,-81 L28,-83 L26,-79 L24,-83 L21,-81 C17,-84 19,-92 26,-90 Z" fill="#e6dcc6"/>'
         '<circle cx="23.6" cy="-86" r="0.9" fill="#1a1d10"/><circle cx="28.4" cy="-86" r="0.9" fill="#1a1d10"/></g>',
         '<circle cx="26" cy="-86" r="13" fill="url(#eyeglow)"/>',
         f'<g filter="url(#rough)" {INK}><path d="{robe}" fill="url(#coat)"/>']
    folds = fur(rng, (-16, -70, 21, -1), 90, lambda x, y: math.pi / 2, 6, shade("#1d2418", "#7d8a6a"), .5, .55)
    p.append(clipped("cr", robe, folds + '<path d="M-13,-44 L17,-44 L18,-40 L-13,-40 Z" fill="#c9b878"/>'))
    p.append('<path d="M-7,-68 C-4,-85 13,-85 14,-68 C10,-62 -4,-62 -7,-68 Z" fill="url(#hood)"/>')
    p.append('<path d="M11,-61 L20,-58 L25,-58 L25,-55 L17,-54 L9,-57 Z" fill="url(#coat)"/></g>')
    p.append(f'<g {INK}><path d="M-1,-76 C1,-83 11,-83 13,-77 L23,-71 L21,-66 L14,-67 L13,-62 L9,-64 L5,-62 L4,-67 C1,-69 -1,-72 -1,-76 Z" fill="#e6dcc6"/>'
             '<path d="M3,-82 C-1,-88 -7,-90 -13,-89 C-8,-85 -5,-81 0,-78 Z M10,-82 L14,-90 L15,-80 Z" fill="#cfc4aa"/>'
             '<path d="M15,-70 L21,-69" fill="none" stroke="#3a3424" stroke-width="0.5"/></g>')
    p.append(eye(8.6, -75.6, 1.25, "#e6ffcf"))
    p.append(rim("M-6,-70 C-3,-83 8,-85 13,-80", "#c1ffb0", .5, .6))
    return doc("龙骨祭司 · 手绘立绘", grad("coat", "#6f7d5c", "#232b1d") + grad("hood", "#4f5a40", "#232b1d") + glowdef("#c1ffb0"),
               "\n".join(p))


def sporeling():
    rng = random.Random(97)
    body = ("M-24,-1 C-28,-6 -25,-16 -19,-23 C-12,-33 11,-34 18,-24 C24,-16 27,-7 24,-1 "
            "C18,1 12,-1 6,0 C0,1 -6,-1 -12,0 C-17,1 -21,1 -24,-1 Z")
    p = ['<ellipse cx="0" cy="-0.6" rx="29" ry="3" fill="#12180e" opacity="0.7"/>']
    for x, y, r, st in ((-10, -41, 6.4, -28), (4, -46, 7.6, -33), (16, -39, 5.4, -27)):
        p.append(f'<path d="M{x},{y} C{x},{y + 6} {x * .6:.1f},{st + 4} {x * .5:.1f},{st}" stroke="#2f4426" stroke-width="2.4" fill="none"/>')
        p.append(f'<circle cx="{x}" cy="{y}" r="{r * 1.8}" fill="url(#eyeglow)" opacity="0.6"/>')
        p.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#sac)" stroke="#1d2c14" stroke-width="0.45"/>')
        p.append(f'<ellipse cx="{x - r * .3}" cy="{y - r * .35}" rx="{r * .3}" ry="{r * .2}" fill="#fff" opacity="0.65"/>')
    p.append(f'<g filter="url(#rough)"><path d="{body}" fill="url(#gel)" stroke="#121a0c" stroke-width="0.45"/></g>')
    spots = "".join(f'<circle cx="{rng.uniform(-25, 25):.1f}" cy="{rng.uniform(-32, -3):.1f}" r="{rng.uniform(.5, 2.2):.1f}" '
                    f'fill="{rng.choice(["#2a3a20", "#8fae5e", "#d6ff8a"])}" opacity="{rng.uniform(.3, .75):.2f}"/>' for _ in range(44))
    p.append(clipped("cs", body, spots))
    for _ in range(18):
        p.append(f'<circle cx="{rng.uniform(-28, 30):.1f}" cy="{rng.uniform(-62, -30):.1f}" r="{rng.uniform(.25, .6):.2f}" fill="#d6ff8a" opacity="0.8"/>')
    p.append('<path d="M3,-22 L12,-18.6 M22,-22 L14,-18.6" stroke="#10160a" stroke-width="1.3" stroke-linecap="round"/>')
    p.append(eye(8.6, -16.4, 1.5, "#f0ffbf") + eye(18.6, -16.4, 1.5, "#f0ffbf"))
    p.append('<path d="M7,-9 C10,-11.6 16,-11.6 19,-9" fill="none" stroke="#10160a" stroke-width="0.9" stroke-linecap="round"/>')
    p.append(rim("M-19,-22 C-13,-31 -3,-33 4,-31", "#e6f2c4", 1.2, 0.45))
    defs = ('<radialGradient id="gel" cx="0.42" cy="0.32" r="0.8"><stop offset="0" stop-color="#7f9c5c"/>'
            '<stop offset="0.55" stop-color="#46603a"/><stop offset="1" stop-color="#1a2614"/></radialGradient>'
            '<radialGradient id="sac" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#eaffb0"/>'
            '<stop offset="0.6" stop-color="#a9d460"/><stop offset="1" stop-color="#4f7a2c"/></radialGradient>' + glowdef("#d6ff8a"))
    return doc("孢囊妖 · 手绘立绘", defs, "\n".join(p))


BUILD = {
    "cinderhound": lambda: hound(101, "烬猎犬 · 手绘立绘", "#4a3a34", "#1a1210", "#ff9a3a", "#ffd98a", True),
    "lavahound": lambda: hound(103, "熔纹猎犬 · 手绘立绘", "#8a3a26", "#3a120c", "#ffb04a", "#fff0a0", False),
    "spider": lambda: spider(107, "幽林毒蛛 · 手绘立绘", "#6f5a86", "#241c2e", "#8fe08a", "#b6ff8f", False),
    "frostspider": lambda: spider(109, "冰晶蛛 · 手绘立绘", "#8fb4cc", "#2b3e51", "#a8ecff", "#e0fbff", True),
    "golem": lambda: colossus(113, "熔岩巨像 · 手绘立绘", "#6f4a42", "#231412", "#ff7a38", "#ffc46e", False),
    "treant": lambda: colossus(127, "苔甲树精 · 手绘立绘", "#6f5a40", "#2a2018", "#8fe07a", "#d8ff9e", True),
    "swarm": swarm, "imp": imp, "salamander": salamander, "wraith": wraith, "frostwisp": frostwisp,
    "yeti": yeti, "whelp": whelp, "priest": priest, "sporeling": sporeling,
    "dragonspawn": lambda: drake(131, "龙裔卫士 · 手绘立绘", "#b8505e", "#4d1a25", "#ff9f76", "#ffd6a0", False),
    "scaleguard": lambda: drake(137, "裂鳞卫 · 手绘立绘", "#8f4252", "#381420", "#ffc48a", "#ffe2b0", True),
}

if __name__ == "__main__":
    for name, fn in BUILD.items():
        s = fn()
        with open(os.path.join(OUT, f"{name}_body.svg"), "w", encoding="utf8", newline="\n") as f:
            f.write(s)
    print(len(BUILD), "monsters written")
