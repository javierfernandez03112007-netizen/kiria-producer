"""Descarga de assets CC0 de Poly Haven a cache/ (fuera de git).
    textura(id, res='2k') -> dict {'diff','nor','rough','disp','arm'} con rutas
    hdri(id, res='2k') -> ruta .exr
    modelo(id, res='1k') -> ruta .gltf
"""
import os, json, urllib.request

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache')
API = 'https://api.polyhaven.com/files/'
_op = urllib.request.build_opener()
_op.addheaders = [('User-Agent', 'asset-fetch/1.0')]
urllib.request.install_opener(_op)


def _get(url, ruta):
    if os.path.exists(ruta) and os.path.getsize(ruta) > 0:
        return ruta
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    for i in range(4):
        try:
            urllib.request.urlretrieve(url, ruta + '.part')
            os.replace(ruta + '.part', ruta)
            return ruta
        except Exception as e:
            err = e
    raise err


def _files(aid):
    ruta = os.path.join(CACHE, 'json', aid + '.json')
    if not os.path.exists(ruta):
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        with urllib.request.urlopen(API + aid) as r:
            open(ruta, 'wb').write(r.read())
    return json.load(open(ruta))


def textura(aid, res='2k'):
    f = _files(aid)
    mapa = {'diff': 'Diffuse', 'nor': 'nor_gl', 'rough': 'Rough', 'disp': 'Displacement', 'arm': 'arm', 'ao': 'AO'}
    out = {}
    for k, n in mapa.items():
        if n in f and res in f[n]:
            fmt = 'jpg' if 'jpg' in f[n][res] else 'png'
            u = f[n][res][fmt]['url']
            out[k] = _get(u, os.path.join(CACHE, 'tex', aid, os.path.basename(u)))
    return out


def hdri(aid, res='2k'):
    u = _files(aid)['hdri'][res]['exr']['url']
    return _get(u, os.path.join(CACHE, 'hdri', os.path.basename(u)))


def modelo(aid, res='1k'):
    g = _files(aid)['gltf'][res]['gltf']
    base = os.path.join(CACHE, 'mod', aid, res)
    ruta = _get(g['url'], os.path.join(base, os.path.basename(g['url'])))
    for rel, d in g.get('include', {}).items():
        _get(d['url'], os.path.join(base, rel))
    return ruta
