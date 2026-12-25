"""«Asiento trasero» · las manos de quien conduce, agarrando el aro de verdad: la palma se apoya y cada dedo se va cerrando, falange a falange,
hasta que su piel toca el aro (sin atravesarlo). Mangas de punto oscuro simuladas como tela y las rodillas con vaqueros.
    import manos; manos.poner(s)          (crea ManoIzq, ManoDer, MangaIzq, MangaDer y PiernaIzq/Der en la escena abierta)
La solución se guarda en out/manos.npz:  /opt/bpy/bin/python blender/manos.py resolver"""
import math, os, sys, time
import bpy
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); I3 = np.eye(3)
C = np.array([.3857, -.5579, .8429]); NV = np.array([0., .9643, .2648]); NV /= np.linalg.norm(NV); IZ = np.array([1., 0, 0]); AR = np.cross(IZ, NV) * -1        # centro del aro, eje hacia el conductor, izquierda y arriba
if AR[2] < 0: AR = -AR
u_ = lambda v: v / np.linalg.norm(v)


def rot(eje, g):
    x, y, z = u_(np.asarray(eje, float)); a = math.radians(g); c, s = math.cos(a), math.sin(a); K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return I3 + s * K + (1 - c) * K @ K


class Brazo:
    def __init__(s):
        d = np.load(os.path.join(P0, 'out', 'manos_base.npz')); s.P, s.N, s.F, s.W, s.una = d['P'].astype(float), d['N'], d['F'], d['W'].astype(float), d['una']; s.h = [x[:-2] for x in d['huesos']]; s.i = {n: k for k, n in enumerate(s.h)}
        s.pa = {n: p[:-2] for n, p in zip(s.h, d['padre'])}; s.cab = {n: d['cab'][k] for k, n in enumerate(s.h)}; s.cola = {n: d['cola'][k] for k, n in enumerate(s.h)}; s.R = {}
        wr = s.cab['wrist']; k = [s.cab[f'finger{i}-1'] for i in (2, 3, 4, 5)]; s.lar = u_(np.mean(k, 0) - wr); lat = k[0] - k[3]; s.lat = u_(lat - s.lar * (lat @ s.lar)); n = np.cross(s.lar, s.lat); s.pal = n if (s.cola['finger1-3'] - wr) @ n > 0 else -n; s.km = np.mean(k, 0); s.wr = wr
        s.dom = s.W.argmax(1)
    def fk(s):                                             # la muñeca es la raíz; el antebrazo gira aparte (R['ante'])
        G, T = {'wrist': I3}, {'wrist': s.cab['wrist']}
        for n in s.h:
            if n.startswith('lowerarm') or n == 'wrist': continue
            p = s.pa[n]; G[n] = G[p] @ s.R.get(n, I3); T[n] = T[p] + G[p] @ (s.cab[n] - s.cab[p])
        A = s.R.get('ante', I3)
        for n in ('lowerarm01', 'lowerarm02'): G[n] = A; T[n] = s.wr + A @ (s.cab[n] - s.wr)
        return G, T
    def piel(s, sel=None):
        G, T = s.fk(); P, W = (s.P, s.W) if sel is None else (s.P[sel], s.W[sel]); o = np.zeros_like(P)
        for n, k in s.i.items():
            w = W[:, k:k + 1]
            if w.max() > 1e-4: o += w * ((P - s.cab[n]) @ G[n].T + T[n])
        return o
    def dir_(s, n):
        G, T = s.fk(); return u_(G[n] @ (s.cola[n] - s.cab[n]))
    def girar(s, n, eje, g):                               # giro extra en ejes de la mano
        G, _ = s.fk(); Gp = G[s.pa[n]]; s.R[n] = Gp.T @ rot(eje, g) @ Gp @ s.R.get(n, I3)


