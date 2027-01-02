"""Dibuja fotogramas de una escena (color + distancia + movimiento de cada píxel, .pel, para engine/intermedios.py) y se salta los hechos.
    /opt/bpy/bin/python dibuja.py ESCENA SALIDA --f 0,2,4 [--w 900 --h 1600 --m 4]"""
import os, sys, time, argparse; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../engine/blender')]; from escenas import *; from vectores import prepara, uno
q = argparse.ArgumentParser(); q.add_argument('escena'); q.add_argument('salida'); q.add_argument('--f'); q.add_argument('--w', type=int, default=900); q.add_argument('--h', type=int, default=1600); q.add_argument('--m', type=int, default=4); A = q.parse_args()
os.makedirs(A.salida, exist_ok=True); limpio(); t0 = time.time(); monta, pon = escena(A.escena); O = monta(); L = [int(x) for x in A.f.split(',')]; config(A.w, A.h, A.m, True, niebla=O.get('niebla', (5, 90))); print('montado', round(time.time() - t0, 1), 's;', len(L), 'fotogramas', flush=True); prepara(dict(ciudad=700., cerradura=700., canon=900., puertas=900., archivo=900., coches=1500., calle=900., chat=600.).get(A.escena, 150.))
for f in L:
    r = '%s/%05d' % (A.salida, f)
    if os.path.exists(r + '.pel'): continue
    t1 = time.time(); uno(pon, O, f, FPS, O['cam'], r); print('FOTOGRAMA', f, round(time.time() - t1, 1), 's', flush=True)
print('TERMINADO', flush=True)
