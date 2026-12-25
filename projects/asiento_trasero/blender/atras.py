"""«Asiento trasero» · lo que pasa detrás sin que haya nadie: el asiento se HUNDE bajo un peso y el CINTURÓN se cruza solo, tenso alrededor de un cuerpo que no se ve.
  hundir(h)      0…1: huella de muslos y nalgas en el cojín y espalda en el respaldo (mueve los vértices y también sus normales)
  cinta(k, …)    0…1: la lengüeta sale de su sitio, cruza por delante y entra en el cierre; la correa se tensa sobre un torso invisible (hilo tirante con choque)
Uso: /opt/bpy/bin/python blender/atras.py base | final | final2 | hund i0 i1 | cinta i0 i1 | lado | prueba …   (HILOS=n)"""
import shutil, json, math, os, sys, time
import numpy as np
import bpy
from mathutils import Matrix, Vector
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, AQUI)
import escena as E
X0 = -.355                                                  # centro de la plaza de atrás a la derecha
N_HUND, FPS_CINTA = 14, 15
u_ = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


# ---------------------------------------------------------------- la huella
def D_cojin(P):
    x, y, z = P[:, 0] - X0, P[:, 1], P[:, 2]; en = ss(.40, .455, z) * (1 - ss(.60, .68, z)) * (1 - ss(.90, .97, y))
    mus = sum(np.exp(-((x - s * .082) / .054) ** 2) for s in (-1, 1)) * ss(.45, .60, y) * (1 - ss(.80, .92, y)) * .027; nal = np.exp(-((x / .150) ** 2 + ((y - .795) / .095) ** 2) ** 1.45) * .052
    bor = np.exp(-((np.hypot(x / 1.35, (y - .77) / 1.0) - .165) / .030) ** 2); an = np.arctan2(y - .77, x); arr = bor * (.0022 * np.sin(an * 17 + 2.2 * np.sin(an * 3)) + .0014 * np.sin(an * 29 + 1.))
    return (mus + nal + arr - .0060 * np.exp(-((np.hypot(x, y - .74) - .215) / .035) ** 2)) * en


def D_resp(P):
    x, y, z = P[:, 0] - X0, P[:, 1], P[:, 2]; return .019 * np.exp(-((x / .135) ** 2 + ((z - .86) / .16) ** 2) ** 1.2) * ss(.55, .64, z) * ss(.84, .90, y) + .0012 * np.sin(z * 95 + 2 * np.sin(x * 21)) * np.exp(-((x / .16) ** 2 + ((z - .70) / .06) ** 2)) * ss(.86, .92, y)


class Asiento:
    def __init__(s):
        s.o = []
        for n in ('Rear Seats_Rear Seats_0', 'Rear Seats_Rear Seats_0.001'):
            o = bpy.data.objects[n]; me = o.data; M = np.array(o.matrix_world); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); W = V @ M[:3, :3].T + M[:3, 3]; m = (abs(W[:, 0] - X0) < .30) & (W[:, 1] > .42) & (W[:, 1] < 1.25) & (W[:, 2] > .38) & (W[:, 2] < 1.15)
            L = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', L); li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li); R = np.linalg.inv(M[:3, :3]).T; s.o.append(dict(o=o, M=M, Mi=np.linalg.inv(M), W=W, m=m, N=u_(L.reshape(-1, 3).astype(float) @ R.T), li=li, Ri=M[:3, :3].T))
            if me.shape_keys: o.shape_key_clear()
    def hundir(s, h, cuerpo=1.):
        for d in s.o:
            W, m = d['W'].copy(), d['m']; P = W[m]; e = 1e-3; Gr = np.zeros((len(W), 3)); an = np.zeros((len(W), 3)); a1, a2 = np.array([0, 0, -1.]), np.array([0, .90, .10]); lis = d['li']; N = d['N'].copy(); ok = m[lis]
            for a, D in ((a1, D_cojin), (a2, D_resp)):
                v = D(P); g = np.stack([(D(P + np.eye(3)[k] * e) - D(P - np.eye(3)[k] * e)) / (2 * e) for k in range(3)], 1); W[m] += h * v[:, None] * a; G = np.zeros((len(W), 3)); G[m] = g; N[ok] -= h * G[lis[ok]] * (d['N'][ok] @ a)[:, None]
            me = d['o'].data; q = W @ d['Mi'][:3, :3].T + d['Mi'][:3, 3]; me.vertices.foreach_set('co', q.astype(np.float32).ravel()); me.update(); me.normals_split_custom_set(u_(u_(N) @ d['Ri'].T).astype(np.float32)); me.update()


