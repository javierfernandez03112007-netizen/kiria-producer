"""La persona del anuncio de la almohada: hombre de ≈ 35 años (MakeHuman CC0, cuerpo `hombre` del kit) fotorrealista en Cycles.

    import sys; sys.path.insert(0, '<repo>/projects/almohada/blender/persona')
    import persona
    P = persona.construir_persona()                  # piel, pelo, barba de un día, cejas, pestañas, ojos, uñas, camiseta, pijama
    persona.posar('boca_arriba', 1.0, P)             # poses de CONTRATO.md (t de 0 a 1 para animar)
    P.ojos(False)                                    # ojos abiertos (plano C); P.ojos(True) = cerrados (por defecto)
    M = persona.mano_derecha()                       # mano y antebrazo sueltos (plano H)

Todo en metros, Z arriba (CONTRATO.md). La cama: colchón arriba en z = 0,55, cabecero en y = +1. La almohada del cliente con
su origen en (0, 0,70, 0,55) y su −Y hacia los pies.
"""
import math
import os
import sys

import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Quaternion, Euler
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import mh_blender  # noqa: E402

RNG = np.random.default_rng(7)

# ------------------------------------------------------------------ nodos
def _nodos(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return nt


def N(nt, tipo, **kw):
    n = nt.nodes.new(tipo)
    for k, v in kw.items():
        if k in n.inputs and not isinstance(v, bpy.types.NodeSocket):
            n.inputs[k].default_value = v
        else:
            setattr(n, k, v)
    return n


def L(nt, a, b):
    nt.links.new(a, b)


def M(nt, op, a, b=None, c=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for i, x in enumerate((a, b, c)):
        if x is None:
            continue
        if isinstance(x, (int, float)):
            n.inputs[i].default_value = x
        else:
            nt.links.new(x, n.inputs[i])
    return n.outputs[0]


def MIX(nt, f, a, b, modo='MIX'):
    n = nt.nodes.new('ShaderNodeMix')
    n.data_type = 'RGBA'
    n.blend_type = modo
    for s, x in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
        if isinstance(x, (int, float)):
            s.default_value = x
        elif isinstance(x, (tuple, list)):
            s.default_value = tuple(x) + ((1.0,) if len(x) == 3 else ())
        else:
            nt.links.new(x, s)
    return n.outputs[2]


def ATTR(nt, nombre):
    return N(nt, 'ShaderNodeAttribute', attribute_name=nombre, attribute_type='GEOMETRY')


def srgb(h):
    """'#rrggbb' → color lineal."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ------------------------------------------------------------------ zonas de la cara y el cuerpo (en reposo, de pie)
# Medidas del cuerpo `hombre` en reposo: ojos en z ≈ 1,680 (centro del globo ±0,030, −0,1335), punta de la nariz
# y ≈ −0,165, barbilla z ≈ 1,55, coronilla 1,79.
OJO = {'L': np.array([0.030, -0.1335, 1.6796]), 'R': np.array([-0.030, -0.1335, 1.6796])}
R_OJO = 0.0160


def _g(P, c, r):
    return np.exp(-np.sum(((P - np.asarray(c)) / np.asarray(r)) ** 2, axis=1))


def _ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def zonas(body, W=None):
    """Máscaras por vértice (0–1) a partir de la posición en reposo (de pie) y los pesos de MakeHuman.
    Medidas del cuerpo `hombre`: frente y ≈ −0,158, punta de la nariz (−0,18; 1,64), base de la nariz 1,625, boca ≈ 1,60,
    barbilla 1,555, oreja y −0,076…−0,017 / z 1,63…1,716, centro de la cabeza y ≈ −0,056, nuca 1,615."""
    P = np.array([v.co[:] for v in body.data.vertices])
    x, y, z = P.T
    ax = np.abs(x)
    W = W if W is not None else pesos_vertice(body)
    head = W.get('head', np.zeros(len(P))) + W.get('neck03', 0) * 0.5
    Z = {}
    deg = np.degrees(np.arctan2(y + 0.056, ax))                     # −90° la cara … 0° la oreja … +90° la nuca
    linea = np.interp(deg, [-90, -72, -55, -40, -30, -24, -21, -15, -11, 0, 13, 22, 40, 90],
                      [1.753, 1.749, 1.739, 1.722, 1.712, 1.700, 1.656, 1.654, 1.716, 1.723, 1.719, 1.662, 1.628, 1.614])
    oreja = _ss(0.074, 0.079, ax) * _ss(-0.082, -0.076, y) * (1 - _ss(-0.016, -0.010, y)) * _ss(1.622, 1.630, z) * (1 - _ss(1.716, 1.722, z))
    Z['oreja'] = oreja
    Z['cuero'] = _ss(linea - 0.003, linea + 0.004, z) * _ss(0.2, 0.5, head) * (1 - oreja)
    # degradado en la nuca y sobre las orejas: la densidad baja en 1,5 cm (pelo rapado)
    Z['densidad'] = Z['cuero'] * (0.35 + 0.65 * _ss(linea, linea + 0.016 + 0.02 * _ss(0, 60, deg), z))
    # labios (elipse) y barba de un día
    lab = np.clip(1 - ((x / 0.0250) ** 2 + ((z - 1.5995) / np.where(z > 1.5995, 0.0115, 0.0105)) ** 2), 0, 1) * _ss(-0.135, -0.150, y)
    Z['labios'] = _ss(0.0, 0.10, lab)
    zb = np.interp(ax, [0, 0.016, 0.024, 0.030, 0.040, 0.055, 0.068, 0.080], [1.622, 1.621, 1.612, 1.604, 1.614, 1.632, 1.650, 1.656])
    barba = (1 - _ss(zb - 0.003, zb + 0.004, z)) * _ss(1.518, 1.530, z) * _ss(-0.035, -0.060, y)
    barba *= 1 - _ss(-0.072, -0.060, y) * _ss(1.585, 1.60, z) * 1.0           # delante de la oreja solo la patilla
    barba = np.maximum(barba, Z['cuero'] * _ss(-0.040, -0.075, y) * (1 - _ss(1.66, 1.67, z)))   # la patilla enlaza con el pelo
    barba *= (1 - Z['labios']) * (1 - oreja)
    Z['barba'] = np.clip(barba, 0, 1)
    # rojeces: mejillas, nariz, orejas, párpados, labios, nudillos, codos, rodillas
    roj = 0.45 * _g(P, (0.048, -0.135, 1.648), (0.022, 0.03, 0.020)) + 0.45 * _g(P, (-0.048, -0.135, 1.648), (0.022, 0.03, 0.020))
    roj += 0.55 * _g(P, (0, -0.178, 1.642), (0.011, 0.02, 0.010)) + 0.55 * oreja
    for b in ('orbicularis03.L', 'orbicularis03.R', 'orbicularis04.L', 'orbicularis04.R'):
        roj += 0.3 * W.get(b, 0)
    for s in ('L', 'R'):
        for i in range(2, 6):
            roj += 1.6 * W.get(f'finger{i}-1.{s}', 0) * W.get(f'metacarpal{i - 1}.{s}', 0)
            roj += 0.8 * W.get(f'finger{i}-2.{s}', 0) * W.get(f'finger{i}-1.{s}', 0)
        roj += 1.0 * W.get(f'lowerleg01.{s}', 0) * W.get(f'upperleg02.{s}', 0)
        roj += 0.8 * W.get(f'lowerarm01.{s}', 0) * W.get(f'upperarm02.{s}', 0)
    Z['rojez'] = np.clip(roj, 0, 1)
    # cejas: franja sobre cada ojo (dentro 1,700, arco 1,709, cola 1,700)
    cej = np.zeros(len(P))
    for sx in (1, -1):
        u = (sx * x - 0.011) / 0.052
        zc = 1.6995 + 0.0095 * np.sin(np.clip(u, 0, 1.1) * 2.6)
        anch = 0.0050 * (1.2 - 0.6 * np.clip(u, 0, 1))
        m = _ss(-0.04, 0.06, u) * (1 - _ss(0.92, 1.04, u)) * np.exp(-((z - zc) / anch) ** 4) * (y < -0.11) * (sx * x > 0)
        cej = np.maximum(cej, m)
    Z['ceja'] = np.clip(cej, 0, 1)
    return Z, P


def pesos_vertice(body):
    """{hueso de MakeHuman: array de pesos por vértice de la malla} (con los huesos de la cara)."""
    idx = np.zeros(len(body.data.vertices), np.int32)
    body.data.attributes['mh_idx'].data.foreach_get('value', idx)
    inv = np.full(idx.max() + 1, -1)
    inv[idx] = np.arange(len(idx))
    out = {}
    for b, lst in mh_blender.pesos_mh().items():
        a = np.zeros(len(idx))
        for v, w in lst:
            if v < len(inv) and inv[v] >= 0:
                a[inv[v]] = w
        out[b] = a
    return out


def poner_atributo(me, nombre, val, dominio='POINT'):
    if nombre in me.attributes:
        me.attributes.remove(me.attributes[nombre])
    a = me.attributes.new(nombre, 'FLOAT', dominio)
    a.data.foreach_set('value', np.asarray(val, np.float32))


# ------------------------------------------------------------------ malla: subdivisión con los pesos de la cara
CARA = ['orbicularis03.L', 'orbicularis03.R', 'orbicularis04.L', 'orbicularis04.R', 'oris01', 'oris03.L', 'oris03.R',
        'oris05', 'oris07.L', 'oris07.R', 'jaw', 'levator05.L', 'levator05.R']


def _aplicar(ob, mod):
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def subdividir(body, niveles=2):
    """Subdivide la malla del cuerpo (los pesos se interpolan) y guarda la posición de reposo ('rest') y los pesos de los
    huesos de la cara (atributos 'w:<hueso>'), que el esqueleto del kit no tiene."""
    W = pesos_vertice(body)
    for b in CARA + ['head', 'neck03']:
        g = body.vertex_groups.get('w:' + b) or body.vertex_groups.new(name='w:' + b)
        for i in np.nonzero(W[b] > 1e-4)[0]:
            g.add([int(i)], float(W[b][i]), 'REPLACE')
    arm_mod = body.modifiers.get('Armature')
    arm_obj = arm_mod.object
    body.modifiers.remove(arm_mod)
    s = body.modifiers.new('sub', 'SUBSURF')
    s.levels = niveles
    s.uv_smooth = 'PRESERVE_BOUNDARIES'
    s.boundary_smooth = 'ALL'
    _aplicar(body, s)
    m = body.modifiers.new('Armature', 'ARMATURE')
    m.object = arm_obj
    m.use_deform_preserve_volume = True
    n = len(body.data.vertices)
    Wn = {}
    for b in CARA + ['head', 'neck03']:
        g = body.vertex_groups['w:' + b]
        a = np.zeros(n)
        for v in body.data.vertices:
            for ge in v.groups:
                if ge.group == g.index:
                    a[v.index] = ge.weight
        Wn[b] = a
        body.vertex_groups.remove(g)
    P = np.array([v.co[:] for v in body.data.vertices], np.float32)
    a = body.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', P.ravel())
    return Wn


# ------------------------------------------------------------------ párpados (shape keys)
def angulos_parpado(P, Wn, s):
    """Rotación de cada vértice alrededor del eje lateral que pasa por el centro del ojo `s`: arriba baja, abajo sube."""
    return Wn['orbicularis03.' + s], Wn['orbicularis04.' + s]


CIERRE = {'arriba': 0.78, 'abajo': 0.12, 'e': 1.0}        # radianes que baja el párpado de arriba y sube el de abajo (ajustados mirando)


def shape_ojos(body, Wn):
    """Shape keys 'ojos_cerrados' (dormido; valor 1) sobre la malla en reposo."""
    if body.data.shape_keys is None:
        body.shape_key_add(name='Basis')
    k = body.shape_key_add(name='ojos_cerrados', from_mix=False)
    P = np.array([v.co[:] for v in body.data.vertices])
    Q = P.copy()
    for s in ('L', 'R'):
        c = OJO[s]
        wu, wl = Wn['orbicularis03.' + s], Wn['orbicularis04.' + s]
        sel = (wu + wl) > 1e-3
        d = P[sel] - c
        a = -CIERRE['arriba'] * wu[sel] ** CIERRE['e'] + CIERRE['abajo'] * wl[sel] ** CIERRE['e']
        ca, sa = np.cos(a), np.sin(a)
        # rotación alrededor de X (lateral): (y, z) → (y cos − z sen, y sen + z cos); +a sube la parte delantera
        y2 = d[:, 1] * ca + d[:, 2] * sa
        z2 = -d[:, 1] * sa + d[:, 2] * ca
        Q[sel] = c + np.stack([d[:, 0], y2, z2], 1)
    k.data.foreach_set('co', Q.astype(np.float32).ravel())
    k.value = 1.0
    return k


# ------------------------------------------------------------------ materiales
def mat_piel():
    m = bpy.data.materials.new('piel')
    nt = _nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.subsurface_method = 'RANDOM_WALK_SKIN'
    bs.inputs['Subsurface Weight'].default_value = 1.0
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.36, 0.16)
    bs.inputs['Subsurface Scale'].default_value = 0.0022
    bs.inputs['Subsurface IOR'].default_value = 1.4
    bs.inputs['Specular IOR Level'].default_value = 0.42
    bs.inputs['IOR'].default_value = 1.4
    L(nt, bs.outputs[0], out.inputs[0])
    rest = ATTR(nt, 'rest').outputs['Vector']
    # color: base clara-media con variación grande (manchas suaves) y pequeña (pecas tenues)
    n1 = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n1.inputs['Scale'].default_value = 18
    n1.inputs['Detail'].default_value = 4
    L(nt, rest, n1.inputs['Vector'])
    n2 = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n2.inputs['Scale'].default_value = 420
    n2.inputs['Detail'].default_value = 2
    L(nt, rest, n2.inputs['Vector'])
    base = MIX(nt, M(nt, 'MULTIPLY', n1.outputs['Fac'], 1.0), srgb('#b97f5f'), srgb('#9f694e'))
    # manchas rojizas suaves (capilares) y tono más amarillo en la frente
    n3 = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n3.inputs['Scale'].default_value = 70
    n3.inputs['Detail'].default_value = 3
    L(nt, rest, n3.inputs['Vector'])
    base = MIX(nt, M(nt, 'MULTIPLY', M(nt, 'POWER', n3.outputs['Fac'], 3.0), 0.9, clamp=True), base, srgb('#b0604c'))
    base = MIX(nt, M(nt, 'MULTIPLY', M(nt, 'SMOOTHERSTEP' if False else 'POWER', n2.outputs['Fac'], 6.0), 1.4, clamp=True),
               base, srgb('#94603f'))
    roj = ATTR(nt, 'rojez').outputs['Fac']
    base = MIX(nt, M(nt, 'MULTIPLY', roj, 0.65), base, srgb('#b85a4a'))
    lab = ATTR(nt, 'labios').outputs['Fac']
    base = MIX(nt, M(nt, 'MULTIPLY', lab, 0.45), base, srgb('#a8665c'))
    # barba de un día: la sombra gris azulada de los pelos bajo la piel + puntitos
    bar = ATTR(nt, 'barba').outputs['Fac']
    vor = N(nt, 'ShaderNodeTexVoronoi', voronoi_dimensions='3D')
    vor.inputs['Scale'].default_value = 1700
    L(nt, rest, vor.inputs['Vector'])
    pt = M(nt, 'SUBTRACT', 1.0, M(nt, 'MULTIPLY', vor.outputs['Distance'], 2.2), clamp=True)
    base = MIX(nt, M(nt, 'MULTIPLY', bar, 0.38), base, srgb('#7a6a64'))
    base = MIX(nt, M(nt, 'MULTIPLY', M(nt, 'MULTIPLY', bar, pt), 0.6), base, srgb('#3c3330'))
    # cuero cabelludo bajo el pelo, más oscuro (que no se transparente piel clara entre los pelos)
    cue = ATTR(nt, 'cuero').outputs['Fac']
    base = MIX(nt, M(nt, 'MULTIPLY', cue, 0.80), base, srgb('#4a3a32'))
    cej = ATTR(nt, 'ceja').outputs['Fac']
    base = MIX(nt, M(nt, 'MULTIPLY', cej, 0.45), base, srgb('#6a4a3c'))
    una = ATTR(nt, 'una').outputs['Fac']
    base = MIX(nt, M(nt, 'MULTIPLY', una, 0.85), base, srgb('#d8aaa0'))
    L(nt, base, bs.inputs['Base Color'])
    # rugosidad: 0,52 en general, más brillo en la zona T y los labios
    rough = M(nt, 'ADD', 0.52, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n1.outputs['Fac'], 0.5), 0.30))
    rough = M(nt, 'ADD', rough, M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', n2.outputs['Fac'], 0.5), 0.20))
    rough = M(nt, 'SUBTRACT', rough, M(nt, 'MULTIPLY', roj, 0.10))
    rough = M(nt, 'SUBTRACT', rough, M(nt, 'MULTIPLY', lab, 0.14))
    rough = M(nt, 'ADD', rough, M(nt, 'MULTIPLY', cue, 0.3))
    rough = M(nt, 'SUBTRACT', rough, M(nt, 'MULTIPLY', una, 0.30))
    L(nt, rough, bs.inputs['Roughness'])
    # relieve: poros (Voronoi ≈ 0,9 mm), microtextura y arrugas finas
    po = N(nt, 'ShaderNodeTexVoronoi', voronoi_dimensions='3D', feature='F1')
    po.inputs['Scale'].default_value = 1500
    po.inputs['Randomness'].default_value = 1.0
    L(nt, rest, po.inputs['Vector'])
    poro = M(nt, 'SMOOTH_MIN' if False else 'MINIMUM', M(nt, 'MULTIPLY', po.outputs['Distance'], 3.0), 1.0)
    mic = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    mic.inputs['Scale'].default_value = 2600
    mic.inputs['Detail'].default_value = 3
    mic.inputs['Roughness'].default_value = 0.6
    L(nt, rest, mic.inputs['Vector'])
    arr = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z')
    arr.inputs['Scale'].default_value = 260
    arr.inputs['Distortion'].default_value = 9
    arr.inputs['Detail'].default_value = 3
    L(nt, rest, arr.inputs['Vector'])
    h = M(nt, 'ADD', M(nt, 'MULTIPLY', poro, 0.6), M(nt, 'MULTIPLY', mic.outputs['Fac'], 0.35))
    h = M(nt, 'ADD', h, M(nt, 'MULTIPLY', arr.outputs['Fac'], 0.10))
    h = M(nt, 'ADD', M(nt, 'MULTIPLY', h, M(nt, 'SUBTRACT', 1.0, una)), M(nt, 'MULTIPLY', una, 1.6))   # uña lisa y un poco alzada
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.55
    bump.inputs['Distance'].default_value = 0.0005
    L(nt, h, bump.inputs['Height'])
    L(nt, bump.outputs['Normal'], bs.inputs['Normal'])
    return m


def mat_pelo(nombre='pelo', melanina=0.88, rojo=0.35, rough=0.32):
    m = bpy.data.materials.new(nombre)
    nt = _nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    h = N(nt, 'ShaderNodeBsdfHairPrincipled', parametrization='MELANIN')
    h.inputs['Melanin'].default_value = melanina
    h.inputs['Melanin Redness'].default_value = rojo
    h.inputs['Roughness'].default_value = rough
    h.inputs['Radial Roughness'].default_value = 0.6
    h.inputs['Coat'].default_value = 0.0
    h.inputs['Random Roughness'].default_value = 0.25
    h.inputs['Random Color'].default_value = 0.12
    L(nt, h.outputs[0], out.inputs[0])
    return m


def mat_ojo():
    """Globo del ojo: esclerótica, iris castaño, pupila y córnea brillante (coordenadas locales: el ojo mira a −Y)."""
    m = bpy.data.materials.new('ojo')
    nt = _nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.05
    bs.inputs['Coat Weight'].default_value = 1.0
    bs.inputs['Coat Roughness'].default_value = 0.02
    bs.inputs['Subsurface Weight'].default_value = 0.3
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.5, 0.4)
    bs.inputs['Subsurface Scale'].default_value = 0.002
    L(nt, bs.outputs[0], out.inputs[0])
    tc = N(nt, 'ShaderNodeTexCoord')
    sep = N(nt, 'ShaderNodeSeparateXYZ')
    L(nt, tc.outputs['Object'], sep.inputs[0])
    r = M(nt, 'SQRT', M(nt, 'ADD', M(nt, 'POWER', sep.outputs['X'], 2.0), M(nt, 'POWER', sep.outputs['Z'], 2.0)))
    front = M(nt, 'LESS_THAN', sep.outputs['Y'], 0.0)
    iris = M(nt, 'MULTIPLY', M(nt, 'LESS_THAN', r, 0.0058), front)
    pup = M(nt, 'MULTIPLY', M(nt, 'LESS_THAN', r, 0.0024), front)
    ang = N(nt, 'ShaderNodeTexWave', wave_type='RINGS')
    ang.inputs['Scale'].default_value = 600
    ang.inputs['Distortion'].default_value = 6
    L(nt, tc.outputs['Object'], ang.inputs['Vector'])
    esc = MIX(nt, M(nt, 'MULTIPLY', M(nt, 'SMOOTHERSTEP' if False else 'POWER', M(nt, 'DIVIDE', r, 0.0155), 3.0), 0.5),
              srgb('#e8e2dc'), srgb('#d8a898'))
    col = MIX(nt, iris, esc, MIX(nt, M(nt, 'MULTIPLY', ang.outputs['Fac'], 0.6), srgb('#4a2e1c'), srgb('#8a6038')))
    col = MIX(nt, pup, col, srgb('#050404'))
    L(nt, col, bs.inputs['Base Color'])
    return m


def mat_tela(nombre, color, rough=0.92, escala=900, sheen=0.6):
    """Punto de algodón: trama fina (relieve) y pelusa (sheen)."""
    m = bpy.data.materials.new(nombre)
    nt = _nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    L(nt, bs.outputs[0], out.inputs[0])
    rest = ATTR(nt, 'rest').outputs['Vector']
    n = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    n.inputs['Scale'].default_value = 25
    L(nt, rest, n.inputs['Vector'])
    L(nt, MIX(nt, M(nt, 'MULTIPLY', n.outputs['Fac'], 0.25), color, tuple(c * 0.8 for c in color[:3])), bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Sheen Weight'].default_value = sheen
    bs.inputs['Sheen Roughness'].default_value = 0.45
    bs.inputs['Specular IOR Level'].default_value = 0.3
    w1 = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X')
    w1.inputs['Scale'].default_value = escala
    w1.inputs['Distortion'].default_value = 0.6
    L(nt, rest, w1.inputs['Vector'])
    w2 = N(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z')
    w2.inputs['Scale'].default_value = escala * 1.3
    w2.inputs['Distortion'].default_value = 0.6
    L(nt, rest, w2.inputs['Vector'])
    fz = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D')
    fz.inputs['Scale'].default_value = 3000
    L(nt, rest, fz.inputs['Vector'])
    h = M(nt, 'ADD', M(nt, 'MULTIPLY', w1.outputs['Fac'], w2.outputs['Fac']), M(nt, 'MULTIPLY', fz.outputs['Fac'], 0.4))
    arr = ATTR(nt, 'arruga').outputs['Fac']
    h = M(nt, 'ADD', M(nt, 'MULTIPLY', h, 0.08), M(nt, 'MULTIPLY', arr, 1.0))
    bump = N(nt, 'ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.6
    bump.inputs['Distance'].default_value = 0.002
    L(nt, h, bump.inputs['Height'])
    L(nt, bump.outputs['Normal'], bs.inputs['Normal'])
    return m


# ------------------------------------------------------------------ pelo (curvas de pelo de Blender, sujetas al hueso de la cabeza)
def _muestrear(P, F, peso, n, rng):
    """n puntos al azar sobre los triángulos F (área × peso medio). → (puntos, normales, baricéntricas, índice de triángulo)."""
    A, B, C = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    cr = np.cross(B - A, C - A)
    area = 0.5 * np.linalg.norm(cr, axis=1)
    w = area * peso[F].mean(1)
    w = w / w.sum()
    t = rng.choice(len(F), n, p=w)
    u, v = rng.random(n), rng.random(n)
    f = u + v > 1
    u[f], v[f] = 1 - u[f], 1 - v[f]
    pts = A[t] + u[:, None] * (B[t] - A[t]) + v[:, None] * (C[t] - A[t])
    nr = cr[t] / np.linalg.norm(cr[t], axis=1, keepdims=True)
    # aceptar según el peso del punto (bordes difusos)
    wp = (1 - u - v) * peso[F[t, 0]] + u * peso[F[t, 1]] + v * peso[F[t, 2]]
    ok = rng.random(n) < wp / max(peso.max(), 1e-6)
    _MUESTREO['t'], _MUESTREO['u'], _MUESTREO['v'] = t[ok], u[ok], v[ok]
    return pts[ok], nr[ok]


_MUESTREO = {}


def sujetar_a_piel(ob, body):
    """Pega las curvas a la piel (nodo «Deform Curves on Surface»): siguen al esqueleto y a los shape keys en cualquier
    pose, también en la nuca y bajo la barbilla. Usa las raíces del último _muestrear(). Si falla, las cuelga de la cabeza."""
    try:
        me = body.data
        t, u, v = _MUESTREO['t'], _MUESTREO['u'], _MUESTREO['v']
        me.calc_loop_triangles()
        LT = np.zeros(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get('loops', LT)
        LT = LT.reshape(-1, 3)
        UV = np.zeros(len(me.loops) * 2, np.float32)
        me.uv_layers['UVMap'].data.foreach_get('uv', UV)
        UV = UV.reshape(-1, 2)
        l = LT[t]
        uv = (1 - u - v)[:, None] * UV[l[:, 0]] + u[:, None] * UV[l[:, 1]] + v[:, None] * UV[l[:, 2]]
        cv = ob.data
        if len(uv) != len(cv.curves):
            raise ValueError('raíces y curvas no coinciden')
        a = cv.attributes.get('surface_uv_coordinate') or cv.attributes.new('surface_uv_coordinate', 'FLOAT2', 'CURVE')
        a.data.foreach_set('vector', uv.astype(np.float32).ravel())
        cv.surface = body
        cv.surface_uv_map = 'UVMap'
        body.add_rest_position_attribute = True
        ng = bpy.data.node_groups.get('pegar_a_piel')
        if ng is None:
            ng = bpy.data.node_groups.new('pegar_a_piel', 'GeometryNodeTree')
            ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
            ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
            gi = ng.nodes.new('NodeGroupInput')
            go = ng.nodes.new('NodeGroupOutput')
            dc = ng.nodes.new('GeometryNodeDeformCurvesOnSurface')
            ng.links.new(gi.outputs[0], dc.inputs[0])
            ng.links.new(dc.outputs[0], go.inputs[0])
        md = ob.modifiers.new('pegar', 'NODES')
        md.node_group = ng
        ob.parent = body
        ob.matrix_parent_inverse = Matrix()
        return True
    except Exception as e:                       # noqa: BLE001
        print('sujetar_a_piel: no se pudo (', e, '); cuelgo del hueso de la cabeza')
        for m in list(ob.modifiers):
            ob.modifiers.remove(m)
        return False


def triangulos(body):
    me = body.data
    me.calc_loop_triangles()
    F = np.zeros(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('vertices', F)
    return F.reshape(-1, 3)


def _proyectar_fuera(bvh, pts, minimo):
    """Empuja cada punto para que quede al menos a `minimo` (array) de la superficie, por fuera."""
    out = pts.copy()
    for i in range(len(pts)):
        loc, nor, _, d = bvh.find_nearest(Vector(pts[i]))
        if loc is None:
            continue
        loc, nor = np.array(loc), np.array(nor)
        h = np.dot(pts[i] - loc, nor)
        if h < minimo[i]:
            out[i] = pts[i] + nor * (minimo[i] - h)
    return out


def curvas(nombre, puntos, radios, material, padre=None):
    """Objeto de curvas de pelo: puntos (n_curvas, n_puntos, 3), radios (n_curvas, n_puntos)."""
    nc, npt, _ = puntos.shape
    cv = bpy.data.hair_curves.new(nombre)
    cv.add_curves([npt] * nc)
    cv.attributes['position'].data.foreach_set('vector', puntos.astype(np.float32).ravel())
    if 'radius' not in cv.attributes:
        cv.attributes.new('radius', 'FLOAT', 'POINT')
    cv.attributes['radius'].data.foreach_set('value', radios.astype(np.float32).ravel())
    cv.materials.append(material)
    ob = bpy.data.objects.new(nombre, cv)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def colgar_de_hueso(ob, arm, hueso='head'):
    ob.parent = arm
    ob.parent_type = 'BONE'
    ob.parent_bone = hueso
    b = arm.data.bones[hueso]
    ob.matrix_parent_inverse = (arm.matrix_world @ b.matrix_local @ Matrix.Translation((0, b.length, 0))).inverted()


def peinado(p):
    """Dirección del peinado en reposo (pelo corto: arriba hacia delante y un poco a la derecha, lados y nuca hacia abajo)."""
    x, y, z = p.T
    top = _ss(1.715, 1.760, z)
    d_top = np.stack([np.sign(x) * 0.10, np.full_like(x, 1.0), np.full_like(x, 0.05)], 1)      # hacia atrás
    d_lado = np.stack([np.sign(x) * 0.04, np.full_like(x, 0.85), np.full_like(x, -0.55)], 1)   # lados hacia atrás
    d = d_top * top[:, None] + d_lado * (1 - top[:, None])
    return d / np.linalg.norm(d, axis=1, keepdims=True)


def pelo_cabeza(body, arm, Z, P, F, n=70000, seed=3):
    """Pelo corto oscuro: guías con su peinado y su volumen, y cada pelo copia la guía más cercana (mechones) con ruido."""
    rng = np.random.default_rng(seed)
    bvh = BVHTree.FromPolygons(P.tolist(), F.tolist())
    roots, nrm = _muestrear(P, F, Z['densidad'], int(n * 1.25), rng)
    x, y, z = roots.T
    # Javi: arriba largo (5–7 cm) peinado hacia arriba y atrás (tupé delante), lados cortos hacia atrás, nuca degradada
    alto = _ss(0.30, 0.78, nrm[:, 2])                                   # donde la piel mira hacia arriba
    frente = _ss(-0.04, -0.11, y) * alto                                # delante de arriba
    largo = 0.020 + 0.046 * alto + 0.010 * frente + 0.010 * rng.random(len(z))
    largo *= 1 - 0.42 * _ss(1.68, 1.615, z) * (1 - alto)                # nuca más corta
    largo *= 1 - 0.30 * _ss(-0.10, -0.14, y) * (1 - alto)               # patillas
    k = 8
    s = np.linspace(0, 1, k)
    comb = peinado(roots)
    comb = comb + 0.18 * rng.normal(size=comb.shape)
    comb -= nrm * np.sum(comb * nrm, 1, keepdims=True)
    comb /= np.linalg.norm(comb, axis=1, keepdims=True)
    # guías (mechones de ≈ 1 cm)
    ng = min(1600, len(roots) // 4)
    gi = rng.choice(len(roots), ng, replace=False)
    from scipy.spatial import cKDTree
    kd = cKDTree(roots[gi])
    _, near = kd.query(roots)
    # forma de cada pelo: sale casi recto de la piel y se tumba hacia el peinado, con un rizo leve
    levanta = 0.35 + 0.30 * alto + 0.30 * frente
    pts = np.empty((len(roots), k, 3))
    for j, sj in enumerate(s):
        ang = sj * (1.0 + 0.4 * rng.random(len(roots)) * 0)
        dirn = nrm * (levanta * (1 - sj) ** 1.5)[:, None] + comb * (0.3 + sj)
        pts[:, j] = roots if j == 0 else pts[:, j - 1] + dirn / np.linalg.norm(dirn, axis=1, keepdims=True) * (largo / (k - 1))[:, None]
    # mechones: la punta tira hacia la de su guía
    rel = pts - pts[:, :1]
    clump = (0.45 * s ** 1.3)[None, :, None] * (0.6 + 0.4 * rng.random(len(roots)))[:, None, None]
    rel = rel * (1 - clump) + rel[gi][near] * (largo / largo[gi][near])[:, None, None] * clump
    pts = pts[:, :1] + rel
    pts += rng.normal(size=pts.shape) * 0.0004 * s[None, :, None]
    # ondas suaves por mechón (pelo de Javi: algo ondulado, con movimiento)
    fase = rng.random(ng) * 6.283
    perp = rng.normal(size=(ng, 3))
    perp /= np.linalg.norm(perp, axis=1, keepdims=True)
    onda = 0.0045 * (0.4 + alto)[:, None] * np.sin(s[None, :] * 6.283 * 1.15 + fase[near][:, None]) * s[None, :]
    pts += onda[:, :, None] * perp[near][:, None, :]
    # volumen: cada punto por encima de la piel (más arriba, más esponjado)
    minimo = (0.0005 + (0.0025 + 0.011 * alto + 0.006 * frente)[:, None] * s[None, :] ** 0.8)
    pts = _proyectar_fuera(bvh, pts.reshape(-1, 3), minimo.ravel()).reshape(pts.shape)
    rad = np.outer(0.000045 + 0.00001 * rng.random(len(roots)), 1 - 0.75 * s ** 2)
    ob = curvas('pelo', pts, rad, mat_pelo('pelo', 1.0, 0.12, 0.30))
    if not sujetar_a_piel(ob, body):
        colgar_de_hueso(ob, arm)
    return ob


def pelos_cortos(nombre, body, arm, P, F, mascara, n, largo, tumbado, direccion, radio, mat, seed=5, puntos=4, rizo=0.0):
    """Barba de un día, cejas…: pelos cortos casi tumbados sobre la piel en la dirección `direccion(roots)`."""
    rng = np.random.default_rng(seed)
    roots, nrm = _muestrear(P, F, mascara, n, rng)
    d = direccion(roots) + 0.25 * rng.normal(size=roots.shape)
    d -= nrm * np.sum(d * nrm, 1, keepdims=True)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    ln = largo(roots) * (0.7 + 0.6 * rng.random(len(roots)))
    s = np.linspace(0, 1, puntos)
    pts = np.empty((len(roots), puntos, 3))
    for j, sj in enumerate(s):
        up = np.sin(tumbado) * (1 - sj) - rizo * sj
        v = d * np.cos(tumbado) + nrm * up
        v /= np.linalg.norm(v, axis=1, keepdims=True)
        pts[:, j] = roots if j == 0 else pts[:, j - 1] + v * (ln / (puntos - 1))[:, None]
    rad = np.outer(radio * (0.8 + 0.4 * rng.random(len(roots))), 1 - 0.7 * s ** 2)
    ob = curvas(nombre, pts, rad, mat)
    if not sujetar_a_piel(ob, body):
        colgar_de_hueso(ob, arm)
    return ob


# ------------------------------------------------------------------ ojos
def globos(arm, nombre='persona'):
    obs = []
    m = mat_ojo()
    for s in ('L', 'R'):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.0122, location=(0, 0, 0))
        o = bpy.context.active_object
        o.name = f'{nombre}_ojo.{s}'
        # córnea: abombar el frente
        for v in o.data.vertices:
            c = v.co
            if c.y < -0.006:
                rr = math.hypot(c.x, c.z)
                c.y -= 0.0016 * max(0.0, 1 - (rr / 0.0062) ** 2) ** 0.7
        bpy.ops.object.shade_smooth()
        o.data.materials.append(m)
        o.location = Vector(OJO[s]) + Vector((0, 0.0005, 0))
        bpy.context.view_layer.update()
        colgar_de_hueso(o, arm)
        obs.append(o)
    return obs


# ------------------------------------------------------------------ pestañas (abiertas y cerradas)
def borde_parpado(body, F, P, s, arriba=True):
    """Vértices del borde del párpado (de arriba o de abajo) del ojo `s`: los primeros que tocan rayos de frente
    justo por encima (o por debajo) de la abertura del ojo. → índices ordenados de dentro a fuera."""
    c = OJO[s]
    bvh = BVHTree.FromPolygons(P.tolist(), F.tolist())
    Rr = 0.0122
    out = []
    sx = 1 if s == 'L' else -1
    for dx in np.arange(-0.0125, 0.0126, 0.0006):
        x = c[0] + sx * dx
        prev = None
        zs = np.arange(-0.009, 0.006, 0.0003)
        abiertos = []
        for dz in zs:
            if dx * dx + dz * dz >= Rr * Rr:
                abiertos.append(False)
                continue
            ys = c[1] - math.sqrt(Rr * Rr - dx * dx - dz * dz)
            loc, _, fi, _ = bvh.ray_cast(Vector((x, c[1] - 0.05, c[2] + dz)), Vector((0, 1, 0)))
            abiertos.append(loc is None or loc.y > ys)
        ab = np.nonzero(abiertos)[0]
        if len(ab) == 0:
            continue
        k = ab.max() + 2 if arriba else ab.min() - 2
        loc, _, fi, _ = bvh.ray_cast(Vector((x, c[1] - 0.05, c[2] + zs[min(max(k, 0), len(zs) - 1)])), Vector((0, 1, 0)))
        if loc is None:
            continue
        tri = F[fi]
        v = tri[np.argmin(np.linalg.norm(P[tri] - np.array(loc), axis=1))]
        if not out or out[-1] != v:
            out.append(int(v))
    return out


def pestanas(Pe, cerradas):
    """Curvas de las pestañas de arriba (≈ 110 por ojo, 2 filas) y de abajo (solo abiertas)."""
    body, arm, P, F = Pe.cuerpo, Pe.arm, Pe.P, Pe.F
    kb = body.data.shape_keys.key_blocks['ojos_cerrados']
    Q = np.array([v.co[:] for v in kb.data]) if cerradas else P
    rng = np.random.default_rng(21 if cerradas else 22)
    todas, rads = [], []
    for s in ('L', 'R'):
        for arriba in ((True,) if cerradas else (True, False)):
            idx = Pe.bordes[(s, arriba)]
            if len(idx) < 3:
                continue
            linea = Q[idx]
            seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(linea, axis=0), axis=1))]
            n = 110 if arriba else 45
            u = np.sort(rng.random(n))
            pos = np.stack([np.interp(u * seg[-1], seg, linea[:, i]) for i in range(3)], 1)
            pos += np.array([0, -0.0004, 0])
            # largo: más largas en el centro (9 mm arriba, 4 mm abajo)
            largo = (0.0045 + 0.0055 * np.sin(np.pi * np.clip(u * 1.05, 0, 1)) ** 0.8) if arriba else (0.0018 + 0.0022 * np.sin(np.pi * u))
            largo *= 0.8 + 0.4 * rng.random(n)
            sx = 1 if s == 'L' else -1
            lat = (u - 0.4) * 0.8 * sx                          # hacia fuera en la cola
            if cerradas:
                d0 = np.stack([lat, -np.full(n, 0.55), -np.full(n, 1.0)], 1)     # hacia abajo y delante
                curva = np.array([0, -0.9, 0.25])                               # se rizan hacia delante
            elif arriba:
                d0 = np.stack([lat, -np.full(n, 1.0), np.full(n, 0.25)], 1)
                curva = np.array([0, -0.2, 1.0])
            else:
                d0 = np.stack([lat, -np.full(n, 1.0), -np.full(n, 0.5)], 1)
                curva = np.array([0, -0.2, -0.8])
            d0 += 0.12 * rng.normal(size=d0.shape)
            d0 /= np.linalg.norm(d0, axis=1, keepdims=True)
            k = 6
            pts = np.empty((n, k, 3))
            pts[:, 0] = pos
            for j in range(1, k):
                t = j / (k - 1)
                d = d0 + curva * t * 0.9
                d /= np.linalg.norm(d, axis=1, keepdims=True)
                pts[:, j] = pts[:, j - 1] + d * (largo / (k - 1))[:, None]
            todas.append(pts)
            rads.append(np.outer(0.000055 * (0.8 + 0.4 * rng.random(n)), 1 - 0.85 * np.linspace(0, 1, k) ** 1.5))
    ob = curvas('pestanas_' + ('cerradas' if cerradas else 'abiertas'), np.concatenate(todas), np.concatenate(rads),
                mat_pelo('pestanas', 1.0, 0.1, 0.30))
    colgar_de_hueso(ob, arm)
    return ob


# ------------------------------------------------------------------ ropa: camiseta gris lisa y pantalón de pijama oscuro
def pesos_densos(body):
    """{grupo: array por vértice} leyendo los grupos de vértices una vez."""
    me = body.data
    n = len(me.vertices)
    names = [g.name for g in body.vertex_groups]
    W = np.zeros((n, len(names)), np.float32)
    for v in me.vertices:
        for ge in v.groups:
            W[v.index, ge.group] = ge.weight
    return {nm: W[:, i] for i, nm in enumerate(names)}


def aristas(me):
    E = np.zeros(len(me.edges) * 2, np.int32)
    me.edges.foreach_get('vertices', E)
    return E.reshape(-1, 2)


def _vecinos(n, E):
    from scipy.sparse import coo_matrix
    A = coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr()
    deg = np.asarray(A.sum(1)).ravel()
    return A, deg


def taubin(X, A, deg, fijo, it=20, lam=0.5, mu=-0.53):
    Dinv = 1.0 / np.maximum(deg, 1)
    for _ in range(it):
        for k in (lam, mu):
            L = (A @ X) * Dinv[:, None] - X
            L[fijo] = 0
            X = X + k * L
    return X


def distancia_borde(P, E, dentro):
    """Distancia geodésica (por las aristas) de cada vértice de `dentro` al borde de la zona."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    n = len(P)
    m = dentro[E[:, 0]] & dentro[E[:, 1]]
    Ei = E[m]
    w = np.linalg.norm(P[Ei[:, 0]] - P[Ei[:, 1]], axis=1)
    G = coo_matrix((np.r_[w, w], (np.r_[Ei[:, 0], Ei[:, 1]], np.r_[Ei[:, 1], Ei[:, 0]])), shape=(n, n)).tocsr()
    borde = np.zeros(n, bool)
    cruz = dentro[E[:, 0]] != dentro[E[:, 1]]
    borde[E[cruz].ravel()] = True
    borde &= dentro
    src = np.nonzero(borde)[0]
    if len(src) == 0:
        return np.full(n, np.inf), borde
    G = G.tolil()
    # supernodo: un vértice extra unido a todos los del borde con peso 0
    from scipy.sparse import vstack, hstack, csr_matrix
    G = G.tocsr()
    col = csr_matrix((np.full(len(src), 1e-9), (src, np.zeros(len(src), int))), shape=(n, 1))
    G2 = vstack([hstack([G, col]), hstack([col.T, csr_matrix((1, 1))])]).tocsr()
    d = dijkstra(G2, directed=False, indices=n, limit=0.2)[:n]
    return np.where(dentro, d, np.inf), borde


def zonas_ropa(Pe):
    body, arm = Pe.cuerpo, Pe.arm
    P = Pe.P
    x, y, z = P.T
    W = Pe.Wd
    g = lambda *bs: sum(W.get(b, 0) for b in bs)
    brazo = {s: g(*[f'{b}.{s}' for b in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist')],
                  *[f'metacarpal{i}.{s}' for i in range(1, 5)], *[f'finger{i}-{j}.{s}' for i in range(1, 6) for j in (1, 2, 3)])
             for s in 'LR'}
    pierna = g(*[f'{b}.{s}' for b in ('upperleg01', 'upperleg02', 'lowerleg01', 'lowerleg02', 'foot') for s in 'LR'])
    pie = g('foot.L', 'foot.R')
    cuello_w = g('neck01', 'neck02', 'neck03', 'head')
    # manga: hasta el 42 % del brazo (del hombro al codo)
    t_brazo = {}
    for s in 'LR':
        S = np.array(arm.data.bones[f'upperarm01.{s}'].head_local)
        Ec = np.array(arm.data.bones[f'lowerarm01.{s}'].head_local)
        a = Ec - S
        t_brazo[s] = (P - S) @ a / (a @ a)
    en_brazo = np.where(x > 0, brazo['L'], brazo['R']) > 0.5
    t = np.where(x > 0, t_brazo['L'], t_brazo['R'])
    # cuello redondo: delante 1,462, a los lados 1,490, detrás 1,505
    # cuello redondo: un anillo de ≈ 7,6 cm de radio alrededor del cuello (algo más bajo delante)
    ang = np.arctan2(-(y + 0.015), np.abs(x) + 1e-6)                        # +90° delante
    rcu = np.hypot(x, y + 0.015)
    zc = 1.500 - 0.028 * np.clip(np.sin(ang), 0, 1) ** 1.5 + 0.006 * np.clip(-np.sin(ang), 0, 1)
    HEM = 0.962
    cuello_abierto = (z > zc) | ((rcu < 0.066 + 0.010 * np.clip(np.sin(ang), 0, 1)) & (z > 1.452))
    cam = (z > HEM) & ~cuello_abierto & (~en_brazo | (t < 0.42)) & (cuello_w < 0.6)
    pan = (z < 1.005) & (z > 0.098) & (pie < 0.5) & (np.maximum(brazo['L'], brazo['R']) < 0.3)
    return {'camiseta': cam, 'pantalon': pan, 't_brazo': t, 'en_brazo': en_brazo, 'zc': zc, 'HEM': HEM}


def prenda(Pe, nombre, zona, holgura, bordes, material, grosor=0.0016):
    """Duplica la zona de la piel, la separa `holgura` (array) por la normal, la alisa (puentes sobre el cuerpo), deja
    los bordes rectos con `bordes(P_prenda, borde)` y la viste con el mismo esqueleto."""
    body = Pe.cuerpo
    me0 = body.data
    P = Pe.P
    n0 = len(P)
    dentro = zona
    # nueva malla: copia y borrado
    me = me0.copy()
    me.name = nombre
    ob = bpy.data.objects.new(nombre, me)
    for c in body.users_collection:
        c.objects.link(ob)
    if me.shape_keys:
        ob.shape_key_clear()
    for vg in body.vertex_groups:
        ob.vertex_groups.new(name=vg.name)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    for v in bm.verts:
        v.index = v.index
    lay = bm.verts.layers.int.get('orig') or bm.verts.layers.int.new('orig')
    for v in bm.verts:
        v[lay] = v.index
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not dentro[v.index]], context='VERTS')
    bmesh.ops.unsubdivide(bm, verts=bm.verts[:], iterations=2)          # la tela, a la mitad de densidad (más ligera)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')   # sin puntos sueltos
    bm.verts.ensure_lookup_table()
    keep = np.array([v[lay] for v in bm.verts])
    bm.verts.layers.int.remove(lay)
    bm.to_mesh(me)
    bm.free()
    # normales y vecinos de la prenda
    Pp = np.array([v.co[:] for v in me.vertices])
    Nn = np.array([v.normal[:] for v in me.vertices])
    E = aristas(me)
    A, deg = _vecinos(len(Pp), E)
    nb = np.zeros(len(Pp), bool)
    from collections import Counter
    me.calc_loop_triangles()
    # borde: aristas con una sola cara
    cnt = Counter()
    for p in me.polygons:
        vs = p.vertices
        for i in range(len(vs)):
            cnt[tuple(sorted((vs[i], vs[(i + 1) % len(vs)])))] += 1
    for (a, b), c in cnt.items():
        if c == 1:
            nb[a] = nb[b] = True
    h = holgura[keep]
    X = Pp + Nn * h[:, None]
    X = taubin(X, A, deg, np.zeros(len(X), bool), it=70)
    # que no se meta en la piel: al menos 3 mm por fuera
    bvh = BVHTree.FromPolygons(P.tolist(), Pe.F.tolist())
    X = _proyectar_fuera(bvh, X, np.maximum(h * 0.5, 0.003))
    X = bordes(X, nb, keep)
    X = taubin(X, A, deg, nb, it=12)
    me.vertices.foreach_set('co', X.astype(np.float32).ravel())
    me.update()
    # atributos para el material: posición de reposo de la tela y distancia al borde (dobladillo)
    if 'rest' in me.attributes:
        me.attributes.remove(me.attributes['rest'])
    a = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', X.astype(np.float32).ravel())
    db, _ = distancia_borde(X, E, np.ones(len(X), bool))
    poner_atributo(me, 'borde', np.clip(np.nan_to_num(db, posinf=1), 0, 1))
    poner_atributo(me, 'arruga', np.zeros(len(X)))
    me.materials.clear()
    me.materials.append(material)
    ob.parent = Pe.arm
    vg = ob.vertex_groups.get('flojo') or ob.vertex_groups.new(name='flojo')
    for i, w in enumerate(np.clip(h / max(h.max(), 1e-6), 0, 1)):
        vg.add([i], float(w), 'REPLACE')
    tx = bpy.data.textures.new(nombre + '_pliegues', 'CLOUDS')
    tx.noise_scale = 0.045
    tx.noise_depth = 2
    dp = ob.modifiers.new('pliegues', 'DISPLACE')
    dp.texture = tx
    dp.texture_coords = 'LOCAL'
    dp.strength = 0.0035
    dp.mid_level = 0.5
    dp.vertex_group = 'flojo'
    sb = ob.modifiers.new('suave', 'SUBSURF')
    sb.levels = 1
    sb.render_levels = 1
    so = ob.modifiers.new('grosor', 'SOLIDIFY')
    so.thickness = grosor
    so.offset = 0.0
    so.use_rim = True
    so.use_even_offset = False           # «even» dispara picos en los pliegues cerrados (ingle al sentarse)
    so.use_quality_normals = True
    so.thickness_clamp = 0.5
    m = ob.modifiers.new('Armature', 'ARMATURE')
    m.object = Pe.arm
    m.use_deform_preserve_volume = True
    ob.modifiers.move(3, 1)                                   # pliegues (en reposo), Armature, suave, grosor
    return ob, keep, X


def ropa(Pe):
    P = Pe.P
    x, y, z = P.T
    Zr = zonas_ropa(Pe)
    Pe.Zr = Zr
    t, HEM, zc = Zr['t_brazo'], Zr['HEM'], Zr['zc']
    # camiseta: 7 mm, más holgada en la tripa y la espalda baja, mangas que se abren hacia el borde
    hc = 0.007 + 0.016 * _ss(1.28, 1.00, z) + 0.010 * _ss(-0.05, -0.12, y) * _ss(1.15, 1.30, z) * (1 - _ss(1.40, 1.46, z))
    hc = np.where(Zr['en_brazo'], 0.005 + 0.010 * np.clip(t, 0, 0.42) / 0.42, hc)
    hc = hc - 0.002 * _ss(1.38, 1.46, z)                  # pegada en los hombros
    arm = Pe.arm

    def bordes_cam(X, nb, keep):
        Pk = P[keep]
        X = X.copy()
        bajo = nb & (Pk[:, 2] < HEM + 0.03)
        X[bajo, 2] = HEM - 0.006
        for s, sx in (('L', 1), ('R', -1)):
            S = np.array(arm.data.bones[f'upperarm01.{s}'].head_local)
            Ec = np.array(arm.data.bones[f'lowerarm01.{s}'].head_local)
            a = (Ec - S) / np.linalg.norm(Ec - S)
            man = nb & Zr['en_brazo'][keep] & (sx * Pk[:, 0] > 0) & (t[keep] > 0.3)
            pl = S + a * 0.42 * np.linalg.norm(Ec - S) + a * 0.004
            X[man] -= np.outer((X[man] - pl) @ a, a)
        return X
    Pe.objs['camiseta'], kc, _ = prenda(Pe, 'camiseta', Zr['camiseta'], hc, bordes_cam, mat_tela('punto_blanco', srgb('#e2e0db'), 0.93, 950, 0.7))
    # pantalón negro ajustado (chándal estrecho): 0,8 cm en la cadera, 1,4 cm en la rodilla, ceñido en el tobillo
    hp = 0.008 + 0.006 * _ss(0.95, 0.75, z) - 0.004 * _ss(0.25, 0.12, z)

    def bordes_pan(X, nb, keep):
        Pk = P[keep]
        X = X.copy()
        X[nb & (Pk[:, 2] > 0.95), 2] = 1.005 + 0.004
        X[nb & (Pk[:, 2] < 0.2), 2] = 0.096
        return X
    Pe.objs['pantalon'], kp, _ = prenda(Pe, 'pantalon', Zr['pantalon'], hp, bordes_pan, mat_tela('negro', srgb('#16171b'), 0.88, 800, 0.45), 0.0018)
    # calcetines blancos: el pie y el tobillo hasta debajo del pantalón
    pie = sum(Pe.Wd.get(f'foot.{s_}', 0) for s_ in 'LR')
    zcal = (z < 0.135) & ((pie > 0.2) | (z < 0.06))

    def bordes_cal(X, nb, keep):
        X = X.copy()
        X[nb & (P[keep][:, 2] > 0.09), 2] = 0.128
        return X
    Pe.objs['calcetines'], _, _ = prenda(Pe, 'calcetines', zcal, np.full(len(P), 0.0022), bordes_cal,
                                         mat_tela('calcetin', srgb('#e6e6e3'), 0.96, 1500, 0.8), 0.0016)
    Zr['calcetines'] = zcal
    # la piel tapada del todo no se renderiza (ahorra tiempo y evita que asome)
    E = aristas(Pe.cuerpo.data)
    tapa = np.zeros(len(P), bool)
    for zona in (Zr['camiseta'], Zr['pantalon'], zcal):
        d, _ = distancia_borde(P, E, zona)
        tapa |= zona & (d > 0.03)
    vg = Pe.cuerpo.vertex_groups.new(name='piel_visible')
    vis = np.nonzero(~tapa)[0]
    vg.add(vis.tolist(), 1.0, 'REPLACE')
    mk = Pe.cuerpo.modifiers.new('tapada', 'MASK')
    mk.vertex_group = 'piel_visible'
    Pe.cuerpo.modifiers.move(len(Pe.cuerpo.modifiers) - 1, 0)


# ------------------------------------------------------------------ uñas
def unas(Pe):
    """Máscara 'una' (0–1): la placa de la uña en la falange distal de cada dedo (manos y pies no: los pies, lisos)."""
    body, arm = Pe.cuerpo, Pe.arm
    P = Pe.P
    me = body.data
    Nn = np.array([v.normal[:] for v in me.vertices])
    W = Pe.Wd
    out = np.zeros(len(P))
    for s in 'LR':
        b = arm.data.bones
        wr = np.array(b[f'wrist.{s}'].head_local)
        k2 = np.array(b[f'finger2-1.{s}'].head_local)
        k5 = np.array(b[f'finger5-1.{s}'].head_local)
        n = np.cross(k2 - wr, k5 - wr)
        n /= np.linalg.norm(n)
        th = np.array(b[f'finger1-3.{s}'].tail_local)
        if np.dot(th - wr, n) < 0:              # la normal n apunta a la palma (donde está el pulgar)
            n = -n
        dors = -n
        for i in range(1, 6):
            bn = b[f'finger{i}-3.{s}']
            h, t = np.array(bn.head_local), np.array(bn.tail_local)
            d = (t - h) / np.linalg.norm(t - h)
            L = np.linalg.norm(t - h)
            w = W.get(f'finger{i}-3.{s}', 0)
            if i == 1:
                # el pulgar está girado ≈ 90°: su dorso mira hacia fuera de la palma y hacia el índice
                lado = np.cross(d, dors)
                lado *= np.sign(np.dot(k2 - th, lado)) or 1
                dd = dors * 0.45 - lado * 0.89
            else:
                dd = dors
            dd = dd - d * np.dot(dd, d)
            dd /= np.linalg.norm(dd)
            u = (P - h) @ d / L
            c = Nn @ dd
            m = _ss(0.25, 0.42, u) * _ss(0.45, 0.7, c) * _ss(0.3, 0.6, w) * (1 - _ss(1.25, 1.45, u))
            out = np.maximum(out, m)
    return out


# ------------------------------------------------------------------ respiración (shape key en el pecho y la tripa)
def _resp_campo(X, Nn):
    """Desplazamiento de la respiración en reposo: el pecho sube y se abre, la tripa sale un poco (máx. ≈ 6 mm)."""
    x, y, z = X.T
    pecho = np.exp(-((z - 1.30) / 0.10) ** 2 - (x / 0.16) ** 2) * _ss(0.02, -0.06, y)
    tripa = np.exp(-((z - 1.08) / 0.09) ** 2 - (x / 0.14) ** 2) * _ss(0.02, -0.06, y)
    lados = np.exp(-((z - 1.22) / 0.12) ** 2) * _ss(0.10, 0.16, np.abs(x)) * (1 - _ss(0.20, 0.24, np.abs(x)))
    k = 0.006 * pecho + 0.004 * tripa + 0.002 * lados
    return Nn * k[:, None]


def shape_respiracion(ob, X=None):
    me = ob.data
    if me.shape_keys is None:
        ob.shape_key_add(name='Basis')
    k = ob.shape_key_add(name='respiracion', from_mix=False)
    P = np.array([v.co[:] for v in me.vertices]) if X is None else X
    Nn = np.array([v.normal[:] for v in me.vertices])
    Q = np.array([v.co[:] for v in me.vertices]) + _resp_campo(P, Nn)
    k.data.foreach_set('co', Q.astype(np.float32).ravel())
    k.value = 0.0
    return k


# ------------------------------------------------------------------ asentar la ropa con simulación de tela (poses quietas)
def asentar_ropa(Pe, colisiones=(), frames=36, prendas=('camiseta', 'pantalon')):
    """Simula la camiseta y el pantalón ya posados (gravedad, choque con el cuerpo, el colchón y la almohada) y los deja
    quietos en el resultado (malla fija, sin esqueleto): arrugas de verdad donde la tela toca el cuerpo y la cama.
    Llamar DESPUÉS de posar(); para otra pose, construir otra vez la persona. `colisiones`: objetos (colchón, almohada…)."""
    sc = bpy.context.scene
    body = Pe.cuerpo
    # cuerpo de choque: la piel entera (sin la máscara) a media densidad, con el mismo esqueleto
    prox_me = body.data.copy()
    prox = bpy.data.objects.new(body.name + '_choque', prox_me)
    sc.collection.objects.link(prox)
    if prox_me.shape_keys:
        prox.shape_key_clear()
    bm = bmesh.new()
    bm.from_mesh(prox_me)
    bmesh.ops.unsubdivide(bm, verts=bm.verts[:], iterations=2)
    bm.to_mesh(prox_me)
    bm.free()
    for vg in body.vertex_groups:
        prox.vertex_groups.new(name=vg.name)
    prox.parent = Pe.arm
    am = prox.modifiers.new('Armature', 'ARMATURE')
    am.object = Pe.arm
    am.use_deform_preserve_volume = True
    prox.hide_render = True
    col = prox.modifiers.new('choque', 'COLLISION')
    prox.collision.thickness_outer = 0.004
    prox.collision.cloth_friction = 8
    for o in colisiones:
        for c in [o] + list(o.children_recursive):
            if c.type == 'MESH' and not any(m.type == 'COLLISION' for m in c.modifiers):
                c.modifiers.new('choque', 'COLLISION')
                c.collision.thickness_outer = 0.003
                c.collision.cloth_friction = 10
    sims = []
    for n in prendas:
        ob = Pe.objs.get(n)
        if ob is None:
            continue
        cl = ob.modifiers.new('tela', 'CLOTH')
        i_arm = [m.name for m in ob.modifiers].index('Armature')
        while [m.name for m in ob.modifiers].index('tela') > i_arm + 1:
            with bpy.context.temp_override(object=ob):
                bpy.ops.object.modifier_move_up(modifier='tela')
        st = cl.settings
        st.quality = 6
        st.mass = 0.15
        st.tension_stiffness = 12
        st.compression_stiffness = 12
        st.shear_stiffness = 4
        st.bending_stiffness = 0.08
        st.air_damping = 1.5
        st.tension_damping = 5
        st.use_pressure = False
        cs = cl.collision_settings
        cs.use_collision = True
        cs.distance_min = 0.0025
        cs.collision_quality = 3
        cs.use_self_collision = False
        cl.point_cache.frame_start = 1
        cl.point_cache.frame_end = frames
        sims.append(ob)
    sc.frame_start, sc.frame_end = 1, frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in sims:
        # congelar: el resultado de la tela (antes de suavizar y dar grosor) como malla fija en el mundo
        for m in ob.modifiers:
            if m.type in ('SUBSURF', 'SOLIDIFY'):
                m.show_viewport = False
        dg.update()
        e = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
        C = np.array([v.co[:] for v in me.vertices])
        # sin la tela (solo el esqueleto), para descartar los puntos que se escapan
        ob.modifiers['tela'].show_viewport = False
        dg.update()
        e2 = ob.evaluated_get(dg)
        m2 = e2.to_mesh()
        A0 = np.array([v.co[:] for v in m2.vertices])
        e2.to_mesh_clear()
        if len(A0) == len(C):
            d = np.linalg.norm(C - A0, axis=1)
            Ed = aristas(me)
            Ad, dg_ = _vecinos(len(C), Ed)
            # mezcla suave hacia la versión del esqueleto donde la tela se escapó (sin costuras ni «bolsillos»)
            w = _ss(0.02, 0.045, d)
            Dinv = 1.0 / np.maximum(dg_, 1)
            for _ in range(8):
                w = np.maximum(w, 0.85 * (Ad @ w) * Dinv)
            C = C * (1 - w[:, None]) + A0 * w[:, None]
            mal = w > 0.05
            C = taubin(C, Ad, dg_, ~mal, it=6)
            me.vertices.foreach_set('co', C.astype(np.float32).ravel())
            print('tela', ob.name, 'puntos repuestos', int(mal.sum()), 'de', len(C))
        me.transform(ob.matrix_world)
        nuevo = bpy.data.objects.new(ob.name, me)
        sc.collection.objects.link(nuevo)
        for m in ob.modifiers:
            if m.type == 'SUBSURF':
                s2 = nuevo.modifiers.new('suave', 'SUBSURF')
                s2.levels = s2.render_levels = 1
            if m.type == 'SOLIDIFY':
                s3 = nuevo.modifiers.new('grosor', 'SOLIDIFY')
                s3.thickness, s3.offset, s3.use_rim, s3.use_even_offset = m.thickness, m.offset, True, False
                s3.use_quality_normals = True
                s3.thickness_clamp = 0.5
        nombre = ob.name
        bpy.data.objects.remove(ob)
        nuevo.name = nombre
        Pe.objs[nombre] = nuevo
    bpy.data.objects.remove(prox)
    sc.frame_set(frames)
    return sims


# ------------------------------------------------------------------ la persona
class Persona:
    def __init__(self):
        self.arm = None
        self.cuerpo = None
        self.objs = {}

    def ojos(self, cerrados=True):
        k = self.cuerpo.data.shape_keys.key_blocks['ojos_cerrados']
        k.value = 1.0 if cerrados else 0.0
        for n, o in self.objs.items():
            if n.startswith('pestanas'):
                o.hide_render = o.hide_viewport = (n.endswith('abiertas') == cerrados)

    def respirar(self, v):
        """0 = espirado, 1 = inspirado (animar con un seno de ≈ 4 s en los planos de dormir)."""
        for o in [self.cuerpo, self.objs.get('camiseta')]:
            if o is not None and o.data.shape_keys and 'respiracion' in o.data.shape_keys.key_blocks:
                o.data.shape_keys.key_blocks['respiracion'].value = v

    def todos(self):
        return [self.arm, self.cuerpo] + list(self.objs.values())


def construir_persona(nombre='persona', pelo=True, ropa=True, n_pelo=70000, subdiv=2):
    P_ = Persona()
    arm, body = mh_blender.importar('hombre', nombre)
    P_.arm, P_.cuerpo = arm, body
    Wn = subdividir(body, subdiv)
    Z, P = zonas(body, Wn)
    for k_, v_ in Z.items():
        poner_atributo(body.data, k_, v_)
    P_.Z, P_.P, P_.W = Z, P, Wn
    body.data.materials.append(mat_piel())
    shape_ojos(body, Wn)
    P_.objs.update({f'ojo.{o.name[-1]}': o for o in globos(arm, nombre)})
    F = triangulos(body)
    P_.F = F
    P_.bordes = {(s_, a_): borde_parpado(body, F, P, s_, a_) for s_ in ('L', 'R') for a_ in (True, False)}
    P_.objs['pestanas_cerradas'] = pestanas(P_, True)
    P_.objs['pestanas_abiertas'] = pestanas(P_, False)
    P_.ojos(True)
    P_.Wd = pesos_densos(body)
    poner_atributo(body.data, 'una', unas(P_))
    shape_respiracion(body)
    if ropa:
        globals()['ropa'](P_)
        cam = P_.objs['camiseta']
        Xc = np.zeros(len(cam.data.vertices) * 3, np.float32)
        cam.data.attributes['rest'].data.foreach_get('vector', Xc)
        shape_respiracion(cam, Xc.reshape(-1, 3))
    if pelo:
        P_.objs['pelo'] = pelo_cabeza(body, arm, Z, P, F, n_pelo)
        nz = np.array([v.normal[2] for v in body.data.vertices])
        def bp(r):
            ax_, z_ = np.abs(r[:, 0]), r[:, 2]
            big = _ss(1.609, 1.614, z_) * (1 - _ss(1.624, 1.631, z_)) * (1 - _ss(0.024, 0.033, ax_))
            per = _ss(1.527, 1.536, z_) * (1 - _ss(1.584, 1.590, z_)) * (1 - _ss(0.017, 0.026, ax_))
            return np.maximum(big, per)
        P_.objs['barba'] = pelos_cortos(
            'barba', body, arm, P, F, Z['barba'] * (1 - 0.7 * _ss(-0.2, -0.7, nz)) * (0.06 + 0.94 * bp(P)), 12000,
            lambda r: 0.0007 + 0.0032 * bp(r), 0.45,
            lambda r: np.stack([np.sign(r[:, 0]) * 0.2, np.zeros(len(r)), -np.ones(len(r))], 1), 0.000026,
            mat_pelo('barba', 0.98, 0.15, 0.33), seed=11, puntos=3)
        def dir_ceja(r):
            u = np.clip((np.abs(r[:, 0]) - 0.011) / 0.052, 0, 1)
            return np.stack([np.sign(r[:, 0]) * (0.3 + u), np.zeros(len(r)), 1.1 * (1 - u) ** 2 - 0.25 * u], 1)
        P_.objs['cejas'] = pelos_cortos(
            'cejas', body, arm, P, F, Z['ceja'], 4600, lambda r: np.full(len(r), 0.0062), 0.16, dir_ceja, 0.000048,
            mat_pelo('cejas', 0.99, 0.15, 0.36), seed=13, puntos=5, rizo=0.30)
    return P_



# ------------------------------------------------------------------ la mano derecha suelta (plano H)
def mano_derecha(nombre='mano', pose='apretar', k=1.0):
    """Mano y antebrazo derechos sueltos, con su esqueleto (para doblar dedos) y la misma piel y uñas.
    → objeto Persona con .arm (mover/girar ESTE objeto para colocar la mano) y .cuerpo (solo antebrazo y mano).
    La pose: la palma hacia abajo (−Z del mundo con el armature sin girar), dedos hacia +Y; `k` de 0 a 1 = de apoyada a
    apretando (los dedos se doblan y la palma empuja). El centro de la palma queda en el origen del armature."""
    import poses
    Pe = construir_persona(nombre, pelo=False, ropa=False)
    body, arm = Pe.cuerpo, Pe.arm
    W = Pe.Wd
    g = lambda *bs: sum(W.get(b, 0) for b in bs)
    mano = g('lowerarm01.R', 'lowerarm02.R', 'wrist.R', *[f'metacarpal{i}.R' for i in range(1, 5)],
             *[f'finger{i}-{j}.R' for i in range(1, 6) for j in (1, 2, 3)])
    # cortar a media altura del antebrazo
    e = np.array(arm.data.bones['lowerarm01.R'].head_local)
    w_ = np.array(arm.data.bones['wrist.R'].head_local)
    a = (w_ - e) / np.linalg.norm(w_ - e)
    u = (Pe.P - e) @ a / np.linalg.norm(w_ - e)
    vis = (mano > 0.5) & (u > 0.25)
    for m in list(body.modifiers):
        if m.type == 'MASK':
            body.modifiers.remove(m)
    vg = body.vertex_groups.new(name='mano_visible')
    vg.add(np.nonzero(vis)[0].tolist(), 1.0, 'REPLACE')
    mk = body.modifiers.new('mano', 'MASK')
    mk.vertex_group = 'mano_visible'
    body.modifiers.move(len(body.modifiers) - 1, 0)
    for n_, o in list(Pe.objs.items()):
        bpy.data.objects.remove(o)
    Pe.objs = {}
    Pe.k = k
    posar_mano(Pe, k)
    return Pe


def posar_mano(Pe, k=1.0):
    """Palma abajo y dedos hacia +Y; k = 0 apoyada (dedos casi rectos), 1 apretando (dedos doblados, muñeca extendida)."""
    import poses
    arm = Pe.arm
    K = poses.Cuerpo(arm)
    K.reset()
    # antebrazo horizontal hacia delante (−Y del cuerpo de pie), la palma hacia abajo
    K.apuntar('upperarm01.R', 'lowerarm01.R', (-0.25, 0.0, -1.0))
    K.apuntar('lowerarm01.R', 'wrist.R', (0.0, -1.0, -0.12))
    # girar el antebrazo hasta que la palma mire hacia abajo
    b = arm.data.bones
    for _ in range(2):
        wr, k2, k5 = K.H('wrist.R'), K.H('finger2-1.R'), K.H('finger5-1.R')
        n = (k2 - wr).cross(k5 - wr).normalized()
        th = K.T('finger1-3.R')
        if n.dot(th - wr) < 0:
            n = -n
        ax = (K.H('wrist.R') - K.H('lowerarm01.R')).normalized()
        nn = (n - ax * n.dot(ax)).normalized()
        tgt = Vector((0, 0, -1))
        tgt = (tgt - ax * tgt.dot(ax)).normalized()
        ang = math.degrees(math.atan2(ax.dot(nn.cross(tgt)), nn.dot(tgt)))
        K.girar('lowerarm01.R', ax, ang)
    K.girar('wrist.R', (1, 0, 0), -12 * k)                # muñeca un poco extendida al apretar
    dedos_mano(K, 'R', 0.12 + 0.45 * k, abrir=1.0 - 0.4 * k)
    K.aplicar()
    # colocar: el centro de la palma en el origen del armature, los dedos hacia +Y del mundo
    bpy.context.view_layer.update()
    c = (K.H('wrist.R') + K.H('finger3-1.R')) * 0.5
    f = (K.H('finger3-1.R') - K.H('wrist.R'))
    yaw = math.atan2(f.x, -f.y)
    M = Matrix.Rotation(math.pi + yaw, 4, 'Z') @ Matrix.Translation(-c)
    # el armature lleva dentro el giro: con su objeto en el origen, palma en (0, 0, 0)
    arm.matrix_world = M
    Pe.palma = M
    bpy.context.view_layer.update()


def dedos_mano(K, s, k, abrir=0.0):
    """Flexión de los dedos hacia la palma (eje: el de la mano, perpendicular al dedo y a la normal de la palma);
    `abrir` separa los dedos (0 juntos, 1 abiertos ≈ 6–10°)."""
    wr, k2, k5 = K.H(f'wrist.{s}'), K.H(f'finger2-1.{s}'), K.H(f'finger5-1.{s}')
    n = (k2 - wr).cross(k5 - wr).normalized()
    th = K.T(f'finger1-3.{s}')
    if n.dot(th - wr) < 0:
        n = -n                                  # n → palma
    if abrir:
        lado = (k2 - k5).normalized()           # hacia el índice
        for i, ang in ((2, 7), (4, -4), (5, -10)):
            bn = f'finger{i}-1.{s}'
            d = (K.T(bn) - K.H(bn)).normalized()
            ax = d.cross(lado).normalized()
            K.girar(bn, ax, ang * abrir)
    for i in range(2, 6):
        for j, ang in ((1, 22), (2, 30), (3, 18)):
            bn = f'finger{i}-{j}.{s}'
            d = (K.T(bn) - K.H(bn)).normalized()
            ax = d.cross(n).normalized()       # girar d hacia n
            K.girar(bn, ax, ang * k)
    for j, ang in ((2, 12), (3, 15)):
        bn = f'finger1-{j}.{s}'
        d = (K.T(bn) - K.H(bn)).normalized()
        ax = d.cross(n).normalized()
        K.girar(bn, ax, ang * k)


def posar(nombre, t=1.0, P=None, **kw):
    """Las poses de CONTRATO.md (las hace poses.py): boca_arriba, de_lado, girar, cuello_doblado_alta, cuello_hundido,
    incorporarse_nuca. t de 0 a 1 en las animadas. Devuelve lo resuelto (ángulo del cuello, hundimientos…)."""
    import poses
    return poses.posar(nombre, t, P, **kw)
