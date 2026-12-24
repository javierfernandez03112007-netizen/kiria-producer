"""Fotogramas clave de los planos 1 (gancho), 2 (antebrazo) y 6 (casco). uso: claves_a.py inicio|final"""
import sys

from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

CARA = [R('cara_frente'), R('cara_34_izq'), R('cara_34_der')]
f = dict(resolution='2k', aspect_ratio='9:16')
K = '/kling-image/v4.0/edit'
PROP = 'Natural adult anatomy: the head is one eighth of his height, broad shoulders, long legs'
LUZ = 'The light on his face matches the scene: hard, from straight above, sculpting the brow, nose and cheekbones, never flat front light'

GANCHO = ('Cinematic full-length photograph. In the centre stands %s (face from images 1 to 3), wearing %s. His eyes are closed, chin slightly lowered, arms relaxed, utterly calm. '
          'All around him, frozen in mid-air, float about twenty separate pieces of %s (design from images 4 and 5), not yet worn: two open forearm shells, gloves, shoulder plates, the '
          'chest plate opened in two halves, abdomen segments, thigh and shin plates, boots opened down the middle, and the helmet hovering by his side. Each piece hangs at a different '
          'distance and angle, a few very close to the lens and softly out of focus, the insides showing silver mechanics, every one lit by the same overhead white light against pure black. '
          'No piece touches him, no strings, no hands. %s. %s. %s. %s.' % (QUIEN, ROPA, TRAJE, PROP, LUZ, PLATO, CAMARA))
BRAZO = ('Extreme cinematic close-up photograph of a young man\'s bare right forearm and open hand, tan olive skin, visible veins and fine hairs, the black tight sleeve pushed up to the elbow. '
         'The arm enters from the lower left corner and reaches diagonally up to the upper right, palm turned slightly up, fingers spread, strong and tense. Around the forearm, one hand-width away and '
         'not touching the skin, hovers the forearm gauntlet of %s (design from images 1 and 2), split open lengthwise into four long curved segments like petals, joined by tiny silver hinges, '
         'its inside packed with fine silver mechanics, pistons and dark padding, about to close. Behind it, small finger armour pieces float in a line towards the hand, out of focus. '
         'Only this one arm is in frame, no face. %s. %s.' % (TRAJE, PLATO, CAMARA))
CASCO = ('Tight cinematic close-up photograph, head and collar only, of the man in image 1: %s (images 1 to 4). He wears the armoured collar and shoulder plates of image 1. He looks straight into the lens, '
         'jaw set, breathing. Around his head, a hand-width away and not touching him, hover the separated pieces of the helmet from image 5, deep red metallic and steel: the back shell behind his head, two side '
         'plates by his ears, the crown plate above his hair, the jaw guard below his chin, their insides showing silver mechanics, all about to close. The whole face stays visible. '
         'His head is centred with room around it. %s. %s. %s.' % (QUIEN, LUZ, PLATO, CAMARA))

INICIO = [
    ('c1_ini', K, dict(prompt=GANCHO, image_urls=CARA + [I('traje_m0'), I('puesto_k')], **f)),
    ('c2_ini', K, dict(prompt=BRAZO, image_urls=[I('traje_m1'), I('traje_m0')], **f)),
    ('c6_ini', K, dict(prompt=CASCO, image_urls=[I('puesto_k')] + CARA + [I('traje_m1')], **f)),
]
MISMA = 'Edit image 1. Keep the same photograph: identical camera, framing, lens, pose, black background, overhead light, haze and grain. Only change what follows. '
def finales():
    l = [
        ('c2_fin', K, dict(prompt=MISMA + 'The gauntlet has now closed: its four segments are locked tight around the forearm with crisp panel gaps, and the hand wears the complete armoured glove of image 2, '
                           'every finger covered with articulated red and steel plates, the fingers curled into a firm fist. The thin white light lines along the forearm are lit. The metal covers '
                           'everything from the elbow to the fingertips and the air around the arm is empty.', image_urls=[I('c2_a'), I('traje_m1')], **f)),
        ('c2_finm', '/meta/muse-image-2.0/edit', None),
        ('c6_fin', K, dict(prompt=MISMA + 'The helmet is now completely closed around his head: every piece locked together with fine panel gaps, exactly the helmet of image 2, deep red metallic and steel, one wide '
                           'horizontal visor band glowing white, no eye slits. The metal covers the whole head and the air around it is empty. Same size and position of the head.',
                           image_urls=[I('c6_ini'), I('traje_m1')], **f)),
    ]
    l[1] = (l[1][0], l[1][1], l[0][2])      # el mismo antebrazo cerrado, con Muse
    return l


if __name__ == '__main__':
    l = INICIO if sys.argv[1] == 'inicio' else finales()
    en_paralelo([x for x in l if len(sys.argv) < 3 or x[0] in sys.argv[2:]], n=2)
