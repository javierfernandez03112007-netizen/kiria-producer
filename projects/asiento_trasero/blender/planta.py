"""El coche visto desde arriba para su propia pantalla: los asientos de verdad del modelo, sin techo, en gris de maqueta. → out/planta.png (frente arriba)
Uso: HILOS=2 /opt/bpy/bin/python blender/planta.py      Encuadre: x de +1,05 a −1,05 m, y de −1,25 (arriba) a +1,75 m (abajo)."""
import math, os
import bpy
from mathutils import Matrix, Vector
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=os.path.join(P, 'out', 'coche.blend')); s = bpy.context.scene
for o in bpy.data.objects:
    if o.type == 'MESH' and any(k in o.name for k in ('Glass', 'Windsheild', 'SunRoof', 'CeilingConsole', 'RearviewMirror', 'Roof', 'Headliner')): o.hide_render = True
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); s.camera = o; c.type = 'ORTHO'; c.sensor_fit = 'VERTICAL'; c.ortho_scale = 3.0
o.matrix_world = Matrix(((-1, 0, 0, 0), (0, -1, 0, 0.25), (0, 0, 1, 4), (0, 0, 0, 1))); c.clip_start = 4 - 1.205; c.clip_end = 6      # corta el techo a 1,20 m
m = bpy.data.materials.new('maqueta'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.72, .74, .78, 1); b.inputs['Roughness'].default_value = .55
s.view_layers[0].material_override = m
l = bpy.data.lights.new('l', 'SUN'); l.energy = 2.4; l.angle = .35; lo = bpy.data.objects.new('l', l); s.collection.objects.link(lo); lo.rotation_euler = (math.radians(-32), math.radians(-24), 0)
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .38, .45, 1); s.world = w
s.render.engine = 'CYCLES'; s.cycles.samples = 32; s.cycles.use_denoising = True; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
s.render.resolution_x, s.render.resolution_y = 700, 1000; s.render.image_settings.color_mode = 'RGBA'; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HILOS', 2))
s.render.filepath = os.path.join(P, 'out', 'planta.png'); bpy.ops.render.render(write_still=True); print('PLANTA lista')
