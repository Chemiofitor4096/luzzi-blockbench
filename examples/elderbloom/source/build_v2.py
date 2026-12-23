from PIL import Image, ImageColor
import json, uuid, base64, math
from verify import check

uid = lambda: str(uuid.uuid4())
im = Image.new("RGBA", (256, 256))
P = {
    k: [ImageColor.getrgb("#" + c) for c in v.split()]
    for k, v in dict(
        wood="271e26 42272b 643831 8b4c36 b96e40 d99754 f3c77d",
        vine="112e2c 164337 226348 378652 69a843 a5ca53 e0e981",
        brass="4c2b27 80402b a75e31 ce8839 e8ac4a ffda78 fff2b8",
        iron="151923 282635 413b45 62545a 8b7974 b9a58c ffdfb6",
        cord="41262a 704434 a4754c d0a368 edcc87 fbe7b2 fff8d1",
        edge="16232e 293444 3c5061 647d84 93a7a3 c9d6c1 fef4d8",
    ).items()
}
E = []
G = {}
u = v = row = 0


def box(name, c, d, m="wood", a=0, axis=1):
    global u, v, row
    r = [0] * 3
    r[axis] = a
    b = dict(
        name=name,
        type="cube",
        uuid=uid(),
        origin=c,
        rotation=r,
        to=[x + y / 2 for x, y in zip(c, d)],
        faces={},
        box_uv=False,
        autouv=0,
    )
    b["from"] = [x - y / 2 for x, y in zip(c, d)]
    E.append(b)
    G.setdefault(group, []).append(b["uuid"])
    X, Y, Z = [round(x * 2) for x in d]
    for f, w, h in zip("nsweud", [X, X, Z, Z, X, X], [Y, Y, Y, Y, Z, Z]):
        if u + w > 256:
            u = 0
            v += row
            row = 0
        b["faces"][
            dict(n="north", s="south", w="west", e="east", u="up", d="down")[f]
        ] = dict(uv=[u, v, u + w, v + h], texture=0)
        for i in range(w):
            for j in range(h):
                x, y, L, H = (i, j, w, h) if w >= h else (j, i, h, w)
                t = m
                k = 3
                if m == "wood":
                    if f in "ns" and Z > X and H >= 3:
                        ring = min(x, y, H - 1 - y, L - 1 - x)
                        k = [2, 4, 3, 2][ring % 4]
                    else:
                        k = [4, 3, 2, 3, 3, 2, 1, 2][y % 8]
                        if (x + 4 * y) % 14 in range(4):
                            k += 1
                        if H >= 4 and L >= 10:
                            z = abs(x - L // 2)
                            if y == 2 and z <= 2:
                                k = 1 if z < 2 else 2
                            if y == 1 and z < 2:
                                k = 4
                        if y == H - 1 and H >= 3:
                            k = 2
                    if name in ("Sapwood", "Root brace", "Spur"):
                        k += 1
                    if name in ("Tiller", "Palm"):
                        k -= 1
                    if name in ("Old limb", "Comb", "Palm") and L > 6:
                        q = x if ((c[0] > 0) != (f == "n")) else L - 1 - x
                        if name == "Comb":
                            q = x if f != "w" else L - 1 - x
                        if q < 10 and q >= 2 and (q + y * 2) % 8 < 3:
                            t = "vine"
                            k = [2, 4, 3][(q + y * 2) % 8]
                elif m == "brass":
                    k = 4 if y == 0 else 2 if y == H - 1 else 3
                    if x in [1, 2]:
                        k += 1
                    if f == "u":
                        k += 1
                    if name == "Sun pin":
                        k = 5 if x + y < 2 else 3
                elif m == "vine":
                    k = 4 if y < H / 2 else 2
                    if y == H // 2:
                        k = 3
                    if "Leaf" in name:
                        k = [4, 5, 3, 2][y % 4] if H >= 3 else 4 - y
                        if x == 0:
                            k -= 1
                        if y == H // 2 and x == L // 2:
                            k = 5
                    elif name in ("Runner", "Hitch", "Stem"):
                        k -= 1
                elif m == "iron":
                    k = 3 if y == 0 else 1 if y == H - 1 else 2
                elif m == "edge":
                    k = 5 if y == 0 else 2 if y == H - 1 else 3
                elif m == "cord":
                    k = 4 if name == "String" else 3 - y
                im.putpixel((u + i, v + j), P[t][min(6, max(0, k - int(f == "d")))])
        u += w
        row = max(row, h)


group = "01 | Heartwood frame"
box("Tiller", [0, -0.2, -1.65], [3, 2, 12.5])
box("Chest", [0, -0.42, 4.8], [3.5, 3, 3])
box("Comb", [0, 0.02, 8.15], [3, 1.5, 5.5], "wood", 6, 0)
box("Root brace", [0, -2.44, 8.23], [2, 1, 6], "wood", 14, 0)
box("End grain", [0, -1.77, 10.83], [3.5, 5, 1.5], "wood", 10, 0)
box("Butt plate", [0, -1.76, 11.52], [4, 5.5, 0.5], "iron", 10, 0)
box("Heel wrap", [0, -1.72, 10.95], [4, 5.5, 0.5], "vine", 10, 0)
box("Palm", [0, -3.18, 4.82], [2.5, 4, 2], "wood", -22, 0)
box("Pommel", [0, -4.83, 5.5], [3.5, 1, 3], "iron", -22, 0)
box("Grip tie", [0, -4.21, 5.24], [3, 0.5, 2.5], "vine", -22, 0)
group = "02 | Lock and guard"
box("Catch", [0, 1.45, 4.38], [2, 1, 1], "iron")
box("Sight", [0, 1.35, 5.6], [2.5, 1, 1], "wood")
box("Escutcheon", [0, -0.33, 4.68], [4, 2, 2], "iron", 45, 0)
box("Pivot", [0, -0.33, 4.68], [4.5, 1, 1], "brass", 45, 0)
box("Trigger", [0, -2.08, 2.51], [0.5, 2, 0.5], "brass", -24, 0)
box("Guard bow", [0, -2.19, 0.52], [0.5, 2.5, 0.5], "iron", -26, 0)
box("Guard base", [0, -3.22, 2.39], [1, 0.5, 3.5], "iron", 4, 0)
box("Keel", [0, -1.51, -3.21], [2, 1.5, 5.5], "wood", -9, 0)
box("Track", [0, 0.95, -2.07], [2.5, 0.5, 12], "iron")
group = "03 | Nose and stirrup"
box("Yoke", [0, -0.98, -6.46], [4, 3.5, 3.5], "wood")
box("Ferrule", [0, -1.12, -7.98], [4.5, 3.5, 1], "iron")
box("Crown", [0, -1.02, -8.45], [2, 2, 0.5], "brass", 45, 2)
box("Emerald", [0, -1.02, -8.77], [1, 1, 0.5], "vine", 45, 2)
box("Stirrup", [0, -2.05, -11.12], [4, 0.5, 1], "iron")
for s in [-1, 1]:
    group = "04 | Starboard" if s > 0 else "05 | Port"
    box("Step", [s * 1.65, -1.55, -9.74], [0.5, 0.5, 3.5], "iron", -19, 0)
    box("Runner rail", [s * 0.84, 1.15, -2.96], [0.5, 0.5, 10.5], "wood")
    box("Socket", [s * 2.43, -0.67, -6.27], [2, 3, 3], "iron", -9 * s)
    box("Band", [s * 3.25, -0.65, -6.12], [0.5, 3.5, 3.5], "brass", -9 * s)
    box("Old limb", [s * 5.82, -0.54, -5.67], [6, 2.5, 2], "wood", -10 * s)
    box("Elbow", [s * 8.32, -0.39, -5.14], [2, 2.5, 2.5], "wood", -29 * s)
    box("Horn", [s * 10.04, -0.39, -3.48], [5, 2, 1.5], "wood", -46 * s)
    box("Spur", [s * 12.12, -0.25, -1.97], [2.5, 1.5, 1.5], "wood", 18 * s)
    box("Hitch", [s * 11.64, -0.18, -1.78], [1.5, 2, 2], "vine", -24 * s)
    box("Nock", [s * 11.74, 0.9, -1.8], [1, 2.5, 1], "brass", -24 * s)
    box("Root brace", [s * 3.73, -1.01, -3.95], [6, 1.5, 1], "wood", 26 * s)
    box("Sapwood", [s * 9.76, -0.46, -4.54], [4.5, 1, 1], "wood", -36 * s)
    box("Vine cinch", [s * 6.74, -0.49, -5.5], [1, 3, 2.5], "vine", -16 * s)
    box("Sun pin", [s * 8.36, 0.97, -5.12], [1, 0.5, 1], "brass", -29 * s)
    box("String", [s * 5.96, 1.53, 1.065], [13, 0.5, 0.5], "cord", 26.05 * s)
    group = "06 | Ivy " + str(s)
    box("Runner", [s * 4.04, -0.4, -5.99], [1, 3, 2.5], "vine", -10 * s)
    box("Leaf fan", [s * 5.16, 1.24, -6.88], [3, 0.5, 1.5], "vine", 38 * s)
    box("Leaf tip", [s * 6.34, 1.32, -7.8], [1, 0.5, 0.5], "vine", 38 * s)
    box("Leaf bud", [s * 4.75, 1.18, -5.2], [2, 0.5, 1], "vine", -56 * s)
    box("Stem", [s * 4.12, -1.13, -4.73], [0.5, 2, 0.5], "vine", -18, 0)
    box("Leaf fall", [s * 4.24, -2.22, -4.12], [0.5, 1.5, 2], "vine", 32, 0)
group = "07 | Quarrel"
box("Serving", [0, 1.5, 3.8], [1, 1, 0.5], "iron")
box("Arrow", [0, 1.45, -2.79], [0.5, 0.5, 13], "cord")
box("Bodkin", [0, 1.51, -10.15], [2, 1, 2], "edge", 45)
box("Socket tip", [0, 1.42, -9.12], [1, 1, 1], "brass")
box("Tip", [0, 1.47, -11.43], [0.5, 0.5, 1], "edge")
for s in [-1, 1]:
    box("Vane", [s * 0.51, 1.66, 2.6], [0.5, 0.5, 2], "vine", -12 * s)
im.save("elder-ivy.png")
data = base64.b64encode(open("elder-ivy.png", "rb").read()).decode()
json.dump(
    dict(
        meta=dict(format_version="4.10", model_format="free", box_uv=False),
        name="Elderbloom II",
        resolution=dict(width=256, height=256),
        elements=E,
        outliner=[
            dict(name=k, uuid=uid(), children=g, origin=[0, 0, 0]) for k, g in G.items()
        ],
        textures=[
            dict(
                name="elder-ivy.png",
                uuid=uid(),
                id="0",
                internal=True,
                source="data:image/png;base64," + data,
            )
        ],
    ),
    open("Elderbloom-II.bbmodel", "w"),
)
print(len(E), v + row)
check(E)
