"""Segunda versión (Javi, 24-12): levitando; una cámara dron persigue al guante desde lejos hasta que choca con él; las piezas llegan volando, chocan con chispas y se montan; acaba con la cara abierta, el casco se
cierra, sale volando con el impulso en las manos, aterriza y aparece kiria.ai. Fotos clave nuevas. uso: claves_e.py NOMBRE…   (un nombre acabado en _2, _3… repite la misma receta para elegir)"""
import re
import sys

from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

f = dict(resolution='2k', aspect_ratio='9:16')
M, K = '/meta/muse-image-2.0/edit', '/kling-image/v4.0/edit'
CARA = ['@cara_frente', '@cara_34_izq', '@cara_34_der']
LUZ = 'The light on him is hard and comes from straight above, sculpting brow, nose, cheekbones and shoulders, never flat front light'
CASCO = 'The helmet is deep red metallic and steel with ONE single wide horizontal visor band glowing white, no eye slits, no gold'
IGUAL = 'Edit image 1. Keep the same photograph: same person, same camera, same framing, same light, same background, same haze and film grain. Change only the moment: '
CHOQUE = ('Everything that flies has strong directional motion blur, white-hot sparks and trails of dust. Nothing floats calmly: it is fast, heavy, metallic. Real photograph frozen in the middle of the action, not a render')
CHORRO = 'intense white-blue jets of light and heat haze, very bright at the nozzle and fading quickly'


def t(cuerpo):
    return 'Cinematic photograph, vertical. %s. %s. %s.' % (cuerpo, PLATO, CAMARA)


