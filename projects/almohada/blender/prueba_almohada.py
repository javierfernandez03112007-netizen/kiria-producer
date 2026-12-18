"""Prueba de la almohada en un estudio azul marino (el fondo de la foto del cliente).
    /opt/bpy/bin/python prueba_almohada.py [salida.jpg] [pct]"""
import math, os, sys, time
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import almohada

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/s/680080819533/scratchpad/alm/almohada.jpg'
PCT = int(sys.argv[2]) if len(sys.argv) > 2 else 50
CAM = [float(x) for x in os.environ.get('CAM', '-0.55,-1.05,0.95,0.0,0.02,0.03,35').split(',')]

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = int(os.environ.get('SPP', 64)); sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 8; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 4
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PCT
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.006, 0.014, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0

t = time.time()
A = almohada.construir()
for o in (A['almohada'], A['ribete']): o.rotation_euler[2] = math.radians(float(os.environ.get('GIRO', -22)))
print('almohada', round(time.time() - t, 1), 's', len(A['almohada'].data.vertices), 'verts')

# fondo azul marino: suelo y pared curvos (ciclorama)
bpy.ops.mesh.primitive_plane_add(size=1)
fondo = bpy.context.object; fondo.name = 'fondo'
me = fondo.data
import bmesh
bm = bmesh.new()
# ciclorama: suelo de 6 m que sube en curva hasta una pared detrás
import numpy as np
prof = [(y, 0.0) for y in np.linspace(-3, 0.6, 30)] + [(0.6 + 0.8 * math.sin(a), 0.8 - 0.8 * math.cos(a)) for a in np.linspace(0.05, math.pi / 2, 16)] + [(1.4, z) for z in np.linspace(0.85, 4, 10)]
cols = []
for x in np.linspace(-4, 4, 2):
    cols.append([bm.verts.new((x, y, z)) for y, z in prof])
for i in range(len(prof) - 1):
    bm.faces.new((cols[0][i], cols[1][i], cols[1][i + 1], cols[0][i + 1]))
bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
fondo.rotation_euler = (0, 0, math.radians(-35))
mf = bpy.data.materials.new('marino'); mf.use_nodes = True
b = mf.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.020, 0.032, 0.075, 1); b.inputs['Roughness'].default_value = 0.9
me.materials.append(mf)

def area(nombre, loc, mira, energia, tam, color):
    bpy.ops.object.light_add(type='AREA', location=loc); L = bpy.context.object; L.name = nombre
    L.data.energy = energia; L.data.size = tam; L.data.color = color
    d = L.constraints.new('TRACK_TO'); e = bpy.data.objects.new(nombre + '_m', None); sc.collection.objects.link(e); e.location = mira
    d.target = e; d.track_axis = 'TRACK_NEGATIVE_Z'; d.up_axis = 'UP_Y'
    return L
area('clave', (-1.0, 0.1, 0.9), (0, 0, 0.05), 45, 0.9, (0.92, 0.95, 1.0))
area('contra', (-0.3, 0.9, 0.45), (0, 0, 0.08), 45, 0.5, (1.0, 0.70, 0.42))
area('relleno', (1.1, -0.6, 0.5), (0, 0, 0.05), 8, 1.0, (0.8, 0.85, 1.0))
area('fondo_luz', (0.0, -2.0, 2.6), (0.2, 1.2, 0.3), 22, 6.0, (0.55, 0.62, 1.0))

bpy.ops.object.camera_add(location=CAM[:3]); c = bpy.context.object; sc.camera = c; c.data.lens = CAM[6]
e = bpy.data.objects.new('cam_m', None); sc.collection.objects.link(e); e.location = CAM[3:6]
d = c.constraints.new('TRACK_TO'); d.target = e; d.track_axis = 'TRACK_NEGATIVE_Z'; d.up_axis = 'UP_Y'
sc.render.filepath = OUT
t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER_S', round(time.time() - t, 1))
if os.environ.get('BLEND'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['BLEND'])
