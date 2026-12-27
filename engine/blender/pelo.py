"""Pelo de peluche hebra a hebra y formas lisas para Blender (Cycles). Reutilizable en cualquier vídeo.

  radial(F, c, rmax)     malla lisa de una forma definida por funciones (fusión suave de elipsoides) · «malla esculpida»
  barrido(P, R)          brazo, pierna, cola: tubo de grosor variable que sigue unos puntos
  peinar(V, F, …)        reparte hebras por la malla: raíces al azar, dirección, mechones, rizo, largo y grosor por zonas
  curvas(nombre, H, …)   crea el objeto de pelo; H se puede volver a escribir en cada fotograma (inercia al moverse)
Unidad: 1 = 10 cm. Todo con numpy (sin scipy, que el Python de Blender no trae).
"""
import bpy, bmesh, numpy as np


# ---------- formas ----------
def ell(p, c, r):
    r = np.asarray(r, float)
    return (np.linalg.norm((p - np.asarray(c, float)) / r, axis=1) - 1) * r.min()


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def ico(sub=5):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    return V, F


def radial(F, c, rmax, sub=6):
    """Punto de corte de cada dirección con la superficie F = 0 (la forma tiene que verse entera desde c)."""
    D, T = ico(sub); c = np.asarray(c, float)
    a = np.zeros(len(D)); b = np.full(len(D), float(rmax))
    for _ in range(34):
        m = (a + b) / 2; dentro = F(c + D * m[:, None]) < 0
        a = np.where(dentro, m, a); b = np.where(dentro, b, m)
    return c + D * a[:, None], T


def gradiente(F, P, e=1e-3):
    G = np.stack([F(P + e * u) - F(P - e * u) for u in np.eye(3)], 1)
    return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9)


def curva(P, n):
    """Catmull-Rom por los puntos P (columnas de más, como el radio, se interpolan igual)."""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    t = np.linspace(0, len(P) - 1 - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]
    a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)


def barrido(P, n=64, m=40, aplana=1.):
    """P: filas (x, y, z, radio). Extremos redondeados."""
    C = curva(P, n); X, R = C[:, :3], C[:, 3].copy()
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]
    for ext, r0 in ((s, R[0]), (s[-1] - s, R[-1])):
        k = np.clip(ext / r0, 0, 1); R *= np.sqrt(np.clip(1 - (1 - k) ** 2, 0, 1)) + 1e-4
    T = np.gradient(X, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    N = np.zeros_like(T); v = np.cross(T[0], [0, 0, 1.]); v = v if np.linalg.norm(v) > .1 else np.cross(T[0], [1., 0, 0])
    for i in range(len(T)):
        v = v - T[i] * v.dot(T[i]); v /= np.linalg.norm(v); N[i] = v
    B = np.cross(T, N); a = np.linspace(0, 2 * np.pi, m, endpoint=False)
    V = X[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * N[:, None] + aplana * np.sin(a)[None, :, None] * B[:, None])
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); k = (j + 1) % m
    q = np.stack([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j], -1).reshape(-1, 4)
    return V.reshape(-1, 3), np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def malla(nombre, V, F, mat=None, suave=True):
    me = bpy.data.meshes.new(nombre); me.from_pydata(np.asarray(V).tolist(), [], np.asarray(F).tolist()); me.update()
    if suave: me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o


# ---------- ruido ----------
def _h(i, s=0):
    n = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.


def ruido(P, f=1., s=0):
    p = P * f; i = np.floor(p).astype(np.int64); u = p - i; u = u * u * (3 - 2 * u); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = np.abs(1 - a - u[:, 0]) * np.abs(1 - b - u[:, 1]) * np.abs(1 - c - u[:, 2])
                r = r + w * _h(i + np.array([a, b, c]), s)
    return r * 2 - 1


def mechones(P, celda):
    """Centro de mechón más cercano (Voronoi con rejilla desordenada)."""
    p = P / celda; i = np.floor(p).astype(np.int64); mejor = np.full(len(P), 9e9); C = np.zeros_like(P)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                k = i + np.array([a, b, c]); q = k + np.stack([_h(k, 1), _h(k, 2), _h(k, 3)], 1)
                d = ((q - p) ** 2).sum(1); m = d < mejor; mejor[m] = d[m]; C[m] = q[m]
    return C * celda


# ---------- pelo ----------
S = np.array([0., .22, .48, .74, 1.])


