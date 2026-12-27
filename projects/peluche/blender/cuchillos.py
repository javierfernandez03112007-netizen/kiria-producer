"""Cuchillos de cocina a tamaño real (1 unidad = 10 cm): hoja hacia +Z, cara plana hacia −Y, filo hacia +X."""
from plato import *

T = dict(   # largo de hoja, ancho, curva de la punta, dientes, mango
    chef=(2.05, .47, 'chef', 0, 'negro'), pan=(2.10, .33, 'recta', 1, 'negro'), fileteador=(2.15, .29, 'fina', 0, 'negro'), santoku=(1.72, .46, 'oveja', 0, 'madera'), pelador=(.98, .21, 'chef', 0, 'negro'), hacha=(1.70, .86, 'hacha', 0, 'madera'))


def cuchillo(tipo, nombre=None, padre=None, corto=1.):
    L, A, c, dientes, mango = T[tipo]; nombre = nombre or 'cuchillo_' + tipo; raiz = vacio(nombre, padre=padre); n = 72 if not dientes else 200; V = []; z = np.linspace(0, 1, n)
    if c == 'chef': xe = A * (1 - z ** 3.4) ** .62; xs = .10 * A * z ** 3
    elif c == 'fina': xe = A * (1 - z ** 6) ** .5; xs = .30 * A * z ** 4
    elif c == 'recta': xe = A * np.where(z < .93, 1, np.sqrt(np.clip(1 - ((z - .93) / .07) ** 2, 0, 1))); xs = 0 * z
    elif c == 'oveja': xe = A * (1 - .10 * z ** 3); xs = A * np.clip((z - .74) / .26, 0, 1) ** 2 * .90
    else: xe = A * np.ones(n); xs = 0 * z
    xe = np.maximum(xe, xs + .004)
    if dientes: xe = xe - .030 * np.abs(np.sin(z * L * 26)) * (z > .04)
    e = .021 * (1 - .55 * z)
    for i in range(n):
        g = xs[i] + (xe[i] - xs[i]) * .66; Z = z[i] * L; V += [(xs[i], e[i], Z), (xs[i], -e[i], Z), (g, -e[i] * .62, Z), (xe[i], 0, Z), (g, e[i] * .62, Z)]
    F = [(i * 5 + k, i * 5 + (k + 1) % 5, i * 5 + 5 + (k + 1) % 5, i * 5 + 5 + k) for i in range(n - 1) for k in range(5)] + [tuple(range(5))[::-1], tuple((n - 1) * 5 + k for k in range(5))]
    a = objeto(nombre + '_hoja', V, F, acero('acero_hoja'), True, raiz, afilado=6)
    caja(nombre + '_virola', (.13 if c != 'hacha' else .15, 0, -.06), (.26, .085, .16), acero('acero_pulido', rug=.10, aniso=.2), .025, raiz)
    m = liso('mango_negro', (.012, .012, .013), .32, grano=.05) if mango == 'negro' else madera('mango_madera', (.10, .040, .018), (.21, .095, .042), (14, 14, 1), 1.2, .35)
    H = (1.15 if L > 1.2 else .95) * corto; P = []; m_ = 14; k = 20
    for i in range(m_):
        u = i / (m_ - 1); w = (.135 + .022 * math.cos(u * 6.0) + .02 * u) * (1 if i < m_ - 1 else .80); d = .072 * (1 if i < m_ - 1 else .75)
        for j in range(k):
            t = 2 * math.pi * j / k; q = 3.2; x = math.copysign(abs(math.cos(t)) ** (2 / q), math.cos(t)) * w; y = math.copysign(abs(math.sin(t)) ** (2 / q), math.sin(t)) * d; P.append((x + .13 + .03 * math.sin(u * 3), y, -.13 - u * H))
    objeto(nombre + '_mango', P, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(m_ - 1) for j in range(k)] + [tuple(range(k)), tuple((m_ - 1) * k + j for j in range(k))[::-1]], m, True, raiz, afilado=50)
    for u in ((.18, .50, .82) if corto > .6 else (.30, .72)):
        for s in (-1, 1):
            r = torno(nombre + '_remache', [(0, .010), (.026, .008), (.030, 0)], acero('acero_pulido'), 20, raiz); r.location = (.13 + .03 * math.sin(u * 3), s * .070, -.13 - u * H); r.rotation_euler = (math.radians(-90 * s), 0, 0)
    return raiz
