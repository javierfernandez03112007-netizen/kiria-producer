"""«Asiento trasero 2» · LÍNEA DE TIEMPO: de dentro del coche (vistas del capítulo 1) a fuera (camino2.py). Una sola fuente para la carretera, el montaje y el sonido.
Uso: python3 linea2.py [--prueba]   → out/linea2.json. Sale de tiempos_cap2.json (la voz); con --prueba, de unos tiempos aproximados para ir montando antes de tenerla."""
import json, math, os, sys
import numpy as np
import camino2 as K
RAIZ = os.path.dirname(os.path.abspath(__file__)); FPS = 30; T0 = .30; TIEMPOS = os.path.join(RAIZ, 'tiempos_cap2.json'); LINEAS = [l.strip() for l in open(os.path.join(RAIZ, 'voz', 'cap2_lineas.txt'), encoding='utf-8') if l.strip()]
# silencios detrás de cada línea (los usa también ajustar_voz.py): cada hueco largo lleva algo que pasa en la imagen
from ajustar_voz import PAUSAS
PAUSA = {**PAUSAS[2], 26: 0.}


def tiempos():
    if os.path.exists(TIEMPOS) and '--prueba' not in sys.argv: return json.load(open(TIEMPOS))
    o, t = [], 0.                                            # de prueba: a la velocidad de la voz del capítulo 1
    for k, l in enumerate(LINEAS, 1):
        ws = l.split(); d = max(.42, len(l) / 17.4 + l.count('…') * .10); a = t; q = []; s = sum(len(w) + 1.5 for w in ws)
        for w in ws: e = a + d * (len(w) + 1.5) / s; q.append(dict(w=w, start=round(a, 3), end=round(e - .02, 3))); a = e
        o.append(dict(text=l, start=round(t, 3), end=round(t + d, 3), words=q)); t += d + PAUSA[k]
    return o


_L = tiempos(); S = [None] + [l['start'] + T0 for l in _L]; E = [None] + [l['end'] + T0 for l in _L]
def pal(k, raiz, fin=False):                                # cuándo empieza (o acaba) una palabra de la línea k
    for w in _L[k - 1]['words']:
        if raiz in w.get('w', w.get('word', '')).lower(): return w['end' if fin else 'start'] + T0
    raise KeyError((k, raiz))
fr = lambda t: round(t * FPS) / FPS

CLIC = fr(1.03)                                              # el broche
SALE = fr(S[4] - .06)                                        # el movimiento «salir»: te bajas, rodeas el coche y abres la puerta de atrás (3,42 s después se abre)
SALE = fr(min(SALE, S[6] + .42 - 3.42)) if S[6] + .42 - 3.42 > S[3] + 1.0 else SALE
ASI = SALE + K.dura('salir'); TOCA = fr(min(max(S[11] - 1.40, S[10] - .50), S[10] + .05)); ALF = fr(TOCA + K.dura('tocar')); RETRO = fr(max(ALF + .3, S[14] - .30)); HUE = fr(RETRO + K.dura('retro')); CIERRA_P = fr(max(HUE + .4, S[15] - .06)); GOLPE = CIERRA_P + .70; VEN = fr(CIERRA_P + K.dura('cerrar')); PASO = fr(S[21] - .10); VENB = fr(PASO + K.dura('paso'))
GLITCH = S[23] + .30; DOS = max(pal(25, 'dos') - .06, S[25]); VUELTA = S[26] - .10; ELLA = pal(26, 'tienes') if any('tienes' in w['w'].lower() for w in _L[25]['words']) else E[26] - .8; PREG = fr(E[26] + .62); CIERRA = PREG + 3.75; FIN = CIERRA + .50
N = int(round(FIN * FPS)); T = np.arange(N) / FPS


def suave(x): x = np.clip(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10)
def giro(x): x = np.clip(x, 0, 1); return suave(x ** .72)
def pista(ini, movs, f=giro):
    v = np.full(N, float(ini))
    for t0, d, b in movs: k = f((T - t0) / d); v = np.where(T >= t0, (1 - k) * v[min(N - 1, max(0, int(t0 * FPS)))] + k * b, v)
    return v
