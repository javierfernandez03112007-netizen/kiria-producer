"""Utilidades de las muestras: render (Cycles CPU, OIDN, AgX, sin DoF/bloom/motion blur), cámaras, luz de dormitorio,
colchón simple y la almohada provisional (CONTRATO.md)."""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
BL = os.path.dirname(HERE)


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def render_ajustes(w=540, h=960, muestras=64, ruido=0.03):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    c = sc.cycles
    c.device = 'CPU'
    c.samples = muestras
    c.use_adaptive_sampling = True
    c.adaptive_threshold = ruido
    c.use_denoising = True
    c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 8
    c.diffuse_bounces = 3
    c.glossy_bounces = 3
    c.transmission_bounces = 6
    c.transparent_max_bounces = 16
    c.caustics_reflective = False
    c.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.use_motion_blur = False
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    sc.render.threads_mode = 'AUTO'
    if sc.world is None:
        sc.world = bpy.data.worlds.new('mundo')


def camara(pos, mira, lente=50, nombre='cam'):
    cd = bpy.data.cameras.new(nombre)
    cd.lens = lente
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24 * 16 / 9 * 0.5625 * 2 if False else 36
    cd.dof.use_dof = False
    cd.clip_start = 0.01
    ob = bpy.data.objects.new(nombre, cd)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    d = Vector(mira) - Vector(pos)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = ob
    return ob


def luz_dormitorio(calida=True, fuerza=1.0, noche=False):
    """Luz suave: una ventana grande a un lado (área), un relleno tenue y el mundo casi negro."""
    w = bpy.context.scene.world
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (0.020, 0.022, 0.026, 1) if not noche else (0.004, 0.006, 0.012, 1)
    bg.inputs[1].default_value = 1.0
    def area(nombre, pos, mira, tam, e, col):
        ld = bpy.data.lights.new(nombre, 'AREA')
        ld.shape = 'RECTANGLE'
        ld.size, ld.size_y = tam
        ld.energy = e
        ld.color = col
        ob = bpy.data.objects.new(nombre, ld)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = pos
        ob.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        return ob
    if noche:
        area('luna', (1.6, 0.3, 2.2), (0, 0.4, 0.6), (1.2, 1.6), 260 * fuerza, (0.70, 0.80, 1.0))
        area('relleno', (-1.5, -1.5, 1.8), (0, 0.4, 0.6), (2.0, 2.0), 25 * fuerza, (0.75, 0.82, 1.0))
    else:
        area('ventana', (1.7, 0.6, 1.9), (0, 0.4, 0.65), (1.2, 1.6), 380 * fuerza, (1.0, 0.90, 0.78) if calida else (1, 1, 1))
        area('relleno', (-1.6, -1.2, 1.9), (0, 0.4, 0.6), (2.2, 2.2), 50 * fuerza, (0.92, 0.95, 1.0))
        area('techo', (0, 0.2, 2.6), (0, 0.2, 0.0), (1.5, 1.5), 35 * fuerza, (1.0, 0.95, 0.9))


def colchon():
    """Colchón simple (1,50 × 2,00, arriba en z = 0,55) con sábana blanca rota. Lo sustituye el de alm-dormitorio."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.55 - 0.13))
    ob = bpy.context.active_object
    ob.name = 'colchon'
    ob.scale = (1.50, 2.00, 0.26)
    bpy.ops.object.transform_apply(scale=True)
    bv = ob.modifiers.new('bisel', 'BEVEL')
    bv.width = 0.04
    bv.segments = 4
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new('sabana')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.78, 0.77, 0.75, 1)
    b.inputs['Roughness'].default_value = 0.9
    b.inputs['Sheen Weight'].default_value = 0.5
    ob.data.materials.append(m)
    # suelo y pared (para que la luz rebote)
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
    s = bpy.context.active_object
    s.name = 'suelo'
    ms = bpy.data.materials.new('suelo')
    ms.use_nodes = True
    ms.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.20, 0.14, 0.10, 1)
    s.data.materials.append(ms)
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 1.08, 2), rotation=(math.pi / 2, 0, 0))
    p = bpy.context.active_object
    p.name = 'pared'
    mp = bpy.data.materials.new('pared')
    mp.use_nodes = True
    mp.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.53, 0.50, 1)
    p.data.materials.append(mp)
    return ob


def forma_almohada():
    """El JSON de la forma: la definitiva (forma_ajustada.json) si está; si no, la provisional."""
    f = os.path.join(BL, 'forma_ajustada.json')
    return f if os.path.exists(f) else os.path.join(BL, 'forma_provisional.json')


def almohada_provisional():
    """La almohada del cliente (forma provisional), colocada como dice CONTRATO.md."""
    if BL not in sys.path:
        sys.path.insert(0, BL)
    cwd = os.getcwd()
    os.chdir(BL)
    try:
        import almohada2
        A = almohada2.construir(json.load(open(forma_almohada())))
    finally:
        os.chdir(cwd)
    obs = [o for o in (A.values() if isinstance(A, dict) else [A]) if isinstance(o, bpy.types.Object)]
    raiz = bpy.data.objects.new('almohada_raiz', None)
    bpy.context.scene.collection.objects.link(raiz)
    for o in obs:
        if o.parent is None:
            o.parent = raiz
    raiz.location = (0, 0.70, 0.55 - 0.01)
    return raiz, A


def render(ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    bpy.context.scene.render.filepath = ruta
    bpy.ops.render.render(write_still=True)


def almohada_generica(g, nombre='almohada_generica'):
    """Malla de una almohada genérica a partir de su función de alturas (poses.AlmohadaGenerica), para las muestras."""
    import numpy as np
    import bmesh
    xs = np.linspace(-0.35, 0.35, 141) * 0.999
    ys = np.linspace(-0.225, 0.225, 91) * 0.999
    X, Y = np.meshgrid(xs + g.o[0], ys + g.o[1], indexing='ij')
    H = g.altura(X.ravel(), Y.ravel()).reshape(X.shape)
    H = np.where(np.isfinite(H), H, g.o[2])
    H = np.maximum(H, g.o[2] + 0.004)
    bm = bmesh.new()
    top = [[bm.verts.new((X[i, j], Y[i, j], H[i, j])) for j in range(len(ys))] for i in range(len(xs))]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            bm.faces.new((top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]))
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    m = bpy.data.materials.new('funda_generica')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.62, 0.64, 0.68, 1)
    b.inputs['Roughness'].default_value = 0.85
    b.inputs['Sheen Weight'].default_value = 0.6
    me.materials.append(m)
    return ob
