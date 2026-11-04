"""Generate hand-composed monster SVGs: authored silhouettes + scripted fur/ember detail.
Coordinates are monster-local units, feet at y=0, facing RIGHT (the game mirrors them)."""
import math
import random
import os

OUT = os.path.dirname(os.path.abspath(__file__))
INK = 'stroke="#120a0c" stroke-width="0.4" stroke-linejoin="round" stroke-linecap="round"'
ROUGH = '''<filter id="rough" x="-15%" y="-15%" width="130%" height="130%">
  <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G"/>
</filter>'''


def cut(name):
    """Part boundary: gen_puppets.py splits the drawing here."""
    return f"<!--CUT {name}-->"


def mix(a, b, t):
    ca = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ca, cb))


def fur(rng, box, n, angle, length, color, width=0.32, opacity=0.8):
    """Short curved strokes inside box; angle(x, y) and color(x, y) shape the coat."""
    x0, y0, x1, y1 = box
    out = []
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        a = angle(x, y) + rng.uniform(-0.3, 0.3)
        ln = length * rng.uniform(0.6, 1.3)
        dx, dy = math.cos(a) * ln, math.sin(a) * ln
        bend = rng.uniform(-0.25, 0.25) * ln
        out.append(
            f'<path d="M{x:.1f},{y:.1f}q{dx * .5 - dy * bend / ln:.2f},{dy * .5 + dx * bend / ln:.2f} '
            f'{dx:.2f},{dy:.2f}" stroke="{color(x, y, rng)}"/>')
    return f'<g fill="none" stroke-width="{width}" stroke-linecap="round" opacity="{opacity}">' + "".join(out) + "</g>"


def tufts(rng, pts, per, length, angle, color, width=0.5):
    """Hair breaking the silhouette, spaced along a polyline."""
    out = []
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        for _ in range(per):
            t = rng.random()
            x, y = ax + (bx - ax) * t, ay + (by - ay) * t
            a = angle + rng.uniform(-0.35, 0.35)
            ln = length * rng.uniform(0.6, 1.3)
            out.append(f'<path d="M{x:.1f},{y:.1f}l{math.cos(a) * ln:.2f},{math.sin(a) * ln:.2f}"/>')
    return f'<g fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round">' + "".join(out) + "</g>"


def clipped(cid, d, inner):
    return f'<clipPath id="{cid}"><path d="{d}"/></clipPath><g clip-path="url(#{cid})">{inner}</g>'


def doc(comment, defs, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -100 100 100" width="800" height="800">\n'
            f'<!-- {comment} -->\n<defs>{ROUGH}{defs}</defs>\n{body}\n</svg>\n')


