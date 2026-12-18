"""Plano I · por fuera: macro del tejido acolchado (rombos con relieve, hilo de la costura, fibra), un dedo que lo
acaricia y la tela se hunde; macro de la malla transpirable 3D (dos capas con los hilos entre ellas); la funda que se
quita por una cremallera en la banda de malla de atrás; la funda en una lavadora genérica (o doblada sobre la cama).

Uso (desde esta carpeta):
    /opt/bpy/bin/python tejido.py [--forma F] muestras [nombres…]
    /opt/bpy/bin/python tejido.py [--forma F] frame acariciar 0.5 salida.jpg      (acariciar|malla|quitar_funda|lavadora|doblada)
    /opt/bpy/bin/python tejido.py [--forma F] anim malla 0 1 30 carpeta/
Variables: W, H, SPP, FORMA, AIRE=0 (quita las motas de aire de la malla).

Desde Python: cada momento es una escena propia (se construye la primera vez que se pide):
    import tejido; T = tejido.Tejido(forma); T.acariciar(t); T.malla(t); T.quitar_funda(t); T.lavadora(t); T.doblada(t)
Colores y medidas, los de almohada2.py (tela (0,84, 0,855, 0,895), hilo (0,36, 0,38, 0,43), rombo ≈ 1,1 cm, malla gris
con agujeros ≈ 3,6 mm).
"""
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import comun as C  # noqa: E402
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from scipy import ndimage as ndi  # noqa: E402

import almohada2  # noqa: E402
from almohada import nodos, N, mate, COS45  # noqa: E402
import mano as MANO  # noqa: E402

P_ROMBO = almohada2.P_ROMBO           # 1,1 cm
PUF = almohada2.PUF                   # 1,1 mm
P_MALLA = almohada2.P_MALLA           # 3,6 mm
COL_TELA = (0.84, 0.855, 0.895)
COL_HILO = (0.36, 0.38, 0.43)
COL_MALLA = (0.30, 0.31, 0.335)       # hilos de la malla (almohada2.mat_malla)
COL_MALLA_FONDO = (0.006, 0.006, 0.008)


