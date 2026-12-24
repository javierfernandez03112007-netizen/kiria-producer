"""Fotogramas clave del resto: brazos y hombros (3), botas y piernas (4), pecho (5), traje completo (7) y despegue (8). uso: claves_c.py NOMBRE…"""
import sys

from estilo import CAMARA, I, PLATO, QUIEN, R, ROPA, TRAJE
from hf import en_paralelo

CARA = [R('cara_frente'), R('cara_34_izq'), R('cara_34_der')]
f = dict(resolution='2k', aspect_ratio='9:16')
M, K = '/meta/muse-image-2.0/edit', '/kling-image/v4.0/edit'
LUZ = 'The light on his face is hard and comes from straight above, sculpting brow, nose and cheekbones, never flat front light'
CASCO = 'The helmet is the one of image 2: deep red metallic and steel with one single wide horizontal visor band glowing white, no eye slits'


def t(cuerpo, final=''):
    return 'Cinematic photograph. %s %s %s. %s.' % (cuerpo, final, PLATO, CAMARA)


CLAVES = {
    # 4 · botas y piernas: cámara a ras de suelo
    'c4_ini': (M, t('Camera on the floor, very low angle, close on the bare feet and lower legs of a man in slim black trousers. His right foot is stepping forward, heel up, about to enter a single armoured boot that '
                    'stands on the floor split open down the middle like a clam, its inside full of silver mechanics and dark padding. The shin plate and the knee plate of the same leg float in the air just above, '
                    'waiting. The other foot is still bare. Parts of %s (images 1 and 2). No face in frame.' % TRAJE), ['traje_m0', 'traje_m1']),
    'c4_fin': (M, t('Edit image 1, keep the same camera, floor, light and framing. Now both legs are fully armoured up to the thighs: closed boots, shin plates, knee joints and thigh plates of %s (image 2), thin white '
                    'light lines on, both feet planted firmly on the floor, a little dust rising around the soles. No bare skin, no loose parts in the air.' % TRAJE), ['c4_ini', 'traje_m0']),
    # 7 · traje completo, héroe
    'c7_ini': (M, t('Heroic three-quarter low-angle shot from the knees up of a man wearing the complete %s (images 1 and 2), helmet on, chest rising, fists closed at his sides, head slightly lowered. %s. Faint steam leaves '
                    'the joints.' % (TRAJE, CASCO)), ['traje_m0', 'traje_m1']),
    # 8 · despegue
    'c8_ini': (M, t('Full-length low-angle shot of a man wearing the complete %s (images 1 and 2), helmet on, knees slightly bent and arms angled down with open palms, hovering one hand-width above the floor. Intense '
                    'white-blue jets of light push down from the soles of both boots, lighting the concrete, blowing dust and mist outwards in a ring. %s.' % (TRAJE, CASCO)), ['traje_m0', 'traje_m1']),
    # 6 · casco: retrato medio con la luz de puesto_m y las piezas del casco separadas alrededor
    'c6_m1': (M, None, None),
    'c6_m2': (M, None, None),
    'c6_k': (K, None, None),
}
_C6 = ('Cinematic portrait photograph, 85 mm lens at eye level, head and armoured shoulders, seen exactly from the front. Image 1 is the scene to follow: same armour, same hard overhead cinema light, same contrast and same '
       'natural proportions. The man is %s (his real face is in images 2 to 4). His head is SMALL compared with the wide armoured shoulders: the face takes less than a third of the picture width, with a lot of black '
       'space above and around it. He looks straight into the lens, jaw set, calm. %s. Around his head, clearly separated from it and floating without touching, hang the five loose parts of ONE helmet: the crown plate '
       'above his hair, the left and right side plates beside his ears, the back shell behind his head, and in front, just below his chin, the red face plate with one wide horizontal white visor band (helmet design from '
       'image 5). The insides of the parts show silver mechanics. The whole face is visible and uncovered. The chest has no circle. The background is pure black with a soft beam of light from above.' % (QUIEN, LUZ))
