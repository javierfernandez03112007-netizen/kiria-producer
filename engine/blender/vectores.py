"""Dibujar pocos fotogramas y deducir los demás: cada fotograma sale con su color, su distancia y HACIA DÓNDE se mueve cada píxel (lo sabe la escena 3D, no se adivina).
engine/intermedios.py crea con eso los fotogramas que faltan, junta el grano de los vecinos y pone el desenfoque de movimiento. Uso (dentro de Blender):
    from vectores import prepara, uno;  prepara(); uno(pon, O, f, FPS, cam, 'salida/00012')     → salida/00012.pel
pon(O, segundos) coloca la escena en un instante; todo lo que cambie de sitio, giro o tamaño entre f−2, f y f+2 se detecta solo.
Mallas que se deforman (papel, nieve): poner o['deforma'] = 1 al objeto; se le dan dos formas clave (antes y después) para que Blender cuente también ese movimiento."""
import json, os, struct, zlib, bpy, numpy as np
from plato import lee_exr, log
H = 2                                                     # los vectores apuntan a la posición H fotogramas antes y después


def empaqueta(ruta, meta, **M):
    """Matrices de 16 bits en un solo archivo, con diferencias entre píxeles vecinos (ocupa ≈ la mitad que un PNG)."""
    c, b = [], b''
    for k, a in M.items():
        q = a.astype(np.uint16) if a.dtype != np.int16 else a.view(np.uint16); d = q.copy(); d[..., 1:] = q[..., 1:] - q[..., :-1]; s = d.view(np.int16); z = ((s << 1) ^ (s >> 15)).view(np.uint16)
        p = zlib.compress((z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes(), 1); c.append((k, a.shape, a.dtype.str, len(p))); b += p
    j = json.dumps(dict(meta=meta, capas=c)).encode(); open(ruta + '.tmp', 'wb').write(b'PEL1' + struct.pack('<I', len(j)) + j + b); os.replace(ruta + '.tmp', ruta)


def prepara(lejos=150.):
    """lejos=None deja la niebla de la escena; con un número, la distancia se guarda con mucho detalle de cerca (raíz cuadrada)."""
    sc = bpy.context.scene; sc.render.use_motion_blur = False; vl = bpy.context.view_layer; vl.use_pass_vector = True; vl.use_pass_mist = True; m = sc.world.mist_settings
    if lejos: m.start, m.depth, m.falloff = 0, lejos, 'INVERSE_QUADRATIC'


def _estado(): return {o: (o.location.copy(), (o.rotation_quaternion if o.rotation_mode == 'QUATERNION' else o.rotation_euler).copy(), o.scale.copy()) for o in bpy.data.objects}
def _pon(o, e):
    o.location = e[0]; o.scale = e[2]
    if o.rotation_mode == 'QUATERNION': o.rotation_quaternion = e[1]
    else: o.rotation_euler = e[1]
def _dist(a, b): return max(max(abs(x - y) for x, y in zip(p, q)) for p, q in zip(a, b))
_vivos, _formas = set(), set()
def _mallas():
    M = {}
    for o in bpy.data.objects:
        if o.type == 'MESH' and 'deforma' in o and not o.hide_render: V = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', V); M[o] = V
    return M
def _forma(o, A, B):
    """Forma clave «antes» en F−1 y «después» en F+1 (en F, la de ahora)."""
    o.shape_key_add(name='ahora', from_mix=False)
    for n, V in (('antes', A), ('despues', B)): k = o.shape_key_add(name=n, from_mix=False); k.data.foreach_set('co', V); k.value = 0.
    return o.data.shape_keys.key_blocks


def coloca(pon, O, f, FPS, cam):
    """Deja la escena en f y con claves en f−H y f+H para todo lo que se mueve; devuelve las lentes de los tres instantes."""
    sc = bpy.context.scene; F = 100 + f
    for o in list(_vivos): o.animation_data_clear()
    for o in list(_formas):
        if o.data.shape_keys: o.data.shape_keys.animation_data_clear(); o.shape_key_clear()
    _vivos.clear(); _formas.clear(); E, L, M = [], [], []
    for d in (-H, H, 0): pon(O, (f + d) / FPS); E.append(_estado()); c = cam.data; L.append((c.lens, c.shift_x, c.shift_y)); M.append(_mallas())
    for o, V in M[2].items():
        A, B = M[0].get(o, V), M[1].get(o, V)
        if len(A) == len(V) == len(B) and max(abs(A - V).max(), abs(B - V).max()) > 1e-5:
            K = _forma(o, A, B); _formas.add(o)
            for n, d0 in (('antes', -1), ('despues', 1)):
                for d in (-1, 0, 1): K[n].value = 1. if d == d0 else 0.; K[n].keyframe_insert('value', frame=F + d)
    for o, e in E[2].items():
        if o is cam or o == cam or _dist(e, E[0][o]) > 1e-6 or _dist(e, E[1][o]) > 1e-6:
            for d, S in ((-1, E[0]), (1, E[1]), (0, E[2])):
                _pon(o, S[o])
                for k in ('location', 'rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler', 'scale'): o.keyframe_insert(k, frame=F + d)
            _vivos.add(o)
    sc.frame_set(F); return [L[0], L[2], L[1]]


def uno(pon, O, f, FPS, cam, ruta):
    sc = bpy.context.scene; L = coloca(pon, O, f, FPS, cam); e = ruta + '.exr'; sc.render.filepath = e; bpy.ops.render.render(write_still=True); R = lee_exr(e); os.remove(e)
    k = next(c for c in R if c.endswith('Combined.R'))[:-1]; A = np.stack([R[k + c] for c in 'RGB']); n = next(R[c] for c in R if 'Mist' in c); v = next(c for c in R if c.endswith('Vector.X'))[:-1]; V = np.stack([R[v + c] for c in 'XYZW'])
    h, w = n.shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); a = [V[0], -V[1]]; b = [-V[2], V[3]]      # Blender mide hacia arriba y el vector de después va al revés
    for q, l in ((a, L[0]), (b, L[2])):                    # el zoom de la cámara no lo cuenta Blender: se añade aquí
        z = l[0] / L[1][0]; m = max(w, h); cx, cy = w / 2 - .5 - L[1][1] * m, h / 2 - .5 + L[1][2] * m
        if abs(z - 1) > 1e-6 or l[1:] != L[1][1:]: q[0] = cx + (X + q[0] - cx) * z - X - (l[1] - L[1][1]) * m; q[1] = cy + (Y + q[1] - cy) * z - Y + (l[2] - L[1][2]) * m
    V = np.clip(np.stack(a + b) * 16, -32766, 32766).round().astype(np.int16); v = np.hypot(V[2], V[3]) / 16 / H
    m = sc.world.mist_settings; empaqueta(ruta + '.pel', dict(f=f, H=H, niebla=[m.start, m.depth, 2 if m.falloff == 'INVERSE_QUADRATIC' else 1], lentes=L, vel=[round(float(x), 2) for x in np.percentile(v, (50, 95, 99.5))], mueve=len(_vivos), formas=len(_formas)), c=(log(A) * 4095 + .5).astype(np.uint16), z=(np.clip(n, 0, 1) * 4095 + .5).astype(np.uint16) * 16, v=(np.round(V / 2) * 2).astype(np.int16))
