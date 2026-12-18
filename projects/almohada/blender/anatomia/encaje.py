"""Comprueba el encaje de las piezas en la piel de MakeHuman (reposo): distancia con signo a la piel (> 0 = asoma).
    /opt/bpy/bin/python encaje.py"""
import time
import numpy as np
import anatomia as AN

t0 = time.time()
for n in AN.HUESOS + AN.DISCOS + AN.MUSCULOS + AN.PROFUNDOS + AN.DELANTE:
    if n.startswith(('costilla', 'manubrio')) or n in AN.CARA or n == 'mandibula':
        continue
    blando = n in AN.MUSCULOS + AN.PROFUNDOS + AN.DELANTE
    v, f = AN.pieza(n, blando=blando)
    d, _ = AN.dist_piel(v)
    print(f'{n:20s} máx {d.max() * 1000:6.1f} mm   p99 {np.percentile(d, 99) * 1000:6.1f} mm   asoma {(d > 0).mean() * 100:5.1f} %')
print(f'{time.time() - t0:.0f} s')
