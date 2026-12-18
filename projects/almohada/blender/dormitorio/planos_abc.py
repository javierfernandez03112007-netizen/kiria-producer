"""Planos A, B y C de «Almohada cervical», animados a 30 fps con los tiempos de ../../tiempos.json (../../PLANOS.md).

    E = montar('AB')            # escena de noche (A y B comparten escena y cámara continua) — o montar('C') (mañana)
    plano('A', f, E)            # f = fotograma del vídeo (0 = 0,00 s); pone pose, almohada, anatomía, edredón y cámara
    D.render('sal.jpg', E['cam'])

Por línea de órdenes (fotogramas clave para revisar):
    /opt/bpy/bin/python planos_abc.py AB 30,62,75,88,120,139,163,175 muestras/planos [pct=50] [spp=48]
    /opt/bpy/bin/python planos_abc.py C 195,225,250,262 muestras/planos

Usa (sin copiarlas a esta rama) la persona de `alm-persona` y la anatomía de `alm-anatomia`:
    git fetch origin alm-persona alm-anatomia
    git worktree add /tmp/alm-persona origin/alm-persona ; git worktree add /tmp/alm-anatomia origin/alm-anatomia
(o las rutas de las variables PERSONA y ANATOMIA).

Qué pasa en cada plano (PLANOS.md):
- A 0,00–3,04: noche, boca arriba en la almohada alta, cuello doblado; a «doblado» (2,08) la piel del cuello (lado de la
  cámara) se abre y se ve la columna doblada, los músculos se tensan; la cámara se acerca al cuello (un acento).
- B 3,04–6,32: la cámara sigue hasta el perfil puro; a «alta» (4,64) acento corto sobre el cuello doblado; con «o» (5,20)
  la almohada alta se transforma en la blanda y a «se hunde» (5,44) se hunde: la cabeza baja y el cuello cae en extensión.
- C 6,32–9,04: mañana, la persona se incorpora y se lleva la mano derecha a la nuca; a «nuca» (8,56) la nuca se abre y sus
  músculos se marcan en rojo.
"""
import os, sys, json, math, time
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
BL = os.path.dirname(AQUI)
PERSONA = os.environ.get('PERSONA', '/tmp/alm-persona/projects/almohada/blender/persona')
ANATOMIA = os.environ.get('ANATOMIA', '/tmp/alm-anatomia/projects/almohada/blender/anatomia')
for p in (AQUI, PERSONA, ANATOMIA):
    if p not in sys.path:
        sys.path.insert(0, p)
import bpy, bmesh
from mathutils import Vector, Quaternion, Matrix
import dormitorio as D
import persona, poses
import anatomia as AN

FPS = 30
N_PELO = int(os.environ.get('N_PELO', 40000))


# ---------------------------------------------------------------- tiempos
def _palabras():
    d = json.load(open(os.path.join(os.path.dirname(BL), 'tiempos.json')))
    out = []
    for s in d:
        for w in s['words']:
            out.append((w['w'].lower().strip('.,…¿?¡!'), w['start'], w['end']))
    return out


PAL = _palabras()


def tp(palabra, n=0, despues=0.0):
    """Segundo en que empieza la n-ésima aparición de `palabra` a partir del segundo `despues`."""
    c = [s for w, s, e in PAL if w == palabra and s >= despues]
    return c[n]


T = {
    'A0': 0.0, 'doblado': tp('doblado'), 'B0': 3.04, 'alta': tp('alta'), 'o': tp('o', 0, 4.0), 'se_hunde': tp('se', 0, 5.0),
    'hunde': tp('hunde'), 'C0': 6.32, 'manana': tp('mañana'), 'nuca': tp('nuca'), 'C1': 9.04,
}


