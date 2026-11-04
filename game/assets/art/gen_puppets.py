"""Split the monster drawings into parts and write the rig table.
Run gen_heroes.py first, then: python gen_puppets.py -> <id>_<part>.svg here,
../../js/puppet-data.js and ../../js/art-bundle.js.
Art faces right, feet at y=0. A limb is [root, joint, end] in the same coordinates."""
import glob
import json
import os
import re

import gen_bosses as B
import gen_monsters as M
import gen_monsters2 as M2

HERE = os.path.dirname(os.path.abspath(__file__))
BOSS_FIT = 0.88  # 首领内容缩进画框，游戏里用 ART_SCALE 放大回去


def off(limb, dx, dy):
    return [[x + dx, y + dy] for x, y in limb]


def quad(head, hind, front, far=(-6, 7), jaw=None, tail=None, wings=None, center=(0, -30), stride=9, lift=5, cycle=42, bob=1.1):
    r = {"kind": "quad", "center": center, "stride": stride, "lift": lift, "cycle": cycle, "bob": bob, "limbs": {
        "legNH": {"pts": hind, "ph": 0}, "legNF": {"pts": front, "ph": .5},
        "legFH": {"pts": off(hind, far[0], -.5), "ph": .5}, "legFF": {"pts": off(front, far[1], -.5), "ph": 0}},
        "rots": {"head": ["head", head], "face": ["head", head], "face2": ["head", head]}}
    if jaw:
        r["rots"]["jaw"] = ["jaw", jaw]
        r["rots"]["jaw2"] = ["jaw", jaw]
    if tail:
        r["rots"]["tail"] = ["tail", tail]
    for n, pv in (wings or {}).items():
        r["rots"][n] = ["wing", pv]
    return r


def biped(head, legF, legN, armF=None, armN=None, center=(0, -45), stride=8, lift=5, cycle=44, bob=1.4, tail=None, rots=None):
    r = {"kind": "biped", "center": center, "stride": stride, "lift": lift, "cycle": cycle, "bob": bob,
         "limbs": {"legF": {"pts": legF, "ph": .5}, "legN": {"pts": legN, "ph": 0}},
         "rots": {"head": ["head", head], "face": ["head", head], "head0": ["head", head]}}
    if armF:
        r["limbs"]["armF"] = {"pts": armF, "arm": 1, "ph": 0}
    if armN:
        r["limbs"]["armN"] = {"pts": armN, "arm": 1, "ph": .5}
    if tail:
        r["rots"]["tail"] = ["tail", tail]
    r["rots"].update(rots or {})
    return r


def spider():
    r = {"kind": "spider", "center": (-6, -22), "stride": 0, "lift": 0, "cycle": 34, "bob": .9, "limbs": {}, "rots": {}}
    hips = {"lf": ((4, -24), (1, -25), (-1, -25), (-3, -24)), "ln": ((8, -19), (5, -18), (1, -18), (-2, -18))}
    for side, pts in hips.items():
        for i, h in enumerate(pts):
            r["rots"][f"{side}{i}"] = ["leg", h, (i % 2) * .5 + (.25 if side == "lf" else 0)]
    return r


def drake_rig(wep):
    return biped((2, -64), [[-3, -31], [-9, -16], [-9, -1]], [[5, -31], [3, -17], [8, -1]], tail=(-8, -30),
                 rots={"wep": ["wep", wep], "armN": ["arm", (10, -57)]})


