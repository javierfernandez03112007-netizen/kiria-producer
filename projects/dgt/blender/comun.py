"""Piezas comunes del vídeo de la DGT. 1 unidad = 10 cm. El mundo: x = derecha, y = hacia delante, z = arriba."""
import math, os, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [R, os.path.join(R, '../../../engine/blender')]
from plato import *
from mathutils import Quaternion as Qn, Vector as Ve, Euler as Eu, Matrix as Ma
TEX = os.path.join(R, '../out/tex'); pi, sen, cos_ = math.pi, math.sin, math.cos
AMBAR = (1., .42, .06); ROJO = (1., .05, .02); FRIO = (.55, .74, 1.); CALIDO = (1., .80, .55)
def giro(x=0, y=0, z=0): return Eu((math.radians(x), math.radians(y), math.radians(z))).to_quaternion()
def limita(x, a=0., b=1.): return min(max(x, a), b)
def frena(u): u = limita(u); return 1 - (1 - u) ** 3          # sale deprisa y se posa
def acelera(u): u = limita(u); return u ** 3
def muelle(t, f=5., a=7.):
    """0 → 1 con un rebote corto."""
    return 0. if t <= 0 else 1 - math.exp(-a * t) * math.cos(2 * pi * f * t)
def tex(n, color=True):
    k = n if '.' in n else n + '.png'; im = D.images.get(k) or D.images.load(os.path.join(TEX, k)); im.name = k
    if not color: im.colorspace_settings.name = 'Non-Color'
    return im
def pix(n):
    """Textura → numpy (alto, ancho), primera fila abajo."""
    im = tex(n, False); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[..., 0]


# ---------- formas ----------
def rr(w, h, r, cx=0, cy=0, n=8):
    P = []
    for i, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        for k in range(n + 1): a = pi / 2 * (i + k / n); P.append((cx + sx * (w / 2 - r) + r * cos_(a), cy + sy * (h / 2 - r) + r * sen(a)))
    return P
def aro_(r, cx=0, cy=0, n=32): return [(cx + r * cos_(2 * pi * i / n), cy + r * sen(2 * pi * i / n)) for i in range(n)]
def plancha(nombre, L, z0, z1, bisel=.02, mat=None, padre=None, seg=2, suave=35):
    """Chapa con agujeros: L[0] = contorno; L[1:] = agujeros."""
    cu = D.curves.new(nombre, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; b = min(bisel, (z1 - z0) * .49); cu.extrude = (z1 - z0) / 2 - b; cu.bevel_depth = b; cu.bevel_resolution = seg - 1; cu.offset = -b
    for P in L: s = cu.splines.new('POLY'); s.points.add(len(P) - 1); s.points.foreach_set('co', np.c_[np.asarray(P, float), np.zeros(len(P)), np.ones(len(P))].astype(np.float32).ravel()); s.use_cyclic_u = True
    o = D.objects.new('_c', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); D.objects.remove(o); D.curves.remove(cu); me.name = nombre
    me.transform(Ma.Translation((0, 0, (z0 + z1) / 2))); me.materials.clear()
    if mat: me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(suave)); return une(D.objects.new(nombre, me), padre)
