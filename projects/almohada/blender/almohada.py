"""La almohada en Blender: malla (forma.py), zonas de tela (arriba: tejido acolchado blanco; lados: malla gris transpirable), ribete,
UV para los dibujos (acolchado en rombos y la malla) y materiales de Cycles.
    import almohada; A = almohada.construir()          # → dict con los objetos
"""
import math

import bpy
import bmesh
import numpy as np
from scipy.spatial import cKDTree

import forma

COS45 = math.sqrt(0.5)
P_ROMBO = 0.021        # lado del rombo del acolchado (m)
PUF = 0.0016           # lo que se hincha cada rombo entre costuras (m)


# ------------------------------------------------------------------ utilidades de nodos
def nodos(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt, nt.nodes, nt.links


def N(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, v in kw.items():
        if k in n.inputs and not isinstance(v, bpy.types.NodeSocket):
            n.inputs[k].default_value = v
        else:
            setattr(n, k, v)
    return n


def mate(nt, op, a, b=None, c=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
    for i, x in enumerate((a, b, c)):
        if x is None:
            continue
        if isinstance(x, (int, float)):
            n.inputs[i].default_value = x
        else:
            nt.links.new(x, n.inputs[i])
    return n.outputs[0]


# ------------------------------------------------------------------ contorno (para la UV de los lados y el ribete)
def contorno_poligono(n=1600):
    """Puntos del contorno (planta) en orden, empezando detrás en el centro (ahí va la cremallera y la costura de la UV)."""
    xs = np.linspace(-forma.A - 0.02, forma.A + 0.02, 900)
    ys = np.linspace(-forma.B - 0.02, forma.B + 0.02, 600)
    X, Y = np.meshgrid(xs, ys, indexing='ij')
    D = forma.contorno(X, Y)
    from skimage.measure import find_contours
    c = max(find_contours(D, 0.0), key=len)
    p = np.stack([np.interp(c[:, 0], np.arange(len(xs)), xs), np.interp(c[:, 1], np.arange(len(ys)), ys)], 1)
    # remuestreo uniforme por longitud de arco
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    L = seg[-1]
    s = np.linspace(0, L, n, endpoint=False)
    p = np.stack([np.interp(s, seg, p[:, 0]), np.interp(s, seg, p[:, 1])], 1)
    # empezar en el punto de atrás más cercano a x = 0, en sentido antihorario visto desde arriba
    i0 = np.argmin(np.where(p[:, 1] > 0, np.abs(p[:, 0]), 9))
    p = np.roll(p, -i0, axis=0)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    if area < 0:
        p = np.r_[p[:1], p[1:][::-1]]
    return p, L


# ------------------------------------------------------------------ materiales
def mat_tela():
    """Tejido de punto blanco, acolchado en rombos (las costuras como surcos finos con su hilo) y brillo de tela (sheen)."""
    m = bpy.data.materials.new('tela_acolchada')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (0.80, 0.81, 0.83, 1)
    bs.inputs['Roughness'].default_value = 0.86
    bs.inputs['Sheen Weight'].default_value = 0.9
    bs.inputs['Sheen Roughness'].default_value = 0.32
    bs.inputs['Sheen Tint'].default_value = (1, 1, 1, 1)
    lk.new(bs.outputs[0], out.inputs['Surface'])
    uv = N(nt, 'ShaderNodeUVMap', uv_map='uv_tela')
    sep = N(nt, 'ShaderNodeSeparateXYZ'); lk.new(uv.outputs[0], sep.inputs[0])
    # coordenadas del rombo (en metros de tela, giradas 45°)
    u = mate(nt, 'MULTIPLY', mate(nt, 'ADD', sep.outputs[0], sep.outputs[1]), COS45 / P_ROMBO)
    v = mate(nt, 'MULTIPLY', mate(nt, 'SUBTRACT', sep.outputs[0], sep.outputs[1]), COS45 / P_ROMBO)

    def surco(c):       # 1 en la costura, 0 lejos (anchura ≈ 0,9 mm)
        f = mate(nt, 'FRACT', c)
        d = mate(nt, 'MINIMUM', f, mate(nt, 'SUBTRACT', 1.0, f))          # distancia a la costura en «rombos»
        mr = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        mr.inputs['From Min'].default_value = 0.045; mr.inputs['From Max'].default_value = 0.0
        lk.new(d, mr.inputs['Value'])
        return mr.outputs[0]
    su, sv = surco(u), surco(v)
    costura = mate(nt, 'MAXIMUM', su, sv)
    # puntadas del hilo a lo largo de cada costura (≈ 3 mm)
    def puntada(a, b):
        w = mate(nt, 'MULTIPLY', b, P_ROMBO / 0.0032)
        s = mate(nt, 'SINE', mate(nt, 'MULTIPLY', w, 2 * math.pi))
        return mate(nt, 'MULTIPLY', a, mate(nt, 'MULTIPLY', mate(nt, 'ADD', s, 1.0), 0.5))
    hilo = mate(nt, 'MAXIMUM', puntada(su, v), puntada(sv, u))
    # punto (tejido de punto fino): ruido muy fino
    tc = N(nt, 'ShaderNodeTexCoord')
    ruido = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    ruido.inputs['Scale'].default_value = 2600.0; ruido.inputs['Detail'].default_value = 2.0
    lk.new(tc.outputs['Object'], ruido.inputs['Vector'])
    ondas = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X')
    ondas.inputs['Scale'].default_value = 1400.0; ondas.inputs['Distortion'].default_value = 1.5
    lk.new(uv.outputs[0], ondas.inputs['Vector'])
    # relieve: hundido en la costura, el hilo un poco encima, el punto muy fino
    alt = mate(nt, 'MULTIPLY', costura, -1.0)
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', hilo, 0.35))
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', ruido.outputs['Fac'], 0.06))
    alt = mate(nt, 'ADD', alt, mate(nt, 'MULTIPLY', ondas.outputs['Fac'], 0.05))
    bump = N(nt, 'ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.55; bump.inputs['Distance'].default_value = 0.0012
    lk.new(alt, bump.inputs['Height']); lk.new(bump.outputs[0], bs.inputs['Normal'])
    # la costura un poco más oscura (sombra del surco) y el hilo blanco
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs['A'].default_value = (0.80, 0.81, 0.83, 1); col.inputs['B'].default_value = (0.60, 0.61, 0.63, 1)
    lk.new(mate(nt, 'MULTIPLY', costura, 0.8), col.inputs['Factor'])
    lk.new(col.outputs['Result'], bs.inputs['Base Color'])
    return m


def mat_malla():
    """Malla 3D gris (tejido separador transpirable): hilos claros en hexágonos de ≈ 3 mm con agujeros oscuros y profundos."""
    m = bpy.data.materials.new('malla_gris')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.62
    bs.inputs['Sheen Weight'].default_value = 0.5; bs.inputs['Sheen Roughness'].default_value = 0.4
    lk.new(bs.outputs[0], out.inputs['Surface'])
    uv = N(nt, 'ShaderNodeUVMap', uv_map='uv_malla')
    # rejilla hexagonal: Voronoi sobre una red regular («Randomness» 0) con las celdas un poco estiradas
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / 0.0031, 1 / 0.0036, 1)
    lk.new(uv.outputs[0], mp.inputs['Vector'])
    vo = N(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', voronoi_dimensions='2D')
    vo.inputs['Randomness'].default_value = 0.0
    lk.new(mp.outputs[0], vo.inputs['Vector'])
    # hilo (borde de la celda) = 1, agujero = 0
    mr = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
    mr.inputs['From Min'].default_value = 0.16; mr.inputs['From Max'].default_value = 0.05
    lk.new(vo.outputs['Distance'], mr.inputs['Value'])
    hilo = mr.outputs[0]
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs['A'].default_value = (0.010, 0.011, 0.012, 1)        # el fondo del agujero
    col.inputs['B'].default_value = (0.085, 0.088, 0.092, 1)        # el hilo gris
    lk.new(hilo, col.inputs['Factor']); lk.new(col.outputs['Result'], bs.inputs['Base Color'])
    bump = N(nt, 'ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.9; bump.inputs['Distance'].default_value = 0.0015
    lk.new(hilo, bump.inputs['Height']); lk.new(bump.outputs[0], bs.inputs['Normal'])
    return m


def mat_ribete():
    m = bpy.data.materials.new('ribete')
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (0.78, 0.79, 0.80, 1)
    bs.inputs['Roughness'].default_value = 0.7
    bs.inputs['Sheen Weight'].default_value = 0.6
    lk.new(bs.outputs[0], out.inputs['Surface'])
    # trama del ribete (cordón forrado): bandas finas
    uv = N(nt, 'ShaderNodeTexCoord')
    w = N(nt, 'ShaderNodeTexWave', wave_type='BANDS'); w.inputs['Scale'].default_value = 900
    lk.new(uv.outputs['Object'], w.inputs['Vector'])
    b = N(nt, 'ShaderNodeBump'); b.inputs['Strength'].default_value = 0.2
    lk.new(w.outputs['Fac'], b.inputs['Height']); lk.new(b.outputs[0], bs.inputs['Normal'])
    return m


# ------------------------------------------------------------------ construcción
def construir(nombre='almohada', paso=0.0025, coleccion=None):
    v, f = forma.malla(paso)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v.tolist(), [], f.tolist())
    me.update()
    ob = bpy.data.objects.new(nombre, me)
    (coleccion or bpy.context.scene.collection).objects.link(ob)
    # malla limpia de cuadrados (voxel remesh) y suavizada
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    me.remesh_voxel_size = paso * 1.1
    me.remesh_voxel_adaptivity = 0.0
    bpy.ops.object.voxel_remesh()
    sm = ob.modifiers.new('suave', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 4
    bpy.ops.object.modifier_apply(modifier='suave')
    me = ob.data
    V = np.array([x.co[:] for x in me.vertices])
    # normales para separar zonas
    me.update()
    nrm = np.array([x.normal[:] for x in me.vertices])
    # hinchado de los rombos (solo arriba): sin(π u)·sin(π v) en coordenadas de la planta
    arriba = nrm[:, 2] > COS45
    u = (V[:, 0] + V[:, 1]) * COS45 / P_ROMBO
    w = (V[:, 0] - V[:, 1]) * COS45 / P_ROMBO
    puf = np.sin(np.pi * np.mod(u, 1)) * np.sin(np.pi * np.mod(w, 1))
    k = np.clip((nrm[:, 2] - 0.6) / 0.3, 0, 1)
    V = V + nrm * (PUF * puf * k)[:, None]
    for i, x in enumerate(me.vertices):
        x.co = V[i]
    me.update()
    # zonas: 0 tela de arriba, 1 malla de los lados (y la cara de abajo)
    me.materials.append(mat_tela()); me.materials.append(mat_malla())
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    # la costura (con su ribete) va en el punto de 45° del redondeo: vista desde arriba, a R·(1 − cos 45°) del contorno → límite liso
    lim = -forma.R_BORDE * (1 - COS45)
    for fc in bm.faces:
        c = fc.calc_center_median()
        d2 = float(forma.contorno(np.array(c.x), np.array(c.y)))
        fc.material_index = 0 if (d2 < lim and c.z > 0.03) else 1
        fc.smooth = True
    # UV: arriba, la planta (m); los lados, (longitud de contorno, altura)
    poly, L = contorno_poligono()
    tree = cKDTree(poly)
    s_of = np.linspace(0, L, len(poly), endpoint=False)
    ut = bm.loops.layers.uv.new('uv_tela')
    um = bm.loops.layers.uv.new('uv_malla')
    for fc in bm.faces:
        ss = []
        for lp in fc.loops:
            co = lp.vert.co
            lp[ut].uv = (co.x, co.y)
            _, j = tree.query((co.x, co.y))
            ss.append(s_of[j])
        # evitar el salto de la costura de la UV (vuelta completa del contorno)
        if max(ss) - min(ss) > L / 2:
            ss = [s + L if s < L / 2 else s for s in ss]
        for lp, s in zip(fc.loops, ss):
            lp[um].uv = (s, lp.vert.co.z)
    bm.to_mesh(me); bm.free()
    me.update()
    # ribete en la costura de arriba (el punto de 45° del redondeo) y abajo
    rib = ribete(poly, nombre + '_ribete', coleccion)
    return {'almohada': ob, 'ribete': rib, 'contorno': poly}


def ribete(poly, nombre, coleccion=None, r=0.0032):
    """Cordón forrado a lo largo del borde de arriba (en el punto de 45° del redondeo) y del de abajo."""
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = False
    # normal hacia fuera de cada punto del contorno (planta)
    t = np.roll(poly, -1, 0) - np.roll(poly, 1, 0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    nout = np.stack([t[:, 1], -t[:, 0]], 1)
    for alto in (True, False):
        sp = cu.splines.new('POLY'); sp.points.add(len(poly) - 1); sp.use_cyclic_u = True
        for i, (p, n) in enumerate(zip(poly, nout)):
            if alto:
                h = float(forma.altura(np.array(p[0]), np.array(p[1])))
                c = p - n * forma.R_BORDE
                q = c + n * forma.R_BORDE * COS45
                z = h - forma.R_BORDE + forma.R_BORDE * COS45
            else:
                q = p - n * 0.0005; z = r * 0.9
            sp.points[i].co = (q[0] + n[0] * r * 0.35, q[1] + n[1] * r * 0.35, z, 1)
    ob = bpy.data.objects.new(nombre, cu)
    (coleccion or bpy.context.scene.collection).objects.link(ob)
    cu.materials.append(mat_ribete())
    return ob
