"""Dibuja aquí mismo, sin gastar en máquinas: saca trabajo de out/pel/cola.txt (una línea = «escena f1,f2,…») y se salta lo ya hecho; se le puede añadir trabajo mientras corre.
    python3 cola.py base escena1 escena2 …  → apunta la primera vuelta de esas escenas;   python3 cola.py  → se pone a dibujar lo apuntado
Primera vuelta: todos los fotogramas donde la cámara o las cosas vuelan (TODO) y uno de cada dos en lo demás; piloto.py pide después los que falten. Acaba con la línea FIN o tras 15 min sin trabajo."""
import os, subprocess, sys, time
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/blender'); from plan import TOMAS, FPS
D = R + '/out/pel'; C = D + '/cola.txt'; os.makedirs(D, exist_ok=True); M = dict(prensa='8', movil='6', ip='6', canon='5'); W, H = os.environ.get('ANCHO', '900'), os.environ.get('ALTO', '1600')
TODO = [(0., 1.3), (2.1, 4.3), (5.1, 6.1), (11.05, 11.5), (14.7, 15.45), (15.9, 16.3), (17.8, 18.5), (26.2, 26.6), (27.3, 27.7), (28.3, 29.1), (30.1, 30.56), (31.8, 33.7), (34.6, 35.5), (36.95, 37.25), (38.95, 39.3), (41.0, 41.6), (43.1, 43.7), (45.2, 45.4), (45.55, 46.15), (47.2, 47.6), (47.95, 48.2), (48.5, 49.35), (50.85, 51.3), (51.4, 51.6), (52.55, 53.0), (54.65, 54.95), (55.65, 56.0), (56.8, 57.2)]          # segundos en los que se dibuja todo
def primera(k): a, b = (round(x * FPS) for x in TOMAS[k]); return sorted({f for f in range(a, b) if (f - a) % 2 == 0 or f == b - 1 or any(p <= f / FPS < q for p, q in TODO)})
if __name__ == '__main__':
    if sys.argv[1:2] == ['base']:
        with open(C, 'a') as h: [h.write(k + ' ' + ','.join(map(str, primera(k))) + '\n') for k in sys.argv[2:]]
        print({k: len(primera(k)) for k in sys.argv[2:]}); sys.exit()
    t0 = q = time.time()
    while True:
        L = [l.split() for l in open(C) if l.strip()]; hay = False
        for l in L:
            if l[0] == 'FIN': continue
            F = [f for f in l[1].split(',') if not os.path.exists(f'{D}/{l[0]}/{int(f):05d}.pel')]
            if F:
                hay = True; t1 = time.time(); g = open(f'{D}/{l[0]}.log', 'a'); subprocess.run(['nice', '-n', '15', '/opt/bpy/bin/python', 'dibuja.py', l[0], f'{D}/{l[0]}', '--w', W, '--h', H, '--m', M.get(l[0], '4'), '--f', ','.join(F[:40])], cwd=R + '/blender', stdout=g, stderr=g); n = sum(not os.path.exists(f'{D}/{l[0]}/{int(f):05d}.pel') for f in F[:40])
                print(time.strftime('%H:%M:%S'), l[0], len(F[:40]) - n, 'hechos,', n, 'fallos,', round((time.time() - t1) / max(1, len(F[:40]) - n), 1), 's/fotograma, quedan', sum(not os.path.exists(f'{D}/{q_[0]}/{int(f):05d}.pel') for q_ in L if q_[0] != 'FIN' for f in q_[1].split(',')), flush=True); q = time.time()
                if n == len(F[:40]): print('FALLO', l[0], flush=True); sys.exit(1)
                break
        if not hay:
            if any(l[0] == 'FIN' for l in L) or time.time() - q > 900: break
            time.sleep(3)
    print('TERMINADO', round((time.time() - t0) / 60), 'min', flush=True)
