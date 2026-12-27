# HORNO DE LAS VOCES: glifos de Inter Black (y los trozos del NO), la silueta de la llave y el cráter del asfalto.  uso: python3 hornear.py  → ../voces_glifos.js, crater_c.png, crater_n.png
import json, math, os, numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, MultiPolygon, Point, box
from shapely.ops import unary_union
from shapely import affinity
from scipy.ndimage import gaussian_filter
from scipy.spatial import Voronoi, cKDTree
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)); F = TTFont(A + '/../../../../engine/fonts/Inter-Black.otf'); GS, CM, CAP = F.getGlyphSet(), F.getBestCmap(), F['OS/2'].sCapHeight
partes = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
def glifo(ch):
    p = DecomposingRecordingPen(GS); GS[CM[ord(ch)]].draw(p); R, c = [], []
    for op, a in p.value:
        if op == 'moveTo': c = [a[0]]
        elif op == 'lineTo': c.append(a[0])
        elif op == 'curveTo':
            P = [np.array(q, float) for q in (c[-1],) + a]; n = 12
            c += [tuple((1 - s)**3 * P[0] + 3 * (1 - s)**2 * s * P[1] + 3 * (1 - s) * s * s * P[2] + s**3 * P[3]) for s in np.linspace(0, 1, n + 1)[1:]]
        elif op in ('closePath', 'endPath'): R.append(c)
    P = sorted([Polygon(np.array(c) / CAP).buffer(0) for c in R if len(c) > 2], key=lambda q: -q.area); o = Polygon()
    for q in P: o = o.symmetric_difference(q) if o.contains(q.representative_point()) else o.union(q)
    x0, y0, x1, _ = o.bounds; o = affinity.translate(o, -(x0 + x1) / 2, -y0 if ch == '¡' else 0); r = 0.02
    return o.buffer(-r, quad_segs=3).buffer(2 * r, quad_segs=3).buffer(-r, quad_segs=3).simplify(0.0012)
def sal(g): return [[[[round(x, 4), round(y, 4)] for x, y in list(c.coords)[:-1]] for c in [q.exterior, *q.interiors]] for q in partes(g) if q.geom_type == 'Polygon' and q.area > 1e-4]
G = {ch: glifo(ch) for ch in '¡AHORN!'}; out = {ch: {'w': round(g.bounds[2] - g.bounds[0], 4), 's': sal(g)} for ch, g in G.items()}
rng = np.random.default_rng(7); T = {}
for ch in 'NO':
    g = G[ch]; x0, y0, x1, y1 = g.bounds; pts = []
    while len(pts) < 11:
        q = rng.uniform([x0, y0], [x1, y1])
        if g.contains(Point(q)) and all(np.linalg.norm(q - w) > 0.2 for w in pts): pts.append(q)
    P = np.array(pts + [[-9, 0], [9, 0], [0, 9], [0, -9]]); V = Voronoi(P); L = []
    for i in range(len(pts)):
        c = Polygon(V.vertices[V.regions[V.point_region[i]]]).intersection(g).buffer(-0.004)
        for q in partes(c):
            if q.area < 0.004: continue
            m = q.centroid; L.append({'c': [round(m.x, 4), round(m.y, 4)], 's': sal(affinity.translate(q, -m.x, -m.y).simplify(0.002))})
    T[ch] = L
