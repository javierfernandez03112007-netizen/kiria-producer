"""Muestrario de lo que acompaña.  /opt/bpy/bin/python ver2.py SALIDA"""
from cosas import *
from plan import *
import time
s = sys.argv[1]; limpio(); M = mats(); M['cuero'] = liso('cuero', (.020, .021, .025), .46, grano=.25, esc=22.); liso_oscuro(); luces(); E = {}
def en(o, x, y, z=0., q=None):
    o.location = (x, y, z)
    if q: o.rotation_quaternion = q
en(persona(0)[0], -7, 0); en(persona(1)[0], -2.6, 3); en(avion(M), 0, 4, 13, giro(8, 0, 16)); g, r = turbina(M); en(g, 6.4, 3, 4.2, giro(0, 0, -28)); en(cascos(M), -5.8, 2, 23.5, giro(0, 0, 24)); en(contador(M)[0], 0, -6, 1.6, giro(-12)); a = alfiler(M); en(a, 1.2, -1, .4, giro(0, 24)); en(estuche(M)[0], 0, 14, 17.5, giro(30)); e = D.objects['tapa e']; e.rotation_quaternion = giro(-105)
h1, h2 = media('ac', M['cromo'], .5), media('co', M['cobre'], .5); h1.location = (3, -3, 1.6); h2.location = (3, -3, 1.2); h2.rotation_euler = (pi, 0, 0)
c = camara(); enfoca(c, (0, -46, 20), (0, 0, 11.5), 34, 46, .3); config(720, 1280, 10, False, niebla=(5, 90)); dibuja(s)
