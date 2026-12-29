"""El auricular del vídeo, por dentro: veintitrés piezas con su sitio montado. 1 unidad = 2,5 mm; el eje es Z (la punta, arriba). construye() → {nombre: Pieza}.
Pieza.o = raíz; .P/.Q = montada; .alto = altura a la que descansa en la mesa; .QM = giro en la mesa (cara buena hacia arriba)."""
import json, math, os, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../../engine/blender'), R]
from plato import *
from mathutils import Quaternion as Qn, Vector as Ve, Euler as Eu, Matrix as Ma
TEX = os.path.join(R, '../out/tex'); HDRI = os.path.join(R, '../../../bomberados/plantillas/realismo/cache/ph/hdri/studio_small_09_2k.hdr')
ORO = (1., .69, .27); COBRE = (.96, .43, .20); sen, cos_, pi = math.sin, math.cos, math.pi
def giro(x=0, y=0, z=0): return Eu((math.radians(x), math.radians(y), math.radians(z))).to_quaternion()


# ---------- formas ----------
def curva(P, cerrada=False, k=7):
    """Perfil (r, z) con las esquinas redondeadas: P = [(r, z, radio), …]."""
    Q = []; n = len(P)
    for i, (x, y, *q) in enumerate(P):
        f = q[0] if q else 0.
        if f <= 0 or (not cerrada and i in (0, n - 1)): Q.append((x, y)); continue
        b = np.array([x, y], float); u = np.array(P[i - 1][:2], float) - b; v = np.array(P[(i + 1) % n][:2], float) - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u /= lu; v /= lv; an = math.acos(max(-1., min(1., float(u @ v))))
        if an > 3.1: Q.append((x, y)); continue
        d = min(f / math.tan(an / 2), lu * .49, lv * .49); g = d * math.tan(an / 2); c = b + (u + v) / np.linalg.norm(u + v) * g / math.sin(an / 2); a0 = math.atan2(*(b + u * d - c)[::-1]); a1 = math.atan2(*(b + v * d - c)[::-1]); e = (a1 - a0 + pi) % (2 * pi) - pi
        Q += [tuple(c + g * np.array([math.cos(a0 + e * j / k), math.sin(a0 + e * j / k)])) for j in range(k + 1)]
    return Q


def trazo(P, cerrada=False, k=9):
    """Perfil orgánico: una curva suave que pasa por los puntos (r, z); los que llevan un tercer número son esquinas redondeadas de ese tamaño."""
    if cerrada: i = next(i for i, p in enumerate(P) if len(p) > 2); P = P[i:] + P[:i + 1]
    E = [0] + [i for i, p in enumerate(P) if len(p) > 2 and 0 < i < len(P) - 1] + [len(P) - 1]; T = []
    for a, b in zip(E, E[1:]):
        q = np.array([p[:2] for p in P[a:b + 1]], float)
        if len(q) == 2: T.append(q); continue
        q = np.r_[[2 * q[0] - q[1]], q, [2 * q[-1] - q[-2]]]; L = []
        for i in range(1, len(q) - 2):                       # Catmull-Rom centrípeta: ni bultos ni lazos
            p0, p1, p2, p3 = q[i - 1:i + 3]; t0 = 0.; t1 = np.linalg.norm(p1 - p0) ** .5; t2 = t1 + np.linalg.norm(p2 - p1) ** .5; t3 = t2 + np.linalg.norm(p3 - p2) ** .5
            for t in np.linspace(t1, t2, k, endpoint=False): a1 = (t1 - t) / t1 * p0 + t / t1 * p1; a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2; a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3; b1 = (t2 - t) / t2 * a1 + t / t2 * a2; b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3; L.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
        T.append(np.array(L + [q[-2]]))
    def corta(q, f):
        """Quita f de largo del final de la línea q."""
        q = [np.array(x) for x in q]
        while len(q) > 1:
            d = np.linalg.norm(q[-1] - q[-2])
            if d > f: q[-1] = q[-1] + (q[-2] - q[-1]) * f / d; return np.array(q)
            f -= d; q.pop()
        return np.array(q)
    for i in range(len(T) - (0 if cerrada else 1)):
        j = (i + 1) % len(T); f = min(P[E[i + 1]][2] if len(P[E[i + 1]]) > 2 else P[0][2], .45 * min(np.linalg.norm(np.diff(T[i], axis=0), axis=1).sum(), np.linalg.norm(np.diff(T[j], axis=0), axis=1).sum())); c = T[i][-1].copy(); T[i] = corta(T[i], f); T[j] = corta(T[j][::-1], f)[::-1]; a, b = T[i][-1], T[j][0]; T[i] = np.r_[T[i], [(1 - u) ** 2 * a + 2 * u * (1 - u) * c + u * u * b for u in (.2, .4, .6, .8)]]
    R = np.concatenate(T); return [tuple(x) for i, x in enumerate(R) if i == 0 or np.linalg.norm(x - R[i - 1]) > 1e-4]


