"""Muestras de la persona (540×960 salvo que se pida otra cosa):
    /opt/bpy/bin/python muestras.py boca_arriba,cara,de_lado,mano [--muestras 48] [--res 540x960]
Salen en muestras/<nombre>.jpg. Cada una: persona completa, colchón simple, almohada provisional y luz suave de dormitorio."""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import escena  # noqa: E402
import persona  # noqa: E402
import poses  # noqa: E402

args = sys.argv[1].split(',') if len(sys.argv) > 1 else ['boca_arriba', 'cara', 'de_lado', 'mano']
MU = int(sys.argv[sys.argv.index('--muestras') + 1]) if '--muestras' in sys.argv else 48
W, H = (int(v) for v in (sys.argv[sys.argv.index('--res') + 1] if '--res' in sys.argv else '540x960').split('x'))
OUT = os.path.join(HERE, 'muestras')

# nombre → (pose, t, cámara (pos, mira, lente), almohada: 'cliente' | 'alta' | 'blanda', ojos cerrados)
PLANOS = {
    'boca_arriba': ('boca_arriba', 1, ((0.95, 0.12, 1.22), (0, 0.46, 0.66), 32), 'cliente', True),
    'cara': ('boca_arriba', 1, ((0.42, 0.50, 1.04), (0, 0.69, 0.68), 55), 'cliente', True),
    'de_lado': ('de_lado', 1, ((1.00, 0.18, 1.10), (0.12, 0.52, 0.68), 33), 'cliente', True),
    'girar': ('girar', 0.5, ((0.95, 0.12, 1.22), (0.05, 0.48, 0.66), 32), 'cliente', True),
    'cuello_doblado_alta': ('cuello_doblado_alta', 1, ((1.00, 0.30, 0.86), (0, 0.55, 0.72), 35), 'alta', True),
    'cuello_hundido': ('cuello_hundido', 1, ((1.00, 0.30, 0.86), (0, 0.55, 0.68), 35), 'blanda', True),
    'incorporarse_nuca': ('incorporarse_nuca', 1, ((1.25, -0.30, 1.15), (0, 0.15, 0.95), 32), 'cliente', False),
    'incorporarse_mitad': ('incorporarse_nuca', 0.5, ((1.25, -0.30, 1.15), (0, 0.20, 0.85), 32), 'cliente', False),
}


def escena_cama(tipo):
    escena.colchon()
    if tipo == 'cliente':
        raiz, _ = escena.almohada_provisional()
        return None
    g = poses.AlmohadaGenerica(alto=0.16) if tipo == 'alta' else poses.AlmohadaGenerica(alto=0.13, hundido=0.085)
    escena.almohada_generica(g)
    return None


def main():
    t0 = time.time()
    tiempos = {}
    if 'mano' in args:
        escena.limpiar()
        escena.render_ajustes(W, H, MU)
        escena.luz_dormitorio(fuerza=0.32)
        persona.mano_derecha(k=0.3)
        bpy.ops.mesh.primitive_plane_add(size=1.5, location=(0, 0, -0.15))
        escena.camara((0.34, 0.20, 0.20), (0, 0.0, -0.02), 42)
        t = time.time()
        escena.render(os.path.join(OUT, 'mano.jpg'))
        tiempos['mano'] = time.time() - t
    for n in args:
        if n not in PLANOS:
            continue
        pose, tt, cam, alm, cerr = PLANOS[n]
        escena.limpiar()
        escena.render_ajustes(W, H, MU)
        escena.luz_dormitorio(fuerza=0.32)
        escena_cama(alm)
        P = persona.construir_persona()
        P.ojos(cerr)
        poses.posar(pose, tt, P)
        if '--tela' in sys.argv:
            t = time.time()
            persona.asentar_ropa(P, [o for o in bpy.data.objects if o.name in ('colchon', 'almohada_raiz') or
                                     o.name.startswith('almohada_generica')])
            print('TELA', n, round(time.time() - t, 1), 's', flush=True)
        escena.camara(*cam)
        t = time.time()
        escena.render(os.path.join(OUT, n + '.jpg'))
        tiempos[n] = time.time() - t
        print('MUESTRA', n, round(tiempos[n], 1), 's', flush=True)
    print('TIEMPOS', tiempos, 'total', round(time.time() - t0, 1))


main()
