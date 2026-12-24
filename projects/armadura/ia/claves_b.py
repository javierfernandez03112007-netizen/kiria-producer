"""Gancho, segunda vuelta: UN solo traje desmontado (sin piezas repetidas). Composiciones baratas con Muse; la buena se afina con la cara."""
import sys

from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

CARA = [R('cara_frente'), R('cara_34_izq'), R('cara_34_der')]
f = dict(resolution='2k', aspect_ratio='9:16')
PIEZAS = ('EXACTLY ONE complete suit taken apart, each part appears only once: one helmet, one chest plate, one back plate, one pelvis plate, a left and a right shoulder plate, a left and a right forearm '
          'gauntlet with its glove, a left and a right thigh plate, a left and a right shin plate with its boot. No duplicated parts: never two helmets, never two chest plates')
VARIAS = (
    'The parts hang in a loose three-dimensional ring around him, some behind him in the dark, some beside him, one gauntlet very close to the lens on the lower right, large and softly out of focus. '
    'Wide full-length shot, camera at chest height',
    'The parts are exploded outwards from his body along the exact place where each one belongs: helmet above and behind his head, shoulder plates out to the sides of his shoulders, chest plate floating in '
    'front and to the left, gauntlets out beyond his hands, thigh and shin plates beside each leg, boots by his feet. Full-length shot from a slightly low camera',
    'The parts drift out of total darkness towards him from every side, the nearest ones lit, the farthest ones only a thin white rim of light. The helmet floats closest to the camera at the bottom centre-left, '
    'seen from behind and out of focus. Full-length shot, slightly low camera',
)


def gancho(v):
    return ('Cinematic full-length photograph. In the centre stands %s (face from images 1 to 3), wearing %s. His eyes are closed, chin slightly lowered, arms relaxed, utterly calm. Natural adult anatomy, the head is '
            'one eighth of his height. Around him, frozen in mid-air, floats %s, of %s (design from images 4 and 5; the helmet is the one of image 5 with one wide horizontal white visor band). %s. The parts are empty '
            'metal shells, their insides show silver mechanics; no part touches him, no strings. %s. %s.' % (QUIEN, ROPA, PIEZAS, TRAJE, v, PLATO, CAMARA))


if __name__ == '__main__':
    refs = CARA + [I('traje_m0'), I('traje_m1')]
    en_paralelo([('g%d_m' % k, '/meta/muse-image-2.0/edit', dict(prompt=gancho(v), image_urls=refs, **f)) for k, v in enumerate(VARIAS)], n=2)
