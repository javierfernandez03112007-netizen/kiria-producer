"""Muestras del dormitorio.
uso: /opt/bpy/bin/python muestra.py <luz: noche|manana> <almohada: provisional|alta|blanda|ninguna> <cámara> <salida.jpg>
         [pct=50] [muestras=64] [hundido=0..1] [maniqui=0|1]
"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dormitorio as D

a = sys.argv[1:]
luz, alm, cam, out = a[0], a[1], a[2], a[3]
pct = int(a[4]) if len(a) > 4 else 50
spp = int(a[5]) if len(a) > 5 else 64
hund = float(a[6]) if len(a) > 6 else 0.0
con_maniqui = (a[7] == '1') if len(a) > 7 else False

t0 = time.time()
D.escena_base(pct=pct, muestras=spp)
man = None
if con_maniqui:
    cz = {'alta': D.ANCLA[2] + 0.19 - 0.02 * hund, 'blanda': D.ANCLA[2] + 0.14 - 0.08 * hund,
          'provisional': D.ANCLA[2] + 0.05}.get(alm, D.TOP + 0.02)
    man = D.maniqui(apoyo_z=cz)
R = D.construir_dormitorio(luz, edredon_sobre=[man] if man else None)
if alm == 'provisional':
    D.almohada_provisional()
elif alm == 'alta':
    D.almohada_alta()['hundir'](hund)
elif alm == 'blanda':
    D.almohada_blanda()['hundir'](hund)
cams = D.camaras()
print('escena', round(time.time() - t0, 1), 's')
for k in cam.split(','):
    t1 = time.time()
    o = out if ',' not in cam else out.replace('.jpg', '_' + k + '.jpg')
    D.render(os.path.abspath(o), cams[k])
    print('render', k, round(time.time() - t1, 1), 's', o)
