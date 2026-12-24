"""Cuerpo de MakeHuman (CC0) en Blender, con su esqueleto y sus pesos: el mismo horneado que el kit de realismo
(`bomberados/plantillas/realismo/bake_mh.py`: mismos targets, misma altura, los mismos 74 huesos con dedos y los mismos
nombres de hueso de MakeHuman), pero como malla de Blender sin cortar por las costuras de UV (cuadriláteros: admite
subdivisión) y con todos los pesos (normalizados), no solo 4 por vértice.

    import sys; sys.path.insert(0, 'projects/almohada/blender/persona')
    import mh_blender
    arm, cuerpo = mh_blender.importar('hombre')            # → (objeto armature, objeto malla)
    extra = mh_blender.ayudantes(cuerpo, arm)              # ojos y pestañas de MakeHuman (opcional)

Ejes (CONTRATO.md): metros, Z arriba, la persona de pie con los pies en z = 0, centrada en x = 0 y mirando a −Y (el frente
de Blender). La pose de reposo es la de MakeHuman (brazos en A). Huesos: root, spine05…spine01, neck01…neck03, head,
clavicle/shoulder01/upperarm01-02/lowerarm01-02/wrist/metacarpal1-4/finger1-5 (-1..-3), pelvis/upperleg01-02/lowerleg01-02/
foot, con sufijo .L/.R (L = izquierda de la persona = +X). El roll de cada hueso sale del plano de rotación de MakeHuman.
NO cambiar los nombres ni la escala: la máquina de anatomía cuelga de este esqueleto la columna y los músculos.

Atributo entero 'mh_idx' en la malla: índice del vértice en el base.obj de MakeHuman (para usar los pesos de los huesos
de la cara que el kit no guarda, p. ej. los párpados orbicularis03/04 en persona.py).
Hace falta la caché del kit: `python3 bomberados/plantillas/realismo/fetch_assets.py` (o solo la parte de MakeHuman;
`asegurar_cache()` la baja si falta).
"""
import json
import os
import sys

import numpy as np
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
KIT = os.path.join(ROOT, 'bomberados', 'plantillas', 'realismo')
MH = os.path.join(KIT, 'cache', 'mh')
if KIT not in sys.path:
    sys.path.insert(0, KIT)
import bake_mh  # noqa: E402  (KEEP, BODIES, read_obj, read_target)


def asegurar_cache():
    if all(os.path.exists(os.path.join(MH, f)) for f in ('base.obj', 'default.mhskel', 'default_weights.mhw')):
        return
    import fetch_assets as F
    for p in F.MH_FILES:
        F.fetch(F.MH_BASE + p, os.path.join(MH, os.path.basename(p)))


def a_blender(P):
    """MakeHuman (Y arriba, mira a +Z) → Blender (Z arriba, mira a −Y)."""
    P = np.asarray(P, np.float64)
    return np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)


_DATOS = {}


CUERPO_EXTRA = {'hombre': [('universal-male-young-averagemuscle-minweight', 0.55),
                           ('universal-male-young-maxmuscle-averageweight', -0.20)]}


def datos(cuerpo='hombre'):
    """Vértices con la forma del cuerpo, grupos de caras, esqueleto y escala, igual que bake_mh.bake()."""
    if cuerpo in _DATOS:
        return _DATOS[cuerpo]
    asegurar_cache()
    targets, height = bake_mh.BODIES[cuerpo]
    V, VT, groups = bake_mh.read_obj()
    V = V.copy()
    for t, w in targets:
        for i, dx, dy, dz in bake_mh.read_target(t):
            V[i] += w * np.array([dx, dy, dz])
    # Javi: más delgado y menos musculado del cuello para abajo (la cabeza no cambia: las zonas de la cara de persona.py
    # están medidas en ella)
    if CUERPO_EXTRA.get(cuerpo):
        used0 = sorted({v for g in groups if g == 'body' for f in groups[g] for v, _ in f})
        g0, t0 = V[used0, 1].min(), V[used0, 1].max()
        fr = (V[:, 1] - g0) / (t0 - g0)
        u = np.clip((fr - 0.775) / (0.825 - 0.775), 0, 1)
        mask = 1 - u * u * (3 - 2 * u)
        for t, w in CUERPO_EXTRA[cuerpo]:
            for i, dx, dy, dz in bake_mh.read_target(t):
                V[i] += w * mask[i] * np.array([dx, dy, dz])
    # misma normalización que el kit: suelo y altura medidos en las caras del cuerpo + ojos
    used = sorted({v for g in groups if g == 'body' or g in ('helper-l-eye', 'helper-r-eye') for f in groups[g] for v, _ in f})
    ground, top = V[used, 1].min(), V[used, 1].max()
    s = height / (top - ground)
    Vb = a_blender((V - [0, ground, 0]) * s)
    skel = json.load(open(os.path.join(MH, 'default.mhskel')))
    J = {k: a_blender((V[v].mean(0) - [0, ground, 0]) * s) for k, v in skel['joints'].items()}
    d = dict(V=Vb, VT=VT, groups=groups, skel=skel, J=J, escala=s, altura=height)
    _DATOS[cuerpo] = d
    return d


def orden_huesos(skel):
    allb = skel['bones']
    order, seen = [], set()

    def add(b):
        if b in seen:
            return
        p = allb[b]['parent']
        if p:
            add(p)
        seen.add(b)
        order.append(b)
    for b in allb:
        if b in bake_mh.KEEP:
            add(b)
    return order


