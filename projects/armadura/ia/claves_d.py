"""Idea de Javi (24-12): que las piezas NO estén ya puestas: llegan volando, chocan contra el cuerpo y se montan rápido. Fotos iniciales nuevas (el instante del choque) para los mismos
finales de siempre, así que solo hay que rehacer el vídeo de cada plano. uso: claves_d.py NOMBRE…"""
import sys

from estilo import I, R, TRAJE
from hf import en_paralelo

f = dict(resolution='2k', aspect_ratio='9:16')
M = '/meta/muse-image-2.0/edit'
IGUAL = 'Edit image 1. Keep the same photograph: same person, same camera, same framing, same single hard light from above, same black background, same film grain. Change only the moment: '
RAPIDO = ('with strong directional motion blur, tiny sparks and dust trails behind them. Nothing floats calmly: everything is fast, heavy and metallic. Real photograph frozen in the middle of the action, not a render')

CLAVES = {
    'c5_v': (M, IGUAL + 'his chest and belly are uncovered, only the plain black long-sleeve shirt, and the big red chest armour of image 2, split in several separate plates, is slamming into him right now. The first '
             'half of the chest plate has just hit his chest with a burst of small white sparks and dust; the shirt ripples from the blow, his shoulders are pushed slightly back, jaw clenched, hair moved by the air, eyes '
             'open looking into the lens. The other half, the belly plates and a few steel parts of %s are still flying in from both sides and from below, a hand away from his body, %s.' % (TRAJE, RAPIDO),
             ['c5_a', 'c5_z', '@cara_frente']),
}

if __name__ == '__main__':
    en_paralelo([(n, CLAVES[n][0], dict(prompt=CLAVES[n][1], image_urls=[R(x[1:]) if x[0] == '@' else I(x) for x in CLAVES[n][2]], **f), 0.010) for n in sys.argv[1:]])
