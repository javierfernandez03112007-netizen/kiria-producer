"""La almohada del cliente en Blender, con la forma ajustada a su foto (forma2.py + estado JSON del ajuste):
malla por marching cubes de la SDF, zonas (tela blanca arriba hasta la costura, malla gris en las paredes y abajo),
UV de la tela que sigue la superficie (desplegado conforme alineado con la planta), rombos hinchados en la geometría,
ribete abajo y materiales de Cycles.
    import almohada2; A = almohada2.construir(json.load(open('forma_ajustada.json')))
"""
import math
import numpy as np
import bpy
import bmesh
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

import os
import forma2
from almohada import nodos, N, mate, mat_ribete, COS45

# medidas sacadas de la foto del cliente con la cámara ajustada: rombos de ≈ 1,1 cm y malla de ≈ 3,6 mm
P_ROMBO = float(os.environ.get('ROMBO', 0.011))     # separación de las costuras del acolchado (m)
PUF = float(os.environ.get('PUF', 0.0011))          # lo que se hincha cada rombo
P_MALLA = float(os.environ.get('MALLA', 0.0036))    # paso de los agujeros de la malla (m)


def modelo(estado, g=0.001):
    return forma2.Modelo(planta=estado['planta'], alturas=estado['alturas'], radios=estado['radios'], ks=estado['ks'], g=g,
                         inc=estado.get('inc'), kss=estado.get('kss'), fino=estado.get('fino'), hoyo=estado.get('hoyo'))


def malla_sdf(m, paso=0.0018):
    """SDF en una rejilla 3D (por capas de z) y marching cubes. Devuelve (verts, caras)."""
    xs = np.arange(forma2.X0 + 0.01, forma2.X1 - 0.01, paso)
    ys = np.arange(forma2.Y0 + 0.01, forma2.Y1 - 0.01, paso)
    zs = np.arange(-0.004, 0.21, paso)
    XX, YY = np.meshgrid(xs, ys, indexing='ij')
    d2 = m._muestra(m.D, XX.ravel(), YY.ravel()).reshape(XX.shape)
    h = m._muestra(m.H, XX.ravel(), YY.ravel()).reshape(XX.shape)
    r = m._muestra(m.R, XX.ravel(), YY.ravel()).reshape(XX.shape)
    r = np.minimum(r, np.maximum(h - 0.012, 0.004))
    tg = m._muestra(m.T, XX.ravel(), YY.ravel()).reshape(XX.shape)
    F = np.empty((len(xs), len(ys), len(zs)), np.float32)
    RP = m.RP
    for k, z in enumerate(zs):
        a, b = d2 + max(z, 0) * tg + r, z - h + r
        f = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
        a, b = f + RP, -z + RP
        F[:, :, k] = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - RP
    v, f, _, _ = marching_cubes(F, 0.0, spacing=(paso, paso, paso))
    v += np.array([xs[0], ys[0], zs[0]])
    return v, f