# ---------------------------------------------------------------- el cuerpo que no se ve (solo sirve para que la correa se apoye en él)
def _elip(P, c, r, incl=0.):
    q = P - c; a = math.radians(incl); y, z = q[:, 1] * math.cos(a) - q[:, 2] * math.sin(a), q[:, 1] * math.sin(a) + q[:, 2] * math.cos(a); q = np.stack([q[:, 0], y, z], 1); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / np.square(r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def _caps(P, a, b, r): t = np.clip((P - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(P - a - t[:, None] * (b - a), axis=1) - r


def cuerpo(P, resp=0.):
    d = [_elip(P, np.array([X0, .945, .865]), np.array([.142, .100 + .004 * resp, .215]), 24.), _elip(P, np.array([X0, .835, .635]), np.array([.158, .110, .125]), 20.), _elip(P, np.array([X0, 1.035, 1.000]), np.array([.165, .060, .055]), 0.)] + [_caps(P, np.array([X0 + s * .078, .80, .585]), np.array([X0 + s * .095, .40, .600]), .068) for s in (-1, 1)]
    d = np.stack(d); k = .020; return -k * np.log(np.exp(-d / k).sum(0))


def respaldo(P):
    q = P[:, 1:] - np.array([1.007, .640]); b = np.array([.142, .352]); t = np.clip(q @ b / (b @ b), 0, 1); return np.hypot(*(q - t[:, None] * b).T) - .070


def choque(P, resp=0., resp_=True): return np.minimum(cuerpo(P, resp), respaldo(P)) if resp_ else cuerpo(P, resp)


def grad(P, resp=0.): e = 1e-4; return u_(np.stack([choque(P + np.eye(3)[k] * e, resp) - choque(P - np.eye(3)[k] * e, resp) for k in range(3)], 1))


def tirante(a, b, n=70, hol=.004, it=520, ini=None, resp=0.):
    """Hilo tenso de a a b que rodea el cuerpo por delante."""
    if ini is None:
        t = np.linspace(0, 1, n)[:, None]; X = a + (b - a) * t; X[:, 1] -= .16 * np.sin(np.pi * t[:, 0]) ** .8
    else: X = ini.copy(); X[0], X[-1] = a, b
    for i in range(it):
        X[1:-1] = X[1:-1] * .12 + (X[:-2] + X[2:]) * .44; s = choque(X, resp) - hol; m = s < 0
        if m.any(): X[m] -= s[m][:, None] * grad(X[m], resp)
        X[0], X[-1] = a, b
    return X


RANURA = np.array([-.611, 1.335, 1.066]); ANCLA = np.array([-.548, .925, .492]); REPOSO = np.array([-.5995, .922, .664]); CIERRE = np.array([-.168, .842, .540]); EJE_C = u_(np.array([.02, -.34, .94]))     # cierre: base y hacia dónde sale
CAMINO = np.array([REPOSO, (-.603, .845, .735), (-.585, .735, .800), (-.500, .655, .800), (-.385, .625, .745), (-.270, .655, .675), (-.195, .735, .640), CIERRE + EJE_C * .092, CIERRE + EJE_C * .056])


def spline(P, k):
    n = len(P) - 1; x = min(max(k, 0), 1) * n; i = min(int(x), n - 1); u = x - i; p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n)]; return .5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)


def marco_lengua(k):
    """Ejes de la lengüeta: ancho, punta y normal (de colgada en la correa a clavada en el cierre)."""
    d0, d1 = np.array([0, -.735, -.677]), -EJE_C; x0, x1 = np.array([1., 0, 0]), u_(np.array([.80, .58, .22])); w = ss(.25, .97, k); m = np.array([.42, -.25, -.87]); d = u_(u_(d0 * (1 - w) + m * 2 * w * (1 - w) + d1 * w)); x = x0 * (1 - w) + x1 * w; x = u_(x - d * (x @ d)); return x, d, np.cross(x, d)


