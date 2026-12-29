"""«El silencio está hecho de ruido»: un solo escenario y una sola toma. monta() crea todo; pon(O, t) lo coloca en el segundo t (con las horas de plan.py, las mismas del sonido).
Bucle: el estuche dispara el auricular al final y el vídeo empieza con él en el aire. Con el cuadro vacío (32,3 s) el mundo cambia de sitio sin que se note: por eso hay dos centros, 0 y G0."""
from cosas import *
from plan import *
G0 = -24.; NORMALES = ['punta', 'membrana', 'copa', 'bateria', 'antena', 'placa']; ALTAVOZ = ['copa', 'iman', 'bobina', 'membrana']; DENTRO_TR = ['iman1', 'iman2', 'pines', 'ventana', 'guia', 'micro1', 'micro2']
def Rx(a): return Qn((1, 0, 0), math.radians(a))
def Ry(a): return Qn((0, 1, 0), math.radians(a))
def Rz(a): return Qn((0, 0, 1), math.radians(a))
def cl(x): return min(1., max(0., x))
def herm(a, va, b, vb, T, w): w = cl(w); w2, w3 = w * w, w * w * w; return a * (2 * w3 - 3 * w2 + 1) + va * (T * (w3 - 2 * w2 + w)) + b * (3 * w2 - 2 * w3) + vb * (T * (w3 - w2))
def muelle(u, c=1.5): u = cl(u); return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2                  # llega, se pasa un pelo y vuelve
def junto(A, B): return A[0] + A[1] @ B[0], A[1] @ B[1]                                                   # A ∘ B
def suave(q, r, w): return q.slerp(r, w) if q.dot(r) >= 0 else q.slerp(-r, w)


# ---------- cámara: (segundo, mira x y z, giro, altura, distancia, ángulo, ladeo) ----------
KC = [(0., 0, 0, 15.8, -20, 15, 41, 34, -4), (.75, 0, 0, 26.8, -9, 14, 44, 34, -8), (1.9, 0, 0, 28.3, 5, 17, 46, 34, -4), (2.95, 0, 0, 28.2, 17, 14, 46.5, 34, 4), (3.30, 0, 0, 27.4, 20, 13, 43, 34, 4), (3.72, 0, 0, 26.0, 21, 13, 28, 34, 2), (4.2, 0, 0, 24.7, 15, 16, 22.5, 34, 0), (5.0, 0, 0, 9.6, 2, 29, 33, 36, 0),
      (5.5, 0, 0, 7.6, 0, 31, 36, 36, 0), (6.2, 0, 0, 6.2, -9, 32, 36, 36, 0), (7.0, 0, 0, 6.8, -42, 31, 35, 36, 0), (7.75, 0, 0, 5.8, -57, 32, 36, 36, 0), (8.4, 0, 0, 6.8, -92, 31, 35, 36, 0), (9.05, 0, 0, 6.0, -107, 32, 36, 36, 0), (9.8, 0, 0, 6.8, -134, 31, 35, 36, 0), (10.5, 0, 0, 6.0, -147, 32, 36, 36, 0), (11.15, 0, 0, 6.6, -173, 32, 35.5, 36, 0),
      (11.85, 0, 0, 4.5, -183, 40, 39, 36, 0), (12.45, 0, 0, 1.2, -190, 70, 56, 34, 0), (12.95, 0, .3, .6, -196, 84, 60, 34, 0), (13.55, 0, 2.2, 1.6, -192, 52, 16, 34, 0), (14.4, 0, 2.5, 1.7, -186, 47, 12.5, 34, 0), (15.5, 0, 2.5, 1.7, -175, 44, 11.6, 34, 0), (16.7, 0, 2.4, 1.8, -169, 41, 10.6, 34, 0), (17.9, 0, 2.3, 1.7, -174, 37, 12.6, 34, 0),
      (18.9, 0, 0, 8.2, -184, 11, 31, 36, 0), (20.8, 0, 0, 8.6, -181, 8.5, 32.5, 36, 0), (22.6, 0, 0, 8.6, -178, 8, 32, 36, 0), (24.6, 0, 0, 8.2, -180.5, 8.5, 31.5, 36, 0), (26.9, 0, 0, 8.0, -182, 9, 31, 36, 0), (28.3, 1.9, 1.2, 7.1, -184, 12, 24.5, 36, 0), (29.0, 1.6, .8, 7.7, -183, 10.5, 25, 36, 0), (30.0, .2, 0, 10.4, -180, 6, 28.5, 36, 0), (31.0, 0, 0, 10.8, -178, 4.5, 26.5, 36, 0), (31.9, 0, 0, 9.8, -179, 6.5, 24.5, 36, 0), (32.5, 0, 0, 6.8, -180, 12, 26, 36, 0),
      (33.3, 0, 0, 6.8, -181, 11, 29, 36, 0), (34.2, 0, 0, 8.6, -182, 9, 31, 36, 0), (35.3, -1.5, 0, 8.4, -180, 9.5, 29.5, 36, 0), (36.1, G0, 0, 4.0, -178, 16, 21, 36, 0), (37.2, G0, 0, 3.9, -181, 17, 18.5, 36, 0), (38.7, G0, 0, 3.9, -185, 18, 17.6, 36, 0), (39.7, G0, -2.5, 4.0, -182, 22, 31, 36, 0), (40.8, G0, -3, 4.8, -179, 21, 36, 36, 0), (41.4, G0, -3, 4.6, -179, 20, 35.5, 36, 0), (42.5, G0, -1.8, 3.9, -180, 19, 31.5, 36, 0), (44.2, G0, -1.4, 3.9, -182, 18, 30.5, 36, 0),
      (45.1, G0, 0, 4.5, -188, 26, 34, 36, 0), (46.0, G0, 0, 6.0, -208, 40, 46, 36, 0), (47.0, G0, 0, 7.5, -246, 36, 42, 36, 0), (47.9, G0, 0, 10.5, -284, 22, 32, 36, 0), (48.6, G0, 0, 11.4, -306, 12, 31, 36, 0), (49.5, G0, 0, 11.4, -326, 9, 28, 36, 0), (50.3, G0, 0, 11.6, -344, 12, 27, 36, 0), (51.1, G0 - 3.4, 0, 9.5, -364, 22, 43, 36, 0), (51.9, G0 - 5.1, 0, 7.0, -374, 27, 43, 36, 0), (52.9, G0 - 5.1, 0, 6.0, -382, 25, 41, 36, 0), (53.35, G0 - 4.6, 0, 6.6, -384, 21, 41, 35, 0)]
