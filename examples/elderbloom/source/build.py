import json, uuid, base64, math
from PIL import Image

uid = lambda: str(uuid.uuid4())
im = Image.new("RGBA", (256, 256))
P = {
    k: ["#" + c for c in v.split()]
    for k, v in dict(
        wood="372331 553035 774335 995938 c18149 e7ad62",
        vine="123733 195042 297048 529344 8eba45 cce76a",
        gold="613429 93532a bf7930 e8a845 fbd477 fff2af",
        string="51392e 806041 b28d55 dbbe80 eed695 ffefb2",
        iron="20202a 33303a 494353 665763 94817a bcb29c",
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
                    k = [3, 2, 3, 3, 2, 1, 2, 1][y % 8]
                    if (x + 5 * y) % 17 in range(5):
                        k += 1
                    if y == 0:
                        k = 4 if x < L * 0.66 else 3
                    if H >= 5 and L >= 12 and abs(x - L // 3) * 0.6 + abs(y - 2) < 1.8:
                        k = 1 if y == 2 else 4
                    if name == "Rail" and f == "u" and i in [2, 3]:
                        k = 0
                    if name == "Bough" and L >= 12:
                        q = x if (a > 0) == (f != "n") else L - 1 - x
                        if q < 10 and (y - q // 2) % H < 2:
                            t = "vine"
                            k = 4 - (y - q // 2) % H
                    if name == "Stock" and L >= 12 and x < 10 and (x + y * 2) % 7 < 3:
                        t = "vine"
                        k = 3 if (x + y * 2) % 7 else 4
                elif m == "gold":
                    k = 4 if y == 0 else 2 if y == H - 1 else 3
                    k = min(5, k + int(x in [1, 2]))
                elif m == "vine":
                    k = 4 if y < H / 2 else 2
                    if y == H // 2:
                        k = 3
                    if name == "Leaf" and H >= 3 and y == H // 2 and x < L - 1:
                        k = 5
                elif m == "iron":
                    k = 3 if y == 0 else 1
                im.putpixel(
                    (u + i, v + j),
                    __import__("PIL.ImageColor", fromlist=[""]).getrgb(
                        P[t][max(0, k - (f == "d"))]
                    ),
                )
        u += w
        row = max(row, h)


group = "Heartwood"
box("Rail", [0, 0, -1], [3, 2.5, 14])
box("Stock", [0, -0.5, 7.5], [3.5, 3, 6])
box("Heel", [0, -0.5, 10.5], [4, 3.5, 1], "wood")
box("Grip", [0, -2.75, 3], [2, 4, 2], "wood", -17, 0)
box("Trigger", [0, -2, 0.75], [0.5, 2, 0.5], "gold", 12, 0)
box("Latch", [0, 1.5, 4.5], [2, 1, 1], "iron")
box("Collar", [0, 0, -6], [4, 3, 3], "wood")
box("Binding", [0, 0, -7], [4.5, 3.5, 1], "gold")
box("Bud", [0, 0, -7.75], [2, 2, 1], "vine", 45, 2)
for s in [-1, 1]:
    group = "East" if s > 0 else "West"
    box("Bough", [s * 5, 0, -5.4], [7, 2.5, 2], "wood", -12 * s)
    box("Recurve", [s * 9.5, 0, -3.35], [4.5, 2, 1.5], "wood", -45 * s)
    box("Knot", [s * 8, 0, -4.5], [2, 2.5, 2.5], "vine", -30 * s)
    box("Tip", [s * 11, 0, -1.85], [1, 2.5, 2], "gold", -45 * s)
    box("Cord", [s * 5.5, 1.25, 1.1], [12.5, 0.5, 0.5], "string", 28.2 * s)
    box("Wrap", [s * 3, 0, -5.8], [1.5, 3, 2.5], "vine", -12 * s)
    box("Leaf", [s * 4.15, 1.6, -6.55], [3, 0.5, 1.5], "vine", 32 * s)
    box("Leaf", [s * 3.65, 1.65, -5.05], [2, 0.5, 1], "vine", -48 * s)
    box("Leaf", [s * 2.15, -0.55, -5], [0.5, 1.5, 2.5], "vine", 32, 0)
group = "Bolt"
box("Shaft", [0, 1.6, -2.5], [0.5, 0.5, 13], "string")
box("Broadhead", [0, 1.6, -9], [1.5, 1, 1.5], "iron", 45)
box("Point", [0, 1.6, -10], [0.5, 0.5, 1], "gold")
box("Fletching", [0, 1.6, 2.5], [1.5, 0.5, 2], "vine")
im.save("bark.png")
data = base64.b64encode(open("bark.png", "rb").read()).decode()
json.dump(
    dict(
        meta=dict(format_version="4.10", model_format="free", box_uv=False),
        name="Elderbloom",
        resolution=dict(width=256, height=256),
        elements=E,
        outliner=[
            dict(name=k, uuid=uid(), children=g, origin=[0, 0, 0]) for k, g in G.items()
        ],
        textures=[
            dict(
                name="bark.png",
                uuid=uid(),
                id="0",
                internal=True,
                source="data:image/png;base64," + data,
            )
        ],
    ),
    open("Elderbloom.bbmodel", "w"),
)
print(len(E), v + row)
