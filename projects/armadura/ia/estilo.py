"""Textos comunes: quién, qué traje, qué luz. Todo el vídeo sale de aquí para que cada plano sea la misma persona, el mismo traje y el mismo plató."""
import os

from hf import OUT, subir

R = lambda n: subir(os.path.join(OUT, 'refs', n + '.jpg'))
def I(n):
    r = os.path.join(OUT, n + '.png')
    return subir(r) if os.path.exists(r) else 'FALTA ' + n



QUIEN = ('the exact same young man as in the reference photos: identical face, bone structure, nose, lips, dark brown eyes, thick dark eyebrows, tan olive skin with visible pores, '
         'thin dark moustache and small goatee, voluminous dark wavy hair swept up and back. Do not beautify, do not age, do not change his features. No earphones, no jewellery')
ROPA = 'plain matte black tight long-sleeve top and plain black slim trousers, bare feet, no print and no logo anywhere'
PLATO = ('Pure black studio, infinite darkness around him, bare polished black concrete floor with a faint soft reflection, no fabric, no water. ONE hard white light straight overhead, its source out of frame, '
         'falling on his hair, brow, cheekbones and shoulders, with deep natural shadows under the chin and in the eye sockets, thin haze in the beam')
CAMARA = ('Real photograph from a feature film, large-format cinema camera, 50 mm anamorphic lens, T2, true skin texture, fine film grain, restrained contrast grade, sharp focus. '
          'Not a render, not CGI, not an illustration. No text, no logos, no watermark, no gold, no weapons')
TRAJE = ('the armour from the reference images, copied exactly: deep candy-red metallic clear-coat plates, dark graphite and brushed steel secondary plates, exposed silver micro-mechanics '
         'in the joints, thin white light lines, the wide V-shaped light line across the chest, layered shoulder plates, tiny scratches. No circle on the chest')