def gira(nombre, P, mat, padre=None, n=112, cerrada=False, suave=42):
    """Sólido de torno con las caras hacia fuera."""
    P = [p[:2] for p in P]; P = P + [P[0]] if cerrada else P; V, F, fila = [], [], []
    for r, z in (P[:-1] if cerrada else P):
        if r < 1e-5: fila.append([len(V)] * n); V.append((0, 0, z))
        else: fila.append(list(range(len(V), len(V) + n))); V += [(r * math.cos(2 * pi * j / n), r * math.sin(2 * pi * j / n), z) for j in range(n)]
    if cerrada: fila.append(fila[0])
    for a, b in zip(fila, fila[1:]):
        for j in range(n):
            q = [a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]]; q = [x for i, x in enumerate(q) if x not in q[:i]]
            if len(q) > 2: F.append(q)
    return cose(nombre, V, F, mat, padre, suave)


def cose(nombre, V, F, mat, padre=None, suave=42):
    bm = bmesh.new(); vs = [bm.verts.new(tuple(map(float, v))) for v in V]
    for f in F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return de_bm(nombre, bm, mat, suave, padre)


def cinta(nombre, P, ancho, alto, mat, padre=None, z=0., cerrada=False):
    """Pista plana que sigue los puntos (x, y): ancho y grueso constantes."""
    P = np.array(P, float); d = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    if not cerrada: d[0] = P[1] - P[0]; d[-1] = P[-1] - P[-2]
    d /= np.linalg.norm(d, axis=1)[:, None]; m = np.stack([-d[:, 1], d[:, 0]], 1) * ancho / 2; A, B = P + m, P - m; n = len(P); V = [(*a, z) for a in A] + [(*b, z) for b in B] + [(*a, z + alto) for a in A] + [(*b, z + alto) for b in B]; F = []
    for i in range(n if cerrada else n - 1): j = (i + 1) % n; F += [(i + 2 * n, j + 2 * n, j + 3 * n, i + 3 * n), (i, i + n, j + n, j), (i, j, j + 2 * n, i + 2 * n), (i + n, i + 3 * n, j + 3 * n, j + n)]
    return cose(nombre, V, F, mat, padre, 40)


def rr(w, h, r, cx=0, cy=0, n=8):
    P = []
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for k in range(n + 1): a = pi / 2 * (i + k / n); P.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return P
def aro_(r, cx=0, cy=0, n=32): return [(cx + r * math.cos(2 * pi * i / n), cy + r * math.sin(2 * pi * i / n)) for i in range(n)]
def plancha(nombre, L, z0, z1, bisel=.02, mat=None, padre=None, seg=3, suave=35):
    """Chapa con agujeros: L[0] = contorno; L[1:] = agujeros."""
    cu = D.curves.new(nombre, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; b = min(bisel, (z1 - z0) * .49); cu.extrude = (z1 - z0) / 2 - b; cu.bevel_depth = b; cu.bevel_resolution = seg - 1; cu.offset = -b
    for P in L: s = cu.splines.new('POLY'); s.points.add(len(P) - 1); s.points.foreach_set('co', np.c_[np.asarray(P, float), np.zeros(len(P)), np.ones(len(P))].astype(np.float32).ravel()); s.use_cyclic_u = True
    o = D.objects.new('_c', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); D.objects.remove(o); D.curves.remove(cu); me.name = nombre; me.transform(Ma.Translation((0, 0, (z0 + z1) / 2))); me.materials.clear()
    if mat: me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(suave)); return une(D.objects.new(nombre, me), padre)


def resta(o, cortes):
    """Agujeros de verdad: quita de la malla los sólidos de corte."""
    for c in cortes: m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'
    dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); v = o.data; o.data = me; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(38))
    for c in cortes: D.objects.remove(c)
    return o


# ---------- la boquilla va inclinada: el casco se dobla y lo de arriba sigue su eje ----------
ANG, Z0, Z1 = 17., .9, 3.0
_Z = np.linspace(0, 8, 801); _A = np.radians(ANG) * np.array([(lambda u: u * u * (3 - 2 * u))(min(1, max(0, (z - Z0) / (Z1 - Z0)))) for z in _Z]); _CX = np.r_[0, np.cumsum(np.sin(_A[:-1]) * .01)]; _CZ = np.r_[0, np.cumsum(np.cos(_A[:-1]) * .01)]
def eje(z):
    """Punto e inclinación del eje de la boquilla a la altura z."""
    return np.interp(z, _Z, _CX), np.interp(z, _Z, _CZ), np.interp(z, _Z, _A)
def boquilla(z): x, h, a = eje(z); return Ve((x, 0, h)), Eu((0, a, 0)).to_quaternion()
def forma(me, dobla=True):
    """De círculo a huevo suave (lo ancho) y, si es el casco, la boquilla doblada."""
    V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); r = np.hypot(V[:, 0], V[:, 1]); u = np.clip((r - 2.4) / 1.2, 0, 1); u = u * u * (3 - 2 * u); V[:, 0] *= 1 + .065 * u; V[:, 1] *= 1 - .035 * u
    if dobla: z = np.maximum(V[:, 2], 0); cx, cz, a = eje(z); q = V[:, 2] > 0; X = V[:, 0].copy(); V[:, 0] = np.where(q, cx + X * np.cos(a), X); V[:, 2] = np.where(q, cz - X * np.sin(a), V[:, 2])
    me.vertices.foreach_set('co', V.ravel()); me.update()