for _n, _r in (('c6_m1', M), ('c6_m2', M), ('c6_k', K)):
    CLAVES[_n] = (_r, _C6 + ' ' + CAMARA + '.' + (' Slightly lower camera, chin a little lowered, eyes intense.' if _n == 'c6_m2' else ''),
                  ['puesto_m', '@cara_frente', '@cara_34_izq', '@cara_34_der', 'traje_m1'])

CLAVES['c6_fin'] = (M, 'Edit image 1. Keep the same photograph: identical camera, framing, armour, shoulders, black background, overhead light, haze and grain. Only change this: the helmet is now completely closed around the '
                    'head, all its parts locked together with fine panel gaps, exactly the helmet of image 2, deep red metallic and steel, with one single wide horizontal visor band glowing white and no eye slits. The red face '
                    'plate with the visor has moved up from under the chin and covers the face. The metal covers the whole head and neck, and the air around the head is empty. Same head size and same position.',
                    ['c6_m1', 'traje_m1'])

CLAVES['c6_fin3'] = (M, CLAVES['c6_fin'][1], ['c6_k', 'traje_m1'])

CLAVES['c6_fin4'] = (M, 'Edit image 1. Keep the same photograph: identical camera, framing, chest, shoulders, black background, overhead light, haze and grain. Change only the head and neck. The man now wears the complete closed '
                     'helmet of image 2, deep red metallic and steel, all parts locked with fine panel gaps, one single wide horizontal white visor band. IMPORTANT: there is only ONE glowing visor in the whole picture, the one at '
                     'eye level on the helmet. The red plate with the glowing band that was under his chin is gone, because it is now the front of the helmet; in its place there is only a low plain dark steel neck ring. The '
                     'loose side plates and crown plate are gone too, because they are now part of the closed helmet. Empty black air around the helmet. Same head size, same head position as in image 1.', ['c6_k', 'traje_m1'])

# 3 y 5 · primero la composición con Muse (…_m) y luego la cara exacta con Kling (…_k), que es lo que mejor ha salido
CLAVES['c3_m'] = (M, 'Cinematic photograph, medium three-quarter shot from the hips up. %s (face from images 1 to 3), wearing %s. His left arm already wears the closed forearm gauntlet and glove of the armour. He pushes his right arm '
                     'out towards the side of the picture with an open hand. In the air around that arm, in a line from the hand to the shoulder and not touching it, float the right gauntlet opened lengthwise, the elbow plate, the upper-arm '
                     'plates and the layered shoulder plate of %s (images 4 and 5), their insides showing silver mechanics. He watches them arrive, focused. Head uncovered, no helmet anywhere. Natural proportions. %s. %s. %s.'
                     % (QUIEN, ROPA, TRAJE, LUZ, PLATO, CAMARA), ['@cara_frente', '@cara_34_izq', '@cara_34_der', 'traje_m0', 'traje_m1'])
CLAVES['c5_m'] = (M, 'Cinematic photograph, symmetrical medium shot from the hips up. %s (face from images 1 to 3). Both his arms are already fully armoured from the gloves to the layered shoulder plates (armour from images 4 and 5), '
                     'but his torso still only wears the plain matte black tight top. He opens his arms wide to both sides, chest out, chin up. In front of his chest, split down the middle and clearly separated from his body, float the two '
                     'halves of the chest plate; behind him the back plate; below them, in a vertical line, the abdomen segments; their insides show silver mechanics, pistons and dark padding. Parts of %s. Head uncovered, no helmet '
                     'anywhere. Natural proportions, small head, broad shoulders. %s. %s. %s.' % (QUIEN, TRAJE, LUZ, PLATO, CAMARA), ['@cara_frente', '@cara_34_izq', '@cara_34_der', 'traje_m0', 'traje_m1'])
