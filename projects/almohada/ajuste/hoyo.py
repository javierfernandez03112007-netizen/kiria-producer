"""Hace más hondo el hueco central (la foto lo tiene más marcado que la profundidad estimada): resta a la corrección fina
una campana (y una punta más estrecha, el «ombligo» donde convergen las costuras) centrada en el punto de la foto (u, v).
uso: python hoyo.py estado.json salida.json u v A sigma [A2 sigma2]"""
import sys, json
import numpy as np
import camara, ajuste_m4 as A, modelo3 as M
e = json.load(open(sys.argv[1])); sal = sys.argv[2]
u, v, Ah, s = map(float, sys.argv[3:7])
A2, s2 = (float(sys.argv[7]), float(sys.argv[8])) if len(sys.argv) > 8 else (0.0, 0.01)
m = A.modelo_de(e, g=0.003)
p = e['cam']
C, F, R, U = camara.base_camara(p)
cx, cy = camara.W0 / 2 + p.get('px', 0), camara.H0 / 2 + p.get('py', 0)
D = F + ((u - cx) / p['f']) * R - ((v - cy) / p['f']) * U; D /= np.linalg.norm(D)
t = camara.trazar(m.sdf, C, D[None], M.CAJA)[0]
P = C + D * t
x0, y0 = 0.0, P[1]                     # en el eje de simetría
print('punto de la foto', P.round(3), '→ centro del hueco', (x0, round(y0, 3)))
fino = np.array(e.get('fino', np.zeros((int(round((M.Y1 - M.Y0) / 0.01)) + 1, int(round((M.X1 - M.X0) / 0.01)) + 1))))
ny, nx = fino.shape
ys = M.Y0 + np.arange(ny) * 0.01; xs = M.X0 + np.arange(nx) * 0.01
XX, YY = np.meshgrid(xs, ys)
r2 = (XX - x0) ** 2 + (YY - y0) ** 2
fino = fino - Ah * np.exp(-r2 / (2 * s * s)) - A2 * np.exp(-r2 / (2 * s2 * s2))
e['fino'] = fino.round(5).tolist()
json.dump(e, open(sal, 'w'))
mm = A.modelo_de(e, g=0.01)
print('altura en el centro antes/después', round(float(m._muestra(m.H, np.array([x0]), np.array([y0]))[0]), 3), round(float(mm._muestra(mm.H, np.array([x0]), np.array([y0]))[0]), 3))