COLOSSUS = dict(armF=[[-24, -68], [-33, -42], [-30, -14]], armN=[[22, -68], [32, -42], [30, -14]], stride=6, lift=4, cycle=46, bob=1.8)
RIGS = {
    "wolf": quad((22, -42), [[-19, -32], [-15.4, -14.4], [-10, -1]], [[11, -29], [12, -12], [15, -1]], jaw=(26, -38), tail=(-23, -37)),
    "rat": quad((13, -30), [[-19, -24], [-15, -9], [-10, -1]], [[11, -19], [11, -7], [14.6, -1]], far=(-6, 7), tail=(-23, -21), stride=7, lift=3.4, cycle=30, bob=.7),
    "cinderhound": quad((18, -38), [[-20, -31], [-15.4, -14], [-10, -1]], [[11, -29], [11.6, -9], [15, -1]], jaw=(25, -35), tail=(-24, -33)),
    "salamander": {"kind": "quad", "center": (-8, -18), "stride": 6, "lift": 3, "cycle": 26, "bob": .4, "limbs": {
        "legFH": {"pts": [[-23, -16], [-27, -7], [-25, -1]], "ph": .5}, "legFF": {"pts": [[6, -16], [2, -7], [4, -1]], "ph": 0},
        "legNH": {"pts": [[-14, -16], [-11, -7], [-8, -1]], "ph": 0}, "legNF": {"pts": [[15, -16], [18, -7], [21, -1]], "ph": .5}},
        "rots": {"head": ["head", (10, -23)]}},
    "whelp": quad((13, -36), [[-12, -20], [-14, -8], [-9, -1]], [[10, -22], [10, -9], [14, -1]], far=(-5, -5), tail=(-18, -24),
                  wings={"wingN": (-6, -35), "wingN2": (-6, -35), "wingF": (4, -38)}, center=(-2, -26), stride=6, lift=4, cycle=30),
    "imp": biped((1, -52), [[-3, -31], [-8, -17], [-8, -1]], [[4, -31], [3, -17], [7, -1]], center=(0, -40), stride=6, lift=4, cycle=30, tail=(-5, -30),
                 rots={"wingN": ["wing", (-8, -49)], "armN": ["arm", (7, -49)], "armN2": ["arm", (7, -49)], "armF": ["armf", (-6, -50)]}),
    "dragonspawn": drake_rig((24, -50)),
    "scaleguard": drake_rig((30, -50)),
    "yeti": biped((6, -68), [[-11, -26], [-11, -13], [-9, -1]], [[8, -26], [8, -13], [11, -1]],
                  armF=[[-18, -68], [-30, -44], [-30, -15]], armN=[[16, -68], [30, -44], [31, -15]], stride=6, lift=4, cycle=46, bob=1.8),
    "golem": biped((3, -73), [[-8, -30], [-8, -15], [-7, -1]], [[8, -30], [8, -15], [10, -1]], **COLOSSUS),
    "treant": biped((3, -73), [[-8, -30], [-8, -15], [-7, -1]], [[8, -30], [8, -15], [10, -1]], **COLOSSUS),
    "spider": spider(), "frostspider": spider(),
    "ashlord": biped((2, -78), [[-11, -30], [-11, -15], [-10, -1]], [[11, -30], [11, -15], [13, -1]],
                     armF=[[-26, -72], [-42, -46], [-42, -12]], armN=[[26, -76], [43, -48], [43, -12]], stride=6, lift=4, cycle=50, bob=2),
    "forestking": biped((4, -74), [[-13, -32], [-12, -16], [-12, -1]], [[11, -32], [11, -16], [14, -1]],
                        armF=[[-24, -70], [-41, -44], [-44, -12]], armN=[[23, -70], [41, -44], [44, -12]], stride=6, lift=4, cycle=50, bob=2),
    "magma": quad((20, -52), [[-34, -36], [-27, -13], [-22, -1]], [[15, -36], [17, -13], [24, -1]], far=(-9, 10), jaw=(24, -42),
                  center=(-6, -44), stride=8, lift=5, cycle=52, bob=1.6),
    "abyssdragon": quad((26, -78), [[-17, -30], [-19, -12], [-13, -1]], [[11, -30], [9, -12], [15, -1]], far=(-8, -8), tail=(-22, -32),
                        wings={"wingN": (-6, -54), "wingN2": (-6, -54), "wingF": (3, -56)}, center=(0, -44), stride=7, lift=5, cycle=50, bob=1.6),
}
RIGS["lavahound"] = RIGS["cinderhound"]
WARPS = {"slime": "blob", "sporeling": "blob", "wraith": "robe", "frostwisp": "robe", "priest": "robe", "frostqueen": "robe", "swarm": "swarm"}