_B = np.array([(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]) * .5; _Q = np.array([(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
def cajas(nombre, C, mats, padre=None):
    """Muchas cajas en una sola malla: C = [(cx, cy, cz, sx, sy, sz, nº de material)]."""
    C = np.array(C, float); V = (_B[None] * C[:, None, 3:6] + C[:, None, :3]).reshape(-1, 3); F = (_Q[None] + 8 * np.arange(len(C))[:, None, None]).reshape(-1, 4); o = objeto(nombre, V, F, None, False, padre); [o.data.materials.append(m) for m in mats]; o.data.polygons.foreach_set('material_index', np.repeat(C[:, 6].astype(int), 6)); return o
def cilindro(nombre, a, b, r, mat, padre=None, n=40, bisel=.03):
    a, b = Ve(a), Ve(b); l = (b - a).length; o = torno(nombre, [(0, 0), (r - bisel, 0), (r, bisel), (r, l - bisel), (r - bisel, l), (0, l)], mat, n, padre, 40); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); o.location = a; return o
def tornillo(nombre, c, r, mat, padre=None):
    """Cabeza cilíndrica con hueco hexagonal, mirando a +z."""
    o = plancha(nombre, [aro_(r, n=28), aro_(r * .52, n=6)], 0, r * .9, r * .12, mat, padre); o.location = c; f = plancha(nombre + ' fondo', [aro_(r * .6, n=6)], 0, r * .25, .001, D.materials.get('negro') or liso('negro', (.01, .01, .012), .6), o); return o


# ---------- matrículas ----------
@guarda
def chapa(nombre, img, rug=.30, brillo=0.):
    """Cara de una matrícula: lámina reflectante sobre aluminio; la tinta, un poco más brillante. El nodo E la enciende."""
    n = Nodos(nombre); uv = n('ShaderNodeTexCoord').outputs['UV']; c = n('ShaderNodeTexImage', {0: uv}, image=tex(img), extension='EXTEND').outputs[0]; q = n.ruido(2.2, 5.); suc = n.rampa(q, [(.30, (.80, .80, .78)), (.62, (1, 1, 1))]); k = n('ShaderNodeMix', {0: .55, 6: c, 7: suc}, data_type='RGBA', blend_type='MULTIPLY').outputs[2]
    b = n('ShaderNodeBsdfPrincipled', {'Base Color': k, 'Roughness': n.mate('ADD', rug * .7, n.mate('MULTIPLY', q, rug * .6)), 'Coat Weight': .35, 'Coat Roughness': .12, 'Normal': n.bulto(n.ruido(90., 2.), .05, .002), 'Emission Color': c, 'Emission Strength': brillo}); b.name = 'E'; return n.fin(b)
@guarda
def chapa_caliente(nombre, img, rug=.30):
    """Como `chapa`, pero con las letras al rojo: el nodo CALOR (0–1) las lleva de tinta negra a metal incandescente."""
    n = Nodos(nombre); uv = n('ShaderNodeTexCoord').outputs['UV']; c = n('ShaderNodeTexImage', {0: uv}, image=tex(img), extension='EXTEND').outputs[0]; z = n('ShaderNodeTexImage', {0: uv}, image=tex(img + '_z', False), extension='EXTEND').outputs[0]; v = n('ShaderNodeValue'); v.name = 'CALOR'; v.outputs[0].default_value = 0.; q = n.ruido(2.2, 5.)
    ca = n.mate('MULTIPLY', v, n.mate('ADD', .62, n.mate('MULTIPLY', n.ruido(3.1, 4.), .7))); m = n.mate('MULTIPLY', z, n.mate('MINIMUM', ca, 1.)); suc = n.rampa(q, [(.30, (.80, .80, .78)), (.62, (1, 1, 1))]); k = n('ShaderNodeMix', {0: .55, 6: c, 7: suc}, data_type='RGBA', blend_type='MULTIPLY').outputs[2]
    col = n.rampa(ca, [(0., (.25, .004, .0)), (.30, (1., .045, .004)), (.65, (1., .22, .02)), (1., (1., .58, .16))]); b = n('ShaderNodeBsdfPrincipled', {'Base Color': k, 'Roughness': n.mate('ADD', rug * .7, n.mate('MULTIPLY', q, rug * .6)), 'Coat Weight': .35, 'Coat Roughness': .12, 'Normal': n.bulto(n.ruido(90., 2.), .05, .002), 'Emission Color': col, 'Emission Strength': n.mate('MULTIPLY', m, 9.)}); return n.fin(b)
def calor(m, v): m.node_tree.nodes['CALOR'].outputs[0].default_value = v
def enciende(m, f): m.node_tree.nodes['E'].inputs['Emission Strength'].default_value = f
def placa3d(nombre, img, w, h, mat, alto=.035, nx=520, padre=None, r=.10, canto=.012, signo=1, espejo=False):
    """Matrícula de chapa embutida de verdad: malla fina levantada con el relieve de la textura img_z. Cara a +z, centrada."""
    z = pix(img + '_z') if img else np.zeros((4, 4), np.float32); ny = max(2, round(nx * h / w)) if img else 2; nx = nx if img else 2
    if not img: nx, ny = 60, max(8, round(60 * h / w))
    x, y = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); H, W = z.shape; fx, fy = x * (W - 1), y * (H - 1); x0, y0 = np.minimum(fx.astype(int), W - 2), np.minimum(fy.astype(int), H - 2); u, v = fx - x0, fy - y0
    a = z[y0, x0] * (1 - u) * (1 - v) + z[y0, x0 + 1] * u * (1 - v) + z[y0 + 1, x0] * (1 - u) * v + z[y0 + 1, x0 + 1] * u * v; X, Y = (x - .5) * w, (y - .5) * h
    cx, cy = np.clip(X, -w / 2 + r, w / 2 - r), np.clip(Y, -h / 2 + r, h / 2 - r); dx, dy = X - cx, Y - cy; d = np.hypot(dx, dy); k = np.where(d > r, r / np.maximum(d, 1e-9), 1.); X, Y = cx + dx * k, cy + dy * k          # esquinas redondas
    V = np.stack([X * (-1 if espejo else 1), Y, a * alto * signo], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); n = len(V)
    b = np.r_[i[0, :-1], i[:-1, -1], i[-1, :0:-1], i[:0:-1, 0]]; c = np.roll(b, -1); V = np.r_[V, V[b] - [0, 0, canto]]; m = n + np.arange(len(b)); F = np.r_[F, np.stack([b, m, np.roll(m, -1), c], -1)]; UV = np.r_[np.stack([x, y], -1).reshape(-1, 2), np.stack([x, y], -1).reshape(-1, 2)[b]]
    if espejo: F = F[:, ::-1]
    o = objeto(nombre, V, F, mat, True, padre, uv=UV, afilado=50); o.rotation_mode = 'QUATERNION'; return o


# ---------- chispas: una sola malla que se deforma ----------
class Chispas:
    """n partículas con caída y rebote; cada una es una aguja de luz tendida en la dirección en que va."""
    def __init__(s, nombre, n, mat, nace, vel, vida, g=-60., grosor=.010, largo=.020, suelo=None, padre=None, freno=1.5):
        s.n, s.nace, s.P, s.V, s.vida, s.g, s.r, s.l, s.suelo, s.k = n, *[np.asarray(q, float) for q in (nace[0], nace[1], vel, vida)], g, grosor, largo, suelo, freno; V = np.zeros((n * 6, 3)); F = np.array([(0, 2, 3), (0, 3, 4), (0, 4, 5), (0, 5, 2), (1, 3, 2), (1, 4, 3), (1, 5, 4), (1, 2, 5)]); F = (F[None] + 6 * np.arange(n)[:, None, None]).reshape(-1, 3); s.o = objeto(nombre, V, F, mat, False, padre); s.o['deforma'] = 1
        for a in ('visible_diffuse', 'visible_shadow'): setattr(s.o, a, False)
    def sitio(s, e):
        e = np.maximum(e, 0)[:, None]; k = s.k; d = (1 - np.exp(-k * e)) / k; P = s.P + s.V * d + np.array([0, 0, 1.]) * s.g / k * (e - d)
        if s.suelo is not None: z = P[:, 2] - s.suelo; P[:, 2] = s.suelo + np.where(z < 0, np.minimum(-z * .35, .25), z)
        return P
    def pon(s, t):
        e = t - s.nace; viva = (e > 0) & (e < s.vida); s.o.hide_render = not viva.any()
        if s.o.hide_render: return
        P = s.sitio(e); D_ = P - s.sitio(e - .004); v = np.linalg.norm(D_, axis=1, keepdims=True); D_ = D_ / np.maximum(v, 1e-9); A = np.cross(D_, [0., 0., 1.]); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-6); B = np.cross(D_, A); k = np.where(viva, np.sqrt(np.clip(1 - e / s.vida, 0, 1)), 0)[:, None]; r = s.r * k; l = (s.l + v * 3.) * k
        V = np.stack([P + D_ * l, P - D_ * l, P + A * r, P + B * r, P - A * r, P - B * r], 1).reshape(-1, 3); s.o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.o.data.update()


def ver(ruta, w, h, m, O, pon, t, mov=False):
    config(w, h, m, mov, niebla=O.get('niebla', (5, 90))); pon(O, t); bpy.context.view_layer.update(); dibuja(ruta)


# ---------- la IA: un enjambre de bolas negras con un anillo de luz ----------
@guarda
def luz_mat(nombre, col, f):
    """Luz que se puede apagar desde fuera (nodo F) y no gasta muestras buscándola."""
    n = Nodos(nombre); v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; m = n.fin(n('ShaderNodeEmission', {0: (*col, 1), 1: v})); m.cycles.emission_sampling = 'NONE'; return m
def luz(m, f): m.node_tree.nodes['F'].outputs[0].default_value = f
@guarda
def estela_mat(nombre, col, f):
    """Estela: luz que se suma y se apaga hacia la cola (coordenada u: 1 = cabeza, 0 = cola)."""
    n = Nodos(nombre); u = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}).outputs[0]; v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; m = n.fin(n('ShaderNodeAddShader', {0: n('ShaderNodeEmission', {0: (*col, 1), 1: n.mate('MULTIPLY', n.mate('POWER', u, 2.2), v)}).outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]})); m.cycles.emission_sampling = 'NONE'; return m
