"""Pack six HM08 heads, sparse facial targets and one hand. See docs/portraits.md."""

from array import array
import argparse
import gzip
import json
import math
import statistics
import struct
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("mpfb_data", type=Path)
parser.add_argument("system_assets", type=Path)
args = parser.parse_args()
M = args.mpfb_data
outdir = Path(__file__).resolve().parents[1] / "web/public/art"

base = []
uv = []
quads = []
for line in open(M / "3dobjs/base.obj"):
    t = line.split()
    if not t:
        continue
    if t[0] == "v":
        base.append(tuple(map(float, t[1:])))
    if t[0] == "vt":
        uv.append(tuple(map(float, t[1:])))
    if t[0] == "f":
        quads.append(tuple(tuple(int(k) - 1 for k in w.split("/")[:2]) for w in t[1:]))
    if t[:2] == ["g", "helper-tights"]:
        break


def delta(n):
    out = {}
    for s in gzip.open(M / ("targets/" + n + ".target.gz"), "rt"):
        if s.startswith("#") or not s.strip():
            continue
        i, *xyz = s.split()
        out[int(i)] = tuple(map(float, xyz))
    return out


def add(b, d, w=1):
    a = b.copy()
    for i, x in d.items():
        a[i] = tuple(y * w + z for y, z in zip(x, b[i]))
    return a


groups = json.load(open(M / "mesh_metadata/basemesh_vertex_groups.json"))


def vertices(name):
    return [i for a, b in groups[name] for i in range(a, b + 1)]


def centroid(p):
    return tuple(map(statistics.mean, zip(*p)))


def point(p, n):
    return centroid([p[i] for i in vertices(n)])


def mul(p, s):
    return tuple(x * s for x in p)


def plus(*vs):
    return tuple(map(sum, zip(*vs)))


def sculpt(code):
    woman = code in ["rA", "bP"]
    lord = code == "rK"
    age = dict(rK=0.126, bK=0.275, bA=0.02, rA=0.005, rP=0.014, bP=0)[code]
    m = "macrodetails/asian-" + ("female" if woman else "male") + "-"
    p = add(add(base, delta(m + "young"), 1 - age), delta(m + "old"), age)

    def move(name, amt):
        nonlocal p
        p = add(p, delta(name), amt)

    move("head/head-fat-decr", 0.33 if woman else 0.29)
    move("chin/chin-width-decr", 0.57 if woman else 0.23 if lord else 0.411)
    move("chin/chin-triangle", 0.28 if woman else 0.158)
    move("chin/chin-height-decr", 0.26 if woman else 0.109)
    move("chin/chin-prominent-incr", 0.15)
    move("nose/nose-scale-depth-incr", 0.107 if woman else 0.332)
    move("nose/nose-nostrils-width-decr", 0.405)
    move("nose/nose-scale-horiz-decr", 0.53 if woman else 0.365)
    move("nose/nose-scale-vert-decr", 0.44 if woman else 0.23)
    move("nose/nose-point-width-decr", 0.21)
    move("mouth/mouth-scale-horiz-decr", 0.305 if woman else 0.14)
    move("mouth/mouth-scale-vert-decr", 0.29 if woman else 0.36)
    move("mouth/mouth-angles-up", 0.26 if code == "rA" else 0.11)
    move("mouth/mouth-trans-up", 0.34 if woman else 0.246)
    move(
        "head/head-"
        + dict(
            rK="square",
            bK="rectangular",
            rA="oval",
            bA="diamond",
            rP="invertedtriangular",
            bP="invertedtriangular",
        )[code],
        0.275,
    )
    for side in ["l", "r"]:
        move("cheek/" + side + "-cheek-bones-incr", 0.16 if lord else 0.09)
        move("eyes/" + side + "-eye-scale-incr", 0.924 if woman else 0.795)
        for i in "123":
            move(
                "eyes/" + side + "-eye-height" + i + "-incr",
                (0.605 if woman else 0.39) * (1 if i == "2" else 0.68),
            )
        move(
            "eyes/" + side + "-eye-corner2-up", 0.545 if code in ["bP", "rP"] else 0.421
        )
        move("eyes/" + side + "-eye-corner1-down", 0.155)
    eye = point(p, "joint-l-eye")
    sc = 0.215 / (max(y for _, y, _ in p[:13380]) - eye[1])
    scaleX = sc * dict(rK=1.025, bK=0.983, bA=0.956, rP=0.994, rA=0.961, bP=0.952)[code]

    def refine(x, y, z):
        x *= scaleX
        y = (y - eye[1]) * sc
        z = (z - eye[2]) * sc + 0.157
        # Art-directed taper and bridged profile, concentrated below cheekbones.
        # Shear the lid out towards the temple, elongate the canthi.
        u = abs(x) - eye[0] * scaleX
        a = min(1, max(0, (z - 0.109) * 30)) * math.exp(
            -((u / 0.052) ** 4 + (y / 0.052) ** 4)
        )
        x += math.copysign(1, x) * u * 0.32 * a
        y += (u * (0.159 if code in ["bP", "rP"] else 0.106) + y * 0.036) * a
        if y < -0.032:
            jaw = min(1, (-y - 0.032) * 6.7)
            x *= 1 - jaw * (0.087 if woman else 0.042 if lord else 0.079)
            y += jaw * (0.028 if woman else 0.017)
        if z > 0.098:
            z += (
                min(1, (z - 0.098) * 18)
                * (0.011 if woman else 0.015)
                * math.exp(-((x / 0.017) ** 2 + ((y + 0.013) / 0.057) ** 2))
            )
        if y < -0.018 and z > 0.07:
            z += min(1, (z - 0.07) * 8) * (
                0.014 * math.exp(-(((y + 0.179) / 0.051) ** 2))
                - 0.007 * math.exp(-(((y + 0.105) / 0.032) ** 2))
            )
        return x, y, z

    return [refine(*v) for v in p]