def cinta_puntos(k, resp=0., tension=1.):
    T = spline(CAMINO, k); x, d, n = marco_lengua(k); w = ss(.05, .30, k); S = np.array([-.590, 1.12, 1.082]) * (1 - ss(.12, .60, k)) + np.array([-.470, 1.022, 1.064]) * ss(.12, .60, k); A = np.concatenate([tirante(RANURA, S, n=30, resp=resp), tirante(S, T, n=62, resp=resp)[1:]])
    for _ in range(26):
        A[1:-1] = A[1:-1] * .4 + (A[:-2] + A[2:]) * .3; q = choque(A, resp) - .004; m = q < 0; m[[0, -1]] = False
        if m.any(): A[m] -= q[m][:, None] * grad(A[m], resp)
    q = np.linspace(0, 1, 44); pol = lambda p: (math.atan2(-(p[0] - X0), -(p[1] - .835)), math.hypot(p[0] - X0, p[1] - .835)); (aT, rT), (aA, rA) = pol(T), pol(ANCLA)        # abajo: rodea la cintura, del cierre al costado
    rb = lambda a: .166 * .126 / np.sqrt((.126 * np.sin(a)) ** 2 + (.166 * np.cos(a)) ** 2); al = aT + (aA - aT) * q; r = rb(al) + (rT - rb(aT)) * (1 - q) ** 2.0 + (rA - rb(aA)) * q ** 2.0; zm = .628 * w + (T[2] + ANCLA[2]) / 2 * (1 - w); z = (1 - q) ** 2 * T[2] + 2 * q * (1 - q) * zm + q ** 2 * ANCLA[2]
    B = np.stack([X0 - r * np.sin(al), .835 - r * np.cos(al), z], 1); B = B * w + (T + (ANCLA - T) * q[:, None]) * (1 - w)
    if k < .30: r1 = RANURA + (T - RANURA) * np.linspace(0, 1, len(A))[:, None]; r2 = T + (ANCLA - T) * np.linspace(0, 1, 44)[:, None]; A = A * w + r1 * (1 - w)
    return A, B, T, (x, d, n)


def lazo(X, w0, w1):
    """Ancho de la correa a lo largo del hilo: sale con w0, llega con w1, se pega de plano al cuerpo donde lo toca y se retuerce suave por el aire."""
    t = u_(np.gradient(X, axis=0)); n = len(X); W = np.zeros((n, 3)); W[0] = u_(w0 - t[0] * (w0 @ t[0]))
    for i in range(1, n): v = W[i - 1] - t[i] * (W[i - 1] @ t[i]); W[i] = u_(v)           # transporte paralelo: sin giros propios
    B = np.cross(t, W); e = u_(w1 - t[-1] * (w1 @ t[-1])); th = math.atan2(e @ B[-1], e @ W[-1]); th = (th + math.pi / 2) % math.pi - math.pi / 2; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]); u = L / L[-1]; giro = th * ss(.0, 1., u)
    W1 = W * np.cos(giro)[:, None] + B * np.sin(giro)[:, None]; B1 = np.cross(t, W1); s = choque(X); g = grad(X); b = u_(np.cross(t, g)); fb = np.arctan2((b * B1).sum(1), (b * W1).sum(1)); c = np.exp(-np.maximum(s - .004, 0) / .014) * ss(.02, .14, u) * (1 - ss(.86, .98, u))
    z = c * np.exp(2j * fb) + (1 - c) * .55; k = np.exp(-((L[:, None] - L[None]) / .050) ** 2); k *= np.gradient(L)[None]; z = (k @ z) / k.sum(1); f = np.angle(z) / 2; f *= ss(0, .05, u) * (1 - ss(.95, 1., u)); return W1 * np.cos(f)[:, None] + B1 * np.sin(f)[:, None], t


