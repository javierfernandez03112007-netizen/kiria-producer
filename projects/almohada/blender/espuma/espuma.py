"""Plano H · la almohada por dentro: corte limpio, núcleo de espuma viscoelástica de celda abierta (poros con relieve
de verdad: desplazamiento con subdivisión adaptativa) y una mano que aprieta; la huella se queda y se recupera despacio.

Uso (desde esta carpeta):
    /opt/bpy/bin/python espuma.py [--forma forma.json] muestras            # renders de prueba en muestras/
    /opt/bpy/bin/python espuma.py [--forma F] frame corte 0.5 salida.jpg   # un momento (corte|apretar|recuperar|macro, t)
    /opt/bpy/bin/python espuma.py [--forma F] anim apretar 0 1 30 carpeta/  # serie de fotogramas (t0, t1, n)
Variables: W, H (resolución, 540×960 por defecto), SPP (muestras), FORMA (JSON de la forma), CORTE_X (plano del corte).

Desde Python:
    import espuma; E = espuma.Escena(forma)         # forma = dict del JSON (forma_provisional.json o forma_ajustada.json)
    E.corte(t); E.apretar(t); E.recuperar(t); E.macro(t)   # cada una deja la escena (objetos y cámara) en su momento t∈[0,1]
"""
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import comun as C  # noqa: E402  (añade ../ al path)
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from scipy import ndimage as ndi  # noqa: E402

import almohada2  # noqa: E402
from almohada import nodos, N, mate  # noqa: E402
import mano as MANO  # noqa: E402

GROSOR_FUNDA = 0.0025          # funda acolchada fina (m)
CORTE_X = float(os.environ.get('CORTE_X', 0.0))
COL_ESPUMA = (0.80, 0.775, 0.715)    # blanco roto / crema muy suave (lineal)
COL_FONDO = (0.62, 0.50, 0.37)      # beige claro y cálido (lineal)
COL_MUNDO = (0.95, 0.82, 0.66)
CELDA = float(os.environ.get('CELDA', 0.00055))   # tamaño medio de la celda de la espuma (m)