def ss(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def rampa(t, a, b):
    return ss((t - a) / (b - a))


# ---------------------------------------------------------------- almohada que se transforma (alta → blanda → hundida)
def _tubo(P, r, n=8):
    """Tubo cerrado de radio r alrededor del anillo P (vivo de la costura). Topología fija para cualquier P."""
    m = len(P)
    V = []
    for i in range(m):
        a, b = P[i - 1], P[(i + 1) % m]
        t = (b - a); t /= np.linalg.norm(t) + 1e-9
        up = np.array([0, 0, 1.0])
        nrm = np.cross(t, up); nrm /= np.linalg.norm(nrm) + 1e-9
        bi = np.cross(nrm, t)
        for k in range(n):
            ang = 2 * math.pi * k / n
            V.append(P[i] + r * (math.cos(ang) * nrm + math.sin(ang) * bi))
    F = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k) for i in range(m) for k in range(n)]
    return np.array(V), F


def almohada_mutante(c=None):
    """Almohada alta con shape keys 'blanda' (pasa a la blanda de plumas) y 'hundida' (la blanda bajo la cabeza).
    Devuelve dict con el objeto, el vivo y forma(k_blanda, k_hundida)."""
    c = c or D.col()
    a = D.almohada_alta(c)
    b = D.almohada_blanda(c)
    ob, obb = a['almohada'], b['almohada']
    ring = list(ob['costura'])
    # posiciones de la blanda (suelta y hundida) en la misma topología
    kb = obb.data.shape_keys.key_blocks
    Pb = np.array([v.co[:] for v in kb['Basis'].data])
    Ph = np.array([v.co[:] for v in kb['hundida'].data])
    assert len(Pb) == len(ob.data.vertices), 'la alta y la blanda deben tener la misma malla'
    k1 = ob.shape_key_add(name='blanda')
    for i, v in enumerate(k1.data):
        v.co = Pb[i]
    k2 = ob.shape_key_add(name='blanda_hundida')
    k2.relative_key = k1
    for i, v in enumerate(k2.data):
        v.co = Ph[i]
    # el modificador de arrugas finas de la blanda es algo más fuerte: se nota al cambiar
    # quitar la blanda y los vivos de curva (se rehace el vivo como malla con las mismas formas)
    for o in list(obb.children) + list(ob.children):
        bpy.data.objects.remove(o)
    bpy.data.objects.remove(obb)
    Pa = np.array([v.co[:] for v in ob.data.shape_keys.key_blocks['Basis'].data])
    V0, F = _tubo(Pa[ring], 0.0028)
    viv = D.malla('almohada_vivo', V0, F, c=c)
    viv.data.materials.append(D.mats()['funda_alm'])
    viv.parent = ob
    viv.shape_key_add(name='Basis')
    s1 = viv.shape_key_add(name='blanda')
    s2 = viv.shape_key_add(name='blanda_hundida'); s2.relative_key = s1
    for sk, PP in ((s1, Pb), (s2, Ph)):
        Vk, _ = _tubo(PP[ring], 0.0028)
        for i, v in enumerate(sk.data):
            v.co = Vk[i]
    keys = [ob.data.shape_keys.key_blocks, viv.data.shape_keys.key_blocks]

    def forma(k_blanda, k_hundida, marca=1.0):
        for kk in keys:
            kk['blanda'].value = k_blanda
            kk['blanda_hundida'].value = k_hundida
        ob.data.shape_keys.key_blocks['hundida'].value = marca * (1 - k_blanda)
    return {'almohada': ob, 'vivo': viv, 'forma': forma}


class _ApoyoFijo:
    """Mapa de alturas de una almohada en un estado (lo que las poses de la persona llaman AlmohadaGenerica)."""
    def __init__(self, ob):
        bpy.context.view_layer.update()
        self.a = poses.Apoyo(ob, origen=tuple(ob.location))

    def altura(self, X, Y):
        return self.a.altura(X, Y)


def apoyos(M):
    """Apoyos de la almohada mutante en estado alto y hundido; se enchufan en poses (sus poses del plano B)."""
    M['forma'](0, 0, 1.0); alta = _ApoyoFijo(M['almohada'])
    M['forma'](1, 1, 0.0); hund = _ApoyoFijo(M['almohada'])
    M['forma'](0, 0, 1.0)
    return alta, hund