def une_mallas(nombre, L, padre=None):
    """Junta varios objetos en uno conservando sus materiales."""
    bm = bmesh.new(); M = []; bm.loops.layers.uv.new('UV')
    for o in L: [o.data.uv_layers.remove(o.data.uv_layers[k]) for k in [u.name for u in o.data.uv_layers if u.name != 'UV']]
    for o in L:
        k = len(M); M += list(o.data.materials); me = o.data.copy(); bpy.context.view_layer.update(); me.transform(o.matrix_world); i = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', i); me.polygons.foreach_set('material_index', i + k); bm.from_mesh(me); D.meshes.remove(me)
    me = D.meshes.new(nombre); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in M]; r = une(D.objects.new(nombre, me), padre)
    for o in L: D.objects.remove(o)
    return r
def agente_malla(nombre='agente', col=AMBAR, jefe=False, f=26.):
    """Un agente: radio 1, mira a +y."""
    ne = liso('agente cuerpo', (.012, .013, .016), .16, Coat_Weight=1.); lu = luz_mat(nombre + ' luz', col, f); oj = luz_mat(nombre + ' ojo', tuple(.45 + .55 * c for c in col), f * 1.3); L = [torno('b', [(0, -1)] + [(cos_(a), sen(a)) for a in np.linspace(-pi / 2, pi / 2, 22)[1:-1]] + [(0, 1)], ne, 36, None, 60)]
    def aro(R_, r, m, rot=(0, 0, 0), n=48): o = torno('a', [(R_ + r * cos_(a), r * sen(a)) for a in np.linspace(0, 2 * pi, 9)], m, n, None, 60); o.rotation_euler = [math.radians(q) for q in rot]; return o
    L += [aro(1.0, .075, lu), aro(.40, .05, liso('agente metal', (.35, .36, .38), .25, 1.), (90, 0, 0))]; L[-1].location = (0, .90, 0); e = torno('o', [(0, 0), (.30, 0), (.27, .07), (0, .10)], oj, 28, None, 60); e.rotation_euler = (-pi / 2, 0, 0); e.location = (0, .93, 0); L.append(e)
    if jefe:
        L += [aro(1.45, .055, lu, (62, 0, 0), 64), aro(1.45, .055, lu, (62, 0, 90), 64)]
    return une_mallas(nombre, L)