# ------------------------------------------------------------------ materiales
def mat_espuma(nombre='espuma_visco', celda=CELDA, prof=None):
    """Espuma de celda abierta: celdas de Voronoi 3D cortadas por el plano (copas con paredes finas), ventanas más
    hondas a la celda siguiente y una segunda escala más fina. Desplazamiento real (necesita subdivisión adaptativa).
    Las coordenadas salen del atributo 'rest' (posición sin deformar): los poros se aplastan con la espuma."""
    prof = prof or celda * 0.55
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.95
    bs.inputs['Subsurface Weight'].default_value = 0.25
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.9, 0.75)
    bs.inputs['Subsurface Scale'].default_value = 0.0015
    bs.inputs['Specular IOR Level'].default_value = 0.3
    lk.new(bs.outputs[0], out.inputs['Surface'])
    at = N(nt, 'ShaderNodeAttribute', attribute_name='rest', attribute_type='GEOMETRY')

    def celdas(esc, semilla):
        mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / esc,) * 3
        mp.inputs['Location'].default_value = (semilla * 13.1, semilla * 7.7, semilla * 3.3)
        lk.new(at.outputs['Vector'], mp.inputs['Vector'])
        ve = N(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE', voronoi_dimensions='3D')
        ve.inputs['Scale'].default_value = 1.0; ve.inputs['Randomness'].default_value = 0.9
        lk.new(mp.outputs[0], ve.inputs['Vector'])
        v1 = N(nt, 'ShaderNodeTexVoronoi', feature='F1', voronoi_dimensions='3D')
        v1.inputs['Scale'].default_value = 1.0; v1.inputs['Randomness'].default_value = 0.9
        lk.new(mp.outputs[0], v1.inputs['Vector'])
        # copa: 0 en la pared, −1 dentro (perfil redondo)
        pared = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        pared.inputs['From Min'].default_value = 0.015; pared.inputs['From Max'].default_value = 0.20
        lk.new(ve.outputs['Distance'], pared.inputs['Value'])
        copa = mate(nt, 'SQRT', pared.outputs[0])
        # ventana a la celda de detrás: en la mitad de las celdas, un agujero hondo en el fondo de la copa
        rnd = N(nt, 'ShaderNodeSeparateColor'); lk.new(v1.outputs['Color'], rnd.inputs[0])
        abre = mate(nt, 'GREATER_THAN', rnd.outputs[0], 0.35)
        ven = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        ven.inputs['From Min'].default_value = 0.28; ven.inputs['From Max'].default_value = 0.12
        lk.new(mate(nt, 'MULTIPLY', v1.outputs['Distance'], mate(nt, 'ADD', mate(nt, 'MULTIPLY', rnd.outputs[1], 0.6), 0.7)),
               ven.inputs['Value'])
        hondo = mate(nt, 'MULTIPLY', mate(nt, 'MULTIPLY', ven.outputs[0], abre), 1.3)
        # celdas más grandes o más pequeñas: profundidad por celda
        pc = mate(nt, 'ADD', mate(nt, 'MULTIPLY', rnd.outputs[2], 0.6), 0.7)
        return mate(nt, 'MULTIPLY', mate(nt, 'ADD', copa, hondo), pc)
    h1 = celdas(celda, 0)
    h2 = celdas(celda * 0.45, 1)
    h = mate(nt, 'ADD', h1, mate(nt, 'MULTIPLY', h2, 0.3))                  # 0 … ≈ 2,3 (hacia dentro)
    # textura fina de los filamentos de las paredes
    nz = N(nt, 'ShaderNodeTexNoise', noise_dimensions='3D'); nz.inputs['Scale'].default_value = 1.0 / (celda * 0.15)
    nz.inputs['Detail'].default_value = 2
    lk.new(at.outputs['Vector'], nz.inputs['Vector'])
    h = mate(nt, 'ADD', h, mate(nt, 'MULTIPLY', nz.outputs['Fac'], 0.12))
    dsp = N(nt, 'ShaderNodeDisplacement')
    dsp.inputs['Midlevel'].default_value = 0.0
    dsp.inputs['Scale'].default_value = -prof
    lk.new(h, dsp.inputs['Height'])
    lk.new(dsp.outputs[0], out.inputs['Displacement'])
    # color: crema, algo más oscuro y cálido al fondo de los poros (luz que entra y rebota en la espuma)
    col = N(nt, 'ShaderNodeMix', data_type='RGBA')
    col.inputs['A'].default_value = (*COL_ESPUMA, 1)
    col.inputs['B'].default_value = (COL_ESPUMA[0] * 0.80, COL_ESPUMA[1] * 0.76, COL_ESPUMA[2] * 0.66, 1)
    lk.new(mate(nt, 'MULTIPLY', h, 0.45, clamp=True), col.inputs['Factor'])
    lk.new(col.outputs['Result'], bs.inputs['Base Color'])
    m.displacement_method = 'DISPLACEMENT'
    return m


def mat_corte_tela(nombre, col):
    """Canto cortado de la funda: tela de punto con su relleno fino, fibroso."""
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = nodos(m)
    out = N(nt, 'ShaderNodeOutputMaterial')
    bs = N(nt, 'ShaderNodeBsdfPrincipled')
    bs.inputs['Roughness'].default_value = 0.95
    bs.inputs['Sheen Weight'].default_value = 0.6
    lk.new(bs.outputs[0], out.inputs['Surface'])
    tc = N(nt, 'ShaderNodeTexCoord')
    nz = N(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6000; nz.inputs['Detail'].default_value = 3
    lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    c = N(nt, 'ShaderNodeMix', data_type='RGBA')
    c.inputs['A'].default_value = (*col, 1); c.inputs['B'].default_value = tuple(x * 0.8 for x in col) + (1,)
    lk.new(nz.outputs['Fac'], c.inputs['Factor']); lk.new(c.outputs['Result'], bs.inputs['Base Color'])
    bu = N(nt, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.6; bu.inputs['Distance'].default_value = 0.0003
    lk.new(nz.outputs['Fac'], bu.inputs['Height']); lk.new(bu.outputs[0], bs.inputs['Normal'])
    return m


# ------------------------------------------------------------------ geometría
def _bisecar(ob, x, quedar_pos=True):
    bm = bmesh.new(); bm.from_mesh(ob.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(x, 0, 0), plane_no=(1, 0, 0),
                           clear_inner=quedar_pos, clear_outer=not quedar_pos)
    bm.to_mesh(ob.data); bm.free()
    ob.data.update()


def _copiar(ob, nombre):
    o2 = ob.copy(); o2.data = ob.data.copy(); o2.name = nombre
    bpy.context.scene.collection.objects.link(o2)
    return o2


def _aplicar_mods(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    old = ob.data; ob.data = me; bpy.data.meshes.remove(old)


def funda_media(base, nombre, x, pos=True):
    """Media funda cortada por el plano x, con grosor hacia dentro y el canto con su material de corte."""
    ob = _copiar(base, nombre)
    _bisecar(ob, x, pos)
    me = ob.data
    me.materials.append(bpy.data.materials.get('corte_tela') or mat_corte_tela('corte_tela', (0.80, 0.81, 0.83)))
    me.materials.append(bpy.data.materials.get('corte_malla') or mat_corte_tela('corte_malla', (0.26, 0.27, 0.29)))
    so = ob.modifiers.new('grosor', 'SOLIDIFY')
    so.thickness = GROSOR_FUNDA; so.offset = -1.0
    so.use_rim = True; so.material_offset_rim = 2
    so.use_even_offset = True
    _aplicar_mods(ob)
    return ob


def ribete_medio(rib, nombre, x, pos=True):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(rib.evaluated_get(dg))
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    _bisecar(ob, x, pos)
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def tapa(m, x, nombre, paso=0.0008, lado=1.0, adentro=0.0012):
    """Cara del corte de la espuma: rejilla en (y, z) dentro de la sección (un poco metida bajo la funda)."""
    ys = np.arange(almohada2.forma2.Y0, almohada2.forma2.Y1, paso)
    zs = np.arange(0.0, 0.15, paso)
    YY, ZZ = np.meshgrid(ys, zs, indexing='ij')
    s = m.sdf(np.full(YY.size, x), YY.ravel(), ZZ.ravel()).reshape(YY.shape)
    dentro = s < -adentro
    q = dentro[:-1, :-1] & dentro[1:, :-1] & dentro[1:, 1:] & dentro[:-1, 1:]
    usado = np.zeros_like(dentro)
    usado[:-1, :-1] |= q; usado[1:, :-1] |= q; usado[1:, 1:] |= q; usado[:-1, 1:] |= q
    idx = -np.ones(YY.shape, int); idx[usado] = np.arange(usado.sum())
    xc = x + 0.0002 * lado                       # 0,2 mm por dentro del canto de la funda (sin parpadeo)
    V = np.stack([np.full(usado.sum(), xc), YY[usado], ZZ[usado]], 1)
    I, J = np.nonzero(q)
    if lado > 0:      # normal hacia −X (mira a la cámara que está en −X)
        F = np.stack([idx[I, J], idx[I, J + 1], idx[I + 1, J + 1], idx[I + 1, J]], 1)
    else:
        F = np.stack([idx[I, J], idx[I + 1, J], idx[I + 1, J + 1], idx[I, J + 1]], 1)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(V.tolist(), [], F.tolist())
    me.update()
    at = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    at.data.foreach_set('vector', V.ravel())
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def con_poros(ob, mat):
    ob.data.materials.append(mat)
    sd = ob.modifiers.new('poros', 'SUBSURF')
    sd.subdivision_type = 'SIMPLE'
    sd.levels = 0
    sd.render_levels = 1
    sd.use_adaptive_subdivision = True
    sd.adaptive_pixel_size = float(os.environ.get('DICING', 1.0))
    return ob


class Huella:
    """Campo de hundimiento con la forma de la mano: lo que la mano se mete por debajo de la superficie de arriba,
    suavizado (la espuma se curva alrededor) y con memoria (se recupera despacio cuando la mano se va)."""

    def __init__(self, V, paso=0.0015):
        self.paso = paso
        self.x0, self.y0 = V[:, 0].min() - 0.01, V[:, 1].min() - 0.01
        nx = int((V[:, 0].max() + 0.01 - self.x0) / paso) + 1
        ny = int((V[:, 1].max() + 0.01 - self.y0) / paso) + 1
        H = np.full((nx, ny), -1.0)
        i, j = self.ij(V[:, 0], V[:, 1])
        np.maximum.at(H, (i, j), V[:, 2])
        lleno = H > 0
        # rellenar huecos (celdas sin vértices) con el vecino más cercano
        ind = ndi.distance_transform_edt(~lleno, return_distances=False, return_indices=True)
        self.H = H[tuple(ind)]
        self.I = np.zeros_like(self.H)

    def ij(self, x, y):
        i = np.clip(((x - self.x0) / self.paso).astype(int), 0, (self.H.shape[0] if hasattr(self, 'H') else 10 ** 6) - 1)
        j = np.clip(((y - self.y0) / self.paso).astype(int), 0, (self.H.shape[1] if hasattr(self, 'H') else 10 ** 6) - 1)
        return i, j

    def muestra(self, G, x, y):
        return ndi.map_coordinates(G, [(x - self.x0) / self.paso, (y - self.y0) / self.paso], order=1, mode='nearest')

    def penetracion(self, P, crudo=False):
        """Cuánto se mete la mano (puntos P) por debajo de la superficie sin hundir, en la rejilla."""
        B = np.full(self.H.shape, 9.0)
        i, j = self.ij(P[:, 0], P[:, 1])
        np.minimum.at(B, (i, j), P[:, 2])
        B = ndi.grey_erosion(B, size=3)            # cerrar huecos entre vértices
        return (self.H - B) if crudo else np.maximum(self.H - B, 0.0)

    def campo(self, pen):
        """La espuma rodea la mano: el hundimiento justo bajo la mano y una cubeta suave alrededor."""
        if pen.max() <= 0:
            return np.zeros_like(pen)
        g = lambda x, mm: ndi.gaussian_filter(x, mm * 0.001 / self.paso)
        a = g(ndi.grey_dilation(pen, size=5), 3.0)            # bajo la mano, con los bordes redondeados
        b = g(pen, 14.0); b *= 0.40 * pen.max() / max(b.max(), 1e-9)   # cubeta ancha alrededor
        return np.maximum(a, b)

    def desplazar(self, V0, I):
        """Hundimiento en z: entero arriba y cero en la base (compresión de la espuma)."""
        hz = self.muestra(self.H, V0[:, 0], V0[:, 1])
        f = np.clip(V0[:, 2] / np.maximum(hz, 0.01), 0, 1) ** 1.3
        d = self.muestra(I, V0[:, 0], V0[:, 1]) * f
        V = V0.copy(); V[:, 2] -= d
        return V


def _coords(ob):
    V = np.zeros(len(ob.data.vertices) * 3); ob.data.vertices.foreach_get('co', V)
    return V.reshape(-1, 3)


def _poner(ob, V):
    ob.data.vertices.foreach_set('co', V.ravel()); ob.data.update()


class Escena:
    def __init__(self, forma=None, w=None, h=None, spp=None, fondo=True):
        forma = forma or C.cargar_forma()
        self.sc = C.escena(int(w or os.environ.get('W', 540)), int(h or os.environ.get('H', 960)),
                           int(spp or os.environ.get('SPP', 32)))
        # luz de mañana: fondo beige claro y cálido (como el resto del vídeo), nada de gris de estudio
        C.mundo(COL_MUNDO, 0.55)
        if fondo:
            C.estudio(COL_FONDO)
        A = almohada2.construir(forma)
        self.m = A['modelo']
        base, rib = A['almohada'], A['ribete']
        x = CORTE_X
        self.mat_esp = mat_espuma()
        # mitad que se queda (+X) y mitad que se va (−X)
        self.funda = funda_media(base, 'funda_der', x, True)
        self.rib = ribete_medio(rib, 'ribete_der', x, True)
        self.tapa = con_poros(tapa(self.m, x, 'espuma_corte', lado=1), self.mat_esp)
        self.funda_i = funda_media(base, 'funda_izq', x, False)
        self.rib_i = ribete_medio(rib, 'ribete_izq', x, False)
        self.tapa_i = con_poros(tapa(self.m, x, 'espuma_corte_izq', lado=-1), self.mat_esp)
        self.izq = bpy.data.objects.new('mitad_izq', None)
        self.sc.collection.objects.link(self.izq)
        for o in (self.funda_i, self.rib_i, self.tapa_i):
            o.parent = self.izq
        for o in (base, rib):
            bpy.data.objects.remove(o, do_unlink=True)
        # deformación
        self.V0 = {o.name: _coords(o) for o in (self.funda, self.rib, self.tapa)}
        self.hue = Huella(self.V0['funda_der'])
        self.I_pico = None
        # mano
        self.mano = MANO.obtener_mano('mano')
        self.mano.hide_render = True
        self.cam = C.camara(lens=50)
        self.luces()

    def luces(self):
        # caja grande arriba a la izquierda (lado de la cámara), relleno suave a la derecha, recorte por detrás
        # ventana grande de mañana arriba a la izquierda (cálida), relleno suave y un recorte dorado por detrás
        C.area('clave', (-0.9, -0.55, 1.0), (0.05, 0, 0.05), 60, 1.4, (1.0, 0.90, 0.76))
        C.area('relleno', (0.4, -1.1, 0.45), (0.05, 0, 0.06), 10, 1.5, (1.0, 0.95, 0.88))
        C.area('recorte', (0.5, 0.9, 0.6), (0.05, 0, 0.06), 45, 0.8, (1.0, 0.86, 0.68))

    # ---------------------------------------------------------- estado
    def _hundir(self, I):
        self.I_actual = I
        for o in (self.funda, self.rib, self.tapa):
            _poner(o, self.hue.desplazar(self.V0[o.name], I))

    def _mano_en(self, bajada):
        """Mano con la palma sobre el hueco, junto al corte; bajada = cuánto se mete por debajo de la superficie (m)."""
        px, py = CORTE_X + float(os.environ.get('MANO_X', 0.105)), float(os.environ.get('MANO_Y', -0.01))
        z0 = float(self.hue.muestra(self.hue.H, np.array([px]), np.array([py]))[0])
        pose = dict(yaw=math.radians(float(os.environ.get('MANO_YAW', 108))), cabeceo=math.radians(3))
        if not hasattr(self, '_toque'):
            # altura a la que la mano toca la superficie por primera vez (lo más hondo de la mano = 0)
            MANO.colocar(self.mano, (px, py, z0), **pose); bpy.context.view_layer.update()
            self._toque = float(self.hue.penetracion(MANO.puntos_mundo(self.mano), crudo=True).max())
        MANO.colocar(self.mano, (px, py, z0 + self._toque - bajada), **pose)
        bpy.context.view_layer.update()

    def _pts(self, entera):
        V = self.V0['funda_der'][::50]
        if entera:
            V = np.r_[V, V * np.array([-1, 1, 1])]
        return V

    # dirección de la cámara: desde la izquierda-delante y arriba, mirando la cara del corte
    DIR_A = (-0.55, -0.62, 0.80)      # al principio (almohada entera, más de frente)
    DIR_B = (-0.80, -0.42, 0.75)      # al final (el corte de cara)

    def _cam(self, s, entera_peso):
        d = np.array(C.mezcla(self.DIR_A, self.DIR_B, s))
        oA, oB = np.array((0.0, -0.01, 0.04)), np.array((CORTE_X + 0.10, -0.015, 0.045))
        o = oA * entera_peso + oB * (1 - entera_peso)
        DA = C.encuadrar(self.cam, oA, d, self._pts(True), 0.05)
        DB = C.encuadrar(self.cam, oB, d, self._pts(False), 0.06)
        C.mirar(self.cam, o + d / np.linalg.norm(d) * (DA * entera_peso + DB * (1 - entera_peso)), o)

    def _camara_corte(self, t):
        s = C.suave(t)
        self._cam(s, 1 - C.suave(min(max((t - 0.15) / 0.85, 0), 1)))

    def corte(self, t):
        """0: almohada entera; la mitad izquierda se separa y sale por la izquierda del cuadro; 1: el corte a la vista."""
        self._hundir(np.zeros_like(self.hue.H)); self.mano.hide_render = True
        s = C.eo(min(t / 0.8, 1.0))
        self.izq.location = (-0.03 * min(s * 4, 1) - 0.55 * s, 0.30 * s, 0.10 * math.sin(math.pi * min(s, 1)) * 0.6)
        self.izq.rotation_euler = (0, 0, math.radians(-25) * s)
        self._camara_corte(t)

    def macro(self, t):
        """Macro de los poros del corte (≈ 1 s): la cámara muy cerca de la cara cortada, todo enfocado."""
        self.izq.location = (-5, 0, 0)
        self._hundir(np.zeros_like(self.hue.H)); self.mano.hide_render = True
        y0, z0 = -0.06, 0.035
        p = C.mezcla((CORTE_X - 0.040, y0 + 0.012, z0 + 0.012), (CORTE_X - 0.026, y0 + 0.006, z0 + 0.007), C.suave(t))
        C.mirar(self.cam, p, (CORTE_X, y0, z0))
        self.cam.data.lens = 50

    def _camara_mano(self, s):
        """s∈[0,2]: 0 = donde acaba el corte; empujón (s 0–0,45) hasta el plano corto de la mano y el corte, luego deriva lenta."""
        oA = np.array((CORTE_X + 0.10, -0.015, 0.045))
        oB = np.array((CORTE_X + 0.035, -0.02, 0.05))
        dB = np.array((-0.85, -0.42, 0.52)); dB /= np.linalg.norm(dB)
        if os.environ.get('DIST_MANO'):
            DB = float(os.environ['DIST_MANO'])
        else:
            # la media almohada entera en el cuadro (nada cortado por los lados); la mano entra por arriba
            if not hasattr(self, '_DB'):
                self._DB = C.encuadrar(self.cam, oB, dB, self._pts(False), 0.035)
            DB = self._DB
        self._cam(1.0, 0.0)
        pA = np.array(self.cam.location)
        k = C.eo(min(s / 0.45, 1.0))
        deriva = 1 - 0.035 * max(s - 0.45, 0) / 1.55
        o = oA * (1 - k) + oB * k
        p = pA * (1 - k) + (oB + dB * DB * deriva) * k
        C.mirar(self.cam, p, o)

    def apretar(self, t):
        """La mano baja (0–0,3), aprieta despacio hasta ≈ 3,5 cm (0,3–0,85) y se queda (0,85–1)."""
        self.izq.location = (-5, 0, 0)
        self.mano.hide_render = False
        prof = float(os.environ.get('PROF', 0.028))
        if t < 0.3:
            baj = -0.12 * (1 - C.suave(t / 0.3)) ** 1.0      # llega desde arriba
        else:
            baj = prof * C.suave((t - 0.3) / 0.55)
        self._mano_en(baj)
        P = MANO.puntos_mundo(self.mano)
        I = self.hue.campo(self.hue.penetracion(P))
        self._hundir(I)
        self._camara_mano(t)

    def pico(self):
        """Huella al final de apretar (t=1): se calcula una vez y no depende de lo renderizado antes."""
        if self.I_pico is None:
            self._mano_en(float(os.environ.get('PROF', 0.028)))
            self.I_pico = self.hue.campo(self.hue.penetracion(MANO.puntos_mundo(self.mano)))
        return self.I_pico

    def punto(self, mundo):
        """Un punto de la espuma sin deformar → dónde está ahora (con el hundimiento actual)."""
        P = np.asarray(mundo, float).reshape(1, 3)
        I = getattr(self, 'I_actual', None)
        return self.hue.desplazar(P, I)[0] if I is not None else P[0]

    def recuperar(self, t):
        """La mano se retira deprisa (0–0,25) y la huella se queda y vuelve despacio a su forma (≈ 1–2 s)."""
        self.izq.location = (-5, 0, 0)
        pico = self.pico()
        prof = float(os.environ.get('PROF', 0.028))
        sube = C.suave(t / 0.25)
        self._mano_en(prof - 0.16 * sube)
        self.mano.hide_render = sube >= 1
        # la espuma viscoelástica va por detrás de la mano: memoria que se borra despacio
        r = max(0.0, 1 - C.suave(max(t - 0.06, 0) / 0.94)) ** 1.6
        P = MANO.puntos_mundo(self.mano)
        I = np.maximum(self.hue.campo(self.hue.penetracion(P)), pico * r)
        self._hundir(I)
        self._camara_mano(1 + t)


def _args():
    a = sys.argv[1:]
    if '--' in a:
        a = a[a.index('--') + 1:]
    forma = None
    if '--forma' in a:
        i = a.index('--forma'); forma = C.cargar_forma(a[i + 1]); del a[i:i + 2]
    return forma, a


if __name__ == '__main__':
    forma, a = _args()
    E = Escena(forma)
    cmd = a[0] if a else 'muestras'
    if cmd == 'frame':
        getattr(E, a[1])(float(a[2])); C.render(a[3])
    elif cmd == 'anim':
        f, t0, t1, n, d = a[1], float(a[2]), float(a[3]), int(a[4]), a[5]
        for k in range(n):
            t = t0 + (t1 - t0) * k / max(n - 1, 1)
            getattr(E, f)(t); C.render(os.path.join(d, f'{f}_{k:04d}.jpg'))
    else:
        mu = os.path.join(HERE, 'muestras')
        sel = a[1:] or ['corte0', 'corte05', 'corte1', 'macro', 'apretar05', 'apretar1', 'recuperar02', 'recuperar05', 'recuperar1']
        tabla = {'corte0': ('corte', 0.0), 'corte05': ('corte', 0.5), 'corte1': ('corte', 1.0), 'macro': ('macro', 0.5),
                 'apretar05': ('apretar', 0.55), 'apretar1': ('apretar', 1.0), 'recuperar02': ('recuperar', 0.2),
                 'recuperar05': ('recuperar', 0.5), 'recuperar1': ('recuperar', 1.0)}
        for s in sel:
            f, t = tabla[s]
            getattr(E, f)(t); C.render(os.path.join(mu, f'H_{s}.jpg'))
