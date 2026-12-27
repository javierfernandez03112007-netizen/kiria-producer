"""Plató de cine para Blender (Cycles, procesador): materiales, formas, luces, cámara, haces de luz y salida «en crudo».
Sirve para cualquier vídeo. La imagen sale en luz lineal (sin tono): el resplandor, la niebla y el mapeo tonal se ponen
al montar (engine/revelado.py), así se puede cambiar el acabado sin volver a dibujar.
"""
import bpy, bmesh, math, os, struct, zlib, numpy as np
from mathutils import Matrix, Vector, Euler, Quaternion

D = bpy.data


def limpio(): bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------- tiempo ----------
def sm(t, a, b):
    """0→1 suave entre a y b."""
    x = min(max((t - a) / (b - a), 0.), 1.); return x * x * x * (x * (6 * x - 15) + 10)


def mez(a, b, k): return a + (b - a) * k


def pista(t, K):
    """Curva continua (sin paradas) por las claves K = [(t, valor o tupla), …]."""
    T = [k[0] for k in K]; V = np.array([np.atleast_1d(k[1]) for k in K], float)
    if t <= T[0]: r = V[0]
    elif t >= T[-1]: r = V[-1]
    else:
        i = max(j for j in range(len(T)) if T[j] <= t); h = T[i + 1] - T[i]; u = (t - T[i]) / h
        def tan(j):
            if j == 0 or j == len(T) - 1: return V[0] * 0
            a, b = (V[j] - V[j - 1]) / (T[j] - T[j - 1]), (V[j + 1] - V[j]) / (T[j + 1] - T[j]); m = (a * (T[j + 1] - T[j]) + b * (T[j] - T[j - 1])) / (T[j + 1] - T[j - 1])
            return np.where(a * b <= 0, 0, np.sign(m) * np.minimum(np.abs(m), 3 * np.minimum(np.abs(a), np.abs(b))))
        a, b = tan(i) * h, tan(i + 1) * h
        r = V[i] * (2 * u ** 3 - 3 * u ** 2 + 1) + a * (u ** 3 - 2 * u ** 2 + u) + V[i + 1] * (3 * u ** 2 - 2 * u ** 3) + b * (u ** 3 - u ** 2)
    return float(r[0]) if np.ndim(K[0][1]) == 0 else r


def vaiven(t, s=0, f=.35):
    """Temblor muy lento de mano (−1…1)."""
    return .6 * math.sin(6.283 * f * t + s * 1.7) + .3 * math.sin(6.283 * f * 2.17 * t + s * 3.1) + .1 * math.sin(6.283 * f * 4.3 * t + s * 5.9)


# ---------- objetos ----------
def une(o, padre=None, col=None):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    if padre: o.parent = padre
    return o


def vacio(nombre, p=(0, 0, 0), padre=None):
    o = D.objects.new(nombre, None); o.empty_display_size = .1; une(o, padre); o.location = p; return o


def objeto(nombre, V, F, mat=None, suave=True, padre=None, uv=None, afilado=None):
    me = D.meshes.new(nombre); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UV'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.asarray(uv, np.float32)[vi].ravel())
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), bool(suave)))
    if mat: me.materials.append(mat)
    if afilado: me.set_sharp_from_angle(angle=math.radians(afilado))
    return une(D.objects.new(nombre, me), padre)


def de_bm(nombre, bm, mat=None, suave=30, padre=None):
    me = D.meshes.new(nombre); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(suave))
    if mat: me.materials.append(mat)
    return une(D.objects.new(nombre, me), padre)


def caja(nombre, c, s, mat=None, bisel=.02, padre=None, giro=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    if bisel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bisel, min(s) * .45), segments=seg, profile=.5, affect='EDGES')
    o = de_bm(nombre, bm, mat, 40, padre); o.location = c
    if giro: o.rotation_euler = [math.radians(a) for a in giro]
    return o


def torno(nombre, P, mat=None, n=48, padre=None, suave=35, c=(0, 0, 0)):
    """Gira el perfil P = [(r, z), …] alrededor de Z."""
    P = np.asarray(P, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.stack([P[:, None, 0] * np.cos(a), P[:, None, 0] * np.sin(a), np.repeat(P[:, None, 1], n, 1)], -1).reshape(-1, 3)
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(P) - 1) for j in range(n)]
    o = objeto(nombre, V, F, mat, True, padre, afilado=suave); o.location = c; return o


