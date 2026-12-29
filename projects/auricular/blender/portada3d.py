"""La foto de la portada: el auricular abierto en torre, en diagonal, para que quepa enorme debajo del rótulo.  /opt/bpy/bin/python portada3d.py SALIDA [ancho alto muestras] [variante,…]"""
import sys; import escena as E; from escena import *
VAR_ = dict(a=(1.62, .5, 1.7, 26.2, -40, 24, 37.5, 34, 30), b=(1.62, .4, 1.9, 26.2, -40, 28, 37.5, 34, 36), c=(1.72, .5, 1.7, 26.2, -20, 26, 37.5, 34, 33))       # hora, cuánto se corre a la izquierda y abajo, altura a la que mira, azimut, altura de la cámara, distancia, ángulo, inclinación
s = sys.argv[1]; w, h, m = (int(x) for x in (sys.argv[2:5] or (1080, 1920, 64))); V = (sys.argv[5] if len(sys.argv) > 5 else 'a').split(','); limpio(); O = monta(); config(w, h, m, False, niebla=(5, 90))
for v in V:
    T, x, y, z, az, el, d, fov, ro = VAR_[v]; q = Rz(az) @ Rx(90 - el) @ Rz(ro); M = Ve((0, 0, z)) + q @ Ve((x, y, 0)); E.cam = lambda t: (M + q @ Ve((0, 0, d)), q, M, az, d, fov); pon(O, T); O['cam'].data.dof.aperture_fstop *= 1.6; dibuja(s if len(V) == 1 else f'{s}_{v}')
print('HECHO')