class Enjambre:
    """n agentes con su estela. sitio(k, t) → posición; el rumbo sale de hacia dónde van."""
    def __init__(s, n, sitio, tam=.55, seg=12, dt=.011, ancho=.16, col=AMBAR, f=26., nombre='enjambre', estela=9.):
        b = agente_malla(nombre + ' malla', col, f=f); s.O = [une(D.objects.new(f'{nombre}{k}', b.data)) for k in range(n)]; D.objects.remove(b); s.n, s.sitio, s.tam, s.seg, s.dt, s.an = n, sitio, tam, seg, dt, ancho; [setattr(o, 'rotation_mode', 'QUATERNION') for o in s.O]
        i = np.arange(n * seg * 4).reshape(n, seg, 4); F = np.stack([i[:, :-1], np.roll(i, -1, 2)[:, :-1], np.roll(i, -1, 2)[:, 1:], i[:, 1:]], -1).reshape(-1, 4); u = np.repeat(np.linspace(1, 0, seg)[None, :, None], n, 0).repeat(4, 2).ravel(); s.e = objeto(nombre + ' estelas', np.zeros((n * seg * 4, 3)), F, estela_mat(nombre + ' estela', col, estela), True, None, uv=np.c_[u, u * 0]); s.e['deforma'] = 1
        for a in ('visible_diffuse', 'visible_shadow', 'visible_glossy'): setattr(s.e, a, False)
    def pon(s, t, tam=None, viva=None):
        """tam: tamaño (número o lista); viva: qué agentes se ven."""
        T = np.array([[s.sitio(k, t - j * s.dt) for j in range(s.seg)] for k in range(s.n)], float); d = T[:, 0] - T[:, 1]; v = np.linalg.norm(d, axis=1, keepdims=True); d = np.where(v > 1e-5, d / np.maximum(v, 1e-9), [0, 1, 0]); tam = np.broadcast_to(s.tam if tam is None else tam, s.n); viva = np.ones(s.n, bool) if viva is None else np.asarray(viva)
        for k, o in enumerate(s.O):
            ve = bool(viva[k] and tam[k] > 1e-3)
            if o.hide_render == ve: o.hide_render = not ve
            if ve: o.location = T[k, 0]; o.rotation_quaternion = Ve(d[k]).to_track_quat('Y', 'Z') @ giro(0, 0, 0); o.scale = (tam[k],) * 3
        A = np.cross(d, [0., 0., 1.]); A /= np.maximum(np.linalg.norm(A, axis=1, keepdims=True), 1e-6); B = np.cross(d, A); r = (s.an / s.tam * tam * viva)[:, None, None] * (1 - .8 * np.linspace(0, 1, s.seg))[None, :, None]; T = T - d[:, None] * (tam * .6)[:, None, None]
        V = np.stack([T + A[:, None] * r, T + B[:, None] * r, T - A[:, None] * r, T - B[:, None] * r], 2); s.e.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.e.data.update()
        return T[:, 0]