# la llave: el eje va por +X (punta en x = 0); ojo de tres lóbulos, cuello, tija y paletón con dientes hacia −Y. Metros
L = 13.0; oj = unary_union([Point(-L + 2.0, 0).buffer(2.0, 24), Point(-L + 3.7, 1.75).buffer(1.75, 24), Point(-L + 3.7, -1.75).buffer(1.75, 24), box(-L + 2.0, -1.4, -L + 5.4, 1.4)]).buffer(0.25).buffer(-0.25)
hu = unary_union([Point(-L + 1.95, 0).buffer(1.05, 20), Point(-L + 3.75, 1.8).buffer(0.85, 20), Point(-L + 3.75, -1.8).buffer(0.85, 20)])
pal = unary_union([box(-3.0, -1.95, -2.35, 0), box(-2.05, -1.45, -1.45, 0), box(-1.15, -1.95, -0.45, 0), box(-3.0, -0.95, -0.45, 0)])
tija = box(-L + 4.5, -0.46, 0, 0.46); todo = unary_union([oj, tija, pal]).buffer(0.08).buffer(-0.08)
c = np.array(todo.exterior.coords)[:-1]; i = int(np.argmin(c[:, 0] + 0.001 * np.abs(c[:, 1]))); c = np.roll(c, -i, 0); c = np.vstack([c, c[:1]])
s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; u = np.linspace(0, s[-1], 201); sil = np.stack([np.interp(u, s, c[:, 0]), np.interp(u, s, c[:, 1])], 1)
if sil[10, 1] < 0: sil = sil[::-1]                    # sale por arriba, da la vuelta por la punta y vuelve por abajo
K = {'L': L, 'ojo': sal(oj.difference(hu).simplify(0.01)), 'pal': sal(pal.buffer(-0.05).buffer(0.05)), 'sil': np.round(sil, 3).tolist()}
open(A + '/../voces_glifos.js', 'w').write('// COCIDO por voces/hornear.py: contornos de Inter Black (altura de mayúscula = 1), los trozos del NO y la silueta de la llave (m)\nexport const GLIFOS = ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + ';\nexport const TROZOS = ' + json.dumps(T, separators=(',', ':')) + ';\nexport const LLAVE = ' + json.dumps(K, separators=(',', ':')) + ';\n')
# el cráter: campo de alturas (hundido en el centro, borde levantado, grietas radiales y en anillo) → color con alfa y normales. ±1 = 1,5 m
N = 1024; y, x = np.mgrid[0:N, 0:N] / (N - 1) * 2 - 1; r = np.hypot(x, y); th = np.arctan2(y, x)
def ruido(e, s): a = gaussian_filter(np.random.default_rng(s).normal(size=(N, N)), e, mode='wrap'); return a / a.std()
n1, n2, n3 = ruido(38, 1), ruido(9, 2), ruido(1.6, 3); R = r * (1 + 0.10 * n1)
d = np.full((N, N), 9.0); rg = np.random.default_rng(11); S = []
for k in range(13):                                    # grietas radiales quebradas, con ramas
    a = k / 13 * 2 * math.pi + rg.uniform(-0.2, 0.2); p = np.array([0.12 * math.cos(a), 0.12 * math.sin(a)]); fin = rg.uniform(0.6, 0.96); w = 0.016
    def va(p, a, w, fin, prof=0):
        while np.hypot(*p) < fin and w > 0.002:
            a2 = a + rg.uniform(-0.5, 0.5); q = p + rg.uniform(0.05, 0.1) * np.array([math.cos(a2), math.sin(a2)]); S.append((p, q, w)); p, w = q, w * 0.86
            if prof < 2 and rg.random() < 0.28: va(p, a + rg.choice([-1, 1]) * rg.uniform(0.6, 1.1), w * 0.7, min(0.97, np.hypot(*p) + 0.28), prof + 1)
    va(p, a, w, fin)
for rr in (0.30, 0.47):
    pr = None; a0 = rg.uniform(0, 6)
    for k in range(25):
        a = a0 + k / 24 * 2 * math.pi; q = rr * (1 + rg.uniform(-0.1, 0.1)) * np.array([math.cos(a), math.sin(a)])
        if pr is not None and rg.random() < 0.8: S.append((pr, q, 0.010 if rr < 0.4 else 0.006))
        pr = q
for p, q, w in S:
    e = q - p; k = np.clip(((x - p[0]) * e[0] + (y - p[1]) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(x - p[0] - k * e[0], y - p[1] - k * e[1]) / w)
gr = np.clip(1.25 - d * (1 + 0.15 * n2), 0, 1); hoyo = np.clip(1 - R / 0.42, 0, 1); hoyo = hoyo * hoyo * (3 - 2 * hoyo)
h = -0.20 * hoyo + 0.045 * np.exp(-((R - 0.46) / 0.09)**2) + 0.012 * n2 * np.clip(1.2 - R * 1.6, 0, 1) + 0.0035 * n3 * np.clip(1.4 - R * 1.6, 0.2, 1) - 0.05 * gr
celdas = cKDTree(rg.uniform(-0.55, 0.55, (150, 2))); _, id_ = celdas.query(np.stack([x + 0.01 * n2, y], -1)); ti = rg.normal(size=(150, 2)); dentro = np.clip((0.44 - R) / 0.06, 0, 1); h += dentro * 0.06 * (ti[id_, 0] * (x * 1.0) + ti[id_, 1] * y) + dentro * 0.012 * rg.normal(size=150)[id_]
gy, gx = np.gradient(h, 2 / N); nz = 1 / np.sqrt(gx**2 + gy**2 + 1); n = np.stack([-gx * nz, gy * nz, nz], -1)
Image.fromarray(((n * 0.5 + 0.5) * 255).clip(0, 255).astype('uint8')).resize((512, 512), Image.LANCZOS).save(A + '/crater_n.png')
c = np.array([0.30, 0.295, 0.29])[None, None] * (1 + 0.10 * n2 + 0.09 * n3)[..., None]; tierra = np.clip(hoyo * 1.6 + 0.3 * n2 * (hoyo > 0.05), 0, 1)[..., None]; c = c * (1 - tierra) + np.array([0.235, 0.20, 0.165]) * (1 + 0.12 * n3)[..., None] * tierra
c *= (1 - 0.35 * hoyo - 0.25 * np.exp(-((R - 0.36) / 0.06)**2))[..., None]; c = c * (1 - 0.9 * gr)[..., None] + 0.02
polvo = np.clip(1 - (R - 0.40) / 0.45, 0, 1); al = np.clip(np.maximum(np.maximum(gr * 1.3, (R < 0.53) * 1.0), 0.55 * polvo * np.clip(0.8 + 0.4 * n2, 0, 1)), 0, 1); al = gaussian_filter(al, 1.0) * (r < 0.99)
Image.fromarray((np.dstack([c, al]) * 255).clip(0, 255).astype('uint8'), 'RGBA').resize((1024, 1024)).save(A + '/crater_c.png')