# ------------------------------------------------------------------ materiales
def mat_punto(nombre='tela_punto', col=COL_TELA, esc=1.0):
    """Tejido de punto liso (jersey) visto de cerca: columnas de bucles en «V» (≈ 0,6 × 0,45 mm), fibra con brillo
    suave (sheen) y algo de pelusa en el relieve. UV en metros de tela."""
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.85
    bs.inputs['Sheen Weight'].default_value = 0.9
    bs.inputs['Sheen Roughness'].default_value = 0.4
    bs.inputs['Subsurface Weight'].default_value = 0.15
    bs.inputs['Subsurface Radius'].default_value = (1, 1, 1)
    bs.inputs['Subsurface Scale'].default_value = 0.0008
    lk.new(bs.outputs[0], out.inputs['Surface'])
    uv = N(nt, 'ShaderNodeUVMap', uv_map='UVMap')
    sep = N(nt, 'ShaderNodeSeparateXYZ'); lk.new(uv.outputs[0], sep.inputs[0])
    pw, pc = 0.0006 * esc, 0.00045 * esc            # paso de las columnas y de las pasadas
    u = mate(nt, 'DIVIDE', sep.outputs[0], pw)
    v = mate(nt, 'DIVIDE', sep.outputs[1], pc)
    fu = mate(nt, 'SUBTRACT', mate(nt, 'FRACT', u), 0.5)          # −0,5…0,5 en la columna
    fv = mate(nt, 'FRACT', v)
    # dos patas inclinadas de la V: |fu| ≈ 0,25 + 0,2·(fv − 0,5)
    a = mate(nt, 'ABSOLUTE', fu)
    eje = mate(nt, 'ADD', 0.24, mate(nt, 'MULTIPLY', mate(nt, 'SUBTRACT', fv, 0.5), 0.22))
    d = mate(nt, 'ABSOLUTE', mate(nt, 'SUBTRACT', a, eje))
    pata = mate(nt, 'POWER', mate(nt, 'MAXIMUM', mate(nt, 'SUBTRACT', 1.0, mate(nt, 'DIVIDE', d, 0.2)), 0.0), 0.6)
    # el bucle se hunde donde se cruza con la pasada siguiente
    cruce = mate(nt, 'SINE', mate(nt, 'MULTIPLY', fv, math.pi))
    hilo = mate(nt, 'MULTIPLY', pata, mate(nt, 'ADD', 0.5, mate(nt, 'MULTIPLY', cruce, 0.5)))
    # fibras: ruido alargado
    tc = N(nt, 'ShaderNodeTexCoord')
    mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / (pw * 0.25), 1 / (pc * 1.5), 1 / (pw * 0.25))
    lk.new(uv.outputs[0], mp.inputs['Vector'])
    nz = N(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 3
    lk.new(mp.outputs[0], nz.inputs['Vector'])
    alt = mate(nt, 'ADD', hilo, mate(nt, 'MULTIPLY', nz.outputs['Fac'], 0.35))
    bu = N(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.55; bu.inputs['Distance'].default_value = 0.00012 * esc
    lk.new(alt, bu.inputs['Height']); lk.new(bu.outputs[0], bs.inputs['Normal'])
    c = N(nt, 'ShaderNodeMix', data_type='RGBA')
    c.inputs['A'].default_value = tuple(x * 0.86 for x in col) + (1,); c.inputs['B'].default_value = (*col, 1)
    lk.new(mate(nt, 'MINIMUM', mate(nt, 'MULTIPLY', alt, 1.2), 1.0), c.inputs['Factor'])
    lk.new(c.outputs['Result'], bs.inputs['Base Color'])
    return m


def mat_hilo(nombre='hilo_costura', col=COL_HILO):
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*col, 1)
    bs.inputs['Roughness'].default_value = 0.6
    bs.inputs['Sheen Weight'].default_value = 0.5
    lk.new(bs.outputs[0], out.inputs['Surface'])
    # torsión del hilo
    tc = N(nt, 'ShaderNodeTexCoord')
    w = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
    w.inputs['Scale'].default_value = 4000; w.inputs['Distortion'].default_value = 0.5
    lk.new(tc.outputs['Object'], w.inputs['Vector'])
    bu = N(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.5; bu.inputs['Distance'].default_value = 0.00005
    lk.new(w.outputs['Fac'], bu.inputs['Height']); lk.new(bu.outputs[0], bs.inputs['Normal'])
    return m


def mat_fibra(nombre='pelusa', col=COL_TELA):
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*col, 1)
    bs.inputs['Roughness'].default_value = 0.5
    bs.inputs['Transmission Weight'].default_value = 0.3
    lk.new(bs.outputs[0], out.inputs['Surface'])
    return m


# ------------------------------------------------------------------ geometría: pelusa (nodos de geometría)
def pelusa(ob, mat, densidad=4.0e6, largo=0.0005, radio=0.000006, semilla=0):
    """Fibras cortas sobre la superficie: puntos repartidos en la malla SIN deformar y luego movidos con el atributo
    'desp' (vector), igual que la tela: no parpadean cuando la tela se hunde."""
    ng = bpy.data.node_groups.new('pelusa_' + ob.name, 'GeometryNodeTree')
    ng.interface.new_socket(name='Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket(name='Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n, l = ng.nodes, ng.links
    gi = n.new('NodeGroupInput'); go = n.new('NodeGroupOutput')
    dist = n.new('GeometryNodeDistributePointsOnFaces')
    dist.inputs['Density'].default_value = densidad
    dist.inputs['Seed'].default_value = semilla
    l.new(gi.outputs[0], dist.inputs['Mesh'])
    linea = n.new('GeometryNodeCurvePrimitiveLine')
    linea.inputs['Start'].default_value = (0, 0, 0)
    linea.inputs['End'].default_value = (0, 0, largo)
    res = n.new('GeometryNodeResampleCurve'); res.inputs['Count'].default_value = 3
    l.new(linea.outputs[0], res.inputs['Curve'])
    # inclinación aleatoria de cada fibra
    rnd = n.new('FunctionNodeRandomValue'); rnd.data_type = 'FLOAT_VECTOR'
    rnd.inputs['Min'].default_value = (-1.2, -1.2, -3.2); rnd.inputs['Max'].default_value = (1.2, 1.2, 3.2)
    rot = n.new('FunctionNodeRotateRotation')
    rot.rotation_space = 'LOCAL'
    l.new(dist.outputs['Rotation'], rot.inputs['Rotation'])
    e2r = n.new('FunctionNodeEulerToRotation')
    l.new(rnd.outputs['Value'], e2r.inputs['Euler'])
    l.new(e2r.outputs[0], rot.inputs['Rotate By'])
    esc = n.new('FunctionNodeRandomValue'); esc.data_type = 'FLOAT'
    esc.inputs['Min'].default_value = 0.4; esc.inputs['Max'].default_value = 1.4
    esc.inputs['Seed'].default_value = 7
    inst = n.new('GeometryNodeInstanceOnPoints')
    l.new(dist.outputs['Points'], inst.inputs['Points'])
    l.new(res.outputs[0], inst.inputs['Instance'])
    l.new(rot.outputs[0], inst.inputs['Rotation'])
    l.new(esc.outputs[0], inst.inputs['Scale'])
    real = n.new('GeometryNodeRealizeInstances'); l.new(inst.outputs[0], real.inputs[0])
    rad = n.new('GeometryNodeSetCurveRadius'); rad.inputs['Radius'].default_value = radio
    l.new(real.outputs[0], rad.inputs['Curve'])
    # mover con la tela
    att = n.new('GeometryNodeInputNamedAttribute'); att.data_type = 'FLOAT_VECTOR'; att.inputs['Name'].default_value = 'desp'
    sp1 = n.new('GeometryNodeSetPosition'); l.new(rad.outputs[0], sp1.inputs['Geometry']); l.new(att.outputs['Attribute'], sp1.inputs['Offset'])
    sm = n.new('GeometryNodeSetMaterial'); sm.inputs['Material'].default_value = mat
    l.new(sp1.outputs[0], sm.inputs['Geometry'])
    att2 = n.new('GeometryNodeInputNamedAttribute'); att2.data_type = 'FLOAT_VECTOR'; att2.inputs['Name'].default_value = 'desp'
    sp2 = n.new('GeometryNodeSetPosition'); l.new(gi.outputs[0], sp2.inputs['Geometry']); l.new(att2.outputs['Attribute'], sp2.inputs['Offset'])
    j = n.new('GeometryNodeJoinGeometry')
    l.new(sp2.outputs[0], j.inputs[0]); l.new(sm.outputs[0], j.inputs[0])
    l.new(j.outputs[0], go.inputs[0])
    md = ob.modifiers.new('pelusa', 'NODES'); md.node_group = ng
    return md


# ------------------------------------------------------------------ parche acolchado
def altura_acolchado(x, y):
    """Relieve del acolchado (m) en la tela: rombos hinchados (≈ 1,1 mm) y el surco de la costura."""
    u = (x + y) * COS45 / P_ROMBO
    w = (x - y) * COS45 / P_ROMBO
    puf = np.sin(np.pi * np.mod(u, 1)) * np.sin(np.pi * np.mod(w, 1))
    h = PUF * np.sqrt(np.clip(puf, 0, 1))
    du = np.minimum(np.mod(u, 1), 1 - np.mod(u, 1)) * P_ROMBO
    dw = np.minimum(np.mod(w, 1), 1 - np.mod(w, 1)) * P_ROMBO
    surco = np.exp(-(np.minimum(du, dw) / 0.00028) ** 2)
    return h - 0.00025 * surco


def parche_acolchado(nombre='tela_macro', ancho=0.10, largo=0.16, paso=0.00025, R=0.30):
    xs = np.arange(-ancho / 2, ancho / 2 + 1e-9, paso)
    ys = np.arange(-largo / 2, largo / 2 + 1e-9, paso)
    XX, YY = np.meshgrid(xs, ys, indexing='ij')
    Z = altura_acolchado(XX, YY) - (XX ** 2 + YY ** 2) / (2 * R)
    nx, ny = XX.shape
    V = np.stack([XX.ravel(), YY.ravel(), Z.ravel()], 1)
    ii = np.arange(nx * ny).reshape(nx, ny)
    F = np.stack([ii[:-1, :-1].ravel(), ii[1:, :-1].ravel(), ii[1:, 1:].ravel(), ii[:-1, 1:].ravel()], 1)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(V.tolist(), [], F.tolist())
    me.update()
    uv = me.uv_layers.new(name='UVMap')
    li = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
    uv.data.foreach_set('uv', V[li, :2].ravel())
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.attributes.new('desp', 'FLOAT_VECTOR', 'POINT')
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob, (xs, ys, Z, R)


def puntadas(ancho, largo, R, nombre='puntadas', paso_p=0.003, hueco=0.0006, r=0.00011):
    """Hilo de la costura: puntadas de 2,4 mm con 0,6 mm sin hilo, metidas en el surco, en las dos diagonales."""
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = 4
    lim = max(ancho, largo)
    k0 = int(lim / P_ROMBO * 1.5) + 2
    for sgn in (1, -1):
        for k in range(-k0, k0 + 1):
            # recta: (x + sgn·y)·COS45 = k·P  → dirección (sgn, −1)/√2 … recorrerla
            c = k * P_ROMBO / COS45
            d = np.array([sgn, -1.0]) * COS45 * (1 if sgn > 0 else -1)
            p0 = np.array([c / 2, sgn * c / 2])
            s = -lim
            while s < lim:
                a, b = p0 + d * s, p0 + d * (s + paso_p - hueco)
                s += paso_p
                if not (abs(a[0]) < ancho / 2 - 0.001 and abs(b[0]) < ancho / 2 - 0.001 and
                        abs(a[1]) < largo / 2 - 0.001 and abs(b[1]) < largo / 2 - 0.001):
                    continue
                sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
                for i, (q, dz) in enumerate(((a, -0.00004), ((a + b) / 2, r * 1.7), (b, -0.00004))):
                    z = float(altura_acolchado(np.array(q[0]), np.array(q[1]))) - (q @ q) / (2 * R) + dz
                    bp = sp.bezier_points[i]; bp.co = (q[0], q[1], z)
                    bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new(nombre, cu)
    bpy.context.scene.collection.objects.link(ob)
    cu.materials.append(mat_hilo())
    return ob


# ------------------------------------------------------------------ malla 3D (spacer)
def malla_spacer(nombre='malla_spacer', ancho=0.06, largo=0.09, grosor=0.0032, paso=0.00008):
    """Malla 3D de dos capas: arriba hilo gris con agujeros redondos en rejilla de 3,6 mm (como almohada2.mat_malla),
    abajo una capa de punto fino más cerrada, y entre las dos los monofilamentos que las separan.
    Capas: SDF en rejilla y marching cubes (grosor y bordes redondos de verdad)."""
    from skimage.measure import marching_cubes
    P = P_MALLA
    r_ag = 0.32 * P                       # radio del agujero (borde 0,27–0,38 del paso en almohada2)
    xs = np.arange(-ancho / 2, ancho / 2, paso); ys = np.arange(-largo / 2, largo / 2, paso)
    XX, YY = np.meshgrid(xs, ys, indexing='ij')
    # distancia al centro del agujero más cercano (rejilla cuadrada)
    dx = (np.mod(XX / P, 1) - 0.5) * P; dy = (np.mod(YY / P, 1) - 0.5) * P
    dh = np.hypot(dx, dy)
    # hilos que forman el borde del agujero: la capa es más gruesa en los nudos (entre agujeros) que en el centro
    # capa de abajo: punto fino (paso 1,2 mm, agujeros de 0,45 mm)
    p2 = P / 4
    dx2 = (np.mod(XX / p2, 1) - 0.5) * p2; dy2 = (np.mod(YY / p2, 1) - 0.5) * p2
    dh2 = np.hypot(dx2, dy2)
    out = []
    for cual in ('sup', 'inf'):
        zs = np.arange(-0.0012, 0.0012, paso)
        F = np.empty((len(xs), len(ys), len(zs)), np.float32)
        for k, z in enumerate(zs):
            if cual == 'sup':
                lam = np.abs(z) - 0.00035
                ag = r_ag - dh
            else:
                lam = np.abs(z) - 0.00025
                ag = 0.00017 - dh2
            # unión redondeada (borde del agujero redondeado)
            rr = 0.00025 if cual == 'sup' else 0.0001
            a, b = lam + rr, ag + rr
            F[:, :, k] = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - rr
        v, f, _, _ = marching_cubes(F, 0.0, spacing=(paso, paso, paso))
        v += np.array([xs[0], ys[0], zs[0]])
        v[:, 2] += 0.0 if cual == 'sup' else -grosor
        me = bpy.data.meshes.new(nombre + '_' + cual)
        me.from_pydata(v.tolist(), [], f[:, ::-1].tolist())
        me.update()
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
        ob = bpy.data.objects.new(nombre + '_' + cual, me)
        bpy.context.scene.collection.objects.link(ob)
        out.append(ob)
    # monofilamentos: de los nudos de arriba (entre agujeros) a la capa de abajo, en X
    cu = bpy.data.curves.new(nombre + '_hilos', 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = 0.00005; cu.bevel_resolution = 2; cu.resolution_u = 6
    rng = np.random.default_rng(3)
    nxk, nyk = int(ancho / P) + 1, int(largo / P) + 1
    for i in range(-nxk // 2, nxk // 2 + 1):
        for j in range(-nyk // 2, nyk // 2 + 1):
            cx, cy = (i + 0.5) * P, (j + 0.5) * P              # centro del agujero
            for q in range(6):
                if rng.random() < 0.2:
                    continue
                ang = q * math.pi / 3 + rng.normal(0, 0.15)
                u = np.array([math.cos(ang), math.sin(ang)])
                a2 = np.array([cx, cy]) + u * (r_ag + 0.0003)
                b2 = a2 + u * P * 0.55 + rng.normal(0, 0.0002, 2)
                a = np.r_[a2, -0.0002]; b = np.r_[b2, -grosor + 0.0002]
                if not (abs(a[0]) < ancho / 2 - 0.0005 and abs(a[1]) < largo / 2 - 0.0005 and abs(b[0]) < ancho / 2 - 0.0005 and abs(b[1]) < largo / 2 - 0.0005):
                    continue
                m = (a + b) / 2 + np.r_[rng.normal(0, 0.0001, 2), 0]
                sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
                for k, qq in enumerate((a, m, b)):
                    bp = sp.bezier_points[k]; bp.co = tuple(qq); bp.handle_left_type = bp.handle_right_type = 'AUTO'
    hob = bpy.data.objects.new(nombre + '_hilos', cu)
    bpy.context.scene.collection.objects.link(hob)
    out.append(hob)
    # filamentos del hilo multifilamento que rodean cada agujero (encima de la capa): el aspecto textil de cerca
    cf = bpy.data.curves.new(nombre + '_fibras', 'CURVE'); cf.dimensions = '3D'
    cf.bevel_depth = 0.000022; cf.bevel_resolution = 1; cf.resolution_u = 2
    nf = int(os.environ.get('FIBRAS', 34))
    for i in range(-nxk // 2, nxk // 2 + 1):
        for j in range(-nyk // 2, nyk // 2 + 1):
            cx, cy = (i + 0.5) * P, (j + 0.5) * P
            if abs(cx) > ancho / 2 - P or abs(cy) > largo / 2 - P:
                continue
            for q in range(nf):
                rho = r_ag + 0.00012 + (0.62 * P - r_ag) * rng.random() ** 1.3
                a0 = rng.uniform(0, 2 * math.pi); arco = rng.uniform(1.2, 2 * math.pi)
                n = max(int(arco / 0.35), 4)
                sp = cf.splines.new('POLY'); sp.points.add(n - 1)
                wob = rng.normal(0, 0.00004, 3); fase = rng.uniform(0, 6.28)
                for k in range(n):
                    a = a0 + arco * k / (n - 1)
                    rr_ = rho + wob[0] * math.sin(3 * a + fase)
                    # sobre la capa (lejos del agujero) o bajando por el borde redondeado (cerca)
                    borde = np.clip((rr_ - r_ag) / 0.00025, 0, 1)
                    z = 0.00035 * math.sin(borde * math.pi / 2) + 0.000025 + wob[1] * math.sin(2 * a + fase)
                    sp.points[k].co = (cx + rr_ * math.cos(a), cy + rr_ * math.sin(a), z, 1)
    fob = bpy.data.objects.new(nombre + '_fibras', cf)
    bpy.context.scene.collection.objects.link(fob)
    out.append(fob)
    return out


def mat_hilo_malla(nombre, col, fibra=True, transl=0.0):
    """Hilo de poliéster de la malla: fibras finas alrededor del agujero (anisotrópico suave)."""
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*col, 1)
    bs.inputs['Roughness'].default_value = 0.55
    bs.inputs['Sheen Weight'].default_value = 0.25
    bs.inputs['Sheen Roughness'].default_value = 0.35
    bs.inputs['Transmission Weight'].default_value = transl
    lk.new(bs.outputs[0], out.inputs['Surface'])
    if fibra:
        # filamentos del hilo: a lo largo del anillo (ángulo alrededor del agujero) y torcidos
        tc = N(nt, 'ShaderNodeTexCoord')
        sep = N(nt, 'ShaderNodeSeparateXYZ'); lk.new(tc.outputs['Object'], sep.inputs[0])
        fx = mate(nt, 'SUBTRACT', mate(nt, 'FRACT', mate(nt, 'DIVIDE', sep.outputs[0], P_MALLA)), 0.5)
        fy = mate(nt, 'SUBTRACT', mate(nt, 'FRACT', mate(nt, 'DIVIDE', sep.outputs[1], P_MALLA)), 0.5)
        ang = mate(nt, 'ARCTAN2', fy, fx)
        r = mate(nt, 'SQRT', mate(nt, 'ADD', mate(nt, 'MULTIPLY', fx, fx), mate(nt, 'MULTIPLY', fy, fy)))
        cc = N(nt, 'ShaderNodeCombineXYZ')
        lk.new(mate(nt, 'MULTIPLY', ang, 6.0), cc.inputs[0])
        lk.new(mate(nt, 'ADD', mate(nt, 'MULTIPLY', r, 260.0), mate(nt, 'MULTIPLY', ang, 3.0)), cc.inputs[1])
        lk.new(mate(nt, 'MULTIPLY', sep.outputs[2], 1.0 / 0.00008), cc.inputs[2])
        nz = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D'); nz.inputs['Scale'].default_value = 1.0; nz.inputs['Detail'].default_value = 2
        lk.new(cc.outputs[0], nz.inputs['Vector'])
        bu = N(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.6; bu.inputs['Distance'].default_value = 0.00003
        lk.new(nz.outputs['Fac'], bu.inputs['Height']); lk.new(bu.outputs[0], bs.inputs['Normal'])
    return m


# ------------------------------------------------------------------ escena
class Tejido:
    def __init__(self, forma=None):
        self.forma = forma
        self.actual = None

    def _nueva(self, cual):
        if self.actual == cual:
            return False
        self.sc = C.escena(int(os.environ.get('W', 540)), int(os.environ.get('H', 960)), int(os.environ.get('SPP', 32)))
        self.actual = cual
        return True

    # ---------------------------------------------------------- 1. acariciar
    def _montar_acariciar(self):
        C.mundo((0.40, 0.40, 0.41), 0.10)
        self.parche, (xs, ys, Z, R) = parche_acolchado()
        self.pxs, self.pys, self.pZ, self.pR = xs, ys, Z, R
        self.parche.data.materials.append(mat_punto())
        self.puntadas = puntadas(0.10, 0.16, R)
        pelusa(self.parche, mat_fibra(), densidad=float(os.environ.get('PELUSA', 3.0e6)))
        self.mano = MANO.obtener_mano('mano')
        self.cam = C.camara(lens=50)
        # luz rasante desde la izquierda (casi a ras de la tela), relleno suave enfrente, cielo gris oscuro
        C.area('rasante', (-0.30, 0.10, 0.045), (0.0, 0.0, 0.0), 11, 0.25, (1.0, 0.98, 0.95), tam_y=0.06)
        C.area('relleno', (0.15, -0.35, 0.35), (0, 0, 0), 1.5, 0.6)
        self.Pv = np.array([v.co[:] for v in self.parche.data.vertices])

    def _hundir_tela(self, I):
        """I: hundimiento (m) en la rejilla del parche."""
        me = self.parche.data
        d = np.zeros((len(me.vertices), 3)); d[:, 2] = -I.ravel()
        me.attributes['desp'].data.foreach_set('vector', d.ravel())
        me.update()

    def acariciar(self, t):
        """Macro de la tela acolchada con luz rasante; un dedo entra (0–0,25), acaricia hundiendo la tela ≈ 1,5 mm
        (0,25–0,85) y se va (0,85–1). La cámara deriva despacio."""
        if self._nueva('acariciar'):
            self._montar_acariciar()
        # recorrido del dedo: de abajo a la derecha hacia arriba a la izquierda del cuadro
        a, b = np.array((0.012, -0.022)), np.array((-0.010, 0.016))
        s = C.suave((t - 0.15) / 0.75)
        p = a + (b - a) * s
        hund = 0.0016 * C.suave((t - 0.12) / 0.18) * (1 - C.suave((t - 0.86) / 0.12))
        alto = 0.03 * (1 - C.suave(t / 0.22)) + 0.03 * C.suave((t - 0.88) / 0.12)
        yaw = math.radians(150)
        pose = dict(yaw=yaw, cabeceo=math.radians(-22))
        # la yema más baja del dedo sobre el punto p
        MANO.colocar(self.mano, (0, 0, 0), **pose); bpy.context.view_layer.update()
        P = MANO.puntos_mundo(self.mano)
        k = np.argmin(P[:, 2]); punta = P[k]
        z_sup = float(altura_acolchado(np.array(p[0]), np.array(p[1]))) - (p @ p) / (2 * self.pR) + PUF * 0.7
        MANO.colocar(self.mano, (p[0] - punta[0], p[1] - punta[1], z_sup - punta[2] - hund + alto), **pose)
        bpy.context.view_layer.update()
        P = MANO.puntos_mundo(self.mano)
        # hundimiento: lo que la mano se mete en la tela, suavizado (la tela se hunde alrededor del dedo)
        paso = self.pxs[1] - self.pxs[0]
        B = np.full(self.pZ.shape, 9.0)
        i = np.clip(((P[:, 0] - self.pxs[0]) / paso).astype(int), 0, len(self.pxs) - 1)
        j = np.clip(((P[:, 1] - self.pys[0]) / paso).astype(int), 0, len(self.pys) - 1)
        np.minimum.at(B, (i, j), P[:, 2])
        B = ndi.grey_erosion(B, size=5)
        pen = np.maximum(self.pZ - B, 0)
        g = lambda x, mm: ndi.gaussian_filter(x, mm * 0.001 / paso)
        I = np.maximum(g(ndi.grey_dilation(pen, size=7), 0.8), g(pen, 4.0) * 0.5 * pen.max() / max(g(pen, 4.0).max(), 1e-9))
        self._hundir_tela(I)
        # puntadas hundidas con la tela (curvas: mover sus puntos)
        self._hundir_puntadas(I, paso)
        # cámara: baja, a 35°, mirando el recorrido, deriva lenta
        o = np.array((0.0, 0.0, 0.0))
        d = np.array((0.10, -0.55, 0.40)); d /= np.linalg.norm(d)
        C.mirar(self.cam, o + d * (0.13 - 0.007 * t), o)

    def _hundir_puntadas(self, I, paso):
        cu = self.puntadas.data
        if not hasattr(self, '_pz0'):
            self._pz0 = [[tuple(bp.co) + tuple(bp.handle_left) + tuple(bp.handle_right) for bp in sp.bezier_points] for sp in cu.splines]
        for sp, base in zip(cu.splines, self._pz0):
            for bp, b in zip(sp.bezier_points, base):
                x, y = b[0], b[1]
                dz = float(ndi.map_coordinates(I, [[(x - self.pxs[0]) / paso], [(y - self.pys[0]) / paso]], order=1)[0])
                bp.co = (b[0], b[1], b[2] - dz)
                bp.handle_left = (b[3], b[4], b[5] - dz); bp.handle_right = (b[6], b[7], b[8] - dz)

    # ---------------------------------------------------------- 2. malla
    def _montar_malla(self):
        C.mundo((0.40, 0.40, 0.41), 0.08)
        sup, inf, hil, fib = malla_spacer()
        sup.data.materials.append(mat_hilo_malla('malla_sup', COL_MALLA))
        fib.data.materials.append(mat_hilo_malla('malla_fibra', COL_MALLA, fibra=False))
        inf.data.materials.append(mat_hilo_malla('malla_inf', (0.16, 0.165, 0.18), fibra=False))
        hil.data.materials.append(mat_hilo_malla('monofilamento', (0.42, 0.43, 0.45), fibra=False, transl=0.4))
        self.capas = (sup, inf, hil, fib)
        # debajo, la espuma (lo que hay detrás de la malla en la almohada): se ve por los agujeros
        import espuma
        bpy.ops.mesh.primitive_plane_add(size=0.2, location=(0, 0, -0.0042))
        self.fondo = bpy.context.active_object
        self.fondo.data.materials.append(espuma.mat_espuma('espuma_fondo'))
        me = self.fondo.data
        at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
        at.data.foreach_set('vector', np.array([v.co[:] for v in me.vertices]).ravel() + np.tile([0, 0, -0.0042], len(me.vertices)))
        self.cam = C.camara(lens=50)
        C.area('rasante', (-0.20, 0.12, 0.07), (0, 0, -0.001), 2.2, 0.25, (1.0, 0.98, 0.95))
        C.area('relleno', (0.15, -0.30, 0.30), (0, 0, 0), 0.5, 0.6)
        C.area('contra', (0.05, 0.30, 0.05), (0, 0, -0.002), 1.0, 0.3)
        self.motas = None
        if os.environ.get('AIRE', '1') == '1':
            self.motas = self._motas()

    def _motas(self, n=14):
        """Unas pocas motas de polvo en el aire que sube por los agujeros (muy sutil)."""
        rng = np.random.default_rng(11)
        mat = C.mat_simple('mota', (0.75, 0.75, 0.74), 0.6)
        ms = []
        for k in range(n):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=float(rng.uniform(0.00004, 0.00008)))
            o = bpy.context.active_object; o.data.materials.append(mat)
            o['x0'] = float(rng.uniform(-0.012, 0.012)); o['y0'] = float(rng.uniform(-0.012, 0.014))
            o['z0'] = float(rng.uniform(-0.002, 0.006)); o['v'] = float(rng.uniform(0.006, 0.012)); o['f'] = float(rng.uniform(0, 6.28))
            ms.append(o)
        return ms

    def malla(self, t):
        """Macro de la malla 3D: la cámara entra de canto (se ven las dos capas y los hilos) y sube a verla desde arriba."""
        if self._nueva('malla'):
            self._montar_malla()
        o = np.array((0.0, 0.0, -0.0015))
        a = np.array((0.0, -0.62, 0.55)); b = np.array((0.08, -0.40, 0.80))
        d = C.mezcla(a, b, C.suave(t)); d = np.array(d) / np.linalg.norm(d)
        C.mirar(self.cam, o + d * (0.045 - 0.004 * t), o)
        if self.motas:
            for m in self.motas:
                z = m['z0'] + m['v'] * t
                m.location = (m['x0'] + 0.0006 * math.sin(m['f'] + 3 * t), m['y0'] + 0.0004 * math.cos(m['f'] + 2 * t), z)

    # ---------------------------------------------------------- 3 y 4: funda, lavadora, doblada (en funda.py)
    def quitar_funda(self, t):
        import funda
        if self._nueva('quitar_funda'):
            self.F = funda.EscenaFunda(self.forma)
        self.F.quitar(t)

    def lavadora(self, t):
        import funda
        if self._nueva('lavadora'):
            self.L = funda.EscenaLavadora()
        self.L.estado(t)

    def doblada(self, t):
        import funda
        if self._nueva('doblada'):
            self.D = funda.EscenaDoblada()
        self.D.estado(t)


def _args():
    a = sys.argv[1:]
    forma = None
    if '--forma' in a:
        i = a.index('--forma'); forma = C.cargar_forma(a[i + 1]); del a[i:i + 2]
    return forma, a


if __name__ == '__main__':
    forma, a = _args()
    T = Tejido(forma)
    cmd = a[0] if a else 'muestras'
    if cmd == 'frame':
        getattr(T, a[1])(float(a[2])); C.render(a[3])
    elif cmd == 'anim':
        f, t0, t1, n, d = a[1], float(a[2]), float(a[3]), int(a[4]), a[5]
        for k in range(n):
            t = t0 + (t1 - t0) * k / max(n - 1, 1)
            getattr(T, f)(t); C.render(os.path.join(d, f'{f}_{k:04d}.jpg'))
    else:
        mu = os.path.join(HERE, 'muestras')
        tabla = {'acariciar0': ('acariciar', 0.05), 'acariciar05': ('acariciar', 0.5), 'acariciar08': ('acariciar', 0.8),
                 'malla0': ('malla', 0.0), 'malla1': ('malla', 1.0),
                 'funda0': ('quitar_funda', 0.0), 'funda015': ('quitar_funda', 0.15), 'funda03': ('quitar_funda', 0.3), 'funda06': ('quitar_funda', 0.6),
                 'funda1': ('quitar_funda', 1.0), 'lavadora': ('lavadora', 0.5), 'doblada': ('doblada', 0.5)}
        sel = a[1:] or list(tabla)
        for s in sel:
            f, t = tabla[s]
            getattr(T, f)(t); C.render(os.path.join(mu, f'I_{s}.jpg'))
