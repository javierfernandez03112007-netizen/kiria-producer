"""Fotogramas clave del resto: brazos y hombros (3), botas y piernas (4), pecho (5), traje completo (7) y despegue (8). uso: claves_c.py NOMBRE…"""
import sys

from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

CARA = [R('cara_frente'), R('cara_34_izq'), R('cara_34_der')]
f = dict(resolution='2k', aspect_ratio='9:16')
M, K = '/meta/muse-image-2.0/edit', '/kling-image/v4.0/edit'
LUZ = 'The light on his face is hard and comes from straight above, sculpting brow, nose and cheekbones, never flat front light'
CASCO = 'The helmet is the one of image 2: deep red metallic and steel with one single wide horizontal visor band glowing white, no eye slits'


def t(cuerpo, final=''):
    return 'Cinematic photograph. %s %s %s. %s.' % (cuerpo, final, PLATO, CAMARA)


CLAVES = {
    # 4 · botas y piernas: cámara a ras de suelo
    'c4_ini': (M, t('Camera on the floor, very low angle, close on the bare feet and lower legs of a man in slim black trousers. His right foot is stepping forward, heel up, about to enter a single armoured boot that '
                    'stands on the floor split open down the middle like a clam, its inside full of silver mechanics and dark padding. The shin plate and the knee plate of the same leg float in the air just above, '
                    'waiting. The other foot is still bare. Parts of %s (images 1 and 2). No face in frame.' % TRAJE), ['traje_m0', 'traje_m1']),
    'c4_fin': (M, t('Edit image 1, keep the same camera, floor, light and framing. Now both legs are fully armoured up to the thighs: closed boots, shin plates, knee joints and thigh plates of %s (image 2), thin white '
                    'light lines on, both feet planted firmly on the floor, a little dust rising around the soles. No bare skin, no loose parts in the air.' % TRAJE), ['c4_ini', 'traje_m0']),
    # 7 · traje completo, héroe
    'c7_ini': (M, t('Heroic three-quarter low-angle shot from the knees up of a man wearing the complete %s (images 1 and 2), helmet on, chest rising, fists closed at his sides, head slightly lowered. %s. Faint steam leaves '
                    'the joints.' % (TRAJE, CASCO)), ['traje_m0', 'traje_m1']),
    # 8 · despegue
    'c8_ini': (M, t('Full-length low-angle shot of a man wearing the complete %s (images 1 and 2), helmet on, knees slightly bent and arms angled down with open palms, hovering one hand-width above the floor. Intense '
                    'white-blue jets of light push down from the soles of both boots, lighting the concrete, blowing dust and mist outwards in a ring. %s.' % (TRAJE, CASCO)), ['traje_m0', 'traje_m1']),
    # 6 · casco: retrato medio con la luz de puesto_m y las piezas del casco separadas alrededor
    'c6_m1': (M, None, None),
    'c6_m2': (M, None, None),
    'c6_k': (K, None, None),
}
_C6 = ('Cinematic portrait photograph, 85 mm lens at eye level, head and armoured shoulders, seen exactly from the front. Image 1 is the scene to follow: same armour, same hard overhead cinema light, same contrast and same '
       'natural proportions. The man is %s (his real face is in images 2 to 4). His head is SMALL compared with the wide armoured shoulders: the face takes less than a third of the picture width, with a lot of black '
       'space above and around it. He looks straight into the lens, jaw set, calm. %s. Around his head, clearly separated from it and floating without touching, hang the five loose parts of ONE helmet: the crown plate '
       'above his hair, the left and right side plates beside his ears, the back shell behind his head, and in front, just below his chin, the red face plate with one wide horizontal white visor band (helmet design from '
       'image 5). The insides of the parts show silver mechanics. The whole face is visible and uncovered. The chest has no circle. The background is pure black with a soft beam of light from above.' % (QUIEN, LUZ))
for _n, _r in (('c6_m1', M), ('c6_m2', M), ('c6_k', K)):
    CLAVES[_n] = (_r, _C6 + ' ' + CAMARA + '.' + (' Slightly lower camera, chin a little lowered, eyes intense.' if _n == 'c6_m2' else ''),
                  ['puesto_m', '@cara_frente', '@cara_34_izq', '@cara_34_der', 'traje_m1'])

CLAVES['c6_fin'] = (M, 'Edit image 1. Keep the same photograph: identical camera, framing, armour, shoulders, black background, overhead light, haze and grain. Only change this: the helmet is now completely closed around the '
                    'head, all its parts locked together with fine panel gaps, exactly the helmet of image 2, deep red metallic and steel, with one single wide horizontal visor band glowing white and no eye slits. The red face '
                    'plate with the visor has moved up from under the chin and covers the face. The metal covers the whole head and neck, and the air around the head is empty. Same head size and same position.',
                    ['c6_m1', 'traje_m1'])


def pide(n):
    ruta, p, refs = CLAVES[n]
    return n, ruta, dict(prompt=p, image_urls=[R(r[1:]) if r[0] == '@' else I(r) for r in refs], **f)


if __name__ == '__main__':
    en_paralelo([pide(n) for n in sys.argv[1:]], n=2)
