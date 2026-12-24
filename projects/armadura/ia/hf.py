"""Cliente mínimo de la API de Higgsfield para el vídeo de la armadura.

La clave NO está aquí ni en ninguna variable: la pone el proxy del entorno (secreto de red de api.higgsfield.ai).
Cada gasto queda apuntado en out/ia/gasto.jsonl y `TOPE` (dólares, en total) corta antes de pasarse.

    from hf import subir, generar, en_paralelo
    generar('traje_a', '/kling-image/v4.0/edit', dict(prompt=…, image_urls=[subir('foto.jpg')], resolution='2k', aspect_ratio='9:16'))
"""
import hashlib
import json
import os
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, '..', 'out', 'ia')
API = 'https://api.higgsfield.ai'
GASTO = os.path.join(OUT, 'gasto.jsonl')
TOPE = float(os.environ.get('TOPE', '4.00'))
# $/s de los modelos cuyo /estimate solo devuelve texto (consultado el 24-12-2026, sin sonido)
POR_SEGUNDO = {
    '/kling-video/v4.0/image-to-video': {'720p': 0.1257, '1080p': 0.1879, '4k': 0.549},
    '/kling-video/v4.0/reference-to-video': {'720p': 0.1257, '1080p': 0.1879},
    '/kling-video/v3.0/pro/image-to-video': 0.0962,
    '/kling-video/v3.0/std/image-to-video': 0.0714,
    '/kling-video/v4.5-preview/image-to-video': {'480p': 0.049, '1080p': 0.197},
}
_cerrojo = threading.Lock()
os.makedirs(OUT, exist_ok=True)


