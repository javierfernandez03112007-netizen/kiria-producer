"""Planos D y J de «Almohada cervical» (30 fps, ../../tiempos.json), con la almohada de forma_ajustada.json.

    E = montar('D')             # o montar('J')
    plano('D', f, E)            # f = fotograma del vídeo: D 272–373 (9,07–12,47 s), J 985–1094 (32,83–36,50 s)
    D.render('sal.jpg', E['cam'])
Línea de órdenes: /opt/bpy/bin/python planos_dj.py D 280,345,365 muestras/planos/plano [pct=50] [spp=32]

- D: mañana con sol cálido (la luz del plano C), la almohada sola sobre la cama como producto estrella; la cámara la rodea
  despacio y a «mariposa» (11,52 s) sube a vista cenital: la mariposa entera, centrada, con la franja y ≈ 380–560 px libre.
- J: noche, la persona duerme boca arriba con la cabeza en el hueco y los ojos cerrados, respira; la cámara se aleja despacio.
  El tercio de arriba (y < 700 px) queda oscuro y tranquilo (pared del cabecero) para la tarjeta final.
"""
import os, sys, json, math, time
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import bpy
from mathutils import Vector
import planos_eg as G
import persona, poses, mh_blender
D = G.D
FPS = 30
T = {'D0': 272 / FPS, 'mariposa': G.tp('mariposa'), 'D1': 373 / FPS, 'J0': 985 / FPS, 'J1': 1094 / FPS}
FRAMES = {'D': (272, 373), 'J': (985, 1094)}
C = Vector((D.ANCLA[0], D.ANCLA[1] - 0.02, D.ANCLA[2] + 0.06))       # centro de la almohada (a media altura)


def _camara(cual):
    cd = bpy.data.cameras.new('CAM_' + cual)
    cd.sensor_fit, cd.sensor_height, cd.clip_start = 'VERTICAL', 36.0, 0.02
    cd.dof.use_dof = False
    cam = bpy.data.objects.new('CAM_' + cual, cd)
    D.col().objects.link(cam)
    return cam


def montar(cual, pct=50, spp=32):
    t0 = time.time()
    D.escena_base(pct=pct, muestras=spp)
    bpy.context.scene.render.fps = FPS
    E = {'cual': cual, 'hundir_bajo': G.cargar_hundir()}
    A = G.almohada_cliente()
    E['almohada'] = A
    bpy.context.view_layer.update()
    if cual == 'D':
        E['R'] = D.construir_dormitorio('manana', almohada=False, edredon_sobre=None)
    else:
        P = persona.construir_persona(n_pelo=G.N_PELO)
        E['P'] = P
        E['apoyo'] = poses.Apoyo(A['almohada'], origen=tuple(D.ANCLA))
        poses.posar('boca_arriba', 1.0, P, apoyo=E['apoyo'])
        P.ojos(True)
        arm2, body2 = mh_blender.importar('hombre', 'proxy_edredon')
        arm2.matrix_world = P.arm.matrix_world
        for pb in arm2.pose.bones:
            src = P.arm.pose.bones[pb.name]
            pb.rotation_mode = src.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion, pb.location = src.rotation_quaternion, src.location
        for o in (arm2, body2):
            o.hide_render = True
        bpy.context.view_layer.update()
        E['R'] = D.construir_dormitorio('noche', almohada=False, edredon_sobre=[body2])      # edredón hasta el pecho
    E['cam'] = _camara(cual)
    if cual == 'J' and E['hundir_bajo'] is None:
        G.preparar_hundir(E)
        E['hundir_bajo'] = G.hundir_propio
    print('montaje', cual, round(time.time() - t0, 1), 's')
    return E


def camara_D(t):
    """Órbita lenta alrededor de la almohada y, a «mariposa», subida a cenital (la almohada a lo ancho del encuadre)."""
    s_orb = (t - T['D0']) / (T['D1'] - T['D0'])
    s_up = G.rampa(t, T['mariposa'] - 0.25, T['mariposa'] + 0.55)
    az = math.radians(-58 + 38 * G.ss(min(1, s_orb / 0.75)))          # desde delante a la izquierda hacia delante
    el = math.radians(26 + 63.5 * s_up)                               # 26° → 89,5° (cenital)
    dist = 0.78 + 0.32 * s_up + 0.20 * math.sin(math.pi * s_up)      # al subir se aparta: nada cortado por los lados
    lente = 34 - 3 * s_up                                             # en cenital la almohada ≈ 75 % del ancho
    az = az * (1 - s_up) + math.radians(-90) * s_up                   # en cenital: la mariposa recta (−Y abajo en el encuadre)
    d = Vector((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(-az), math.sin(el)))
    pos = C + d * dist
    mira = C.copy()
    return pos, mira, lente


def camara_J(t):
    s = G.ss((t - T['J0']) / (T['J1'] - T['J0']))
    # cámara alta mirando hacia abajo: el tercio de arriba es sábana y cabecero en penumbra (sin la lámpara)
    p0, m0, l0 = Vector((0.50, 0.28, 1.30)), Vector((0.0, 0.70, 0.56)), 34
    p1, m1, l1 = Vector((0.95, -0.40, 1.85)), Vector((0.0, 0.58, 0.50)), 30
    return p0.lerp(p1, s), m0.lerp(m1, s), l0 + (l1 - l0) * s


def poner_camara(cam, nombre, t):
    pos, mira, lente = camara_D(t) if nombre == 'D' else camara_J(t)
    if nombre == 'D':
        # en cenital apuntar con «arriba» = +Y (el cabecero arriba en el encuadre)
        fwd = (mira - pos).normalized()
        up = Vector((0, 1, 0)) if abs(fwd.z) > 0.9 else Vector((0, 0, 1))
        x = fwd.cross(up).normalized()
        y = x.cross(fwd)
        from mathutils import Matrix
        R = Matrix((x, y, -fwd)).transposed()
        cam.matrix_world = Matrix.Translation(pos) @ R.to_4x4()
    else:
        D.apuntar(cam, pos, mira)
    cam.data.lens = lente


def plano(nombre, f, E):
    t = f / FPS
    if nombre == 'J':
        P = E['P']
        P.respirar(0.5 + 0.5 * math.sin(2 * math.pi * t / 4.6))
        if E.get('hundir_bajo'):
            info = G.apoyo_actual({'P': P, 'apoyo': E['apoyo']})
            info['t'] = t
            E['hundir_bajo'](E, f, info)
    poner_camara(E['cam'], nombre, t)
    bpy.context.view_layer.update()


if __name__ == '__main__':
    a = sys.argv[1:]
    cual, fs, pref = a[0], [int(x) for x in a[1].split(',')], a[2]
    pct = int(a[3]) if len(a) > 3 else 50
    spp = int(a[4]) if len(a) > 4 else 32
    E = montar(cual, pct, spp)
    os.makedirs(os.path.dirname(os.path.abspath(pref)) or '.', exist_ok=True)
    for f in fs:
        plano(cual, f, E)
        t1 = time.time()
        D.render(os.path.abspath(f'{pref}_{cual}_{f:03d}.jpg'), E['cam'])
        print('FOTOGRAMA', cual, f, round(f / FPS, 2), 's', round(time.time() - t1, 1), 's', flush=True)
