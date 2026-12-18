"""Plano F de «Almohada cervical» (16,56–19,36 s) y el corte lateral del plano E, animados a 30 fps con ../../tiempos.json.
Mismo modelo que planos_abc.py de la rama alm-dormitorio (de ahí salen el dormitorio, la persona vestida y la cámara).

    E = montar_F()              # dormitorio de noche (lámpara encendida al fondo), persona boca arriba en la almohada del cliente
    plano('F', f, E)            # f = fotograma del vídeo (0 = 0,00 s): piel translúcida, columna en línea, cámara lateral
    corte_lateral(E, t)         # plano E, a «contorno» (14,72 s): t 0 → 1 abre la piel y corta la almohada por la mitad
    D.render('sal.jpg', E['cam'])

Por línea de órdenes (muestras):
    PERSONA=… DORMITORIO=… /opt/bpy/bin/python planos_f.py F 497,540,566 muestras/planos [pct=50] [spp=48]
    … planos_f.py corte 1 muestras/planos          (corte_lateral con t = 1)

La almohada sale de un JSON de forma (por defecto ../forma_ajustada.json, la definitiva; variable FORMA para otra).

Qué pasa en F (PLANOS.md): vista lateral pura desde el lado derecho de la persona (−X), con la lámpara encendida de la
mesilla al fondo. Al empezar (16,56, «Cabeza») la piel del cuello del lado de la cámara se vuelve translúcida (≈ 0,4 s) y
deja ver la columna recta con el cuello apoyado en el contorno; la cámara se acerca despacio (un solo acento) y a «en
línea» (18,48) llega a perfil exacto, a la altura del cuello, con la columna bien a la vista. La línea recta va en el montaje.
"""
import json
import math
import os
import sys
import time

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
BL = os.path.dirname(AQUI)
PERSONA = os.environ.get('PERSONA', '/tmp/alm-persona/projects/almohada/blender/persona')
DORMITORIO = os.environ.get('DORMITORIO', '/tmp/alm-dormitorio/projects/almohada/blender/dormitorio')
FORMA = os.environ.get('FORMA', os.path.join(BL, 'forma_ajustada.json'))    # la definitiva (elegida por Javi el 18-12)
os.environ.setdefault('ANATOMIA', AQUI)
for p in (BL, DORMITORIO, PERSONA, AQUI):
    if p not in sys.path:
        sys.path.insert(0, p)
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import dormitorio as D  # noqa: E402
import planos_abc as PA  # noqa: E402  (tiempos, persona vestida, cuerpo para el edredón, cámara)
import persona  # noqa: E402,F401
import poses  # noqa: E402
import anatomia as AN  # noqa: E402

FPS = PA.FPS
T = {
    'E_contorno': PA.tp('contorno'), 'F0': PA.tp('cabeza'), 'cuello': PA.tp('cuello', 0, 16.5), 'espalda': PA.tp('espalda'),
    'en': PA.tp('en', 0, 18.0), 'linea': PA.tp('línea'), 'F1': PA.tp('boca'),
}
rampa = PA.rampa
RELLENO = float(os.environ.get('RELLENO_F', 3.0))     # W del relleno del lado de la cámara


# ---------------------------------------------------------------- almohada del cliente (del JSON) y su corte
def mat_espuma():
    """Espuma viscoelástica en corte: blanco amarillento, mate, con poros finos (para la cara del corte)."""
    m = bpy.data.materials.get('espuma_corte')
    if m:
        return m
    m = bpy.data.materials.new('espuma_corte')
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.80, 0.76, 0.62, 1)
    p.inputs['Roughness'].default_value = 0.9
    tx = nt.nodes.new('ShaderNodeTexVoronoi'); tx.inputs['Scale'].default_value = 900.0
    bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.35; bu.inputs['Distance'].default_value = 0.0004
    nt.links.new(tx.outputs['Distance'], bu.inputs['Height']); nt.links.new(bu.outputs['Normal'], p.inputs['Normal'])
    return m