CLAVES['c5_fin'] = (M, 'Edit image 1. Keep the same photograph: identical man, face, pose, camera, framing, black background, overhead light, haze and grain. Only change this: the chest plate, the back plate and the abdomen segments have '
                       'closed around his torso, which is now fully armoured exactly like image 2, with crisp panel gaps, screws, graphite side plates and the wide V-shaped white light line across the chest glowing. No loose parts are '
                       'left in the air. His head stays uncovered.', ['c5_k', 'puesto_m'])
CLAVES['c5_m2'] = (M, 'Edit image 1. Keep exactly the same photograph: same man, same face, same armoured arms and shoulder plates, same camera angle, same framing, same shoulders, same black background, same overhead light, haze and '
                      'grain. Only change the torso: the chest armour is opened wide like two big doors. The left and right halves of the red chest plate float in the air, one at each side of his chest, clearly separated from his body, '
                      'showing on the inside silver mechanics, small pistons and dark padding; the abdomen plates float in front of his waist, slightly apart from each other. Between the open halves he wears a plain matte black tight '
                      'top. Head uncovered, no helmet.', ['puesto_m', 'traje_m1'])
CLAVES['c4_fin2'] = (M, 'Edit image 1. Keep exactly the same photograph: same camera, same floor, same framing, same light, same left leg standing behind with its black trousers and its foot on the floor. Only change the front leg: it '
                        'has stepped down into the boot, which is now completely closed around the foot and the ankle, sole flat on the floor; the red and steel shin armour has slid down and locks with the boot, so the front leg is one '
                        'continuous armoured leg from the knee to the sole, like the leg of image 2, with crisp panel gaps, small screws and a thin white light line glowing. A little dust rises around the sole.', ['c4_ini', 'traje_m0'])
CLAVES['c3_fin'] = (M, 'Edit image 1. Keep exactly the same photograph: same man, same face, same clothes, same pose, same camera, framing, black background, overhead light, haze and grain. Only change the stretched arm: all the '
                       'floating parts have locked onto it, so it now wears the complete armour sleeve of image 2, from the glove with armoured fingers, the closed forearm and the elbow joint to the upper-arm plates and the layered '
                       'shoulder plate with its thin white light line. The hand is now closed in a firm fist. His other arm stays the same. The air around him is empty.', ['c3_m', 'traje_m0'])
# espalda: primero la terminada y de ella, por edición, la abierta (así el encuadre es idéntico)
CLAVES['c9_z'] = (M, t('Medium shot from behind, from the top of the head to the hips, perfectly centred. The man of images 1 and 2 is seen from the back, standing straight, head up, only his thick wavy dark hair and his neck are '
                       'visible above the armour. He wears the complete %s (images 3 and 4) without the helmet: two large red shoulder-blade plates, a column of interlocking brushed steel vertebrae running down the centre of the back '
                       'from the neck to the waist with one thin white light line along it, red lower-back plates, layered shoulder plates and armoured arms hanging relaxed at his sides' % TRAJE),
                  ['@cara_perfil', '@cara_34_izq', 'traje_m0', 'traje_m1'])
CLAVES['c9_a'] = (M, 'Edit image 1. Keep exactly the same photograph: same man from behind, same hair, same armoured arms and shoulder plates, same camera, framing, black background, overhead light, haze and grain. Only change the '
                     'back: it is open. The two red shoulder-blade plates float in the air to the left and to the right, clearly apart from his body, and the steel vertebrae float in a loose vertical line behind his spine, separated '
                     'from each other with small gaps, showing pins, springs and tiny pistons. Between them his back only wears a plain matte black tight top. The light line is off.', ['c9_z', 'traje_m1'])
