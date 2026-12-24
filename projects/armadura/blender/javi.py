"""Javi en 3D: persona.py (kit de realismo) con su complexión delgada, piel algo morena, pelo oscuro con volumen arriba
hacia atrás, bigote fino y perilla, camiseta blanca lisa (sin el logo de la suya), pantalón negro ajustado y calcetines
blancos. Sacado de su vídeo dando la vuelta (el vídeo no sale de esta sesión ni va a las máquinas: solo el modelo 3D).

    import javi
    P = javi.construir()            # persona + llaves 'cenida_*' en la ropa (la armadura la aprieta al cerrarse)
    javi.cenir(P, 'torso', 1.0)
"""
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import persona as PS  # noqa: E402
import poses  # noqa: E402

_ss = PS._ss
REGIONES = {'camiseta': ('torso', 'manga.L', 'manga.R'), 'pantalon': ('cadera', 'pierna.L', 'pierna.R'),
            'calcetines': ('pies',)}


def _pesos(nombre, X):
    x, y, z = X.T
    if nombre == 'camiseta':
        m = _ss(0.165, 0.200, np.abs(x))
        return {'torso': 1 - m, 'manga.L': m * (x > 0), 'manga.R': m * (x <= 0)}
    if nombre == 'pantalon':
        c = _ss(0.855, 0.925, z)
        l_ = _ss(-0.015, 0.015, x)
        return {'cadera': c, 'pierna.L': (1 - c) * l_, 'pierna.R': (1 - c) * (1 - l_)}
    return {'pies': np.ones(len(X))}


def llaves_ceñida(P, holgura=0.0022):
    """Para cada prenda, una llave por región que la pega a la piel (lo que pasa cuando la armadura se cierra encima)."""
    bvh = BVHTree.FromPolygons(P.P.tolist(), P.F.tolist())
    for nombre, regs in REGIONES.items():
        ob = P.objs.get(nombre)
        if ob is None:
            continue
        me = ob.data
        if not me.shape_keys:
            ob.shape_key_add(name='Basis', from_mix=False)
        X = np.array([v.co[:] for v in me.vertices])
        Xt = X.copy()
        for i, p in enumerate(X):
            co, nr, _i, d = bvh.find_nearest(Vector(p))
            if co is not None:
                Xt[i] = np.array(co + nr * holgura)
        W = _pesos(nombre, X)
        for reg in regs:
            vg = ob.vertex_groups.new(name='c_' + reg)
            w = W[reg]
            for i in np.nonzero(w > 1e-4)[0]:
                vg.add([int(i)], float(w[i]), 'REPLACE')
            k = ob.shape_key_add(name='cenida_' + reg, from_mix=False)
            k.data.foreach_set('co', Xt.astype(np.float32).ravel())
            k.vertex_group = vg.name
            k.value = 0.0


def cenir(P, region, v):
    for nombre, regs in REGIONES.items():
        if region in regs and nombre in P.objs:
            P.objs[nombre].data.shape_keys.key_blocks['cenida_' + region].value = v


def cenir_todo(P, v=1.0):
    for regs in REGIONES.values():
        for r in regs:
            cenir(P, r, v)


def pose_base(K):
    """De pie, relajado, los brazos algo separados del cuerpo (≈ 19°), codos un poco doblados, palmas hacia los muslos."""
    for s, sx in (('L', 1), ('R', -1)):
        K.apuntar(f'upperarm01.{s}', f'lowerarm01.{s}', (sx * 0.34, 0.05, -1))
        K.apuntar(f'lowerarm01.{s}', f'wrist.{s}', (sx * 0.20, -0.14, -1), giro=-sx * 60)
        poses.dedos(K, s, 0.8)


def posar(arm, extra=None):
    """Pose base (+ `extra(K)` encima) en el armature. Devuelve la cinemática (K.H / K.T = cabeza / cola de cada hueso)."""
    K = poses.Cuerpo(arm)
    K.reset()
    pose_base(K)
    if extra:
        extra(K)
    K.aplicar()
    return K


def aplastar_pelo(P, alto=0.005, frac=0.10):
    """El pelo pegado a la cabeza (como bajo un casco): atributo «aplastado» y un modificador, antes de pegarlo a la piel,
    que lo mezcla hacia él con el factor de su entrada (se anima al cerrarse el casco). Devuelve (objeto, ruta del factor)."""
    ob = P.objs.get('pelo')
    if ob is None:
        return None
    cv = ob.data
    X = np.zeros(len(cv.points) * 3, np.float32)
    cv.attributes['position'].data.foreach_get('vector', X)
    X = X.reshape(-1, 3)
    bvh = BVHTree.FromPolygons(np.asarray(P.P).tolist(), np.asarray(P.F).tolist())
    Y = X.copy()
    for i, p in enumerate(X):
        loc, nor, _, _ = bvh.find_nearest(Vector(p))
        if loc is None:
            continue
        h = (Vector(p) - loc).dot(nor)
        if h > 0:
            Y[i] = loc + nor * min(h, alto + frac * h)
    a = cv.attributes.get('aplastado') or cv.attributes.new('aplastado', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', Y.astype(np.float32).ravel())
    ng = bpy.data.node_groups.new('aplastar', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    sk = ng.interface.new_socket('Factor', in_out='INPUT', socket_type='NodeSocketFloat')
    gi = ng.nodes.new('NodeGroupInput')
    go = ng.nodes.new('NodeGroupOutput')
    na = ng.nodes.new('GeometryNodeInputNamedAttribute')
    na.data_type = 'FLOAT_VECTOR'
    na.inputs['Name'].default_value = 'aplastado'
    po = ng.nodes.new('GeometryNodeInputPosition')
    su = ng.nodes.new('ShaderNodeVectorMath')
    su.operation = 'SUBTRACT'
    sc = ng.nodes.new('ShaderNodeVectorMath')
    sc.operation = 'SCALE'
    sp = ng.nodes.new('GeometryNodeSetPosition')
    L = ng.links.new
    L(na.outputs['Attribute'], su.inputs[0])
    L(po.outputs['Position'], su.inputs[1])
    L(su.outputs['Vector'], sc.inputs[0])
    L(gi.outputs['Factor'], sc.inputs['Scale'])
    L(gi.outputs['Geometry'], sp.inputs['Geometry'])
    L(sc.outputs['Vector'], sp.inputs['Offset'])
    L(sp.outputs['Geometry'], go.inputs['Geometry'])
    mod = ob.modifiers.new('aplastar', 'NODES')
    mod.node_group = ng
    entrada = getattr(mod.properties.inputs, sk.identifier, None)     # Blender 5.3: entradas del modificador
    if entrada is not None:
        entrada.value = 0.0
        ruta = entrada.path_from_id() + '.value'
    else:
        mod[sk.identifier] = 0.0
        ruta = f'modifiers["aplastar"]["{sk.identifier}"]'
    i = list(ob.modifiers).index(mod)
    if i:
        ob.modifiers.move(i, 0)
    return ob, ruta


def construir(n_pelo=70000, subdiv=2):
    P = PS.construir_persona(n_pelo=n_pelo, subdiv=subdiv)
    P.ojos(False)
    llaves_ceñida(P)
    P.aplastar = aplastar_pelo(P)
    posar(P.arm)
    return P
