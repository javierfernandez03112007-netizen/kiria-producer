"""Planos en movimiento con Kling 4.5. Primero borrador (480p, 0,049 $/s); solo el que sale bien pasa a final (1080p, 0,197 $/s).

    video.py borrador v2 v6        video.py final v2        video.py pro v4
"""
import json
import os
import sys

from estilo import I
from hf import OUT, en_paralelo

B, F = '/kling-video/v4.5-preview/image-to-video', '/kling-video/v4.5-preview/finalize-draft'
P = '/kling-video/v3.0/pro/image-to-video'      # 1080p directo, sin sonido: 0,0962 $/s (la mitad que el final de 4.5, pero sin borrador)
FISICA = ('Photorealistic live-action film shot, real metal with weight and inertia, precise mechanical motion, natural motion blur, constant black background, one overhead white light, no cuts, '
          'no morphing, no extra pieces appearing from nowhere, no text.')
PLANOS = {
    'v1': dict(ini='g0_m', s=5, p='The empty armoured gauntlet close to the lens flexes its metal fingers by itself, then turns in the air and glides away from the camera towards him. The young man opens his eyes and looks '
                                  'straight into the lens, calm. He raises his left arm out to the side with an open hand, calling the armour. The floating pieces wake up: they rotate slowly in the air with real weight '
                                  'and start gliding towards him from every side. Slow camera push-in, fine dust drifting through the light beam. '),
    'v2': dict(ini='c2_a', fin='c2_finm', s=5, p='A man calmly puts on a high-tech protective sleeve for his arm. In slow motion the four curved metal panels fold inwards on their hinges, one after another, and settle gently around the '
                                                  'forearm; small pistons fold away, thin plates slide over each other and lock into place. The small finger plates glide in along the hand and fit over every finger, from the '
                                                  'knuckles to the tips. The white light lines switch on from the elbow to the wrist and the hand slowly closes. The camera glides along the arm. '),
    'v3': dict(ini='c3_m', fin='c3_fin', s=4, p='The man holds out his arm and follows it with his eyes. The open metal sleeve closes around his forearm and locks. One after another, the elbow part, the upper-arm part and the layered shoulder '
                                                'part fly in fast, turn in the air and lock onto the arm with a small recoil of his body; armoured finger plates cover his hand and he closes it in a firm fist. Slow camera move around him. '),
    'v4': dict(ini='c4_ini', fin='c4_fin2', s=5, p='The bare foot steps down into the open metal boot with the full weight of the body. The tongue of the boot swings shut over the instep, side clamps turn and lock, small pistons press. Then the '
                                                'red and steel shin part slides down along the leg and locks with the boot. The white light line switches on and a ring of dust jumps from the floor. Low camera, slow push-in. '),
    'v9': dict(ini='c9_a', fin='c9_z', s=4, p='Seen from behind, the man stands still and breathes. The floating steel vertebrae fly in one by one from the waist up to the neck and lock onto his spine like a zip closing, each one with a small '
                                             'push. Then the two red shoulder-blade plates swing in like doors and lock. The white light line runs up along the spine. Slow camera push-in. '),
    'v5': dict(ini='c5_a', fin='c5_z', s=5, p='The man looks into the lens, calm, and breathes in. The two halves of the red chest armour close in front of his chest like two heavy vault doors, slowly and with real weight, while the small '
                                                'pistons and hinges on their inner side fold away. They meet in the middle and lock, and he feels the push. Then the abdomen plates slide in from both sides and lock one after another. The '
                                                'V-shaped white light line runs across the chest and switches on. He breathes out and squares his shoulders. Slow camera push-in. '),
    'v7': dict(ini='c7_ini', fin='c7_fin', s=4, p='The armoured figure breathes in, the chest plates rise and small flaps on the shoulders and forearms open and close to release steam. He clenches both fists with a metallic click, then lifts '
                                                 'his head and looks straight into the lens; the visor and every light line flare up brighter. Slow low-angle camera orbit around him. '),
    'v8': dict(ini='c8_ini', fin='c8_fin', s=4, p='The armoured figure hovers for an instant with the jets roaring under the boots, bends the knees and shoots straight up out of the top of the picture in one powerful acceleration. The shock wave '
                                                 'pushes a ring of dust and mist outwards over the floor and the camera shakes. The empty stage remains, dust falling slowly through the beam of light. '),
    'v10': dict(ini='c10_ini', fin='c10_fin', s=4, p='Seen from straight above, the armoured figure flies up towards the camera at great speed, fist forward, jets behind the boots, the lit floor getting smaller far below. He comes closer and '
                                                   'closer until the glowing white visor of the helmet fills the whole picture. '),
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
    if modo == 'pro':
        c = dict(prompt=(d['p'] + FISICA)[:2500], image_url=I(d['ini']), duration=d['s'], sound='off')
        if 'fin' in d:
            c['last_image_url'] = I(d['fin'])
        return n + '_p', P, c, d['s'] * 0.0962
    return n + '_f', F, dict(draft_id=json.load(open(os.path.join(OUT, n + '_b.json')))['id']), d['s'] * 0.197


if __name__ == '__main__':
    en_paralelo([tarea(n, sys.argv[1]) for n in sys.argv[2:]], n=2)
