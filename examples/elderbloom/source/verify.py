import numpy as np
from itertools import combinations


def check(E):
    boxes = []
    for b in E:
        a = np.radians(b["rotation"])
        R = np.eye(3)
        for i, t in enumerate(a):
            M = np.eye(3)
            j, k = (i + 1) % 3, (i + 2) % 3
            M[j, j] = M[k, k] = np.cos(t)
            M[j, k] = -np.sin(t)
            M[k, j] = np.sin(t)
            R = M @ R
        boxes.append(
            (np.array(b["origin"]), (np.array(b["to"]) - b["from"]) / 2, R.T, b["name"])
        )
    nbr = [set() for b in E]
    for (i, (a, d, U, p)), (j, (b, e, V, q)) in combinations(enumerate(boxes), 2):
        if np.linalg.norm(a - b) > np.linalg.norm(d) + np.linalg.norm(e) + 0.05:
            continue
        L = np.vstack((U, V, np.cross(U[:, None, :], V).reshape(-1, 3)))
        L = L[np.linalg.norm(L, axis=1) > 0.001]
        L /= np.linalg.norm(L, axis=1)[:, None]
        sep = abs(L @ (b - a)) - abs(L @ U.T) @ d - abs(L @ V.T) @ e
        if max(sep) > 0.0001:
            continue
        nbr[i].add(j)
        nbr[j].add(i)
        for x, y in zip(*np.where(abs(U @ V.T) > 0.999999)):
            for sign in [1, -1]:
                gap = (a - b) @ U[x] + sign * (d[x] - e[y])
                if abs(gap) < 0.025:
                    print("conflict", p, q, x, sign, round(gap, 3))
    visited = {0}
    for _ in E:
        visited.update(set.union(*(nbr[i] for i in visited)))
    print("loose:", [E[i]["name"] for i in set(range(len(E))) - visited])