def ancho_B(k, B, x):
    """Abajo la correa va de canto alrededor de la cintura; en la lengüeta y en el anclaje, como mandan ellos."""
    t = u_(np.gradient(B, axis=0)); q = np.linspace(0, 1, len(B))[:, None]; w = ss(.04, .30, k); ez = np.array([0, 0, 1.]); W = np.tile(ez, (len(B), 1)) - t * t[:, 2:3]; W += np.array([1., 0, 0]) * (1 - w) * 2.5; W = u_(W); W = np.where((W @ ez)[:, None] < -.2, -W, W); y = x if x @ W[3] >= 0 else -x; f = np.array([.93, .10, .36]) * w + np.array([1., 0, 0]) * (1 - w)
    W = y * (1 - ss(0, .26, q)) + W * ss(0, .26, q); W = W * (1 - ss(.72, 1., q)) + u_(f) * ss(.72, 1., q)
    for _ in range(8): W[1:-1] = (W[:-2] + 2 * W[1:-1] + W[2:]) / 4
    return u_(W - t * (W * t).sum(1, keepdims=True)), t


def malla_correa(nombre, X, W, t, mat, medio=.0235, gr=.0007):
    """Cinta con 9 puntos de ancho, un pelo combada y con canto."""
    n = np.cross(W, t); v = np.linspace(-1, 1, 9); V = X[:, None] + W[:, None] * (v * medio)[None, :, None] - n[:, None] * (.0011 * (1 - v ** 2))[None, :, None]; M, K = V.shape[:2]; V = np.stack([V + n[:, None] * gr, V - n[:, None] * gr]).reshape(-1, 3); F = []; o = M * K
    for i in range(M - 1):
        for j in range(K - 1): a = i * K + j; F += [(a, a + 1, a + K + 1, a + K), (o + a, o + a + K, o + a + K + 1, o + a + 1)]
        for j in (0, K - 1): a = i * K + j; F.append((a, a + K, o + a + K, o + a) if j == 0 else (a, o + a, o + a + K, a + K))
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]); uv = np.zeros((M, K, 3)); uv[..., 0] = v; uv[..., 1] = L[:, None]; ob = bpy.data.objects.get(nombre); me = bpy.data.meshes.new(nombre); me.from_pydata(V.tolist(), [], F); me.polygons.foreach_set('use_smooth', [True] * len(F)); at = me.attributes.new('tela', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', np.concatenate([uv.reshape(-1, 3)] * 2).astype(np.float32).ravel()); me.materials.append(mat); me.update()
    if ob is None: ob = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(ob)
    else: v_ = ob.data; ob.data = me; bpy.data.meshes.remove(v_)
    return ob


def mat_correa():
    m = bpy.data.materials.new('Correa'); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .50; b.inputs['Specular IOR Level'].default_value = .45; b.inputs['Sheen Weight'].default_value = .25; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'tela'; x = N.new('ShaderNodeSeparateXYZ'); L.new(a.outputs['Vector'], x.inputs[0])
    def mt(op, p, q=None):
        k = N.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((p, q)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, k.inputs[i])
            else: k.inputs[i].default_value = v
        return k.outputs[0]
    co = mt('ABSOLUTE', mt('SINE', mt('MULTIPLY', x.outputs[0], math.pi * 11))); tr = mt('SINE', mt('MULTIPLY', mt('ADD', x.outputs[1], mt('MULTIPLY', mt('ABSOLUTE', x.outputs[0]), .010)), 2 * math.pi * 620)); h = mt('ADD', mt('MULTIPLY', co, .8), mt('MULTIPLY', tr, .30)); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .8; bu.inputs['Distance'].default_value = .0007; L.new(h, bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.30, .285, .262, 1); r.color_ramp.elements[1].color = (.60, .575, .53, 1); r.color_ramp.elements[1].position = .55; L.new(co, r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); return m


def mate(nombre, col, ru, met=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = met; return m


def caja(nombre, tam, mat, bis=.0035, seg=4):
    x, y, z = [t / 2 for t in tam]; V = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]; F = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]; me = bpy.data.meshes.new(nombre); me.from_pydata(V, [], F); me.polygons.foreach_set('use_smooth', [True] * 6); me.materials.append(mat); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.harden_normals = True; return o


