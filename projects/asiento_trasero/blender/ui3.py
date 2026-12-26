"""Capítulo 2 con la A: los modelos del dibujo de la pantalla (web/pantalla.js), en binario: el coche por piezas y las figuras lisas (de pie, detrás · sentada, dentro · tú, al volante).
    /opt/bpy/bin/python blender/ui3.py   → out/cap2A/ui/modelos.bin + modelos.json      (posición float32 ×3 y normal int8 ×4 por vértice, triángulos sueltos)"""
import json, math, os, sys, time
import bpy, numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import ui2
from ui2 import cono, elip, une, A3
from skimage.measure import marching_cubes
P0 = os.path.abspath(os.path.join(AQUI, '..')); O = os.path.join(P0, 'out', 'cap2A', 'ui'); os.makedirs(O, exist_ok=True)


def malla(f, lo, hi, h=.011):
    lo, hi = A3(*lo), A3(*hi); m = np.ceil((hi - lo) / h).astype(int) + 1; G = [lo[i] + np.arange(m[i]) * h for i in range(3)]; P = np.stack(np.meshgrid(*G, indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(q) for q in np.array_split(P, 12)]).reshape(m).astype(np.float32); V, F, _, _ = marching_cubes(d, 0., spacing=(h,) * 3, gradient_direction='ascent'); return V + lo, F


def sentado(cadera, hombro, cabeza, rod, pie, mano, codo, ancho=1., baja=0., e=1.):
    """Figura lisa sentada: puntos del coche en metros (x del centro aparte); rod, pie, mano, codo: (dx, y, z), en espejo a los dos lados."""
    cx = cadera[0]; ca, ho, ce = A3(*cadera), A3(*hombro), A3(*cabeza); n = math.radians(baja); L = lambda v, l: A3(cx + l * v[0], v[1], v[2])
    def f(P):
        Q = P - ce; Q = np.stack([Q[:, 0], Q[:, 1] * math.cos(n) + Q[:, 2] * math.sin(n), -Q[:, 1] * math.sin(n) + Q[:, 2] * math.cos(n)], 1); cab = une([elip(Q, A3(0, .006, .022) * e, A3(.077, .093, .098) * e), elip(Q, A3(0, -.022, -.048) * e, A3(.058, .066, .072) * e)], .02)
        m = (ca + ho) / 2; t = [elip(P, ho + A3(0, .0, -.11), A3(.168 * ancho, .105, .17) * e), elip(P, m, A3(.142 * ancho, .098, .19) * e), elip(P, ca + A3(0, 0, .04), A3(.165 * ancho, .125, .125) * e), cono(P, ho + A3(0, 0, .02), ce + (ho - ce) * .35, .056 * e, .050 * e)]
        for l in (1, -1):
            hh = ho + A3(l * .165 * ancho * e, 0, -.02); t += [cono(P, ho + A3(l * .05, 0, .0), hh, .056 * e, .056 * e), cono(P, hh, L(codo, l), .053 * e, .042 * e), cono(P, L(codo, l), L(mano, l), .038 * e, .027 * e), elip(P, L(mano, l), A3(.036, .044, .036) * e)]
            q = ca + A3(l * .085 * e, -.02, .01); t += [cono(P, q, L(rod, l), .088 * e, .062 * e), cono(P, L(rod, l), L(pie, l), .053 * e, .036 * e), cono(P, L(pie, l), L(pie, l) + A3(l * .012, -.155, -.035) * e, .040 * e, .030 * e)]
        return une([une(t, .034), cab], .016)
    pts = np.stack([ca, ho, ce] + [L(v, l) for v in (rod, pie, mano, codo) for l in (1, -1)]); return malla(f, pts.min(0) - .27, pts.max(0) + .20)