class Rayos:
    """n haces de luz rectos que se suman a la imagen: pon(A, B, ancho) — ancho 0 = no se ve."""
    def __init__(s, n, col=AMBAR, f=3., nombre='rayos'):
        i = np.arange(n * 8).reshape(n, 2, 4); F = np.stack([i[:, 0], np.roll(i[:, 0], -1, 1), np.roll(i[:, 1], -1, 1), i[:, 1]], -1).reshape(-1, 4); u = np.tile(np.repeat([1., .45], 4), n); s.n = n; s.o = objeto(nombre, np.zeros((n * 8, 3)), F, estela_mat(nombre + ' mat', col, f), True, None, uv=np.c_[u, u * 0]); s.o['deforma'] = 1
        for a in ('visible_diffuse', 'visible_shadow', 'visible_glossy'): setattr(s.o, a, False)
    def pon(s, A, B, w):
        A, B = np.broadcast_to(np.asarray(A, float), (s.n, 3)), np.broadcast_to(np.asarray(B, float), (s.n, 3)); w = np.broadcast_to(np.asarray(w, float), s.n); d = B - A; d = d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6); X = np.cross(d, [.013, .027, 1.]); X /= np.maximum(np.linalg.norm(X, axis=1, keepdims=True), 1e-6); Y = np.cross(d, X); w = w[:, None]; s.o.hide_render = not (w > 1e-5).any()
        V = np.stack([P + k * w for P in (A, B) for k in (X, Y, -X, -Y)], 1); s.o.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); s.o.data.update()


def cartel(nombre, img, w, h, caliente=True, nx=420, padre=None):
    """Matrícula-cartel que cae y se queda: la pieza tumbada, cara a +z, con las letras al rojo que se enfrían."""
    return placa3d(nombre, img, w, h, chapa_caliente('m ' + img, img) if caliente else chapa('m ' + img, img), .034 * w / 4, nx, padre, .03 * w, .0035 * w)
def golpe(o, t, t0, base, alto, O=None, lado=(0, 0, 0)):
    """Caída y golpe de un cartel en t0: cae deprisa, rebota un pelo y se queda. Devuelve el temblor (0–1)."""
    e = t - t0; o.hide_render = e < -.22; z = alto * limita(-e / .22) ** 1.15 if e < 0 else alto * .012 * abs(sen(e * 34)) * math.exp(-e / .07); o.location = Ve(base) + Ve((0, 0, z)); m = o.data.materials[0]; o.rotation_quaternion = giro(*lado)
    if 'CALOR' in m.node_tree.nodes: calor(m, 1. if e < 0 else math.exp(-max(0, e - .10) / .34))
    return math.exp(-e / .10) if 0 <= e < .8 else 0.


