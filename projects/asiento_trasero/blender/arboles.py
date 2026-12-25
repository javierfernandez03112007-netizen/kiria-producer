"""Fotografía los pinos escaneados (Poly Haven, CC0) con luz de FAROS para plantarlos como recortes en la carretera de noche.
De noche, conduciendo, la luz sale casi de tus ojos: los árboles se ven con luz frontal y todo lo demás negro. Por eso basta UNA foto de frente de cada
uno (con su propia sombra) y en la escena se multiplica por la luz que le llega en ese sitio.
Uso: HILOS=2 /opt/bpy/bin/python blender/arboles.py [parte n]   (parte n: reparte los árboles entre n procesos)
Entrada: out/modelos/arboles/NOMBRE/NOMBRE.blend → salida: out/arboles/NOMBRE_x.png (RGBA de 8 bits, sRGB) y out/arboles/medidas_*.json (alto y ancho en metros)"""
import json, math, os, sys
import bpy
from mathutils import Vector

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAL = os.path.join(RAIZ, 'out', 'arboles')
LISTA = [('fir_sapling_medium', 'fir_sapling_medium_a_LOD0'), ('fir_sapling_medium', 'fir_sapling_medium_b_LOD0'), ('fir_sapling_medium', 'fir_sapling_medium_c_LOD0'),
         ('pine_sapling_medium', 'pine_sapling_medium_a_LOD1'), ('pine_sapling_medium', 'pine_sapling_medium_b_LOD1'), ('pine_sapling_medium', 'pine_sapling_medium_c_LOD1'),
         ('fir_tree_01', 'fir_tree_01_a_LOD1'), ('fir_tree_01', 'fir_tree_01_b_LOD1'), ('fir_tree_01', 'fir_tree_01_c_LOD0')]
ALTO = 1024


def foto(arch, nombre):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(RAIZ, 'out', 'modelos', 'arboles', arch, arch + '.blend'))
    s = bpy.data.scenes.new('foto'); o = bpy.data.objects[nombre]; s.collection.objects.link(o)
    o.hide_render = False; o.hide_viewport = False
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    x0, x1 = min(b.x for b in bb), max(b.x for b in bb); y0, y1 = min(b.y for b in bb), max(b.y for b in bb); h = max(b.z for b in bb)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; an = max(x1 - x0, y1 - y0) * 1.02
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co
    c.type = 'ORTHO'; c.ortho_scale = h; c.clip_end = 200                      # de lado a lado: el alto justo del árbol, desde el suelo
    co.location = (cx, cy - 60, h / 2); co.rotation_euler = (math.radians(90), 0, 0)
    l = bpy.data.lights.new('faro', 'SUN'); l.energy = math.pi; l.angle = math.radians(1.0); lo = bpy.data.objects.new('faro', l); s.collection.objects.link(lo)
    lo.rotation_euler = (math.radians(92.5), 0, math.radians(1.5))              # casi la misma dirección que la mirada, un poco desde abajo
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.05, 0.05, 1); s.world = w
    s.render.engine = 'CYCLES'; cy_ = s.cycles; cy_.device = 'CPU'; cy_.samples = 40; cy_.use_denoising = False; cy_.max_bounces = 4; cy_.transparent_max_bounces = 24
    s.render.film_transparent = True; r = s.render; r.resolution_y = ALTO; r.resolution_x = int(round(ALTO * an / h / 8)) * 8; r.resolution_percentage = 100
    c.sensor_fit = 'VERTICAL'
    s.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    if os.environ.get('HILOS'): r.threads_mode = 'FIXED'; r.threads = int(os.environ['HILOS'])
    f = os.path.join(SAL, nombre.split('_LOD')[0] + '.png'); r.filepath = f
    bpy.ops.render.render(write_still=True, scene=s.name)
    print('ARBOL', nombre, r.resolution_x, 'x', ALTO, 'alto %.1f m' % h, flush=True)
    return dict(img=os.path.basename(f), alto=round(h, 2), ancho=round(h * r.resolution_x / ALTO, 2))


if __name__ == '__main__':
    os.makedirs(SAL, exist_ok=True); p, n = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
    json.dump([foto(a, b) for a, b in LISTA[p::n]], open(os.path.join(SAL, f'medidas_{p}.json'), 'w'))