def almohada_cliente(c=None):
    import almohada2
    A = almohada2.construir(json.load(open(FORMA)))
    for k in ('almohada', 'ribete'):
        o = A.get(k)
        if o is not None and o.parent is None:
            o.location = Vector(D.ANCLA)
            if c is not None:
                for cc in list(o.users_collection):
                    cc.objects.unlink(o)
                c.objects.link(o)
    return A


def preparar_corte(E):
    """Caja que corta la almohada (y su vivo) por el lado de la cámara (−X); la cara del corte sale de espuma."""
    if 'cortador' in E:
        return E['cortador']
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    cu = bpy.context.active_object
    cu.name = 'cortador_almohada'
    cu.scale = (0.5, 0.8, 0.6)
    cu.data.materials.append(mat_espuma())
    cu.hide_render = True; cu.display_type = 'WIRE'
    for k in ('almohada', 'ribete'):
        o = E.get(k)
        if o is None or o.type != 'MESH':
            continue
        b = o.modifiers.new('corte', 'BOOLEAN')
        b.object = cu; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'
    E['cortador'] = cu
    _poner_corte(E, 0.0)
    return cu


def _poner_corte(E, s):
    """s = 0: la caja queda lejos (almohada entera); s = 1: corta justo por x = 0 (el plano medio, bajo la nuca)."""
    cu = E['cortador']
    x_cara = -0.40 + 0.40 * s                  # x de la cara de la caja que mira a +X
    cu.location = (x_cara - 0.25, D.ANCLA[1], D.ANCLA[2] + 0.2)


def corte_lateral(E, t, frame=None):
    """Plano E, a «contorno»: corte de anatomía con el contorno de la almohada bajo la nuca, visto de lado (−X).
    t 0 → 1: la piel del cuello del lado de la cámara se vuelve translúcida (columna y músculos en reposo, sin lo que tapa
    la columna) y la almohada se corta por su plano medio, de fuera hacia dentro, y enseña su perfil bajo la nuca.
    E: dict con 'A' (anatomía) y 'almohada' (y 'ribete' si lo hay) — el de montar_F() o el de quien llame."""
    preparar_corte(E)
    A = E['A']
    AN.revelar(A, rampa(t, 0.0, 0.6), 'lado_d', frame)
    AN.tension(A, 0.0, frame=frame)
    if t > 0.0:
        AN.vista_lateral(A, 'd')
    else:
        AN.mostrar(A, list(A['obj']), False)
    _poner_corte(E, rampa(t, 0.25, 1.0))
    if frame is not None:
        E['cortador'].keyframe_insert('location', frame=frame)
    bpy.context.view_layer.update()


# ---------------------------------------------------------------- cuello en línea
REPARTO_PERSONA = (('neck01', 0.30), ('neck02', 0.30), ('neck03', 0.22), ('head', 0.18))   # como poses.cuello()


def punto_cabeza():
    """Punto de la cabeza para la raya: dentro del cráneo, sobre el eje de la columna (6 cm por encima de los cóndilos del
    occipital, en la dirección C4 → cóndilos). El centro geométrico del cráneo queda por delante de la columna: alinearlo
    con C4 y T4 obligaría a doblar el cuello."""
    P = AN.pivotes()
    v, _ = AN.pieza('C4')
    c4 = (v.min(0) + v.max(0)) / 2
    d = P[-1] - c4
    return P[-1] + d / np.linalg.norm(d) * 0.06


