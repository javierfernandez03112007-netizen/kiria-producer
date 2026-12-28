"""El móvil del vídeo, entero y por dentro: unas sesenta piezas de verdad, cada una con su sitio (montado) y su sitio en el despiece. 1 unidad = 1 cm.
x = ancho, y = alto, z = grosor (la pantalla mira a +z). construye() → {nombre: pieza}; pieza.P0/Q0 montada, pieza.P1/Q1 en la torre del despiece."""
import json, math, os, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../../../engine/blender'), R]
from plato import *
from mathutils import Quaternion as Qn, Vector as Ve, Euler as Eu, Matrix as Ma
TEX = os.path.join(R, '../out/tex'); HDRI = os.path.join(R, '../../../bomberados/plantillas/realismo/cache/ph/hdri/studio_small_09_2k.hdr')
VERDE = (.004, .20, .235); ORO = (1., .69, .25)


def tex(n, color=True):
    k = n if '.' in n else n + '.png'; im = D.images.get(k) or D.images.load(os.path.join(TEX, k)); im.name = k
    if not color: im.colorspace_settings.name = 'Non-Color'
    return im


# ---------- formas ----------
def rr(w, h, r, cx=0, cy=0, n=8):
    P = []
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for k in range(n + 1): a = math.pi / 2 * (i + k / n); P.append((cx + sx * (w / 2 - r) + r * math.cos(a), cy + sy * (h / 2 - r) + r * math.sin(a)))
    return P
def aro_(r, cx=0, cy=0, n=32): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def plancha(nombre, L, z0, z1, bisel=.02, mat=None, padre=None, seg=2, suave=35):
    """Chapa con agujeros: L[0] = contorno; L[1:] = agujeros."""
    cu = D.curves.new(nombre, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; b = min(bisel, (z1 - z0) * .49); cu.extrude = (z1 - z0) / 2 - b; cu.bevel_depth = b; cu.bevel_resolution = seg - 1; cu.offset = -b
    for P in L: s = cu.splines.new('POLY'); s.points.add(len(P) - 1); s.points.foreach_set('co', np.c_[np.asarray(P, float), np.zeros(len(P)), np.ones(len(P))].astype(np.float32).ravel()); s.use_cyclic_u = True
    o = D.objects.new('_c', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); D.objects.remove(o); D.curves.remove(cu); me.name = nombre
    me.transform(Ma.Translation((0, 0, (z0 + z1) / 2))); me.materials.clear()
    if mat: me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(suave)); return une(D.objects.new(nombre, me), padre)
def cajas(nombre, C, mats, padre=None):
    """Muchas cajas en una sola malla: C = [(cx, cy, cz, sx, sy, sz, material)]."""
    b = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]) * .5; q = np.array([(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); C = np.array(C, float)
    V = (b[None] * C[:, None, 3:6] + C[:, None, :3]).reshape(-1, 3); F = (q[None] + 8 * np.arange(len(C))[:, None, None]).reshape(-1, 4); o = objeto(nombre, V, F, None, False, padre); [o.data.materials.append(m) for m in mats]; o.data.polygons.foreach_set('material_index', np.repeat(C[:, 6].astype(int), 6)); return o
def rejilla(nombre, w, h, nx, ny, f, mat, padre=None, grosor=0.):
    """Hoja z = f(x, y) con textura por coordenadas; grosor > 0 le da canto."""
    x, y = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(-h / 2, h / 2, ny)); z = f(x, y); V = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    if grosor:
        n = len(V); W = V - [0, 0, grosor]; b = np.r_[i[0, :-1], i[:-1, -1], i[-1, :0:-1], i[:0:-1, 0]]; c = np.roll(b, -1); F = np.r_[F, F[:, ::-1] + n, np.stack([b, b + n, c + n, c], -1)]; V = np.r_[V, W]
    return objeto(nombre, V, F, mat, True, padre, afilado=40)


# ---------- materiales ----------
def mapa(n, w, h, cx=0., cy=0., giro=0.):
    """Coordenadas 0–1 a partir de las del objeto (sirve para cualquier malla)."""
    return n('ShaderNodeMapping', {'Vector': n('ShaderNodeTexCoord').outputs['Object'], 'Location': (.5 - cx / w, .5 - cy / h, 0), 'Scale': (1 / w, 1 / h, 1)}).outputs[0]
@guarda
def impreso(nombre, img, w, h, cx=0., cy=0., rug=.4, metal=0., coat=0., brillo=1., bulto=0., mascara=None, espejo=False):
    n = Nodos(nombre); u = mapa(n, -w if espejo else w, h, -cx if espejo else cx, cy); c = n('ShaderNodeTexImage', {0: u}, image=tex(img), extension='EXTEND').outputs[0]
    if brillo != 1: c = n('ShaderNodeVectorMath', {0: c, 1: (brillo,) * 3}, operation='MULTIPLY').outputs[0]
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rug, 'Metallic': metal, 'Coat Weight': coat, 'Coat Roughness': .08})
    if mascara: s = n('ShaderNodeSeparateColor', {0: n('ShaderNodeTexImage', {0: u}, image=tex(mascara, False), extension='EXTEND').outputs[0]}); n.pon(b, 'Metallic', s.outputs[0]); n.pon(b, 'Roughness', n.mate('SUBTRACT', rug, n.mate('MULTIPLY', s.outputs[0], rug * .45))); n.pon(b, 'Normal', n.bulto(s.outputs[1], .35, .004))
    elif bulto: n.pon(b, 'Normal', n.bulto(n.ruido(160., 3.), bulto, .002))
    return n.fin(b)