class Detras:
    """La escena con el asiento que se puede hundir y el cinturón propio (el del modelo, quitado)."""
    def __init__(s):
        s.s, _ = E.montar(manos_=False); s.s.render.use_persistent_data = True; s.s.cycles.debug_bvh_type = 'DYNAMIC_BVH'; s.A = Asiento(); b = bpy.data.objects['SeatBelts Rear_Rear Seats_0']; me = b.data; M = np.array(b.matrix_world); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); W = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; quita = (W[:, 0] > -.655) & (W[:, 0] < -.565); leng = quita & (W[:, 0] > -.6275) & (W[:, 0] < -.572) & (W[:, 1] > .884) & (W[:, 1] < .938) & (W[:, 2] > .626) & (W[:, 2] < .676)
        ed = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2); lab = np.arange(len(W))
        for _ in range(400):
            a = np.minimum(lab[ed[:, 0]], lab[ed[:, 1]]); n = lab.copy(); np.minimum.at(n, ed[:, 0], a); np.minimum.at(n, ed[:, 1], a); n = n[n]
            if (n == lab).all(): break
            lab = n
        z0 = np.full(len(W), 9.); np.minimum.at(z0, lab, W[:, 2]); z1 = np.full(len(W), -9.); np.maximum.at(z1, lab, W[:, 2]); larga = (z1 - z0)[lab] > .30; leng &= ~larga; F = [list(p.vertices) for p in me.polygons]; mi = [p.material_index for p in me.polygons]; FL = [f for f in F if leng[f].all()]; us = np.unique(np.concatenate(FL)); re = {v: i for i, v in enumerate(us)}
        x, d, n = marco_lengua(0.); R = np.stack([x, d, n], 1); s.leng_loc = (W[us] - REPOSO) @ R; q = bpy.data.meshes.new('Lengueta'); q.from_pydata(s.leng_loc.tolist(), [], [[re[v] for v in f] for f in FL]); q.polygons.foreach_set('use_smooth', [True] * len(FL)); q.materials.append(mate('MetalLengua', (.62, .62, .63), .22, 1.)); q.materials.append(mate('PlasticoLengua', (.012, .012, .013), .35)); cen = np.array([np.mean([s.leng_loc[re[v]] for v in f], 0) for f in FL]); q.polygons.foreach_set('material_index', [0 if c[1] > .012 else 1 for c in cen]); s.leng = bpy.data.objects.new('CintaLengueta', q); s.s.collection.objects.link(s.leng)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(quita)[0]], context='VERTS'); bm.to_mesh(me); bm.free(); me.update()
        s.mc = mat_correa(); neg = mate('PlasticoCierre', (.013, .013, .014), .38); rojo = mate('BotonRojo', (.55, .012, .010), .30); x_, d_, n_ = marco_lengua(1.); Rm = Matrix((x_, n_, EJE_C)).transposed()          # el cierre, con su botón rojo, sobre un tallo corto
        for nom, tam, dz, mt_, bi in (('Cierre', (.034, .021, .062), .004, neg, .005), ('CierreBoton', (.021, .0165, .010), .0335, rojo, .0022), ('CierreTallo', (.026, .008, .075), -.060, neg, .003)):
            o = caja(nom, tam, mt_, bi); o.matrix_world = Matrix.Translation(Vector(CIERRE + EJE_C * dz + (n_ * .0022 if 'Boton' in nom else 0))) @ Rm.to_4x4()
        s.cinta(0.); s.A.hundir(0.)
    def cinta(s, k, resp=0.):
        A, B, T, (x, d, n) = cinta_puntos(k, resp); WA, tA = lazo(A, np.array([1., 0, 0]), x); WB, tB = ancho_B(k, B, x); s.ca = [malla_correa('CintaA', A, WA, tA, s.mc), malla_correa('CintaB', B, WB, tB, s.mc)]; s.leng.matrix_world = Matrix.Translation(Vector(T)) @ Matrix((x, d, n)).transposed().to_4x4(); s.ca.append(s.leng); return s.ca