KC = [(t - DUR, x - G0, y, z, a + 360, *r) for t, x, y, z, a, *r in KC if t > 51] + KC + [(t + DUR, x + G0, y, z, a - 360, *r) for t, x, y, z, a, *r in KC if t < 4]
KC = [(k[0], k[1:]) for k in KC]; _C = {}


def cam(t):
    """(sitio, giro, mira, az, distancia, ángulo)"""
    k = round(t, 5)
    if k not in _C:
        if len(_C) > 400: _C.clear()
        x, y, z, az, el, d, fov, ro = (float(v) for v in pista(t, KC)); s = .0035 * d; x += s * vaiven(t, 1, .21) * .6; z += s * vaiven(t, 2, .19); q = Rz(az) @ Rx(90 - el) @ Rz(ro); T = Ve((x, y, z)); _C[k] = (T + q @ Ve((0, 0, d)), q, T, az, d, fov)
    return _C[k]
def pantalla(t, x, y, d): p, q, *_ = cam(t); return p + q @ Ve((x, y, -d))


# ---------- el auricular entero ----------
ZB = 11.
def cuerpo(t, C):
    """Sitio y giro del auricular (lo que queda montado de él)."""
    if t < 20:
        z = 16.5 + 8.5 * (1 - (1 - cl(t / .8)) ** 2.8) + .22 * math.sin(2.1 * max(0, t - .8)) * cl(t - .8); z = mez(z, ZB + .15 * math.sin(2.4 * t), sm(t, 3.95, 5.1)); k = sm(t, 3.7, 5.0); return C + Ve((0, 0, z)), Rz(mez(-15 + 9 * t, cam(t)[3], k)) @ Rx(30 * k)
    az = cam(t)[3]; k = sm(t, 45.45, 46.0); q = Rz(mez(az, -375, sm(t, 49.6, 51.0))) @ Rx(mez(34, 0, sm(t, 47.6, 48.6))); z = mez(3.1, ZB, k) + .15 * math.sin(2.4 * t) * k
    if t < 46.1: q = suave(Rz(az) @ Rx(180), q, k)                                                          # la carcasa se levanta de la mesa y se da la vuelta
    if t > 50.2: z = mez(z, 15.2, sm(t, 50.25, 51.15)); u = cl((t - 51.25) / .37); z = mez(z, 4.15, u * u * (.35 + .65 * u)); w = cl((t - 53.5) / .5); z = 4.15 + 12.35 * w ** 1.21 if t > 53.5 else z
    return C + Ve((0, 0, z)), q


# ---------- gancho: la torre ----------
def alturas(Z):
    """Cuánto se separa cada pieza para formar la torre, con el mismo hueco entre todas."""
    bpy.context.view_layer.update(); E = {}
    for n in TORRE:
        inv = Z[n].o.matrix_world.inverted(); z = [(inv @ c.matrix_world @ v.co).z for c in Z[n].o.children_recursive if c.type == 'MESH' for v in c.data.vertices if not (n == 'bobina' and c.name.startswith('hilo'))]; E[n] = (min(z), max(z))
    L = sum(b - a for a, b in E.values()); g = (30.4 - L) / (len(TORRE) - 1); z = 0.; Y = {}
    for n in TORRE: a, b = E[n]; Y[n] = z - b - Z[n].P.z; z -= b - a + g + (1.1 if n == 'trasera' else 0)
    return [Y[a] - Y[b] for a, b in zip(TORRE, TORRE[1:])]
def torre(O, t):
    """Lo que se ha separado cada pieza en t."""
    G = O['huecos']; S = [g * muelle((t - TIC[TORRE[i]]) / .21) for i, g in enumerate(G)]; m = sum(S) / 2; R, a = {}, sum(S)
    for i, n in enumerate(TORRE): R[n] = a; a -= S[i] if i < len(S) else 0
    b = R['trasera']; kb = (b - m) * (1 - sm(t, 2.98, 3.50)); return {n: (R[n] - b) * (1 - cl((t - CLAC[n] + .24) / .24) ** 2.8) + kb for n in TORRE}          # todo se mide desde la carcasa trasera: así nadie adelanta a nadie al cerrarse
def pose_torre(O, n, t, B, D):
    """Pieza n en la torre: se separa por su eje, se endereza y la ola de ruido la empuja de lado."""
    z = O['Z'][n]; d = D[n]; b = {'punta': 'casco', 'rejilla': 'casco', 'micro3': 'junta'}.get(n)
    if b: r = d - D[b]; w = sm(r, 1.6, 4.4) if n != 'micro3' else sm(r, .3, 2.); e = z.Q @ Ve((0, 0, 1)); p = (z.P + e * r).lerp(Ve((0, 0, z.P.z + r)), w) + Ve((0, 0, D[b])); q = suave(z.Q, Qn(), w)
    else: p, q = z.P + Ve((0, 0, d)), z.Q
    p, q = junto(B, (p, q)); a = 3.3 * sm(t, 2.12, 2.80) * (1 - sm(t, 2.90, 3.10))
    if a > 1e-4: h = p.z - B[0].z; f = 2 * pi * (h / 15.5 - 2.0 * (t - 2.)); az = cam(t)[3]; s = a * (math.sin(f) + .10 * math.sin(2.7 * f + 1)); p = p + Rz(az) @ Ve((s, 0, 0)); q = Qn(Rz(az) @ Ve((0, 1, 0)), math.atan(a * .405 * math.cos(f)) * .5) @ q
    return p, q