def peinar(V, F, n, largo, peine, denso=None, tumba=.42, rizo=.10, mechon=.045, junta=.38, cae=.05, rng=None):
    """largo(p, nrm) y denso(p, nrm) → valor por raíz; peine(p, nrm) → hacia dónde se peina. Devuelve H (n, 5, 3), raíz y normal."""
    rng = rng or np.random.default_rng(1); A, B, C = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    N = np.cross(B - A, C - A); area = np.linalg.norm(N, axis=1) / 2; NF = N / np.maximum(2 * area, 1e-12)[:, None]
    VN = np.zeros_like(V)
    for k in range(3): np.add.at(VN, F[:, k], N)
    VN /= np.maximum(np.linalg.norm(VN, axis=1, keepdims=True), 1e-12)
    w = area * (denso((A + B + C) / 3, NF) if denso else 1.); f = rng.choice(len(F), n, p=w / w.sum())
    r1, r2 = np.sqrt(rng.random(n)), rng.random(n); ba = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
    P = (V[F[f]] * ba[..., None]).sum(1); M = (VN[F[f]] * ba[..., None]).sum(1); M /= np.linalg.norm(M, axis=1, keepdims=True)
    L = largo(P, M); ok = L > 0; P, M, L = P[ok], M[ok], L[ok] * rng.uniform(.72, 1.12, ok.sum())
    G = peine(P, M) + .55 * np.stack([ruido(P, 5.5, 11), ruido(P, 5.5, 12), ruido(P, 5.5, 13)], 1)
    G -= M * (G * M).sum(1, keepdims=True); G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-6)
    az = rng.normal(0, .20, (len(P), 3)); az -= M * (az * M).sum(1, keepdims=True)
    D = M * (1 - tumba) + G * tumba + az; D /= np.linalg.norm(D, axis=1, keepdims=True)
    c = mechones(P + .4 * mechon * az, mechon) - P; c -= M * (c * M).sum(1, keepdims=True)
    fase = rng.uniform(0, 6.283, len(P)); U = np.cross(D, M); U /= np.maximum(np.linalg.norm(U, axis=1, keepdims=True), 1e-6)
    s = S[None, :, None]; l = L[:, None, None]
    H = P[:, None] + l * (D[:, None] * s + G[:, None] * .35 * s ** 2) + junta * c[:, None] * s ** 1.6
    H = H + rizo * l * U[:, None] * np.sin(fase[:, None, None] + 4.2 * s) * s + np.array([0, 0, -cae]) * l * s ** 2 * 3
    return H, P, M


def curvas(nombre, H, col, r0, mat, punta=.35):
    cu = bpy.data.hair_curves.new(nombre); n, k = H.shape[:2]; cu.add_curves([k] * n)
    cu.position_data.foreach_set('vector', H.astype(np.float32).ravel())
    r = (np.asarray(r0, float).reshape(-1, 1) * (1 - (1 - punta) * S[None] ** 1.5)) * np.ones((n, 1))
    a = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', r.astype(np.float32).ravel())
    a = cu.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); a.data.foreach_set('color', np.c_[col, np.ones(n)].astype(np.float32).ravel())
    cu.materials.append(mat); o = bpy.data.objects.new(nombre, cu); bpy.context.scene.collection.objects.link(o)
    return o


def material_pelo(nombre='pelo', brillo=.45, rug=.42):
    """Fibra sintética: difusa con brillo a lo largo y algo de luz que la atraviesa (contraluz)."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    at = N.new('ShaderNodeAttribute'); at.attribute_name = 'col'
    ci = N.new('ShaderNodeHairInfo'); mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .80; mr.inputs[4].default_value = 1.12
    L.new(ci.outputs['Random'], mr.inputs[0]); mu = N.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'
    L.new(at.outputs['Color'], mu.inputs[0]); L.new(mr.outputs[0], mu.inputs['Scale'])
    di = N.new('ShaderNodeBsdfDiffuse'); tr = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .34
    br = N.new('ShaderNodeBsdfHair'); br.component = 'Reflection'; br.inputs['RoughnessU'].default_value = rug; br.inputs['RoughnessV'].default_value = rug * 1.6
    br.inputs['Color'].default_value = (brillo, brillo, brillo, 1); br.inputs['Offset'].default_value = -.05
    fr = N.new('ShaderNodeMixShader'); fr.inputs[0].default_value = .16
    L.new(mu.outputs[0], di.inputs[0]); L.new(mu.outputs[0], tr.inputs[0]); L.new(di.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], fr.inputs[1]); L.new(br.outputs[0], fr.inputs[2]); o = N.new('ShaderNodeOutputMaterial'); L.new(fr.outputs[0], o.inputs[0])
    return m
