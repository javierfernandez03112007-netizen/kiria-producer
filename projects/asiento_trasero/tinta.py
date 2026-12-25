"""«Asiento trasero» · acabado de dibujo para Lucía: con la luz del coche ya puesta sobre ella (blender/lucia.py), sombras planas de anime, líneas de tinta con grosor vivo
(silueta, pliegues, dedos) y el pelo en mechones negros con brillos cortados. Todo sale de su propia geometría: no hay nada pintado encima de la imagen final."""
import json, os
import cv2
import numpy as np
LUM = np.array([.25, .60, .15], np.float32)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
LUCES = ('pantalla', 'cuadro', 'fuera', 'cielo', 'piloto')


class Dibujo:
    """Un estado calculado de Lucía: sus luces, y lo que hace falta para la tinta (se calcula una vez)."""
    def __init__(s, d, fina=1.):
        if os.path.exists(os.path.join(d, 'dibujo.npz')): return s.abrir(d)
        l = lambda n: np.load(os.path.join(d, n + '.npy')).astype(np.float32); s.c = json.load(open(os.path.join(d, 'cam.json'))); s.G = {g: l(g) for g in LUCES if os.path.exists(os.path.join(d, g + '.npy'))}; s.a = np.clip(l('alfa'), 0, 1); s.h, s.w = s.a.shape
        b = s.c.get('borde') or (0, 1, 0, 1); s.W, s.H = s.c['W'], s.c['H']; s.x0, s.y1 = int(b[0] * s.W), s.H - int(b[3] * s.H); s.d = d; a = np.maximum(s.a, 1e-3)[..., None]
        q = l('m_quien') / a[..., 0]; s.a = s.a * ss(.06, .16, q); s.alb = np.clip(l('albedo') / a, 0, 1); s.pelo = ss(.60, .70, q); s.tela = ss(.34, .42, q) * (1 - s.pelo); s.piel = (1 - s.pelo) * (1 - s.tela); e = s.W / 1500 * fina
        # ---- tinta
        n = l('normal') / a; z = l('m_prof'); z = np.where(z > 50, 0, z); zz = np.where(s.a > .5, z, np.nan); zz = np.nan_to_num(zz, nan=9.); duro = 1 - s.pelo; g = lambda x, k: cv2.GaussianBlur(x, (0, 0), k)
        def salto(x, r):                                    # diferencia máxima con los vecinos a distancia r
            m = 0
            for dx, dy in ((1, 0), (0, 1), (.7, .7), (.7, -.7)): A = np.float32([[1, 0, dx * r], [0, 1, dy * r]]); B = np.float32([[1, 0, -dx * r], [0, 1, -dy * r]]); f = lambda M_: cv2.warpAffine(x, M_, (s.w, s.h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); v = np.abs(f(A) - f(B)); m = np.maximum(m, v if v.ndim == 2 else v.sum(2))
            return m
        sil = ss(.012, .030, salto(np.minimum(zz, 3.), 1.3 * e) / np.clip(zz, .3, 3)); piel_tela = ss(.30, .60, salto(np.where(s.a > .4, s.tela, 0), 1.0 * e)) * (1 - ss(.2, .5, g(s.pelo, 1.2 * e)))
        ns = np.dstack([g(n[..., i] * duro, 1.0 * e) for i in range(3)]) / np.maximum(g(duro, 1.0 * e), .15)[..., None]; pli = ss(.34, .78, salto(ns, 1.6 * e)) * duro
        s.linea = np.clip(np.maximum(np.maximum(sil * (.35 + .65 * duro), piel_tela), pli * .85), 0, 1); s.linea = np.clip(g(s.linea, .55 * e) * 1.15, 0, 1) * s.a; s.e = e; s.n = n
        rug = g(s.pelo, .1); s.rug = rug
    def sitio(s, v): e = v.W / s.W; return s.x0 * e, s.y1 * e, e          # dónde cae en la vista entera
    def guardar(s):
        """Todo lo que necesita pintar(), en 8 bits (la luz, con raíz cuadrada): de 60 MB a menos de 10; borra lo calculado."""
        P = lambda x: cv2.imencode('.png', (np.clip(x, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 4])[1]; o = {k: P(getattr(s, k)) for k in ('a', 'alb', 'pelo', 'tela', 'linea')}; mx = {}
        for g, v in s.G.items(): mx[g] = float(max(np.percentile(v, 99.97) * 1.05, 1e-7)); o['G_' + g] = P(np.sqrt(np.clip(v / mx[g], 0, 1)))
        np.savez(os.path.join(s.d, 'tmp.npz'), datos=json.dumps(dict(mx=mx, e=s.e)), **o); os.replace(os.path.join(s.d, 'tmp.npz'), os.path.join(s.d, 'dibujo.npz'))
        for n in os.listdir(s.d):
            if n.endswith('.npy'): os.remove(os.path.join(s.d, n))
    def abrir(s, d):
        s.c = json.load(open(os.path.join(d, 'cam.json'))); Z = np.load(os.path.join(d, 'dibujo.npz')); q = json.loads(str(Z['datos'])); I = lambda k: cv2.imdecode(Z[k], cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; s.d = d; s.e = q['e']
        for k in ('a', 'alb', 'pelo', 'tela', 'linea'): setattr(s, k, I(k))
        s.G = {g: I('G_' + g) ** 2 * m for g, m in q['mx'].items()}; s.coronilla(); s.h, s.w = s.a.shape; b = s.c.get('borde') or (0, 1, 0, 1); s.W, s.H = s.c['W'], s.c['H']; s.x0, s.y1 = int(b[0] * s.W), s.H - int(b[3] * s.H)
    def coronilla(s):
        """Repaso del pelo: tapa los puntitos de piel o de fondo que asoman en lo alto de la cabeza y quita los mechones sueltos que se escapan lejos del cuerpo."""
        m = (s.a * s.pelo > .5).astype(np.uint8); y = np.nonzero(m.sum(1) > 12)[0]; el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r * s.e) + 1,) * 2)
        if not len(y): return
        y0, y1 = int(y[0]), int(y[0] + .13 * (y[-1] - y[0])); c = cv2.morphologyEx(cv2.copyMakeBorder(m[:y1 + 40], 30, 0, 0, 0, cv2.BORDER_CONSTANT, value=0), cv2.MORPH_CLOSE, el(9))[30 + y0:30 + y1]; n = (c > 0) & (m[y0:y1] == 0) & (np.cumsum(m[y0:y1], 0) > 0)
        for q, x in ((s.a, 1.), (s.pelo, 1.), (s.tela, 0.), (s.linea, 0.)): q[y0:y1][n] = x
        for g in s.G.values(): g[y0:y1][n] = 0
        k = cv2.morphologyEx((s.a > .5).astype(np.uint8), cv2.MORPH_OPEN, el(9)); k = cv2.GaussianBlur(cv2.dilate(k, el(26)).astype(np.float32), (0, 0), 7 * s.e); s.a *= k
        for g in s.G.values(): g *= k[..., None]
        s.linea *= k
    def luz(s, w):                                          # el cuadro alumbra desde el mismo sitio que la pantalla, y el cielo desde donde la calle: van con ellas
        w = dict(w); w['pantalla'] = np.asarray(w['pantalla']) + (.35 * np.asarray(w['cuadro']) if 'cuadro' not in s.G else 0); w['fuera'] = np.asarray(w['fuera']) + (1.0 * np.asarray(w['cielo']) if 'cielo' not in s.G else 0); return sum(v * np.asarray(w[g], np.float32) for g, v in s.G.items() if max(w[g]) > 1e-6)
    def pintar(s, w, plano=.80, tela=(.40, .50, .68)):
        """→ RGB premultiplicado y alfa. tela: el camisón va mojado y azulado, para que con luz roja no parezca piel."""
        alb = s.alb if tela is None else s.alb * (1 - s.tela[..., None] * (1 - np.array(tela, np.float32)))
        a = np.maximum(s.a, 1e-3)[..., None]; C = s.luz(w) / a; g = lambda x, k: cv2.GaussianBlur(x, (0, 0), k); duro = 1 - s.pelo; e = s.e
        I = C / np.maximum(s.alb, .03); Y = I @ LUM; m = duro * s.a; k = 1.6 * e; Ys = g(Y * m, k) / np.maximum(g(m, k), .02); v = Ys[m > .6]; ref = float(np.percentile(v, 88)) + 1e-6 if len(v) > 50 else 1.
        r = Ys / ref; pi = (1 - s.pelo) * (1 - s.tela); T = .16 + .17 * pi + (.30 - .13 * pi) * ss(.20, .24, r) + (.34 - .04 * pi) * ss(.45, .50, r) + .26 * ss(.86, .93, r); T = T * plano + np.clip(r, 0, 1.3) * (1 - plano)          # la piel nunca se apaga del todo: pálida
        tono = np.stack([g(I[..., i] * m, 9 * e) / np.maximum(g(m, 9 * e), .02) for i in range(3)], -1); tono = tono / np.maximum(tono @ LUM, 1e-6)[..., None]
        plana = alb * tono * (T * ref)[..., None]
        Yp = C @ LUM; rp = Yp / ref; br = ss(.030, .055, rp) * .55 + ss(.085, .13, rp) * .9; tp = C / np.maximum(Yp, 1e-6)[..., None]; tp = tp * .6 + tono * .4; pelo = np.array([.0040, .0046, .0072], np.float32) * ref * (tono * .5 + .5) + tp * (br * .072 * ref)[..., None]
        o = plana * duro[..., None] + pelo * s.pelo[..., None]; L = (s.linea * (1 - s.pelo * (1 - .45 * ss(.55, .95, s.a))))[..., None]; o = o * (1 - L * .94) + L * np.array([.0030, .0030, .0050], np.float32) * ref * .5
        return np.dstack([o * s.a[..., None], s.a])


