"""Mira el modelo suelto.  /opt/bpy/bin/python ver.py mesa|entero|torre SALIDA [w h m] [az el dist campo x y z]"""
from auricular import *
from plan import *
import time
q = sys.argv[1:]; w, h, m = (int(x) for x in (q[2:5] or (540, 960, 12))); C = [float(x) for x in q[5:12]] or [0, 78, 60, 30, 0, 0, 0]; limpio(); t0 = time.time(); Z, M = construye(); liso_oscuro(); g, L = luces(); g.rotation_euler = (0, 0, math.radians(C[0])); print('construido', round(time.time() - t0, 1))
if q[0] == 'mesa':
    for n, z in Z.items():
        a = math.radians(angulo(n)) if n in FUERA + DENTRO else 0; r = R1 if n in FUERA else R2 if n in DENTRO else 0
        z.o.location = (r * math.sin(a), -r * math.cos(a), z.alto); z.o.rotation_quaternion = Eu((0, 0, a)).to_quaternion() @ z.QM
        if n in ('micro1', 'micro2'): z.o.location = z.o.location + Ve((0, 0, -50))
elif q[0] == 'torre':
    for i, n in enumerate(reversed(TORRE)): z = Z[n]; z.o.location = (0, 0, 2 + i * 2.2)
elif q[0] == 'entero': [setattr(z.o, 'location', z.P + Ve((0, 0, 10))) for z in Z.values()]
elif q[0] == 'suelta': [setattr(c, 'hide_render', n not in q[12].split(',')) for n, z in Z.items() for c in [z.o, *z.o.children_recursive]]
c = camara(); az, el, d = math.radians(C[0]), math.radians(C[1]), C[2]; c.rotation_mode = 'QUATERNION'; R_ = Eu((0, 0, az)).to_quaternion() @ Eu((math.pi / 2 - el, 0, 0)).to_quaternion(); c.rotation_quaternion = R_; c.location = Ve(C[4:7]) + R_ @ Ve((0, 0, d)); c.data.lens = 18 / math.tan(math.radians(C[3]) / 2); c.data.dof.focus_distance = d; c.data.dof.aperture_fstop = .22
config(w, h, m, False, niebla=(5, 90)); t0 = time.time(); dibuja(q[1]); print('dibujado', round(time.time() - t0, 1), 's')
