"""Fotografía matas de hierba (Poly Haven, CC0) con luz de faros para los bordes de la carretera. Uso: /opt/bpy/bin/python blender/hierba.py → out/arboles/mata_N.png"""
import json, math, os, sys
import bpy
from mathutils import Vector
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = os.path.join(RAIZ, 'out', 'arboles')
PH = os.path.join(RAIZ, '..', '..', 'bomberados', 'plantillas', 'realismo', 'cache', 'ph', 'models')
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
for a in ('grass_medium_01', 'grass_medium_02', 'wild_rooibos_bush'):
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, a, a + '.gltf'))
bpy.context.view_layer.update(); L = [o for o in s.objects if o.type == 'MESH']; I = []
for o in L: o.hide_render = True
def caja(o):
    b = [o.matrix_world @ Vector(c) for c in o.bound_box]; return [min(p[i] for p in b) for i in range(3)], [max(p[i] for p in b) for i in range(3)]
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co; c.type = 'ORTHO'; c.sensor_fit = 'VERTICAL'
l = bpy.data.lights.new('f', 'SUN'); l.energy = math.pi; l.angle = 0.02; lo = bpy.data.objects.new('f', l); s.collection.objects.link(lo); lo.rotation_euler = (math.radians(90), 0, math.radians(2))
w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.08, .08, .08, 1); s.world = w
s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; s.cycles.transparent_max_bounces = 24; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
s.render.image_settings.color_mode = 'RGBA'; n = 0
ELEGIDAS = ('02_e', '02_d', 'tall_a_LOD0', 'mid_a_LOD0', 'large_b_LOD0', 'bush_a', 'bush_b', 'bush_c')
for o in L:
    mn, mx = caja(o); h = mx[2] - min(mn[2], 0); an = max(mx[0] - mn[0], mx[1] - mn[1]) * 1.04
    print('MATA', o.name, len(o.data.polygons), 'ancho %.2f alto %.2f' % (an, h))
    if not o.name.endswith(ELEGIDAS): continue
    o.hide_render = False; c.ortho_scale = h; co.location = ((mn[0] + mx[0]) / 2, mn[1] - 20, mx[2] - h / 2); co.rotation_euler = (math.radians(90), 0, 0)
    s.render.resolution_y = 384; s.render.resolution_x = max(64, int(384 * an / h / 8) * 8); s.render.filepath = os.path.join(SAL, f'mata_{n}.png'); bpy.ops.render.render(write_still=True); o.hide_render = True
    I.append(dict(img=f'mata_{n}.png', alto=round(h, 3), ancho=round(h * s.render.resolution_x / 384, 3))); n += 1
json.dump(I, open(os.path.join(SAL, 'matas.json'), 'w'))