@guarda
def claridad(nombre, col=(1., .95, .86)):
    """Luz del final de un pasillo: una claridad redonda que crece (nodo R, 0–1 del tamaño de la lámina) hasta llenarlo todo; F = fuerza. Va en una lámina con UV."""
    n = Nodos(nombre); R, F = n('ShaderNodeValue'), n('ShaderNodeValue'); R.name, F.name = 'R', 'F'; R.outputs[0].default_value = .1; s = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); r = n.mate('SQRT', n.mate('ADD', n.mate('POWER', n.mate('SUBTRACT', s.outputs[0], .5), 2.), n.mate('POWER', n.mate('SUBTRACT', s.outputs[1], .5), 2.))); e = n.mate('EXPONENT', n.mate('MULTIPLY', -1., n.mate('POWER', n.mate('DIVIDE', r, R), 2.))); m = n.fin(n('ShaderNodeEmission', {0: (*col, 1), 1: n.mate('MULTIPLY', e, F)})); m.cycles.emission_sampling = 'NONE'; return m
def nodo(m, k, v): m.node_tree.nodes[k].outputs[0].default_value = v


def manguera(nombre, P, r, mat, n=400, lados=14, padre=None):
    """Cable por los puntos P (curva suave): malla con UV u = camino recorrido, v = vuelta. Devuelve (objeto, puntos, recorrido)."""
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, d[-1], n); Q = np.array([pista(float(x), [(float(a), tuple(b)) for a, b in zip(d, P)]) for x in u]); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.zeros_like(Q); v = np.cross(T[0], (0, 0, 1.)); v = v if np.linalg.norm(v) > 1e-3 else np.array([1., 0, 0])
    for i in range(n): v = v - T[i] * (v @ T[i]); v /= np.linalg.norm(v); N[i] = v
    B = np.cross(T, N); a = np.linspace(0, 2 * pi, lados + 1); V = (Q[:, None] + r * (np.cos(a)[None, :, None] * N[:, None] + np.sin(a)[None, :, None] * B[:, None])).reshape(-1, 3); i = np.arange(n * (lados + 1)).reshape(n, -1); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; return objeto(nombre, V, F, mat, True, padre, uv=np.stack(np.broadcast_arrays(l[:, None], (a / 2 / pi)[None]), -1).reshape(-1, 2)), Q, l
@guarda
def cable_luz(nombre, col=(.10, .55, 1.), paso=2., f=9., funda=(.02, .03, .045)):
    """Cable por el que corre la luz: S = hasta dónde ha llegado (recorrido), T = desfase de los pulsos."""
    n = Nodos(nombre); u = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}).outputs[0]; S, T_, F = (n('ShaderNodeValue') for _ in range(3)); S.name, T_.name, F.name = 'S', 'T', 'F'; F.outputs[0].default_value = f
    ya = n.mate('MULTIPLY', n.mate('DIVIDE', n.mate('SUBTRACT', S, u), paso * .06), 1., clamp=True); q = n.mate('FRACT', n.mate('DIVIDE', n.mate('SUBTRACT', u, T_), paso)); p = n.mate('POWER', q, 7.); pu = n.mate('EXPONENT', n.mate('MULTIPLY', -1., n.mate('POWER', n.mate('DIVIDE', n.mate('SUBTRACT', S, u), paso * .5), 2.))); e = n.mate('MULTIPLY', ya, n.mate('ADD', .16, n.mate('ADD', p, n.mate('MULTIPLY', pu, 1.6)))); c = n.rampa(e, [(0., col), (.9, (.75, .92, 1.))])
    m = n.fin(n('ShaderNodeBsdfPrincipled', {'Base Color': (*funda, 1), 'Roughness': .22, 'Coat Weight': 1., 'Emission Color': c, 'Emission Strength': n.mate('MULTIPLY', e, F)})); m.cycles.emission_sampling = 'NONE'; return m
