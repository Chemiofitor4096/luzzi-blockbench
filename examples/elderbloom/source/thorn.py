from pathlib import Path
import math, uuid, json
from sunlight import paint

M = json.loads(Path("Elderbloom-III.bbmodel").read_text())
E = M["elements"]
G = M["outliner"]


def uid():
    return str(uuid.uuid4())


pivot = [0, -1.16, -8.74]
nose = G[2]
nose["name"] = "03 | Crosshead"
loop = dict(
    name="Foot loop", origin=pivot, rotation=[-14, 0, 0], children=[], uuid=uid()
)
nose["children"].append(loop)
G[-1]["visibility"] = False
u = 0
v = 156
row = 0


def setbox(b, c, d, a=0):
    global u, v, row
    b.update(
        origin=c,
        rotation=[0, a, 0],
        to=[x + y / 2 for x, y in zip(c, d)],
        faces={},
        box_uv=False,
        autouv=0,
    )
    b["from"] = [x - y / 2 for x, y in zip(c, d)]
    X, Y, Z = [round(x * 2) for x in d]
    for f, w, h in zip(
        "north south east west up down".split(), [X, X, Z, Z, X, X], [Y, Y, Y, Y, Z, Z]
    ):
        if u + w > 256:
            u = 0
            v += row
            row = 0
        b["faces"][f] = dict(uv=[u, v, u + w, v + h], texture=0)
        u += w
        row = max(row, h)


def add(name, c, d, a=0, g=nose):
    b = dict(type="cube", uuid=uid(), name=name)
    setbox(b, c, d, a)
    E.append(b)
    g["children"].append(b["uuid"])


for b in E[:]:
    n = b["name"]
    s = 1 if b["origin"][0] > 0 else -1
    if n in ("Crown", "Emerald", "Stirrup", "Step", "Ferrule"):
        E.remove(b)
        for g in G:
            if b["uuid"] in g["children"]:
                g["children"].remove(b["uuid"])
    if n == "Yoke":
        setbox(b, [0, -0.52, -6.58], [4, 2.5, 3.5])
    if n == "Socket":
        setbox(b, [s * 2.38, -0.48, -6.27], [2, 2.5, 2.5], -9 * s)
    if n == "Band":
        setbox(b, [s * 3.22, -0.53, -6.12], [0.5, 3, 3], -9 * s)
    if n == "Keel":
        setbox(b, [0, -1.31, -3.18], [2, 1, 5], 0)
        b["rotation"] = [-9, 0, 0]
    if b["uuid"] in G[-1]["children"]:
        b["visibility"] = False
for s in [-1, 1]:
    add("Clevis", [s * 0.79, -1.15, -8.36], [0.5, 1.5, 2])
add("Axle", pivot, [2.5, 0.5, 0.5])
add("Knuckle", pivot, [1, 1, 1], 0, loop)
# Four butt joints form a square on point. The two full rails cap the other pair.
for s in [-1, 1]:
    k = s * 1.75 / math.sqrt(2)
    add("Stirrup", [k, -1.16, -11.87 - k], [0.5, 0.5, 4], 45, loop)
    add("Stirrup", [k, -1.16, -11.87 + k], [3, 0.5, 0.5], 45, loop)
print(v + row)
paint(M, thorn=True)
