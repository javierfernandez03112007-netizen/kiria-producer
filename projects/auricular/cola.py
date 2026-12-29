"""Dibuja aquí mismo, sin gastar en máquinas: va sacando trabajo de out/pel/cola.txt (una línea = «escena f1,f2,…») y se salta lo ya hecho; se le puede añadir trabajo mientras corre.
    python3 cola.py base        → escribe la primera vuelta (1 de cada 4 fotogramas y el último de cada escena) y se pone a dibujar;   python3 cola.py → sigue por donde iba
Acaba cuando encuentra la línea FIN o tras 15 min sin trabajo. Los fotogramas (.pel) los junta después engine/intermedios.py."""
import os, subprocess, sys, time
R = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, R + '/blender'); from plan import TOMAS, FPS
D = R + '/out/pel'; C = D + '/cola.txt'; os.makedirs(D, exist_ok=True); M = dict(gancho='6', estuche='5'); W, H = os.environ.get('ANCHO', '900'), os.environ.get('ALTO', '1600')          # muestras por píxel: el gancho con más (el resto, 4: el grano se reparte luego entre vecinos)
if sys.argv[1:] == ['base'] and not os.path.exists(C):
    with open(C, 'w') as h:
        for k, (a, b) in TOMAS.items(): a, b = round(a * FPS), round(b * FPS); h.write(k + ' ' + ','.join(str(f) for f in sorted(set(range(a, b, 4)) | {b - 1})) + '\n')
t0 = time.time(); q = time.time()
while True:
    L = [l.split() for l in open(C) if l.strip()]; hay = False
    for l in L:
        if l[0] == 'FIN': continue
        F = [f for f in l[1].split(',') if not os.path.exists(f'{D}/{l[0]}/{int(f):05d}.pel')]
        if F:
            hay = True; t1 = time.time(); g = open(f'{D}/{l[0]}.log', 'a'); subprocess.run(['nice', '-n', '4', '/opt/bpy/bin/python', 'dibuja.py', l[0], f'{D}/{l[0]}', '--vec', '1', '--w', W, '--h', H, '--m', M.get(l[0], '4'), '--f', ','.join(F[:60])], cwd=R + '/blender', stdout=g, stderr=g); n = sum(not os.path.exists(f'{D}/{l[0]}/{int(f):05d}.pel') for f in F[:60])
            print(time.strftime('%H:%M:%S'), l[0], len(F[:60]) - n, 'hechos,', n, 'fallos,', round((time.time() - t1) / max(1, len(F[:60]) - n), 1), 's/fotograma', flush=True); q = time.time()
            if n == len(F[:60]): print('FALLO', l[0], flush=True); sys.exit(1)
            break
    if not hay:
        if any(l[0] == 'FIN' for l in L) or time.time() - q > 900: break
        time.sleep(3)
print('TERMINADO', round((time.time() - t0) / 60), 'min', flush=True)