def conservado(skel, b):
    allb = skel['bones']
    while b not in bake_mh.KEEP:
        b = allb[b]['parent']
    return b


def pesos_mh():
    """Pesos de MakeHuman tal cual (todos los huesos, también los de la cara): {hueso: [(vértice, peso)]}."""
    asegurar_cache()
    if 'pesos' not in _DATOS:
        _DATOS['pesos'] = json.load(open(os.path.join(MH, 'default_weights.mhw')))['weights']
    return _DATOS['pesos']


def _malla(nombre, V, VT, faces, keep_idx):
    """faces: lista de [(v, vt)…] con índices del base.obj; keep_idx: índices de vértice que entran (ordenados)."""
    remap = {v: i for i, v in enumerate(keep_idx)}
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(V[v]) for v in keep_idx], [], [[remap[v] for v, _ in f] for f in faces])
    uv = me.uv_layers.new(name='UVMap')
    k = 0
    for f in faces:
        for _, t in f:
            uv.data[k].uv = VT[t]
            k += 1
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    at = me.attributes.new('mh_idx', 'INT', 'POINT')
    at.data.foreach_set('value', np.array(keep_idx, np.int32))
    me.validate()
    me.update()
    return bpy.data.objects.new(nombre, me)


def _plano(skel, J, b):
    pl = skel['planes'].get(skel['bones'][b]['rotation_plane'])
    if not pl:
        return None
    p0, p1, p2 = (Vector(J[j]) for j in pl)
    n = (p1 - p0).cross(p2 - p1)
    return n.normalized() if n.length > 1e-9 else None


def importar(cuerpo='hombre', nombre='persona', coleccion=None):
    """Crea el armature y la malla del cuerpo (pesos en grupos de vértices con el nombre de cada hueso).
    Devuelve (arm, malla). La malla es hija del armature con un modificador Armature."""
    d = datos(cuerpo)
    skel, J = d['skel'], d['J']
    col = coleccion or bpy.context.scene.collection
    order = orden_huesos(skel)
    allb = skel['bones']

    arm_data = bpy.data.armatures.new(nombre + '_esqueleto')
    arm = bpy.data.objects.new(nombre + '_esqueleto', arm_data)
    col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    for o in bpy.context.selected_objects:
        o.select_set(False)
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for b in order:
        e = arm_data.edit_bones.new(b)
        e.head = Vector(J[allb[b]['head']])
        e.tail = Vector(J[allb[b]['tail']])
        if (e.tail - e.head).length < 1e-4:
            e.tail = e.head + Vector((0, 0, 0.01))
        n = _plano(skel, J, b)
        if n is not None:
            e.align_roll(n)
        p = allb[b]['parent']
        if p:
            e.parent = eb[p]
        eb[b] = e
    bpy.ops.object.mode_set(mode='OBJECT')
    arm_data.display_type = 'STICK'

    faces = d['groups']['body']
    keep = sorted({v for f in faces for v, _ in f})
    body = _malla(nombre, d['V'], d['VT'], faces, keep)
    col.objects.link(body)
    remap = {v: i for i, v in enumerate(keep)}
    # pesos: cada hueso suelto (cara, dedos de los pies…) se suma a su antepasado conservado, y se normaliza
    W = {}
    for b, lst in pesos_mh().items():
        k = conservado(skel, b)
        for v, w in lst:
            if v in remap:
                W.setdefault(remap[v], {}).setdefault(k, 0.0)
                W[remap[v]][k] += w
    vg = {b: body.vertex_groups.new(name=b) for b in order}
    for i in range(len(keep)):
        ws = W.get(i) or {'head': 1.0}
        tot = sum(ws.values()) or 1.0
        for b, w in ws.items():
            if w > 1e-5:
                vg[b].add([i], w / tot, 'REPLACE')
    body.parent = arm
    m = body.modifiers.new('Armature', 'ARMATURE')
    m.object = arm
    m.use_deform_preserve_volume = True
    body['cuerpo'] = cuerpo
    body['escala_mh'] = d['escala']
    return arm, body


def ayudantes(body, arm, que=('helper-l-eye', 'helper-r-eye', 'helper-l-eyelashes-1', 'helper-l-eyelashes-2',
                              'helper-r-eyelashes-1', 'helper-r-eyelashes-2')):
    """Mallas ayudantes de MakeHuman (ojos, pestañas) en su sitio, pesadas a la cabeza. → {grupo: objeto}."""
    d = datos(body.get('cuerpo', 'hombre'))
    out = {}
    for g in que:
        faces = d['groups'].get(g)
        if not faces:
            continue
        keep = sorted({v for f in faces for v, _ in f})
        o = _malla(body.name + '_' + g.replace('helper-', ''), d['V'], d['VT'], faces, keep)
        for c in body.users_collection:
            c.objects.link(o)
        o.parent = arm
        o.parent_type = 'BONE'
        o.parent_bone = 'head'
        hb = arm.data.bones['head']
        o.matrix_parent_inverse = (arm.matrix_world @ hb.matrix_local @ __import__('mathutils').Matrix.Translation(
            (0, hb.length, 0))).inverted()
        out[g] = o
    return out


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    arm, body = importar('hombre')
    print('huesos', len(arm.data.bones), 'vértices', len(body.data.vertices), 'caras', len(body.data.polygons))
    zs = [v.co.z for v in body.data.vertices]
    print('altura', round(max(zs) - min(zs), 3), 'suelo', round(min(zs), 4))
    print('cabeza', tuple(round(x, 3) for x in arm.data.bones['head'].head_local))
