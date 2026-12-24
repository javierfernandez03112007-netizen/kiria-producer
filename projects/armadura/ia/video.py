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
    'v2': dict(ini='c2_a', fin='c2_finm', s=5, p='Slow-motion macro. The four metal segments swing inwards on their hinges one after another and wrap around the forearm; small inner pistons fold, plates slide over each other '
                                                  'and lock, the arm recoils slightly with each impact. Then the finger plates fly in and clamp on every finger from the knuckles to the tips. The white light lines switch '
                                                  'on from the elbow to the wrist and the hand closes into a fist. The camera glides slowly along the arm. '),
    'v6': dict(ini='c6_ini', fin='c6_fin', s=6, p='He keeps staring into the lens and blinks once. The helmet closes around his head piece by piece: the back shell moves in, the side plates swing to his ears, the crown slides '
                                                  'over his hair, the jaw guard rises and locks. Last, the red face plate slides down over his face and the wide visor lights up white. Slow camera push-in. '),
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