# sección del aro medida cada pocos grados sobre la horizontal: centro (radio y altura) y medio grosor (elipse), en milímetros
_T = np.array([(-40, 183.3, 8.0, 13.8), (14, 183.0, 8.0, 13.8), (18, 183.3, 8.0, 13.8), (22, 185.3, 7.8, 13.2), (26, 185.7, 7.6, 14.0), (30, 185.4, 7.5, 15.7), (34, 185.2, 7.3, 17.1), (38, 185.6, 7.1, 17.8), (42, 186.7, 7.0, 17.8), (46, 188.7, 6.8, 16.9),
               (50, 191.0, 6.7, 15.6), (56, 193.2, 6.5, 14.7), (62, 194.3, 6.3, 14.7), (70, 195.9, 6.0, 14.3), (80, 196.9, 5.7, 14.2), (90, 197.3, 5.6, 14.1)])


def aro(ang):                                              # centro del tubo a «ang» grados sobre la horizontal (izquierda = 0, arriba = 90)
    r, h = np.interp(ang, _T[:, 0], _T[:, 1]) / 1000, np.interp(ang, _T[:, 0], _T[:, 2]) / 1000; a = math.radians(ang); return C + (IZ * math.cos(a) + AR * math.sin(a)) * r + NV * h


def sd(X):                                                 # distancia con signo a la superficie del aro (negativa = dentro)
    q = X - C; u, w, h = q @ IZ, q @ AR, q @ NV; r = np.hypot(u, w); g = np.degrees(np.arctan2(w, u)); g = np.where(g > 90, 180 - g, g); dr, dh = r - np.interp(g, _T[:, 0], _T[:, 1]) / 1000, h - np.interp(g, _T[:, 0], _T[:, 2]) / 1000; a, b = np.interp(g, _T[:, 0], _T[:, 3]) / 1000, .0166
    k0, k1 = np.hypot(dr / a, dh / b), np.hypot(dr / a ** 2, dh / b ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def agarrar(ang, codo, phi=24., beta=17., a=.016, apriete=0., semilla=1, lado=1, log=True):
    """Mano izquierda en el ángulo «ang»; lado −1 = la derecha, resuelta en el espejo (el volante es simétrico)."""
    B = Brazo(); r = np.random.default_rng(semilla); Q = aro(ang); t = u_(aro(ang + 2) - aro(ang - 2)); rho = u_((Q - C) - NV * ((Q - C) @ NV)); rho = u_(rho - t * (rho @ t))
    f = math.radians(phi); m = -(rho * math.cos(f) + NV * math.sin(f)); be = math.radians(beta); ax = u_(B.lat * math.cos(be) + B.lar * math.sin(be)); ax = u_(ax - B.pal * (ax @ B.pal)); A = np.stack([t, m, np.cross(t, m)], 1) @ np.stack([ax, B.pal, np.cross(ax, B.pal)], 1).T
    c = B.km - B.lar * a + B.pal * .029; coche = lambda X: (X - c) @ A.T + Q
    dm = B.dom; pal_ = np.isin(dm, [B.i[n] for n in B.i if n.startswith(('wrist', 'metacarpal'))]); idx = np.nonzero(pal_ & ((B.P - B.km) @ B.pal > -.004))[0]; idx = r.permutation(idx)[:700]
    for _ in range(4):                                     # la palma se apoya: 1,5 mm de carne hundida
        s = sd(coche(B.P[idx])); c = c + B.pal * (-(s.min() + .0015 + .0008 * apriete)); coche = lambda X, c=c: (X - c) @ A.T + Q
    if log: print('palma', round(float(s.min()) * 1000, 2), 'mm')
    # dedos: abrir un poco y cerrar falange a falange hasta tocar
    for i, g in ((2, 5), (3, 1), (4, -2), (5, -7)): B.girar(f'finger{i}-1', B.pal, g if np.cross(B.pal, B.dir_('finger3-1')) @ B.lat > 0 else -g)
    sel = {(i, j): r.permutation(np.nonzero((dm == B.i[f'finger{i}-{j}']) & (B.W.max(1) > .55))[0])[:130] for i in range(1, 6) for j in (1, 2, 3)}; tol = {1: -.0012, 2: -.0012, 3: -.0010}; res = {}
    for i in (2, 3, 4, 5):                                 # los tres nudillos a la vez (como al cerrar la mano); al tocar una falange, se paran ella y las de antes
        g = np.array([-4., 4., 5.]); vel = np.array([1., 1.45, .75]) * .9; tope = np.array([80., 98., 58.]); libre = 0; base = dict(B.R); n = [f'finger{i}-{j}' for j in (1, 2, 3)]; ej = []
        for j in (0, 1, 2): d = B.dir_(n[j]); ej.append(u_(np.cross(d, B.pal)))
        eje = u_(np.mean(ej, 0))
        def pon(g):
            B.R = dict(base)
            for j in (0, 1, 2): B.girar(n[j], eje, g[j])
        while libre < 3:
            h = g.copy(); h[libre:] += vel[libre:]; h = np.minimum(h, tope); pon(h); toca = [sd(coche(B.piel(sel[(i, j + 1)]))).min() < tol[j + 1] - .0006 * apriete for j in (0, 1, 2)]; k = max([j for j in range(3) if toca[j]], default=-1)
            if k >= libre: libre = k + 1; continue
            if (h == g).all(): break
            g = h
        pon(g); res[i] = [round(float(x)) for x in g]
    # el pulgar: a lo largo del aro, apoyado por la yema
    base = dict(B.R); G0 = A.T @ t; mejor = (1e9, None); qs = np.concatenate([sel[(1, k)] for k in (1, 2, 3)]); tip = sel[(1, 3)]; ctr = None
    for it in range(2400):
        if it < 1200: x = r.uniform([-34, -34, -26, -8, -8], [34, 34, 26, 42, 52])
        else: x = ctr + r.normal(0, 1, 5) * np.array([7, 7, 6, 7, 8]) * (1 - (it - 1200) / 1300)
        B.R = dict(base); d = B.dir_('finger1-1'); e1 = u_(np.cross(d, B.pal)); B.girar('finger1-1', e1, x[0]); B.girar('finger1-1', B.pal, x[1]); B.girar('finger1-1', B.dir_('finger1-1'), x[2])
        for n, g in (('finger1-2', x[3]), ('finger1-3', x[4])): d = B.dir_(n); B.girar(n, np.cross(d, u_(np.cross(np.cross(B.dir_('finger1-1'), B.lat), d)) * 0 + B.pal), g)
        s = sd(coche(B.piel(qs))); st = s[-len(tip):]; dt = B.dir_('finger1-3'); co = 900 * abs(max(st.min(), -.002) + .0012) + 1500 * max(0, -.0018 - s.min()) + 2.2 * (1 - dt @ G0) + .00035 * (x[0] ** 2 + x[1] ** 2 + 1.5 * x[2] ** 2) + .0005 * ((x[3] - 12) ** 2 + (x[4] - 18) ** 2) + 60 * max(0, np.sort(s)[len(s) // 4] - .012)
        if co < mejor[0]: mejor = (co, dict(B.R), x.round(1), s.min()); ctr = x
        if it == 1199: ctr = mejor[2]
    B.R = mejor[1]
    # antebrazo hacia el codo
    wrc = coche(B.wr[None])[0]; dh = A.T @ u_(np.asarray(codo) - wrc); d0 = u_(B.cab['lowerarm01'] - B.wr); eje = np.cross(d0, dh); ang_ = math.degrees(math.atan2(np.linalg.norm(eje), d0 @ dh)); B.R['ante'] = rot(eje, ang_)
    X = coche(B.piel()); s = sd(X[r.permutation(len(X))[:4000]])
    if log: print(f'mano {ang}: dedos {res}\n   pulgar {mejor[2]} coste {mejor[0]:.2f}; muñeca {wrc.round(3)} doblada {ang_:.0f}°; lo que más entra {s.min() * 1000:.1f} mm')
    return X, wrc, coche


def espejar(X): X = X.copy(); X[:, 0] = 2 * C[0] - X[:, 0]; return X


def resolver():
    t = time.time(); o = {}
    for nom, ang, codo, phi, beta, sem, ap in (('izq', 27., (.605, -.21, .83), 20., 14., 1, 0.), ('der', 31., (.615, -.215, .81), 26., 18., 4, 0.)):
        X, wr, _ = agarrar(ang, codo, phi, beta, apriete=ap, semilla=sem); o[nom] = X if nom == 'izq' else espejar(X); o[nom + '_wr'] = wr if nom == 'izq' else espejar(wr[None])[0]; o[nom + '_codo'] = np.array(codo) if nom == 'izq' else espejar(np.array([codo]))[0]
    np.savez(os.path.join(P0, 'out', 'manos.npz'), **o); print(f'{time.time() - t:.1f} s')


def poner_mano(nombre, X, inv, mat):
    d = np.load(os.path.join(P0, 'out', 'manos_base.npz')); F = d['F'][:, ::-1] if inv else d['F']; me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(x) for x in X], [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F))
    a = me.attributes.new('una', 'FLOAT', 'POINT'); a.data.foreach_set('value', (d['una'] * .62).astype(np.float32)); q = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', d['P'].astype(np.float32).ravel()); me.materials.append(mat); me.validate(); me.update(); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); return o


def poner(s, mangas=True):
    sys.path.insert(0, os.path.join(P0, '..', 'armadura', 'blender')); import persona
    m = persona.mat_piel(); d = np.load(os.path.join(P0, 'out', 'manos.npz')); r = [poner_mano('ManoIzq', d['izq'], False, m), poner_mano('ManoDer', d['der'], True, m)]
    if mangas: p = mat_punto('Punto'); r += [poner_manga('MangaIzq', 'izq', p), poner_manga('MangaDer', 'der', p)] + piernas()
    return r


# ---------------------------------------------------------------- mangas: un tubo de punto más largo que el brazo, simulado como tela (se arruga solo)
def tubo(cen, rad, ejes, n=112):
    """cen: M×3, rad: M×2 (semiejes), ejes: M×2×3 → vértices y caras."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = cen[:, None] + (np.cos(a)[None, :, None] * ejes[:, None, 0] * rad[:, None, 0:1] + np.sin(a)[None, :, None] * ejes[:, None, 1] * rad[:, None, 1:2]); M = len(cen); i, j = np.meshgrid(np.arange(M - 1), np.arange(n), indexing='ij'); k = (j + 1) % n
    F = np.stack([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j], -1).reshape(-1, 4); return V.reshape(-1, 3), F


def manga(nombre, lado):
    """Simula la manga y guarda la forma final."""
    d = np.load(os.path.join(P0, 'out', 'manos.npz')); b = np.load(os.path.join(P0, 'out', 'manos_base.npz')); X = d[lado]; wr, co = d[lado + '_wr'], d[lado + '_codo']; e = u_(co - wr); L = .27; x1 = u_(np.cross(e, [0, 0, 1.])); x2 = np.cross(e, x1); T = (X - wr) @ e
    sc = bpy.context.scene; ant = T > .012; F = b['F'][ant[b['F']].all(1)][:, ::1 if lado == 'izq' else -1]; us = np.unique(F); re = np.zeros(len(X), int); re[us] = np.arange(len(us)); me = bpy.data.meshes.new('col'); me.from_pydata([tuple(v) for v in X[us]], [], re[F].tolist()); col = bpy.data.objects.new('col', me); sc.collection.objects.link(col); q = col.modifiers.new('d', 'DECIMATE'); q.ratio = .22; c = col.modifiers.new('c', 'COLLISION'); col.collision.thickness_outer = .004; col.collision.cloth_friction = 12
    M = 150; t = np.linspace(.020, .020 + L + .055, M); r = np.array([[np.percentile(np.abs((X[ant & (abs(T - q_) < .012)] - wr - e * q_) @ ax), 96) if (ant & (abs(T - q_) < .012)).sum() > 20 else np.nan for ax in (x1, x2)] for q_ in t]); ok = np.isfinite(r[:, 0]); r = np.stack([np.interp(t, t[ok], r[ok, k]) for k in (0, 1)], 1)
    cc = np.array([wr + e * q_ + sum(ax * np.median((X[ant & (abs(T - min(q_, .24)) < .012)] - wr) @ ax) for ax in (x1, x2)) for q_ in t]); u = np.clip((t - .02) / .062, 0, 1); hol = .0042 + .0125 * (u * u * (3 - 2 * u)); V, Fm = tubo(cc, r + hol[:, None], np.stack([np.tile(x1, (M, 1)), np.tile(x2, (M, 1))], 1)); rg = np.random.default_rng(3 if lado == 'izq' else 8); n = 112
    V += (e[None] * (rg.normal(0, 1, (M, 1, 1)) * .0006 + np.sin(np.arange(n) / n * 2 * np.pi + rg.uniform(0, 6))[None, :, None] * .0012 * u[:, None, None])).reshape(-1, 3); m = bpy.data.meshes.new(nombre); m.from_pydata([tuple(v) for v in V], [], Fm.tolist()); o = bpy.data.objects.new(nombre, m); sc.collection.objects.link(o)
    g = o.vertex_groups.new(name='pin'); puno = int((.058 / (L + .055)) * M); g.add(list(range(0, puno * n)), 1., 'REPLACE'); g.add(list(range((M - 3) * n, M * n)), 1., 'REPLACE'); K1 = o.shape_key_add(name='B'); K2 = o.shape_key_add(name='corta'); P2 = V.copy().reshape(M, n, 3); P2[M - 3:] += -e * .062 + np.array([0, 0, -.004]); a = math.radians(16 if lado == 'izq' else -13); R = rot(e, math.degrees(a)); P2[M - 3:] = (P2[M - 3:] - cc[-1]) @ R.T + cc[-1]
    P2[puno:M - 3] += -e[None, None] * (np.linspace(0, .060, M - 3 - puno)[:, None, None]) * 0; K2.data.foreach_set('co', P2.astype(np.float32).ravel()); K2.value = 0; K2.keyframe_insert('value', frame=1); K2.value = 1; K2.keyframe_insert('value', frame=26)
    cl = o.modifiers.new('tela', 'CLOTH'); st = cl.settings; st.quality = 7; st.mass = .32; st.tension_stiffness = st.compression_stiffness = 22; st.shear_stiffness = 9; st.bending_stiffness = 1.4; st.tension_damping = st.compression_damping = 8; st.bending_damping = .9; st.air_damping = 2; st.vertex_group_mass = 'pin'; st.pin_stiffness = 1; st.use_dynamic_mesh = True; cs = cl.collision_settings; cs.distance_min = .0035; cs.collision_quality = 3; cl.point_cache.frame_end = 44
    for f in range(1, 45): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).to_mesh(); S = np.empty(len(ev.vertices) * 3, np.float32); ev.vertices.foreach_get('co', S); np.savez(os.path.join(P0, 'out', f'manga_{lado}.npz'), V=S.reshape(-1, 3), F=Fm, n=n, puno=puno); print('manga', lado, 'puño', puno)


def mat_punto(nombre, color=(.012, .015, .024), n=112, puno=27, M=150):
    """Punto fino: canalé marcado en el puño y trama suave en el resto (las coordenadas van en el atributo «tela»: vuelta y largo)."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = .88; b.inputs['Sheen Weight'].default_value = .55; b.inputs['Sheen Roughness'].default_value = .4; b.inputs['Specular IOR Level'].default_value = .25
    a = N.new('ShaderNodeAttribute'); a.attribute_name = 'tela'; sx = N.new('ShaderNodeSeparateXYZ'); L.new(a.outputs['Vector'], sx.inputs[0])
    def mt(op, x, y=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        for k, v in enumerate((x, y)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, q.inputs[k])
            else: q.inputs[k].default_value = v
        return q.outputs[0]
    ca = mt('POWER', mt('ADD', mt('MULTIPLY', mt('SINE', mt('MULTIPLY', sx.outputs[0], 2 * math.pi * 44)), .5), .5), .6); fi = mt('MULTIPLY', mt('SINE', mt('MULTIPLY', sx.outputs[0], 2 * math.pi * 176)), mt('SINE', mt('MULTIPLY', sx.outputs[1], 2 * math.pi * 260))); h = mt('ADD', mt('MULTIPLY', ca, mt('MULTIPLY', sx.outputs[2], 1.)), mt('MULTIPLY', fi, .10))
    bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .9; bu.inputs['Distance'].default_value = .0016; L.new(h, bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal']); return m


def poner_manga(nombre, lado, mat):
    d = np.load(os.path.join(P0, 'out', f'manga_{lado}.npz')); V, F, n, pu = d['V'], d['F'], int(d['n']), int(d['puno']); M = len(V) // n; me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(x) for x in V], [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F)); t = np.zeros((len(V), 3), np.float32); a = (np.arange(len(V)) % n) / n; f = np.arange(len(V)) // n; t[:, 0] = np.abs(a - .5) * 2 * .5; t[:, 1] = f / M; t[:, 2] = np.clip((pu - f) / 2., 0, 1)
    q = me.attributes.new('tela', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', t.ravel()); me.materials.append(mat); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = .0022; s.offset = 1; z = o.modifiers.new('s', 'SUBSURF'); z.levels = z.render_levels = 1; return o


def piernas():
    """Muslos y rodillas con vaqueros oscuros: apenas se ven, debajo del volante."""
    import mathutils
    m = bpy.data.materials.new('Vaquero'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.018, .024, .040, 1); b.inputs['Roughness'].default_value = .85; b.inputs['Sheen Weight'].default_value = .3; r = []
    for nom, sx in (('PiernaIzq', 1), ('PiernaDer', -1)):
        P = np.array([(.38 + sx * .085, .16, .615), (.38 + sx * .10, -.02, .625), (.38 + sx * .125, -.22, .645), (.38 + sx * .145, -.385, .645), (.38 + sx * .148, -.475, .585), (.38 + sx * .135, -.56, .48), (.38 + sx * .115, -.66, .35)]); R = np.array([(.088, .080), (.086, .078), (.076, .070), (.064, .062), (.062, .060), (.060, .060), (.055, .056)]); k = np.linspace(0, len(P) - 1.001, 130); i = k.astype(int); u = k - i
        g = lambda A: np.stack([.5 * (2 * A[j] + (A[min(j + 1, len(A) - 1)] - A[max(j - 1, 0)]) * w + (2 * A[max(j - 1, 0)] - 5 * A[j] + 4 * A[min(j + 1, len(A) - 1)] - A[min(j + 2, len(A) - 1)]) * w * w + (3 * A[j] - A[max(j - 1, 0)] - 3 * A[min(j + 1, len(A) - 1)] + A[min(j + 2, len(A) - 1)]) * w ** 3) for j, w in zip(i, u)])
        c, rr = g(P), g(R); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); x1 = np.cross(t, [0, 0, 1.]); x1 /= np.linalg.norm(x1, axis=1, keepdims=True); x2 = np.cross(t, x1); V, F = tubo(c, rr, np.stack([x1, x2], 1), 120); me = bpy.data.meshes.new(nom)
        n = np.array([0. if False else mathutils.noise.fractal(mathutils.Vector((v[0] * 16, v[1] * 34 + 9 * sx, v[2] * 22)), 1., 2., 4) for v in V]); C_ = np.repeat(c, 120, 0); V = V + (V - C_) / np.linalg.norm(V - C_, axis=1, keepdims=True) * (n * .0045)[:, None]; me.from_pydata([tuple(v) for v in V], [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(m); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); r.append(o)
    return r


if __name__ == '__main__' and 'resolver' in sys.argv: resolver()
if __name__ == '__main__' and 'mangas' in sys.argv:
    bpy.ops.wm.read_factory_settings(use_empty=True); manga('Manga', sys.argv[-1])
