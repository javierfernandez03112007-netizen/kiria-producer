"""Piloto automático (corre a la vez que cola.py): cuando una escena tiene su base dibujada mide dónde se equivocarían los intermedios, pide esos fotogramas, y cuando ya no falta nada monta sus partes.
    /opt/vis/bin/python piloto.py            → todo hasta out/auricular.mp4;   /opt/vis/bin/python piloto.py --mira escena   → solo enseña las notas"""
import glob, json, os, subprocess, sys, time
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, '../..'), R + '/blender']; from plan import TOMAS, FPS
from engine.intermedios import Toma
from concurrent.futures import ProcessPoolExecutor
D = R + '/out/pel'; C = D + '/cola.txt'; NOTA = float(os.environ.get('NOTA', .24)); LUZ = .022          # desacuerdo máximo: en las orillas y de media (luces, dibujos)
def pide(a, b, q):
    """¿Hay que dibujar el de en medio? Con hueco de 2 una luz que se enciende queda a medio encender (natural): solo se pide si además se mueve deprisa, o si falta trozo."""
    if b - a > 2: return q['top'] > NOTA or q['media'] > LUZ
    return (q['vel'] > 15 and (q['top'] > .30 or q['media'] > .035)) or q['media'] > .06 or q['huecos'] > .05
def hechos(k): return {int(os.path.basename(r)[:5]): r for r in glob.glob(f'{D}/{k}/*.pel')}
def pedidos(k): return {int(f) for l in open(C) if l.startswith(k + ' ') for f in l.split()[1].split(',')}
def nota(q):
    k, a, b = q; T = Toma({f: f'{D}/{k}/{f:05d}.pel' for f in (a, b)}, 3); return a, b, T.falta(a, b)
def notas(k, n=2):
    M = json.load(open(D + '/notas.json')) if os.path.exists(D + '/notas.json') else {}; L = sorted(hechos(k)); P = [(k, a, b) for a, b in zip(L, L[1:]) if b - a > 1]          # lo ya medido no se repite
    with ProcessPoolExecutor(n) as e: M.update({f'{a}-{b}': q for a, b, q in e.map(nota, [p for p in P if f'{p[1]}-{p[2]}' not in M])})
    json.dump(M, open(D + '/notas.json', 'w')); return [(a, b, M[f'{a}-{b}']) for _, a, b in P]
def hora(): return time.strftime('%H:%M:%S')


if __name__ == '__main__':
    os.nice(8)
    if sys.argv[1:2] == ['--mira']:
        for a, b, q in notas(sys.argv[2], 3): print(a, b, ' '.join(f'{k} {v:.3f}' for k, v in q.items()), '←' if pide(a, b, q) else '')
        sys.exit()
    vuelta = {k: 0 for k in TOMAS}; lista = set(); montada = set()
    while len(montada) < len(TOMAS):
        nada = True
        for k in TOMAS:
            if k in montada or not pedidos(k) or pedidos(k) - set(hechos(k)): continue
            nada = False
            if k not in lista:
                N = notas(k); F = [(a + b) // 2 for a, b, q in N if pide(a, b, q)]; vuelta[k] += 1; print(hora(), k, 'vuelta', vuelta[k], ':', len(hechos(k)), 'dibujados,', len(F), 'más', flush=True)
                if F and vuelta[k] < 4: L = [l for l in open(C).read().split('\n') if l.strip()]; open(C, 'w').write('\n'.join(L + [k + ' ' + ','.join(map(str, F))]) + '\n')
                else: lista.add(k)
                if len(lista) == len(TOMAS): open(C, 'a').write('FIN\n')
            else:
                t = time.time(); subprocess.run([sys.executable, 'compose_auricular.py', '--pel', k], cwd=R, env=dict(os.environ, N='4' if len(lista) == len(TOMAS) else '2')); montada.add(k); print(hora(), k, 'montada en', round((time.time() - t) / 60, 1), 'min', flush=True)
        if nada: time.sleep(5)
    subprocess.run([sys.executable, 'compose_auricular.py', '--pel'], cwd=R); print('TERMINADO', hora(), flush=True)
