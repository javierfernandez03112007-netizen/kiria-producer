"""Utilidades comunes de espuma.py y tejido.py: escena de Cycles, estudio neutro, cámara y render."""
import json
import math
import os
import sys

import numpy as np
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER = os.path.dirname(HERE)
if BLENDER not in sys.path:
    sys.path.insert(0, BLENDER)
if HERE not in sys.path:
    sys.path.insert(0, HERE)


def cargar_forma(ruta=None):
    """Forma de la almohada: el JSON que se pase (FORMA=… o argumento); por defecto la provisional."""
    ruta = ruta or os.environ.get('FORMA') or os.path.join(BLENDER, 'forma_provisional.json')
    return json.load(open(ruta))


def escena(w=540, h=960, spp=32, limpiar=True):
    if limpiar:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = spp
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 8
    sc.cycles.dicing_rate = 1.0
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.use_motion_blur = False
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 90
    return sc


def mundo(col=(0.42, 0.42, 0.43), fuerza=0.6):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mundo'); sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*col, 1)
    bg.inputs['Strength'].default_value = fuerza
    return w


def mat_simple(nombre, col, rough=0.8, **kw):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    for k, v in kw.items():
        b.inputs[k].default_value = v
    return m


def estudio(col=(0.62, 0.62, 0.63), z=0.0, tam=6.0):
    """Suelo liso gris claro que sube detrás en curva (fondo infinito de estudio)."""
    import bmesh
    me = bpy.data.meshes.new('estudio')
    bm = bmesh.new()
    n = 40
    R = 0.6
    perfil = []
    for i in range(n + 1):             # suelo de y=−tam a y=+1, curva de radio R y pared hasta z=tam
        perfil.append((-tam + i * (tam + 1.0) / n, 0.0))
    for i in range(1, 17):
        a = i / 16 * math.pi / 2
        perfil.append((1.0 + R * math.sin(a), R * (1 - math.cos(a))))
    perfil.append((1.0 + R, tam))
    filas = []
    for x in (-tam, tam):
        filas.append([bm.verts.new((x, y, z + zz)) for y, zz in perfil])
    for j in range(len(perfil) - 1):
        bm.faces.new((filas[0][j], filas[1][j], filas[1][j + 1], filas[0][j + 1]))
    bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new('estudio', me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat_simple('fondo', col, 0.9))
    return ob


def area(nombre, pos, mira, W, tam, col=(1, 1, 1), forma='SQUARE', tam_y=None):
    ld = bpy.data.lights.new(nombre, 'AREA')
    ld.energy = W; ld.size = tam; ld.color = col
    if tam_y:
        ld.shape = 'RECTANGLE'; ld.size_y = tam_y
    o = bpy.data.objects.new(nombre, ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = tuple(pos)
    d = Vector(mira) - Vector(pos)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o


def camara(nombre='cam', lens=50.0):
    cd = bpy.data.cameras.new(nombre)
    cd.lens = lens
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 36.0
    cd.clip_start = 0.002
    cd.clip_end = 30
    cd.dof.use_dof = False
    o = bpy.data.objects.new(nombre, cd)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def mirar(cam, pos, objetivo, rodar=0.0):
    cam.location = tuple(pos)
    d = Vector(objetivo) - Vector(pos)
    q = d.to_track_quat('-Z', 'Y')
    cam.rotation_euler = q.to_euler()
    if rodar:
        cam.rotation_euler.rotate_axis('Z', rodar)


def mezcla(a, b, t):
    return tuple(np.asarray(a) * (1 - t) + np.asarray(b) * t)


def suave(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def eo(t):
    """Sale rápido y frena suave (acento con frenada, sin rebote)."""
    t = min(max(t, 0.0), 1.0)
    return 1 - (1 - t) ** 3


def render(ruta):
    sc = bpy.context.scene
    os.makedirs(os.path.dirname(os.path.abspath(ruta)), exist_ok=True)
    sc.render.filepath = ruta
    import time
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    print(f'render {ruta}: {time.time() - t0:.1f} s', flush=True)


def encuadrar(cam, objetivo, direccion, puntos, margen=0.08, rodar=0.0):
    """Coloca la cámara en objetivo + D·dirección con la D más pequeña que deja todos los puntos dentro del cuadro
    (con margen, en fracción del lado). Devuelve D."""
    from mathutils import Vector as Vc
    sc = bpy.context.scene
    asp = sc.render.resolution_x / sc.render.resolution_y
    d = np.asarray(direccion, float); d /= np.linalg.norm(d)
    o = np.asarray(objetivo, float)
    P = np.asarray(puntos, float)
    th = cam.data.sensor_height / 2 / cam.data.lens              # tan(media apertura vertical)
    tw = th * asp

    def cabe(D):
        mirar(cam, o + d * D, o, rodar)
        bpy.context.view_layer.update()
        M = np.array(cam.matrix_world.inverted())
        Q = P @ M[:3, :3].T + M[:3, 3]
        z = -Q[:, 2]
        if (z <= 0.01).any():
            return False
        return (np.abs(Q[:, 0] / z) <= tw * (1 - 2 * margen)).all() and (np.abs(Q[:, 1] / z) <= th * (1 - 2 * margen)).all()
    lo, hi = 0.02, 20.0
    for _ in range(40):
        mid = 0.5 * (lo + hi)
        lo, hi = (lo, mid) if cabe(mid) else (mid, hi)
    cabe(hi)
    return hi
