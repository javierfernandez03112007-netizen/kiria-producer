"""Primera comprobación: ¿se le reconoce? Javi de negro en el plató y Javi con el traje puesto, sin casco, con dos modelos."""
from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

CARA = [R('cara_frente'), R('cara_34_izq'), R('cara_34_der'), R('cuerpo')]
BASE = ('Full-length photograph of %s, wearing %s. He stands upright and still facing the camera, feet shoulder-width apart, arms relaxed slightly away from his body, chin level, calm '
        'intense look straight into the lens. Whole body visible from head to toes with some space above. %s. %s.' % (QUIEN, ROPA, PLATO, CAMARA))
PUESTO = ('Photograph from the thighs up of %s (images 1 to 4), wearing %s (images 5 and 6). His head is uncovered: no helmet, his whole real face and hair visible, the armoured collar around his neck. '
          'The suit fits his slim athletic body closely, human proportions. He looks straight into the lens, calm and intense. %s. %s.' % (QUIEN, TRAJE, PLATO, CAMARA))
f = dict(resolution='2k', aspect_ratio='9:16')
if __name__ == '__main__':
    en_paralelo([
        ('base_k', '/kling-image/v4.0/edit', dict(prompt=BASE, image_urls=CARA, **f)),
        ('puesto_k', '/kling-image/v4.0/edit', dict(prompt=PUESTO, image_urls=CARA + [I('traje_m0'), I('traje_m1')], **f)),
        ('base_m', '/meta/muse-image-2.0/edit', dict(prompt=BASE, image_urls=CARA, **f)),
        ('puesto_m', '/meta/muse-image-2.0/edit', dict(prompt=PUESTO, image_urls=CARA + [I('traje_m0'), I('traje_m1')], **f)),
    ], n=2)