FIG = dict(ella_pie=lambda: ui2.maniqui(34, (0, 0), .88),
           ella=lambda: sentado((-.355, .845, .665), (-.355, 1.010, 1.055), (-.355, .955, 1.215), (.098, .425, .690), (.085, .330, .360), (.105, .600, .765), (.262, .865, .830), 1.12, 32, .95),
           tu=lambda: sentado((.38, .005, .640), (.38, .115, 1.060), (.38, .045, 1.235), (.120, -.420, .665), (.12, -.760, .370), (.165, -.490, .900), (.292, -.175, .830), 1.20, 4))
GR = [('rojo', ('MainReflectors Taillight', 'Diffusers Taillight', 'Diffuser TrunkTaillight', 'Reflector TrunkTaillight', 'Lightbulb')), ('fuera_', ('Taillight glass', 'Dashboard_Dashboard_0.001', 'Plane.049', 'Knobs', 'Stalks', 'Vents', 'Underbody', 'Exhaust', 'LeafCatcher', 'Emitters', 'Foglight', 'Plastic bits', 'Glovebox', 'CeilingConsole', 'Carpet', 'PlasticTrim')),
      ('dentro', ('Seat', 'Dashboard', 'CenterConsole', 'Steering', 'Floor', 'DoorPanel', 'RearShelf', 'Screen')), ('oscuro', ('Glass_', 'Glass ', 'glass', 'Windsheild', 'Grille', 'Black Glossy', 'Black Glass')), ('techo', ('Shell_Shell', 'SunRoof', 'RearviewMirror')), ('goma', ('Tire', 'rubber', 'Plastic', 'Rubber', 'Wiper')), ('rueda', ('Rim', 'Wheel', 'Brake', 'Caliper', 'Rotor', 'Disc'))]


if __name__ == '__main__':
    t0 = time.time(); bpy.ops.wm.open_mainfile(filepath=os.path.join(P0, 'out', 'coche2.blend')); B = {}; nom = {}
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render]:
        g = next((g for g, ks in GR if any(k in o.name for k in ks)), 'chapa'); nom.setdefault(g, []).append(o.name.split('_')[0])
        if g == 'fuera_': continue
        n = len(o.data.polygons); tope = 9000 if g in ('dentro',) else 7000 if g == 'chapa' else 3500
        if n > tope: m = o.modifiers.new('D', 'DECIMATE'); m.ratio = max(.03, tope / n)
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        k = len(me.loop_triangles); vi = np.empty(k * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(k * 3, np.int32); me.loop_triangles.foreach_get('loops', li); Nn = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', Nn); R = np.linalg.inv(M[:3, :3]).T; Nn = Nn.reshape(-1, 3) @ R.T; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
        B.setdefault(g, []).append((V[vi].astype(np.float32), Nn[li])); ev.to_mesh_clear()
    for n, f in FIG.items():
        V, F = f(); a, b, c = (V[F[:, i]] for i in range(3)); fn = np.cross(b - a, c - a); N = np.zeros_like(V)
        for i in range(3): np.add.at(N, F[:, i], fn)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; cen = V.mean(0); s = 1 if ((V - cen) * N).sum() > 0 else -1; B[n] = [(V[F.ravel()].astype(np.float32), N[F.ravel()] * s)]
    J, p = {}, 0
    with open(os.path.join(O, 'modelos.bin'), 'wb') as fo:
        for g, L in B.items():
            V = np.concatenate([v for v, _ in L]); N = np.concatenate([n for _, n in L]); q = np.zeros((len(N), 4), np.int8); q[:, :3] = np.clip(np.round(N * 127), -127, 127); J[g] = dict(n=len(V), pos=p, nor=p + V.nbytes, lo=V.min(0).round(3).tolist(), hi=V.max(0).round(3).tolist()); fo.write(V.tobytes()); fo.write(q.tobytes()); p += V.nbytes + q.nbytes
    json.dump(J, open(os.path.join(O, 'modelos.json'), 'w')); print({g: (j['n'] // 3, j['lo'], j['hi']) for g, j in J.items()}, f'{p / 1e6:.1f} MB en {time.time() - t0:.0f} s'); print({g: sorted(set(v))[:40] for g, v in nom.items() if g != 'x'})