faces = {name: sculpt(name) for name in ["rK", "bK", "rA", "bA", "rP", "bP"]}
# Cut below the neckline. The original body is never included.
surface = quads
quads = [q for q in quads if all(faces["rP"][i][1] > -0.29 for i, _ in q)]


# Catmull-Clark with independent UV indices along island borders.
def topology(f):
    edges = {}
    faceids = defaultdict(list)
    adjacent = defaultdict(list)
    n = max(max(q) for q in f) + 1
    for j, q in enumerate(f):
        for i, x in enumerate(q):
            e = tuple(sorted([q[i - 1], x]))
            edges.setdefault(e, []).append(j)
            faceids[x].append(j)
    idx = {e: i + n + len(f) for i, e in enumerate(edges)}
    for a, b in edges:
        adjacent[a].append(b)
        adjacent[b].append(a)
    refined = []
    for j, q in enumerate(f):
        for i, x in enumerate(q):
            refined.append(
                (
                    x,
                    idx[tuple(sorted([x, q[(i + 1) % 4]]))],
                    j + n,
                    idx[tuple(sorted([x, q[i - 1]]))],
                )
            )

    def split(vals):
        center = [centroid([vals[i] for i in q]) for q in f]
        arr = vals[:n] + center
        for (a, b), ids in edges.items():
            arr.append(
                centroid(
                    [vals[a], vals[b]] + [center[i] for i in ids]
                    if len(ids) > 1
                    else [vals[a], vals[b]]
                )
            )
        for a, neigh in adjacent.items():
            k = len(neigh)
            if len(faceids[a]) != k:
                continue
            arr[a] = mul(
                plus(
                    mul(vals[a], k - 2),
                    centroid([vals[i] for i in neigh]),
                    centroid([center[i] for i in faceids[a]]),
                ),
                1 / k,
            )
        return arr

    return refined, split


fq, split = topology([[v for v, u in q] for q in quads])
tq, splituv = topology([[u for v, u in q] for q in quads])
tex = splituv(uv)
corners = {}
indices = []
for a, b in zip(fq, tq):
    ids = [corners.setdefault(pair, len(corners)) for pair in zip(a, b)]
    indices.extend(ids[i] for i in (0, 1, 2, 0, 2, 3))