def ruido(frec, semilla, oct=2):
    r = np.random.default_rng(semilla); y = np.zeros(N)
    for o in range(oct): f = frec * 2 ** o; p = r.uniform(-1, 1, int(90 * f) + 4); x = T * f; i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u); y += (p[i] * (1 - u) + p[i + 1] * u) / 2 ** o
    return y / 1.5


# ================================================================ 1 · DENTRO (montar.py): el espejo, la carretera, la pantalla con la B y la frenada
PANT, CARR = (29.3, -24.4), (2.0, -7.5); FRENA = S[3] - .06; V0 = 12.5; PARADO = SALE - .12
guin = pista(8.0, [(S[2] + .10, .55, CARR[0]), (S[3] - .20, .42, PANT[0]), (S[3] + .62, .40, 1.0), (SALE - .26, .60, -62.)]); cab = pista(-6.0, [(S[2] + .10, .55, CARR[1]), (S[3] - .20, .42, PANT[1]), (S[3] + .62, .40, -7.5), (SALE - .26, .50, -13.)])
fov = np.exp(pista(math.log(66), [(S[2] + .10, .55, math.log(70)), (S[3] - .20, .42, math.log(30)), (S[3] + .15, .5, math.log(25)), (S[3] + .62, .40, math.log(68)), (SALE - .26, .26, math.log(60))]))
alab = pista(0., [(S[2], .6, .8), (SALE - .30, .3, 0.)]); portal = pista(1., [(S[2] - .22, .40, 0.)], suave); plano = pista(.30, [(.25, 1.0, .42), (1.45, 1.7, .95)], suave)
ENC = [(.02, -.015, 58.), (.045, -.215, 37.)]; enx, eny, enf = (ENC[0][k] + (ENC[1][k] - ENC[0][k]) * plano for k in range(3))
# la mirada llega exacta al primer fotograma de «salir» (guin −14, cab −13, ladeo 0, fov 60)
q0 = K.mov('salir', [0.])
def casar(v, meta, d=.10): i = int(SALE * FPS); dif = meta - v[min(N - 1, i)]; return v + dif * suave((T - (SALE - d)) / d) * (T <= SALE + 1)
guin, cab, alab = casar(guin, q0['guin'][0], .22), casar(cab, q0['cab'][0], .22), casar(alab, 0.); fov = np.exp(casar(np.log(fov), math.log(q0['fov'][0])))
qu = (1 - .75 * portal) * np.clip(fov / 70, .15, 1) * np.clip((SALE - T) / .25, 0, 1); guin = guin + (.55 * ruido(.35, 1) + .10 * ruido(2.1, 2)) * qu; cab = cab + (.35 * np.sin(2 * np.pi * T / 3.1) + .30 * ruido(.5, 3) + .10 * ruido(2.6, 4)) * qu; alab = alab + .35 * ruido(.3, 5) * qu
# frenada: de 58 km/h a parado, con el morro que se hunde y vuelve
vel = np.where(T < FRENA, V0, np.where(T > PARADO, 0., V0 * (1 - np.clip((T - FRENA) / (PARADO - FRENA), 0, 1)) ** .92)); _D1 = json.load(open(os.path.join(RAIZ, 'out', 'linea.json'))); s = _D1['s'][-1] + np.cumsum(vel) / FPS          # la misma carretera, donde la dejó el capítulo 1
fren = np.gradient(vel, T) / -9.; cabecea = np.zeros(N); a = b = 0.
for i in range(N): b += (np.clip(fren[i], 0, 1.) * 1.0 - a) * 95 / FPS - b * 9 / FPS; a += b / FPS; cabecea[i] = a          # suspensión
cab = cab - cabecea * .9 * np.clip((SALE - T) / .2, 0, 1); desvio = pista(-.72, [(FRENA, 1.6, -1.05)], suave) + .04 * ruido(.4, 7); rumbo = np.degrees(np.gradient(desvio, T)) / V0; mov_ = np.clip(vel / V0, 0, 1)
volante = 1.2 * ruido(.6, 8) * mov_ + pista(0., [(FRENA, .5, -5.), (FRENA + .7, .6, 1.)]); bache = (.10 * ruido(3.2, 9, 3)) * mov_; banda = pista(0., [(FRENA + .55, .12, .8), (PARADO - .25, .2, 0.)], suave); coche_cab = bache - cabecea * 1.5; coche_alab = .12 * ruido(1.4, 12) * mov_
cinta = np.interp(T, [0, .30, .62, CLIC], [.40, .52, .76, 1.0]); cinta[T >= CLIC] = 1.; verde = np.clip((T - CLIC - .12) / .06, 0, 1) * (1 - np.clip((T - S[3] + .5) / .3, 0, 1)); uno, cero = np.ones(N), np.zeros(N)
elige = np.clip((T - (S[3] - .55)) / .20, 0, 1); brillo = np.clip((T - (S[3] - .10)) / .10, 0, 1); op_a = elige * (1 - np.clip((T - S[3] - .10) / .20, 0, 1)); op_b = elige
ambar0 = PARADO - .55                                        # se encienden las luces de emergencia al frenar
fase = ((T - ambar0) * 1.45) % 1.; amb = np.where(T >= ambar0, np.clip(fase / .06, 0, 1) * np.clip((.52 - fase) / .10, 0, 1), 0.)            # un golpe naranja cada 0,69 s