@guarda
def pantalla_mat(nombre, img, w, h, f=2.2):
    """Pantalla encendida: imagen que da luz + cristal negro encima. Los nodos E (fuerza) y M (mezcla con la segunda imagen) se mueven desde fuera."""
    n = Nodos(nombre); u = mapa(n, w, h); a = n('ShaderNodeTexImage', {0: u}, image=tex(img), extension='EXTEND'); a.name = 'A'; b = n('ShaderNodeTexImage', {0: u}, image=tex(img), extension='EXTEND'); b.name = 'B'; x = n('ShaderNodeMix', {0: 0., 6: a.outputs[0], 7: b.outputs[0]}, data_type='RGBA'); x.name = 'M'; e = n('ShaderNodeEmission', {0: x.outputs[2], 1: f}); e.name = 'E'
    frente = n.mate('GREATER_THAN', n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Normal']}).outputs[2], .5); s = n('ShaderNodeBsdfPrincipled', {'Base Color': (.004, .004, .006), 'Roughness': .12}); m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeMixShader', {0: frente, 1: n('ShaderNodeEmission', {1: 0.}).outputs[0], 2: e.outputs[0]}).outputs[0], 1: s.outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def film(nombre, tinte=(.97, .99, 1.), lineas=0., col=(.55, .75, 1.)):
    """Lámina transparente; lineas > 0: rejilla del tacto."""
    n = Nodos(nombre); f = n.mate('MULTIPLY', n.mate('POWER', n('ShaderNodeLayerWeight', {0: .5}).outputs[1], 3.), .45); g = n('ShaderNodeMixShader', {0: n.mate('ADD', f, .02), 1: n('ShaderNodeBsdfTransparent', {0: tinte}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Roughness': .03, 'Color': (.30, .33, .36)}).outputs[0]})
    if lineas:
        s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}); L = [n.mate('LESS_THAN', n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', n.mate('MULTIPLY', s.outputs[i], lineas)), .5)), .022) for i in (0, 1)]; k = n('ShaderNodeValue'); k.name = 'G'; k.outputs[0].default_value = .5; g = n('ShaderNodeMixShader', {0: n.mate('MULTIPLY', n.mate('MAXIMUM', *L), k), 1: g.outputs[0], 2: n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': 1., 'Roughness': .25}).outputs[0]})
    return n.fin(g)