# despegue: el mismo plató sin él · vuelo: desde arriba, sube hacia la cámara hasta llenar el cuadro con la visera
CLAVES['c8_fin'] = (M, 'Edit image 1. Keep exactly the same photograph: same camera, same floor, same framing, same black background, same overhead beam of light. Only change this: the armoured figure is gone, the stage is empty. The ring '
                       'of white dust and mist keeps rolling outwards on the floor, a few dust grains float down through the beam and a soft vertical trail of thin vapour goes up out of the picture.', ['c8_ini'])
CLAVES['c10_ini'] = (M, t('Extreme high-angle shot looking straight down from high above. A man wearing the complete %s (images 1 and 2) with the helmet on flies straight up towards the camera, body stretched, left fist forward, the '
                          'other arm along his body, thin white-blue jets of light behind his boots. Far below him, very small, a round pool of white light on the black floor with a ring of dust. %s. Only the hard white light from '
                          'above on the metal, everything else black, fine dust streaks' % (TRAJE, CASCO)), ['traje_m0', 'c6_fin4'])
CLAVES['c10_fin'] = (M, 'Extreme macro photograph, front view, perfectly centred: the visor of the helmet of image 1 so close to the lens that the wide band of glowing white light fills almost the whole picture from side to side, with only a '
                        'curved edge of deep red metallic plate at the top and at the bottom, tiny scratches and a fine panel gap, white glow spilling over the metal. Vertical picture. %s.' % CAMARA, ['c6_fin4'])
CLAVES['c7_fin'] = (M, 'Edit image 1. Keep the same photograph: same armour, same body, same framing, same black background, same overhead light, haze and grain. Only change this: he has raised his head and now looks straight into the '
                       'lens, the wide white visor band glows brighter and spills white light on the chest and shoulders, all the thin white light lines are brighter, both fists are clenched tighter and more thin steam leaves the '
                       'shoulder joints. Same helmet, one single wide visor band.', ['c7_ini', 'c6_fin4'])
# dentro del casco: la cara iluminada solo por la visera
CLAVES['c11_ini'] = (M, 'Cinematic photograph, extreme close-up from inside a closed helmet, front view, vertical picture. The face of %s (face from images 1 to 3) fills the picture from the eyebrows to the chin, framed by the dark inside of the '
                        'helmet: black padding, brushed steel ribs, tiny screws and thin cables, out of focus at the edges. The only light is a soft white glow coming from the visor in front of him, low and even, with a clean '
                        'horizontal white reflection in both eyes; everything else falls into deep black. Calm, determined look straight into the lens, mouth closed. True skin texture with pores. %s.' % (QUIEN, CAMARA),
                     ['@cara_frente', '@cara_34_izq', '@cara_34_der', 'c6_k'])
CLAVES['c11_fin'] = (M, 'Edit image 1. Keep exactly the same photograph: same man, same face, same framing, same helmet interior, same grain. Only change the light and the look: the white glow of the visor is now much stronger, it lights the '
                        'whole face, the reflections in the eyes are brighter, thin white light lines along the steel ribs of the helmet are on, and he narrows his eyes slightly with the hint of a smile.', ['c11_ini'])
CARA_EXACTA = ('Edit image 1. Keep the same photograph: identical composition, camera, pose, body proportions, armour parts, clothes, black background, hard overhead cinema light, shadows, haze and grain. Only refine the face so that it is '
               'exactly the man of images 2 to 4: %s. Same head size, same head angle, same light on the face as in image 1. %s.' % (QUIEN, CAMARA))
for _n in ('c3', 'c5', 'c1'):
    CLAVES[_n + '_k'] = (K, CARA_EXACTA, [{'c1': 'g0_m'}.get(_n, _n + '_m'), '@cara_frente', '@cara_34_izq', '@cara_34_der'])


def pide(n):
    ruta, p, refs = CLAVES[n]
    return n, ruta, dict(prompt=p, image_urls=[R(r[1:]) if r[0] == '@' else I(r) for r in refs], **f)


if __name__ == '__main__':
    en_paralelo([pide(n) for n in sys.argv[1:]], n=2)
