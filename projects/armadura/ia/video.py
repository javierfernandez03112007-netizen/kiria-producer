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
    'v7': dict(ini='c7_ini', fin='c7_fin', s=3, p='The armoured figure breathes in, the chest plates rise and small flaps on the shoulders and forearms open and close to release steam. He clenches both fists with a metallic click, then lifts '
                                                 'his head and looks straight into the lens; the visor and every light line flare up brighter. Slow low-angle camera orbit around him. '),
    'v8': dict(ini='c8_ini', fin='c8_fin', s=4, p='The armoured figure hovers for an instant with the jets roaring under the boots, bends the knees and shoots straight up out of the top of the picture in one powerful acceleration. The shock wave '
                                                 'pushes a ring of dust and mist outwards over the floor and the camera shakes. The empty stage remains, dust falling slowly through the beam of light. '),
    'v10': dict(ini='c10_ini', fin='c10_fin', s=4, p='Seen from straight above, the armoured figure flies up towards the camera at great speed, fist forward, jets behind the boots, the lit floor getting smaller far below. He comes closer and '
                                                   'closer until the glowing white visor of the helmet fills the whole picture. '),
    'v6': dict(ini='c6_k', fin='c6_fin4', s=6, p='The man stares calmly into the lens and blinks once. The helmet assembles around his head in this order: first the two side shells glide in and lock against the sides of his head with small '
                                                  'mechanical movements, then the crown plate comes down over his hair and clicks into place, and at the end the red face plate that waits under his chin rises in front of his face, closes and '
                                                  'locks with the rest of the helmet, leaving only dark steel at the neck. The wide white visor flares up brighter. He slowly lowers his head a little. Slow camera push-in. '),
}
# segunda versión (24-12): levita, el dron persigue al guante, las piezas chocan y se montan rápido, cara abierta, impulso en las manos, aterriza y se enciende kiria.ai
RAPIDA = ('Photorealistic live-action film shot from a big-budget action movie, real metal with weight and inertia, fast and powerful, natural motion blur, black background, one overhead white light, one continuous take with no cuts, '
          'no morphing, parts keep their shape, no text.')