def mat_tela():
    """Tejido de punto blanco acolchado en rombos (UV 'uv_tela' en metros de tela, ejes de la almohada)."""
    m = bpy.data.materials.new('tela_acolchada')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.88
    bs.inputs['Sheen Weight'].default_value = 0.8
    bs.inputs['Sheen Roughness'].default_value = 0.35
    bs.inputs['Sheen Tint'].default_value = (1, 1, 1, 1)
    lk.new(bs.outputs[0], out.inputs['Surface'])
    uv = N(nt, 'ShaderNodeUVMap', uv_map='uv_tela')
    sep = N(nt, 'ShaderNodeSeparateXYZ'); lk.new(uv.outputs[0], sep.inputs[0])
    u = mate(nt, 'MULTIPLY', mate(nt, 'ADD', sep.outputs[0], sep.outputs[1]), COS45 / P_ROMBO)
    v = mate(nt, 'MULTIPLY', mate(nt, 'SUBTRACT', sep.outputs[0], sep.outputs[1]), COS45 / P_ROMBO)

    def surco(c, ancho):
        f = mate(nt, 'FRACT', c)
        d = mate(nt, 'MINIMUM', f, mate(nt, 'SUBTRACT', 1.0, f))
        mr = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        mr.inputs['From Min'].default_value = ancho; mr.inputs['From Max'].default_value = 0.0
        lk.new(d, mr.inputs['Value'])
        return mr.outputs[0]
    su, sv = surco(u, float(os.environ.get('SURCO', 0.09))), surco(v, float(os.environ.get('SURCO', 0.09)))
    costura = mate(nt, 'MAXIMUM', su, sv)
    def puntada(a, b):
        w = mate(nt, 'MULTIPLY', b, P_ROMBO / 0.003)
        s = mate(nt, 'SINE', mate(nt, 'MULTIPLY', w, 2 * math.pi))
        return mate(nt, 'MULTIPLY', a, mate(nt, 'MULTIPLY', mate(nt, 'ADD', s, 1.0), 0.5))
    hilo = mate(nt, 'MAXIMUM', puntada(su, v), puntada(sv, u))
    tc = N(nt, 'ShaderNodeTexCoord')
    ruido = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    ruido.inputs['Scale'].default_value = 2400.0; ruido.inputs['Detail'].default_value = 2.0
    lk.new(tc.outputs['Object'], ruido.inputs['Vector'])
    ondas = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X')
    ondas.inputs['Scale'].default_value = 1300.0; ondas.inputs['Distortion'].default_value = 1.5
    lk.new(uv.outputs[0], ondas.inputs['Vector'])
    alt = mate(nt, 'MULTIPLY', costura, -1.0)
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', hilo, 0.3))
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', ruido.outputs['Fac'], 0.05))
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', ondas.outputs['Fac'], 0.04))
    bump = N(nt, 'ShaderNodeBump'); bump.inputs['Strength'].default_value = float(os.environ.get('BUMP_TELA', 0.9)); bump.inputs['Distance'].default_value = 0.0015
    lk.new(alt, bump.inputs['Height']); lk.new(bump.outputs[0], bs.inputs['Normal'])
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs['A'].default_value = (0.84, 0.855, 0.895, 1); col.inputs['B'].default_value = (0.36, 0.38, 0.43, 1)
    lk.new(mate(nt, 'MULTIPLY', costura, 0.85), col.inputs['Factor'])
    lk.new(col.outputs['Result'], bs.inputs['Base Color'])
    return m


def mat_malla():
    """Malla 3D gris de la foto: hilos gris claro en panal (≈ 5 mm) con agujeros oscuros redondos."""
    m = bpy.data.materials.new('malla_gris')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.75
    bs.inputs['Sheen Weight'].default_value = 0.6; bs.inputs['Sheen Roughness'].default_value = 0.4
    lk.new(bs.outputs[0], out.inputs['Surface'])
    uv = N(nt, 'ShaderNodeUVMap', uv_map='uv_malla')
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / P_MALLA, 1 / P_MALLA, 1)
    lk.new(uv.outputs[0], mp.inputs['Vector'])
    vo = N(nt, 'ShaderNodeTexVoronoi', feature='F1', voronoi_dimensions='2D')
    vo.inputs['Randomness'].default_value = 0.0
    vo.inputs['Scale'].default_value = 1.0        # la escala ya va en el Mapping (por defecto el nodo multiplica por 5)
    lk.new(mp.outputs[0], vo.inputs['Vector'])
    # agujero: cerca del centro de la celda (F1 pequeño)
    mr = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    mr.inputs['From Min'].default_value = 0.27; mr.inputs['From Max'].default_value = 0.38
    lk.new(vo.outputs['Distance'], mr.inputs['Value'])
    hilo = mr.outputs[0]                      # 0 en el agujero, 1 en el hilo
    # fibras finas del hilo
    w = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
    w.inputs['Scale'].default_value = 3.0; w.inputs['Distortion'].default_value = 2.0; w.inputs['Detail'].default_value = 3
    lk.new(mp.outputs[0], w.inputs['Vector'])
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs['A'].default_value = (0.006, 0.006, 0.008, 1)
    col.inputs['B'].default_value = (0.30, 0.31, 0.335, 1)
    lk.new(hilo, col.inputs['Factor'])
    col2 = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    col2.inputs['Factor'].default_value = 0.25
    lk.new(col.outputs['Result'], col2.inputs['A'])
    lk.new(w.outputs['Color'], col2.inputs['B'])
    # de canto la malla se ve plateada (como en la foto): aclarar hilos y agujeros con el ángulo rasante
    lw = N(nt, 'ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    mr2 = N(nt, 'ShaderNodeMapRange'); mr2.inputs['From Min'].default_value = 0.55; mr2.inputs['From Max'].default_value = 0.95
    lk.new(lw.outputs['Facing'], mr2.inputs['Value'])
    col3 = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col3.inputs['B'].default_value = (0.50, 0.52, 0.56, 1)
    lk.new(mate(nt, 'MULTIPLY', mr2.outputs[0], 0.8), col3.inputs['Factor'])
    lk.new(col2.outputs['Result'], col3.inputs['A'])
    lk.new(col3.outputs['Result'], bs.inputs['Base Color'])
    bump = N(nt, 'ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.8; bump.inputs['Distance'].default_value = 0.0015
    lk.new(hilo, bump.inputs['Height']); lk.new(bump.outputs[0], bs.inputs['Normal'])
    return m


def contorno_ordenado(m, n=2400):
    c = m.contorno
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[c, c[:1]], axis=0).T))]
    L = seg[-1]
    s = np.linspace(0, L, n, endpoint=False)
    cc = np.r_[c, c[:1]]
    p = np.stack([np.interp(s, seg, cc[:, 0]), np.interp(s, seg, cc[:, 1])], 1)
    i0 = np.argmin(np.where(p[:, 1] > 0, np.abs(p[:, 0]), 9))     # empezar detrás, en el centro
    p = np.roll(p, -i0, axis=0)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    if area < 0:
        p = np.r_[p[:1], p[1:][::-1]]
    return p, L


