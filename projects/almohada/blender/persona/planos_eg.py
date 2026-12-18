"""Planos E y G de «Almohada cervical», animados a 30 fps con ../../tiempos.json (../../PLANOS.md), en el dormitorio de
noche de `alm-dormitorio` (con la lámpara) y la almohada del cliente cargada de su JSON (hoy la provisional: al llegar la
definitiva solo cambia ese archivo).

    E = montar('E')             # o montar('G')
    plano('E', f, E)            # f = fotograma del vídeo a 30 fps: E 374–496 (12,48–16,56 s), G 581–681 (19,36–22,72 s)
    D.render('sal.jpg', E['cam'])

Por línea de órdenes: /opt/bpy/bin/python planos_eg.py E 380,410,445 muestras/planos/plano [pct=50] [spp=48]

- E: se tumba (desde medio incorporado) y apoya la cabeza; a «hueco central» (13,52) la cabeza entra en el hueco. A
  «contorno» (14,72) la cámara baja a una vista lateral a la altura de la almohada, con el contorno bajo la nuca (el corte de
  anatomía lo pone la máquina de anatomía con vista_lateral).
- G: boca arriba; a «de lado» (20,56) se gira (poses 'girar') y a «alas» (21,60) la cabeza queda sobre el ala (x = +0,20).
- Gancho para la espuma: E['hundir_bajo'] = función(E, f, apoyo) que la máquina de la espuma enchufa (hundir_bajo()).
  `apoyo` = {'punto': (x, y, z) de lo más hundido de la cabeza, 'hundido': m, 'cuello_punto', 'cuello_hundido', 't'}.
Lee el dormitorio de la rama alm-dormitorio (worktree en /tmp/alm-dormitorio o variable DORMITORIO).
"""
import os, sys, json, math, time
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
BL = os.path.dirname(AQUI)
DORM = os.environ.get('DORMITORIO', '/tmp/alm-dormitorio/projects/almohada/blender/dormitorio')
for p in (AQUI, DORM):
    if p not in sys.path:
        sys.path.insert(0, p)
import bpy
from mathutils import Vector, Quaternion, Matrix
import dormitorio as D
import persona, poses, mh_blender

FPS = 30
N_PELO = int(os.environ.get('N_PELO', 40000))


def _palabras():
    d = json.load(open(os.path.join(os.path.dirname(BL), 'tiempos.json')))
    return [(w['w'].lower().strip('.,…¿?¡!'), w['start']) for s in d for w in s['words']]


PAL = _palabras()


def tp(palabra, despues=0.0):
    return [s for w, s in PAL if w == palabra and s >= despues][0]


T = {'E0': 12.48, 'hueco': tp('hueco'), 'contorno': tp('contorno'), 'nuca': tp('nuca', 15.0), 'F0': 16.56,
     'G0': 19.36, 'de': tp('de', 20.0), 'alas': tp('alas'), 'H0': 22.72}
FRAMES = {'E': (round(T['E0'] * FPS), round(T['F0'] * FPS) - 1), 'G': (round(T['G0'] * FPS), round(T['H0'] * FPS) - 1)}


