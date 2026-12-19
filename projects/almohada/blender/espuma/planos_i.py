"""Plano I del anuncio de la almohada (fotogramas 832–984 del vídeo, 30 fps; 27,72–32,80 s).
Voz: «Por fuera, un tejido suave y transpirable, con una funda que se quita y se lava.»

plano(f) deja la escena lista para el fotograma f del vídeo. Sin estado: lo que sale depende solo de f (las escenas se
construyen la primera vez que se piden y luego solo se mueve lo que cambia; las telas salen de sim/, simuladas UNA vez).

Subescenas (cortes secos en la palabra, tiempos de ../../tiempos.json):
  832–859  «Por fuera»     la almohada entera por fuera (forma_ajustada) y empuje lento hacia el tejido de arriba
  860–891  «tejido»        macro del acolchado: dos dedos lo acarician y la tela se hunde (Tejido.acariciar)
  892–926  «transpirable»  macro de la malla 3D, la cámara sube de canto a cenital, el aire sube por ella (Tejido.malla)
  927–955  «funda»         la cremallera se abre y la tapa de la funda sale (EscenaFunda.quitar, tela de sim/)
  956–984  «lava»          la funda cae dentro de una lavadora genérica sin marcas (tela de sim/), la cámara se acerca

Uso (desde esta carpeta):
  /opt/bpy/bin/python planos_i.py render A B [carpeta]    → carpeta/NNNN.png (por defecto frames/i), salta los hechos
  /opt/bpy/bin/python planos_i.py muestra F salida.png     → un fotograma (W, H, SPP para la resolución y muestras)
  /opt/bpy/bin/python planos_i.py marcas [marcas_I.json]   → puntos de las etiquetas en píxeles del cuadro 1080×1920
Variables: W (1080), H (1920), SPP (32), FORMA (../forma_ajustada.json).
"""
import json
import math
import os
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.environ.setdefault('W', '1080')
os.environ.setdefault('H', '1920')
os.environ.setdefault('SPP', '32')
os.environ.setdefault('FORMA', os.path.join(os.path.dirname(HERE), 'forma_ajustada.json'))
os.environ.setdefault('SIM', os.path.join(HERE, 'sim'))

import comun as C  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
import mano as MANO  # noqa: E402
import tejido  # noqa: E402
import funda  # noqa: E402

F0, F1 = 832, 984
SUB = [(832, 859, 'fuera'), (860, 891, 'acariciar'), (892, 926, 'malla'), (927, 955, 'funda'), (956, 984, 'lavadora')]
SIM = os.environ['SIM']

# ------------------------------------------------------------------ look: beige claro y cálido, luz de mañana
BEIGE = (0.74, 0.62, 0.48)          # lineal (≈ sRGB 223, 207, 185)
BEIGE_OSC = (0.60, 0.49, 0.37)
CALIDA = (1.0, 0.90, 0.76)          # sol de mañana
FRIA = (0.92, 0.95, 1.0)            # relleno de cielo


def _mano_horneada(nombre='mano'):
    """La mano provisional de mano.py, guardada en sim/mano.npz (no hace falta bajar MakeHuman en cada máquina)."""
    d = np.load(os.path.join(SIM, 'mano.npz'))
    V, n, f = d['V'], d['n'], d['f']
    caras, i = [], 0
    for k in n:
        caras.append(f[i:i + k].tolist()); i += k
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(V.tolist(), [], caras); me.update()
    me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(MANO.mat_piel())
    sd = ob.modifiers.new('sub', 'SUBSURF'); sd.levels = 1; sd.render_levels = 2
    return ob


MANO.obtener_mano = _mano_horneada


def _mundo(col, fuerza):
    w = bpy.context.scene.world
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*col, 1)
    bg.inputs['Strength'].default_value = fuerza


def _luz(nombre, W=None, col=None):
    o = bpy.data.objects.get(nombre)
    if o:
        if W is not None:
            o.data.energy = W
        if col is not None:
            o.data.color = col


def _color_mat(nombre, col):
    m = bpy.data.materials.get(nombre)
    if m:
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*col, 1)