# ---------- el círculo ----------
def sitio(O, n, C, dz=0.):
    z = O['Z'][n]
    if n == 'trasera': return C + Ve((0, 0, z.alto + dz)), Rx(180)
    r = R1 if n in FUERA else R2; a = angulo(n); return C + Ve((r * math.sin(math.radians(a)), -r * math.cos(math.radians(a)), z.alto + dz)), Rz(a) @ z.QM


CARA = dict(punta=(0, .4, 15.5, Rx(-38) @ Ry(14)), altavoz=(0, -.3, 17.5, Rx(-46) @ Ry(16)), bateria=(0, 0, 16, Rx(-34) @ Ry(-14)), antena=(0, 0, 16.5, Rx(-40) @ Ry(12)), placa=(0, 0, 16.5, Rx(-32) @ Ry(-12) @ Rx(180)))
SEPARA = dict(copa=-3.0, iman=-1.15, bobina=.75, membrana=2.7)
def delante(n, t):
    """La pieza se enseña delante de la cámara: quieta en el mundo, girando despacio."""
    g = 'altavoz' if n in ALTAVOZ else 'placa' if n == 'chip' else n; x, y, d, q = CARA[g]; t1 = CAE[n][1]; k = t - t1; p = pantalla(t1 + .12, x, y, d); qc = cam(t1 + .12)[1]; return p + qc @ Ve((.9 * (k - .15), 0, .8 * k)), qc @ q @ Rz(26 * k)
GRUPO = {**{n: .45 for n in ALTAVOZ}, 'placa': -1.86, 'chip': -1.86}                                               # vuelan juntas, como un bloque
def vuela(O, n, t, C):
    """Desmontar: sale por el eje, se enseña y cae en su sitio como atraída por un imán."""
    t0, t1, t2 = CAE[n]; z = O['Z'][n]; cz = GRUPO.get(n); P0 = z.P if cz is None else Ve((0, 0, cz)); of = 0. if cz is None else z.P.z - cz; e = z.Q @ Ve((0, 0, 1)) if n in ('punta', 'rejilla') else Ve((0, 0, -1 if n == 'tapa' else 1)); L, s1 = (3.3, .16) if n != 'trasera' else (0., .02); ta = t0 + s1; H, QF = sitio(O, n, C, 1.7)
    pega = lambda x, u: junto(cuerpo(x, C), (P0 + e * u, z.Q)); suelta = lambda G, x: (G[0] + G[1] @ Ve((0, 0, of + (SEPARA[n] * muelle((x - t1 + .02) / .3, 1.) if n in ALTAVOZ else 0))), G[1])
    if t < ta: return suelta(pega(t, L * ((t - t0) / s1) ** 2), t)
    A = pega(ta, L); va = (A[1] @ z.Q.inverted() @ e) * (2 * L / s1)
    if t1 and t < t1: w = (t - ta) / (t1 - ta); D1 = delante(n, t); v1 = (delante(n, t1 + .02)[0] - delante(n, t1)[0]) / .02; return suelta((herm(A[0], va, D1[0], v1, t1 - ta, w), suave(A[1], D1[1], sm(w, 0, 1))), t)
    cara = lambda x: suelta(delante(n, x), x); ts = (t2 - .47 if n in ALTAVOZ else t2 - (.40 if n == 'chip' else .46)) if t1 else ta
    if t1 and t < ts: return cara(t)
    te = t2 - .10; K = Ve((0, 0, 0))
    if t1: A = cara(ts); va = (A[0] - cara(ts - .02)[0]) / .02
    elif n != 'trasera': r = H - C; K = Ve((r.x, r.y, 0)).normalized() * KICK.get(n, (3., 3.5))[0] + Ve((0, 0, KICK.get(n, (3., 3.5))[1]))
    if t < te:
        w = (t - ts) / (te - ts); q = suave(A[1], QF, sm(w, 0, 1))
        if n == 'trasera': q = Rz(mez(-180, 0, sm(w, 0, 1))) @ Rx(mez(30, 180, sm(w, 0, .95)))
        return herm(A[0], va, H, Ve((0, 0, -7)), te - ts, w) + K * (4 * w * (1 - w)) ** 1.5, q
    w = cl((t - te) / .10); return Ve((H.x, H.y, z.alto + C.z + 1.7 * (1 - w * (.42 + .58 * w)))), QF
KICK = dict(casco=(5.5, 3.), tapa=(4., 7.), tactil=(3., 4.))
AJ = dict(chip=(12., 3.2, .7), antena=(10.5, 3.2, .8), iman1=(10.5, 3.2, .8), bateria=(9., 5., .8), iman=(10.5, 5., .7), bobina=(9., 5., .8), membrana=(10.5, 3.2, .8), junta=(10.5, 5., .7), casco=(10.5, 3.2, .8), rejilla=(12., 6., .6), punta=(12., 6., .6))                                                                                                             # recorrido propio de una pieza al volver: (altura a la que se pone encima, arco, cuándo acaba de girar); lo calcula busca.py
def vuelve(O, n, t, C):
    """Montar: sube de la mesa, se pone encima del auricular y entra por el eje."""
    t0, t2 = VUELVE[n]; z = O['Z'][n]; B = cuerpo(t, C); e = z.Q @ Ve((0, 0, 1)) if n in ('punta', 'rejilla') else Ve((0, 0, -1 if n == 'tapa' else 1)); TS = .22 if n != 'tapa' else .16; te = t2 - TS; U, ar, gi = AJ.get(n, (9. if n != 'tapa' else 5., 3.2, .86)); S = sitio(O, n, C)
    if t >= t2: return junto(B, (z.P, z.Q))
    if t < te:                                              # primero sube, luego se acerca: así pasa por encima del borde
        w = (t - t0) / (te - t0); D1 = junto(B, (z.P + e * U, z.Q)); q = suave(S[1], D1[1], sm(w, .05, gi)); l = sm(w, .10, .90)
        if n == 'tapa': return herm(S[0], Ve((0, 0, 8)), D1[0], (B[1] @ e) * -20, te - t0, w), q
        p = S[0].lerp(D1[0], l); p.z = S[0].z + (D1[0].z - S[0].z) * (1 - (1 - w) ** 2.4) + ar * (4 * w * (1 - w)) ** 1.5; return p, q
    w = (t - te) / TS; return junto(B, (z.P + e * (U * (1 - (w ** 1.25 if n != 'tapa' else w * (.55 + .45 * w)))), z.Q))