def etiquetas_foto(m, p, seg, P, Nr, esc=0.5, tol=0.007, q_dir=0.30):
    """Tela (1) o malla (0) de cada punto P (con normal Nr) sacada de la foto: la etiqueta del píxel donde cae si se ve
    desde la cámara de la foto (y no de canto); si no, la de su reflejo (x → −x), que es la misma almohada. Devuelve
    (prob_tela, valido): prob suave en [0, 1] y si hubo dato. seg: etiquetas de la foto (0 fondo, 1 tela, 2 malla)."""
    import camara_foto as K
    from scipy import ndimage as ndi
    C, D = K.rayos(p, esc)
    t = K.trazar(m.sdf, C, D, m.CAJA)
    _, F, R, U = K.base_camara(p)
    zmap = np.where(np.isfinite(t), t * (D @ F), np.inf)
    obj = (seg > 0).astype(float)
    pt = ndi.gaussian_filter((seg == 1).astype(float), 2.0) / np.maximum(ndi.gaussian_filter(obj, 2.0), 1e-6)
    dentro = ndi.binary_erosion(seg > 0, iterations=3)
    cx, cy = K.W0 / 2 + p.get('px', 0.0), K.H0 / 2 + p.get('py', 0.0)

    def mira(Q, NQ):
        d = Q - C
        zc = d @ F
        u = cx + p['f'] * (d @ R) / zc
        v = cy - p['f'] * (d @ U) / zc
        iu = np.clip((u * esc).astype(int), 0, zmap.shape[1] - 1); iv = np.clip((v * esc).astype(int), 0, zmap.shape[0] - 1)
        ju = np.clip(u.astype(int), 0, K.W0 - 1); jv = np.clip(v.astype(int), 0, K.H0 - 1)
        q = -np.sum(NQ * d, 1) / np.linalg.norm(d, axis=1)                  # de frente = 1, de canto = 0
        vis = (u >= 0) & (u < K.W0) & (v >= 0) & (v < K.H0) & (zc < zmap[iv, iu] + tol) & dentro[jv, ju]
        return vis, q, pt[jv, ju]
    v1, q1, l1 = mira(P, Nr)
    Pm = P * np.array([-1, 1, 1]); Nm = Nr * np.array([-1, 1, 1])
    v2, q2, l2 = mira(Pm, Nm)
    usa1 = v1 & (q1 > q_dir)
    usa2 = v2 & (q2 > 0.12) & (~usa1)
    prob = np.where(usa1, l1, np.where(usa2, l2, 0.5))
    return prob, usa1 | usa2


def suavizar_en_malla(me, val, peso, iters=6):
    """Media de los vecinos (por aristas) repetida: limpia el ruido de la etiqueta sin mover la costura."""
    import scipy.sparse as sp
    nv = len(me.vertices)
    E = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    A = sp.coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(nv, nv)).tocsr()
    A = A + sp.identity(nv, format='csr')
    w = peso.astype(float) + 1e-3
    x = val * w
    for _ in range(iters):
        x = A @ x; w = A @ w
    return x / w