def ss(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def rampa(t, a, b):
    return ss((t - a) / (b - a))


def recorrido(tr, t):
    if t <= tr[0][0]:
        return tr[0][1:]
    for (t0, p0, m0, l0), (t1, p1, m1, l1) in zip(tr[:-1], tr[1:]):
        if t <= t1:
            s = ss((t - t0) / (t1 - t0))
            L = lambda a, b: tuple(a[i] + (b[i] - a[i]) * s for i in range(3))
            return L(p0, p1), L(m0, m1), l0 + (l1 - l0) * s
    return tr[-1][1:]


def guardar(P):
    arm, body, K, S = poses._ctx(P)
    return dict(K.Lc), P.arm.matrix_world.copy()


def mezclar(P, a, b, s):
    arm, body, K, S = poses._ctx(P)
    (La, Ma), (Lb, Mb) = a, b
    K.reset()
    for bn in K.orden:
        K.Lc[bn] = La.get(bn, Quaternion()).slerp(Lb.get(bn, Quaternion()), s)
    la, ra, _ = Ma.decompose()
    lb, rb, _ = Mb.decompose()
    poses._aplicar(arm, K, Matrix.Translation(la.lerp(lb, s)) @ ra.slerp(rb, s).to_matrix().to_4x4())


def apoyo_actual(E):
    """Dónde y cuánto entran cabeza y cuello en la almohada en la pose actual (para hundir la espuma)."""
    arm, body, K, S = poses._ctx(E['P'])
    Q = S.posar(K, E['P'].arm.matrix_world)
    out = {}
    for k, m in (('', S.cabeza), ('cuello_', S.cuello)):
        pen, pt = poses.penetracion(Q, m, E['apoyo'])
        out[k + 'hundido'] = max(0.0, pen)
        out[k + 'punto'] = None if pt is None else tuple(float(c) for c in pt)
    return out


ESPUMA = os.environ.get('ESPUMA', '/tmp/alm-espuma/projects/almohada/blender/espuma')


def cargar_hundir():
    """hundir_bajo(E, f, apoyo) de la máquina de la espuma (alm-espuma, espuma/hundir.py) si ya existe; si no, nada."""
    f = os.path.join(ESPUMA, 'hundir.py')
    if not os.path.exists(f):
        print('hundir_bajo: no hay', f, '(la almohada no se hunde todavía)')
        return None
    try:
        if ESPUMA not in sys.path:
            sys.path.insert(0, ESPUMA)
        import hundir
        print('hundir_bajo: cargado de', f)
        return hundir.hundir_bajo
    except Exception as e:                 # noqa: BLE001
        print('hundir_bajo: no se pudo cargar (', e, ')')
        return None


def almohada_cliente():
    """La almohada del cliente con la forma de su JSON (la definitiva, forma_ajustada.json; si falta, la provisional),
    puesta en el ANCLA del dormitorio."""
    import escena
    if BL not in sys.path:
        sys.path.insert(0, BL)
    cwd = os.getcwd()
    os.chdir(BL)
    try:
        import almohada2
        A = almohada2.construir(json.load(open(escena.forma_almohada())))
    finally:
        os.chdir(cwd)
    for k in ('almohada', 'ribete'):
        o = A.get(k)
        if o is not None and o.parent is None:
            o.location = Vector(D.ANCLA)
    print('almohada:', os.path.basename(escena.forma_almohada()))
    return A


def montar(cual, pct=50, spp=48):
    t0 = time.time()
    D.escena_base(pct=pct, muestras=spp)
    bpy.context.scene.render.fps = FPS
    E = {'cual': cual, 'hundir_bajo': cargar_hundir()}
    P = persona.construir_persona(n_pelo=N_PELO)
    E['P'] = P
    A = almohada_cliente()
    E['almohada'] = A
    bpy.context.view_layer.update()
    E['apoyo'] = poses.Apoyo(A['almohada'], origen=tuple(D.ANCLA))
    ap = E['apoyo']
    if cual == 'E':
        poses.posar('incorporarse_nuca', 0.32, P, apoyo=ap)        # medio incorporado (la mano aún no va a la nuca)
        E['ini'] = guardar(P)
        poses.posar('boca_arriba', 1.0, P, apoyo=ap)
        E['fin'] = guardar(P)
    else:
        poses.posar('girar', 0.0, P, apoyo=ap)
    # cuerpo de choque del edredón (baja resolución, pose de partida); el edredón tapa hasta los muslos
    arm2, body2 = mh_blender.importar('hombre', 'proxy_edredon')
    arm2.matrix_world = P.arm.matrix_world
    for pb in arm2.pose.bones:
        src = P.arm.pose.bones[pb.name]
        pb.rotation_mode = src.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion, pb.location = src.rotation_quaternion, src.location
    for o in (arm2, body2):
        o.hide_render = True
    bpy.context.view_layer.update()
    E['R'] = D.construir_dormitorio('noche', almohada=False, edredon_sobre=[body2], edredon_borde=-0.30)
    cd = bpy.data.cameras.new('CAM_' + cual)
    cd.sensor_fit, cd.sensor_height, cd.clip_start = 'VERTICAL', 36.0, 0.02
    cd.dof.use_dof = False
    cam = bpy.data.objects.new('CAM_' + cual, cd)
    D.col().objects.link(cam)
    E['cam'] = cam
    print('montaje', cual, round(time.time() - t0, 1), 's')
    return E


def camara_tr(nombre):
    """Claves de cámara del plano (t, posición, mira, lente)."""
    if nombre == 'E':
        dy = 0.06                     # con la almohada definitiva la cabeza apoya ≈ 6 cm más hacia el cabecero
        return [
            (T['E0'], (0.95, -0.20 + dy, 1.38), (0.0, 0.50 + dy, 0.78), 30),
            (T['hueco'] - 0.35, (0.80, 0.05 + dy, 1.20), (0.0, 0.62 + dy, 0.70), 32),
            (T['hueco'] + 0.45, (0.58, 0.30 + dy, 1.02), (0.0, 0.67 + dy, 0.665), 35),         # acento: la cabeza entra en el hueco
            (T['contorno'] - 0.45, (0.58, 0.32 + dy, 1.00), (0.0, 0.67 + dy, 0.665), 35),
            (T['contorno'] + 0.10, (0.95, 0.66 + dy, 0.67), (0.0, 0.66 + dy, 0.645), 40),        # vista lateral baja: contorno bajo la nuca
            (T['F0'], (0.93, 0.65 + dy, 0.67), (0.0, 0.66 + dy, 0.645), 41),
        ]
    return [
        (T['G0'], (0.95, 0.05, 1.28), (0.03, 0.60, 0.67), 32),
        (T['de'] - 0.20, (0.93, 0.10, 1.24), (0.04, 0.60, 0.67), 32),
        (T['alas'], (1.10, 0.30, 1.12), (0.14, 0.60, 0.68), 31),                   # de frente a la cara sobre el ala
        (T['H0'], (1.08, 0.32, 1.10), (0.14, 0.60, 0.68), 32),
    ]


def poner_camara(cam, nombre, t):
    pos, mira, lente = recorrido(camara_tr(nombre), t)
    D.apuntar(cam, pos, mira)
    cam.data.lens = lente


def plano(nombre, f, E):
    t = f / FPS
    P, cam = E['P'], E['cam']
    P.respirar(0.5 + 0.5 * math.sin(2 * math.pi * t / 4.2))
    if nombre == 'E':
        P.ojos(t >= T['hueco'] + 0.3)                           # cierra los ojos ya apoyado
        mezclar(P, E['ini'], E['fin'], rampa(t, T['E0'], T['hueco'] + 0.05))
    else:
        poses.posar('girar', rampa(t, T['de'] - 0.15, T['alas']), P, apoyo=E['apoyo'])
    if E.get('hundir_bajo'):
        info = apoyo_actual(E)
        info['t'] = t
        E['hundir_bajo'](E, f, info)
    poner_camara(cam, nombre, t)
    bpy.context.view_layer.update()


if __name__ == '__main__':
    a = sys.argv[1:]
    cual, fs, pref = a[0], [int(x) for x in a[1].split(',')], a[2]
    pct = int(a[3]) if len(a) > 3 else 50
    spp = int(a[4]) if len(a) > 4 else 48
    E = montar(cual, pct, spp)
    os.makedirs(os.path.dirname(os.path.abspath(pref)) or '.', exist_ok=True)
    for f in fs:
        plano(cual, f, E)
        t1 = time.time()
        D.render(os.path.abspath(f'{pref}_{cual}_{f:03d}.jpg'), E['cam'])
        print('FOTOGRAMA', cual, f, round(f / FPS, 2), 's', round(time.time() - t1, 1), 's', flush=True)
