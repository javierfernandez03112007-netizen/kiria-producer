"""Escena de la armadura: vacío negro, un foco blanco encima (no se ve el foco, solo su luz) y un suelo oscuro que recoge el
círculo de luz. Metros, Z arriba; la persona de pie en el origen mirando a −Y (persona.py / mh_blender.py).

    /opt/bpy/bin/python escena.py prueba.jpg [pct] [spp]      (prueba rápida con la persona provisional)
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mundo_negro(fondo=0.0):
    w = bpy.data.worlds.new('negro')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (fondo, fondo, fondo, 1)
    bg.inputs['Strength'].default_value = 1.0
    bpy.context.scene.world = w
    return w


def suelo(r=0.06, rough=0.42):
    """Suelo casi negro, algo pulido: el círculo del foco y un reflejo suave de la persona."""
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    ob = bpy.context.object
    ob.name = 'suelo'
    m = bpy.data.materials.new('suelo')
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = (r, r, r * 1.02, 1)
    bs.inputs['Roughness'].default_value = rough
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 3.0
    nz.inputs['Detail'].default_value = 8
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = rough - 0.12
    mr.inputs['To Max'].default_value = rough + 0.12
    nt.links.new(nz.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bs.inputs['Roughness'])
    ob.data.materials.append(m)
    return ob


def foco(z=4.2, potencia=2600.0, angulo=46.0, suave=0.35, radio=0.25, x=0.0, y=-0.25):
    """El foco de arriba (blanco, un poco por delante de la persona). Visible solo por su luz."""
    L = bpy.data.lights.new('foco', 'SPOT')
    L.energy = potencia
    L.spot_size = math.radians(angulo)
    L.spot_blend = suave
    L.shadow_soft_size = radio
    L.color = (1.0, 0.985, 0.96)
    ob = bpy.data.objects.new('foco', L)
    bpy.context.collection.objects.link(ob)
    ob.location = (x, y, z)
    ob.rotation_euler = (0, 0, 0)          # apunta a −Z
    return ob


def relleno(potencia=60.0):
    """Dos luces de contorno muy suaves por detrás (no se ven): separan la silueta y el metal del negro."""
    obs = []
    for s in (-1, 1):
        L = bpy.data.lights.new(f'contorno{s}', 'AREA')
        L.energy = potencia
        L.size = 1.2
        L.color = (0.92, 0.95, 1.0)
        ob = bpy.data.objects.new(f'contorno{s}', L)
        bpy.context.collection.objects.link(ob)
        ob.location = (2.2 * s, 2.4, 2.2)
        d = Vector((0, 0, 1.2)) - ob.location
        ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        L.cycles.is_caustics_light = False
        obs.append(ob)
    return obs


def reflejos(potencia=220.0):
    """Cajas de luz que solo salen reflejadas en el metal (no iluminan la piel ni la ropa y la cámara no las ve): el metal
    necesita algo que reflejar o se ve negro. Una grande arriba (sigue al foco) y dos tiras altas a los lados."""
    obs = []
    for nombre, pos, tam, pot in (('caja_arriba', (0, -0.3, 3.6), (1.6, 1.0), potencia * 1.6),
                                  ('tira_izq', (-2.4, -1.4, 1.5), (0.25, 2.4), potencia),
                                  ('tira_der', (2.6, -0.6, 1.6), (0.25, 2.4), potencia * 0.8),
                                  ('tira_atras', (0.0, 2.6, 1.8), (2.4, 0.2), potencia * 0.6)):
        L = bpy.data.lights.new(nombre, 'AREA')
        L.shape = 'RECTANGLE'
        L.size, L.size_y = tam
        L.energy = pot
        L.color = (1.0, 0.99, 0.97)
        ob = bpy.data.objects.new(nombre, L)
        bpy.context.collection.objects.link(ob)
        ob.location = pos
        d = Vector((0, 0, 1.1)) - Vector(pos)
        ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        ob.visible_camera = False
        ob.visible_diffuse = False
        ob.visible_transmission = False
        ob.visible_volume_scatter = False
        L.use_shadow = True
        obs.append(ob)
    return obs


def rebote(potencia=45.0):
    """El rebote cálido del suelo iluminado (de abajo y de frente): rellena un poco la cara y el cuerpo; no se ve ni se refleja."""
    L = bpy.data.lights.new('rebote', 'AREA')
    L.shape = 'RECTANGLE'
    L.size, L.size_y = 2.2, 1.6
    L.energy = potencia
    L.color = (1.0, 0.93, 0.86)
    ob = bpy.data.objects.new('rebote', L)
    bpy.context.collection.objects.link(ob)
    ob.location = (0, -1.1, 0.02)
    d = Vector((0, 0, 1.3)) - ob.location
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = False
    ob.visible_glossy = False
    return ob


def solo_metal(luces, objetos, nombre='armadura'):
    """Light linking: estas luces solo iluminan estos objetos."""
    col = bpy.data.collections.get(nombre) or bpy.data.collections.new(nombre)
    if col.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(col)
    for o in objetos:
        if o.name not in col.objects:
            col.objects.link(o)
    for L in luces:
        L.light_linking.receiver_collection = col
    return col


def camara(pos, mira, lente=50.0, nombre='cam'):
    c = bpy.data.cameras.new(nombre)
    c.lens = lente
    c.sensor_width = 36
    c.sensor_fit = 'VERTICAL'
    c.clip_start = 0.02
    c.clip_end = 100
    ob = bpy.data.objects.new(nombre, c)
    bpy.context.collection.objects.link(ob)
    poner_camara(ob, pos, mira, lente)
    bpy.context.scene.camera = ob
    return ob


def poner_camara(ob, pos, mira, lente=None):
    ob.location = Vector(pos)
    d = Vector(mira) - Vector(pos)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if lente:
        ob.data.lens = lente


def ajustes(pct=50, spp=32, hilos=0):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = spp
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8
    s.cycles.glossy_bounces = 4
    s.cycles.diffuse_bounces = 3
    s.cycles.transmission_bounces = 4
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.cycles.blur_glossy = 1.0
    s.render.resolution_x, s.render.resolution_y = 1080, 1920
    s.render.resolution_percentage = pct
    s.render.film_transparent = False
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.image_settings.file_format = 'JPEG'
    s.render.image_settings.quality = 92
    if hilos:
        s.render.threads_mode = 'FIXED'
        s.render.threads = hilos
    s.render.use_persistent_data = True


def render(ruta, cam=None):
    s = bpy.context.scene
    if cam is not None:
        s.camera = cam
    s.render.filepath = ruta
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    import time
    import persona
    t0 = time.time()
    salida = sys.argv[1] if len(sys.argv) > 1 else '/tmp/prueba.jpg'
    pct = int(sys.argv[2]) if len(sys.argv) > 2 else 50
    spp = int(sys.argv[3]) if len(sys.argv) > 3 else 32
    limpiar()
    mundo_negro()
    suelo()
    foco()
    relleno()
    reflejos()
    P = persona.construir_persona(n_pelo=40000)
    P.ojos(False)
    cam = camara((0.0, -4.2, 1.05), (0.0, 0.0, 0.92), 50)
    ajustes(pct, spp)
    print('montada en %.1f s' % (time.time() - t0))
    t1 = time.time()
    render(salida, cam)
    print('render %.1f s → %s' % (time.time() - t1, salida))