def lote(v, s, dir_, escala, spp, borde=None, extra=None, grupos=None, rapido=False):
    """Calcula una vista (o un trozo de ella) con todas las luces por separado."""
    o, W, H = E.camara(s, v); s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = int(W * escala), int(H * escala), 100; s.cycles.samples = spp; os.makedirs(dir_, exist_ok=True); r = s.render; r.use_border = bool(borde); r.use_crop_to_border = bool(borde)
    if borde: r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = borde
    if s.compositing_node_group: bpy.data.node_groups.remove(s.compositing_node_group)
    E.salida(s, 'x', dir_ + '/', grupos, rapido); r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', 4)); t = time.time(); bpy.ops.render.render(); t = time.time() - t; E.empaquetar(dir_); json.dump(dict(tipo=v['tipo'], loc=list(v['loc']), guin=v['guin'], cab=v['cab'], fov=v.get('fov'), W=r.resolution_x, H=r.resolution_y, borde=borde, **(extra or {})), open(os.path.join(dir_, 'cam.json'), 'w')); bpy.data.objects.remove(o); return t


def ocultar(v, extra=()):
    for ob in bpy.data.objects:
        if ob.type == 'MESH' and any(ob.name.startswith(k) for k in list(v.get('ocultar', [])) + list(extra)): ob.visible_camera = False