def tubo(nombre, P, r, mat=None, padre=None, res=4, ciclico=False):
    cu = D.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; s = cu.splines.new('POLY')
    s.points.add(len(P) - 1); s.points.foreach_set('co', np.c_[np.asarray(P, float), np.ones(len(P))].astype(np.float32).ravel()); s.use_cyclic_u = ciclico; s.use_smooth = True
    if mat: cu.materials.append(mat)
    return une(D.objects.new(nombre, cu), padre)


def lamina(nombre, contorno, grosor, mat=None, bisel=.01, padre=None):
    """Silueta plana (x, z) con grosor en Y."""
    bm = bmesh.new(); vs = [bm.verts.new((x, -grosor / 2, z)) for x, z in contorno]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, grosor, 0), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bisel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .8], offset=bisel, segments=2, profile=.5, affect='EDGES')
    return de_bm(nombre, bm, mat, 40, padre)


def mira(o, p, a, rodar=0.):
    """Coloca o en p mirando hacia a (eje −Z), con giro de cabeza en grados."""
    q = (Vector(a) - Vector(p)).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), math.radians(rodar)); o.rotation_mode = 'QUATERNION'; o.location = p; o.rotation_quaternion = q


# ---------- materiales ----------
class Nodos:
    def __init__(s, nombre):
        s.m = D.materials.new(nombre); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.sal = s('ShaderNodeOutputMaterial')
    def __call__(s, tipo, _in=None, **k):
        n = s.t.nodes.new(tipo)
        for a, v in k.items(): setattr(n, a, v)
        for i, v in (_in or {}).items(): s.pon(n, i, v)
        return n
    def pon(s, n, i, v):
        q = n.inputs[i]
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, q)
        elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], q)
        elif hasattr(q.default_value, '__len__'): q.default_value = tuple(v) + ((1.,) if len(q.default_value) == 4 and len(v) == 3 else ()) if hasattr(v, '__len__') else (v,) * len(q.default_value)
        else: q.default_value = v
    def mate(s, op, a, b=None, c=None, clamp=False):
        n = s('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None: s.pon(n, i, v)
        return n.outputs[0]
    def rampa(s, x, P, interp='LINEAR'):
        n = s('ShaderNodeValToRGB', {0: x}); r = n.color_ramp; r.interpolation = interp
        while len(r.elements) < len(P): r.elements.new(.5)
        for e, (p, c) in zip(r.elements, P): e.position = p; e.color = (*c, 1) if len(c) == 3 else c
        return n.outputs[0]
    def ruido(s, esc=5., det=4., escala=None, dist=0., coord='Object', vec=None):
        c = vec or s('ShaderNodeTexCoord').outputs[coord]
        if escala: c = s('ShaderNodeMapping', {'Vector': c, 'Scale': escala}).outputs[0]
        return s('ShaderNodeTexNoise', {'Vector': c, 'Scale': esc, 'Detail': det, 'Distortion': dist}).outputs[0]
    def bulto(s, h, f=.2, d=.01, normal=None):
        n = s('ShaderNodeBump', {'Height': h, 'Strength': f, 'Distance': d})
        if normal: s.pon(n, 'Normal', normal)
        return n.outputs[0]
    def fin(s, sh): s.t.links.new(sh.outputs[0] if isinstance(sh, bpy.types.Node) else sh, s.sal.inputs[0]); return s.m


_M = {}


def guarda(f):
    def g(nombre, *a, **k):
        m = D.materials.get(nombre)
        return m if m else f(nombre, *a, **k)
    return g


@guarda
def liso(nombre, col, rug=.5, metal=0., grano=.0, esc=60., var=.0, **k):
    """Material general: color con algo de variación y relieve de ruido."""
    n = Nodos(nombre); b = n('ShaderNodeBsdfPrincipled', {'Roughness': rug, 'Metallic': metal}); c = col
    if var: r = n.ruido(3., 5.); c = n.rampa(r, [(.25, [a * (1 - var) for a in col]), (.75, [min(1, a * (1 + var)) for a in col])])
    n.pon(b, 'Base Color', c)
    if grano: n.pon(b, 'Normal', n.bulto(n.ruido(esc, 4.), grano, .01))
    for a, v in k.items(): n.pon(b, a.replace('_', ' '), v)
    return n.fin(b)


@guarda
def madera(nombre, a=(.16, .075, .032), b=(.30, .16, .075), eje=(1, 14, 14), esc=1.4, rug=.42, barniz=.25):
    n = Nodos(nombre); r = n.ruido(esc, 7., eje, .6); f = n.ruido(esc * 9, 3., (eje[0] * .5, eje[1], eje[2]))
    c = n.rampa(n.mate('ADD', n.mate('MULTIPLY', r, .75), n.mate('MULTIPLY', f, .25)), [(.32, a), (.52, b), (.70, [x * .8 for x in a])])
    s = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rug, 'Normal': n.bulto(f, .10, .01), 'Coat Weight': barniz, 'Coat Roughness': .2}); return n.fin(s)