# ---------- escena ----------
class Cosa:
    """Un objeto con todo lo que cuelga de él: se coloca y se esconde de una vez."""
    def __init__(s, o): s.o = o; s.L = [c for c in (o, *o.children_recursive) if c.type in ('MESH', 'CURVE')]; s.v = None
    def ver(s, v):
        v = bool(v)
        if v != s.v:
            for c in s.L: c.hide_render = not v
            s.v = v
        return v
    def pon(s, p, q=None, e=None):
        s.o.location = p
        if q is not None: s.o.rotation_quaternion = q
        if e is not None: s.o.scale = (e, e, e) if isinstance(e, (int, float)) else e
def valor(m, n, x): m.node_tree.nodes[n].outputs[0].default_value = float(x)
HOY = [(3.02 * math.cos(math.radians(-90 + (i - 2) * 11.5)), 3.02 * math.sin(math.radians(-90 + (i - 2) * 11.5)) * .985, -2.72) for i in range(5)]; NOY = [Ve((.52 * math.cos(math.radians(-90 + (i - 2) * 11.5)), .52 * math.sin(math.radians(-90 + (i - 2) * 11.5)), -.855)).normalized() for i in range(5)]
XM, XC, XS, XT = 7.4, 2.5, -3.0, -8.15; YT = -2.5                                                             # en la mesa: micrófono, chip, altavoz y «tú»
SITIOS = {2: (0, 0), 0: (-7.3, 5.4), 1: (7.3, 5.4), 3: (-4.3, 12.4), 4: (4.3, 12.4)}; NA, RA, ZA = 36, 3.45, 3.3


def monta():
    Z, M = construye(); M['cuero'] = liso('cuero', (.020, .021, .025), .46, grano=.25, esc=22.); w, mesa = liso_oscuro(); g, L = luces(); O = dict(Z=Z, M=M, w=w, mesa=D.materials['mesa'], **{'luz h': [o for o in D.objects if o.name.startswith('luz hueco')]}, luces=g, cam=camara(), niebla=(5, 90), huecos=alturas(Z)); K = O['K'] = {n: Cosa(z.o) for n, z in Z.items()}
    D_ = O['D'] = vacio('set d'); D_.rotation_euler = (0, 0, pi); G = O['G'] = vacio('set g', (G0, 0, 0)); G.rotation_euler = (0, 0, pi)
    a, c = media('ac', M['cromo'], 1.), media('co', liso('cobre bola', (.98, .30, .085), .24, .62, Coat_Weight=1., Coat_Roughness=.06), 1.)
    for o in (a, c): o.hide_render = True
    O['ac'] = [Cosa(copia(a, f'ac{i}')) for i in range(ANILLO)]; O['co'] = [Cosa(copia(c, f'co{i}')) for i in range(ANILLO)]
    for q in O['co'] + O['ac']: q.o.rotation_mode = 'QUATERNION'
    v = tubo('hilo v', [(0, 0, 0), (0, 0, 1)], .024, liso('acero hilo', (.20, .23, .28), .42, 1.), None, 3); v.hide_render = True; O['hilos'] = [Cosa(copia(v, f'hilo v{i}', D_)) for i in range(VAR)]
    O['P'] = {i: Cosa(persona(i, G if i < 5 else D_)[0]) for i in range(6)}; O['voz'] = {}
    for i in range(5):
        b = media(f'cu{i}', D.materials['persona%d' % i], 1.); b.hide_render = True; e = vacio(f'voz{i}', (*SITIOS[i], 0), G); O['voz'][i] = [Cosa(copia(b, f'cu{i}_{j}', e)) for j in range(ANILLO if i == 2 else NA)]
    O['avion'] = Cosa(avion(M, D_)); t, r = turbina(M, D_); O['turbina'], O['rotor'] = Cosa(t), r; O['cascos'] = Cosa(cascos(M)); q, R_ = contador(M, D_); O['contador'], O['ruedas'] = Cosa(q), R_; O['alfiler'] = Cosa(alfiler(M, D_)); e, tp = estuche(M); O['tapa e'] = tp; O['estuche'] = Cosa(e)
    o = vacio('otro', padre=e); o.rotation_mode = 'QUATERNION'                                                     # el compañero, dentro de su hueco
    for n in ('casco', 'trasera', 'punta', 'tapa', 'rejilla'):
        for k in Z[n].o.children:
            if k.type == 'MESH' and k.name.split('.')[0] not in ('marca',): x = copia(k, 'otro ' + k.name, o); x.matrix_local = Ma.LocRotScale(Z[n].P, Z[n].Q, None) @ k.matrix_local; O['estuche'].L.append(x)
    o.location = (-5.1, 0, 4.15); o.scale = (-1, 1, 1)
    for m_ in D.materials: pass
    n = Nodos('nacar otro'); O['pista'] = Cosa(cinta('traza', [(x, 0) for x in np.linspace(0, -1, 3)], .10, .02, M['cobre'], D_)); O['pista'].o.location = (XM, YT, .004); O['luz p'] = Cosa(gira('luz p', [(.17 * math.sin(a_), -.17 * math.cos(a_)) for a_ in np.linspace(0, pi, 14)], brillo('pulso', (1., .58, .18), 3.2), D_, 20))
    s = gira('gota', [(.112 * math.sin(a_), -.112 * math.cos(a_)) for a_ in np.linspace(0, pi, 14)], M['cromo'], None, 24); s.hide_render = True; O['gotas'] = [Cosa(copia(s, f'gota{i}')) for i in range(len(GOTAS))]; bpy.context.view_layer.update(); return O