# ================================================================ 2 · FUERA (montar2.py): movimientos calculados y vistas quietas entre medias
P = [dict(t='dentro', n='', a=0., b=SALE), dict(t='mov', n='salir', a=SALE, b=ASI), dict(t='fija', n='asiento', a=ASI, b=TOCA), dict(t='mov', n='tocar', a=TOCA, b=ALF), dict(t='fija', n='alfombra', a=ALF, b=RETRO), dict(t='mov', n='retro', a=RETRO, b=HUE), dict(t='fija', n='huellas', a=HUE, b=CIERRA_P),
     dict(t='mov', n='cerrar', a=CIERRA_P, b=VEN), dict(t='fija', n='a', a=VEN, b=PASO), dict(t='mov', n='paso', a=PASO, b=VENB), dict(t='fija', n='b', a=VENB, b=FIN + 1)]
PTD = np.where((T >= ASI) & (T < CIERRA_P), 1., 0.); OJO = np.zeros((N, 3)); G, C, R, F = np.zeros(N), np.zeros(N), np.zeros(N), np.full(N, 60.)
def mira(ojo, p): h = K.hacia(ojo, p); return h['guin'], h['cab']
def fija(p, ojo, ini, claves, fin):
    """Mirada en una vista quieta: ini y fin = (guin, cab, ladeo, fov) de los movimientos de antes y de después; claves = (cuándo, cuánto dura, punto o (guin, cab), ladeo, fov)."""
    i0, i1 = int(round(p['a'] * FPS)), min(N, int(round(p['b'] * FPS))); v = []
    for j in range(4):
        mv = []
        for t0, d, q, r, f in claves: g, c = mira(ojo, q) if len(q) == 3 else q; mv.append((t0, d, (g, c, r, math.log(f))[j]))
        if fin is not None: d = min(.55, (p['b'] - p['a']) * .5); mv.append((p['b'] - d, d, fin[j] if j < 3 else math.log(fin[3])))
        ini_ = ini[j] if j < 3 else math.log(ini[3]); mv = [(a, d, (b + 360 * round((ini_ - b) / 360)) if j == 0 else b) for a, d, b in mv]; v.append(pista(ini_, mv, lambda x: suave(np.clip(x, 0, 1) ** .85)))
    w = np.clip((T - p['a']) / .5, 0, 1) * (1 if fin is None else np.clip((p['b'] - T) / .5, 0, 1)); w = w * w * (3 - 2 * w); fv = np.exp(v[3]); am = np.clip(fv / 60, .22, 1.) * w; res = 2 * np.pi * T / 3.3
    v[0] = v[0] + (.62 * ruido(.33, 21) + .12 * ruido(1.9, 22)) * am; v[1] = v[1] + (.42 * np.sin(res) + .40 * ruido(.45, 23) + .10 * ruido(2.3, 24)) * am; v[2] = v[2] + .5 * ruido(.28, 25) * w
    o = np.asarray(ojo, float)[None] + np.stack([.014 * ruido(.30, 31), .014 * ruido(.26, 32), .008 * np.sin(res) + .006 * ruido(.4, 33)], 1) * w[:, None]; G[i0:i1], C[i0:i1], R[i0:i1], F[i0:i1] = v[0][i0:i1], v[1][i0:i1], v[2][i0:i1], fv[i0:i1]; OJO[i0:i1] = o[i0:i1]