# ---------- materiales ----------
def tex(n, color=True):
    k = n + '.png'; im = D.images.get(k) or D.images.load(os.path.join(TEX, k)); im.name = k
    if not color: im.colorspace_settings.name = 'Non-Color'
    return im
def mapa(n, w, h): return n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Location': (.5, .5, 0), 'Scale': (1 / w, 1 / h, 1)}).outputs[0]


@guarda
def nacar(nombre, col=(.60, .625, .67), rayos=False):
    """Plástico nacarado con laca. rayos=True: el nodo X (0–1) lo vuelve cristal, como una radiografía."""
    n = Nodos(nombre); r = n.ruido(1.1, 3.); b = n('ShaderNodeBsdfPrincipled', {'Base Color': n.rampa(r, [(.3, [c * .97 for c in col]), (.7, [min(1, c * 1.03) for c in col])]), 'Roughness': .34, 'Subsurface Weight': .10, 'Subsurface Radius': (1., .9, .85), 'Subsurface Scale': .35, 'Coat Weight': 1., 'Coat Roughness': .035, 'Coat IOR': 1.55})
    for k, v in (('Thin Film Thickness', 330.), ('Thin Film IOR', 1.38)):
        if k in b.inputs: b.inputs[k].default_value = v
    if not rayos: return n.fin(b)
    g = n.mate('POWER', n('ShaderNodeLayerWeight', {0: .5}).outputs[1], 2.2); v = n('ShaderNodeMixShader', {0: n.mate('ADD', .025, n.mate('MULTIPLY', g, .55)), 1: n('ShaderNodeBsdfTransparent', {0: (.93, .96, 1.)}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Roughness': .03, 'Color': (.75, .86, 1.)}).outputs[0]}); x = n('ShaderNodeValue'); x.name = 'X'; x.outputs[0].default_value = 0.
    y = n('ShaderNodeValue'); y.name = 'Y'; y.outputs[0].default_value = 0.
    return n.fin(n('ShaderNodeMixShader', {0: y.outputs[0], 1: n('ShaderNodeMixShader', {0: x.outputs[0], 1: b.outputs[0], 2: v.outputs[0]}).outputs[0], 2: n('ShaderNodeBsdfTransparent').outputs[0]}))


@guarda
def silicona(nombre, col=(.46, .50, .56)):
    """Silicona translúcida: de frente se adivina lo de dentro; en las orillas, donde hay más grueso, se cierra."""
    n = Nodos(nombre); g = n('ShaderNodeLayerWeight', {0: .42}).outputs[1]; b = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': .33, 'Subsurface Weight': .5, 'Subsurface Radius': (1., .95, .9), 'Subsurface Scale': .6, 'Coat Weight': .35, 'Coat Roughness': .22, 'Normal': n.bulto(n.ruido(90., 2.), .03, .004)})
    return n.fin(n('ShaderNodeMixShader', {0: n.mate('ADD', .50, n.mate('MULTIPLY', n.mate('POWER', g, 1.3), .55), clamp=True), 1: n('ShaderNodeBsdfTransparent', {0: (.86, .90, .96)}).outputs[0], 2: b.outputs[0]}))


@guarda
def torneado(nombre, col, rug=.22, an=.75):
    """Metal torneado: el brillo gira como en un disco."""
    n = Nodos(nombre); p = n('ShaderNodeTexCoord').outputs['Object']; q = n('ShaderNodeSeparateXYZ', {0: p}).outputs; d = n('ShaderNodeVectorMath', {0: n('ShaderNodeCombineXYZ', {0: q[0], 1: q[1], 2: 0.}).outputs[0]}, operation='LENGTH').outputs[1]; r = n('ShaderNodeTexNoise', {'W': n.mate('MULTIPLY', d, 38.), 'Detail': 3.}, noise_dimensions='1D').outputs[0]
    t = n('ShaderNodeTangent', direction_type='RADIAL', axis='Z').outputs[0]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': 1., 'Roughness': n.mate('ADD', rug * .75, n.mate('MULTIPLY', r, rug * .5)), 'Anisotropic': an, 'Tangent': t, 'Normal': n.bulto(r, .06, .004)}))


@guarda
def malla_metal(nombre, esc=9.5, col=(.70, .71, .74)):
    """Rejilla tejida: hilos con relieve y huecos de verdad."""
    n = Nodos(nombre); q = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs; a, b = [n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', n.mate('MULTIPLY', x, esc)), .5)) for x in q[:2]]; h = n.mate('SUBTRACT', .5, n.mate('MINIMUM', a, b)); m = n.mate('GREATER_THAN', n.mate('MINIMUM', a, b), .27)
    return n.fin(n('ShaderNodeMixShader', {0: m, 1: n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': 1., 'Roughness': .24, 'Normal': n.bulto(h, .9, .05)}).outputs[0], 2: n('ShaderNodeBsdfTransparent').outputs[0]}))


@guarda
def silicio(nombre, img, w, h, rug=.15):
    """Silicio pulido: el dibujo del circuito y los colores que cambian con el ángulo. El nodo E lo enciende."""
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: mapa(n, w, h)}, image=tex(img), extension='EXTEND').outputs[0]; g = n('ShaderNodeLayerWeight', {0: .35}).outputs[1]; p = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs
    t = n.mate('ADD', n.mate('MULTIPLY', g, 2.3), n.mate('MULTIPLY', n.mate('ADD', p[0], p[1]), .30)); q = n('ShaderNodeMix', {0: .45, 6: c, 7: n('ShaderNodeHueSaturation', {'Hue': n.mate('FRACT', t), 'Color': (.95, .25, .30)}).outputs[0]}, data_type='RGBA'); q.blend_type = 'OVERLAY'
    e = n('ShaderNodeEmission', {0: c, 1: 0.}); e.name = 'E'; m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeBsdfPrincipled', {'Base Color': q.outputs[2], 'Metallic': .85, 'Roughness': rug, 'Coat Weight': .6, 'Coat Roughness': .05}).outputs[0], 1: e.outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m


@guarda
def circuito(nombre, img, mas, w, h):
    n = Nodos(nombre); u = mapa(n, w, h); s = n('ShaderNodeSeparateColor', {0: n('ShaderNodeTexImage', {0: u}, image=tex(mas, False), extension='EXTEND').outputs[0]}).outputs
    return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': n('ShaderNodeTexImage', {0: u}, image=tex(img), extension='EXTEND').outputs[0], 'Metallic': s[0], 'Roughness': n.mate('SUBTRACT', .36, n.mate('MULTIPLY', s[0], .16)), 'Coat Weight': .35, 'Coat Roughness': .12, 'Normal': n.bulto(s[1], .5, .006)}))


@guarda
def pelicula(nombre, col=(.98, .60, .36)):
    """Membrana: película finísima que deja pasar algo de luz y brilla como el cobre."""
    n = Nodos(nombre); g = n('ShaderNodeLayerWeight', {0: .45}).outputs[1]; b = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': .72, 'Roughness': .17, 'Coat Weight': .8, 'Coat Roughness': .04})
    for k, v in (('Thin Film Thickness', 420.), ('Thin Film IOR', 1.5)):
        if k in b.inputs: b.inputs[k].default_value = v
    return n.fin(n('ShaderNodeMixShader', {0: n.mate('ADD', .80, n.mate('MULTIPLY', g, .2)), 1: n('ShaderNodeBsdfTransparent', {0: (1., .80, .62)}).outputs[0], 2: b.outputs[0]}))


def brillo(nombre, col, f=0.):
    m = emite(nombre, col, f); return m


def mats():
    sil = silicona('silicona')
    return dict(nacar=nacar('nacar'), rayos=nacar('nacar rayos', rayos=True), sil=sil, naranja=liso('silicona naranja', (.95, .20, .035), .38, 0., Subsurface_Weight=.4, Subsurface_Radius=(1., .35, .12), Subsurface_Scale=.4), acero=torneado('acero torno', (.64, .65, .68), .20), cromo=liso('cromo', (.80, .81, .84), .07, 1.), cobre=liso('cobre', COBRE, .13, 1.), hilo=liso('hilo cobre', (.93, .37, .15), .20, 1., Coat_Weight=.6, Coat_Roughness=.05), oro=liso('oro', ORO, .17, 1.),
                champan=torneado('champan', (.98, .70, .46), .16, .85), negro=liso('epoxi', (.012, .012, .014), .40, grano=.05, esc=200.), goma=liso('goma', (.010, .010, .011), .7), grafito=liso('grafito', (.030, .032, .038), .42, grano=.04, esc=160.), ambar=liso('kapton', (.62, .25, .035), .22, 0., Coat_Weight=.6, Coat_Roughness=.06), blanco=liso('portador', (.62, .64, .68), .38), verde=liso('canto placa', (.02, .17, .12), .45), estano=liso('estano', (.80, .81, .83), .22, 1.),
                cera=liso('cera', (.44, .33, .21), .45), cera2=liso('cera2', (.055, .052, .055), .40), espejo=liso('niquel', (.86, .86, .88), .05, 1.), malla=malla_metal('malla'), peli=pelicula('membrana'), vidrio=liso('cristal negro', (.010, .006, .016), .05, 0., Coat_Weight=1., Coat_Roughness=.01), guia=liso('guia luz', (.92, .95, 1.), .16, 0., Transmission_Weight=.55, Subsurface_Weight=.3, Subsurface_Scale=.3), dado=silicio('dado', 'dado_soc', 1.42, 1.42), placa=circuito('placa', 'placa_r', 'placa_r_m', 6.2, 6.2), hueco=brillo('luz huecos', (1., .62, .22)))


# ---------- piezas ----------
class Pieza:
    def __init__(s, n, P=(0, 0, 0), Q=None, alto=0., QM=None): s.n = n; s.o = vacio(n); s.o.rotation_mode = 'QUATERNION'; s.P = Ve(P); s.Q = Q or Qn(); s.alto = alto; s.QM = QM or Qn(); s.o.location = s.P; s.o.rotation_quaternion = s.Q
VUELTA = giro(180)


def capsula(M, g, luz='mic luz'):
    """Micrófono: caja de metal con su agujerito, base verde y patas doradas. Mira a +z."""
    plancha('mic base', [rr(1.10, .84, .05)], 0, .07, .008, M['verde'], g); plancha('mic lata', [rr(1.04, .78, .10), aro_(.105, .24, 0, 24)], .07, .34, .045, M['oro'], g, 4); gira('mic fondo', [(0, .30), (.112, .30)], brillo(luz, (1., .55, .16)), g, 24).location = (.24, 0, 0)
    [caja('pata', (x, y, -.012), (.22, .20, .03), M['oro'], .006, g) for x in (-.36, .36) for y in (-.24, .24)]


def construye(M=None):
    M = M or mats(); Z = {}
    def p(n, *a, **k): Z[n] = z = Pieza(n, *a, **k); return z.o
    # --- por fuera ---
    c, q = boquilla(3.42); g = p('punta', c, q, .40)
    gira('silicona', trazo([(1.24, .0, .05), (1.24, 1.35), (1.14, 1.95), (1.20, 2.34), (1.46, 2.50), (1.88, 2.38), (2.36, 1.94), (2.70, 1.24), (2.84, .50), (2.79, -.06), (2.66, -.40, .04), (2.59, -.37, .03), (2.69, -.04), (2.73, .48), (2.59, 1.16), (2.24, 1.80), (1.84, 2.12), (1.58, 2.00), (1.46, 1.5), (1.45, .0, .05)], True), M['sil'], g, 128, True)
    c, q = boquilla(4.88); g = p('rejilla', c, q, .04); gira('tela', [(0, .035), (1.02, .035)], M['malla'], g, 64); gira('aro', curva([(1.0, -.02, .02), (1.0, .08, .02), (1.16, .08, .03), (1.16, -.02, .02)], True, 4), M['espejo'], g, 80, True)
    g = p('casco', (0, 0, 0), None, .0)
    o = gira('casco', trazo([(4.0, .02, .03), (4.0, .45), (3.87, 1.05), (3.43, 1.66), (2.74, 2.15), (2.02, 2.50), (1.52, 2.84), (1.25, 3.32), (1.17, 3.9), (1.17, 4.40, .05), (1.30, 4.50, .05), (1.30, 4.84, .06), (1.02, 4.84, .05), (.98, 3.4), (1.28, 2.70), (1.86, 2.28), (2.60, 1.92), (3.25, 1.47), (3.67, .94), (3.80, .42), (3.80, .02, .03)], True), M['nacar'], g, 144, True, 45); forma(o.data)
    o = gira('filete', trazo([(3.90, .035, .01), (4.035, .035, .03), (4.035, .16, .03), (3.90, .16, .01)], True), M['champan'], g, 144, True); forma(o.data)
    for a in (78, 102): a = math.radians(a); d = gira('contacto', trazo([(0, .10), (.16, .085), (.235, .03), (.25, -.05)]), M['oro'], g, 40); n_ = Ve((math.cos(a), math.sin(a), .42)).normalized(); d.rotation_mode = 'QUATERNION'; d.rotation_quaternion = n_.to_track_quat('Z', 'Y'); d.location = (3.90 * math.cos(a) * 1.06, 3.90 * math.sin(a) * .966, .98)
    b = plancha('marca', [aro_(.17, n=24)], 0, .012, .004, M['champan'], g); b.location = (-3.42, 0, 1.52); b.rotation_euler = (0, math.radians(-52), 0)
    g = p('trasera', (0, 0, 0), None, .03, VUELTA)
    o = gira('trasera', trazo([(3.97, -.02), (4.0, -.05, .02), (4.0, -.70), (3.92, -1.35), (3.67, -1.98), (3.22, -2.52), (2.74, -2.86), (2.40, -3.00), (2.30, -3.02, .05), (2.28, -2.84, .05), (0, -2.84)]) + curva([(0, -2.62), (2.45, -2.62, .3), (3.16, -2.34, .7), (3.63, -1.66, .8), (3.79, -.92, .5), (3.79, -.02, .03)], False, 7) + [(4.0 - .03, -.02)], M['rayos'], g, 144, False, 45); forma(o.data, False)
    H = []
    for i in range(5):                                       # los agujeritos: avellanados y siguiendo la curva
        a = math.radians(-90 + (i - 2) * 11.5); k = gira('corte', [(0, -.9), (.125, -.9), (.125, .13), (.24, .28), (.24, .6), (0, .6)], None, None, 28); n_ = Ve((.52 * math.cos(a), .52 * math.sin(a), -.855)).normalized(); k.rotation_mode = 'QUATERNION'; k.rotation_quaternion = n_.to_track_quat('Z', 'Y'); k.location = Ve((3.02 * math.cos(a) * 1.01, 3.02 * math.sin(a) * .985, -2.72)) + n_ * -.04; H.append((k, a, n_))
    bpy.context.view_layer.update(); resta(o, [k for k, _, _ in H]); lz = vacio('luz h', padre=g)
    for i, (_, a, n_) in enumerate(H): d = gira('luz hueco', [(0, 0), (.20, 0)], brillo('hueco%d' % i, (1., .55, .16)), lz, 20); d.rotation_mode = 'QUATERNION'; d.rotation_quaternion = n_.to_track_quat('Z', 'Y'); d.location = Ve((3.02 * math.cos(a), 3.02 * math.sin(a) * .985, -2.72)) - n_ * .30
    g = p('tapa', (0, 0, -2.86), None, 0., VUELTA); gira('tapa', curva([(0, -.30), (1.4, -.285), (2.06, -.235, .12), (2.20, -.10, .05), (2.20, 0, .03), (0, 0)], False, 6), M['champan'], g, 144)
    g = p('tactil', (0, 0, -2.60), None, .02, VUELTA); gira('poliimida', curva([(0, -.02), (2.02, -.02, .01), (2.02, .02, .01), (0, .02)], False, 3), M['ambar'], g, 96); t = np.linspace(0, 2 * pi * 9, 720); s = .30 + 1.52 * t / t[-1]; cinta('espiral', np.stack([s * np.cos(t), s * np.sin(t)], 1), .085, .022, M['cobre'], g, -.043); plancha('lengua', [rr(.70, .95, .10, 0, 2.35)], -.02, .02, .006, M['ambar'], g); [caja('contacto', (x, 2.60, -.028), (.07, .30, .016), M['oro'], .003, g) for x in np.linspace(-.24, .24, 5)]; caja('centro', (0, 0, -.035), (.30, .30, .03), M['oro'], .01, g)
    # --- por dentro, de arriba abajo ---
    c, q = boquilla(2.32); g = p('micro3', c, q, .03); capsula(M, g)
    g = p('junta', (0, 0, 1.42), None, .14); gira('junta', [(2.96 + .135 * math.cos(a), .135 * math.sin(a)) for a in np.linspace(0, 2 * pi, 20, endpoint=False)], M['naranja'], g, 112, True, 80)
    g = p('membrana', (0, 0, .98), None, .05); nr, na = 46, 168; V, F = [(0, 0, .42)], []
    for i in range(1, nr + 1):                               # cúpula, canal de la bobina y corona con pliegues en molinillo
        r = 2.58 * i / nr
        for j in range(na):
            a = 2 * pi * j / na; z = .42 * (1 - (r / 1.16) ** 2) ** .8 if r < 1.12 else .02 + .30 * math.sin(pi * min(1, (r - 1.12) / 1.18)) ** .8 if r < 2.30 else .02; k = max(0, min(1, (r - 1.18) / .18)) * max(0, min(1, (2.26 - r) / .18)); z += .034 * k * math.sin(26 * a + 2.6 * r * 1.6); V.append((r * math.cos(a), r * math.sin(a), z))
    F += [(0, 1 + j, 1 + (j + 1) % na) for j in range(na)] + [(1 + (i - 1) * na + j, 1 + i * na + j, 1 + i * na + (j + 1) % na, 1 + (i - 1) * na + (j + 1) % na) for i in range(1, nr) for j in range(na)]
    cose('peli', V, F, M['peli'], g, 180); gira('aro peli', curva([(2.46, -.05, .02), (2.46, .06, .02), (2.72, .06, .03), (2.72, -.05, .02)], True, 4), M['cobre'], g, 112, True)
    g = p('bobina', (0, 0, .42), None, .01); P = [(1.09, .0), (1.09, .56)]; nh = 9
    for i in range(nh): P += [(1.20 + .031 * math.sin(a), .56 - (i + .5) * .56 / nh + .031 * math.cos(a)) for a in np.linspace(.15, pi - .15, 7)]
    gira('bobina', P, M['hilo'], g, 96, True, 50); [tubo('hilo', [(1.22 * math.cos(a), 1.22 * math.sin(a), .1), (1.42 * math.cos(a + s * .10), 1.42 * math.sin(a + s * .10), .02), (1.72 * math.cos(a + s * .22), 1.72 * math.sin(a + s * .22), .06), (1.95 * math.cos(a + s * .25), 1.95 * math.sin(a + s * .25), .03)], .022, M['hilo'], g, 3) for a, s in ((1.45, 1), (1.69, -1))]
    g = p('iman', (0, 0, .10), None, 0.); gira('iman', curva([(0, 0), (.98, 0, .06), (.98, .78, .07), (0, .78)], False, 6), M['espejo'], g, 96)
    g = p('copa', (0, 0, -.12), None, 0.); o = gira('copa', curva([(0, .0), (1.34, .0, .08), (1.42, .16, .06), (2.45, .30, .10), (2.62, .80, .04), (2.74, .84, .03), (2.74, .94, .03), (2.56, .94, .03), (2.36, .42, .10), (1.44, .27, .05), (1.30, .27, .05), (1.30, .84, .04), (1.22, .84, .04), (1.22, .12, .06), (0, .12)], False, 5), M['acero'], g, 112)
    bpy.context.view_layer.update(); K = []
    for i in range(8): a = pi / 8 + pi / 4 * i; k = gira('corte', [(0, -.5), (.25, -.5), (.25, .7), (0, .7)], None, None, 24); k.location = (1.92 * math.cos(a), 1.92 * math.sin(a), .1); K.append(k)
    bpy.context.view_layer.update(); resta(o, K); plancha('lengueta', [rr(.80, .44, .06, 0, 2.60)], .945, .99, .01, M['verde'], g); [gira('gota', curva([(0, 0), (.11, 0), (.09, .05, .04), (0, .07)], False, 4), M['estano'], g, 24).__setattr__('location', (x, 2.62, .985)) for x in (-.2, .2)]
    g = p('bateria', (0, 0, -1.38), None, 0.); gira('lata', curva([(0, 0), (2.42, 0, .14), (2.58, .16, .10), (2.58, 1.02, .08), (2.50, 1.16, .05), (2.36, 1.18, .04), (2.32, 1.10, .03)], False, 6), M['acero'], g, 128); gira('aro bat', curva([(2.33, 1.02, .02), (2.33, 1.13, .02), (2.16, 1.13, .02), (2.16, 1.02, .02)], True, 4), M['naranja'], g, 112, True); gira('polo', curva([(2.17, 1.02), (2.17, 1.10, .03), (2.02, 1.16, .06), (0, 1.16)], False, 5), M['acero'], g, 112)
    [caja('mas', (0, 0, 1.163), s, M['grafito'], .003, g) for s in ((.95, .15, .010), (.15, .95, .0101))]; plancha('pletina', [rr(.42, 1.9, .08, 0, 2.0)], 1.165, 1.195, .006, M['espejo'], g).rotation_euler = (0, 0, math.radians(-38)); [gira('punto sold', curva([(0, 0), (.05, 0), (.04, .008), (0, .01)], False, 3), M['grafito'], g, 14).__setattr__('location', (math.sin(math.radians(38)) * r, math.cos(math.radians(38)) * r, 1.195)) for r in (1.35, 1.62)]
    g = p('antena', (0, 0, -1.76), None, 0.); gira('portador', curva([(2.78, 0, .04), (2.78, .26, .04), (3.34, .26, .05), (3.34, 0, .05)], True, 5), M['blanco'], g, 128, True); P = []; nm = 22
    for i in range(nm):                                      # la pista dorada va y viene alrededor del aro
        a0, a1 = [math.radians(20 + 320 * (i + k) / nm) for k in (0, 1)]; ra, rb = (2.88, 3.24) if i % 2 else (3.24, 2.88); P += [(rb * math.cos(a), rb * math.sin(a)) for a in np.linspace(a0 + .012, a1 - .012, 6)]
    cinta('pista', P, .075, .022, M['oro'], g, .256); [caja('toma', (3.06 * math.cos(math.radians(a)), 3.06 * math.sin(math.radians(a)), .272), (.30, .30, .03), M['oro'], .01, g, (0, 0, a)) for a in (12, 350)]
    g = p('placa', (0, 0, -1.86), None, 0., VUELTA); plancha('canto', [aro_(2.95, n=128)], -.07, 0., .012, M['verde'], g); o = gira('cara', [(0, -.0715), (2.93, -.0715)], M['placa'], g, 96); gira('cara b', [(2.93, .0015), (0, .0015)], M['placa'], g, 96)
    for d in json.load(open(TEX + '/placa_r.json')):         # la cara de los componentes mira hacia abajo (−z): en la mesa se le da la vuelta
        x, y, a, b, t, gi = d['x'], d['y'], d['a'], d['b'], d['t'], d['g']
        if t < 3: caja('pasivo', (x, y, -.071 - b * .42), (a * .52, b, b * .84), M[('cera', 'cera2', 'cera')[t]], .008, g, (0, 0, gi)); [caja('borne', (x + s * a * .39 * math.cos(math.radians(gi)), y + s * a * .39 * math.sin(math.radians(gi)), -.071 - b * .43), (a * .24, b * 1.02, b * .86), M['estano'], .010, g, (0, 0, gi)) for s in (-1, 1)]
        else: caja('integrado', (x, y, -.071 - .075), (a, b, .15), M[('negro', 'espejo', 'negro')[t - 3]], .015, g, (0, 0, gi))
    caja('zocalo', (0, 0, -.085), (1.86, 1.86, .03), M['oro'], .01, g)
    g = p('chip', (0, 0, -1.965), None, .05, VUELTA); caja('sustrato', (0, 0, -.05), (1.70, 1.70, .10), M['verde'], .015, g); plancha('marco chip', [rr(1.70, 1.70, .10), rr(1.46, 1.46, .05)], -.30, -.10, .03, M['oro'], g, 3); caja('silicio', (0, 0, -.18), (1.42, 1.42, .16), M['dado'], .008, g)
    [gira('bola', curva([(0, 0), (.055, .0), (.055, .04, .03), (0, .05)], False, 4), M['oro'], g, 12).__setattr__('location', (x, y, 0)) for x in np.linspace(-.66, .66, 7) for y in np.linspace(-.66, .66, 7) if max(abs(x), abs(y)) > .4]
    for i, s in enumerate((-1, 1)):                          # los dos micrófonos, justo detrás de los agujeritos (no salen en el círculo: es el secreto)
        a = math.radians(-90 + s * 15); g = p('micro%d' % (i + 1), Ve((2.52 * math.cos(a), 2.52 * math.sin(a), -2.10)), giro(180), .03); capsula(M, g, 'mic luz%d' % i)
    # --- pequeñas ---
    g = p('pines', (0, 3.18, -.66), giro(-90), .34); plancha('porta', [rr(1.70, .74, .30)], -.32, -.02, .05, M['negro'], g); [gira('pin', curva([(0, .30), (.17, .28, .08), (.22, .16, .05), (.22, -.02, .02), (.27, -.02, .02), (.27, -.34, .03), (0, -.34)], False, 5), M['oro'], g, 40).__setattr__('location', (x, 0, 0)) for x in (-.42, .42)]
    for n, a in (('iman1', 205), ('iman2', 335)): a = math.radians(a); g = p(n, (3.18 * math.cos(a), 3.10 * math.sin(a), -.95), None, 0.); gira('imancito', curva([(0, 0), (.42, 0, .05), (.42, .62, .06), (0, .62)], False, 5), M['espejo'], g, 56)
    g = p('ventana', (3.45, 0, -.70), giro(0, 90), .10); plancha('ventana', [rr(1.45, .78, .36)], -.10, .10, .05, M['vidrio'], g, 4); plancha('bisel v', [rr(1.60, .93, .44), rr(1.44, .77, .355)], -.09, .07, .02, M['champan'], g, 3)
    g = p('guia', (-3.36, 0, -.70), giro(0, -90), .16); plancha('guia', [rr(1.10, .50, .24)], -.16, .16, .08, M['guia'], g, 5)
    for z in Z.values(): z.o.location, z.o.rotation_quaternion = z.P, z.Q
    return Z, M


# ---------- escenario: un color liso y nada más ----------
FONDO = (.0085, .0110, .0168)


def liso_oscuro(col=FONDO, sombra=.62, f=.34, dist=3.4):
    """Fondo de un solo color (cámara) + plató de verdad para los reflejos; la mesa es del mismo color exacto y solo guarda la sombra de contacto."""
    w = D.worlds.new('plato'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); li = t.links.new
    def nd(k, **a): n = t.nodes.new(k); [setattr(n, x, y) for x, y in a.items()]; return n
    co = nd('ShaderNodeTexCoord'); mp = nd('ShaderNodeMapping'); mp.name = 'G'; li(co.outputs['Generated'], mp.inputs[0]); en = nd('ShaderNodeTexEnvironment', image=D.images.load(HDRI, check_existing=True)); li(mp.outputs[0], en.inputs[0]); a = nd('ShaderNodeBackground'); a.name = 'L'; a.inputs[1].default_value = f; li(en.outputs[0], a.inputs[0]); b = nd('ShaderNodeBackground'); b.inputs[0].default_value = (*col, 1)
    lp = nd('ShaderNodeLightPath'); ms = nd('ShaderNodeMixShader'); li(lp.outputs['Is Camera Ray'], ms.inputs[0]); li(a.outputs[0], ms.inputs[1]); li(b.outputs[0], ms.inputs[2]); li(ms.outputs[0], nd('ShaderNodeOutputWorld').inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 512
    n = Nodos('mesa'); ao = n('ShaderNodeAmbientOcclusion', samples=6); ao.inputs['Distance'].default_value = dist; k = n.mate('ADD', 1 - sombra, n.mate('MULTIPLY', n.mate('POWER', ao.outputs['AO'], 1.15), sombra)); v = n('ShaderNodeValue'); v.name = 'S'; v.outputs[0].default_value = 1.; m = n.fin(n('ShaderNodeEmission', {0: col, 1: n.mate('ADD', n.mate('MULTIPLY', k, v), n.mate('SUBTRACT', 1., v))})); m.cycles.emission_sampling = 'NONE'
    s = objeto('mesa', [(-900, -900, 0), (900, -900, 0), (900, 900, 0), (-900, 900, 0)], [(0, 1, 2, 3)], m, False); return w, s


def luces(e=1.):
    """Luces de producto colgadas de un eje que sigue a la cámara: principal arriba a la izquierda, contra fría, filo cálido y dos tiras largas que dibujan el contorno."""
    g = vacio('luces'); L = dict(alta=area('alta', (-19, -5, 25), (0, 0, 4), 9, 9500 * e, (1., .965, .92), padre=g), contra=area('contra', (13, 24, 17), (0, 0, 5), 11, 9000 * e, (.60, .80, 1.), 22, padre=g), filo=area('filo', (-24, 13, 9), (0, 0, 4), 8, 5600 * e, (1., .76, .52), 20, padre=g), baja=area('baja', (7, -27, 1.2), (0, 0, 9), 9, 3000 * e, (1., .93, .86), 5, padre=g))
    [panel(f'tira{i}', p, a, *q, padre=g) for i, (p, a, *q) in enumerate([((-20, 12, 40), (0, 0, 8), 6, 60, (.94, .97, 1.), 20.), ((24, 16, 34), (0, 0, 8), 4.5, 56, (.82, .91, 1.), 15.), ((-30, -12, 12), (0, 0, 5), 5, 46, (1., .88, .72), 4.5), ((26, -20, 9), (0, 0, 5), 4, 46, (.72, .86, 1.), 4.)])]
    for l in L.values(): l.visible_glossy = False
    return g, L