def look(cual):
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.color_depth = '8'
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    sc.render.use_compositing = False          # sin bloom ni glare
    sc.cycles.samples = int(os.environ['SPP'])
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.seed = 0
    sc.cycles.use_animated_seed = False
    for cam in bpy.data.cameras:
        cam.dof.use_dof = False
    if cual in ('fuera', 'funda'):
        _mundo(BEIGE, 0.55)
        _color_mat('fondo', BEIGE)
        _luz('clave', 70, CALIDA)
        _luz('relleno', 14, FRIA)
        _luz('recorte', 30, (1.0, 0.95, 0.88))
    elif cual == 'acariciar':
        _mundo(BEIGE, 0.95)
        _luz('rasante', 14, CALIDA)
        _luz('relleno', 2.5, FRIA)
    elif cual == 'malla':
        _mundo(BEIGE, 0.25)
        _luz('rasante', 2.4, CALIDA)
        _luz('relleno', 0.8, FRIA)
        _luz('contra', 1.2, (1.0, 0.95, 0.88))
    elif cual == 'lavadora':
        _mundo(BEIGE, 0.6)
        _color_mat('suelo_lav', BEIGE_OSC)
        _color_mat('pared_lav', BEIGE)
        _luz('ventana', 40, CALIDA)
        _luz('relleno', 10, FRIA)
        _luz('dentro', 6, (1.0, 0.96, 0.9))


# ------------------------------------------------------------------ escenas
class Plano:
    def __init__(self):
        self.forma = C.cargar_forma(os.environ['FORMA'])
        self.T = tejido.Tejido(self.forma)
        self.actual = None
        self.lav_sim = None

    def _subescena(self, f):
        for a, b, n in SUB:
            if a <= f <= b:
                return a, b, n
        raise ValueError(f'fotograma {f} fuera del plano I ({F0}–{F1})')

    def _construir(self, n):
        clave = 'funda' if n in ('fuera', 'funda') else n
        if self.actual != clave:
            t0 = time.time()
            if clave == 'funda':
                self.T.quitar_funda(0.0)
                self.F = self.T.F
            elif clave == 'acariciar':
                self.T.acariciar(0.0)
            elif clave == 'malla':
                self.T.malla(0.0)
            elif clave == 'lavadora':
                self.T.lavadora(0.0)
                self.L = self.T.L
                self.lav_sim = np.load(os.path.join(funda.CACHE, f'lavadora_{self.L.N_SIM}.npy'))
            self.actual = clave
            print(f'escena {clave}: {time.time() - t0:.0f} s', flush=True)
        look(n)

    def __call__(self, f):
        a, b, n = self._subescena(f)
        self._construir(n)
        u = (f - a) / (b - a)             # 0–1 dentro de la subescena
        self.n, self.u = n, u
        getattr(self, '_' + n)(u)

    # «Por fuera»: la almohada entera (funda cerrada), empuje lento hacia el tejido de arriba
    def _fuera(self, u):
        F = self.F
        F.quitar(0.0)
        F.cursor.hide_render = True
        P = F.V0[::20]
        o0 = np.array((0.0, -0.01, 0.06)); o1 = np.array((-0.02, -0.03, 0.09))
        d0 = np.array((-0.30, -0.95, 0.80)); d1 = np.array((-0.22, -0.75, 0.95))
        k = C.suave(u) * 0.6 + 0.4 * u
        d = np.array(C.mezcla(d0, d1, k)); d /= np.linalg.norm(d)
        o = np.array(C.mezcla(o0, o1, k))
        D0 = C.encuadrar(F.cam, o0, d0 / np.linalg.norm(d0), P, 0.05)
        C.mirar(F.cam, o + d * D0 * (1.0 - 0.22 * k), o)

    def _acariciar(self, u):
        self.T.acariciar(0.10 + 0.85 * u)

    def _malla(self, u):
        self.T.malla(u)

    def _funda(self, u):
        # 9 fotogramas: la cremallera se abre; luego la tapa sale (simulación a ≈ 1,9× para que quepa en la palabra)
        if u < 0.30:
            t = 0.04 + 0.26 * C.suave(u / 0.30) * 0.6 + 0.26 * 0.4 * (u / 0.30)
        else:
            t = 0.30 + 0.60 * (u - 0.30) / 0.70
        self.F.quitar(t)

    def _lavadora(self, u):
        # la funda termina de caer y asentarse en el tambor (los últimos fotogramas de la simulación) y la cámara se acerca
        L = self.L
        S = self.lav_sim
        n = len(S)
        x = (n - 1) - 30 + 30 * C.eo(u)
        i = int(math.floor(x)); fr = x - i
        V = S[i] * (1 - fr) + S[min(i + 1, n - 1)] * fr
        me = L.tela.data
        me.vertices.foreach_set('co', V.ravel()); me.update()
        # encuadre: la lavadora entera (con la puerta abierta) dentro del cuadro, desde un poco arriba a la derecha
        # para ver el tambor por dentro, y un empuje lento hacia la boca (sin cortar nada por los lados)
        if not hasattr(self, 'lav_P'):
            bpy.data.objects['lav_bisagra'].rotation_euler = (0, 0, math.radians(-100))
            bpy.context.view_layer.update()
            Q = []
            for o in L.obs:
                if o.type == 'MESH':
                    M = o.matrix_world
                    Q += [tuple(M @ Vector(c)) for c in o.bound_box]
            self.lav_P = np.array(Q)
        o0 = np.array((-0.03, 0.20, 0.44)); o1 = np.array((0.0, 0.25, 0.47))
        d0 = np.array((0.16, -1.0, 0.42)); d0 /= np.linalg.norm(d0)
        d1 = np.array((0.12, -1.0, 0.36)); d1 /= np.linalg.norm(d1)
        D0 = C.encuadrar(L.cam, o0, d0, self.lav_P, 0.05)
        k = C.suave(u) * 0.5 + 0.5 * u
        d = np.array(C.mezcla(d0, d1, k)); d /= np.linalg.norm(d)
        C.mirar(L.cam, np.array(C.mezcla(o0, o1, k)) + d * D0 * (1.0 - 0.06 * k), C.mezcla(o0, o1, k))

    # ------------------------------------------------------------------ puntos de las etiquetas
    def punto(self):
        sc = bpy.context.scene
        n = self.n
        if n in ('acariciar', 'malla'):
            p = Vector((0, 0, 0))
        elif n == 'funda':
            A = funda._coords(self.F.alta.data)
            p = Vector(A[A[:, 2] > funda.Z_CREM + 0.01].mean(0))
        elif n == 'lavadora':
            p = Vector(funda._coords(self.L.tela.data).mean(0))
        else:
            return None
        bpy.context.view_layer.update()
        v = world_to_camera_view(sc, sc.camera, p)
        return [round(v.x * 1080, 1), round((1 - v.y) * 1920, 1)]