def construir(estado, nombre='almohada', paso=0.0018, coleccion=None):
    m = modelo(estado)
    v, f = malla_sdf(m, paso)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v.tolist(), [], f.tolist())
    me.update()
    ob = bpy.data.objects.new(nombre, me)
    (coleccion or bpy.context.scene.collection).objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(o is ob)
    me.remesh_voxel_size = paso
    me.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    sm = ob.modifiers.new('suave', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 3
    bpy.ops.object.modifier_apply(modifier='suave')
    me = ob.data
    me.materials.append(mat_tela()); me.materials.append(mat_malla())
    # zonas por la costura
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
    cen = np.array([fc.calc_center_median()[:] for fc in bm.faces])
    blanco = m.es_blanco(cen[:, 0], cen[:, 1], cen[:, 2]) & (cen[:, 2] > 0.02)
    segp = os.environ.get('SEG_FOTO')          # etiquetas de la foto del cliente (fuera del repositorio)
    if segp and 'cam' in estado:
        bm.normal_update()
        Vt = np.array([vv.co[:] for vv in bm.verts]); Nt = np.array([vv.normal[:] for vv in bm.verts])
        prob, ok = etiquetas_foto(m, estado['cam'], np.load(segp), Vt, Nt)
        regla = m.es_blanco(Vt[:, 0], Vt[:, 1], Vt[:, 2]).astype(float)
        prob = np.where(ok, prob, regla)
        prob = suavizar_en_malla(me, prob, ok * 1.0 + 0.15, iters=int(os.environ.get('SUAVE_COS', 6)))
        pf = np.array([np.mean([prob[vv.index] for vv in fc.verts]) for fc in bm.faces])
        blanco = (pf > 0.5) & (cen[:, 2] > 0.02)
        print('etiquetas de la foto: vértices con dato', round(float(ok.mean()), 3), 'caras de tela', round(float(blanco.mean()), 3))
    for fc, b in zip(bm.faces, blanco):
        fc.material_index = 0 if b else 1
        fc.smooth = True
    # UV de la malla gris: (longitud a lo largo del contorno, altura)
    poly, L = contorno_ordenado(m)
    tree = cKDTree(poly)
    s_of = np.linspace(0, L, len(poly), endpoint=False)
    Vall = np.array([vv.co[:] for vv in bm.verts])
    dent_v = np.maximum(-m._muestra(m.D, Vall[:, 0], Vall[:, 1]), 0.0)
    um = bm.loops.layers.uv.new('uv_malla')
    ut = bm.loops.layers.uv.new('uv_tela')
    for fc in bm.faces:
        ss = []
        for lp in fc.loops:
            _, j = tree.query((lp.vert.co.x, lp.vert.co.y))
            ss.append(s_of[j])
        if max(ss) - min(ss) > L / 2:
            ss = [s + L if s < L / 2 else s for s in ss]
        for lp, s in zip(fc.loops, ss):
            co = lp.vert.co
            # altura «desenrollada»: en las paredes es z; donde la malla sube por encima (alas), suma lo que se mete hacia dentro
            lp[um].uv = (s, co.z + dent_v[lp.vert.index])
            lp[ut].uv = (co.x, co.y)
    bm.to_mesh(me); bm.free()
    me.update()
    tela_superficie(ob, m)
    hinchar(ob)
    rib = ribete(poly, nombre + '_ribete', m, coleccion)
    return {'almohada': ob, 'ribete': rib, 'modelo': m, 'contorno': poly}


def tela_superficie(ob, m):
    """UV de la tela que sigue la superficie: desplegado conforme (LSCM) de la zona blanca, alineado con la planta
    (escala, giro y traslado por mínimos cuadrados con los puntos casi planos)."""
    me = ob.data
    bpy.context.view_layer.objects.active = ob
    me.uv_layers.active = me.uv_layers['uv_tela']
    bpy.ops.object.mode_set(mode='EDIT')
    bm = bmesh.from_edit_mesh(me)
    for fc in bm.faces:
        fc.select = fc.material_index == 0
    for e in bm.edges:
        lf = e.link_faces
        e.seam = len(lf) == 2 and lf[0].material_index != lf[1].material_index
    bmesh.update_edit_mesh(me)
    bpy.ops.uv.unwrap(method='CONFORMAL', margin=0.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    # alinear la isla con la planta
    uvl = me.uv_layers['uv_tela'].data
    li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    pm = np.zeros(len(me.polygons), int); me.polygons.foreach_get('material_index', pm)
    ls = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls)
    lt = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt)
    UV = np.zeros(len(me.loops) * 2); uvl.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    NR = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('normal', NR); NR = NR.reshape(-1, 3)
    en_tela = np.zeros(len(me.loops), bool)
    for s, t, mi in zip(ls, lt, pm):
        if mi == 0:
            en_tela[s:s + t] = True
    vi = li[en_tela]
    plano = NR[vi, 2] > 0.95
    A = UV[en_tela][plano]; B = V[vi][plano][:, :2]
    # similitud: B ≈ s R A + t (Umeyama)
    ma, mb = A.mean(0), B.mean(0)
    A0, B0 = A - ma, B - mb
    U_, S_, Vt = np.linalg.svd(B0.T @ A0)
    Rm = U_ @ Vt
    if np.linalg.det(Rm) < 0:
        Vt[-1] *= -1; Rm = U_ @ Vt
    sc = S_.sum() / (A0 ** 2).sum()
    UV2 = UV.copy()
    UV2[en_tela] = (sc * (Rm @ (UV[en_tela] - ma).T)).T + mb
    uvl.foreach_set('uv', UV2.ravel())
    me.update()