# las bolitas de sonido que entran por los agujeritos: (segundo en que entra, agujero)
GOTAS = [(13.63 + .115 * i, i) for i in range(5)] + [(14.62 + .10 * i, 4 - i) for i in range(5)] + [(15.40 + .125 * i, (0, 2, 4, 1, 3)[i % 5]) for i in range(23)]
def onda(x, t):
    """La ola de ruido en la varilla x: llega de la derecha y pasa a cámara lenta."""
    k = t - llega_ola(x)
    return 0. if k <= 0 else AMP * cl(k / .8) ** .7 * math.sin(2 * pi * k * (19.8 / 7.4) / 7.3)
_R = np.random.default_rng(11); _AH = _R.uniform(.15, 1., (6, 5, 600)); _PH = np.cumsum(_R.uniform(-1.4, 1.4, (6, 5, 600)), 2); HAR = (2, 3, 4, 6)
def habla(i, th, t, vel=6.5):
    """Voz de la persona i alrededor de su anillo: cambia de forma seis veces por segundo, como al hablar. De 0 a 1."""
    x = t * vel + 100; k = int(x); u = x - k; u = u * u * (3 - 2 * u); v = sum((_AH[i, h, k] * (1 - u) + _AH[i, h, k + 1] * u) * np.sin(n * th + _PH[i, h, k] * (1 - u) + _PH[i, h, k + 1] * u) / n ** .35 for h, n in enumerate(HAR)); return np.clip(.5 + .36 * v, .02, 1.)
def bolita(q, p, e, arriba=True, giro_=None):
    """Media bolita en p con tamaño e; arriba=False: panza abajo."""
    if q.ver(e > .004): q.pon(p, (Qn() if arriba else BOCA) if giro_ is None else giro_, e)
BOCA = Rx(180); D2 = lambda x, y, z: Ve((-x, -y, z))                                                                # del escenario de la ola al mundo