def render_rango(A, B, carpeta):
    os.makedirs(carpeta, exist_ok=True)
    P = Plano()
    for f in range(A, B + 1):
        ruta = os.path.join(carpeta, f'{f:04d}.png')
        if os.path.exists(ruta) and os.path.getsize(ruta) > 0:
            continue
        P(f)
        t0 = time.time()
        tmp = ruta[:-4] + '_tmp.png'
        bpy.context.scene.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        os.replace(tmp, ruta)
        print(f'fotograma {f} ({P.n}): {time.time() - t0:.1f} s', flush=True)


def marcas(ruta):
    P = Plano()
    out = {'tejido': {}, 'funda': {}}
    for f in range(860, F1 + 1):
        P(f)
        out['tejido' if f <= 926 else 'funda'][str(f)] = P.punto()
    json.dump({'puntos': out}, open(ruta, 'w'), indent=1)
    print('marcas →', ruta)


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    cmd = a[0] if a else 'render'
    if cmd == 'render':
        render_rango(int(a[1]), int(a[2]), a[3] if len(a) > 3 else os.path.join(HERE, 'frames', 'i'))
    elif cmd == 'muestra':
        P = Plano(); P(int(a[1]))
        bpy.context.scene.render.filepath = os.path.abspath(a[2])
        t0 = time.time(); bpy.ops.render.render(write_still=True)
        print(f'fotograma {a[1]} ({P.n}) {bpy.context.scene.render.resolution_x}×{bpy.context.scene.render.resolution_y}: '
              f'{time.time() - t0:.1f} s', flush=True)
    elif cmd == 'muestras':
        P = Plano()
        d = a[1]; os.makedirs(d, exist_ok=True)
        for f in map(int, a[2:]):
            P(f)
            bpy.context.scene.render.filepath = os.path.abspath(os.path.join(d, f'I_{f:04d}.png'))
            t0 = time.time(); bpy.ops.render.render(write_still=True)
            print(f'muestra {f} ({P.n}): {time.time() - t0:.1f} s', flush=True)
    elif cmd == 'marcas':
        marcas(a[1] if len(a) > 1 else os.path.join(HERE, 'marcas_I.json'))
