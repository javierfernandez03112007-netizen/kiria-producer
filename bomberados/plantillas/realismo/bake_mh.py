"""Hornea cuerpos humanos de MakeHuman (CC0) para three.js: malla del cuerpo (sin ayudantes), forma (targets),
esqueleto reducido (74 huesos con dedos) y pesos (4 por vértice), más una «región» por vértice (cabeza, torso,
brazo, mano, pierna, pie…) que usa realismo.js para vestirlos (chaquetón, cubrepantalón, vaqueros…).

    python3 bomberados/plantillas/realismo/bake_mh.py      (lo llama preparar.sh; lee y escribe en cache/)

Entrada (cache/mh/, la baja preparar.sh de github.com/makehumancommunity/makehuman, carpeta makehuman/data,
licencia CC0 de los assets): base.obj, default.mhskel, default_weights.mhw y los .target.
Salida: cache/mh_<cuerpo>.json (arrays en base64). Unidades: metros, Y arriba, el cuerpo mira a +Z, pies en y = 0.
"""
import base64
import json
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MH = os.path.join(HERE, "cache", "mh")
OUT = os.path.join(HERE, "cache")

# cuerpo → (targets con su peso, altura final en metros)
BODIES = {
    "hombre": ([("caucasian-male-young", 1.0), ("universal-male-young-maxmuscle-averageweight", 0.35)], 1.79),
    "hombre_ancho": ([("caucasian-male-young", 1.0), ("universal-male-young-averagemuscle-maxweight", 0.55)], 1.74),
    "hombre_alto": ([("caucasian-male-young", 1.0), ("male-young-averagemuscle-averageweight-maxheight", 0.5)], 1.86),
    "mujer": ([("caucasian-female-young", 1.0)], 1.65),
}

KEEP = {"root", "spine05", "spine04", "spine03", "spine02", "spine01", "neck01", "neck02", "neck03", "head"}
for s in ("L", "R"):
    KEEP |= {f"{b}.{s}" for b in ("clavicle", "shoulder01", "upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist",
                                    "pelvis", "upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot")}
    KEEP |= {f"metacarpal{i}.{s}" for i in range(1, 5)}
    KEEP |= {f"finger{i}-{j}.{s}" for i in range(1, 6) for j in range(1, 4)}

REGION = {"head": 0, "neck": 1, "torso": 2, "uarm": 3, "farm": 4, "hand": 5, "thigh": 6, "shin": 7, "foot": 8, "eye": 9}


def region_of(bone):
    b = bone.split(".")[0]
    if b == "head":
        return REGION["head"]
    if b.startswith("neck"):
        return REGION["neck"]
    if b.startswith("upperarm"):
        return REGION["uarm"]
    if b.startswith("lowerarm"):
        return REGION["farm"]
    if b.startswith(("wrist", "metacarpal", "finger")):
        return REGION["hand"]
    if b.startswith("upperleg"):
        return REGION["thigh"]
    if b.startswith("lowerleg"):
        return REGION["shin"]
    if b == "foot":
        return REGION["foot"]
    return REGION["torso"]


def read_obj():
    V, VT, groups, cur = [], [], {}, None
    for line in open(os.path.join(MH, "base.obj")):
        if line.startswith("v "):
            V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith("vt "):
            VT.append([float(x) for x in line.split()[1:3]])
        elif line.startswith("g "):
            cur = line.split()[1]
        elif line.startswith("f "):
            groups.setdefault(cur, []).append([tuple(int(i) - 1 for i in p.split("/")[:2]) for p in line.split()[1:]])
    return np.array(V, np.float64), np.array(VT, np.float64), groups


def read_target(name):
    d = []
    for line in open(os.path.join(MH, name + ".target")):
        if line[0].isdigit():
            p = line.split()
            d.append((int(p[0]), float(p[1]), float(p[2]), float(p[3])))
    return d