def enchufar(alta, hund):
    def fabrica(alto=0.16, hundido=0.0, origen=None):
        return hund if hundido > 0 else alta
    poses.AlmohadaGenerica = fabrica


def guardar_pose(P, nombre):
    """Resuelve la pose y guarda (giros locales, matriz del objeto) para mezclar luego."""
    K, Mo, info = poses.resolver(nombre, 1.0, P)
    return dict(K.Lc), Mo.copy(), info


def poner_pose(P, a, b, s):
    """Mezcla dos poses guardadas (s 0 → 1)."""
    arm, body, K, S = poses._ctx(P)
    (La, Ma, _), (Lb, Mb, _) = a, b
    K.reset()
    for bn in K.orden:
        qa, qb = La.get(bn, Quaternion()), Lb.get(bn, Quaternion())
        K.Lc[bn] = qa.slerp(qb, s)
    la, ra, _ = Ma.decompose(); lb, rb, _ = Mb.decompose()
    M = Matrix.Translation(la.lerp(lb, s)) @ ra.slerp(rb, s).to_matrix().to_4x4()
    poses._aplicar(arm, K, M)


# ---------------------------------------------------------------- cuerpo de baja resolución (para el edredón)
def proxy_cuerpo(P):
    """Cuerpo MakeHuman sin subdividir con su propio esqueleto: copia la pose de la persona en cada fotograma. Es el
    colisionador del edredón (13 mil vértices en vez de 214 mil)."""
    import mh_blender
    arm2, body2 = mh_blender.importar('hombre', 'proxy_edredon')
    dm = body2.modifiers.new('menos', 'DECIMATE'); dm.ratio = 0.35
    for o in (arm2, body2):
        o.hide_render = True
    return arm2, body2


def copiar_pose(P, arm2):
    arm2.matrix_world = P.arm.matrix_world
    for pb in arm2.pose.bones:
        src = P.arm.pose.bones.get(pb.name)
        if src is not None:
            pb.rotation_mode = 'QUATERNION'
            src.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = src.rotation_quaternion
            pb.location = src.location
    bpy.context.view_layer.update()


# ---------------------------------------------------------------- cámara
def _lerp(a, b, s):
    return tuple(a[i] + (b[i] - a[i]) * s for i in range(len(a)))


def recorrido(tr, t):
    """tr = [(t, pos, mira, lente), …]: cámara entre claves con salida y llegada suaves (ss en cada tramo)."""
    if t <= tr[0][0]:
        return tr[0][1:]
    for (t0, p0, m0, l0), (t1, p1, m1, l1) in zip(tr[:-1], tr[1:]):
        if t <= t1:
            s = ss((t - t0) / (t1 - t0))
            return _lerp(p0, p1, s), _lerp(m0, m1, s), l0 + (l1 - l0) * s
    return tr[-1][1:]


def punto(P, hueso, cola=False):
    pb = P.arm.pose.bones[hueso]
    return P.arm.matrix_world @ (pb.tail if cola else pb.head)


# ---------------------------------------------------------------- persona
def construir_persona():
    """La persona de alm-persona, vestida DESPUÉS de preparar su solucionador de poses: con la ropa puesta antes,
    poses.resolver da error enorme (la muestra del cuerpo sale mal; pasa también con su almohada genérica)."""
    P = persona.construir_persona(n_pelo=N_PELO, ropa=False)
    poses._ctx(P)                       # muestra del cuerpo sin ropa (se queda en caché para esta persona)
    persona.ropa(P)
    cam = P.objs['camiseta']
    Xc = np.zeros(len(cam.data.vertices) * 3, np.float32)
    cam.data.attributes['rest'].data.foreach_get('vector', Xc)
    persona.shape_respiracion(cam, Xc.reshape(-1, 3))
    return P