def pon(O, t0_):
    t = t0_ % DUR; C = Ve((0, 0, 0)) if t0_ < 32.4 else Ve((G0, 0, 0)); Z, K, M = O['Z'], O['K'], O['M']; p, q, T, az, d, fov = cam(t0_); c = O['cam']; c.rotation_mode = 'QUATERNION'; c.location, c.rotation_quaternion = p, q; cd = c.data; cd.lens = 18 / math.tan(math.radians(fov) / 2); cd.dof.focus_distance = max(2., (enfoque(O, t0_, C) - p).dot(q @ Ve((0, 0, -1)))); cd.dof.aperture_fstop = pista(t, FS)
    g = O['luces']; g.location = (T.x, T.y, 0); g.rotation_euler = (0, 0, math.radians(az)); O['w'].node_tree.nodes['G'].inputs['Rotation'].default_value = (0, 0, -math.radians(az)); V = {k: False for k in K}
    def pieza(n, P, e=1.): V[n] = True; K[n].pon(P[0], P[1], e)
    # ---------- el auricular ----------
    if t < 13.75 or t >= 45.0:
        B = cuerpo(t, C) if t < 12.6 or t >= 45.4 else None
        if t < 4.0:
            Dn = torre(O, t); Pt = pose_torre(O, 'trasera', t, B, Dn); [pieza(n, pose_torre(O, n, t, B, Dn)) for n in TORRE if n != 'trasera']; pieza('trasera', Pt); [pieza(n, junto(Pt, (Z[n].P, Z[n].Q))) for n in ('micro1', 'micro2')]
        elif t < 14.:
            hunde = {n: -7 * cl((t - 13.02 - .012 * i) / .42) ** 1.7 for i, n in enumerate(FUERA + DENTRO)}
            for n in CAE:
                t0, _, t2 = CAE[n]; P = junto(B, (Z[n].P, Z[n].Q)) if t < t0 else vuela(O, n, t, C) if t < t2 else sitio(O, n, C, hunde.get(n, 0.) if t > 13 else 0.)
                if t2 <= t or P[0].z > -6: pieza(n, P)
                if n == 'trasera': Pt = P
                if t > 13.55 and n != 'trasera': V[n] = False
            [pieza(n, junto(Pt, (Z[n].P, Z[n].Q))) for n in ('micro1', 'micro2')]
        else:
            for n in FUERA + DENTRO:
                t0, t2 = VUELVE[n]; b = BROTA[n]
                if t < b: continue
                pieza(n, sitio(O, n, C, -5.5 * (1 - muelle((t - b) / .30, 1.1))) if t < t0 else vuelve(O, n, t, C))
            tb = 45.15
            if t >= tb: Pt = sitio(O, 'trasera', C, -5.5 * (1 - muelle((t - tb) / .30, 1.))) if t < 45.45 else junto(B, (Ve((0, 0, 0)), Qn())); Pt = (Pt[0], Rz(az) @ Rx(180)) if t < 45.45 else Pt; pieza('trasera', Pt); [pieza(n, junto(Pt, (Z[n].P, Z[n].Q))) for n in ('micro1', 'micro2')]
    # ---------- los agujeritos: son oídos ----------
    if 13.75 <= t < 18.75:
        P = sitio(O, 'trasera', C); pieza('trasera', P); [pieza(n, junto(P, (Z[n].P, Z[n].Q))) for n in ('micro1', 'micro2')]; V['trasera'] = t < 18.4
    valor(O['mesa'], 'S', (1 - sm(t, 17.88, 18.30) * (1 - sm(t, 18.6, 19.0))) * (1 - sm(t, .01, .12) * (1 - sm(t, .7, 1.2)) if t < 50.35 else sm(t, 50.85, 51.30))); suelo = 0.; valor(M['rayos'], 'X', sm(t, 15.55, 16.1) if t < 20 else 0.); valor(M['rayos'], 'Y', sm(t, 17.92, 18.36) if t < 20 else 0.); lz = [0.] * 5; mi = [0., 0.]
    for i, (te, h) in enumerate(GOTAS):
        G_ = O['gotas'][i]; u = (t - te + .62) / .62
        if not G_.ver(0 < u < 1.22 and 13 < t < 18.4):
            if t >= te and t < 19: lz[h] = max(lz[h], math.exp(-(t - te) / .13)); mi[h % 2] = max(mi[h % 2], math.exp(-(t - te - .08) / .16) if t > te + .08 else 0)
            continue
        a_ = Ve((HOY[h][0], -HOY[h][1], -HOY[h][2] + .03)); n_ = Ve((NOY[h].x, -NOY[h].y, -NOY[h].z)); S = a_ + Ve((-3.6 + (h - 2) * -.5, 3.4, 5.6)); w = cl(u); p1 = a_ + n_ * 2.6
        P = S * (1 - w) ** 2 + p1 * (2 * w * (1 - w)) + a_ * w * w if u < 1 else a_ - n_ * (1.5 * (u - 1) / .22); G_.pon(P, None, 1. if u < 1.12 else max(.01, 1 - (u - 1.12) / .10))
        if t >= te: lz[h] = max(lz[h], math.exp(-(t - te) / .13)); mi[h % 2] = max(mi[h % 2], math.exp(-(t - te - .08) / .16) if t > te + .08 else 0)
    [fuerza(D.materials['hueco%d' % i], 2.4 * lz[i] + (.5 * sm(t, 13.3, 13.7) if 13 < t < 19 else 0)) for i in range(5)]
    # ---------- la ola de ruido ----------
    ola = 18.4 < t < 32.4; F1 = 33.2 < t < 36.4; H_ = 47.9 < t < 50.3
    if ola or F1:
        for i, h in enumerate(O['hilos']):
            if ola: b = 18.50 + .0135 * (VAR - 1 - i); u = sm(t, b, b + .30); v = sm(t, NADA[i] - .02, NADA[i] + .13); z0, z1 = MEDIO * v, mez(15.3 * u, MEDIO, v)
            else: b = 33.34 + .010 * i; u = sm(t, b, b + .28); z0, z1 = 0., 9.6 * u
            if h.ver(z1 - z0 > .02): h.pon((XV[i], 0, z0), None, (1, 1, z1 - z0))
    else: [h.ver(False) for h in O['hilos']]
    for i in range(ANILLO):
        A, B_ = O['ac'][i], O['co'][i]; x = XV[i] if i < VAR else 0
        if ola and i < VAR:
            b = 18.62 + .0135 * (VAR - 1 - i); e = RB * muelle((t - b) / .16) * (1 - cl((t - NADA[i]) / .10)); a = onda(x, t); gp = 0.
            for tb in (28.12, 28.50, 28.86): gp += .62 * math.exp(-((abs(x - XS) - 13 * (t - tb)) ** 2) / 2.2) if t > tb else 0.       # el altavoz empuja la ola de cobre
            w = cl((t - 29.55) / (JUNTA[i] - 29.55)); k = 1 - .30 * w * w - .70 * w ** 7; bolita(A, D2(x, 0, MEDIO + k * (SEP + a)), e); tc = COPIA[i]; u = (t - tc + .40) / .40; f = D2(x, 0, MEDIO - k * (SEP + onda(x, max(t, tc)) - gp * .8))
            if u <= 0: B_.ver(False)
            elif u < 1: s = D2(XC, YT - .5, 3.6); bolita(B_, s * (1 - u) ** 2 + (s * .35 + f * .65 + Ve((0, 2.2, 1.2))) * (2 * u * (1 - u)) + f * u * u, RB * cl(u * 4) * (1 if u < .8 else 1 + .35 * math.sin(pi * (u - .8) / .2)), False, Rz(0) @ Rx(180 + 360 * (1 - u)))
            else: bolita(B_, f, e if t > NADA[i] else RB * (1 + .30 * math.exp(-(t - tc) / .05)), False)
        elif F1 and i < VAR:
            b = 33.46 + .010 * i; e = RB * muelle((t - b) / .16); a = 1.45 * math.sin(2 * pi * (x / 9.6 + .52 * (t - 33.4))); j = 34.74 + .46 * (1 - i / (VAR - 1)); w = cl((t - 34.25) / (j - 34.25)); k = 1 - .925 * (.25 * w * w + .75 * w ** 6); bolita(A, D2(x, 0, 5.3 + k * (1.9 + a)), e); bolita(B_, D2(x, 0, 5.3 - k * (1.9 + a)), e, False)
        elif 35.3 < t < 39.6:                                # la voz de una persona: el cobre siempre llega tarde
            A.ver(False); th = 2 * pi * i / ANILLO; u = 1.9 * float(habla(2, th, t)) + .12; s = 1.9 * float(habla(2, th, t - .16)) + .12; k = 1.; 
            for ti in (37.46, 37.90, 38.34): k = min(k, 1 - .86 * math.exp(-((t - ti) / .10) ** 2))
            z = 3.4 - max(s * k, .02); f = cl((t - 39.02 - .006 * i) / .32); bolita(B_, C + D2(3.7 * math.cos(th), 3.7 * math.sin(th), z - (z + 1) * f * f), .27, False)
        elif H_:
            th = 2 * pi * i / ANILLO; b = 47.98 + .009 * i; u = muelle((t - b) / .34, 1.2); j = CIERRA_ANILLO[i]; w = cl((t - 48.55) / (j - 48.55)); k = 1 - .35 * w * w - .65 * w ** 6; a = 1.25 * math.sin(4 * th - 4.2 * (t - 48)); fin = 49.56 + .009 * i; e = .38 * cl(u) * (1 - cl((t - fin) / .09)); r = mez(15, 7.3, u); P = C + Ve((r * math.cos(th), r * math.sin(th), 11.4)); dz = k * (1.75 + a); bolita(A, P + Ve((0, 0, dz)), e); bolita(B_, P - Ve((0, 0, dz)), e, False)
        else: A.ver(False); B_.ver(False)
    # ---------- lo que hay en la mesa mientras pasa la ola ----------
    baja = lambda i: -7.5 * sm(t, 31.28 + .10 * i, 31.85 + .10 * i); sube = lambda b, h=6.: -h * (1 - muelle((t - b) / .42, 1.)); QS = Rz(180)
    if 18.0 <= t < 32.4:
        u = sm(t, 18.38, 19.06); P = junto(sitio(O, 'trasera', C), (Z['micro1'].P, Z['micro1'].Q)); y = sm(t, 19.9, 20.05) * (1 - sm(t, 26.5, 27)); m = max(0., onda(XM, t) / AMP) * y; pieza('micro1', (P[0].lerp(D2(XM, YT, 1.15), u) + Ve((0, 0, 3.0 * math.sin(pi * u) + baja(0))), suave(P[1], QS @ Rx(42), u)), mez(1, 2.7, u) * (1 + .05 * m)); mi[0] = max(mi[0], .15 * y + 1.1 * m + 2.2 * math.exp(-((t - 21.05) / .16) ** 2))
        if t < 18.85: pieza('micro2', (junto(sitio(O, 'trasera', C), (Z['micro2'].P, Z['micro2'].Q))[0] - Ve((0, 0, 7 * sm(t, 18.38, 18.85))), Z['micro2'].Q @ Rx(0)))
    fuerza(D.materials['mic luz0'], 3. * mi[0]); fuerza(D.materials['mic luz1'], 3. * mi[1]); act = 0.
    if ola and t > 18.6:
        act = sm(t, 22.95, 23.2) * (1 - sm(t, 26.7, 27.1)); pulso = sum(math.exp(-((t - tc + .40) / .035) ** 2) for tc in COPIA); pieza('chip', (D2(XC, YT, 3.1 + sube(18.80, 7.) + baja(1) + .12 * math.sin(3 * t)), QS @ Rx(236)), 2.0 * (1 + .03 * min(1, pulso)))
        me = sum(.27 * (1 - math.cos(2 * pi * 5.5 * (t - tb))) * math.exp(-(t - tb) / .13) for tb in (28.12, 28.50, 28.86) if t > tb); b = D2(XS, YT, 1.95 + sube(18.90) + baja(2)); qa = QS @ Rx(40); s = 1.02
        for n in ALTAVOZ: pieza(n, (b + qa @ Ve((0, 0, (Z[n].P.z - .45 + (me if n in ('membrana', 'bobina') else 0)) * s)), qa), s)
    e = D.materials['dado'].node_tree.nodes['E']; e.inputs[1].default_value = float(.9 * act * (1 + .8 * math.sin(40 * t) * 0) + (.5 * math.exp(-((t - 11.35) / .2) ** 2)))
    A = O['P'][5]
    if A.ver(ola and t > 18.7): h = math.exp(-((t - 22.28) / .12) ** 2); A.pon((XT, YT + .9, sube(19.0) + baja(3) + .55 * h), Rz(0) @ Ry(5 * h), .80)
    A = O['pista']
    if A.ver(ola and t > 18.8): A.pon((XM - 1.2, YT, .004 + min(0, baja(1))), None, (max(.01, (XM - XT - 2.6) * sm(t, 18.85, 19.6)), 1, 1))
    A = O['luz p']
    if A.ver(21.2 < t < 23.0 or 26.75 < t < 27.95): x = mez(XM - 1.3, XC + 1.6, sm(t, 21.3, 22.9)) if t < 25 else mez(XC - 1.6, XS + 2.9, sm(t, 26.85, 27.85)); A.pon((x, YT, .22), None, 1 + .25 * math.sin(20 * t))
    A = O['avion']
    if A.ver(18.6 < t < 32.3):                                # entra por la derecha, enorme, y se queda arriba; cuando las olas se juntan, se va en silencio
        x, y, z, al = pista(t, [(18.6, (20, -17, 9.5, -30)), (19.15, (6.4, -10.5, 13.0, -20)), (19.9, (3.2, -6.2, 15.7, -6)), (22, (2.5, -5.4, 16.3, 2)), (25, (2.0, -5.2, 16.3, -2)), (27.0, (1.7, -5.2, 15.5, 0)), (27.6, (1.7, -5.2, 14.9, 0)), (28.2, (1.7, -4.8, 18.6, 3)), (29.15, (1.4, -4.8, 18.6, 0)), (29.72, (.9, -5.2, 15.4, -2)), (30.7, (.1, -5.2, 15.4, 0)), (31.2, (-2.4, -5.2, 15.5, 6)), (32.3, (-30, -4, 15.8, 14))]); A.pon((x, y, z + .14 * math.sin(1.7 * t)), Rx(al + 2 * math.sin(1.3 * t)) @ Ry(-.35 * al + 1.5 * math.sin(1.1 * t)), .82)
    A = O['contador']
    if A.ver(22.9 < t < 27.7):
        A.pon((0, -9.6, 1.70 - 4.5 * (1 - muelle((t - 22.95) / .40, 1.)) - 5 * sm(t, 27.0, 27.6)), Rx(-16), .80); v = 50 * cl((t - 23.70) / 2.85); X = v
        for i, r in enumerate(O['ruedas']): r.rotation_euler = (math.radians(-36 * X), 0, 0); u = X / 10; X = math.floor(u) + cl((u % 1 - .9) / .1)
    A = O['alfiler']
    if A.ver(32.42 < t < 34.0):
        u = cl((t - 32.42) / .44); z = 24 * (1 - u * u); L_ = [(32.86, 33.10, 1.9), (33.10, 33.24, .55), (33.24, 33.32, .16)]; z += sum(4 * h * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) for a, b, h in L_ if a < t < b); k = 90 * sm(t, 32.86, 33.34) - 3.2 * sm(t, 33.2, 33.34); A.pon((-1.6 + 1.1 * sm(t, 32.86, 33.34), YT, z + .02 - 3 * sm(t, 33.5, 33.95)), Rz(30 * sm(t, 32.86, 33.4)) @ Ry(k + 4), 1.25)
    A = O['turbina']
    if A.ver(33.2 < t < 36.3): A.pon((0, 6.5, 13.6 + sube(33.32, 19.) + .15 * math.sin(2 * t)), Rz(-16 + 9 * (t - 33.3)) @ Rx(-6), 1.32); O['rotor'].rotation_euler = (0, 0, -math.radians(115) * (t - 33))
    # ---------- las voces ----------
    for i in range(5):
        A = O['P'][i]; k = [0, 1, 3, 4].index(i) if i != 2 else -1; b = 35.2 if i == 2 else GENTE[k]; fin = sm(t, 44.78 + .02 * (k + 1), 45.10 + .02 * (k + 1)); calla = CALLA[k] if i != 2 else 99; v = b < t < 45.2; x, y = SITIOS[i]
        if A.ver(v): z = -8 * fin + (0 if i == 2 else -7.5 * (1 - muelle((t - b) / .30, 1.2))); vv = float(habla(i, 0., t)) if t < calla else .4; A.pon((x, y, z), Ry(3.5 * math.sin(2.3 * t + i) * (t < calla)) @ Rx(2.5 * (vv - .5) * (t < calla)), 1.); valor(D.materials['persona%d' % i], 'X', .82 * sm(t, calla - .02, calla + .25))
        L_ = O['voz'][i]; n = len(L_); th = 2 * pi * np.arange(n) / n; r = 3.7 if i == 2 else RA; ok = v and t > b + (0 if i == 2 else .10)
        if ok:
            H = 1.9 * habla(i, th, t) + .12 if i == 2 else 1.75 * habla(i, th, t) - .55; z0 = (3.4 if t < 39 else mez(3.4, 2.7, sm(t, 39.1, 39.6))) if i == 2 else ZA; ent = 1 if i == 2 else muelle((t - b - .10) / .28, 1.1); f = cl((t - calla + .17) / .17); zz = (z0 + H - (.0 if i == 2 else 0)) * ent; zz = zz * (1 - f * f) - (9. if i == 2 else 1.6) * fin
            for j, q_ in enumerate(L_): q_.ver(True); q_.pon((r * math.cos(th[j]), r * math.sin(th[j]), float(zz[j])), None, .27 if i == 2 else .25)
        else: [q_.ver(False) for q_ in L_]
    A = O['cascos']
    if A.ver(39.95 < t < 41.95):
        y = mez(13., -.5, muelle((t - 40.0) / .85, .7)); w = cl((t - 41.2) / .60); dd = mez(17.8, -3.5, w * w * (1.6 - .6 * w)); A.pon(p + q @ Ve((0, y * (1 - .3 * w), -dd)), q @ Rx(-90) @ Rz(mez(34, 0, sm(t, 40.0, 41.2))), 1.)
    # ---------- el estuche ----------
    A = O['estuche']
    if A.ver(t > 50.35 or t < .7):
        z = mez(-24, 0, sm(t, 50.42, 51.15)) - 22 * (1 - sm(t, 50.35, 50.75)) if t > 50 else -26 * max(0., t / .46) ** 1.6; suelo = z; A.pon(C + Ve((-5.1, 0, z)), Qn(), 1.); a = -108.
        if t > 52: u = cl((t - 52.42) / .60); a = -108 * (1 - u * u * (.35 + .65 * u)); a = -108 * muelle((t - 53.36) / .26, 1.) if t > 53.36 else a
        O['tapa e'].rotation_quaternion = Rx(a); fuerza(D.materials['luz estuche'], 3. * (sm(t, 53.02, 53.06) * (.55 + .45 * math.cos((t - 53.06) * 18)) if t > 52.9 else math.exp(-t / .3) if t < 1 else 0) + .02)
    D.objects['mesa'].location.z = suelo                       # el suelo (que no se ve) baja y sube con el estuche: así nunca lo corta
    for n in K: K[n].ver(V[n])
    for o in O['luz h']: o.hide_render = not V['trasera'] or 15.85 < t < 45                       # con la carcasa de cristal, los discos de luz taparían los micrófonos