if __name__ == '__main__':
    import sys, time, glob
    if sys.argv[1] == 'cartel':                             # tinta.py cartel out/lucia/p0 out/lucia/p1 …: su dibujo de pie, recortado y con los faros de frente (pie0.png…), para plantarla en la carretera de three.js
        for d in sys.argv[2:]:
            t = Dibujo(d); L = t.pintar(dict(pantalla=np.zeros(3), cuadro=np.zeros(3), fuera=np.ones(3), cielo=np.zeros(3), piloto=np.zeros(3)), tela=(.46, .50, .60)); a = L[..., 3]; y, x = np.nonzero(a > .5); y0, y1, x0, x1 = y.min() - 6, y.max() + 2, x.min() - 6, x.max() + 7; c = L[..., :3] / np.maximum(a, 1e-3)[..., None]; h = np.clip((np.arange(len(a)) - y0) / (y1 - y0), 0, 1)[:, None, None]; c = np.clip(c / np.percentile(c[a > .9], 98) * .90, 0, 1) ** 1.25 * (1 - .55 * ss(.42, .92, h)); c = c ** (1 / 2.2)                       # calada: el bajo del camisón y los pies se pierden en lo oscuro y manda la cara
            c = cv2.inpaint((c * 255).astype(np.uint8), (a < .6).astype(np.uint8), 4, cv2.INPAINT_TELEA)[y0:y1, x0:x1]; z = np.dstack([c[..., ::-1], (np.clip(a, 0, 1) * 255).astype(np.uint8)[y0:y1, x0:x1]]); o = os.path.join(os.path.dirname(d), 'pie' + d[-1] + '.png'); cv2.imwrite(o, z); m = (y1 - y0) * abs(1.0 - t.c['loc'][1]) / (t.H / 2 / np.tan(np.radians(t.c['fov']) / 2)); json.dump(dict(alto=round(float(m), 3), asp=round((x1 - x0) / (y1 - y0), 4)), open(o[:-3] + 'json', 'w')); print(o, z.shape, round(float(m), 3))
        sys.exit()
    if sys.argv[1] == 'compacta':                           # tinta.py compacta carpeta…: va guardando en pequeño los estados que acaban de calcularse (hasta que aparezca out/lucia/fin)
        while True:
            q = [d for c in sys.argv[2:] for d in sorted(glob.glob(c)) if os.path.exists(os.path.join(d, 'cam.json')) and not os.path.exists(os.path.join(d, 'dibujo.npz')) and os.path.exists(os.path.join(d, 'alfa.npy'))]
            for d in q: Dibujo(d).guardar(); print('COMPACTO', d, flush=True)
            if not q:
                if os.path.exists(os.path.join('out', 'lucia', 'fin')): sys.exit()
                time.sleep(3)
    D = Dibujo(sys.argv[1]); w = dict(pantalla=np.array([20., 26, 34]), cuadro=np.array([5., 7, 9]), fuera=np.array([9., 11, 13]), cielo=np.array([.2, .3, .5]), piloto=np.array([5., .3, .2])); q = D.pintar(w); x = np.clip(q[..., :3] / np.percentile(q[..., :3][D.a > .5], 97) * .8, 0, 1) ** (1 / 2.2); x = x + (1 - q[..., 3:]) * .35; cv2.imwrite(sys.argv[2], (np.clip(x[:, ::-1, ::-1], 0, 1) * 255).astype(np.uint8))
