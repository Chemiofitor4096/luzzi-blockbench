"""Create a new per-face pixel atlas for Elderbloom II, reusing its UVs."""

import json, base64, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageColor
from verify import check


def paint(model, thorn=False):
    texture = "elder-thorn.png" if thorn else "elder-sun.png"
    output = "Elderbloom-IV.bbmodel" if thorn else "Elderbloom-III.bbmodel"
    parts = model["elements"]
    palette = {
        k: [ImageColor.getrgb("#" + c) for c in v.split()]
        for k, v in dict(
            wood="251b29 38212b 502833 6e3731 8c4833 ab5e38 c57c43 e19e55 f6c77c",
            ivy="10232a 10332e 134638 1b6341 378345 64a343 91c643 bce461 e8ff9e",
            iron="171824 252131 353142 494150 625767 857779 b69d8b d1b796 f5deb8",
            gold="48212b 6a3127 94412a ba622b dc9038 eeb249 fcd66c ffe69b fff9d8",
            edge="152031 233346 35485a 456373 648a95 8fb2b4 b7d4c8 dcebd8 fffad7",
            linen="36212c 593831 81513d a76e4a bf9262 dbb47b e8ce92 f9e1ab ffefd3",
        ).items()
    }
    materials = {}
    for key, names in dict(
        ivy="Heel wrap|Grip tie|Emerald|Hitch|Vine cinch|Runner|Leaf fan|Leaf bud|Leaf tip|Leaf fall|Stem|Vane",
        iron="Butt plate|Pommel|Catch|Escutcheon|Guard bow|Guard base|Track|Ferrule|Stirrup|Step|Socket|Serving",
        gold="Trigger|Pivot|Crown|Band|Nock|Sun pin|Socket tip",
        edge="Bodkin|Tip",
        linen="Arrow|String",
    ).items():
        for n in names.split("|"):
            materials[n] = key
    if thorn:
        materials.update(Clevis="iron", Knuckle="iron", Axle="gold")
    atlas = Image.new("RGBA", (256, 256))
    # Normal and increasing U/V in the cube's local coordinate system.
    basis = dict(
        up=(2, 1, 3),
        down=(-2, 1, -3),
        north=(-3, -1, -2),
        south=(3, 1, -2),
        east=(1, -3, -2),
        west=(-1, 3, -2),
    )

    def unit(i):
        return np.eye(3)[abs(i) - 1] * np.sign(i)

    def frame(b):
        R = np.eye(3)
        for i, t in enumerate(np.radians(b["rotation"])):
            M = np.eye(3)
            j, k = (i + 1) % 3, (i + 2) % 3
            M[j, j] = M[k, k] = np.cos(t)
            M[j, k] = -np.sin(t)
            M[k, j] = np.sin(t)
            R = M @ R
        return np.array(b["origin"]), (np.array(b["to"]) - b["from"]) / 2, R

    C, D, R = [np.array(v) for v in zip(*map(frame, parts))]
    samples = []
    info = []
    for idx, b in enumerate(parts):
        for f, face in b["faces"].items():
            u, v, U, V = face["uv"]
            w, h = U - u, V - v
            N, A, B = [unit(q) for q in basis[f]]
            normal = R[idx] @ N
            for j in range(h):
                for i in range(w):
                    p = C[idx] + R[idx] @ (
                        N * D[idx]
                        + A * ((i + 0.5 - w / 2) / 2)
                        + B * ((j + 0.5 - h / 2) / 2)
                    )
                    samples.append([*p, *normal, idx])
                    info.append((idx, f, u + i, v + j, i, j, w, h))
    samples = np.array(samples)
    pos, normal, ids = samples[:, :3], samples[:, 3:6], samples[:, 6]
    # Short-range ambient occlusion and a soft key light from above the nose.
    light = np.array([0.33, 0.83, -0.45])
    light /= np.linalg.norm(light)
    diff = normal @ light
    occlusion = np.zeros(len(ids))
    shade = np.zeros(len(ids))
    for k in range(len(parts)):
        sel = np.where(
            (ids != k) & (np.linalg.norm(pos - C[k], axis=1) < np.linalg.norm(D[k]) + 3)
        )[0]
        p = (pos[sel] - C[k]) @ R[k]
        n = normal[sel] @ R[k]
        for length, weight in [(0.22, 0.52), (0.62, 0.3), (1.15, 0.18)]:
            d = np.linalg.norm(np.maximum(abs(p + length * n) - D[k], 0), axis=1)
            occlusion[sel] += weight * np.maximum(0, 1 - d / (length * 1.24))
        l = light @ R[k]
        near = (p + 0.025 * n) / np.where(abs(l) < 1e-6, 1e-6, l)
        ext = D[k] / np.maximum(1e-6, abs(l))
        enter = (-near - ext).max(axis=1)
        leave = (-near + ext).min(axis=1)
        hit = np.where(
            (enter > 0) & (enter < leave), np.maximum(0, 1 - enter / 3.25), 0
        )
        shade[sel] = np.maximum(shade[sel], hit)
    for z, (idx, f, u, v, i, j, w, h) in enumerate(info):
        b = parts[idx]
        name = b["name"]
        m = materials.get(name, "wood")
        nx, ny, nz = normal[z]
        px, py, pz = pos[z]
        side = abs(ny) < 0.6
        x, y, L, H = (i, j, w, h) if w >= h else (j, i, h, w)
        top = f == "up"
        left = C[idx, 0] < 0
        q = L - 1 - x if left else x
        dist = min(x, L - 1 - x)
        key = diff[z]
        ao = min(1, occlusion[z])
        dark = 1.95 * ao + 1.12 * shade[z] * max(0, key)
        level = 3.3 + 2.05 * key + 0.5 * ny
        if m == "wood":
            tone = level
            if H >= 2:
                tone += [0.6, -0.38, 0.02, -0.66, 0.18, -0.2, 0.22, -0.37][y % 8]
                if (x + 3 * y) % 13 < 4:
                    tone += 0.62
                if side and j == h - 1:
                    tone -= 0.7
                if side and j == 0 and x < L * 0.62:
                    tone += 0.75
            if H >= 4 and L >= 8:
                center = L // 2
                if (y == 2 and abs(x - center) < 2) or (
                    y == 1 and x in (center - 2, center + 2)
                ):
                    tone -= 0.95
                if y == 1 and abs(x - center) < 2:
                    tone += 0.5
            if name in ("Tiller", "Chest", "Palm", "Keel", "Yoke"):
                tone -= 0.42
            if name in ("Sapwood", "Spur"):
                tone += 0.48
            if name == "Runner rail":
                tone = 4.7 + (0.75 if 2 < x < 10 else 0) if top else 2.9 + key
            if name in ("Comb", "Palm", "Old limb") and L >= 7:
                curl = x if f != "west" else L - 1 - x
                if name == "Old limb":
                    curl = q if f != "north" else L - 1 - q
                if 1 <= curl < 10 and (curl + y * 2) % 9 < 3:
                    m = "ivy"
                    tone = [2.1, 4.15, 3.3][(curl + y * 2) % 9] + 0.85 * key
            # A narrow rim on the outward-facing joint, broken by the corner.
            if name == "Elbow" and side and m == "wood":
                tone += 0.85 if j == 0 and i < 3 else -0.85 if j >= h - 2 else -0.3
                if i == 0 and j > 0:
                    tone -= 0.55
            if name == "Elbow" and top:
                tone += 0.9 if j == 0 else -0.5 if j == h - 1 else 0
        elif m == "ivy":
            tone = 3.1 + 1.65 * key + 0.5 * ny
            if side:
                tone += 0.8 if j == 0 else -0.55 if j == h - 1 else 0
            if name.startswith("Leaf"):
                if top and name == "Leaf fan":
                    tone = [[3, 4, 5, 6, 6, 5], [4, 5, 6, 7, 7, 6], [2, 3, 3, 4, 5, 5]][
                        j
                    ][q]
                elif top and name == "Leaf bud":
                    tone = [[3, 4, 5, 6], [2, 3, 4, 4]][j][q]
                elif name == "Leaf tip" and top:
                    tone = 6
                elif name == "Leaf fall" and side:
                    tone = 4.1 + key - j * 0.8 + int(i == 1)
                else:
                    tone += 0.42 if x > L // 2 else -0.25
            elif name == "Emerald":
                tone = 7.6 - i - 2 * j if f == "north" else 3 + key
            elif name in ("Runner", "Hitch", "Stem", "Heel wrap", "Grip tie"):
                tone += -0.4 if top else -0.18 - 0.24 * j
            elif name == "Vine cinch":
                if top:
                    tone = [4, 5, 5, 4, 3][j] - (i == int(left))
                elif side:
                    tone = (
                        [4.4, 3.3, 3.3, 2.3, 2.3, 1.4][j]
                        + key * 0.55
                        - 0.55 * (i == int(left))
                    )
            elif name == "Vane":
                tone = 5 - x * 0.65 if top else 2.4
        elif m == "gold":
            tone = 3.9 + 2 * key + 0.3 * ny
            if H >= 2:
                tone += 0.9 if y == 0 else -0.72
            if L >= 4:
                tone += [0.25, 1.55, 1.1, 0.25, -0.8, -1, -0.15][min(x, 6)]
            if name == "Nock" and side:
                tone = [[6, 7], [5, 4], [3, 3], [2, 2], [4, 3]][j][i] + key
            if name == "Sun pin" and top:
                tone = [[8, 6], [5, 3]][j][i]
            if name == "Crown" and f == "north":
                tone = [[7, 8, 6, 5], [6, 5, 4, 4], [5, 4, 3, 3], [3, 2, 3, 5]][j][i]
            dark *= 0.68
        elif m == "iron":
            tone = 2.2 + 1.45 * key + 0.24 * ny
            if j == 0 and h > 1:
                tone += 1.15
            if j == h - 1 and h > 2:
                tone -= 0.6
            if name in ("Socket", "Ferrule", "Butt plate", "Escutcheon", "Pommel"):
                if i == 1 + j // 3:
                    tone += 0.85
                elif i > w * 0.65:
                    tone -= 0.6
            if name == "Track":
                tone = 1.5 if i == 2 else 2.6
            if thorn:
                if name == "Stirrup":
                    tone = 3.7 + 1.3 * key + 0.6 * (pz < -12.5) if top else 1.9 + key
                    if top and x in (1, 2):
                        tone += 0.9
                if name == "Socket":
                    tone -= 0.35
                if name == "Clevis" and top:
                    tone = 4 if x == 0 else 3
            elif name in ("Stirrup", "Step"):
                tone += 0.5 + int(top and 1 <= x <= 2)
        elif m == "edge":
            if name == "Bodkin" and top:
                tone = [[7, 8, 7, 6], [6, 6, 5, 4], [5, 4, 3, 3], [6, 3, 2, 2]][j][i]
            elif name == "Tip":
                tone = 7 if top else 4 + key
            else:
                tone = 3.8 + 2 * key - 1.1 * j
        elif m == "linen":
            if name == "String":
                tone = (4.85 if dist > 2 else 4) if top else 3.05 + key * 0.65
            else:
                tone = (6 if 2 < x < 11 else 5.25) if top else 3.42 + key
            dark *= 0.6
        atlas.putpixel((u, v), palette[m][min(8, max(0, round(tone - dark)))])
    atlas.save(texture)
    model["name"] = "Elderbloom IV" if thorn else "Elderbloom III"
    model["textures"][0].update(
        name=texture,
        source="data:image/png;base64,"
        + base64.b64encode(Path(texture).read_bytes()).decode(),
    )
    Path(output).write_text(json.dumps(model))
    check(parts)


if __name__ == "__main__":
    paint(json.loads(Path("Elderbloom-II.bbmodel").read_text()))
