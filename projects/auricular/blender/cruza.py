"""¿Se atraviesa algo en este vídeo?  /opt/bpy/bin/python cruza.py de a [paso]"""
import sys, time; from escena import *; from cruces import cruces, resumen
a, b = float(sys.argv[1]), float(sys.argv[2]); p = float(sys.argv[3]) if len(sys.argv) > 3 else 1 / 30; limpio(); O = monta(); F = {n: [z.o, *z.o.children_recursive] for n, z in O['Z'].items()}
tp = O['tapa e']; F['tapa est'] = [tp, *tp.children_recursive]; e = O['estuche'].o; F['estuche'] = [e, *[c for c in e.children if c.type == 'MESH']]; F['turbina'] = [O['turbina'].o, *O['turbina'].o.children_recursive]; F['avion'] = [O['avion'].o, *O['avion'].o.children_recursive]; F['contador'] = [O['contador'].o, *O['contador'].o.children_recursive]
for i in range(6): F['persona%d' % i] = [O['P'][i].o, *O['P'][i].o.children_recursive]
for i, h in enumerate(O['hilos']): F['hilo%d' % i] = [h.o]
for i in (0, 6, 13, 20, 26): F['acero%d' % i] = [O['ac'][i].o]; F['cobre%d' % i] = [O['co'][i].o]
F['cascos'] = [O['cascos'].o, *O['cascos'].o.children_recursive]; F['alfiler'] = [O['alfiler'].o, *O['alfiler'].o.children_recursive]
pn = lambda t: pon(O, t)
T = [a + p * i for i in range(int((b - a) / p) + 1)]; t0 = time.time(); R = cruces(F, pn, T, reposo=3.75); resumen(R); print('mirado', a, b, len(T), 'instantes', round(time.time() - t0), 's')
