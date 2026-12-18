"""(v3: paredes inclinadas y costura variable) Almohada simétrica y flexible para ajustarla a la foto:
planta = curva cerrada por puntos de control (mitad derecha, reflejada); alturas y radio del borde = interpolación
de placa delgada (RBF) de puntos de control (reflejados). Superficie: paredes verticales (malla gris) y tapa (tela blanca)
unidas por un redondeo de radio variable; la costura va al final del redondeo (factor KS)."""
import numpy as np
from scipy.interpolate import splprep, splev, RBFInterpolator
from scipy import ndimage as ndi
from PIL import Image, ImageDraw

X0, X1, Y0, Y1 = -0.37, 0.37, -0.30, 0.26
CAJA = ((X0, Y0, -0.005), (X1, Y1, 0.17))

# --- disposición de los parámetros
PLANTA_INI = np.array([          # mitad derecha, de delante-centro (x=0) a detrás-centro (x=0), en sentido antihorario
    [0.00, -0.165],              # 0 delante, centro (fondo de la escotadura)
    [0.09, -0.185],              # 1 lóbulo delantero
    [0.19, -0.180],              # 2
    [0.27, -0.170],              # 3 esquina delantera
    [0.31, -0.100],              # 4 extremo
    [0.315, 0.040],              # 5 extremo
    [0.29, 0.165],               # 6 esquina trasera
    [0.17, 0.185],               # 7 borde de atrás
    [0.08, 0.175],               # 8 hombro de la escotadura trasera
    [0.00, 0.150],               # 9 detrás, centro
])
ALT_XY_GRUESA = np.array([[x, y] for x in (0.0, 0.1, 0.2, 0.3) for y in (-0.22, -0.11, 0.0, 0.11, 0.22)])
AX = (0.0, 0.06, 0.12, 0.18, 0.24, 0.30)
AY = (-0.22, -0.16, -0.10, -0.04, 0.02, 0.08, 0.14, 0.20)
ALT_XY = np.array([[x, y] for x in AX for y in AY])
ALT_INI_GRUESA = np.array([
    # x = 0:   y = -0.22 .. 0.22
    0.095, 0.100, 0.068, 0.105, 0.105,
    0.095, 0.100, 0.080, 0.110, 0.110,
    0.110, 0.112, 0.112, 0.115, 0.112,
    0.118, 0.118, 0.118, 0.118, 0.115,
])
ALT_INI = np.full(len(ALT_XY), 0.10)
RAD_XY = PLANTA_INI.copy()
RAD_INI = np.array([0.030, 0.045, 0.040, 0.030, 0.028, 0.028, 0.028, 0.028, 0.028, 0.028])
INC_INI = np.zeros(len(PLANTA_INI))          # tan(inclinación) de la pared: > 0 = la base sale más que la tapa
KS_INI = np.ones(len(PLANTA_INI))            # costura: 1 = al final del redondeo (redondeo blanco), 0 = al principio (redondeo gris)


def reflejar(xy, v=None):
    m = xy[:, 0] > 1e-6
    xy2 = np.r_[xy, xy[m] * [-1, 1]]
    return xy2 if v is None else (xy2, np.r_[v, v[m]])