def split(svg):
    """Cut one drawing at its sentinels; groups left open are closed and reopened in the next part."""
    head, rest = svg.split("</defs>\n", 1)
    body = rest.rsplit("</svg>", 1)[0]
    out, name, stack, buf = [], "body", [], ""
    for tok in re.split(r"(<!--CUT \w+-->|<g\b[^>]*>|</g>)", body):
        m = re.fullmatch(r"<!--CUT (\w+)-->", tok)
        if m:
            out.append((name, buf + "</g>" * len(stack)))
            name, buf = m.group(1), "".join(stack)
            continue
        if tok.startswith("<g"):
            stack.append(tok)
        elif tok == "</g>":
            stack.pop()
        buf += tok
    out.append((name, buf))
    return head + "</defs>\n", [(n, b) for n, b in out if re.search(r"<(path|circle|ellipse|rect|polygon)\b", b)]


def main():
    builders = {"wolf": M.wolf, "slime": M.slime, "rat": M.rat}
    builders.update(M2.BUILD)
    bosses = {"ashlord": B.ashlord, "forestking": B.forestking, "magma": B.magma, "frostqueen": B.frostqueen, "abyssdragon": B.abyssdragon}
    builders.update(bosses)
    for f in glob.glob(os.path.join(HERE, "*.svg")):
        if not os.path.basename(f).startswith("hero_"):
            os.remove(f)
    table = {}
    for mid, fn in builders.items():
        head, parts = split(fn())
        k = BOSS_FIT if mid in bosses else 1
        merged = {}
        for n, b in parts:  # 同名分段（body 前的背景层除外）保持绘制顺序，各自成件
            merged[n] = merged.get(n, "") + b
        names = list(merged)
        for n, b in merged.items():
            inner = f'<g transform="scale({k})">{b}</g>' if k != 1 else b
            with open(os.path.join(HERE, f"{mid}_{n}.svg"), "w", encoding="utf8", newline="\n") as f:
                f.write(head + inner + "\n</svg>\n")
        rig = json.loads(json.dumps(RIGS.get(mid, {})))
        if k != 1 and rig:
            rig["center"] = [v * k for v in rig["center"]]
            for spec in rig["limbs"].values():
                spec["pts"] = [[x * k, y * k] for x, y in spec["pts"]]
            for spec in rig["rots"].values():
                spec[1] = [v * k for v in spec[1]]
        rig["parts"] = names
        if mid in WARPS:
            rig["warp"] = WARPS[mid]
        table[mid] = rig
    js = ("/* 由 assets/art/gen_puppets.py 生成，别手改 */\n(function () {\n  var G = (window.G = window.G || {});\n  G.PUPPETS = "
          + json.dumps(table, ensure_ascii=False, separators=(",", ":")) + ";\n})();\n")
    with open(os.path.join(HERE, "..", "..", "js", "puppet-data.js"), "w", encoding="utf8", newline="\n") as f:
        f.write(js)
    print(len(table), "monsters,", sum(len(t["parts"]) for t in table.values()), "parts")
    bundle()


def bundle():
    """All SVGs in one script: data URLs don't taint canvases, so file:// behaves like http."""
    art = {}
    for f in sorted(glob.glob(os.path.join(HERE, "*.svg"))):
        with open(f, encoding="utf8") as fh:
            art[os.path.basename(f)[:-4]] = re.sub(r">\s+<", "><", fh.read())
    js = ("/* 由 assets/art/gen_puppets.py 生成，别手改 */\n(function () {\n  var G = (window.G = window.G || {});\n  G.ART_SVG = "
          + json.dumps(art, ensure_ascii=False, separators=(",", ":")) + ";\n})();\n")
    with open(os.path.join(HERE, "..", "..", "js", "art-bundle.js"), "w", encoding="utf8", newline="\n") as f:
        f.write(js)
    print(len(art), "svgs,", len(js) // 1024, "KB bundled")


if __name__ == "__main__":
    main()