@guarda
def difusor(nombre, f=1.):
    n = Nodos(nombre); e = n('ShaderNodeEmission', {0: (.86, .93, 1.), 1: f}); e.name = 'E'; arr = n.mate('GREATER_THAN', n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Normal']}).outputs[2], .5); m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeMixShader', {0: arr, 1: n('ShaderNodeEmission', {1: 0.}).outputs[0], 2: e.outputs[0]}).outputs[0], 1: n('ShaderNodeBsdfPrincipled', {'Base Color': (.40, .43, .47), 'Roughness': .30}).outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def silicio(nombre, img, w, h, irisa=1., rug=.16):
    """Silicio pulido con el dibujo del circuito y los colores que cambian con el ángulo (como un CD)."""
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: mapa(n, w, h)}, image=tex(img), extension='EXTEND').outputs[0]; g = n('ShaderNodeLayerWeight', {0: .35}).outputs[1]; p = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs
    t = n.mate('ADD', n.mate('MULTIPLY', g, 2.3), n.mate('MULTIPLY', n.mate('ADD', p[0], p[1]), .22)); h_ = n('ShaderNodeHueSaturation', {'Hue': n.mate('FRACT', t), 'Color': (.95, .25, .30)}).outputs[0]; q = n('ShaderNodeMix', {0: .42 * irisa, 6: c, 7: h_}, data_type='RGBA'); q.blend_type = 'OVERLAY'
    s = n('ShaderNodeBsdfPrincipled', {'Base Color': q.outputs[2], 'Metallic': .85, 'Roughness': rug, 'Coat Weight': .6, 'Coat Roughness': .05}); e = n('ShaderNodeEmission', {0: c, 1: 0.}); e.name = 'E'; m = n.fin(n('ShaderNodeAddShader', {0: s.outputs[0], 1: e.outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
@guarda
def vidrio(nombre, base=.05, f=.55, tinte=(.97, .99, .995)):
    n = Nodos(nombre); g = n.mate('POWER', n('ShaderNodeLayerWeight', {0: .5}).outputs[1], 3.2); return n.fin(n('ShaderNodeMixShader', {0: n.mate('ADD', base, n.mate('MULTIPLY', g, f)), 1: n('ShaderNodeBsdfTransparent', {0: tinte}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Roughness': .02, 'Color': (.34, .37, .40)}).outputs[0]}))
def mats():
    M = dict(tapa=liso('plastico verde', VERDE, .30, 0., grano=.03, esc=240., Coat_Weight=1., Coat_Roughness=.06), marco=liso('marco', (.02, .26, .29), .28, .75), dentro=liso('dentro', (.018, .020, .024), .55, grano=.08, esc=120.), negro=liso('epoxi', (.012, .012, .014), .42, grano=.05, esc=200.), canto=emite('canto vidrio', (.45, .86, 1.), .32), goma=liso('goma', (.010, .010, .011), .8), acero=acero('acero fino', (.66, .67, .69), .20), acero2=acero('acero mate', (.55, .56, .58), .34, raya=(40, 1, 1)), oro=liso('oro', ORO, .20, 1.), cobre=liso('cobre', (.95, .44, .22), .24, 1.), estano=liso('estano', (.80, .81, .83), .22, 1.), cera=liso('cera', (.45, .34, .22), .5), cera2=liso('cera2', (.30, .26, .22), .5), verdeplaca=liso('canto placa', (.015, .16, .10), .5), blanco=liso('blanco', (.8, .82, .84), .4), ambar=liso('kapton', (.65, .28, .04), .25, Coat_Weight=.5), grafito=liso('grafito', (.030, .031, .034), .38, .35, grano=.12, esc=90.), cristal=vidrio('vidrio'), tactil=film('tactil', lineas=1.25), polar=film('polar', (.55, .58, .66)), lente=cristal('lente', 1.7, (.93, .97, 1.), .02), rojo=liso('rojo', (.55, .02, .02), .4))
    return M


# ---------- piezas sueltas ----------
def tornillo(M, padre=None, largo=.30):
    g = vacio('tornillo', padre=padre); P = [(0, .055), (.095, .055), (.115, .035), (.115, 0), (.058, -.005)]
    for i in range(9): z = -.02 - i * largo / 9; P += [(.058, z), (.044, z - largo / 18)]
    P += [(.03, -largo - .02), (0, -largo - .03)]; torno('rosca', P, M['acero'], 20, g, 30); cajas('cruz', [(0, 0, .050, .135, .030, .022, 0), (0, 0, .050, .030, .135, .022, 0)], [M['goma']], g); return g
def lentes(M, r, padre, n=5):
    """Óptica de una cámara: aros y vidrios que se separan a lo largo del eje (miran a −z). Devuelve [(objeto, sitio montado, sitio abierto)]."""
    L = []; z = 0.
    for i in range(n):
        g = vacio('vidrio', padre=padre); q = r * (.92 - .07 * i); c = [.16, -.10, .13, -.14, .09][i % 5]; a = [(j / 10 * q, -c * (1 - (j / 10) ** 2) * q) for j in range(11)]; b = [(j / 10 * q, .10 * r + c * .6 * (1 - (j / 10) ** 2) * q) for j in range(10, -1, -1)]; o = torno('cristal', a + b, M['lente'], 40, g, 50); torno('aro', [(q, -.05 * r), (q * 1.12, -.05 * r), (q * 1.12, .16 * r), (q, .16 * r), (q, -.05 * r)], M['negro'] if i % 2 else M['acero2'], 40, g, 40); L.append((g, Ve((0, 0, -.02 + i * .03)), Ve((0, 0, -3.45 + i * .62))))
    return L
@guarda
def epoxi(nombre, img, w, h, cx=0., cy=0.):
    """Resina negra de chip: casi no refleja de frente; el láser queda claro. El nodo E la enciende por dentro (oro)."""
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: mapa(n, w, h, cx, cy)}, image=tex(img), extension='EXTEND').outputs[0]; b = n('ShaderNodeBsdfPrincipled', {'Base Color': n('ShaderNodeVectorMath', {0: c, 1: (.62,) * 3}, operation='MULTIPLY').outputs[0], 'Roughness': .38, 'Specular IOR Level': .22, 'Normal': n.bulto(n.ruido(160., 3.), .08, .002)}); l = n.mate('GREATER_THAN', n('ShaderNodeSeparateColor', {0: c}).outputs[0], .10); e = n('ShaderNodeEmission', {0: ORO, 1: 0.}); e.name = 'E'
    m = n.fin(n('ShaderNodeAddShader', {0: b.outputs[0], 1: n('ShaderNodeMixShader', {0: l, 1: n('ShaderNodeEmission', {1: 0.}).outputs[0], 2: e.outputs[0]}).outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
def memoria(M, padre=None, tapa=True):
    """El protagonista: 11,5 × 13 mm. Base con contactos dorados y cuerpo negro grabado; mira a +z, los contactos a −z."""
    g = vacio('memoria', padre=padre); caja('base mem', (0, 0, .014), (1.15, 1.30, .028), M['verdeplaca'], .004, g)
    if tapa: o = caja('cuerpo mem', (0, 0, .066), (1.15, 1.30, .076), epoxi('epoxi mem', 'm_mem', 1.15, 1.30), .012, g, seg=3); g['cuerpo'] = o.name
    r = .019; V, F = [], []; a = np.arange(10) * 2 * math.pi / 10; an = [(1., 0.), (.82, -.6), (.38, -.95)]; X = [(x, y) for x in np.linspace(-.50, .50, 15) for y in np.linspace(-.575, .575, 17) if not (abs(x) < .15 and abs(y) < .20)]
    for x, y in X:
        k = len(V)
        for u, z in an: V += [(x + r * u * math.cos(t), y + r * u * math.sin(t), z * r * 1.05) for t in a]
        V.append((x, y, -r * 1.08)); F += [(k + i * 10 + j, k + (i + 1) * 10 + j, k + (i + 1) * 10 + (j + 1) % 10, k + i * 10 + (j + 1) % 10) for i in range(2) for j in range(10)] + [(k + 20 + j, k + 30, k + 20 + (j + 1) % 10) for j in range(10)]
    objeto('contactos', V, F, M['oro'], True, g); return g
def bateria_(M, img, hinchada=0., padre=None):
    g = vacio('bateria', padre=padre); w, h, t = 5.9, 7.35, .42
    def f(s): return lambda x, y: s * (t / 2 * (np.clip(1 - np.abs(x / (w / 2)) ** 9, 0, 1) * np.clip(1 - np.abs(y / (h / 2)) ** 11, 0, 1)) ** .28 + hinchada * np.cos(x / w * math.pi) ** 1.2 * np.cos(y / h * math.pi) ** 1.1)
    m = impreso('funda ' + img, img, w, h, rug=.34, bulto=.12, coat=.25); u = np.linspace(-1, 1, 44); ux = np.sign(u) * np.abs(u) ** .75
    for s in (1, -1):
        x, y = np.meshgrid(ux * w / 2, ux * h / 2); z = f(s)(np.clip(x, -w / 2, w / 2), np.clip(y, -h / 2, h / 2)); V = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange(44 * 44).reshape(44, 44); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); objeto('funda', V, F if s > 0 else F[:, ::-1], m if s > 0 else M['grafito'], True, g)
    caja('terraza', (0, h / 2 + .13, -.02), (5.5, .30, .20), M['ambar'], .03, g); caja('cinta bat', (.25, h / 2 + .42, .10), (.80, .52, .02), M['ambar'], .004, g); caja('clavija', (.25, h / 2 + .62, .13), (.95, .24, .06), M['negro'], .01, g); cajas('patillas', [(-.13 + i * .095, h / 2 + .62, .162, .05, .16, .006, 0) for i in range(9)], [M['oro']], g); return g
def tira(nombre, P, ancho, mat, padre=None, n=60, grosor=.014):
    """Cinta plana que sigue los puntos P = [(x, y, z)], con textura a lo largo."""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], n); Q = np.stack([np.interp(t, d, P[:, i]) for i in range(3)], -1)
    for _ in range(3): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    T = np.gradient(Q, axis=0); L = np.cross(T, [0, 0, 1.]); L[:] = np.where(np.linalg.norm(L, axis=1, keepdims=True) > 1e-6, L, [1., 0, 0]); L /= np.linalg.norm(L, axis=1, keepdims=True); N_ = np.cross(L, T); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); V = []
    for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1)): V.append(Q + L * a * ancho / 2 - N_ * b * grosor)
    V = np.stack(V, 1).reshape(-1, 3); F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple(4 * (n - 1) + j for j in range(4))]; uv = np.array([(s, i / (n - 1)) for i in range(n) for s in (0, 1, 1, 0)]); return objeto(nombre, V, F, mat, True, padre, uv=uv, afilado=50)
@guarda
def cinta_mat(nombre):
    n = Nodos(nombre); c = n('ShaderNodeTexImage', {0: n('ShaderNodeTexCoord').outputs['UV']}, image=tex('cinta')).outputs[0]; return n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Metallic': .35, 'Roughness': .28, 'Coat Weight': .7, 'Coat Roughness': .1}))


# ---------- el móvil ----------
class Pieza:
    def __init__(s, o, p0, p1, g1=(0, 0, 0), d=0.): s.o = o; s.P0 = Ve(p0); s.Q0 = Qn(); s.P1 = Ve(p1); s.Q1 = Eu([math.radians(a) for a in g1]).to_quaternion(); s.d = d; o.rotation_mode = 'QUATERNION'; o.location = p0


def construye(bat='bateria', hinchada=0., ligero=False):
    M = mats(); J = json.load(open(TEX + '/placa.json')); raiz = vacio('movil'); raiz.rotation_mode = 'QUATERNION'; Z = {}
    def pz(n, o, p0, p1, g1=(0, 0, 0), d=0.): Z[n] = Pieza(o, p0, p1, g1, d); return o
    def grupo(n, p0, p1, g1=(0, 0, 0), d=0.): return pz(n, vacio(n, padre=raiz), p0, p1, g1, d)
    # pantalla: vidrio, tacto, imagen, luz y espejo
    g = grupo('vidrio', (0, 0, .40), (0, 0, 13.2), d=.0); plancha('vidrio_', [rr(7.32, 16.02, .95)], -.035, .035, .018, M['cristal'], g, 3); plancha('canto', [rr(7.335, 16.035, .957), rr(7.29, 15.99, .935)], -.012, .012, .003, M['canto'], g, 2); plancha('borde', [rr(7.26, 15.96, .92), rr(6.72, 15.05, .55, 0, .06), ], -.043, -.037, .001, M['goma'], g)
    g = grupo('tactil', (0, 0, .335), (0, 0, 11.6), d=.03); plancha('tactil_', [rr(6.86, 15.3, .6)], -.008, .008, .002, M['tactil'], g); tira('cinta tactil', [(1.6, -7.6, 0), (1.6, -7.9, -.05), (1.6, -8.0, -.35), (1.6, -7.4, -.45)], .5, cinta_mat('flex'), g, 24)
    g = grupo('imagen', (0, 0, .305), (0, 0, 10.0), d=.06); o = plancha('imagen_', [rr(6.80, 15.2, .6)], -.012, .012, .003, pantalla_mat('imagen', 'inicio', 6.8, 14.72), g); tira('cinta pantalla', [(-1.2, -7.55, 0), (-1.2, -7.95, -.05), (-1.2, -8.05, -.4), (-1.2, -7.2, -.55)], 1.9, cinta_mat('flex'), g, 24)
    g = grupo('luz', (0, 0, .275), (0, 0, 8.4), d=.09); plancha('luz_', [rr(6.78, 15.1, .6)], -.012, .012, .003, difusor('difusor', 1.1), g)
    g = grupo('espejo', (0, 0, .240), (0, 0, 6.9), d=.12); plancha('espejo_', [rr(6.80, 15.2, .6)], -.016, .016, .004, liso('espejo', (.46, .48, .52), .13, 1.), g); cajas('leds', [(-3.0 + i * .5, -7.45, .035, .28, .10, .05, 0) for i in range(13)], [emite('led', (.80, .90, 1.), 7.)], g)
    # chapa que protege la placa
    g = grupo('chapa', (0, 0, .185), (0, .2, 5.0), (0, 0, 0), .15); con = [(-3.4, 2.8), (3.4, 2.8), (3.4, 4.3), (1.0, 4.5), (.9, 7.65), (-3.2, 7.65), (-3.4, 7.4)]; plancha('chapa_', [con, aro_(.13, -3.1, 3.1, 16), aro_(.13, 3.1, 3.1, 16), aro_(.13, -3.0, 7.3, 16), rr(1.4, .5, .12, 0, 3.3), rr(.9, .34, .1, -1.9, 7.2)], -.012, .012, .006, M['acero2'], g); plancha('grafito chapa', [rr(3.3, 3.0, .15, -1.3, 5.4)], .013, .018, .002, M['grafito'], g)
    # placa principal
    g = grupo('placa', (0, 0, .02), (0, .0, 2.6), d=.20); X0, X1, Y0, Y1 = J['marco']; con = [(X0 + .1, Y0), (X1 - .1, Y0), (X1, Y0 + .1), (X1, 4.35), (3.0, 4.4), (1.15, 4.4), (1.0, 4.55), (1.0, Y1 - .1), (.9, Y1), (X0 + .3, Y1), (X0, Y1 - .3), (X0, 5.6), (X0 + .12, 5.5), (X0 + .12, 5.1), (X0, 5.0), (X0, Y0 + .1)]
    w, h = X1 - X0, Y1 - Y0; pm = impreso('placa', 'placa', w, h, (X0 + X1) / 2, (Y0 + Y1) / 2, rug=.36, mascara='placa_m', coat=.35); plancha('placa_', [con, aro_(.11, -3.1, 3.1, 16), aro_(.11, 3.1, 3.1, 16), aro_(.11, -3.0, 7.3, 16)], -.045, .045, .008, pm, g)
    C = []; T = {0: (1, .06), 1: (2, .05), 2: (3, .045), 3: (4, .085)}
    for s in J['smd']:
        a, b, m, z = s['a'], s['b'], *T[s['t']]; lar = a > b; C.append((s['x'], s['y'], .045 + z / 2, a * (.5 if lar else 1), b * (1 if lar else .5), z, m))
        for e in (-1, 1): C.append((s['x'] + (e * a * .37 if lar else 0), s['y'] + (0 if lar else e * b * .37), .045 + z / 2, a * (.27 if lar else 1.02), b * (1.02 if lar else .27), z * 1.04, 0))
    cajas('smd', C, [M['estano'], M['cera'], M['cera2'], M['negro'], M['grafito']], g)
    for n, (x, y, a, b) in J['con'].items(): caja(n, (x, y, .085), (a, b, .08), M['negro'], .012, g); lar = a > b; k = int(max(a, b) / .07); cajas(n + 'p', [(x + ((i + .5) / k - .5) * a * .9, y + e * b * .30, .127, .03, b * .22, .006, 0) if lar else (x + e * a * .30, y + ((i + .5) / k - .5) * b * .9, .127, a * .22, .03, .006, 0) for i in range(k) for e in (-1, 1)], [M['oro']], g)
    for n, (x, y, a, b) in J['latas'].items(): caja(n, (x, y, .12), (a, b, .15), M['acero'], .025, g); cajas(n + 'a', [(x - a / 2 + .2 + i * .17, y - b / 2 + .2 + j * .17, .196, .06, .06, .002, 0) for i in range(int((a - .3) / .17)) for j in range(int((b - .3) / .17))], [M['goma']], g)
    z0 = .02 + .045
    for n, (x, y, a, b) in J['chips'].items():
        if n in ('soc', 'mem'): continue
        q = grupo(n, (x, y, z0), (x * 1.25, 4.5 + (y - 5.2) * 1.5, 3.9 + .35 * math.sin(x * 9)), (12 * math.sin(y * 7), 12 * math.cos(x * 5), 0), .22); caja(n + '_', (0, 0, .045), (a, b, .085), impreso('m_' + n, 'm_' + n, a, b, rug=.4, bulto=.1), .012, q, seg=2)
    # procesador: base, dado de silicio y tapa
    x, y, a, b = J['chips']['soc']; q = grupo('soc', (x, y, z0), (-2.2, 3.2, 4.1), (0, 0, 0), .24); caja('soc base', (0, 0, .018), (a, b, .036), M['verdeplaca'], .004, q); cajas('soc oro', [((i - 11.5) * .058, (j - 11.5) * .058, .037, .024, .024, .003, 0) for i in range(24) for j in range(24) if max(abs(i - 11.5), abs(j - 11.5)) > 9.5], [M['oro']], q); d_ = caja('dado', (0, 0, .055), (1.02, 1.02, .036), silicio('dado soc', 'dado_soc', 1.02, 1.02, .55, .22), .003, q); d_['es'] = 1; t_ = vacio('soc tapa', (0, 0, .036), q); t_.rotation_mode = 'QUATERNION'; caja('soc tapa_', (0, 0, .048), (a, b, .092), impreso('epoxi soc', 'm_soc', a, b, rug=.36, bulto=.1), .012, t_, seg=3); Z['soc'].tapa = t_
    x, y, a, b = J['chips']['mem']; g = memoria(M, raiz); pz('mem', g, (x, y, z0 + .018), (.9, 5.3, 4.4), (14, -10, 6), .26)
    # batería, cinta central, placa de abajo, altavoz, motor
    g = bateria_(M, bat, hinchada, raiz); pz('bateria', g, (0, -1.55, -.10), (0, -2.2, .1), d=.30); g = grupo('cinta', (-2.0, 0, .13), (-2.6, -.6, 1.7), (0, 0, 0), .24); tira('cinta_', [(-.95, 3.35, .03), (-.95, 2.7, .04), (0, 2.2, .02), (0, -5.0, .02), (0, -5.6, -.05), (0, -6.0, -.04)], .72, cinta_mat('flex'), g, 70)
    g = grupo('placa2', (0, -6.6, -.10), (0, -6.6, -1.0), d=.34); plancha('placa2_', [[(-3.4, -.95), (3.4, -.95), (3.4, .0), (.9, .1), (.8, 1.05), (-3.4, 1.05)], aro_(.11, -3.1, .75, 16), aro_(.11, 3.1, -.65, 16)], -.04, .04, .008, impreso('placa2', 'placa', w, h, 0, 1.8, rug=.36, mascara='placa_m', coat=.35), g)
    c = vacio('usb', (0, -.72, .10), g); plancha('usb_', [rr(.90, .32, .155, 0, 0, 10), rr(.82, .24, .115, 0, 0, 10)], -.38, .38, .012, M['acero'], c).rotation_euler = (math.pi / 2, 0, 0); caja('lengua', (0, .0, 0), (.62, .62, .07), M['negro'], .01, c); cajas('usb p', [(-.25 + i * .055, -.05, e * .037, .025, .5, .004, 0) for i in range(10) for e in (-1, 1)], [M['oro']], c)
    g = grupo('altavoz', (2.1, -5.95, -.06), (2.9, -7.0, .9), (10, 16, 0), .36); caja('altavoz_', (0, 0, 0), (2.5, 1.35, .36), M['negro'], .06, g, seg=3); plancha('membrana', [rr(1.7, .85, .3)], .181, .20, .008, M['acero2'], g); plancha('membrana2', [rr(1.35, .55, .2)], .20, .215, .006, M['grafito'], g)
    g = grupo('motor', (-2.6, -6.15, .0), (-3.7, -7.0, 1.0), (-14, 12, 0), .38); torno('motor_', [(0, .13), (.46, .13), (.50, .10), (.50, -.12), (0, -.12)], M['acero'], 48, g, 30); tira('motor c', [(.4, 0, -.12), (.9, .1, -.1), (1.3, .5, -.1)], .22, cinta_mat('flex'), g, 16)
    # cámaras
    g = grupo('camaras', (2.15, 6.02, -.14), (3.0, 6.4, -1.6), (0, 0, 0), .40); plancha('soporte', [rr(2.25, 3.55, .22), ], .04, .10, .015, M['acero2'], g); plancha('pegatina', [rr(1.5, 1.0, .06, 0, .9)], .101, .106, .002, M['blanco'], g); tira('cinta cam', [(-.4, -.4, .06), (-1.0, -.42, .08), (-1.55, -.42, .16)], .85, cinta_mat('flex'), g, 24); Z['camaras'].opt = []
    for i, (yy, rad) in enumerate([(1.08, .50), (-.02, .50), (-1.10, .40)]):
        c = vacio('barril', (0, yy, 0), g); torno('barril_', [(rad * .80, -.34), (rad, -.34), (rad, -.05), (rad * 1.12, -.05), (rad * 1.12, .05), (0, .05)], M['negro'], 48, c, 30); torno('fondo', [(0, -.02), (rad * .82, -.02), (rad * .82, -.33)], M['goma'], 40, c, 30); torno('anillo', [(rad * .80, -.345), (rad * .98, -.345), (rad * .98, -.355), (rad * .80, -.355), (rad * .80, -.345)], M['acero'], 48, c, 30); l = lentes(M, rad * .74, c, 5 if i == 0 else 2); [setattr(o, 'location', p) for o, p, _ in l]
        if i == 0: Z['camaras'].opt = l; s = caja('sensor', (0, 0, .03), (.62, .50, .02), silicio('sensor', 'dado_mem', .62, .5, 1.6, .1), .003, c); Z['camaras'].sensor = s
        else: [setattr(o, 'location', p * .6 + Ve((0, 0, -.14))) for o, p, _ in l]
    g = grupo('selfi', (0, 7.45, .08), (.4, 8.4, 4.9), (18, -16, 0), .26); caja('selfi_', (0, 0, -.05), (.62, .55, .16), M['negro'], .02, g); torno('selfi b', [(.12, .16), (.20, .16), (.22, .03), (0, .03)], M['negro'], 32, g, 30); torno('selfi l', [(0, .150), (.07, .140), (.13, .11)], M['lente'], 32, g, 60); tira('selfi c', [(-.3, 0, -.08), (-.8, -.1, -.1), (-1.3, -.5, -.1)], .3, cinta_mat('flex'), g, 18)
    g = grupo('auricular', (-1.2, 7.86, .10), (-2.3, 8.7, 3.9), (10, 20, 14), .28); plancha('auricular_', [rr(1.4, .30, .12)], -.10, .08, .02, M['negro'], g); plancha('malla', [rr(1.15, .17, .08)], .08, .095, .004, M['acero'], g)
    # marco, tapa de atrás con su espiral de cobre, bandeja de la SIM, tornillos
    g = grupo('marco', (0, 0, 0), (0, 0, -3.6), d=.44); plancha('marco_', [rr(7.62, 16.32, 1.08, n=12), rr(7.10, 15.80, .82, n=12)], -.40, .36, .05, M['marco'], g, 4); plancha('suelo', [rr(7.2, 15.9, .85), rr(5.95, 7.5, .3, 0, -1.5), rr(2.4, 3.7, .3, 2.15, 6.0), rr(3.6, 3.4, .3, -1.4, 5.3)], -.345, -.30, .008, M['dentro'], g); [caja('boton', (3.83, y_, 0), (.09, l_, .22), M['marco'], .035, g, seg=3) for y_, l_ in ((1.9, 1.0), (4.4, 1.9))]; [caja('antena', (s_ * 3.70, y_, 0), (.26, .06, .765), M['goma'], .0, g) for s_ in (-1, 1) for y_ in (-6.3, 6.4)]
    for i, (x, y) in enumerate([(-3.1, 3.1), (3.1, 3.1), (-3.0, 7.3), (-3.1, -5.85), (3.1, -7.25), (3.25, 1.0), (-3.25, 1.0), (-3.25, -3.4), (3.25, -3.4), (.95, 7.75)]): t = tornillo(M, raiz); s_ = 1 if x > 0 else -1; pz(f'tornillo{i}', t, (x, y, .19), (x * 1.55 + .3 * math.sin(i * 3), y * 1.08, 3.4 + 3.4 * abs(math.sin(i * 2.3 + 1))), (25 * math.sin(i * 2.1), 25 * math.cos(i * 3.3), 90 * i), .10 + .02 * i)
    g = grupo('sim', (-2.35, 5.9, -.22), (-5.0, 5.0, -1.2), (0, -18, 8), .42); plancha('sim_', [rr(1.6, 2.5, .15), rr(1.28, 1.55, .08, 0, -.2), rr(1.0, .4, .06, 0, .9)], -.04, .04, .012, M['acero'], g); plancha('tarjeta', [[(-.62, -.95), (.62, -.95), (.62, .35), (.42, .55), (-.62, .55)]], -.02, .03, .008, M['blanco'], g); cajas('sim oro', [((i - .5) * .40, -.62 + j * .28, .032, .34, .22, .006, 0) for i in range(2) for j in range(4)] + [(0, -.2, .031, .16, .9, .005, 0)], [M['oro']], g)
    g = grupo('espiral', (0, -1.3, -.345), (0, -1.5, -5.6), d=.50); plancha('espiral h', [rr(5.7, 7.2, .3)], -.010, .0, .002, M['grafito'], g); a = np.linspace(0, 2 * math.pi * 11, 700); r_ = 1.15 + a / a[-1] * 1.45; tubo('espiral_', np.c_[r_ * np.cos(a), r_ * 1.14 * np.sin(a), 0 * a + .012], .022, M['cobre'], g, 2)
    g = grupo('tapa', (0, 0, -.42), (0, 0, -7.6), d=.56); H = [aro_(.40, 2.15, y_, 40) for y_ in (7.1, 6.0, 4.92)]; plancha('tapa_', [rr(7.54, 16.24, 1.04, n=12)] + H, -.045, .045, .04, M['tapa'], g, 4); plancha('isla', [rr(2.05, 4.35, .7, 2.15, 6.02, 12)] + H, -.12, -.04, .03, M['marco'], g, 3); [torno('ojo', [(.0, -.115), (.40, -.115), (.40, -.095), (0, -.095)], M['cristal'], 40, g, 30, (2.15, y_, 0)) for y_ in (7.1, 6.0, 4.92)]; [torno('ojo a', [(.38, -.125), (.46, -.125), (.46, -.09), (.38, -.09), (.38, -.125)], M['acero'], 40, g, 30, (2.15, y_, 0)) for y_ in (7.1, 6.0, 4.92)]
    return dict(raiz=raiz, Z=Z, M=M, J=J)


# ---------- plató ----------
def plato_oscuro(centro=(.040, .075, .105), borde=(.0035, .005, .009), f=.55, giro=0.):
    """Estudio negro: lo que se refleja es un plató de verdad (HDRI); la cámara ve un degradado suave que no molesta. El nodo L sube y baja la luz del plató; C y B son los colores del fondo."""
    w = D.worlds.new('plato'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear()
    def nd(k, **a): n = t.nodes.new(k); [setattr(n, x, y) for x, y in a.items()]; return n
    def li(a, b): t.links.new(a, b)
    co = nd('ShaderNodeTexCoord'); mp = nd('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = math.radians(giro); mp.name = 'G'; li(co.outputs['Generated'], mp.inputs[0]); en = nd('ShaderNodeTexEnvironment', image=D.images.load(HDRI, check_existing=True)); li(mp.outputs[0], en.inputs[0]); b1 = nd('ShaderNodeBackground'); b1.name = 'L'; b1.inputs[1].default_value = f; li(en.outputs[0], b1.inputs[0])
    sb = nd('ShaderNodeVectorMath', operation='SUBTRACT'); li(co.outputs['Window'], sb.inputs[0]); sb.inputs[1].default_value = (.5, .52, 0); ml = nd('ShaderNodeVectorMath', operation='MULTIPLY'); li(sb.outputs[0], ml.inputs[0]); ml.inputs[1].default_value = (1.15, 1.55, 0); ln = nd('ShaderNodeVectorMath', operation='LENGTH'); li(ml.outputs[0], ln.inputs[0]); r = nd('ShaderNodeMapRange', interpolation_type='SMOOTHERSTEP'); li(ln.outputs['Value'], r.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value = 0., .86
    mx = nd('ShaderNodeMix', data_type='RGBA'); mx.name = 'C'; li(r.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*centro, 1); mx.inputs[7].default_value = (*borde, 1); b2 = nd('ShaderNodeBackground'); b2.name = 'F'; li(mx.outputs[2], b2.inputs[0]); lp = nd('ShaderNodeLightPath'); ms = nd('ShaderNodeMixShader'); li(lp.outputs['Is Camera Ray'], ms.inputs[0]); li(b1.outputs[0], ms.inputs[1]); li(b2.outputs[0], ms.inputs[2]); o = nd('ShaderNodeOutputWorld'); li(ms.outputs[0], o.inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 512; return w
def luces_estudio(e=1.):
    """Tres cajas de luz: arriba, contra fría y relleno cálido."""
    L = dict(alta=area('alta', (6, -14, 34), (0, 0, 2), 16, 21000 * e, (1., .97, .92)), contra=area('contra', (-26, 20, 16), (0, 0, 2), 14, 17000 * e, (.55, .78, 1.), 26), lado=area('lado', (30, 6, 8), (0, 0, 2), 9, 9000 * e, (1., .74, .48), 22))
    [panel(f'tira{i}', p, a, *q) for i, (p, a, *q) in enumerate([((-14, 46, 52), (0, 0, 14), 9, 60, (.92, .97, 1.), 9.), ((26, 40, 44), (0, 0, 10), 5, 60, (1., .86, .66), 7.), ((-30, -14, 10), (0, 0, 0), 6, 50, (.70, .88, 1.), 5.), ((28, -20, 4), (0, 0, 0), 4, 50, (1., .80, .55), 5.)])]
    for l in L.values(): l.visible_glossy = False          # lo que se refleja es el plató de verdad (HDRI), no estos cuadrados
    return L


def torre(O, k, flota=0., t=0.):
    """Coloca las piezas entre montado (k = 0) y despiece (k = 1). k puede ser función del nombre."""
    for i, (n, z) in enumerate(O['Z'].items()):
        q = k(n, z) if callable(k) else k; f = flota * min(1., q); z.o.location = z.P0.lerp(z.P1, q) + Ve((math.sin(t * .9 + i * 1.7), math.cos(t * .8 + i * 2.3), math.sin(t * 1.1 + i * 3.1))) * .10 * f; z.o.rotation_quaternion = z.Q0.slerp(z.Q1, min(1., max(0., q))) @ Eu((.05 * f * math.sin(t + i), .05 * f * math.cos(t * 1.2 + i * 2), .04 * f * math.sin(t * .7 + i))).to_quaternion()


if __name__ == '__main__':
    import argparse, time
    A = argparse.ArgumentParser(); A.add_argument('--k', type=float, default=1.); A.add_argument('--cam', default='-24,-34,24'); A.add_argument('--a', default='0,0,2.5'); A.add_argument('--campo', type=float, default=36); A.add_argument('--w', type=int, default=540); A.add_argument('--h', type=int, default=960); A.add_argument('--m', type=int, default=16); A.add_argument('--sal', default='/tmp/claude-0/s/680080819533/scratchpad/dm/p'); A.add_argument('--solo'); A.add_argument('--f', type=float, default=.05); a = A.parse_args()
    limpio(); t0 = time.time(); O = construye(); print('construido', round(time.time() - t0, 1), 's'); plato_oscuro(); luces_estudio(); torre(O, a.k)
    if a.solo: [setattr(c, 'hide_render', not any(k in z_ for k in a.solo.split(',') for z_ in [n])) for n, z in O['Z'].items() for c in [z.o, *z.o.children_recursive]]
    c = camara(); enfoca(c, tuple(map(float, a.cam.split(','))), tuple(map(float, a.a.split(','))), a.campo, None, a.f); config(a.w, a.h, a.m, False, niebla=(5, 90)); t0 = time.time(); dibuja(a.sal); print('dibujado', round(time.time() - t0, 1), 's')
