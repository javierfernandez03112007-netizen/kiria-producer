"""Vistas de la almohada ajustada desde varios ángulos (para comprobar que es un objeto 3D completo y simétrico),
en el mismo estudio azul marino de la foto. Compone un mosaico 2×2.
uso: /opt/bpy/bin/python render_vistas.py estado.json salida.png [pct=40] [spp=48]"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
import almohada2

est = json.load(open(sys.argv[1]))
out = sys.argv[2]
pct = int(sys.argv[3]) if len(sys.argv) > 3 else 40
spp = int(sys.argv[4]) if len(sys.argv) > 4 else 48

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.resolution_x, sc.render.resolution_y = 1200, 900
sc.render.resolution_percentage = pct
w = bpy.data.worlds.new('mundo'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.018, 0.050, 1)

A = almohada2.construir(est)
bpy.ops.mesh.primitive_plane_add(size=10, location=(0, 0, 0))
ms = bpy.data.materials.new('marino'); ms.use_nodes = True
b = ms.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.005, 0.008, 0.024, 1); b.inputs['Roughness'].default_value = 0.85
bpy.context.active_object.data.materials.append(ms)


def area(nombre, pos, mira, W, tam, col=(1, 1, 1)):
    ld = bpy.data.lights.new(nombre, 'AREA'); ld.energy = W; ld.size = tam; ld.color = col
    o = bpy.data.objects.new(nombre, ld); sc.collection.objects.link(o)
    o.location = tuple(pos)
    o.rotation_euler = Vector(np.array(mira) - np.array(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o

cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 70; cam_d.sensor_width = 36
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
vistas = [('delante', 0, 28), ('tres cuartos', 40, 38), ('lado', 90, 18), ('detrás', 180, 32)]
luces = []
fotos = []
for nombre, az, el in vistas:
    for o in luces:
        bpy.data.objects.remove(o)
    a, e = math.radians(az), math.radians(el)
    dist = 2.0
    C = np.array([-math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]) * dist + np.array([0, 0, 0.06])
    cam.location = tuple(C)
    cam.rotation_euler = Vector(np.array([0, 0, 0.06]) - C).to_track_quat('-Z', 'Y').to_euler()
    # luces que giran con la cámara (como en la foto: clave arriba a la izquierda, contra cálido detrás)
    def rot(v):
        ca, sa = math.cos(a), math.sin(a)
        return (ca * v[0] - sa * v[1], sa * v[0] + ca * v[1], v[2])
    luces = [area('clave', rot((-0.9, -1.2, 1.9)), (0, 0, 0.06), 52, 2.2),
             area('relleno', rot((1.3, -0.9, 0.55)), (0, 0, 0.06), 11, 1.6, (0.90, 0.94, 1.0)),
             area('contra', rot((-0.4, 1.1, 0.25)), (0, 0.1, 0.1), 30, 0.6, (1.0, 0.70, 0.38))]
    f = out.replace('.png', f'_{az}.png')
    sc.render.filepath = f
    bpy.ops.render.render(write_still=True)
    fotos.append((nombre, f))

from PIL import Image, ImageDraw
ims = [Image.open(f).convert('RGB') for _, f in fotos]
W, H = ims[0].size
mos = Image.new('RGB', (W * 2 + 8, H * 2 + 8), (255, 255, 255))
for i, (im, (nombre, _)) in enumerate(zip(ims, fotos)):
    d = ImageDraw.Draw(im); d.text((14, 12), nombre, fill=(230, 230, 235))
    mos.paste(im, ((i % 2) * (W + 8), (i // 2) * (H + 8)))
mos.save(out)
print('ok', out)