class Modelo:
    def __init__(self, planta=PLANTA_INI, alturas=ALT_INI, radios=RAD_INI, ks=1.0, g=0.002, alt_xy=ALT_XY, rad_xy=None, inc=None, kss=None, fino=None, hoyo=None):
        self.g = g
        nx, ny = int(round((X1 - X0) / g)) + 1, int(round((Y1 - Y0) / g)) + 1
        self.nx, self.ny = nx, ny
        P = np.array(planta, float)
        # contorno cerrado: derecha (delante → detrás) + izquierda (detrás → delante, sin repetir los puntos del eje)
        izq = P[1:-1][::-1] * [-1, 1]
        lazo = np.r_[P, izq]
        tck, _ = splprep([lazo[:, 0], lazo[:, 1]], s=0, per=True, k=3)
        u = np.linspace(0, 1, 900, endpoint=False)
        cx, cy = splev(u, tck)
        self.contorno = np.c_[cx, cy]
        # distancia con signo (negativa dentro) en la rejilla
        ii = (cy - Y0) / g; jj = (cx - X0) / g
        im = Image.new('L', (nx, ny), 0)
        ImageDraw.Draw(im).polygon(list(zip(jj.tolist(), ii.tolist())), fill=1)
        dentro = np.asarray(im, bool)
        self.D = (ndi.distance_transform_edt(~dentro) - ndi.distance_transform_edt(dentro)) * g
        # alturas y radios (RBF de placa delgada, simétrica)
        xs = X0 + np.arange(nx) * g; ys = Y0 + np.arange(ny) * g
        XX, YY = np.meshgrid(xs, ys)
        Q = np.c_[XX.ravel(), YY.ravel()]
        a_xy, a_v = reflejar(np.asarray(alt_xy, float), np.asarray(alturas, float))
        self.H = RBFInterpolator(a_xy, a_v, kernel='thin_plate_spline', smoothing=1e-6)(Q).reshape(ny, nx)
        if fino is not None:
            # corrección fina de la altura (rejilla de 1 cm sobre X0..X1 × Y0..Y1, simétrica), sumada a la RBF
            Fg = np.asarray(fino, float)
            fy, fx = (YY - Y0) / 0.01, (XX - X0) / 0.01
            self.H = self.H + ndi.map_coordinates(Fg, [fy.ravel(), fx.ravel()], order=1, mode='nearest').reshape(ny, nx)
        if hoyo is not None:
            # hueco central más marcado: campana ancha + «ombligo» estrecho en (0, y0): [y0, A, s, A2, s2]
            y0, Ah, sh, A2, s2 = (list(hoyo) + [0.0, 0.01])[:5]
            r2 = XX ** 2 + (YY - y0) ** 2
            self.H = self.H - Ah * np.exp(-r2 / (2 * sh * sh)) - A2 * np.exp(-r2 / (2 * s2 * s2))
        r_xy = PLANTA_INI if rad_xy is None else rad_xy
        r_xy, r_v = reflejar(np.asarray(r_xy, float), np.asarray(radios, float))
        R = RBFInterpolator(r_xy, r_v, kernel='thin_plate_spline', smoothing=1e-5)(Q).reshape(ny, nx)
        self.R = np.clip(R, 0.006, 0.10)
        self.ks = ks
        inc = INC_INI if inc is None else np.asarray(inc, float)
        kss = KS_INI * ks if kss is None else np.asarray(kss, float)
        _, iv = reflejar(np.asarray(r_xy0 := (PLANTA_INI if rad_xy is None else rad_xy), float), inc)
        self.T = np.clip(RBFInterpolator(r_xy, iv, kernel='thin_plate_spline', smoothing=1e-5)(Q).reshape(ny, nx), -0.3, 1.2)
        _, kv = reflejar(np.asarray(r_xy0, float), kss)
        self.KS = np.clip(RBFInterpolator(r_xy, kv, kernel='thin_plate_spline', smoothing=1e-5)(Q).reshape(ny, nx), -0.2, 1.3)
        self.RP = 0.007      # redondeo de abajo
        self.CAJA = CAJA

    def _muestra(self, G, x, y):
        return ndi.map_coordinates(G, [(y - Y0) / self.g, (x - X0) / self.g], order=1, mode='nearest')

    def sdf(self, x, y, z):
        d2 = self._muestra(self.D, x, y) + np.maximum(z, 0) * self._muestra(self.T, x, y)
        h = self._muestra(self.H, x, y)
        r = self._muestra(self.R, x, y)
        r = np.minimum(r, np.maximum(h - 0.012, 0.004))
        a, b = d2 + r, z - h + r
        f = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r
        a, b = f + self.RP, -z + self.RP
        return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - self.RP

    def es_blanco(self, x, y, z):
        h = self._muestra(self.H, x, y)
        r = self._muestra(self.R, x, y)
        r = np.minimum(r, np.maximum(h - 0.012, 0.004))
        return z > h - r * self._muestra(self.KS, x, y)