def hinchar(ob):
    """Rombos hinchados entre costuras (geometría), con la UV de la tela; nada cerca de la costura con la malla."""
    me = ob.data
    UV = np.zeros(len(me.loops) * 2); me.uv_layers['uv_tela'].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    pm = np.zeros(len(me.polygons), int); me.polygons.foreach_get('material_index', pm)
    ls = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls)
    lt = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_total', lt)
    nv = len(me.vertices)
    suma = np.zeros((nv, 2)); cnt = np.zeros(nv); gris = np.zeros(nv, bool)
    for s, t, mi in zip(ls, lt, pm):
        idx = li[s:s + t]
        if mi == 0:
            suma[idx] += UV[s:s + t]; cnt[idx] += 1
        else:
            gris[idx] = True
    ok = (cnt > 0) & ~gris
    uv = suma / np.maximum(cnt, 1)[:, None]
    V = np.zeros(nv * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    NR = np.zeros(nv * 3); me.vertices.foreach_get('normal', NR); NR = NR.reshape(-1, 3)
    u = (uv[:, 0] + uv[:, 1]) * COS45 / P_ROMBO
    w = (uv[:, 0] - uv[:, 1]) * COS45 / P_ROMBO
    puf = np.sin(np.pi * np.mod(u, 1)) * np.sin(np.pi * np.mod(w, 1))
    # atenuar cerca de la costura (distancia en vértices: 3 anillos)
    k = ok.astype(float)
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    for _ in range(3):
        k2 = k.copy()
        for vv in bm.verts:
            if k[vv.index] > 0 and any(k[e.other_vert(vv).index] == 0 for e in vv.link_edges):
                k2[vv.index] = 0.0
        k = np.where(k2 == 0, 0, k)
    bm.free()
    k = np.where(ok, np.maximum(k, 0), 0)
    V = V + NR * (PUF * puf * k)[:, None]
    me.vertices.foreach_set('co', V.ravel())
    me.update()


def ribete(poly, nombre, m, coleccion=None, r=0.0032):
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 4
    t = np.roll(poly, -1, 0) - np.roll(poly, 1, 0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    nout = np.stack([t[:, 1], -t[:, 0]], 1)
    sp = cu.splines.new('POLY'); sp.points.add(len(poly) - 1); sp.use_cyclic_u = True
    for i, (p, n) in enumerate(zip(poly, nout)):
        q = p + n * r * 0.25
        sp.points[i].co = (q[0], q[1], r * 0.95, 1)
    ob = bpy.data.objects.new(nombre, cu)
    (coleccion or bpy.context.scene.collection).objects.link(ob)
    cu.materials.append(mat_ribete())
    return ob


def camara_de_foto(p, nombre='cam_foto', W=1246, H=1191):
    """Cámara de Blender igual a la del ajuste (camara_foto.base_camara): posición, giro y focal (px → mm con sensor de 36 mm)."""
    import camara_foto
    from mathutils import Matrix
    C, F, R, U = camara_foto.base_camara(p)
    cam = bpy.data.cameras.new(nombre)
    cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36.0
    cam.lens = p['f'] * 36.0 / W
    # centro óptico desplazado (px, py en píxeles de la foto): el eje cae en (W/2 + px, H/2 + py)
    cam.shift_x = -p.get('px', 0.0) / max(W, H)
    cam.shift_y = p.get('py', 0.0) / max(W, H)
    cam.clip_start = 0.01; cam.clip_end = 50
    ob = bpy.data.objects.new(nombre, cam)
    M = Matrix(((R[0], U[0], -F[0], C[0]), (R[1], U[1], -F[1], C[1]), (R[2], U[2], -F[2], C[2]), (0, 0, 0, 1)))
    ob.matrix_world = M
    bpy.context.scene.collection.objects.link(ob)
    return ob
