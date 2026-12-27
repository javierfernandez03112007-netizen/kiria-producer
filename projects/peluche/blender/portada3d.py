"""La foto de la portada: el panda de frente, muy cerca, con el iris de cuchillos en los dos ojos.  /opt/bpy/bin/python portada3d.py SALIDA [ancho alto muestras]"""
import sys; from escenas import *
limpio(); O = monta_gancho(); w, h, m = (int(x) for x in (sys.argv[2:5] if len(sys.argv) > 4 else (270, 480, 8)))
area('clave', (-3.2, -5.4, 2.6), (0, -.9, .1), 1.5, 150, (.84, .91, 1.)); area('calida', (4.2, -3.0, .6), (0, -.9, 0), 1.6, 90, (1., .50, .18)); respira(O, 1.5); poner(O, 4., -3., -7., 1., 2.9, radio=.182, haz=0., brillo=1.7, faro=3.0)
for s in (-1, 1): O['iris%+d' % s].hide_render = True; gira_iris(O, s * 34, 17., 24, s, 0.)
a = (mundo(O, 'ojo+1').translation + mundo(O, 'ojo-1').translation) / 2 + Vector((0, 0, .34)); p = a + Vector((.10, -1, -.10)).normalized() * 4.15; enfoca(O['cam'], p, a, 30, 3.62, 1.6, rodar=-2.)
config(w, h, m, False, niebla=(6, 45)); dibuja(sys.argv[1]); print('TERMINADO')
