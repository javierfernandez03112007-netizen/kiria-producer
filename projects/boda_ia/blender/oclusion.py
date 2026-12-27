"""Segunda parte del robot: OCLUSIÓN AMBIENTAL y grosor por vértice (rayos), y exportar para three.js.
    /opt/bpy/bin/python projects/boda_ia/blender/oclusion.py medio|cerca [--vistas carpeta]
Escribe web/modelos/robot_<detalle>.json + .bin (Y arriba, mira a +Z). aDat = (oclusión, translucidez, distancia al borde / 12 mm, pieza).
"""
import json, os, sys, time
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

AQUI = os.path.dirname(os.path.abspath(__file__)); cual = sys.argv[1] if len(sys.argv) > 1 else 'medio'; t0 = time.time()
D = np.load(f'/tmp/boda/robot_{cual}.npz'); nom, mats = list(D['nombres']), list(D['mats']); hu = json.loads(str(D['huesos'])); ojos = json.loads(str(D['ojos']))
S = [{k: D[f'{i}_{k}'] for k in ('pos', 'nor', 'tri', 'borde', 'atr', 'base', 'si', 'sw')} for i in range(len(nom))]
n0 = np.cumsum([0] + [len(q['pos']) for q in S]); P = np.concatenate([q['pos'] for q in S]); N = np.concatenate([q['nor'] for q in S]); T = np.concatenate([q['tri'] + n0[i] for i, q in enumerate(S)]); mv = np.concatenate([[mats[i]] * len(q['pos']) for i, q in enumerate(S)])
opaco = np.concatenate([[mats[i] not in ('cristal', 'luz')] * len(q['tri']) for i, q in enumerate(S)])
bvh = BVHTree.FromPolygons(P.tolist(), T[opaco].tolist(), epsilon=0.0)
nr = 40 if cual == 'medio' else 56; g = (np.arange(nr) + .5) / nr; ph = np.pi * (1 + 5 ** .5) * np.arange(nr); R = np.stack([np.sqrt(g) * np.cos(ph), np.sqrt(g) * np.sin(ph), np.sqrt(1 - g)], 1)     # coseno
a = np.where(np.abs(N[:, 2:]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); X = np.cross(a, N); X /= np.maximum(np.linalg.norm(X, axis=1, keepdims=True), 1e-9); Y = np.cross(N, X); dmax = .11
AO = np.ones(len(P)); O = P + N * 4e-4; rc = bvh.ray_cast
for i in range(len(P)):
    o = Vector(O[i]); d = R[:, :1] * X[i] + R[:, 1:2] * Y[i] + R[:, 2:] * N[i]; s = 0.
    for v in d.tolist():
        h = rc(o, v, dmax)[3]
        if h is not None: s += 1 - (h / dmax) ** .8
    AO[i] = 1 - s / nr
print(f'oclusión de {len(P)} vértices en {time.time() - t0:.0f} s', AO.min().round(2), AO.mean().round(2))
# translucidez: lo fino deja pasar la luz (cantos, nariz, labios, párpados, dedos)
TR = np.zeros(len(P)); esc = np.array([[0, 0, -1.], [.5, 0, -.87], [-.5, 0, -.87], [0, .5, -.87], [0, -.5, -.87]])
for i, q in enumerate(S):
    r = slice(n0[i], n0[i + 1])
    if mats[i] == 'porcelana': TR[r] = .25 + .75 * np.exp(-np.maximum(q['borde'], 0) / .0035)
    if mats[i] == 'cara':
        b2 = bvh; g = np.zeros(len(q['pos']))
        for j in range(len(g)):
            k = n0[i] + j; o = Vector(P[k] - N[k] * .0012); L = []
            for e in esc: h = rc(o, (X[k] * e[0] + Y[k] * e[1] + N[k] * e[2]).tolist(), .08)[3]; L.append(.08 if h is None else h)
            g[j] = np.mean(L)
        TR[r] = np.clip(.12 + .95 * np.exp(-g / .020), 0, 1)
yup = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); sal = os.path.join(AQUI, '..', 'web', 'modelos'); os.makedirs(sal, exist_ok=True); B, off, M = [], 0, []
def mete(a):
    global off
    b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); o = off; B.append(b); off += len(b); return [o, int(a.size)]
