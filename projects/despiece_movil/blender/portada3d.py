"""La foto de la portada: el móvil reventando en capas y la memoria encendida, pegada a la cámara.  /opt/bpy/bin/python portada3d.py SALIDA [ancho alto muestras] [variante]"""
import os, sys; sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../engine/blender')]
from plan import *
from plato import *
import escena_movil as E
from escena_movil import W, giro, Ve, Qn
s = sys.argv[1]; w, h, m = (int(x) for x in (sys.argv[2:5] or (1080, 1920, 48))); v = sys.argv[5] if len(sys.argv) > 5 else 'b'; limpio(); O = E.monta_movil(); config(w, h, m, False, niebla=O.get('niebla', (6, 45)))
T, YAW, P, A, F, DC, OF, TAM = dict(a=(.36, 26, (-10, -40, 34), (0, -1.5, 5.9), 31.5, 7.2, (.42, -2.02), 1.), b=(.42, 30, (-7, -42, 32), (.4, -1.5, 6.9), 31.5, 6.6, (.30, -1.62), 1.))[v]
E.pon_movil(O, T); Z = O['Z']; O['raiz'].rotation_quaternion = Qn((0, 0, 1), math.radians(YAW)); O['raiz'].location = (0, 0, 0); c = O['cam']; P, A = Ve(P), Ve(A); enfoca(c, P, A, F, DC, 2.8, 0)
q = c.rotation_quaternion; f, r, u = q @ Ve((0, 0, -1)), q @ Ve((1, 0, 0)), q @ Ve((0, 1, 0)); C = P + f * DC + r * OF[0] + u * OF[1]                          # el chip, delante de la cámara, mirando casi de frente
R_ = O['raiz'].rotation_quaternion.inverted(); M_ = Z['mem'].o; M_.location = R_ @ C; M_.rotation_quaternion = R_ @ q @ giro(-24, 20 if v == 'a' else -20, 12 if v == 'a' else -12); M_.scale = (TAM,) * 3; O['mE'].inputs[1].default_value = 6.
O['l_oro'].data.energy = 130; mira(O['l_oro'], C + u * 3.2 + r * 3.4 - f * .6, C); O['l_frio'].data.energy = 60; mira(O['l_frio'], C - r * 4 + u * 1.0 - f * 1.5, C); O['l_esc'].data.energy = 1500; mira(O['l_esc'], W(-9, 26, 22), W(0, 2, 0))
dibuja(s); print('HECHO')