CLAVES = {
    # 1 · levita con los ojos cerrados → abre los ojos y llama a la armadura
    'd1_ini': (M, t('Full-length shot from a slightly low camera. %s (face from images 1 to 3, build from image 4), wearing %s. He LEVITATES in mid-air, weightless, about one and a half metres above the floor: upright and relaxed as if '
                    'under water, head tilted slightly back, eyes closed, arms floating a little away from the body with open hands, bare feet hanging with the toes pointing down; nothing holds him, no wires. His dark hair and '
                    'the hem of his shirt drift upwards. Far below his feet, on the black floor, a round pool of white light with his small soft shadow makes the empty gap of air obvious. Dust and tiny pebbles rise slowly '
                    'around him through the beam. He fills about two thirds of the height of the picture. %s' % (QUIEN, ROPA, LUZ)), CARA + ['@cuerpo']),
    # arranque en movimiento (la primera versión, de pie y quieto, no se movía hasta 1,5 s): arqueado hacia atrás, como si algo invisible lo levantara por el pecho
    'd1_arco': (M, 'Edit image 1. Keep exactly the same photograph: same young man, same black clothes, same camera and distance, same black studio, same overhead beam and pool of light on the floor, same film grain. Change ONLY his body: '
                   'he is weightless and being lifted by the chest by an invisible force, like someone sinking in deep water. His whole body is tilted far back and arched in a big diagonal curve: chest up, the highest point, open to '
                   'the beam of light; head fallen back with the eyes closed, the throat exposed; both arms hanging loose and open behind him, below the level of his chest, with soft hands; hips lower, knees slightly bent, bare feet '
                   'trailing in the air to the right side of the picture, far above the floor. His hair and the hem of his shirt float. Dust and pebbles rise around him through the beam, his shadow on the pool of light far below. '
                   'Nothing holds him, no wires. Real anatomy, two arms, two legs, his face clearly recognisable (image 2 shows the face)', ['d1_fin', '@cara_34_izq']),
    'd1_fin': (M, IGUAL + 'he is still levitating at the same height, but now he has woken up: eyes open, looking straight into the lens with intensity, chin level, jaw set, and he has thrown his left arm (on the right side of the '
                  'picture) straight out to the side with an open hand and spread fingers, calling something from far away. His hair is blown back and a ring of dust and air bursts outwards from his body. No armour yet, no objects.',
               ['d1_ini_2', '@cara_frente']),
    # 2 · la cámara dron persigue al guante
    'd2_fin': (M, t('Shot by a drone flying right behind an armoured glove. In the foreground, low in the picture and very close to the lens, the single flying gauntlet of %s (images 4 and 5) seen from behind, fingers pointing away from '
                    'us, its forearm plates springing open like petals, a small white-blue jet at its back, sharp fingers and motion-blurred edges. It is a hand away from the open left hand of %s (face from images 1 to 3), wearing %s, '
                    'who levitates in the air in front of us, seen from the knees up, body leaning slightly back, his left arm stretched towards the glove and towards the camera with spread fingers, eyes locked on it, hair blown '
                    'back. The jet lights his face and hand from the front with cold light. %s' % (TRAJE, QUIEN, ROPA, LUZ)), CARA + ['traje_m0', 'traje_m1']),
    'd2_ini': (M, t('Shot by a racing drone flying right behind an armoured glove at very high speed, one metre above a long, endless, polished black floor. In the foreground, low in the picture and very close to the lens, the same '
                    'single flying gauntlet as in image 1, seen from behind, fingers pointing away from us, plates closed, a white-blue jet at its back, light streaks and dust rushing past at the edges of the picture. VERY FAR AWAY, '
                    'exactly in the centre and tiny, less than one tenth of the height of the picture, the same young man in black levitates inside a narrow vertical beam of white light, a small bright pool of light on the floor '
                    'under him, his reflection in the floor. Between the glove and him, a huge dark empty space with low mist'), ['d2_fin_2', 'traje_m0']),
    # 3 · choca el guante (final: c2_finm)
    'c2_v': (M, IGUAL + 'the arm only wears the plain black long sleeve and the bare hand is half open, and the armour of image 1, split into its separate parts (the metal glove, four long curved red forearm plates, steel ribs), is slamming onto '
                'it right now. The glove has just hit the hand and wraps around the fingers, the first long red plate has just struck the forearm with a big burst of white sparks and dust, the sleeve ripples from the blow; the other plates '
                'are a hand away, coming in from both sides. %s.' % CHOQUE, ['c2_finm', 'c2_a']),
    # 4 · brazo derecho, en pleno choque (final: c3_fin)
    'c3_v': (M, IGUAL + 'the armour of his raised right arm (upper-arm plates, shoulder piece, forearm shells, glove) has come apart into its separate parts and they are slamming onto the arm right now, at brutal speed, from the left edge '
                'of the picture and from above. The big red shoulder piece has just struck his shoulder and one curved red plate has just struck the forearm, each with a big burst of white-hot sparks and dust; the other plates '
                'and steel ribs are a hand away, arriving. Under them the arm only wears the black sleeve and the hand is bare with spread fingers. The blow shakes him: teeth clenched, eyes narrowed, hair blown to the right. '
                'His other arm, already armoured, stays the same. %s.' % CHOQUE, ['c3_fin', '@cara_34_izq']),
    # 5 · botas en el aire: vistas desde el suelo
    'd5_ini': (M, t('Camera on the floor looking up, very low wide angle. Two bare feet and lower legs of a man in slim black trousers hang in mid-air half a metre above the floor, toes pointing down, he levitates. From both sides the '
                    'split halves of two armoured boots and two red shin plates of %s (images 1 and 2) are slamming onto them right now: one half boot has just hit the right foot with a big burst of white sparks, the others are a hand '
                    'away, showing silver mechanics inside. Dust and a few pebbles float under the feet. %s. No face in frame' % (TRAJE, CHOQUE)), ['traje_m0', 'traje_m1']),
    'd5_fin': (M, 'Edit image 1. Keep exactly the same photograph: same low camera, same framing, same legs in the same place in the air, same black background and light. Only change this: all the parts have locked on. Both feet and lower legs '
                  'are now completely armoured, closed boots and shin plates of %s (image 2), crisp panel gaps, thin white light lines on, and in the soles two round nozzles have just ignited with %s, blowing a ring of dust over the '
                  'floor. No loose parts in the air, no bare skin.' % (TRAJE, CHORRO), ['d5_ini', 'traje_m0']),
    # 4 · tormenta de piezas
    'd4_ini': (M, t('Full-length low-angle shot. %s (face from images 1 to 3), wearing %s, LEVITATES two metres above the floor, body arched back by the blows, arms thrown open, teeth clenched. His right arm (on the left side of the picture) '
                    'is already fully armoured from glove to shoulder, his left forearm and both boots too (armour of images 4 and 5); thighs, hips, chest and left shoulder still only wear the black clothes. From every side, dozens '
                    'of loose parts of %s fly at him like meteors with glowing trails: thigh plates, knee plates, hip plates, shoulder plates, steel ribs. Three of them are hitting him right now, on the left shoulder, the thigh '
                    'and the hip, each with a big burst of white sparks. Small jets hold him up from the soles. %s. %s. No helmet' % (QUIEN, ROPA, TRAJE, CHOQUE, LUZ)), CARA + ['traje_m0', 'traje_m1']),
    'd4_fin': (M, IGUAL + 'the storm has passed: all the leg, hip and shoulder parts have locked onto him. Both legs from the hips to the boots and both arms from the gloves to the layered shoulder plates are completely armoured with the armour of image 2 '
                  '(but without its helmet and without its chest and belly plates), with thin white light lines on. His torso still only wears the plain black shirt. He floats upright now, fists clenched, chin up, breathing hard, looking into the lens; the last sparks and dust fall around him. No '
                  'loose parts near him, no helmet, his whole face visible.', ['d4_ini', 'traje_m0', '@cara_frente']),
    # 6 · cara abierta (final: c6_fin4, el mismo encuadre)
    'd9_ini': (M, 'Edit image 1. Keep exactly the same photograph: same armour, same shoulders, same helmet, same head size and position, same camera, framing, black background, overhead light, haze and grain. Only change the front of the '
                  'helmet: it is OPEN. The red face plate has swung up on two small steel hinges at the temples and rests above the forehead, like the raised front of a flip-up motorcycle helmet, with its visor switched off and dark. '
                  'In the opening of the helmet, framed by red metal, dark padding and steel, we see the whole real face of %s (images 2 to 4), from the eyebrows to the chin, looking straight into the lens, calm, sure of himself, '
                  'with the hint of a smile. Correct face size for the helmet. There is no glowing band anywhere in the picture.' % QUIEN, ['c6_fin4'] + CARA),
    # 7 · impulso en las manos (final: c8_fin, el plató vacío)
    'd11_ini': (M, 'Edit image 1. Keep exactly the same photograph: same armoured figure with the helmet closed, same place in the air, same camera, floor, framing, black background, overhead beam. Only change the arms: they are stretched '
                   'down and slightly away from the body, wrists bent back, both open palms facing the floor, and from a round white nozzle in the centre of EACH PALM comes %s, pushing down, like the ones under the boots. The four jets '
                   'light the armour from below and blow a big ring of dust and mist over the floor.' % CHORRO, ['c8_ini', 'traje_m1']),
    # 8 · vuelo
    'd12_ini': (M, 'Cinematic aerial photograph, vertical, at night above a sea of dark clouds, taken from another aircraft flying just ahead of him. A man wearing the complete %s (images 1 and 2), helmet closed (image 3), flies towards the '
                   'camera at tremendous speed, body stretched and slightly banked, head up, arms stretched back along the body with the palms open backwards; %s come out of both palms and both boots and leave long straight light '
                   'trails and vapour behind him, lighting the clouds from inside. %s. Black sky, a few tiny warm city lights far below through a gap in the clouds. Cold hard rim light on the metal, thin vapour streaks along the '
                   'shoulders. %s.' % (TRAJE, CHORRO, CASCO, CAMARA), ['traje_m0', 'traje_m1', 'c6_fin4']),
    # 7b · el casco llega volando y le abraza la cabeza (final: d9_ini)
    'd9_v': (M, IGUAL + 'the helmet is not on yet. His head and hair are bare and uncovered, jaw set, eyes looking into the lens, hair blown back. The open helmet of image 1 has come apart into its separate parts (a left side shell, a right '
                'side shell, the crown with its raised red front plate, the chin guard) and they are slamming shut around his head right now at brutal speed from both sides and from behind: the shells are a hand away from his '
                'ears with strong motion blur, the chin guard has just struck the collar with a burst of white-hot sparks and dust. Same armour on shoulders and chest. %s.' % CHOQUE, ['d9_ini', '@cara_frente']),
    'd12_fin': (M, 'Edit image 1. Keep the same night, the same clouds, the same light, colours and grain. Change only the moment: a second later he is extremely close to the camera, rushing past it. His closed helmet with ONE single wide '
                   'glowing white visor band and one armoured shoulder fill most of the picture, body rolled 45 degrees, strong motion blur at the edges, vapour streaking over the red metal, and behind him the long white-blue '
                   'streaks of the jets of his palms and boots tear the clouds apart.', ['d12_ini', 'c6_fin4']),
    # 9 · aterriza y se enciende kiria.ai
    'd13_ini': (M, 'Edit image 1. Keep exactly the same photograph: same low camera, same framing, same floor, same overhead beam, same black background and grain. Change only the moment, one second EARLIER: he has not touched the floor yet. '
                   'He is in mid-air in the centre of the picture, one body height above the floor, dropping from the sky like a meteor, knees bent, right fist pulled back ready to strike the ground, helmet closed, white-blue jets '
                   'braking under his boots and from his open left palm, motion blur upwards. The floor below is smooth and intact: no cracks, no debris, no dust yet. The steel letters behind him are in the same place but switched '
                   'OFF: dark, unlit brushed steel, barely visible in the black.', ['d13_fin_4', 'traje_m1']),
    'd13_fin': (M, t('Low-angle wide shot. A man wearing the complete %s (images 1 and 2), helmet closed (image 3), has just landed from the sky: one knee and his right fist driven into the floor, the other arm thrown back and up, head '
                     'raised, visor looking straight into the lens. He is low and compact and takes only the lower half of the picture. The concrete floor is cracked in a star around the fist, small debris in the air, a ring of dust and rolling '
                     'smoke lit from behind. %s. In the upper third of the picture, high above him and behind him, as wide as the picture with a margin at both sides, a row of huge three-dimensional letters made of brushed steel with '
                     'glowing white neon light on their front spells exactly this name in lower case: "kiria.ai" (k, i, r, i, a, dot, a, i). There is a clear band of empty black air between the lowest part of the letters and the top '
                     'of his helmet and raised arm: NOTHING covers or touches any letter. Its cold white light shines through the smoke and on his armour' % (TRAJE, CASCO)), ['traje_m0', 'traje_m1', 'c6_fin4']),
}


def pide(n):
    ruta, p, refs = CLAVES[re.sub(r'_\d$', '', n)]
    if n[-2] == '_' and n[-1].isdigit():
        p += ' ' * int(n[-1])                               # misma receta, otra tirada
    return n, ruta, dict(prompt=p, image_urls=[R(r[1:]) if r[0] == '@' else I(r) for r in refs], **f), 0.045 if ruta == K else 0.010


if __name__ == '__main__':
    en_paralelo([pide(n) for n in sys.argv[1:]])
