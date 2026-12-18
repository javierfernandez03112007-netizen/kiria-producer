"""Render de la almohada ajustada desde la cámara de la foto del cliente, con una luz parecida, y comparación lado a lado.
uso: /opt/bpy/bin/python render_foto.py estado.json salida.png [pct=50] [spp=64]"""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
import almohada2

est = json.load(open(sys.argv[1]))
out = sys.argv[2]
pct = int(sys.argv[3]) if len(sys.argv) > 3 else 50
spp = int(sys.argv[4]) if len(sys.argv) > 4 else 64

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = spp
sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 8
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.resolution_x, sc.render.resolution_y = 1246, 1191
sc.render.resolution_percentage = pct
sc.render.film_transparent = False

w = bpy.data.worlds.new('mundo'); sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.010, 0.016, 0.050, 1); bg.inputs['Strength'].default_value = 1.0

A = almohada2.construir(est)
cam = almohada2.camara_de_foto(est['cam'])
sc.camera = cam

# suelo azul marino (recibe la sombra suave)
bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
suelo = bpy.context.active_object
ms = bpy.data.materials.new('marino'); ms.use_nodes = True
b = ms.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.012, 0.020, 0.062, 1); b.inputs['Roughness'].default_value = 0.9
suelo.data.materials.append(ms)


def area(nombre, pos, mira, W, tam, col=(1, 1, 1)):
    ld = bpy.data.lights.new(nombre, 'AREA'); ld.energy = W; ld.size = tam; ld.color = col
    o = bpy.data.objects.new(nombre, ld); sc.collection.objects.link(o)
    o.location = pos
    d = np.array(mira) - np.array(pos)
    from mathutils import Vector
    o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return o

E = float(os.environ.get('LUZ', '1.0'))
area('clave', (-0.7, -0.8, 1.5), (0, 0, 0.05), 40 * E, 1.6, (1.0, 0.98, 0.96))
area('relleno', (1.0, -1.1, 0.7), (0, 0, 0.05), 10 * E, 1.4, (0.92, 0.95, 1.0))
area('contra', (-0.55, 0.85, 0.28), (-0.15, 0.15, 0.10), 25 * E, 0.6, (1.0, 0.72, 0.40))
area('contra_der', (0.6, 0.8, 0.5), (0.2, 0.1, 0.08), 10 * E, 0.8, (0.95, 0.95, 1.0))

sc.render.filepath = out.replace('.png', '_render.png')
bpy.ops.render.render(write_still=True)

# comparación con la foto
from PIL import Image
r = Image.open(sc.render.filepath).convert('RGB')
f = Image.open('/home/user/kiria-producer/projects/almohada/assets/ref/producto_cliente.jpg').convert('RGB').resize(r.size, Image.LANCZOS)
c = (int(100 * pct / 100), int(230 * pct / 100), int(1120 * pct / 100), int(990 * pct / 100))
a, bb = f.crop(c), r.crop(c)
lado = Image.new('RGB', (a.width * 2 + 8, a.height), (255, 255, 255))
lado.paste(a, (0, 0)); lado.paste(bb, (a.width + 8, 0))
lado.save(out)
print('ok', out)