def cabo(n, fin):                                            # postura al empezar o al acabar un movimiento
    q = K.mov(n, [K.dura(n) if fin else 0.]); return tuple(float(q[k][0]) for k in ('guin', 'cab', 'alab', 'fov'))
for p in P:
    if p['t'] == 'mov':
        i0, i1 = int(round(p['a'] * FPS)), min(N, int(round(p['b'] * FPS))); q = K.mov(p['n'], np.arange(i1 - i0) / FPS); PTD[i0:i1] = np.clip(np.array(q['td']) / 68, 0, 1); OJO[i0:i1], G[i0:i1], C[i0:i1], R[i0:i1], F[i0:i1] = q['ojo'], q['guin'], q['cab'], q['alab'], q['fov']
_q = T >= SALE; guin, cab, alab, fov = np.where(_q, G, guin), np.where(_q, C, cab), np.where(_q, R, alab), np.where(_q, F, fov)          # tres fotogramas de fundido: dentro y fuera miran a la vez al mismo sitio
C2, C2B, C4, C3A, C3B, SCR = K.C2, K.C2B, K.C4, K.C3A, K.C3B, K.PANT
# el asiento vacío: el broche («abrochado»), y la correa de abajo arriba («tirante… como si sujetara a alguien»)
fija(P[2], C2, cabo('salir', 1), [(S[7] - .10, .9, (-.36, .90, .82), 0, 56), (S[8] + .10, .85, (-.20, .85, .62), 1, 30), (S[9] - .10, 1.0, (-.40, .90, .80), 0, 40), (S[9] + 1.0, 1.4, (-.44, 1.00, .92), -1, 35)], cabo('tocar', 0))
fija(P[4], C2B, cabo('tocar', 1), [(S[12] + .30, 1.1, (-.45, .30, .22), 1, 34), (S[13] - .05, 1.0, (-.42, .26, .22), 0, 27)], cabo('retro', 0))
fija(P[6], C4, cabo('retro', 1), [(max(HUE, pal(14, 'coche') - .35), 1.15, (-1.00, .62, .30), 0, 60), (pal(14, 'ninguna') - .15, .9, (-.48, .72, .62), 0, 50)], cabo('cerrar', 0))
# la pantalla, a través del cristal mojado: va buscando lo que nombra (árboles, líneas, personas)
def enp(x, y, k=.885):                                      # punto de la pantalla (0…1 de ancho y de alto) en el espacio del coche; k = lo que deja ver el marco desde ahí (montar2.SCR)
    x = x * k; q = np.array([(.0574, -.7619, .9639), (-.0968, -.7493, .9606), (-.0877, -.6862, .7797), (.0665, -.6989, .7830)]); return tuple((q[0] * (1 - x) + q[1] * x) * (1 - y) + (q[3] * (1 - x) + q[2] * x) * y)