# ---------------------------------------------------------------- montaje de la escena
def montar(cual, pct=50, spp=48):
    t0 = time.time()
    D.escena_base(pct=pct, muestras=spp)
    sc = bpy.context.scene
    sc.render.fps = FPS
    E = {'cual': cual}
    P = construir_persona()
    A = AN.construir(P.arm, P.cuerpo)
    E['P'], E['A'] = P, A
    M = almohada_mutante()
    E['M'] = M
    alta, hund = apoyos(M)
    enchufar(alta, hund)
    E['pose_alta'] = guardar_pose(P, 'cuello_doblado_alta')
    if cual == 'AB':
        E['pose_hund'] = guardar_pose(P, 'cuello_hundido')
        poner_pose(P, E['pose_alta'], E['pose_alta'], 0)
        print('poses:', E['pose_alta'][2], E['pose_hund'][2])
    else:
        P.ojos(False)
        # de mañana la almohada ya es la blanda aplastada de la noche (la tumbada de partida se apoya bien en ella)
        M['forma'](1, 1, 0.0)
        bpy.context.view_layer.update()
        E['apoyo'] = poses.Apoyo(M['almohada'], origen=tuple(M['almohada'].location))
        poses.posar('incorporarse_nuca', 0.0, P, apoyo=E['apoyo'])
    arm2, body2 = proxy_cuerpo(P)
    copiar_pose(P, arm2)
    E['proxy'] = (arm2, body2)
    # en C (mañana) el edredón está ya apartado hasta la cintura: al incorporarse el tronco sale por encima sin tocarlo
    R = D.construir_dormitorio('noche' if cual == 'AB' else 'manana', edredon_sobre=[body2],
                               edredon_borde=None if cual == 'AB' else -0.12)
    E['R'] = R
    cd = bpy.data.cameras.new('CAM_' + cual); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36.0; cd.dof.use_dof = False
    cd.clip_start = 0.02
    cam = bpy.data.objects.new('CAM_' + cual, cd); D.col().objects.link(cam)
    E['cam'] = cam
    # puntos de referencia del cuello (con la pose de partida)
    E['cuello'] = tuple(punto(P, 'neck02'))
    print('cuello en', np.round(E['cuello'], 3), 'montaje', round(time.time() - t0, 1), 's')
    return E


# ---------------------------------------------------------------- plano C
def frames_C():
    return int(round(T['C0'] * FPS)), int(round(T['C1'] * FPS))


def pose_C(E, t):
    """t en segundos del vídeo → t de la pose incorporarse_nuca."""
    return rampa(t, T['C0'] + 0.15, T['nuca'] - 0.20)


