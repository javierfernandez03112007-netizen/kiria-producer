"""Diseño del traje (propio: rojo metalizado + grafito y acero, líneas de luz blanca, visera en banda). Sin fotos de Javi."""
from hf import en_paralelo

TRAJE = ('an ORIGINAL powered exoskeleton armour, not from any film or comic: deep candy-red metallic automotive paint with real clear-coat reflections on the main '
         'plates, dark graphite and brushed bare-steel secondary plates, exposed silver micro-mechanics in the joints (tiny pistons, hinges, cables, machined screws), '
         'crisp panel gaps, thin straight white light lines running along the edges, a wide horizontal V-shaped split-line across the chest with no circle and no emblem, '
         'layered shoulder plates, slim athletic proportions, faint micro-scratches and fingerprints that prove it is real metal')
FOTO = ('Photograph, not a render: full-frame cinema camera, 50 mm lens, pure black studio, one hard white light straight overhead just out of frame, light falloff into '
        'total black, subtle haze in the light, natural film grain, no text, no logos, no gold, no weapons.')
CASCO = 'The helmet is smooth and angular, with a single continuous horizontal band visor glowing soft white, no eye slits, no face-like mask.'

LISTA = []
for k, extra in enumerate(('standing upright facing the camera, arms slightly away from the body, seen from head to feet',
                           'three-quarter view from the knees up, one gauntlet raised towards the camera with the fingers open')):
    p = 'A person wearing %s, %s. %s %s' % (TRAJE, extra, CASCO, FOTO)
    LISTA.append(('traje_k%d' % k, '/kling-image/v4.0/text-to-image', dict(prompt=p, resolution='2k', aspect_ratio='9:16')))
    LISTA.append(('traje_m%d' % k, '/meta/muse-image-2.0/text-to-image', dict(prompt=p, resolution='2k', aspect_ratio='9:16')))
if __name__ == '__main__':
    en_paralelo(LISTA)
