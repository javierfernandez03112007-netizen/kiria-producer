"""Mano derecha para los planos H e I.

obtener_mano() usa `mano_derecha()` de ../persona/persona.py (rama alm-persona) si ya existe; si no, una mano
provisional sacada del cuerpo de MakeHuman (CC0) con `mh_blender.importar('hombre')` (el mismo cuerpo que usa la persona).

La mano que devuelve queda en un marco propio para colocarla fácil:
  origen = centro de la palma (en su superficie), −Z local = hacia donde mira la palma, +Y local = hacia los dedos,
  +X local = hacia el meñique (mano derecha con la palma hacia abajo y los dedos hacia +Y: el pulgar queda en −X).
colocar(ob, pos, yaw) la pone con la palma hacia abajo apoyada en `pos`, con los dedos girados `yaw` radianes desde +Y.
"""
import math
import os
import sys

import numpy as np
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))

HUESOS_MANO = ['wrist.R'] + [f'metacarpal{i}.R' for i in range(1, 5)] + \
    [f'finger{i}-{j}.R' for i in range(1, 6) for j in range(1, 4)]


def mat_piel():
    m = bpy.data.materials.get('piel_mano')
    if m:
        return m
    m = bpy.data.materials.new('piel_mano')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.47, 0.31, 0.22, 1)
    b.inputs['Roughness'].default_value = 0.5
    b.inputs['Subsurface Weight'].default_value = 0.2
    b.inputs['Subsurface Radius'].default_value = (0.012, 0.005, 0.003)
    b.inputs['Subsurface Scale'].default_value = 0.4
    b.inputs['Specular IOR Level'].default_value = 0.45
    # poros y arrugas finas de la piel
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 900; nz.inputs['Detail'].default_value = 4
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.15; bu.inputs['Distance'].default_value = 0.0004
    nt.links.new(nz.outputs['Fac'], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal'])
    return m


def _rot(arm, n, eje, ang):
    """Gira el hueso n (y sus hijos) alrededor de un eje del espacio del esqueleto que pasa por su cabeza."""
    pb = arm.pose.bones[n]
    h = pb.head.copy()
    R = Matrix.Translation(h) @ Matrix.Rotation(ang, 4, Vector(eje).normalized()) @ Matrix.Translation(-h)
    pb.matrix = R @ pb.matrix
    bpy.context.view_layer.update()


def _ang(a, b, eje):
    """Ángulo con signo de a a b alrededor de eje (vectores numpy)."""
    a = a - eje * (a @ eje); b = b - eje * (b @ eje)
    return math.atan2(np.cross(a, b) @ eje, a @ b)


def _posar(arm, extension=35.0, juntar=0.75, flex=10.0):
    """Mano para apretar con la palma: dedos juntos, pulgar pegado al índice, falanges algo dobladas y la muñeca
    doblada hacia atrás `extension` grados (el antebrazo sube con la palma plana)."""
    H = lambda n: np.array(arm.pose.bones[n].head)
    T = lambda n: np.array(arm.pose.bones[n].tail)
    un = lambda v: v / np.linalg.norm(v)
    mu = H('wrist.R')
    fw = un(np.mean([H(f'finger{i}-1.R') for i in (2, 3, 4, 5)], 0) - mu)
    lado = H('finger2-1.R') - H('finger5-1.R'); lado = un(lado - fw * (lado @ fw))
    palma = un(np.cross(lado, fw))           # normal hacia fuera de la palma (mano derecha)
    # dedos 2–5 hacia la dirección del corazón
    d3 = un(T('finger3-3.R') - H('finger3-1.R'))
    for i in (2, 4, 5):
        di = un(T(f'finger{i}-3.R') - H(f'finger{i}-1.R'))
        _rot(arm, f'finger{i}-1.R', palma, juntar * _ang(di, d3, palma))
    # pulgar: su punta junto al lado del índice, en el plano de la palma
    obj = H('finger2-2.R') + lado * 0.016 + palma * 0.006
    d1 = un(T('finger1-3.R') - H('finger1-1.R')); d1o = un(obj - H('finger1-1.R'))
    eje = np.cross(d1, d1o)
    if np.linalg.norm(eje) > 1e-6:
        _rot(arm, 'finger1-1.R', eje, 0.8 * math.acos(np.clip(d1 @ d1o, -1, 1)))
    # falanges algo dobladas hacia la palma
    for i in range(1, 6):
        for j in (1, 2, 3):
            n = f'finger{i}-{j}.R'
            d = un(T(n) - H(n))
            e = np.cross(d, palma)
            if np.linalg.norm(e) > 1e-6:
                _rot(arm, n, e, math.radians(flex * (0.4 if (j == 1 or i == 1) else 1.0)))
    # muñeca hacia atrás (hacia el dorso)
    e = np.cross(fw, -palma)
    _rot(arm, 'wrist.R', e, math.radians(extension))


def mano_provisional(nombre='mano', flex=10.0, extension=None):
    sys.path.insert(0, os.path.join(HERE, '_ext'))
    if not os.path.exists(os.path.join(HERE, '_ext', 'mh_blender.py')):
        os.makedirs(os.path.join(HERE, '_ext'), exist_ok=True)
        os.system('git show origin/alm-persona:projects/almohada/blender/persona/mh_blender.py > "%s"' %
                  os.path.join(HERE, '_ext', 'mh_blender.py'))
        p = os.path.join(HERE, '_ext', 'mh_blender.py')
        s = open(p).read().replace("'..', '..', '..', '..'))", "'..', '..', '..', '..', '..'))")
        open(p, 'w').write(s)
    import mh_blender
    arm, cu = mh_blender.importar('hombre')
    _posar(arm, float(os.environ.get('EXTENSION', 35.0)) if extension is None else extension, flex=flex)
    bpy.context.view_layer.update()
    # malla deformada por la pose
    dg = bpy.context.evaluated_depsgraph_get()
    ev = cu.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    V = np.array([v.co[:] for v in me.vertices])
    # peso total en los huesos de la mano (+ antebrazo cerca de la muñeca)
    gi = {g.name: g.index for g in cu.vertex_groups}
    idx = {gi[n] for n in HUESOS_MANO if n in gi}
    ia = {gi[n] for n in ['lowerarm02.R', 'lowerarm01.R'] if n in gi}
    w = np.zeros(len(V)); wa = np.zeros(len(V))
    for v in cu.data.vertices:
        w[v.index] = sum(g.weight for g in v.groups if g.group in idx)
        wa[v.index] = sum(g.weight for g in v.groups if g.group in ia)
    B = arm.data.bones
    M = arm.matrix_world
    P = lambda n: np.array(M @ arm.pose.bones[n].head)
    muneca = P('wrist.R')
    keep = ((w > 0.3) | ((wa > 0.3) & (np.linalg.norm(V - muneca, axis=1) < float(os.environ.get('ANTEBRAZO', 0.27))))) & (V[:, 0] < -0.3)
    # marco de la mano: dedos, normal de la palma
    base_dedos = np.mean([P(f'finger{i}-1.R') for i in (2, 3, 4, 5)], 0)
    fw = base_dedos - muneca; fw /= np.linalg.norm(fw)
    lado = P('finger2-1.R') - P('finger5-1.R'); lado -= fw * (lado @ fw); lado /= np.linalg.norm(lado)
    # mano derecha: con la palma hacia abajo y los dedos hacia +Y, el índice queda hacia −X → lado (meñique→índice) = −X
    nrm = np.cross(fw, -lado)          # local Z (dorso)
    X = -lado; Y = fw; Z = np.cross(X, Y)
    centro = muneca + 0.55 * (base_dedos - muneca)
    # la superficie de la palma: el punto más bajo (hacia −Z local) cerca del centro
    R = np.stack([X, Y, Z], 1)
    L = (V - centro) @ R
    cerca = keep & (np.hypot(L[:, 0], L[:, 1]) < 0.02)
    zpal = L[cerca, 2].min() if cerca.any() else 0.0
    if np.mean(L[cerca, 2]) > 0 and zpal > -0.005:     # por si la palma sale al otro lado
        Z = -Z; X = -X
        R = np.stack([X, Y, Z], 1); L = (V - centro) @ R
        zpal = L[cerca, 2].min()
    L[:, 2] -= zpal
    # malla nueva solo con la mano
    nuevo = -np.ones(len(V), int); nuevo[keep] = np.arange(keep.sum())
    caras = []
    for p in me.polygons:
        vs = list(p.vertices)
        if all(keep[i] for i in vs):
            caras.append([nuevo[i] for i in vs])
    mm = bpy.data.meshes.new(nombre)
    mm.from_pydata(L[keep].tolist(), [], caras)
    mm.update()
    for p in mm.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(nombre, mm)
    bpy.context.scene.collection.objects.link(ob)
    mm.materials.append(mat_piel())
    sd = ob.modifiers.new('sub', 'SUBSURF'); sd.levels = 1; sd.render_levels = 2
    # quitar el cuerpo
    for o in (cu, arm):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.meshes.remove(me)
    return ob


def mano_persona(persona, nombre='mano', k=None):
    """La mano de verdad de alm-persona (mano_derecha(), con su piel y uñas), horneada a una malla fija en el marco de
    este módulo: origen en el centro de la palma, palma hacia −Z, dedos hacia +Y."""
    k = float(os.environ.get('MANO_K', 0.35)) if k is None else k
    Pe = persona.mano_derecha(nombre + '_pe', k=k)
    # el antebrazo entero (desde el codo), para que su corte quede siempre fuera del cuadro, por arriba
    try:
        W = Pe.Wd; arm = Pe.arm
        g = lambda *bs: sum(W.get(b, 0) for b in bs)
        mano = g('lowerarm01.R', 'lowerarm02.R', 'wrist.R', *[f'metacarpal{i}.R' for i in range(1, 5)],
                 *[f'finger{i}-{j}.R' for i in range(1, 6) for j in (1, 2, 3)])
        e = np.array(arm.data.bones['lowerarm01.R'].head_local)
        w_ = np.array(arm.data.bones['wrist.R'].head_local)
        a = (w_ - e) / np.linalg.norm(w_ - e)
        u = (Pe.P - e) @ a / np.linalg.norm(w_ - e)
        vis = (mano > 0.5) & (u > float(os.environ.get('MANO_DESDE', 0.04)))
        vg = Pe.cuerpo.vertex_groups['mano_visible']
        vg.remove(list(range(len(Pe.P))))
        vg.add(np.nonzero(vis)[0].tolist(), 1.0, 'REPLACE')
    except Exception as e_:      # noqa
        print('antebrazo largo: no se pudo, queda el corto:', e_)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    cu = Pe.cuerpo
    me = bpy.data.meshes.new_from_object(cu.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    Mw = np.array(cu.matrix_world)
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    V = V @ Mw[:3, :3].T + Mw[:3, 3]
    # la palma: el punto más bajo cerca del centro (persona deja el centro de la palma en el origen)
    cerca = np.hypot(V[:, 0], V[:, 1]) < 0.02
    if cerca.any():
        V[:, 2] -= V[cerca, 2].min()
    # muñeca extendida: el antebrazo sube (sale por arriba del cuadro, como quien aprieta con la palma)
    yw = float(os.environ.get('MANO_MUNECA_Y', -0.045))
    ang = math.radians(float(os.environ.get('MANO_EXT', 48)))
    zw = 0.0
    w = np.clip((yw - V[:, 1]) / 0.09, 0, 1); w = w * w * (3 - 2 * w)
    a = -ang * w
    y, z = V[:, 1] - yw, V[:, 2] - zw
    V[:, 1] = yw + y * np.cos(a) - z * np.sin(a)
    V[:, 2] = zw + y * np.sin(a) + z * np.cos(a)
    me.vertices.foreach_set('co', V.ravel()); me.update()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    for o in [cu, Pe.arm] + list(getattr(Pe, 'objs', {}).values()):
        try:
            bpy.data.objects.remove(o, do_unlink=True)
        except Exception:      # noqa
            pass
    return ob


def obtener_mano(nombre='mano'):
    """La mano de alm-persona (PERSONA=<carpeta persona> o ../persona); si no está, la provisional."""
    d = os.environ.get('PERSONA') or os.path.join(HERE, '..', 'persona')
    pp = os.path.join(d, 'persona.py')
    if os.path.exists(pp) and os.environ.get('MANO_PROVISIONAL') != '1':
        sys.path.insert(0, os.path.abspath(d))
        try:
            import persona
            if hasattr(persona, 'mano_derecha'):
                return mano_persona(persona, nombre)
        except Exception as e:      # noqa
            import traceback; traceback.print_exc()
            print('mano_derecha() de persona falló, uso la provisional:', e)
    return mano_provisional(nombre)


def colocar(ob, pos, yaw=0.0, cabeceo=0.0, alabeo=0.0):
    """Palma hacia abajo con su centro en pos; yaw gira los dedos desde +Y (radianes, positivo hacia −X);
    cabeceo levanta los dedos (+) o la muñeca (−); alabeo gira sobre el eje de los dedos."""
    ob.matrix_world = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(yaw, 4, 'Z') @ \
        Matrix.Rotation(cabeceo, 4, 'X') @ Matrix.Rotation(alabeo, 4, 'Y')


def puntos_mundo(ob):
    """Vértices de la mano (evaluada, con subdivisión) en coordenadas del mundo."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    V = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
    ev.to_mesh_clear()
    M = np.array(ob.matrix_world)
    return V @ M[:3, :3].T + M[:3, 3]
