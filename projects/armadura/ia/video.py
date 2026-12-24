"""Planos en movimiento con Kling 4.5. Primero borrador (480p, 0,049 $/s); solo el que sale bien pasa a final (1080p, 0,197 $/s).

    video.py borrador v2 v6        video.py final v2
"""
import json
import os
import sys

from estilo import I
from hf import OUT, en_paralelo

B, F = '/kling-video/v4.5-preview/image-to-video', '/kling-video/v4.5-preview/finalize-draft'
FISICA = ('Photorealistic live-action film shot, real metal with weight and inertia, precise mechanical motion, natural motion blur, constant black background, one overhead white light, no cuts, '
          'no morphing, no extra pieces appearing from nowhere, no text.')
PLANOS = {
    'v1': dict(ini='g0_m', s=5, p='The empty armoured gauntlet close to the lens flexes its metal fingers by itself, then turns in the air and glides away from the camera towards him. The young man opens his eyes and looks '
                                  'straight into the lens, calm. He raises his left arm out to the side with an open hand, calling the armour. The floating pieces wake up: they rotate slowly in the air with real weight '
                                  'and start gliding towards him from every side. Slow camera push-in, fine dust drifting through the light beam. '),
    'v2': dict(ini='c2_a', fin='c2_finm', s=5, p='A man calmly puts on a high-tech protective sleeve for his arm. In slow motion the four curved metal panels fold inwards on their hinges, one after another, and settle gently around the '
                                                  'forearm; small pistons fold away, thin plates slide over each other and lock into place. The small finger plates glide in along the hand and fit over every finger, from the '
                                                  'knuckles to the tips. The white light lines switch on from the elbow to the wrist and the hand slowly closes. The camera glides along the arm. '),
    'v5': dict(ini='c5_a', fin='c5_z', s=5, p='The man looks into the lens, calm, and breathes in. The two halves of the red chest armour close in front of his chest like two heavy vault doors, slowly and with real weight, while the small '
                                                'pistons and hinges on their inner side fold away. They meet in the middle and lock, and he feels the push. Then the abdomen plates slide in from both sides and lock one after another. The '
                                                'V-shaped white light line runs across the chest and switches on. He breathes out and squares his shoulders. Slow camera push-in. '),
    'v6': dict(ini='c6_k', fin='c6_fin4', s=6, p='The man stares calmly into the lens and blinks once. The helmet assembles around his head in this order: first the two side shells glide in and lock against the sides of his head with small '
                                                  'mechanical movements, then the crown plate comes down over his hair and clicks into place, and at the end the red face plate that waits under his chin rises in front of his face, closes and '
                                                  'locks with the rest of the helmet, leaving only dark steel at the neck. The wide white visor flares up brighter. He slowly lowers his head a little. Slow camera push-in. '),
}


def tarea(n, modo):
    d = PLANOS[n]
    if modo == 'borrador':
        c = dict(prompt=d['p'] + FISICA, image_url=I(d['ini']), duration=d['s'], resolution='480p')
        if 'fin' in d:
            c['end_image_url'] = I(d['fin'])
        return n + '_b', B, c, d['s'] * 0.049
    return n + '_f', F, dict(draft_id=json.load(open(os.path.join(OUT, n + '_b.json')))['id']), d['s'] * 0.197


if __name__ == '__main__':
    en_paralelo([tarea(n, sys.argv[1]) for n in sys.argv[2:]], n=2)