def wolf():
    rng = random.Random(11)
    body = ("M18,-44 C8,-47.5 -6,-45.5 -16,-42.5 C-22,-40.5 -25.5,-36 -25.5,-31 C-25.5,-27 -23,-24 -20,-22 "
            "L-15,-24 L-12,-21.6 L-9,-24.4 L-6,-22.6 L-3,-25 L0,-23.2 L3,-25.4 L6,-23.8 "
            "C10,-24 13,-22.6 15,-20.6 C19,-24 22,-30 23,-36 C24,-40 22,-43 18,-44 Z")
    mane = ("M6,-44.5 L8.5,-50 L11.5,-46.8 L14,-54 L17.5,-48.6 L20.5,-53.6 L23,-47 L27,-48.4 L26,-42 L29.5,-38 "
            "L25,-36.4 L26.4,-31 L21.6,-30.4 L22.6,-25 L18,-27.4 L16,-22 L13,-27 L9.4,-24.6 L8.6,-31 L4,-30 L6.6,-36 L2,-39 Z")
    head = ("M21.6,-47.6 C25.6,-51.4 31,-50.6 33.2,-46.6 L40.4,-43.8 C42,-43 42,-41.2 40.8,-40.6 "
            "L34.4,-39.2 C30.4,-37.6 26,-36.8 23.6,-38 C21.6,-40.6 20.6,-44.6 21.6,-47.6 Z")
    jaw = "M26,-37.8 L38.4,-36 C39,-35 38,-34 36.4,-34 L28,-34.4 C25.8,-35 24.8,-36.4 26,-37.8 Z"
    hind = ("M-21.6,-37 C-13.6,-37.4 -11,-30.6 -12.4,-25 L-15.4,-14.4 L-11.4,-3 L-8,-1.8 L-7.6,0 L-15,0 "
            "L-20.4,-11.6 C-24.6,-18 -26.6,-29 -21.6,-37 Z")
    front = ("M7.6,-31 C12,-31.4 15,-28.6 14.8,-24 L13.6,-9 L15.4,-3 L19,-1.8 L19.2,0 L11,0 L9.8,-8.6 "
             "C9.4,-16 6.4,-24 7.6,-31 Z")
    tail = ("M-23,-39 C-31,-40 -38,-34 -41,-25 L-38,-26.6 L-39,-20.6 L-35,-25 L-34.6,-19.6 L-31.4,-25.6 "
            "C-29,-30 -26,-33 -21.6,-34 Z")

    def coat(x, y, r):
        t = min(1, max(0, (y + 48) / 26))
        return mix(mix("#b3bbc7", "#30353e", t), r.choice(["#14171c", "#d7dde5", "#5d6673"]), 0.32)

    def mane_c(x, y, r):
        return mix("#e4e8ee", "#59616e", min(1, max(0, (y + 54) / 30)) * r.uniform(0.6, 1))

    back = lambda x, y: math.pi + 0.12            # lies toward the tail
    down = lambda x, y: math.pi * 0.62            # ruff falls down and back
    p = []
    p.append(f'<g filter="url(#rough)" {INK}>')
    p.append(cut("legFH"))
    p.append(f'<g transform="translate(-6,-0.5)"><path d="{hind}" fill="#1c1f26"/></g>')
    p.append(cut("legFF"))
    p.append(f'<g transform="translate(7,-0.5)"><path d="{front}" fill="#1c1f26"/></g>')
    p.append(cut("tail"))
    p.append(f'<path d="{tail}" fill="url(#coat)"/>')
    p.append(clipped("ct", tail, fur(rng, (-42, -41, -21, -19), 90, lambda x, y: 2.5, 2.4, coat)))
    p.append(cut("body"))
    p.append(f'<path d="{body}" fill="url(#coat)"/>')
    p.append(clipped("cb", body, fur(rng, (-26, -48, 24, -21), 430, back, 2.6, coat)))
    p.append(cut("legNH"))
    p.append(f'<path d="{hind}" fill="url(#coat)"/>')
    p.append(clipped("ch", hind, fur(rng, (-27, -38, -8, 0), 150, lambda x, y: 1.9, 2.0, coat)))
    p.append(cut("legNF"))
    p.append(f'<path d="{front}" fill="url(#coat)"/>')
    p.append(clipped("cf", front, fur(rng, (6, -32, 20, 0), 100, lambda x, y: 1.75, 1.8, coat)))
    p.append(cut("chest"))
    p.append(f'<path d="M26,-49 L28.4,-56.4 L31,-49.6 Z" fill="#23262e"/>')
    p.append(f'<path d="{mane}" fill="url(#mane)"/>')
    p.append(clipped("cm", mane, fur(rng, (2, -54, 30, -22), 300, down, 3.0, mane_c, 0.36, 0.9)))
    p.append(cut("jaw"))
    p.append(f'<path d="{jaw}" fill="#2c2f37"/>')
    p.append('<path d="M26.6,-38.4 L39.6,-40.4 L38,-36.2 L26.6,-37 Z" fill="#4a0f16" stroke="none"/>')
    p.append(cut("head"))
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(clipped("cd", head, fur(rng, (20, -51, 42, -37), 130, lambda x, y: math.pi - 0.1, 1.5, coat, 0.26)))
    p.append('<path d="M23.4,-47.6 L22.6,-57 L28.6,-50 Z" fill="url(#coat)"/>')
    p.append('<path d="M24.2,-49 L23.6,-54.2 L27,-50 Z" fill="#5a2a30" stroke="none"/>')
    p.append("</g>")
    p.append(cut("back"))
    p.append(tufts(rng, [(-24, -40), (-12, -44), (2, -46), (12, -48)], 16, 2.4, -2.3, "#8a92a0"))
    p.append(cut("face"))
    p.append(f'<g {INK}>')
    for tx, ty, h in ((37.6, -40.2, 2.4), (34.6, -39.6, 1.8), (31, -38.8, 1.4)):
        p.append(f'<path d="M{tx - .7},{ty} L{tx},{ty + h} L{tx + .7},{ty} Z" fill="#f1e9d6" stroke-width="0.2"/>')
    for tx, ty, h in ((36.6, -35.8, 2.2), (32.6, -35.6, 1.5)):
        p.append(f'<path d="M{tx - .6},{ty} L{tx},{ty - h} L{tx + .6},{ty} Z" fill="#e6dcc6" stroke-width="0.2"/>')
    p.append('<ellipse cx="41" cy="-42.2" rx="1.4" ry="1.1" fill="#0b0a0d"/>')
    p.append('<path d="M28.4,-46.8 L34,-44.4" fill="none" stroke="#0c0d11" stroke-width="1"/>')
    p.append("</g>")
    p.append('<circle cx="31.4" cy="-44.7" r="4.6" fill="url(#eyeglow)"/>')
    p.append('<path d="M29.4,-45.4 C30.8,-45.8 32.4,-45 33.2,-44 C31.8,-43.6 30.2,-44 29.4,-45.4 Z" fill="#c8fbff"/>')
    p.append('<circle cx="31.5" cy="-44.7" r="0.42" fill="#07242c"/>')
    p.append(cut("rim"))
    p.append('<g fill="none" stroke-linecap="round">'
             '<path d="M-24,-39.6 C-14,-44.4 2,-46.4 10,-46" stroke="#ffb878" stroke-width="0.55" opacity="0.7"/>'
             '<path d="M22.6,-48 C25.6,-51 30,-50.8 32.6,-47.6" stroke="#ffc896" stroke-width="0.45" opacity="0.7"/>'
             '<path d="M16,-23 L14.4,-8" stroke="#9fc4ff" stroke-width="0.4" opacity="0.45"/></g>')
    defs = ('<linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#8f97a4"/><stop offset="0.5" stop-color="#4e5561"/>'
            '<stop offset="1" stop-color="#1f2229"/></linearGradient>'
            '<linearGradient id="mane" x1="0" y1="0" x2="0.3" y2="1">'
            '<stop offset="0" stop-color="#d2d8e0"/><stop offset="1" stop-color="#454c58"/></linearGradient>'
            '<radialGradient id="eyeglow"><stop offset="0" stop-color="#8ff0ff" stop-opacity="0.9"/>'
            '<stop offset="1" stop-color="#8ff0ff" stop-opacity="0"/></radialGradient>')
    return doc("灰鬃狼 · 手绘立绘：本地坐标，脚底 y=0，面朝右", defs, "\n".join(p))


