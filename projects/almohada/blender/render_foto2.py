"""Render de la almohada ajustada desde la cámara de la foto del cliente, con luces parecidas a las de la foto,
y comparación lado a lado (foto | render | mezcla al 50 %).
uso: /opt/bpy/bin/python render_foto2.py estado.json referencia.png salida.png [pct=50] [spp=64]
(la referencia es la foto del cliente, que no se guarda en el repositorio)
Luces: variables de entorno CLAVE, RELLENO, CONTRA, CONTRA2, CIELO (multiplicadores) para afinar."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
import almohada2

est = json.load(open(sys.argv[1]))
refp, out = sys.argv[2], sys.argv[3]
pct = int(sys.argv[4]) if len(sys.argv) > 4 else 50
spp = int(sys.argv[5]) if len(sys.argv) > 5 else 64
E = {k: float(os.environ.get(k, 1.0)) for k in ('CLAVE', 'RELLENO', 'CONTRA', 'CONTRA2', 'CIELO')}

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
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.010, 0.020, 0.075, 1)
bg.inputs['Strength'].default_value = 1.0 * E['CIELO']

A = almohada2.construir(est)
cam = almohada2.camara_de_foto(est['cam'])
sc.camera = cam

# suelo azul marino (recibe la sombra suave)
bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
suelo = bpy.context.active_object
ms = bpy.data.materials.new('marino'); ms.use_nodes = True
b = ms.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.004, 0.010, 0.045, 1); b.inputs['Roughness'].default_value = 0.85
suelo.data.materials.append(ms)

# dirección de la cámara (para colocar la luz clave cerca de ella, arriba)
C = np.array(cam.matrix_world.translation)


def area(nombre, pos, mira, W, tam, col=(1, 1, 1)):
    ld = bpy.data.lights.new(nombre, 'AREA'); ld.energy = W; ld.size = tam; ld.color = col
    o = bpy.data.objects.new(nombre, ld); sc.collection.objects.link(o)
    o.location = tuple(pos)
    d = np.array(mira) - np.array(pos)
    o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    return o

# clave: grande y suave, por encima y algo a la izquierda de la cámara
dcam = C / np.linalg.norm(C)
clave = np.array([float(v) for v in os.environ.get('POS_CLAVE', '-1.3,0.25,1.5').split(',')])
area('clave', clave, (0, 0, 0.06), 52 * E['CLAVE'], float(os.environ.get('TAM_CLAVE', 1.4)), (0.95, 0.97, 1.0))
# relleno desde la derecha, bajo
area('relleno', (1.3, -0.9, 0.55), (0, 0, 0.06), 6 * E['RELLENO'], 1.6, (0.90, 0.94, 1.0))
# contraluz cálido rasante por detrás a la izquierda (la línea dorada del borde de atrás)
area('contra', (-0.75, 0.95, 0.16), (0.0, 0.20, 0.10), 18 * E['CONTRA'], 0.35, (1.0, 0.70, 0.38))
# contraluz frío por detrás a la derecha (el resplandor del extremo derecho)
area('contra2', (0.85, 0.75, 0.45), (0.25, 0.05, 0.10), 15 * E['CONTRA2'], 0.9, (0.92, 0.95, 1.0))

sc.render.filepath = out.replace('.png', '_render.png')
bpy.ops.render.render(write_still=True)

from PIL import Image
r = Image.open(sc.render.filepath).convert('RGB')
f = Image.open(refp).convert('RGB').resize(r.size, Image.LANCZOS)
c = (int(60 * pct / 100), int(200 * pct / 100), int(1180 * pct / 100), int(1000 * pct / 100))
a, bb = f.crop(c), r.crop(c)
mez = Image.blend(a, bb, 0.5)
lado = Image.new('RGB', (a.width * 3 + 16, a.height), (255, 255, 255))
lado.paste(a, (0, 0)); lado.paste(bb, (a.width + 8, 0)); lado.paste(mez, (2 * a.width + 16, 0))
lado.save(out)
print('ok', out)