@guarda
def tela(nombre, col, esc=70., rug=.92, pelusa=.5, dibujo=None, bulto=.35, traslucido=0.):
    """Tejido con trama; dibujo = imagen (UV)."""
    n = Nodos(nombre); tc = n('ShaderNodeTexCoord').outputs['Object']
    w1 = n('ShaderNodeTexWave', {'Vector': tc, 'Scale': esc}, bands_direction='X').outputs[1]; w2 = n('ShaderNodeTexWave', {'Vector': tc, 'Scale': esc}, bands_direction='Y').outputs[1]
    h = n.mate('ADD', n.mate('MULTIPLY', w1, w2), n.mate('MULTIPLY', n.ruido(esc * .25, 5.), .8)); c = col
    if dibujo: c = n('ShaderNodeTexImage', image=dibujo).outputs[0]
    s = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': rug, 'Sheen Weight': pelusa, 'Sheen Roughness': .4, 'Normal': n.bulto(h, bulto, .006)})
    if traslucido: s = n('ShaderNodeMixShader', {0: traslucido, 1: s.outputs[0], 2: n('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0]})
    return n.fin(s)


@guarda
def acero(nombre, col=(.62, .63, .65), rug=.20, raya=(1, 1, 60), esc=9., aniso=.6):
    n = Nodos(nombre); r = n.ruido(esc, 3., raya)
    s = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Metallic': 1., 'Roughness': n.mate('ADD', rug * .7, n.mate('MULTIPLY', r, rug * .7)), 'Anisotropic': aniso, 'Normal': n.bulto(r, .04, .004)}); return n.fin(s)


@guarda
def cristal(nombre, ior=1.5, tinte=(1, 1, 1), extra=0., fuerza=1.):
    """Cristal fino: deja pasar la luz sin ruido y refleja según el ángulo."""
    n = Nodos(nombre); f = n('ShaderNodeFresnel', {'IOR': ior}).outputs[0]
    if fuerza != 1: f = n.mate('MULTIPLY', f, fuerza)
    if extra: f = n.mate('ADD', f, extra, clamp=True)
    return n.fin(n('ShaderNodeMixShader', {0: f, 1: n('ShaderNodeBsdfTransparent', {0: tinte}).outputs[0], 2: n('ShaderNodeBsdfGlossy', {'Roughness': .015}).outputs[0]}))


def emite(nombre, col, f=1., luz=False, suma=False):
    """Superficie que brilla. luz=False: no ilumina a los demás (sin ruido); su luz se pone con lámparas."""
    m = D.materials.get(nombre)
    if not m:
        n = Nodos(nombre); e = n('ShaderNodeEmission', {0: col, 1: f}); e.name = 'E'
        m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]}) if suma else e)            # suma=True: apagada es invisible
        if not luz: m.cycles.emission_sampling = 'NONE'
    return m


def fuerza(m, f=None, col=None):
    e = m.node_tree.nodes['E']
    if f is not None: e.inputs[1].default_value = max(0, f)
    if col is not None: e.inputs[0].default_value = (*col, 1)


@guarda
def halo(nombre, col, f=1., largo=1., caida=2., bordes=2.2):
    """Haz de luz en el aire (se suma, sin ruido): cono con origen en su punta y eje −Z; se apaga con la distancia y en los bordes."""
    n = Nodos(nombre); z = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['Object']}).outputs[2]
    d = n.mate('SUBTRACT', 1., n.mate('DIVIDE', n.mate('MULTIPLY', z, -1.), largo), clamp=True); d = n.mate('POWER', d, caida)
    c = n.mate('POWER', n.mate('ABSOLUTE', n('ShaderNodeVectorMath', {0: n('ShaderNodeNewGeometry').outputs['Normal'], 1: n('ShaderNodeNewGeometry').outputs['Incoming']}, operation='DOT_PRODUCT').outputs[1]), bordes)
    v = n('ShaderNodeValue'); v.name = 'F'; v.outputs[0].default_value = f; hu = n.ruido(.9, 3.)
    e = n('ShaderNodeEmission', {0: col, 1: n.mate('MULTIPLY', n.mate('MULTIPLY', n.mate('MULTIPLY', d, c), v), n.mate('ADD', .55, n.mate('MULTIPLY', hu, .9)))}); m = n.fin(n('ShaderNodeAddShader', {0: e.outputs[0], 1: n('ShaderNodeBsdfTransparent').outputs[0]}))
    m.cycles.emission_sampling = 'NONE'; return m