assert len(corners) < 65535


def pack(t, items):
    v = array(t, items)
    if sys.byteorder != "little":
        v.byteswap()
    return v.tobytes()


def uv_at(t):
    u, v = tex[t]
    s = (u * 2048 - 1344) / 704
    h = 1 - ((1 - v) * 2048 - 432) / 1040
    return (s, h) if 0 < s < 1 and 0 < h < 1 else (0.94, 0.96)


def shorts(pos):
    return pack("h", (round(x * 96000) for v, _ in corners for x in pos[v]))


def palm():
    # Orthogonal wrist frame from middle knuckle, index and little finger.
    p = add(base, delta("macrodetails/asian-female-young"))
    wrist = point(p, "joint-l-hand")

    def dot(a, b):
        return sum(x * y for x, y in zip(a, b))

    def unit(v):
        return mul(v, 1 / math.sqrt(dot(v, v)))

    def knuckle(i):
        return point(p, f"joint-l-finger-{i}-1")

    y = unit(plus(wrist, mul(knuckle(3), -1)))
    across = plus(knuckle(5), mul(knuckle(2), -1))
    x = unit(plus(across, mul(y, -dot(y, across))))
    z = tuple(y[i - 2] * x[i - 1] - y[i - 1] * x[i - 2] for i in range(3))
    hand = [
        tuple(0.115 * dot(plus(v, mul(wrist, -1)), axis) for axis in (x, y, z))
        for v in p
    ]
    selected = [
        [i for i, _ in q]
        for q in surface
        if all(
            p[i][0] > 3.4
            and hand[i][1] < 0.024
            and abs(hand[i][0]) < 0.129
            and abs(hand[i][2]) < 0.132
            for i, _ in q
        )
    ]
    faces, refine = topology(selected)
    pts = refine(hand)
    ids = {}
    order = [ids.setdefault(q[i], len(ids)) for q in faces for i in (0, 1, 2, 0, 2, 3)]
    print("Hand", len(ids), len(order) // 3)
    assert 500 < len(ids) < 65535
    return (
        struct.pack("<II", len(ids), len(order))
        + pack("H", order)
        + pack("h", (round(v * 96000) for i in ids for v in pts[i]))
    )


with (outdir / "court-v1.bin").open("wb") as file:
    file.write(struct.pack("<4sII", b"JHQ1", len(corners), len(indices)))
    file.write(pack("H", indices))
    file.write(pack("H", (round(x * 65535) for _, t in corners for x in uv_at(t))))
    for code, p in faces.items():
        file.write(shorts(split(p)))
        print(code, point(p, "joint-l-eye"))
    # Three shared, relative pose deltas. Never move the eyes or ornaments with the skin.
    for names in [
        ["eye-left-closure", "eye-right-closure"],
        ["eyebrows-left-down", "eyebrows-right-down"],
        ["mouth-open"],
    ]:
        p = [(0.0, 0.0, 0.0)] * len(base)
        for name in names:
            p = add(
                p,
                delta("expression/units/asian/" + name),
                0.275 if "closure" in name else 0.204,
            )
        a = split(p)
        changed = [
            (j, *(round(x * 96000) for x in a[v]))
            for (v, _), j in corners.items()
            if max(map(abs, a[v])) > 0.0000055
        ]
        file.write(struct.pack("<I", len(changed)))
        for row in changed:
            file.write(struct.pack("<Hhhh", *row))
    file.write(palm())
for who, short in [
    ("young_asian_male", "cadet"),
    ("middleage_asian_male", "sovereign"),
    ("young_asian_female", "court"),
]:
    # Retain the texture tile matching the head UV island.
    src = next((args.system_assets / "skins" / who).glob("*diffuse*.png"))
    subprocess.run(
        [
            "magick",
            src,
            "-crop",
            "704x1040+1344+432",
            "+repage",
            "-strip",
            "-quality",
            "91",
            outdir / (short + "-v1.webp"),
        ],
        check=True,
    )
print(len(corners), len(indices) // 3)