PLANOS.update({
    'n1': dict(ini='d1_ini_2', fin='d1_fin', s=3, fis=RAPIDA, p='The young man floats weightless in mid-air inside the beam of light, drifting and swaying slowly as if under water, his hair, sleeves and trousers waving, his feet far above the floor. '
               'Then he opens his eyes, looks straight into the lens and in one quick decisive move throws his left arm out to the side with an open hand; a shock wave of dust bursts outwards from his body and his hair is blown '
               'back. He never touches the floor. The camera rises slowly and pushes in towards him. '),
    'n1b': dict(ini='d1_arco_2', fin='d1_fin', s=3, fis=RAPIDA, p='The young man is already moving from the very first frame: weightless, arched back with the chest lifted to the light, he drifts and turns slowly in the air like a body under deep water, '
                'arms and legs trailing, hair and shirt waving, dust rising through the beam. In one continuous smooth motion an invisible force swings his body upright in mid-air, his head comes forward, he opens his eyes and looks '
                'straight into the lens, and he throws his left arm out to the side with an open hand; a shock wave of dust bursts outwards from his body and blows his hair back. His feet never touch the floor. The camera moves '
                'all the time, circling slowly around him and pushing in. '),
    'n2': dict(ini='d2_ini', fin='d2_fin_2', s=5, fis=RAPIDA, p='One continuous FPV racing-drone shot at tremendous speed. The camera is locked right behind the flying armoured glove and chases it over the endless polished black floor: the jet burns at the '
               'back of the glove, reflections and light streaks rush past below, mist parts to both sides, the glove shakes and banks a little with the speed. Far away a man floats inside a vertical beam of light; he grows and '
               'grows as we race straight towards him, until he is right in front of us, floating in the air, leaning back, with his left arm stretched out and his open hand reaching for the glove. The glove stays in the '
               'foreground the whole time and in the last instant spreads its metal fingers, a hand away from his hand. '),
    'n3': dict(ini='c2_v', fin='c2_finm', s=3, fis=RAPIDA, p='Very fast. The flying red metal plates slam onto the forearm one after another from both sides, each one with a burst of sparks and a jolt of the arm; they turn, fold and lock together with small '
               'steel ribs and screws that spin tight. The metal finger plates snap over every finger from the knuckles to the tips. Then the white light lines switch on from the elbow to the wrist and the hand closes into a '
               'firm fist, sparks still falling. The camera shakes with each hit and glides along the arm. '),
    'n6': dict(ini='c3_v', fin='c3_fin', s=3, fis=RAPIDA, p='Very fast. The heavy red shoulder piece and a curved red plate have just slammed onto his arm in bursts of sparks and the blow shakes him; the other plates and steel ribs arrive from the left at brutal speed '
               'and hit the upper arm, the elbow and the forearm one after another, each with sparks and a jolt; they unfold, slide over each other and lock tight, screws spin. The metal glove snaps over his bare hand finger by '
               'finger and the hand closes into a firm fist, the white light line along the forearm switches on. He clenches his teeth, holds the arm firm, then his face relaxes, sure of himself. Smoke and sparks fall. The '
               'camera shakes with every hit and pushes in. '),
    'n5': dict(ini='d5_ini', fin='d5_fin', s=3, fis=RAPIDA, p='Seen from the floor. The man floats in the air and the split halves of the armoured boots and the red shin plates slam onto his feet and lower legs from both sides, one after another, very fast, each one '
               'with a burst of sparks and a kick of the leg; they close like clamps, plates slide over each other and lock, screws spin tight, the white light lines switch on. Then the nozzles in the soles ignite with a flash, '
               'jets of white-blue light push down and a ring of dust races over the floor towards the camera. '),
    'n4': dict(ini='d4_ini', fin='d4_fin', s=5, fis=RAPIDA, p='The man levitates in mid-air while a storm of red and steel armour parts flies at him from every side like meteors, with glowing trails. They slam one after another into his thighs, knees, hips and left '
               'shoulder; every hit throws a burst of white sparks and shakes his body, he grits his teeth and holds; the parts unfold, wrap around him and lock very fast, light lines switching on one by one. At the end he '
               'floats upright with armoured legs and arms, clenches his fists and lifts his chin, looking into the lens while the last sparks fall. The camera circles around him quickly from below. '),
    'n8': dict(ini='c5_v', fin='c5_z', s=4, fis=RAPIDA, p='Very fast. The first red chest plate has just hit his chest with sparks; the second half slams in from the other side and pushes him back, he grits his teeth; the belly plates and the steel side parts fly in '
               'from below and from both sides and lock one after another with sparks and small jolts; hinges fold, screws spin tight, plates slide over each other until the chest is one solid armour. The wide V-shaped white '
               'light line runs across the chest and switches on. He breathes out, squares his shoulders and lifts his chin, looking into the lens. Camera push-in, shaking slightly with every hit. '),
    'n10': dict(ini='d9_v', fin='d9_ini', s=3, fis=RAPIDA, p='Very fast. The separate parts of the helmet slam shut around his head from both sides and from behind: first the chin guard on the collar with sparks, then the two side shells clamp together over his ears with a '
                'hard jolt that shakes his head, then the red crown drops from above and locks, its front plate staying raised so that the whole face stays open and visible. Latches turn, small steel parts fold in, a few sparks '
                'fall. He keeps his eyes on the lens, blinks once and calms down with the hint of a smile. Slow camera push-in, shaking with each hit. '),
    'n9': dict(ini='d9_ini', fin='c6_fin4', s=4, fis=RAPIDA, p='The man looks straight into the lens from the open helmet, calm and sure of himself, breathes in and blinks once, with the hint of a smile; his head moves slightly. Then the raised red front plate of the helmet swings '
               'down on its hinges in one quick heavy move, covers his face and locks with a small jolt; tiny latches at the temples turn. The wide white visor flickers and lights up at full power, spilling light on the armour. He '
               'lowers his head a little, staring at the lens. Slow camera push-in. '),
    'n11': dict(ini='d11_ini', fin='c8_fin', s=4, fis=RAPIDA, p='The armoured figure hovers in the air on four roaring jets of white-blue light, two under the boots and two that come out of the palms of his hands; he balances with small moves of the wrists, the jets blow dust '
               'and mist over the floor. He bends his knees, pushes both palms down, the four jets flare up blinding white and he shoots straight up out of the top of the picture in one brutal acceleration, leaving a trail of '
               'light and vapour. The shock wave races over the floor towards the camera, which shakes. The empty stage remains, dust falling through the beam of light. '),
    'n12': dict(ini='d12_ini', fin='d12_fin', s=3, fis=RAPIDA, p='Aerial chase at night above the clouds. The armoured figure flies towards us at tremendous speed with his arms stretched back, the jets of his palms and boots roaring, vapour streaking over his shoulders; he '
               'corrects his course with small moves of the hands, rolls on his own axis and rushes past very close to the camera. The clouds light up and tear apart behind him. The aircraft camera shakes. '),
    'n13': dict(ini='d13_ini', fin='d13_fin_4', s=4, fis=RAPIDA, p='The armoured figure drops from the sky like a meteor and lands on one knee with his right fist: the concrete floor bursts into a star of cracks, chunks jump up, a ring of dust and smoke rolls outwards and '
               'the camera shakes hard. He stays down for an instant with the head lowered. Then he slowly raises his head and stares into the lens, the visor flares up, and behind him the huge steel letters flicker and light up '
               'in white, one after another, shining through the smoke. '),
})


def tarea(n, modo):
    d = PLANOS[n]
    if modo == 'borrador':
        c = dict(prompt=d['p'] + d.get('fis', FISICA), image_url=I(d['ini']), duration=d['s'], resolution='480p')
        if 'fin' in d:
            c['end_image_url'] = I(d['fin'])
        return n + '_b', B, c, d['s'] * 0.049
    if modo == 'pro':
        c = dict(prompt=(d['p'] + d.get('fis', FISICA))[:2500], image_url=I(d['ini']), duration=d['s'], sound='off')
        if 'fin' in d:
            c['last_image_url'] = I(d['fin'])
        return n + '_p', P, c, d['s'] * 0.0962
    return n + '_f', F, dict(draft_id=json.load(open(os.path.join(OUT, n + '_b.json')))['id']), d['s'] * 0.197


if __name__ == '__main__':
    en_paralelo([tarea(n, sys.argv[1]) for n in sys.argv[2:]], n=2)