def b64(a):
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def bake(name, targets, height):
    V, VT, groups = read_obj()
    V = V.copy()
    for t, w in targets:
        for i, dx, dy, dz in read_target(t):
            V[i] += w * np.array([dx, dy, dz])
    skel = json.load(open(os.path.join(MH, "default.mhskel")))
    joints = {k: V[v].mean(0) for k, v in skel["joints"].items()}
    allb = skel["bones"]

    def kept(b):
        while b not in KEEP:
            b = allb[b]["parent"]
        return b

    bones = [b for b in allb if b in KEEP]
    # orden: padres antes que hijos
    order, seen = [], set()

    def add(b):
        if b in seen:
            return
        p = allb[b]["parent"]
        if p:
            add(p)
        seen.add(b)
        order.append(b)
    for b in bones:
        add(b)
    bi = {b: i for i, b in enumerate(order)}

    # pesos: cada hueso suelto se suma a su antepasado conservado
    W = {}
    for b, lst in json.load(open(os.path.join(MH, "default_weights.mhw")))["weights"].items():
        k = bi[kept(b)]
        for v, w in lst:
            W.setdefault(v, {}).setdefault(k, 0.0)
            W[v][k] += w

    # caras del cuerpo y de los ojos (los demás grupos son ayudantes)
    faces = [(f, REGION["eye"] if g.endswith("eye") else None) for g in groups if g == "body" or g in ("helper-l-eye", "helper-r-eye")
             for f in groups[g]]
    used = sorted({v for f, _ in faces for v, _ in f})
    # normales suaves por vértice original (antes de separar por costuras de UV)
    N = np.zeros_like(V)
    for f, _ in faces:
        p = [V[v] for v, _ in f]
        n = np.cross(p[1] - p[0], p[2] - p[0]) + (np.cross(p[2] - p[0], p[3] - p[0]) if len(p) == 4 else 0)
        for v, _ in f:
            N[v] += n
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

    # vértices de three.js: pares (v, vt)
    key, P, UV, NR, SI, SW, RG, SRC, idx = {}, [], [], [], [], [], [], [], []
    for f, reg in faces:
        loc = []
        for v, t in f:
            k = (v, t)
            if k not in key:
                key[k] = len(P)
                P.append(V[v]); UV.append(VT[t]); NR.append(N[v]); SRC.append(v)
                ws = sorted(W.get(v, {bi["head"]: 1.0}).items(), key=lambda kv: -kv[1])[:4]
                tot = sum(w for _, w in ws) or 1.0
                ws = ws + [(0, 0.0)] * (4 - len(ws))
                SI.append([k_ for k_, _ in ws]); SW.append([w / tot for _, w in ws])
                RG.append(reg if reg is not None else region_of(order[ws[0][0]]))
            loc.append(key[k])
        idx += [loc[0], loc[1], loc[2]] + ([loc[0], loc[2], loc[3]] if len(loc) == 4 else [])

    P = np.array(P)
    ground = P[:, 1].min()
    top = P[:, 1].max()
    s = height / (top - ground)
    P = (P - [0, ground, 0]) * s
    heads = {}
    for b in order:
        h = (joints[allb[b]["head"]] - [0, ground, 0]) * s
        heads[b] = h
    out = {
        "nombre": name, "altura": height, "nv": len(P), "ni": len(idx),
        "huesos": [{"n": b, "p": bi[allb[b]["parent"]] if allb[b]["parent"] else -1,
                    "h": [round(float(x), 5) for x in heads[b]],
                    "t": [round(float(x), 5) for x in (joints[allb[b]["tail"]] - [0, ground, 0]) * s]} for b in order],
        "pos": b64(P.astype(np.float32)), "nor": b64(np.array(NR, np.float32)), "uv": b64(np.array(UV, np.float32)),
        "si": b64(np.array(SI, np.uint16)), "sw": b64(np.array(SW, np.float32)), "reg": b64(np.array(RG, np.uint8)),
        "idx": b64(np.array(idx, np.uint32)), "regiones": REGION,
        "licencia": "MakeHuman assets, CC0 (github.com/makehumancommunity/makehuman, makehuman/data)",
    }
    json.dump(out, open(os.path.join(OUT, f"mh_{name}.json"), "w"))
    print(f"{name}: {len(P)} vértices, {len(idx) // 3} triángulos, {len(order)} huesos, altura {height} m")


if __name__ == "__main__":
    for n, (t, h) in BODIES.items():
        bake(n, t, h)