def cono(nombre, mat, r0, r1, largo, padre=None, n=48, m=14):
    P = [(r0 + (r1 - r0) * i / m, -largo * i / m) for i in range(m + 1)]; o = torno(nombre, P, mat, n, padre, 180)
    for a in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(o, a, False)
    return o


def imagen(nombre, A, color=True):
    """numpy (alto, ancho, 3|4) en 0–1 → imagen de Blender."""
    h, w = A.shape[:2]; im = D.images.get(nombre) or D.images.new(nombre, w, h, alpha=True, float_buffer=False)
    im.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; B = np.ones((h, w, 4), np.float32); B[..., :A.shape[2]] = A; im.pixels.foreach_set(B[::-1].ravel()); im.update(); im.pack(); return im


# ---------- luces ----------
def area(nombre, p, a, tam, e, col=(1, 1, 1), tam2=None, padre=None, abre=None):
    l = D.lights.new(nombre, 'AREA'); l.energy = e; l.color = col; l.size = tam
    if tam2: l.shape = 'RECTANGLE'; l.size_y = tam2
    if abre: l.spread = math.radians(abre)
    o = une(D.objects.new(nombre, l), padre); mira(o, p, a); o.visible_camera = False; return o


def foco(nombre, p, a, e, col, angulo=40, r=.05, borde=1., padre=None):
    l = D.lights.new(nombre, 'SPOT'); l.energy = e; l.color = col; l.spot_size = math.radians(angulo); l.spot_blend = borde; l.shadow_soft_size = r
    o = une(D.objects.new(nombre, l), padre); mira(o, p, a); return o