def slime():
    rng = random.Random(23)
    body = ("M-25,-1 C-29,-5 -26,-15 -20,-23 C-13,-34 11,-35.5 19,-25 C25,-17 28,-7 25,-1 "
            "C21,1 16,-1 12,0 C8,1 4,-1 0,0 C-5,1 -9,-1 -13,0 C-17,1 -21,1 -25,-1 Z")
    p = ['<ellipse cx="0" cy="-0.6" rx="31" ry="3.4" fill="#16141a" opacity="0.75"/>']
    p.append(f'<g filter="url(#rough)"><path d="{body}" fill="url(#gel)" stroke="#120d12" stroke-width="0.45"/></g>')
    inner = ['<ellipse cx="-1" cy="-11" rx="17" ry="11" fill="url(#core)"/>']
    for _ in range(46):                                   # embers suspended in the gel
        x, y = rng.gauss(-1, 9), rng.gauss(-11, 5.5)
        r = rng.uniform(0.18, 0.75)
        c = rng.choice(["#ffd27a", "#ff9a52", "#ff6a2a"])
        inner.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="{c}"/>')
    for _ in range(60):                                   # soot flakes on the skin
        x, y = rng.uniform(-25, 25), rng.uniform(-33, -2)
        s = rng.uniform(0.4, 1.3)
        inner.append(f'<path d="M{x:.1f},{y:.1f}l{s:.1f},{s * .4:.1f}l{-s * .3:.1f},{s * .7:.1f}Z" '
                     f'fill="#17151a" opacity="{rng.uniform(.35, .8):.2f}"/>')
    for x, w in ((-14, 3.0), (-3, 2.2), (9, 2.8), (18, 1.8)):   # drips
        inner.append(f'<path d="M{x - w},-6 C{x - w},-2 {x - w * .4},1 {x},1 C{x + w * .4},1 {x + w},-2 {x + w},-6 Z" '
                     f'fill="#3a3942" opacity="0.7"/>')
    p.append(clipped("cs", body, "".join(inner)))
    p.append('<path d="M-19,-21 C-14,-30 -4,-32.4 3,-31" fill="none" stroke="#e8e6ea" stroke-width="1.5" '
             'stroke-linecap="round" opacity="0.5"/>')
    p.append('<ellipse cx="-13" cy="-22" rx="2.2" ry="1.2" fill="#fff" opacity="0.55" transform="rotate(-38 -13 -22)"/>')
    p.append('<path d="M-25.6,-6 C-27,-13 -23,-20 -19.6,-24" fill="none" stroke="#ffb878" stroke-width="0.6" opacity="0.7"/>')
    p.append('<path d="M3,-22 L13,-18.8 M23,-22.4 L14.6,-18.8" stroke="#0e0a0d" stroke-width="1.5" stroke-linecap="round"/>')
    for cx in (8.4, 19):
        p.append(f'<circle cx="{cx}" cy="-16.8" r="5" fill="url(#eyeglow)"/>')
        p.append(f'<ellipse cx="{cx}" cy="-16.8" rx="2" ry="1.3" fill="#ffe7b0"/>')
        p.append(f'<ellipse cx="{cx + .4}" cy="-16.8" rx="0.5" ry="1" fill="#2a1206"/>')
    p.append('<path d="M6,-9.6 L8,-11 L10,-9.8 L12.4,-11.2 L14.6,-9.8 L17,-11 L19.6,-9.4 C15,-6.6 10,-6.6 6,-9.6 Z" '
             'fill="#190a08" stroke="#0e0a0d" stroke-width="0.35"/>')
    p.append('<path d="M6.6,-9.4 C10,-7.2 15,-7.2 19,-9.2" fill="none" stroke="#ff6a2a" stroke-width="0.4" opacity="0.8"/>')
    defs = ('<radialGradient id="gel" cx="0.42" cy="0.32" r="0.8">'
            '<stop offset="0" stop-color="#8b8892"/><stop offset="0.55" stop-color="#4f4d57"/>'
            '<stop offset="1" stop-color="#1e1c22"/></radialGradient>'
            '<radialGradient id="core"><stop offset="0" stop-color="#ff8a3a" stop-opacity="0.85"/>'
            '<stop offset="0.5" stop-color="#b8431c" stop-opacity="0.45"/>'
            '<stop offset="1" stop-color="#5a1c10" stop-opacity="0"/></radialGradient>'
            '<radialGradient id="eyeglow"><stop offset="0" stop-color="#ffb060" stop-opacity="0.9"/>'
            '<stop offset="1" stop-color="#ffb060" stop-opacity="0"/></radialGradient>')
    return doc("灰烬黏兽 · 手绘立绘：本地坐标，脚底 y=0，面朝右", defs, "\n".join(p))


