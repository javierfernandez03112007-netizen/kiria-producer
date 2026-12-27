"""Dibuja una escena.  /opt/bpy/bin/python dibuja.py ESCENA SALIDA [--t 0.1,0.5 | --de F --a F --paso N] [--w 720 --h 1280 --m 16] [--mov 1]
Cada fotograma: SALIDA/%05d.png (luz en crudo) y %05d_n.png (distancia). Salta los que ya están hechos."""
import sys, time, argparse; from escenas import *
q = argparse.ArgumentParser(); q.add_argument('escena'); q.add_argument('salida'); q.add_argument('--t'); q.add_argument('--de', type=int); q.add_argument('--a', type=int); q.add_argument('--paso', type=int, default=1)
q.add_argument('--w', type=int, default=720); q.add_argument('--h', type=int, default=1280); q.add_argument('--m', type=int, default=16); q.add_argument('--mov', type=int, default=1); q.add_argument('--parte'); q.add_argument('--vec', type=int, default=0); q.add_argument('--f'); A = q.parse_args()          # --vec 1: color + distancia + movimiento de cada píxel (.pel) para engine/intermedios.py; --f 0,4,8: esos fotogramas
os.makedirs(A.salida, exist_ok=True); limpio(); t0 = time.time(); monta, pon = ESC[A.escena]; O = monta(); a, b = TOMAS[A.escena]; a, b = round(a * FPS), round(b * FPS)
if A.t: L = [round(float(x) * FPS) for x in A.t.split(',')]
elif A.f: L = [int(x) for x in A.f.split(',')]
else: L = list(range(A.de if A.de is not None else a, (A.a if A.a is not None else b), A.paso))
sc = config(A.w, A.h, A.m, bool(A.mov), niebla=O.get('niebla', (6, 45))); print('montado', round(time.time() - t0, 1), 's;', len(L), 'fotogramas', flush=True); MOV = [O['cam']] + [O[k] for k in O.get('mueve', ['cabeza'] if 'cabeza' in O else [])]


if A.vec:
    from vectores import prepara, uno; prepara(None if A.escena == 'gancho' else 150.)      # el gancho se dibuja entero: se queda con su niebla
    for f in L:
        r = '%s/%05d' % (A.salida, f)
        if os.path.exists(r + '.pel'): continue
        t1 = time.time(); uno(pon, O, f, FPS, O['cam'], r); print('FOTOGRAMA', f, round(time.time() - t1, 1), 's', flush=True)
    print('TERMINADO', flush=True); sys.exit()


def claves(o, f):
    o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler', frame=f)


for f in L:
    r = '%s/%05d' % (A.salida, f)
    if os.path.exists(r + '.png') and os.path.exists(r + '_n.png'): continue
    t1 = time.time()
    if A.mov:
        for o in MOV: o.animation_data_clear()
        for d in (-1, 1, 0):
            pon(O, (f + d) / FPS)
            for o in MOV: claves(o, f + 10 + d)
        sc.frame_set(f + 10)
    else: pon(O, f / FPS)
    dibuja(r); print('FOTOGRAMA', f, round(time.time() - t1, 1), 's', flush=True)
print('TERMINADO', flush=True)
