"""Telas con simulación real (se calcula una vez y se guarda en datos/): edredón sobre el niño dormido, almohadas y manta.
   /opt/bpy/bin/python telas.py [edredon almohada cojin]"""
import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from panda import *
AQUI = os.path.dirname(os.path.abspath(__file__)); DATOS = os.path.join(AQUI, '../datos'); COL = -2.75                              # altura del colchón
CUERPO = [((4.35, .75, COL + .95), (.98, 1.02, .98)), ((4.45, -1.05, COL + 1.02), (1.42, 1.15, 1.02)), ((4.40, -2.7, COL + .90), (1.12, 1.6, .92)), ((4.35, -4.5, COL + 1.02), (1.28, 1.25, 1.05)),
          ((5.20, -5.9, COL + .82), (1.35, .85, .84)), ((5.55, -7.0, COL + .66), (.72, 1.2, .68)), ((4.75, -8.2, COL + .60), (.70, 1.25, .62)), ((3.35, -1.9, COL + .62), (.62, 1.05, .60))]
DX = -.95; CUERPO = [((c[0] + DX, c[1], c[2]), r) for c, r in CUERPO]                                              # el niño, cerca del peluche


def simula(o, cuadros, choca, **k):
    c = o.modifiers.new('tela', 'CLOTH').settings; c.quality = k.get('calidad', 7); c.mass = k.get('masa', .35); c.tension_stiffness = c.compression_stiffness = k.get('tension', 12); c.shear_stiffness = 6; c.bending_stiffness = k.get('doblez', .5)
    c.tension_damping = c.compression_damping = 5; c.air_damping = 2
    if k.get('presion'): c.use_pressure = True; c.uniform_pressure_force = k['presion']; c.shrink_min = k.get('encoge', -.0)
    q = o.modifiers['tela'].collision_settings; q.use_self_collision = k.get('propio', False); q.distance_min = .04; q.self_distance_min = .03; q.collision_quality = 3
    for x in choca: x.modifiers.new('c', 'COLLISION'); x.collision.thickness_outer = .05; x.collision.cloth_friction = k.get('roce', 12)
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, cuadros; o.modifiers['tela'].point_cache.frame_end = cuadros
    for f in range(1, cuadros + 1): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); V = np.empty(len(e.data.vertices) * 3, np.float32); e.data.vertices.foreach_get('co', V); return V.reshape(-1, 3)


def malla_rect(x0, x1, y0, y1, d, z):
    X, Y = np.meshgrid(np.arange(x0, x1 + 1e-6, d), np.arange(y0, y1 + 1e-6, d)); n, m = X.shape; V = np.c_[X.ravel(), Y.ravel(), np.full(n * m, z)]
    return V, np.array([(i * m + j, i * m + j + 1, i * m + m + j + 1, i * m + m + j) for i in range(n - 1) for j in range(m - 1)]), n, m


def edredon():
    limpio(); t = time.time(); V, F, n, m = malla_rect(-5.4, 9.4, -17, -.35, .155, COL + 2.6); rng = np.random.default_rng(4); V[:, 2] += .10 * ruido(V, .35, 3) + .03 * ruido(V, 1.3, 4)
    o = objeto('edredon', V, F); C = [malla('b%d' % i, *(lambda D, T, c=c, r=r: (D * r + c, T))(*ico(3))) for i, (c, r) in enumerate(CUERPO[1:])]; C.append(caja('colchon', (1.6, -7, COL - 1), (12.4, 19, 2), bisel=.25, seg=3))
    W = simula(o, 85, C, masa=.45, doblez=1.6, tension=16, propio=False); print('edredón', W.shape, round(time.time() - t, 1), 's', W.min(0), W.max(0)); np.savez_compressed(DATOS + '/edredon.npz', V=W.astype(np.float32), n=n, m=m)


def funda(nombre, w, h, presion=3.2, doblez=.25, ruido_=1.):
    limpio(); t = time.time(); N = 56; M = max(16, int(N * h / w)); x, y = np.linspace(-1, 1, N), np.linspace(-1, 1, M); V = []; F = []
    for s in (1, -1):
        for b in y:
            for a in x: q = (1 - a ** 8) * (1 - b ** 8); V.append((a * w / 2 * (1 - .05 * b * b), b * h / 2 * (1 - .05 * a * a), s * .10 * q + .02 * ruido(np.array([[a * 2, b * 2, s]]), 1., 5)[0]))
    k = N * M
    for i in range(M - 1):
        for j in range(N - 1): a = i * N + j; F += [(a, a + 1, a + N + 1, a + N), (k + a, k + a + N, k + a + N + 1, k + a + 1)]
    o = objeto(nombre, V, F); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.045); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); bpy.context.scene.gravity = (0, 0, 0)
    W = simula(o, 42, [], presion=presion, masa=.3, doblez=doblez, tension=14); F = np.array([list(p.vertices) + [p.vertices[-1]] * (4 - len(p.vertices)) for p in o.data.polygons]); print(nombre, W.shape, round(time.time() - t, 1), 's', W.min(0), W.max(0)); np.savez_compressed(DATOS + '/%s.npz' % nombre, V=W.astype(np.float32), F=F.astype(np.int32))


if __name__ == '__main__':
    os.makedirs(DATOS, exist_ok=True)
    for a in sys.argv[1:]: dict(edredon=edredon, almohada=lambda: funda('almohada', 5.2, 3.5), cojin=lambda: funda('cojin', 3.6, 3.6, 3.8))[a]()