rng = np.random.default_rng(7); idp = {n: int(x) for n, x in zip(nom, rng.permutation(len(nom)))}
for m in dict.fromkeys(mats):
    I = [i for i in range(len(nom)) if mats[i] == m]; c = np.cumsum([0] + [len(S[i]['pos']) for i in I]); sl = np.concatenate([np.arange(n0[i], n0[i + 1]) for i in I]); cat = lambda k: np.concatenate([S[i][k] for i in I])
    pi = np.concatenate([[idp[nom[i]]] * len(S[i]['pos']) for i in I]); bo = cat('borde'); dat = np.stack([AO[sl], TR[sl], np.clip(bo / .012, 0, 1), pi / 255], 1); e = dict(mat=m, nv=len(sl), nt=int(sum(len(S[i]['tri']) for i in I)))
    e['pos'] = mete(yup(P[sl]).astype('<f4')); nn = np.concatenate([yup(N[sl]), np.zeros((len(sl), 1))], 1); e['nor'] = mete(np.round(np.clip(nn, -1, 1) * 32767).astype('<i2')); e['dat'] = mete(np.round(np.clip(dat, 0, 1) * 255).astype('u1')); e['s'] = mete(bo.astype('<f4'))
    e['si'] = mete(cat('si').astype('u1')); sw = np.round(cat('sw') * 255).astype(int); sw[:, 0] += 255 - sw.sum(1); e['sw'] = mete(np.clip(sw, 0, 255).astype('u1')); e['idx'] = mete(np.concatenate([S[i]['tri'] + c[j] for j, i in enumerate(I)]).astype('<u4'))
    if m == 'cara': e['cierra'] = mete(yup(cat('atr')[:, :3]).astype('<f4')); e['tierna'] = mete(yup(cat('atr')[:, 3:]).astype('<f4'))
    e['piezas'] = [[nom[i], int(c[j]), int(c[j + 1])] for j, i in enumerate(I)]; M.append(e)
v = lambda p: [round(p[0], 5), round(p[2], 5), round(-p[1], 5)]
json.dump(dict(licencia='cuerpo base: MakeHuman (CC0)', altura=1.72, huesos=[dict(n=h['n'], p=h['p'], h=v(h['h']), t=v(h['t'])) for h in hu], ojos={k: [v(o[0]), round(o[1], 5)] for k, o in ojos.items()}, mallas=M), open(f'{sal}/robot_{cual}.json', 'w')); open(f'{sal}/robot_{cual}.bin', 'wb').write(b''.join(B)); print('exportado', off // 1024, 'KB', f'{time.time() - t0:.0f} s')

if '--vistas' in sys.argv:
    out = sys.argv[sys.argv.index('--vistas') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .4, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
    kc, kt = (float(sys.argv[sys.argv.index(x) + 1]) if x in sys.argv else 0 for x in ('--parpados', '--tierna'))
    for i, q in enumerate(S):
        if mats[i] == 'cara': q['pos'] = q['pos'] + kc * q['atr'][:, :3] + kt * q['atr'][:, 3:]
    COL = dict(cara=((.8, .79, .77), .16, 0), porcelana=((.8, .79, .77), .16, 0), goma=((.015, .015, .017), .55, 0), metal=((.35, .35, .38), .28, 1), cristal=((.05, .06, .08), .05, 0), luz=((.2, .6, 1), .4, 0), corazon=((1, .5, .2), .2, 0), ojo=((.01, .01, .012), .05, 0))
    for m, (c, r, me) in COL.items():
        I = [i for i in range(len(nom)) if mats[i] == m]; c0 = np.cumsum([0] + [len(S[i]['pos']) for i in I]); mesh = bpy.data.meshes.new(m); mesh.from_pydata(np.concatenate([S[i]['pos'] for i in I]).tolist(), [], np.concatenate([S[i]['tri'] + c0[j] for j, i in enumerate(I)]).tolist()); mesh.shade_smooth(); mesh.normals_split_custom_set_from_vertices(np.concatenate([S[i]['nor'] for i in I]).tolist())
        o = bpy.data.objects.new(m, mesh); sc.collection.objects.link(o); k = bpy.data.materials.new(m); k.use_nodes = True; b = k.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; mesh.materials.append(k)
        if m in ('luz', 'corazon'): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 3
        if m == 'cristal': b.inputs['Transmission Weight'].default_value = .85; b.inputs['Base Color'].default_value = (.5, .55, .6, 1)
    def luz(p, a, s, e): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('l', l); o.location = p; o.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    luz((-1.6, -2, 2.6), (0, 0, 1.2), 1.2, 60); luz((1.8, 1.6, 2.2), (0, 0, 1.3), .8, 70); luz((-2, 1.4, 1.8), (0, 0, 1.2), .6, 40)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    for nn, (p, a, f, W, H) in dict(cuerpo=((.9, -3.4, 1.15), (0, 0, .88), 50, 420, 760), espalda=((-1.2, 3.3, 1.2), (0, 0, .88), 50, 420, 760), cara=((.34, -.72, 1.62), (0, -.05, 1.595), 60, 620, 700), perfil=((-.95, -.06, 1.60), (0, -.055, 1.595), 60, 620, 700), pecho=((.45, -1.1, 1.35), (0, -.05, 1.25), 50, 620, 620), mano=((.62, -.75, 1.12), (.49, -.23, 1.0), 60, 620, 620)).items():
        if '--solo' in sys.argv and nn not in sys.argv[sys.argv.index('--solo') + 1].split(','): continue
        cam.location = p; cam.rotation_euler = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = f; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.filepath = f'{out}/{nn}.png'; bpy.ops.render.render(write_still=True)
    print(f'vistas en {time.time() - t0:.0f} s')