def punto(nombre, p, e, col, r=.05, padre=None):
    l = D.lights.new(nombre, 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; o = une(D.objects.new(nombre, l), padre); o.location = p; return o


def panel(nombre, p, a, w, h, col, f, padre=None, ventana=0, degradado=True):
    """Panel de luz que solo se ve reflejado (metales, cristales). ventana=n: dibuja cruces, como una ventana."""
    n = Nodos(nombre); uv = n('ShaderNodeSeparateXYZ', {0: n('ShaderNodeTexCoord').outputs['UV']}); u, v = uv.outputs[0], uv.outputs[1]; k = f
    if degradado: k = n.mate('MULTIPLY', k, n.mate('POWER', n.mate('MULTIPLY', n.mate('SINE', n.mate('MULTIPLY', u, math.pi)), n.mate('SINE', n.mate('MULTIPLY', v, math.pi)), clamp=True), .8))
    if ventana:
        for c in (u, v): k = n.mate('MULTIPLY', k, n.mate('GREATER_THAN', n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', n.mate('MULTIPLY', c, float(ventana))), .5)), 0.0) if False else n.mate('LESS_THAN', n.mate('ABSOLUTE', n.mate('SUBTRACT', n.mate('FRACT', n.mate('MULTIPLY', c, float(ventana))), .5)), .455))
    m = n.fin(n('ShaderNodeEmission', {0: col, 1: k})); m.cycles.emission_sampling = 'NONE'
    o = objeto(nombre, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], m, False, padre, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); mira(o, p, a)
    for z in ('visible_camera', 'visible_diffuse', 'visible_shadow', 'visible_transmission'): setattr(o, z, False)
    return o


def ambiente(col, f):
    w = D.worlds.get('ambiente') or D.worlds.new('ambiente'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = f; return w


# ---------- cámara y salida ----------
def camara(w=720, h=1280):
    c = D.cameras.new('camara'); o = une(D.objects.new('camara', c)); bpy.context.scene.camera = o; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.clip_start = .01; c.clip_end = 2000; c.dof.use_dof = True; return o


def enfoca(o, p, a, campo=30., foco_=None, f=2.8, rodar=0.):
    """campo = ángulo horizontal en grados; foco_ = distancia de enfoque; f = diafragma con 1 unidad = 10 cm."""
    mira(o, p, a, rodar); c = o.data; c.lens = 18 / math.tan(math.radians(campo) / 2)
    c.dof.focus_distance = foco_ if foco_ else (Vector(a) - Vector(p)).length; c.dof.aperture_fstop = f * .01 if False else f


def config(w, h, muestras=12, movimiento=False, umbral=.04, niebla=(5, 60), semilla=0):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.fps = 30; r.use_persistent_data = True
    c = sc.cycles; c.device = 'CPU'; c.samples = muestras; c.use_adaptive_sampling = True; c.adaptive_threshold = umbral; c.adaptive_min_samples = max(4, muestras // 3)
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.volume_bounces, c.transparent_max_bounces = 6, 2, 3, 4, 0, 16
    c.sample_clamp_direct, c.sample_clamp_indirect, c.blur_glossy = 0, 3, .6; c.caustics_reflective = c.caustics_refractive = False; c.seed = semilla; c.use_animated_seed = True
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'
    if hasattr(c, 'denoising_quality'): c.denoising_quality = 'BALANCED'
    c.use_light_tree = True; sc.cycles_curves.shape = 'RIBBONS'; sc.cycles_curves.subdivisions = 2; r.use_motion_blur = movimiento; r.motion_blur_shutter = .5
    vl = bpy.context.view_layer; vl.use_pass_mist = True; m = sc.world.mist_settings if sc.world else ambiente((0, 0, 0), 0).mist_settings; m.start, m.depth = niebla; m.falloff = 'LINEAR'
    im = r.image_settings
    if hasattr(im, 'media_type'): im.media_type = 'MULTI_LAYER_IMAGE'
    im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'NONE'; r.film_transparent = False; return sc


def lee_exr(ruta):
    """EXR sin comprimir, de una o varias piezas (Blender 5 guarda una por capa) → {canal: matriz}."""
    b = open(ruta, 'rb').read(); i = 8; varias = struct.unpack_from('<i', b, 4)[0] & 0x1000; H = []; R = {}
    while True:
        at = {}
        while b[i]:
            j = b.index(0, i); n = b[i:j].decode(); i = b.index(0, j + 1) + 1; s = struct.unpack_from('<i', b, i)[0]; i += 4; at[n] = b[i:i + s]; i += s
        i += 1; H.append(at)
        if not varias or not b[i]: i += 1 if varias else 0; break
    for at in H:
        assert at['compression'][0] == 0, 'el EXR viene comprimido'
        x0, y0, x1, y1 = struct.unpack('<4i', at['dataWindow']); w, h = x1 - x0 + 1, y1 - y0 + 1; q = at['channels']; k = 0; C = []
        while q[k]: j = q.index(0, k); C.append((q[k:j].decode(), struct.unpack_from('<i', q, j + 1)[0])); k = j + 17
        fila = sum(w * (2 if t == 1 else 4) for _, t in C); of = np.frombuffer(b, '<u8', h, i).astype(np.int64) + (12 if varias else 8); i += 8 * h
        B = np.frombuffer(b, np.uint8); A = B[of[:, None] + np.arange(fila)] if np.ptp(of) != (h - 1) * (of[1] - of[0]) else np.lib.stride_tricks.as_strided(B[of[0]:], (h, fila), (int(of[1] - of[0]), 1)); o = 0
        for n, t in C: s = w * (2 if t == 1 else 4); R[n] = np.frombuffer(A[:, o:o + s].tobytes(), np.float16 if t == 1 else np.float32).reshape(h, w).astype(np.float32); o += s
    return R


def png16(ruta, A):
    """uint16 (alto, ancho[, 3]) → PNG de 16 bits (rápido, sin librerías)."""
    h, w = A.shape[:2]; c = 1 if A.ndim == 2 else A.shape[2]; L = A.astype('>u2').reshape(h, -1); f = np.zeros((h, 1 + w * c * 2), np.uint8); f[:, 1:] = L.view(np.uint8).reshape(h, -1)
    def t(k, d): return struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d))
    x = b'\x89PNG\r\n\x1a\n' + t(b'IHDR', struct.pack('>IIBBBBB', w, h, 16, 0 if c == 1 else 2, 0, 0, 0)) + t(b'IDAT', zlib.compress(f.tobytes(), 1)) + t(b'IEND', b'')
    open(ruta + '.tmp', 'wb').write(x); os.replace(ruta + '.tmp', ruta)


def log(x): return np.clip((np.log2(np.maximum(x, 0) + 1 / 256) + 8) / 16, 0, 1)


def dibuja(ruta):
    """Dibuja el fotograma y guarda ruta.png (color en logaritmo, 16 bits) y ruta_n.png (niebla/distancia)."""
    sc = bpy.context.scene; e = ruta + '.exr'; sc.render.filepath = e; bpy.ops.render.render(write_still=True); R = lee_exr(e); os.remove(e)
    k = next(c for c in R if c.endswith('Combined.R'))[:-1]; A = np.stack([R[k + c] for c in 'RGB'], -1); n = next(R[c] for c in R if 'Mist' in c)
    png16(ruta + '_n.png', (np.clip(n, 0, 1) * 65535).astype(np.uint16)); png16(ruta + '.png', (log(A) * 65535).astype(np.uint16)); return A, n