def alza(ojo, x, f, k, sub=375., tope=.5):                  # adónde mirar para que el canto de abajo de la pantalla (el contador) quede por encima del subtítulo
    a, b = (np.array(enp(x, y, k)) - np.asarray(ojo, float) for y in (0., 1.)); an = math.degrees(math.acos(a @ b / np.linalg.norm(a) / np.linalg.norm(b))); return enp(x, max(tope, 1 - sub / 1920 * f / an), k)
RA, RB = K.ROL_A, K.ROL_B; ARB, LIN, PER = pal(18, 'rboles'), pal(18, 'neas'), pal(18, 'personas'); ea, eb = (lambda x, f, **q: alza(C3A, x, f, .885, **q)), (lambda x, f, **q: alza(C3B, x, f, .95, **q))
fija(P[8], C3A, cabo('cerrar', 1), [(S[16] + .55, .9, SCR, RA * .7, 30), (S[17] - .15, 1.5, ea(.5, 15.), RA, 15.), (ARB - .30, .55, enp(.45, .44), RA, 12.), (LIN - .32, .50, ea(.60, 12.), RA, 12.), (PER - .34, .55, ea(.64, 11.), RA, 11.), (S[19] - .10, 1.9, ea(.62, 9.6), RA, 9.6), (S[20] - .20, .8, ea(.55, 13.), RA, 13.)], cabo('paso', 0))
fija(P[10], C3B, cabo('paso', 1), [(S[22] - .05, 1.2, eb(.58, 12.5), RB, 12.5), (S[23] - .10, .9, eb(.55, 13.5), RB, 13.5), (DOS - .10, .30, eb(.60, 10.4), RB, 10.4), (E[25] + .10, .9, eb(.60, 9.6), RB, 9.6), (VUELTA, max(1.0, ELLA - VUELTA + .20), (-85., -20.), 2, 52), (max(VUELTA + 1.1, ELLA + .35), 1.3, (-86., -19.), 1, 47), (PREG - .42, .62, enp(.5, .56, .95), RB, 14.5), (PREG + .35, 3.4, enp(.5, .56, .95), RB, 12.8)], None)

parp = np.interp(T, [0, .12, .24], [.60, .85, 1.]); parp = np.where(T > CIERRA, np.interp(T, CIERRA + np.array([0, .16, .24, .44]), [1, .42, .50, 0.]), parp); borroso = np.interp(T, [0, .16, CIERRA - .05, CIERRA + .35], [.12, 0., 0., .30])
# enfoque: 0 = lo de dentro (la pantalla), 1 = el cristal mojado y lo que refleja
foco = pista(0., [(VEN - .5, .01, 1.), (S[16] + .75, .55, 0.), (VUELTA + .15, .7, 1.), (PREG - .38, .5, 0.)], suave)
preg = np.clip((T - PREG + .06) / .30, 0, 1); pA = np.clip((T - PREG - .42) / .20, 0, 1); pB = np.clip((T - PREG - .84) / .20, 0, 1); _u = T - PREG - 1.45; _p = (CIERRA - PREG - 1.45) / 4; pbr = np.where((_u >= 0) & (T < CIERRA), np.where((_u % (2 * _p)) < _p, -1., 1.) * np.clip(np.minimum(_u % _p, _p - _u % _p) / .10, 0, 1), 0.)
sube = lambda t0, t1, a=.14, b=.45: np.clip((T - t0) / a, 0, 1) * (1 - np.clip((T - t1) / b, 0, 1))
varb, vlin, vper = sube(ARB - .06, LIN - .10), sube(LIN - .06, PER - .06), sube(PER - .06, FIN + 9); andar = suave((T - PASO - .22) / .80); sacude = lambda a, b: np.clip((T - a) / .04, 0, 1) * (1 - np.clip((T - b) / .16, 0, 1)); glitch = np.maximum(sacude(GLITCH, GLITCH + .50), sacude(DOS - .20, DOS + .12)) * (.55 + .45 * np.abs(ruido(9., 41))); apaga = ((T > GLITCH + .12) & (T < GLITCH + .27)) | ((T > DOS - .11) & (T < DOS))
dos = (T >= DOS).astype(float); nadie = ((T >= GLITCH + .27) & (T < DOS)).astype(float);          # «ya no dibuja a una persona»: por un momento, a nadie
techo = np.clip((T - SALE - .20) / .25, 0, 1) * (1 - np.clip((T - E[16] + .75) / 1.15, 0, 1))          # la luz del techo aguanta mientras miras por el cristal y se apaga sola: solo queda la pantalla