def _puntos_linea(E):
    """Centro del cráneo, de C4 y T4 en el mundo (los mismos de marcas_F.py)."""
    import numpy as np_
    arm = E['P'].arm
    bpy.context.view_layer.update()
    def c(n):
        v, _ = AN.pieza(n)
        return (v.min(0) + v.max(0)) / 2
    cr = punto_cabeza()
    t3, t2 = c('T3'), c('T2')
    out = []
    for hb, p in (('head', cr), ('anat_C4_r', c('C4')), ('spine01', t3 + (t3 - t2))):
        pb = arm.pose.bones[hb]; rb = arm.data.bones[hb]
        out.append(arm.matrix_world @ pb.matrix @ rb.matrix_local.inverted() @ Vector(p))
    return out


def desvio_linea(E):
    """Ángulo (grados, plano sagital del mundo) entre T4→C4 y C4→cráneo: 0 = los tres en línea; > 0 = cabeza hacia la cara."""
    cab, c4, t4 = _puntos_linea(E)
    a1 = math.atan2((c4 - t4).z, (c4 - t4).y)
    a2 = math.atan2((cab - c4).z, (cab - c4).y)
    return math.degrees(a2 - a1)


def alinear_cuello(E, tol=0.3):
    """Corrige la pose boca arriba de la persona SOLO en este plano: gira el cuello (flexión/extensión repartida como en
    poses.cuello) hasta que cráneo, C4 y T4 queden en línea en el plano sagital. Devuelve el giro aplicado (grados)."""
    from mathutils import Matrix
    arm = E['P'].arm
    base = {b: arm.pose.bones[b].rotation_quaternion.copy() for b, _ in REPARTO_PERSONA}
    for b, _ in REPARTO_PERSONA:
        arm.pose.bones[b].rotation_mode = 'QUATERNION'

    def poner(g):
        for b, k in REPARTO_PERSONA:
            ml = arm.data.bones[b].matrix_local.to_3x3()
            R = Matrix.Rotation(math.radians(g * k), 3, 'X')
            arm.pose.bones[b].rotation_quaternion = base[b] @ (ml.inverted() @ R @ ml).to_quaternion()
        return desvio_linea(E)
    d0 = poner(0.0)
    lo, hi = -25.0, 25.0
    dlo, dhi = poner(lo), poner(hi)
    if dlo * dhi > 0:
        poner(0.0)
        return {'giro': 0.0, 'desvio_antes': round(d0, 1), 'desvio': round(d0, 1)}
    for _ in range(30):
        m = 0.5 * (lo + hi); dm = poner(m)
        if abs(dm) < tol:
            break
        if dm * dlo > 0:
            lo, dlo = m, dm
        else:
            hi = m
    return {'giro': round(m, 1), 'desvio_antes': round(d0, 1), 'desvio': round(poner(m), 2)}


