"""«Asiento trasero 2» · los dibujos de la pantalla que enseña lo que el coche ve: el coche en gris, y personas como maniquíes lisos (cuerpo propio, hecho con funciones de distancia).
    /opt/bpy/bin/python blender/ui2.py coche [escala] [muestras]   → out/cap2/ui/coche.png  (RGBA, 16 bits)
    /opt/bpy/bin/python blender/ui2.py gente [escala] [muestras]   → out/cap2/ui/tu_NN.png (de pie y los pasos) y otra_N.png (la que está detrás, con la cabeza caída)
La cámara del dibujo es siempre la misma (CAM) y pantallas2.py la usa para pintar encima líneas, árboles y etiquetas."""
import json, math, os, sys, time
import bpy, numpy as np
from mathutils import Matrix, Vector
from skimage.measure import marching_cubes
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); O = os.path.join(P0, 'out', 'cap2', 'ui'); os.makedirs(O, exist_ok=True)
CAM = dict(ojo=(-6.4, 4.35, 3.55), a=(-.30, -.10, .62), fov=33., W=1800, H=2211)          # fov vertical
A3 = lambda *v: np.array(v, float)


def elip(P, c, r): q = P - c; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / np.square(r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cono(P, a, b, ra, rb): a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def une(ds, k): d = np.stack(ds); m = d.min(0); return m - k * np.log(np.exp(-(d - m) / k).sum(0))


def maniqui(baja=0., abre=(0., 0.), ancho=1., brazos=0.):
    """Persona lisa de 1,78 m que mira a −Y. baja: cabeza caída (grados); abre: cuánto se separa cada pierna (izquierda, derecha; grados)."""
    n, s = math.radians(baja), ancho; cu = A3(0, .012, 1.475); g = lambda v: cu + A3(v[0], v[1] * math.cos(n) - v[2] * math.sin(n), v[1] * math.sin(n) + v[2] * math.cos(n))          # la cabeza gira en el cuello
    def f(P):
        ce = g((0, -.022, .165)); Q = P - ce; Q = np.stack([Q[:, 0], Q[:, 1] * math.cos(n) + Q[:, 2] * math.sin(n), -Q[:, 1] * math.sin(n) + Q[:, 2] * math.cos(n)], 1); cab = une([elip(Q, A3(0, .006, .022), A3(.077, .093, .098)), elip(Q, A3(0, -.022, -.048), A3(.058, .066, .072))], .02)
        t = [elip(P, A3(0, .006, 1.275), A3(.168 * s, .108, .205)), elip(P, A3(0, .002, 1.075), A3(.138 * s, .096, .175)), elip(P, A3(0, .004, .945), A3(.158 * (1 + s) / 2, .106, .135)), cono(P, (0, .014, 1.42), g((0, -.006, .10)), .058, .050)]
        for i, l in enumerate((1, -1)):
            h = A3(l * .172 * s, .014, 1.398); co = h + A3(l * (.062 + .02 * brazos), .012, -.285); mu = co + A3(l * .010, -.050, -.245); t += [cono(P, (l * .06, .012, 1.425), h, .056, .057), cono(P, h, co, .049, .039), cono(P, co, mu, .038, .027), elip(P, mu + A3(l * .004, -.012, -.085), A3(.021, .038, .088))]
            a = math.radians(abre[i]); R = lambda v: A3(l * .088, .004, .915) + A3(l * (v[0] * math.cos(a) + -v[2] * math.sin(a)), v[1], v[0] * math.sin(a) + v[2] * math.cos(a)); ro, to = R((.012, -.006, -.415)), R((.016, .022, -.818)); t += [cono(P, R((0, -.004, 0)), ro, .076, .055), cono(P, ro, to, .054, .036), cono(P, to + A3(0, .006, -.045), to + A3(l * .012, -.185, -.062), .040, .031)]
        return une([une(t, .034), cab], .016)
    h = .0095; lo, hi = A3(-.52, -.32, -.03), A3(.52, .26, 1.84); m = np.ceil((hi - lo) / h).astype(int) + 1; G = [lo[i] + np.arange(m[i]) * h for i in range(3)]; P = np.stack(np.meshgrid(*G, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(q) for q in np.array_split(P, 12)]).reshape(m).astype(np.float32); V, F, _, _ = marching_cubes(d, 0., spacing=(h,) * 3, gradient_direction='ascent'); return V + lo, F


def arcilla(nombre, col, ru=.6, em=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru
    if em: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = em
    return m


def escena(s, esc, spp):
    s.render.engine = 'CYCLES'; c = bpy.data.cameras.new('ui'); o = bpy.data.objects.new('ui', c); s.collection.objects.link(o); o.location = CAM['ojo']; o.rotation_euler = (Vector(CAM['a']) - Vector(CAM['ojo'])).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(CAM['fov']); s.camera = o; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = int(CAM['W'] * esc), int(CAM['H'] * esc), 100; r.film_transparent = True; s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; r.use_motion_blur = False
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; s.view_settings.view_transform = 'Standard'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', 4)); r.use_compositing = False; r.use_border = r.use_crop_to_border = False
    for loc, e, t, hacia in (((-3.5, 1.5, 6.5), 420, 4.5, (0, 0, 0)), ((-7, -4, 3.2), 330, 2.4, (0, -.5, .8)), ((2.5, 5, 4.), 260, 2.5, (0, 0, .7))):
        l = bpy.data.lights.new('L', 'AREA'); l.energy = e; l.size = t; q = bpy.data.objects.new('L', l); q.location = loc; q.rotation_euler = (Vector(hacia) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(q)
    w = bpy.data.worlds.new('ui'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .22


def hacer(s, ruta): s.render.filepath = ruta; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    a = sys.argv[1:]; esc = float(a[1]) if len(a) > 1 else 1.; spp = int(a[2]) if len(a) > 2 else 24; t0 = time.time(); json.dump(CAM, open(os.path.join(O, 'cam.json'), 'w'))
    if a[0] == 'coche':
        bpy.ops.wm.open_mainfile(filepath=os.path.join(P0, 'out', 'coche2.blend')); s = bpy.context.scene; cla, osc, goma, rojo = arcilla('c1', (.33, .37, .43), .42), arcilla('c2', (.012, .016, .022), .12), arcilla('c3', (.045, .05, .058), .7), arcilla('c4', (.9, .05, .03), .4, 2.2)
        for o in list(bpy.data.objects):
            if o.type != 'MESH': continue
            n = o.name; m = osc if any(k in n for k in ('Glass_', 'glass', 'Windsheild', 'Grille', 'Black Glossy')) else goma if any(k in n for k in ('Tire', 'rubber', 'Underbody', 'Plastic')) else rojo if any(k in n for k in ('MainReflectors Taillight', 'Reflector TrunkTaillight', 'Diffusers Taillight', 'Diffuser TrunkTaillight')) else cla
            if any(k in n for k in ('Seat', 'Dashboard', 'Shell_Shell', 'Console', 'Steering', 'Carpet', 'Stalks', 'Vents', 'Knobs', 'Screen', 'Taillight glass')): bpy.data.objects.remove(o); continue
            o.data.materials.clear(); o.data.materials.append(m); [setattr(sl, 'material', m) for sl in o.material_slots]
        escena(s, esc, spp); hacer(s, os.path.join(O, 'coche.png')); print(f'COCHE {time.time() - t0:.1f} s')
    if a[0] == 'gente':
        bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; escena(s, esc, spp); m = arcilla('piel', (.42, .47, .54), .5)
        def poner(V, F, x, y, giro, tam):
            c, q = math.cos(giro), math.sin(giro); V = V * tam; V = np.stack([V[:, 0] * c - V[:, 1] * q + x, V[:, 0] * q + V[:, 1] * c + y, V[:, 2]], 1); me = bpy.data.meshes.new('p'); me.from_pydata(V.tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(m); o = bpy.data.objects.new('p', me); s.collection.objects.link(o); return o
        MIRA = math.pi / 2                                    # mirando al coche (+X)
        n = 12; r = s.render; r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = .52, .92, .22, .76          # solo donde están
        for i in range(n + 1):                                # un paso de lado, hacia la trasera del coche: 0 = donde estabas · 12 = donde acabas
            u = i / n; av = u * u * (3 - 2 * u); ab = math.sin(math.pi * u) * 15; ad = (ab * (1.25 if u < .5 else .75), ab * (.75 if u < .5 else 1.25)); V, F = maniqui(4, ad, brazos=math.sin(math.pi * u)); V[:, 2] -= .916 * (1 - math.cos(math.radians(ab))); o = poner(V, F, -1.22, -.62 + .62 * av, MIRA, 1.); hacer(s, os.path.join(O, f'tu_{i:02d}.png')); bpy.data.objects.remove(o)
        for k, (x, y, b) in enumerate(((-1.68, .10, 40), (-1.62, .08, 22))): V, F = maniqui(b, (0, 0), .88); o = poner(V, F, x, y, MIRA - .06, .925); hacer(s, os.path.join(O, f'otra_{k}.png')); bpy.data.objects.remove(o)
        print(f'GENTE {time.time() - t0:.1f} s')