if __name__ == '__main__':
    a = sys.argv[1:]; V = dict(E.VISTAS['dentro']); O = os.path.join(P0, 'out'); t0 = time.time()
    if a[0] == 'prueba':                                    # atras.py prueba escala muestras h k [h k …]
        D = Detras(); ocultar(V); esc, spp = float(a[1]), int(a[2]); print(f'preparar {time.time() - t0:.1f} s', flush=True)
        for i in range(3, len(a), 2):
            h, k = float(a[i]), float(a[i + 1]); D.A.hundir(h); D.cinta(k); t = lote(V, D.s, os.path.join(O, 'atras', f'p_{int(h * 100):03d}_{int(k * 100):03d}'), esc, spp); print(f'PRUEBA h {h} k {k}: {t:.1f} s', flush=True)

    if a[0] in ('cinta', 'tcinta'):                          # solo la correa, un estado por fotograma: cinta f0 f1 paso escala muestras
        D = Detras(); D.A.hundir(1.); ocultar(V); L = json.load(open(os.path.join(O, 'linea.json')))
        for ob in bpy.data.objects:
            if ob.type == 'MESH' and not ob.name.startswith(('Cinta', 'Luz')): ob.is_holdout = True
            if ob.name.startswith('Luz'): ob.visible_camera = False
        fs = range(int(a[1]), int(a[2]), int(a[3])); esc, spp = float(a[4]), int(a[5]); print(f'preparar {time.time() - t0:.1f} s', flush=True)
        for f in fs:
            d = os.path.join(O, 'atras', 'cinta', f'{f:05d}')
            if os.path.exists(os.path.join(d, 'cam.json')): continue
            k = L['cinta'][f]; D.cinta(k); X = np.concatenate([np.array([(o.matrix_world @ v.co)[:] for v in list(o.data.vertices)[::3]]) for o in D.ca]); c = np.array(V['loc']); B = np.array(E.direccion(*(lambda q: (math.degrees(math.atan2(-q[0], -q[1])), math.degrees(math.asin(q[2]))))(np.array((V['a'] - V['loc']).normalized())))); q = X - c; r_ = u_(np.cross(B, [0, 0, 1.])); up = np.cross(r_, B); z = q @ B; h = math.tan(math.radians(V['fov'] / 2)); W_, H_ = V['res']; x, y = (q @ r_) / z / h * H_ / W_ / 2 + .5, (q @ up) / z / h / 2 + .5; m = .012; bo = (max(0, x.min() - m), min(1, x.max() + m), max(0, y.min() - m), min(1, y.max() + m))
            t = lote(V, D.s, d, esc, spp, borde=bo, extra=dict(k=k), grupos=['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto'], rapido=True); print(f'CINTA {f} k {k:.3f}: {t:.1f} s', flush=True)
    ZONA = (.02, .86, .0, .74)                               # lo que cambia al hundirse el asiento (de 0 a 1, desde abajo a la izquierda)
    if a[0] in ('base', 'final', 'final2'):                  # el asiento desde el espejo: vacío · hundido · hundido y con la sombra del cinturón cruzado (la correa va aparte)
        D = Detras(); ocultar(V, ['Cinta']); h, k = dict(base=(0, 0), final=(1, 0), final2=(1, 1))[a[0]]; D.A.hundir(h); D.cinta(k); n = dict(base='dentro', final='dentro_h', final2='dentro_c')[a[0]]
        t = lote(V, D.s, os.path.join(O, a[3] if len(a) > 3 else 'vistas', n), float(a[1]), int(a[2]), borde=None if a[0] == 'base' else ZONA); print(f'VISTA {n}: {t:.1f} s', flush=True)
    if a[0] == 'hund':                                      # hund escala muestras proceso procesos: el asiento hundiéndose, 16 estados
        D = Detras(); ocultar(V, ['Cinta']); L = json.load(open(os.path.join(O, 'linea.json'))); i0 = next(i for i, x in enumerate(L['hund']) if x > .004); i1 = next(i for i, x in enumerate(L['hund']) if x > .996)
        for j in list(range(1, 16))[int(a[3])::int(a[4])]:
            f = i0 + (i1 - i0) * j / 16; h = float(np.interp(f, range(len(L['hund'])), L['hund'])); D.A.hundir(h); t = lote(V, D.s, os.path.join(O, 'atras', 'hund', f'{j:02d}'), float(a[1]), int(a[2]), borde=ZONA, extra=dict(f=f, h=h), grupos=['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto'], rapido=True); print(f'HUND {j} f {f:.1f} h {h:.3f}: {t:.1f} s', flush=True)
    if a[0] == 'lado':                                      # al girarte: el asiento hundido y el cinturón puesto
        D = Detras(); W = dict(E.VISTAS['lado']); ocultar(W); D.A.hundir(1.); D.cinta(1.); t = lote(W, D.s, os.path.join(O, a[3] if len(a) > 3 else 'vistas', 'lado'), float(a[1]), int(a[2])); print(f'VISTA lado: {t:.1f} s', flush=True)
    if a[0] == 'cerca':                                     # distancia de los ojos a cada punto de la vista «lado» (rayos, sin render): el respaldo propio está a la sombra de tu cabeza
        s, _ = E.montar(manos_=False); W = E.VISTAS['lado']; ocultar(W); dg = bpy.context.evaluated_depsgraph_get(); n, m = 416, 368; Z = np.full((m, n), 9., np.float32); (g0, g1), (c0, c1) = W['guin'], W['cab']
        for i in range(m):
            for j in range(n):
                ok, p, _, _, ob, _ = s.ray_cast(dg, E.OJO, E.direccion(g0 + (j + .5) / n * (g1 - g0), c1 - (i + .5) / m * (c1 - c0)))
                if ok and ob.visible_camera: Z[i, j] = (p - E.OJO).length
        np.save(os.path.join(O, 'vistas', 'lado', 'distancia.npy'), Z); print(f'CERCA {time.time() - t0:.1f} s', float(Z.min()), flush=True)
    if a[0] == 'ventana':                                   # máscara limpia de la luneta y la ventanilla: ventana escala carpeta [escala carpeta …]
        s, _ = E.montar(manos_=False); ocultar(V); import bmesh
        for ob in list(bpy.data.objects):
            if ob.type != 'MESH': continue
            if ob.name.startswith(('Luz', 'RearDoorGlass', 'QuarterPanelGlass', 'QuarterpanelGlass', 'Windsheild Rear', 'SeatBelts Rear')): ob.visible_camera = False
            else: ob.is_holdout = True
        me = bpy.data.meshes.new('Cielo'); b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=16, v_segments=8, radius=60); b.to_mesh(me); o = bpy.data.objects.new('Cielo', me); s.collection.objects.link(o); s.cycles.max_bounces = 0; s.cycles.use_adaptive_sampling = False
        for i in range(1, len(a), 2):
            t = lote(V, s, os.path.join(O, 'atras', 'tmp_ventana'), float(a[i]), 12, grupos=['cielo'], rapido=True); shutil.copy(os.path.join(O, 'atras', 'tmp_ventana', 'alfa.npy'), os.path.join(O, a[i + 1], 'dentro', 'ventana.npy')); print(f'VENTANA {a[i]}: {t:.1f} s', flush=True)