# ---------------------------------------------------------------- montaje
def montar_F(pct=50, spp=48):
    t0 = time.time()
    D.escena_base(pct=pct, muestras=spp)
    bpy.context.scene.render.fps = FPS
    E = {'cual': 'F'}
    P = PA.construir_persona()
    A = AN.construir(P.arm, P.cuerpo, extras=[P.objs.get('camiseta')])
    E['P'], E['A'] = P, A
    Al = almohada_cliente(D.col())
    E['almohada'], E['ribete'] = Al['almohada'], Al.get('ribete')
    bpy.context.view_layer.update()
    E['apoyo'] = poses.Apoyo(E['almohada'], origen=tuple(E['almohada'].location))
    E['pose'] = poses.posar('boca_arriba', 1.0, P, apoyo=E['apoyo'])
    print('pose boca arriba:', E['pose'])
    E['alinear'] = alinear_cuello(E) if os.environ.get('ALINEAR_F') == '1' else {'giro': 0.0, 'desvio': round(desvio_linea(E), 1)}
    print('ajuste del cuello para «en línea»:', E['alinear'])
    print('columna:', AN.angulo_cuello(A))
    arm2, body2 = PA.proxy_cuerpo(P)
    PA.copiar_pose(P, arm2)
    E['proxy'] = (arm2, body2)
    E['R'] = D.construir_dormitorio('noche', edredon_sobre=[body2])
    cd = bpy.data.cameras.new('CAM_F'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36.0; cd.dof.use_dof = False
    cd.clip_start = 0.02
    cam = bpy.data.objects.new('CAM_F', cd); D.col().objects.link(cam)
    E['cam'] = cam
    E['cuello'] = tuple(PA.punto(P, 'neck02'))
    # relleno suave y frío (luz de luna) del lado de la cámara: con la lámpara al fondo, el cuello quedaba en sombra
    cx, cy, cz = E['cuello']
    ld = bpy.data.lights.new('relleno_F', 'AREA'); ld.energy = RELLENO; ld.size = 0.7; ld.color = (0.82, 0.88, 1.0)
    lo = bpy.data.objects.new('relleno_F', ld); D.col().objects.link(lo)
    D.apuntar(lo, (cx - 0.75, cy - 0.30, cz + 0.55), (cx, cy, cz))
    E['relleno'] = lo
    print('cuello en', np.round(E['cuello'], 3), 'montaje', round(time.time() - t0, 1), 's')
    return E


# ---------------------------------------------------------------- cada fotograma
def plano(nombre, f, E):
    """Pone todo para el fotograma f (del vídeo, 30 fps) del plano F."""
    t = f / FPS
    P, A, cam = E['P'], E['A'], E['cam']
    P.respirar(0.5 + 0.5 * math.sin(2 * math.pi * t / 4.2))
    # la piel del lado de la cámara (derecho de la persona, −X) translúcida desde el principio del plano
    AN.revelar(A, rampa(t, T['F0'] - 0.02, T['F0'] + 0.40), 'lado_d')
    AN.tension(A, 0.0)
    AN.vista_lateral(A, 'd')
    cx, cy, cz = E['cuello']
    # perfil desde −X con la lámpara (mesilla derecha, +X) al fondo; acercamiento lento y perfil exacto a «en línea»
    tr = [
        (T['F0'], (cx - 0.92, cy - 0.10, cz + 0.13), (cx, cy + 0.03, cz + 0.02), 34),
        (T['espalda'], (cx - 0.80, cy - 0.06, cz + 0.08), (cx, cy + 0.02, cz + 0.01), 35),
        (T['en'], (cx - 0.68, cy - 0.03, cz + 0.035), (cx, cy + 0.0, cz + 0.005), 36),
        (T['F1'], (cx - 0.665, cy - 0.03, cz + 0.035), (cx, cy + 0.0, cz + 0.005), 36),
    ]
    pos, mira, lente = PA.recorrido(tr, t)
    D.apuntar(cam, pos, mira)
    cam.data.lens = lente
    bpy.context.view_layer.update()


if __name__ == '__main__':
    a = sys.argv[1:]
    cual = a[0]
    pct = int(a[3]) if len(a) > 3 else 50
    spp = int(a[4]) if len(a) > 4 else 48
    pref = a[2]
    E = montar_F(pct, spp)
    os.makedirs(os.path.dirname(os.path.abspath(pref)) or '.', exist_ok=True)
    if cual in ('F', 'F+corte'):
        for f in [int(x) for x in a[1].split(',')]:
            plano('F', f, E)
            t1 = time.time()
            D.render(os.path.abspath(f'{pref}_F_{f:03d}.jpg'), E['cam'])
            print('FOTOGRAMA F', f, round(f / FPS, 2), 's', round(time.time() - t1, 1), 's', flush=True)
    if cual in ('corte', 'F+corte'):   # corte lateral (plano E) con t = 1, con la cámara de perfil de F a «en línea»
        tc = float(a[1]) if cual == 'corte' else 1.0
        plano('F', int(round(T['en'] * FPS)), E)
        corte_lateral(E, tc)
        t1 = time.time()
        D.render(os.path.abspath(f'{pref}_E_corte.jpg'), E['cam'])
        print('FOTOGRAMA corte', tc, round(time.time() - t1, 1), 's', flush=True)