def _curl(*args, datos=None, espera=60):
    cmd = ['curl', '-sS', '-m', str(espera), '-w', '\n%{http_code}', *args]
    if datos is not None:
        cmd += ['-H', 'Content-Type: application/json', '-d', json.dumps(datos)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    cuerpo, _, codigo = r.stdout.rpartition('\n')
    try:
        return int(codigo or 0), json.loads(cuerpo or '{}')
    except ValueError:
        return int(codigo or 0), {'texto': cuerpo[:400], 'error': r.stderr[:200]}


def gastado():
    if not os.path.exists(GASTO):
        return 0.0
    return sum(json.loads(l)['usd'] for l in open(GASTO) if l.strip())


def _apunta(**k):
    with open(GASTO, 'a') as f:
        f.write(json.dumps(k, ensure_ascii=False) + '\n')


def precio(ruta, cuerpo):
    c, d = _curl('-X', 'POST', API + '/estimate' + ruta, datos=cuerpo)
    if c == 200 and 'usd' in d:
        return float(d['usd'])
    t = POR_SEGUNDO.get(ruta)
    if t is None:
        raise SystemExit('sin precio para %s: %s %s' % (ruta, c, str(d)[:300]))
    return (t if isinstance(t, float) else t[cuerpo['resolution']]) * cuerpo['duration']


def subir(ruta):
    """Sube una imagen o un vídeo y devuelve su dirección pública (se guarda para no subirla dos veces; caduca a los 7 días)."""
    tipo = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4'}[os.path.splitext(ruta)[1].lower()]
    h = hashlib.sha256(open(ruta, 'rb').read()).hexdigest()[:20]
    memo = os.path.join(OUT, 'subidas.json')
    with _cerrojo:
        m = json.load(open(memo)) if os.path.exists(memo) else {}
    if h in m and time.time() - m[h]['t'] < 6 * 86400:
        return m[h]['url']
    c, d = _curl('-X', 'POST', API + '/files/generate-upload-url', datos={'content_type': tipo})
    if c != 200:
        raise SystemExit('no hay dirección de subida: %s %s' % (c, d))
    cab = [x for k, v in d['upload_headers'].items() for x in ('-H', '%s: %s' % (k, v))]
    r = subprocess.run(['curl', '-sS', '-m', '120', '-X', 'PUT', *cab, '--data-binary', '@' + ruta, '-o', '/dev/null', '-w', '%{http_code}', d['upload_url']],
                       capture_output=True, text=True)
    if r.stdout.strip() not in ('200', '204'):
        raise SystemExit('subida fallida: %s %s' % (r.stdout, r.stderr[:200]))
    with _cerrojo:
        m = json.load(open(memo)) if os.path.exists(memo) else {}
        m[h] = {'url': d['public_url'], 't': time.time(), 'archivo': os.path.basename(ruta)}
        json.dump(m, open(memo, 'w'), indent=1)
    return d['public_url']


def baja(url, destino):
    r = subprocess.run(['curl', '-sS', '-m', '170', '-L', '-o', destino, '-w', '%{http_code}', url], capture_output=True, text=True)
    return r.stdout.strip() == '200'


def generar(nombre, ruta, cuerpo, usd=None, espera=900):
    """Pide la generación (una sola vez por nombre y cuerpo), espera y baja el resultado. Devuelve la ruta local o None."""
    huella = hashlib.sha256(json.dumps([nombre, ruta, cuerpo], sort_keys=True).encode()).hexdigest()[:40]
    ficha = os.path.join(OUT, nombre + '.json')
    f = json.load(open(ficha)) if os.path.exists(ficha) else {}
    if f.get('huella') != huella:
        usd = precio(ruta, cuerpo) if usd is None else usd
        with _cerrojo:
            if gastado() + usd > TOPE + 1e-9:
                raise SystemExit('TOPE: %s costaría %.3f $ y ya van %.3f $ de %.2f $' % (nombre, usd, gastado(), TOPE))
            _apunta(nombre=nombre, ruta=ruta, usd=usd, t=int(time.time()))
        for _ in range(20):
            c, d = _curl('-X', 'POST', API + ruta, '-H', 'Idempotency-Key: arm-' + huella, datos=cuerpo)
            if c == 429 or c >= 500 or (c == 400 and 'concurrent' in str(d)):
                time.sleep(12)
                continue
            break
        if 'not_enough_credits' in str(d):
            _apunta(nombre=nombre, ruta=ruta, usd=-usd, nota='sin saldo', t=int(time.time()))
            raise SystemExit('SIN SALDO: Javi tiene que meter dinero en open.higgsfield.ai (Billing, Add Funds)')
        if 'request_id' not in d:
            _apunta(nombre=nombre, ruta=ruta, usd=-usd, nota='rechazada al pedirla', t=int(time.time()))
            print(nombre, 'RECHAZADA', c, str(d)[:400], flush=True)
            return None
        f = dict(huella=huella, id=d['request_id'], usd=usd, ruta=ruta, cuerpo=cuerpo)
        json.dump(f, open(ficha, 'w'), indent=1, ensure_ascii=False)
    t0, p = time.time(), 3.0
    while 'salida' not in f:
        c, d = _curl(API + '/requests/%s/status' % f['id'])
        e = d.get('status')
        if e == 'completed':
            f['salida'] = [i['url'] for i in d.get('images', [])] or [d['video']['url']]
        elif e in ('failed', 'nsfw', 'canceled', 'cancelled'):
            _apunta(nombre=nombre, ruta=ruta, usd=-f['usd'], nota=e, t=int(time.time()))
            print(nombre, 'NO SALIÓ:', e, str(d)[:400], flush=True)
            os.remove(ficha)
            return None
        elif time.time() - t0 > espera:
            print(nombre, 'sigue en marcha (%s)' % e, flush=True)
            return None
        else:
            time.sleep(p)
            p = min(10, p * 1.4)
        json.dump(f, open(ficha, 'w'), indent=1, ensure_ascii=False)
    rutas = []
    for k, u in enumerate(f['salida']):
        ext = os.path.splitext(urlparse(u).path)[1] or ('.mp4' if 'video' in ruta else '.png')
        dst = os.path.join(OUT, nombre + ('' if len(f['salida']) == 1 else '_%d' % k) + ext)
        ok = os.path.exists(dst) and os.path.getsize(dst) > 2000 or baja(u, dst)
        rutas.append(dst if ok else 'SIN BAJAR ' + urlparse(u).netloc)
    print('%s · %.3f $ · %.0f s · %s' % (nombre, f['usd'], time.time() - t0, ', '.join(os.path.basename(r) if not r.startswith('SIN') else r for r in rutas)), flush=True)
    return rutas[0]


def en_paralelo(lista, n=2):
    with ThreadPoolExecutor(n) as ex:
        r = list(ex.map(lambda a: generar(*a), lista))
    print('gastado en total: %.3f $' % gastado(), flush=True)
    return r
