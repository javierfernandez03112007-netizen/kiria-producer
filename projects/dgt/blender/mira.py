"""Mira instantes de una escena.  /opt/bpy/bin/python mira.py ESCENA SALIDA t1,t2,… [w h m] → SALIDA_<t>.png (se revelan con ../ve.py)"""
import importlib, sys, time; from comun import *; from plan import reloj
q = sys.argv[1:]; E = importlib.import_module(q[0]).ESC; k = q[0] if q[0] in E else next(iter(E)); T = [float(x) for x in q[2].split(',')]; w, h, m = (int(x) for x in (q[3:6] or (540, 960, 12))); limpio(); t0 = time.time(); monta, pon = E[k]; O = monta(); config(w, h, m, False, niebla=O.get('niebla', (5, 90))); print('montado', round(time.time() - t0, 1), flush=True)
for t in T: t0 = time.time(); pon(O, reloj(k, t)); bpy.context.view_layer.update(); dibuja('%s_%05d' % (q[1], round(t * 1000))); print(t, round(time.time() - t0, 1), 's', flush=True)