def rat():
    rng = random.Random(37)
    body = ("M15,-33 C6,-41 -12,-41 -21,-33 C-27,-27 -27,-17 -21,-12.6 L-16,-14 L-13,-11.6 L-9,-13.6 L-5,-11.8 "
            "L-1,-13.4 L3,-12 L7,-13.6 C12,-13.4 16,-15 19,-19 C21,-24 19,-30 15,-33 Z")
    head = ("M12,-34.6 C17,-38.6 23,-37.6 26,-33.6 L36.4,-27 C37.6,-26 37,-24.4 35.4,-24.4 "
            "L27,-23 C21,-20.6 14,-22 11.6,-26 C10,-29 10.6,-32.6 12,-34.6 Z")
    hind = ("M-21,-27 C-13,-29 -9,-23 -11,-18 L-15,-9 L-11,-2.4 L-7,-1.4 L-7,0 L-15,0 L-20,-7 C-24,-12 -25,-21 -21,-27 Z")
    front = "M9,-20 C12.4,-20.4 14,-18 13.4,-15 L12.4,-7 L14.4,-2.4 L17.4,-1.4 L17.4,0 L10.6,0 L9.4,-7 C9,-11 8,-16 9,-20 Z"

    def coat(x, y, r):
        t = min(1, max(0, (y + 40) / 28))
        return mix(mix("#a58d6f", "#2d2118", t), r.choice(["#120c09", "#c7ae8a", "#5a4634"]), 0.34)

    tail_pts = [(-23, -21), (-32, -19), (-40, -13), (-45, -6), (-41, -2), (-34, -3)]
    td = "M-23,-21 C-33,-22 -42,-15 -45,-7 C-46,-2 -40,-1 -34,-3"
    p = [cut("tail"), f'<path d="{td}" fill="none" stroke="#120a0c" stroke-width="2.6" stroke-linecap="round"/>',
         f'<path d="{td}" fill="none" stroke="#9c7a70" stroke-width="1.9" stroke-linecap="round"/>']
    for (ax, ay), (bx, by) in zip(tail_pts, tail_pts[1:]):       # scaly rings
        for k in range(4):
            t = k / 4
            p.append(f'<circle cx="{ax + (bx - ax) * t:.1f}" cy="{ay + (by - ay) * t:.1f}" r="0.5" fill="#5a403a"/>')
    p.append(f'<g filter="url(#rough)" {INK}>')
    p.append(cut("legFH"))
    p.append(f'<g transform="translate(-6,-0.4)"><path d="{hind}" fill="#17110d"/></g>')
    p.append(cut("legFF"))
    p.append(f'<g transform="translate(7,-0.4)"><path d="{front}" fill="#17110d"/></g>')
    p.append(cut("body"))
    p.append(f'<path d="{body}" fill="url(#coat)"/>')
    ribs = "".join(
        f'<path d="M{x},-35 C{x + 5},-30 {x + 5},-22 {x + 1.6},-16.6" fill="none" stroke="#0f0a08" stroke-width="2.4"/>'
        f'<path d="M{x},-34.6 C{x + 4.2},-29.6 {x + 4.2},-22.4 {x + 1.2},-17.4" fill="none" stroke="#d9cdb6" stroke-width="1"/>'
        for x in (-11, -6, -1, 4))
    p.append(clipped("cb", body, fur(rng, (-27, -41, 21, -11), 340, lambda x, y: math.pi + 0.1, 2.3, coat) + ribs))
    p.append(cut("legNH"))
    p.append(f'<path d="{hind}" fill="url(#coat)"/>')
    p.append(clipped("ch", hind, fur(rng, (-26, -29, -6, 0), 90, lambda x, y: 1.9, 1.6, coat)))
    p.append(cut("legNF"))
    p.append(f'<path d="{front}" fill="url(#coat)"/>')
    p.append(cut("head"))
    p.append('<path d="M9,-37.6 C7.4,-42.6 12,-45.6 15.6,-42.6 C17.6,-40.6 16.6,-36.6 14,-35.6 Z" fill="#5a4032"/>')
    p.append('<path d="M10.6,-38 C10,-41.4 13,-43 15,-41.2 C15.8,-39.6 15,-37.4 13.6,-36.8 Z" fill="#a86a64" stroke="none"/>')
    p.append(f'<path d="{head}" fill="url(#coat)"/>')
    p.append(clipped("cd", head, fur(rng, (10, -38, 37, -21), 120, lambda x, y: math.pi - 0.45, 1.4, coat, 0.26)))
    p.append("</g>")
    p.append(cut("back"))
    p.append(tufts(rng, [(-21, -33), (-10, -39), (4, -39), (14, -34)], 12, 2.2, -1.9, "#7d6850", 0.45))
    p.append(cut("face"))
    p.append(f'<g {INK}>')
    p.append('<ellipse cx="36.2" cy="-26" rx="1.3" ry="1" fill="#b56d6a"/>')
    p.append('<path d="M30.8,-24 L31.2,-20.8 L32.8,-20.8 L32.6,-24 Z" fill="#e6c97a" stroke-width="0.25"/>')
    p.append("</g>")
    p.append('<g fill="none" stroke="#d9cdb6" stroke-width="0.2" opacity="0.8">'
             '<path d="M32,-26.6 C37,-29 41,-29.6 44,-29"/><path d="M32,-25.8 C37,-26.4 41,-25.6 44.6,-24"/>'
             '<path d="M31.6,-25 C35,-23.6 38,-22 41,-19.6"/></g>')
    p.append('<circle cx="23.6" cy="-31.4" r="3.8" fill="url(#eyeglow)"/>')
    p.append('<ellipse cx="23.6" cy="-31.4" rx="1.4" ry="1.1" fill="#ffd27a" stroke="#120a0c" stroke-width="0.3"/>')
    p.append('<circle cx="23.9" cy="-31.4" r="0.5" fill="#1a0d04"/>')
    p.append(cut("rim"))
    p.append('<path d="M-22,-31 C-13,-39.6 6,-40.6 13,-35.4" fill="none" stroke="#ffb878" stroke-width="0.5" opacity="0.65"/>')
    defs = ('<linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#83705a"/><stop offset="0.55" stop-color="#4a392b"/>'
            '<stop offset="1" stop-color="#1c1410"/></linearGradient>'
            '<radialGradient id="eyeglow"><stop offset="0" stop-color="#ffcf7a" stop-opacity="0.85"/>'
            '<stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>')
    return doc("荒原骨鼠 · 手绘立绘：本地坐标，脚底 y=0，面朝右", defs, "\n".join(p))


if __name__ == "__main__":
    for name, fn in (("wolf", wolf), ("slime", slime), ("rat", rat)):
        s = fn()
        with open(f"{OUT}/{name}_body.svg", "w", encoding="utf8", newline="\n") as f:
            f.write(s)
        print(name, len(s))
