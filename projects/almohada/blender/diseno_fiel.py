"""Diseño fiel de la almohada (lo eligió Javi el 18-12; antes «diseño C»): forma real y simétrica con los relieves de la foto: el contorno cervical es un lóbulo grande y redondeado,
lo más alto (≈ 12 cm), delante en el centro; el hueco justo detrás, hondo y con hoyuelo; alas en los extremos con rampa
de malla delante; meseta detrás con el borde recto; escotaduras de malla entre el contorno y las alas. 62 × 37 × 12 cm.
uso: python diseno_fiel.py salida.json [cámara.json] [k=v ...]
La forma definitiva (forma_ajustada.json) sale con:
  /opt/bpy/bin/python diseno_fiel.py forma_ajustada.json len_p=2.0 len_q=0.45 k_union=0.03 len_y=-0.09 len_b=0.112 len_a=0.095 \
    hueco_a=0.040 hueco_s=0.05 hoy_a=0.012 hoy_s=0.010 inc_ala=0.85 atras=0.097 valle=0.05 ala=0.115
"""
import sys, json, numpy as np
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import forma2 as modelo3
Pd = dict(atras=0.100, ala=0.110, valle=0.045, hueco_y=0.035, hueco_a=0.050, hueco_s=0.050, hoy_a=0.012, hoy_s=0.011,
          len_y=-0.095, len_a=0.098, len_b=0.105, len_h=0.120, len_p=2.6, punta=-0.205, len_x=0.105,
          esc_y=-0.105, ala_y=-0.172, inc_ala=1.0, inc_esc=0.75, r_len=0.040, r_ext=0.040, r_atras=0.025,
          ala_r0=0.10, ala_r1=0.27, sx=0.964, sy=0.949)
args = sys.argv[2:]
camf = None
if args and args[0].endswith('.json'):
    camf = args.pop(0)
for a in args:
    k, v = a.split('='); Pd[k] = float(v)
p = Pd
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smax(a, b, k=0.012):
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h)
def altura(x, y):
    ax = np.abs(x)
    # terreno: meseta de atrás, alas más altas, valles bajos delante entre el contorno y las alas
    t = p['atras'] + (p['ala'] - p['atras']) * ss(p['ala_r0'], p['ala_r1'], ax)
    delante = ss(-0.02, -0.11, y) * (1 - ss(0.14, 0.20, ax))         # zona de las escotaduras
    t = t - (t - p['valle']) * delante
    # hueco: cuenco + (hoyuelo en 'hoyo')
    t = t - p['hueco_a'] * np.exp(-(x ** 2 + (y - p['hueco_y']) ** 2) / (2 * p['hueco_s'] ** 2))
    # contorno cervical: lóbulo «pan» (superelipse)
    r = (np.abs(x) / p['len_a']) ** p['len_p'] + (np.abs(y - p['len_y']) / p['len_b']) ** p['len_p']
    lob = p['len_h'] * np.clip(1 - r, 0, 1) ** p.get('len_q', 0.35)
    lob = np.where(r < 1, lob, 0.0)
    return smax(t, lob, p.get('k_union', 0.012))
X0, X1, Y0, Y1 = modelo3.X0, modelo3.X1, modelo3.Y0, modelo3.Y1
xs = np.round(np.arange(X0, X1 + 1e-9, 0.01), 4); ys = np.round(np.arange(Y0, Y1 + 1e-9, 0.01), 4)
XX, YY = np.meshgrid(xs, ys)
fino = altura(XX / p['sx'], YY / p['sy'])
planta = [[0.000, p['punta']], [0.070, p['punta'] + 0.016], [p['len_x'], p['esc_y'] - 0.045], [p['len_x'] + 0.020, p['esc_y']],
          [0.180, p['ala_y'] + 0.032], [0.260, p['ala_y']], [0.305, p['ala_y'] + 0.050], [0.312, 0.050], [0.290, 0.150], [0.000, 0.165]]
planta = [[round(a * p['sx'], 4), round(b * p['sy'], 4)] for a, b in planta]
alt = [0.0] * len(modelo3.ALT_XY)
rad = [p['r_len'], p['r_len'], 0.025, 0.020, 0.025, 0.030, p['r_ext'], p['r_ext'], p['r_atras'], p['r_atras']]
inc = [0.08, 0.10, 0.35, p['inc_esc'], p['inc_ala'], p['inc_ala'], p['inc_ala'] * 0.6, 0.05, 0.0, 0.0]
kss = [0.85, 0.85, 0.7, 0.6, 0.5, 0.5, 0.7, 1.0, 1.0, 1.0]
e = dict(planta=planta, alturas=alt, radios=rad, ks=1.0, inc=inc, kss=kss, fino=fino.tolist(),
         hoyo=[p['hueco_y'] * p['sy'], 0.0, 0.05, p['hoy_a'], p['hoy_s']], diseno=Pd)
if camf:
    e['cam'] = json.load(open(camf))['cam'] if 'cam' in json.load(open(camf)) else json.load(open(camf))
json.dump(e, open(sys.argv[1], 'w'))
m = modelo3.Modelo(planta=planta, alturas=alt, radios=rad, ks=1.0, inc=inc, kss=kss, fino=fino, hoyo=e['hoyo'])
d = m.D < -0.01
f = lambda x, y: m._muestra(m.H, np.array([x]), np.array([y]))[0]
print('W %.3f  D %.3f..%.3f  hmax %.3f' % (np.ptp(m.contorno[:, 0]), m.contorno[:, 1].min(), m.contorno[:, 1].max(), m.H[d].max()),
      ' hueco %.3f contorno %.3f ala %.3f atrás %.3f' % (f(0, p['hueco_y'] * p['sy']), f(0, p['len_y'] * p['sy']), f(0.25, 0.05), f(0, 0.14)))
