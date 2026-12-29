"""Tira de prueba rápida: muchos instantes en pequeño, para ver el ritmo.  /opt/bpy/bin/python tira.py SALIDA_DIR t1,t2,… [w h m]"""
import sys, time; from escena import *
q = sys.argv[1:]; T = [float(x) for x in q[1].split(',')]; w, h, m = (int(x) for x in (q[2:5] or (270, 480, 3))); limpio(); t0 = time.time(); O = monta(); config(w, h, m, False, niebla=(5, 90)); print('montado', round(time.time() - t0, 1), flush=True); t0 = time.time(); os.makedirs(q[0], exist_ok=True); tp = 0
for t in T: t1 = time.time(); pon(O, t); tp += time.time() - t1; dibuja('%s/%05d' % (q[0], round(t * 100)))
print(len(T), 'fotogramas', round((time.time() - t0) / len(T), 2), 's cada uno; colocar', round(tp / len(T) * 1000), 'ms')