FS = [(0, .55), (3.4, .5), (4.2, .30), (5.4, .42), (12.3, .42), (12.9, .8), (13.6, .26), (17.8, .26), (18.9, .75), (27, .75), (28.3, .40), (30, .55), (33, .6), (35.2, .6), (36.2, .34), (39, .34), (40.5, .5), (42.4, .30), (45, .3), (46, .6), (48.6, .5), (50.5, .5), (54, .55)]          # diafragma: 1 unidad = 10 cm


def enfoque(O, t, C):
    """Punto nítido: la pieza que se enseña o cae; si no, lo que mira la cámara."""
    T = cam(t)[2]
    if 4.9 < t < 12.2:
        L = [(4.95, cuerpo(4.95, C)[0])]
        for n in NORMALES:
            if n == 'membrana': L += [(7.05, delante('iman', 7.05)[0]), (7.8, C + (sitio(O, 'membrana', C)[0] + sitio(O, 'copa', C)[0]) / 2)]
            elif n != 'copa': t0, t1, t2 = CAE[n]; L += [(t1 + .1, delante(n, t1 + .1)[0]), (t2 + .05, sitio(O, n, C)[0])]
        L.sort(key=lambda k: k[0]); return Ve(pista(t, [(k, tuple(v)) for k, v in L if True] + [(12.4, tuple(C))]))
    if 12.2 <= t < 13.4: return C.lerp(C + Ve((0, 2.7, 2.6)), sm(t, 13., 13.4))
    if 13.4 <= t < 18.9: return (C + Ve((0, 2.75, 2.7))).lerp(T, sm(t, 18.1, 18.8))
    if 27.6 < t < 29.6: return T.lerp(D2(XS, YT, 2.4), sm(t, 27.7, 28.1) * (1 - sm(t, 29.0, 29.5)))
    if 41.3 < t < 45.2: return T.lerp(C + Ve((0, 0, 4.5)), sm(t, 41.7, 42.3) * (1 - sm(t, 44.8, 45.2)))
    return T
ESC = {k: (monta, pon) for k in TOMAS}