# ---------------------------------------------------------------- cada fotograma
def plano(nombre, f, E):
    """Pone todo para el fotograma f (del vídeo, 30 fps) del plano A, B o C."""
    t = f / FPS
    P, A, M, cam = E['P'], E['A'], E['M'], E['cam']
    P.respirar(0.5 + 0.5 * math.sin(2 * math.pi * t / 4.2))
    cx, cy, cz = E['cuello']
    if nombre in ('A', 'B'):
        # almohada y pose
        kb = rampa(t, T['o'] - 0.10, T['se_hunde'] + 0.05)          # alta → blanda
        kh = rampa(t, T['se_hunde'] - 0.05, T['hunde'] + 0.25)        # blanda → hundida
        M['forma'](kb, kh, 1.0)
        poner_pose(P, E['pose_alta'], E['pose_hund'], rampa(t, T['o'] + 0.05, T['hunde'] + 0.25))
        # anatomía: la piel del lado de la cámara (izquierdo de la persona, +X) se abre a «doblado» y sigue abierta
        AN.revelar(A, rampa(t, T['doblado'] - 0.05, T['doblado'] + 0.55), 'lado_i')
        AN.tension(A, rampa(t, T['doblado'] + 0.25, T['doblado'] + 0.85))
        if t >= T['doblado'] - 0.06:
            AN.vista_lateral(A, 'i')          # muestra todo y quita lo que tapa la columna del lado de la cámara
        else:
            AN.mostrar(A, list(A['obj']), False)
        # cámara: A tranquila (deriva) + un acento a «doblado»; B pasa al perfil, acento a «alta», sigue a la cabeza al hundirse
        tr = [
            (0.00, (cx + 0.92, cy - 0.78, cz + 0.62), (cx - 0.02, cy + 0.05, cz + 0.02), 30),
            (T['doblado'] - 0.10, (cx + 0.88, cy - 0.72, cz + 0.59), (cx - 0.02, cy + 0.05, cz + 0.02), 30.5),
            (T['doblado'] + 0.85, (cx + 0.60, cy - 0.30, cz + 0.30), (cx, cy + 0.05, cz + 0.01), 35),
            (T['B0'] + 0.05, (cx + 0.59, cy - 0.29, cz + 0.29), (cx, cy + 0.05, cz + 0.01), 35),
            (T['alta'] - 0.25, (cx + 0.95, cy + 0.04, cz + 0.11), (cx, cy + 0.06, cz + 0.03), 36),
            (T['alta'] + 0.55, (cx + 0.84, cy + 0.05, cz + 0.10), (cx, cy + 0.06, cz + 0.03), 37),
            (T['se_hunde'] - 0.05, (cx + 0.84, cy + 0.05, cz + 0.10), (cx, cy + 0.06, cz + 0.02), 37),
            (T['hunde'] + 0.40, (cx + 0.86, cy + 0.05, cz + 0.06), (cx, cy + 0.06, cz - 0.03), 37),
            (T['C0'], (cx + 0.87, cy + 0.05, cz + 0.06), (cx, cy + 0.06, cz - 0.03), 37),
        ]
    else:
        tpose = pose_C(E, t)
        poses.posar('incorporarse_nuca', tpose, P, apoyo=E['apoyo'])
        AN.marcar_nuca(A, rampa(t, T['nuca'] - 0.05, T['nuca'] + 0.40))
        AN.mostrar(A, list(A['obj']), t >= T['nuca'] - 0.06)
        nk = punto(P, 'neck02')
        tr = [
            (T['C0'], (0.95, 0.95, 1.30), (0.0, 0.45, 0.72), 30),
            (T['manana'] + 0.3, (0.95, 0.92, 1.32), (0.0, 0.25, 0.90), 30),
            (T['nuca'] - 0.30, (0.80, 0.85, 1.38), (nk.x, nk.y, nk.z - 0.02), 34),
            (T['nuca'] + 0.45, (nk.x + 0.52, nk.y + 0.47, nk.z + 0.13), (nk.x, nk.y, nk.z - 0.01), 42),
            (T['C1'], (nk.x + 0.51, nk.y + 0.46, nk.z + 0.13), (nk.x, nk.y, nk.z - 0.01), 42),
        ]
    pos, mira, lente = recorrido(tr, t)
    D.apuntar(cam, pos, mira)
    cam.data.lens = lente
    bpy.context.view_layer.update()


if __name__ == '__main__':
    a = sys.argv[1:]
    cual = a[0]
    fs = [int(x) for x in a[1].split(',')]
    pref = a[2]
    pct = int(a[3]) if len(a) > 3 else 50
    spp = int(a[4]) if len(a) > 4 else 48
    E = montar(cual, pct, spp)
    os.makedirs(os.path.dirname(os.path.abspath(pref)) or '.', exist_ok=True)
    for f in fs:
        nombre = 'C' if cual == 'C' else ('A' if f / FPS < T['B0'] else 'B')
        plano(nombre, f, E)
        t1 = time.time()
        D.render(os.path.abspath(f'{pref}_{nombre}_{f:03d}.jpg'), E['cam'])
        print('FOTOGRAMA', nombre, f, round(f / FPS, 2), 's', round(time.time() - t1, 1), 's', flush=True)