if __name__ == '__main__':
    d = dict(fps=FPS, n=N, T0=T0, fin=FIN, corte=FIN, clic=CLIC, calla=0., S=S, E=E, curvas=_D1['curvas'], pit0=0., rayos=[], giro=0., preg_t=PREG, cierra=CIERRA, sale=SALE, asi=ASI, toca=TOCA, alf=ALF, retro=RETRO, hue=HUE, cierra_p=CIERRA_P, golpe=GOLPE, ven=VEN, paso_t=PASO, venb=VENB, glitch_t=GLITCH, dos_t=DOS, vuelta=VUELTA, ella=ELLA, frena=FRENA, parado=PARADO, ambar0=ambar0, arb=ARB, lin=LIN, gente=PER, planos=P, frases=[dict(text=l['text'], start=round(l['start'] + T0, 3), end=round(l['end'] + T0, 3), words=[dict(w=w['w'], start=round(w['start'] + T0, 3), end=round(w['end'] + T0, 3)) for w in l['words']]) for l in _L],
             **{k: [round(float(x), 5) for x in v] for k, v in dict(guin=guin, cab=cab, fov=fov, alab=alab, portal=portal, plano=plano, s=s, desvio=desvio, rumbo=rumbo, volante=volante, coche_cab=coche_cab, coche_alab=coche_alab, banda=banda, pulso=cero, rojo=cero, verde=verde, radio=uno * 6, aviso=uno * 8, barras=cero, hund=uno, cinta=cinta, parp=parp, borroso=borroso, foco=foco * 0, focof=foco,
                enx=enx, eny=eny, enf=enf, preg=elige, op_a=op_a, op_b=op_b, brillo=brillo, vel=vel * 3.6, amb=amb, fuera=(T < SALE + .12) & (portal < .985), ox=OJO[:, 0], oy=OJO[:, 1], oz=OJO[:, 2], g2=G, c2=C, r2=R, f2=F, preg2=preg, pa=pA, pb=pB, pbr=pbr, varb=varb, vlin=vlin, vper=vper, andar=andar, glitch=glitch, apaga=apaga, dos=dos, nadie=nadie, techo=techo, p_td=PTD).items()})
    os.makedirs(os.path.join(RAIZ, 'out'), exist_ok=True); json.dump(d, open(os.path.join(RAIZ, 'out', 'linea2.json'), 'w'))
    print(f'{FIN:.2f} s, {N} fotogramas · carretera en {int(((T < SALE + .12) & (portal < .985)).sum())}'); print(' · '.join(f"{p['n'] or 'dentro'} {p['a']:.2f}–{min(p['b'], FIN):.2f}" for p in P)); print(f'clic {CLIC:.2f} frena {FRENA:.2f} parado {PARADO:.2f} golpe {GOLPE:.2f} glitch {GLITCH:.2f} dos {DOS:.2f} vuelta {VUELTA:.2f} ella {ELLA:.2f} pregunta {PREG:.2f} cierra {CIERRA:.2f}')
    for k in range(1, len(S)): i = int((S[k] + E[k]) / 2 * FPS); print(f'{k:2d} {S[k]:5.2f}–{E[k]:5.2f}  {"g %6.1f c %6.1f f %5.1f" % ((guin[i], cab[i], fov[i]) if T[i] < SALE else (G[i], C[i], F[i]))}  {_L[k - 1]["text"]}')
