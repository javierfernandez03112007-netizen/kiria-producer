"""«Asiento trasero 2» · la escena de fuera: el coche parado en el arcén, de noche y lloviendo, con CADA LUZ POR SEPARADO:
  pantalla · cuadro (con los botones) · fuera (faros delante) · cielo · piloto (rojas de atrás) · techo (la luz de dentro al abrir) · ambar (los cuatro intermitentes)
Puertas que se abren (coche2.blend), asfalto mojado, quitamiedos, árboles, huellas de barro (huellas.py), asiento empapado y el cinturón abrochado sobre nadie.
    /opt/bpy/bin/python blender/cap2.py prueba VISTA[,VISTA…] [escala] [muestras]     → out/cap2/prueba/VISTA.png (mezcla rápida para mirar)
    /opt/bpy/bin/python blender/cap2.py vista  VISTA[,VISTA…] [escala] [muestras]     → out/cap2/vistas/VISTA/*.npy + cam.json
    /opt/bpy/bin/python blender/cap2.py mov    TRAMO paso procesos [alto] [muestras]  → out/cap2/mov/TRAMO/NNN.npz (un fotograma cada vez; varios procesos a la vez)"""
import json, math, os, sys, time
os.environ.setdefault('COCHE', 'coche2.blend')
import bpy, numpy as np
from mathutils import Matrix, Quaternion, Vector
AQUI = os.path.dirname(os.path.abspath(__file__)); P0 = os.path.abspath(os.path.join(AQUI, '..')); sys.path.insert(0, AQUI); sys.path.insert(0, P0)
import escena as E, atras as A
import camino2 as K
GR = ['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto', 'techo', 'ambar']; O = os.path.join(P0, 'out', 'cap2')
# color y fuerza de cada luz para las pruebas (en el vídeo las pone montar2.py)
MEZ = dict(pantalla=(.8, 1.1, 1.6), cuadro=(.6, .8, 1.1), fuera=(1.5, 1.7, 2.), cielo=(.020, .028, .042), piloto=(1.5, .07, .045), techo=(1.15, .92, .66), ambar=(2.6, .95, .10))


def mt(N, L, op, *v):
    k = N.new('ShaderNodeMath'); k.operation = op
    for i, x in enumerate(v):
        if hasattr(x, 'links'): L.new(x, k.inputs[i])
        else: k.inputs[i].default_value = x
    return k.outputs[0]
def paso(N, L, x, a, b, y0=0., y1=1.): k = N.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; L.new(x, k.inputs['Value']); k.inputs['From Min'].default_value, k.inputs['From Max'].default_value, k.inputs['To Min'].default_value, k.inputs['To Max'].default_value = a, b, y0, y1; return k.outputs[0]
def ruido(N, L, co, esc, det=3, rug=.5, dist=0.): k = N.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value, k.inputs['Detail'].default_value, k.inputs['Roughness'].default_value, k.inputs['Distortion'].default_value = esc, det, rug, dist; L.new(co, k.inputs['Vector']); return k.outputs['Fac' if 'Fac' in k.outputs else 0]
def color(N, L, f, c0, c1): k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; L.new(f, k.inputs['Factor']); k.inputs[6].default_value, k.inputs[7].default_value = (*c0, 1), (*c1, 1); return k.outputs[2]
def relieve(N, L, h, d, fu=1., nor=None):
    k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value, k.inputs['Distance'].default_value = fu, d; L.new(h, k.inputs['Height'])
    if nor is not None: L.new(nor, k.inputs['Normal'])
    return k.outputs['Normal']
def gotas(N, L, co, esc, llenas=.55):
    """Gotas de lluvia pegadas a una superficie: altura 0…1 (un casquete por celda, unas grandes y otras no)."""
    v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = esc; L.new(co, v.inputs['Vector']); s = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], s.inputs[0]); r = mt(N, L, 'MULTIPLY', paso(N, L, s.outputs[0], 1 - llenas, 1.), .50); q = mt(N, L, 'SUBTRACT', 1., mt(N, L, 'POWER', mt(N, L, 'DIVIDE', v.outputs['Distance'], mt(N, L, 'MAXIMUM', r, .02)), 2.)); return mt(N, L, 'SQRT', mt(N, L, 'MAXIMUM', q, 0.)), r
def mancha(N, L, pos, r0=(-2.30, -.15), tam=(2.2, 1.3)):
    """Mapa de las huellas, proyectado desde arriba."""
    m = N.new('ShaderNodeMapping'); m.vector_type = 'TEXTURE'; m.inputs['Location'].default_value = (*r0, 0); m.inputs['Scale'].default_value = (*tam, 1); L.new(pos, m.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.get('huellas.png') or bpy.data.images.load(os.path.join(O, 'huellas.png')); t.image.colorspace_settings.name = 'Non-Color'; t.extension = 'CLIP'; L.new(m.outputs[0], t.inputs[0]); s = N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0], s.inputs[0]); return [mt(N, L, 'MULTIPLY', s.outputs[i], 1.4) for i in range(3)]
def barro(N, L, b, a, g, moj, pos, prof=.0035, seco=1., agua=0., tonos=((.028, .018, .011), (.088, .056, .033)), grueso=.25):
    """Pone barro mojado sobre un Principled ya montado: color, brillo y relieve."""
    def antes(n): q = b.inputs[n]; return q.links[0].from_socket if q.links else None
    f = mt(N, L, 'MINIMUM', a, 1.)
    if agua:                                                  # cerco de agua sucia: alrededor de cada pisada, el fondo se oscurece y brilla
        w = mt(N, L, 'MULTIPLY', mt(N, L, 'MINIMUM', moj, 1.), agua); k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'; L.new(w, k.inputs['Factor']); q = antes('Base Color'); k.inputs[7].default_value = (.34, .29, .25, 1)
        if q is not None: L.new(q, k.inputs[6])
        else: k.inputs[6].default_value = b.inputs['Base Color'].default_value
        L.new(k.outputs[2], b.inputs['Base Color']); q = antes('Roughness'); k = N.new('ShaderNodeMix'); L.new(w, k.inputs['Factor']); k.inputs[3].default_value = .30
        if q is not None: L.new(q, k.inputs[2])
        else: k.inputs[2].default_value = b.inputs['Roughness'].default_value
        L.new(k.outputs[0], b.inputs['Roughness'])
    c0 = antes('Base Color'); k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; L.new(f, k.inputs['Factor'])
    if c0 is not None: L.new(c0, k.inputs[6])
    else: k.inputs[6].default_value = b.inputs['Base Color'].default_value
    L.new(color(N, L, mt(N, L, 'ADD', mt(N, L, 'MULTIPLY', ruido(N, L, pos, 70, 4), 1. - .3 * (grueso > 0)), mt(N, L, 'MULTIPLY', g, grueso)), *tonos), k.inputs[7]); L.new(k.outputs[2], b.inputs['Base Color'])
    r0 = antes('Roughness'); k = N.new('ShaderNodeMix'); L.new(f, k.inputs['Factor'])
    if r0 is not None: L.new(r0, k.inputs[2])
    else: k.inputs[2].default_value = b.inputs['Roughness'].default_value
    L.new(paso(N, L, ruido(N, L, pos, 38, 3), .35, .65, .16, .48), k.inputs[3]); L.new(k.outputs[0], b.inputs['Roughness'])
    h = mt(N, L, 'ADD', g, mt(N, L, 'MULTIPLY', mt(N, L, 'MULTIPLY', ruido(N, L, pos, 420, 3), f), .22)); L.new(relieve(N, L, h, prof, 1., antes('Normal')), b.inputs['Normal'])


def principled(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def mat(nombre, col=(.5, .5, .5), ru=.5, met=0., coat=0.):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = principled(m); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = met; b.inputs['Coat Weight'].default_value = coat; return m, b, m.node_tree.nodes, m.node_tree.links
def pos_(N): return N.new('ShaderNodeNewGeometry').outputs['Position']
def malla(nombre, V, F, m, liso=False):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(m); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    if liso: me.polygons.foreach_set('use_smooth', [True] * len(F))
    return o
def emisor(nombre, k=1.):
    m = bpy.data.materials.new(nombre); N, L, out = E.nodos(m); e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = k; L.new(e.outputs[0], out.inputs[0]); return m


def asfalto():
    m, b, N, L = mat('Asfalto'); p = pos_(N); s = N.new('ShaderNodeSeparateXYZ'); L.new(p, s.inputs[0]); x = s.outputs[0]
    grano = mt(N, L, 'ADD', mt(N, L, 'MULTIPLY', ruido(N, L, p, 120, 3, .6), .6), mt(N, L, 'MULTIPLY', ruido(N, L, p, 330, 2), .4)); charco = paso(N, L, mt(N, L, 'ADD', ruido(N, L, p, .85, 3, .5, .4), mt(N, L, 'MULTIPLY', ruido(N, L, p, 6., 3), .12)), .52, .64)
    c = color(N, L, paso(N, L, grano, .38, .66), (.010, .011, .012), (.050, .050, .052)); li = mt(N, L, 'MULTIPLY', mt(N, L, 'MULTIPLY', paso(N, L, x, 1.20, 1.21), paso(N, L, x, 1.36, 1.35)), paso(N, L, mt(N, L, 'ADD', ruido(N, L, p, 24, 4, .7), mt(N, L, 'MULTIPLY', grano, .35)), .46, .62)); k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; L.new(li, k.inputs['Factor']); L.new(c, k.inputs[6]); k.inputs[7].default_value = (.50, .50, .47, 1); L.new(k.outputs[2], b.inputs['Base Color'])
    seco = mt(N, L, 'SUBTRACT', 1., charco); ru = N.new('ShaderNodeMix'); L.new(charco, ru.inputs['Factor']); L.new(paso(N, L, ruido(N, L, p, 3.2, 3), .3, .7, .20, .42), ru.inputs[2]); ru.inputs[3].default_value = .035; L.new(ru.outputs[0], b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value = .5
    v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 26; L.new(p, v.inputs['Vector']); sc = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], sc.inputs[0]); d = v.outputs['Distance']; on = mt(N, L, 'MULTIPLY', mt(N, L, 'SINE', mt(N, L, 'MULTIPLY', mt(N, L, 'SUBTRACT', d, mt(N, L, 'MULTIPLY', sc.outputs[0], .5)), 52.)), mt(N, L, 'MULTIPLY', paso(N, L, d, .55, .05), paso(N, L, sc.outputs[1], .55, .8)))          # aros de la lluvia en los charcos
    h = mt(N, L, 'ADD', mt(N, L, 'MULTIPLY', grano, mt(N, L, 'ADD', mt(N, L, 'MULTIPLY', seco, .92), .02)), mt(N, L, 'MULTIPLY', on, mt(N, L, 'MULTIPLY', charco, .10))); L.new(relieve(N, L, h, .0042), b.inputs['Normal'])
    a, g, w = mancha(N, L, p); barro(N, L, b, a, g, w, p, .004, tonos=((.050, .028, .014), (.120, .072, .038)), grueso=0.); return m


def pintura():
    """Pintura oscura con laca y la lluvia encima: gotas gordas y finas, y regueros."""
    m = bpy.data.materials['Car_Paint']; m.node_tree.nodes.clear(); N, L = m.node_tree.nodes, m.node_tree.links; out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], out.inputs[0])
    b.inputs['Base Color'].default_value = (.016, .019, .024, 1); b.inputs['Metallic'].default_value = .55; b.inputs['Roughness'].default_value = .38; b.inputs['Coat Weight'].default_value = 1.; b.inputs['Coat Roughness'].default_value = .025; p = pos_(N)
    h = mt(N, L, 'ADD', gotas(N, L, p, 95, .50)[0], mt(N, L, 'MULTIPLY', gotas(N, L, p, 230, .55)[0], .45)); L.new(relieve(N, L, h, .0016), b.inputs['Coat Normal']); L.new(relieve(N, L, h, .0010), b.inputs['Normal'])
    a, g, w = mancha(N, L, p); L.new(p, N.new('ShaderNodeSeparateXYZ').inputs[0]); s = N['Separate XYZ'] if 'Separate XYZ' in N else [n for n in N if n.type == 'SEPXYZ'][-1]; z = paso(N, L, s.outputs[2], .46, .40); a, g = mt(N, L, 'MULTIPLY', a, z), mt(N, L, 'MULTIPLY', g, z); barro(N, L, b, a, g, w, p, .002); q = N.new('ShaderNodeMath'); q.operation = 'SUBTRACT'; q.inputs[0].default_value = 1.; L.new(a, q.inputs[1]); q.use_clamp = True; L.new(q.outputs[0], b.inputs['Coat Weight'])


def cristal():
    """Cristales con lluvia: donde no hay gota, vidrio limpio que refleja según el ángulo; cada gota refracta lo que tiene detrás."""
    m = bpy.data.materials['Glass']; q = m.copy(); q.name = 'GlassLimpio'
    for o in bpy.data.objects:                                # faros, pilotos, espejos y reloj: sin gotas (emborronan la luz)
        if o.type == 'MESH' and not any(k in o.name for k in ('DoorGlass', 'Windsheild', 'uarterpanelGlass', 'SunRoof')):
            for sl in o.material_slots:
                if sl.material == m: sl.material = q
    N, L = m.node_tree.nodes, m.node_tree.links; out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); limpio = out.inputs[0].links[0].from_socket; p = pos_(N); h1, r1 = gotas(N, L, p, 88, .62); h2, r2 = gotas(N, L, p, 210, .60); h = mt(N, L, 'ADD', h1, mt(N, L, 'MULTIPLY', h2, .45)); nor = relieve(N, L, h, .0022)
    r = N.new('ShaderNodeBsdfRefraction'); r.inputs['IOR'].default_value = 1.18; r.inputs['Roughness'].default_value = 0.; r.inputs[0].default_value = (.86, .88, .90, 1); L.new(nor, r.inputs['Normal']); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .02; L.new(nor, g.inputs['Normal']); x = N.new('ShaderNodeMixShader'); x.inputs[0].default_value = .10; L.new(r.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2])
    ge = N.new('ShaderNodeNewGeometry'); lp = N.new('ShaderNodeLightPath'); f = mt(N, L, 'MULTIPLY', mt(N, L, 'GREATER_THAN', h, .02), mt(N, L, 'MULTIPLY', mt(N, L, 'SUBTRACT', 1., ge.outputs['Backfacing']), lp.outputs['Is Camera Ray'])); y = N.new('ShaderNodeMixShader'); L.new(f, y.inputs[0]); L.new(limpio, y.inputs[1]); L.new(x.outputs[0], y.inputs[2]); L.new(y.outputs[0], out.inputs[0])


def mojar_asiento():
    """El cuero empapado: más oscuro, con película de agua, charquito en el hundimiento, gotas y un reguero que cae por delante."""
    m = bpy.data.materials['Rear_Seats']; b = principled(m); N, L = m.node_tree.nodes, m.node_tree.links; p = pos_(N); s = N.new('ShaderNodeSeparateXYZ'); L.new(p, s.inputs[0]); x, y, z = s.outputs; dx = mt(N, L, 'SUBTRACT', x, A.X0)
    n1 = ruido(N, L, p, 9, 4, .6); el = lambda cy, cz, ax, ay, az: mt(N, L, 'SQRT', mt(N, L, 'ADD', mt(N, L, 'ADD', mt(N, L, 'POWER', mt(N, L, 'DIVIDE', dx, ax), 2.), mt(N, L, 'POWER', mt(N, L, 'DIVIDE', mt(N, L, 'SUBTRACT', y, cy), ay), 2.)), mt(N, L, 'POWER', mt(N, L, 'DIVIDE', mt(N, L, 'SUBTRACT', z, cz), az), 2.)))
    r = mt(N, L, 'MINIMUM', el(.70, .53, .24, .33, .16), el(1.06, .86, .20, .22, .34)); r = mt(N, L, 'ADD', r, mt(N, L, 'MULTIPLY', mt(N, L, 'SUBTRACT', n1, .5), .75)); w = paso(N, L, r, 1.04, .84)          # 1 = empapado
    c0 = b.inputs['Base Color'].links[0].from_socket; k = N.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'; L.new(w, k.inputs['Factor']); L.new(c0, k.inputs[6]); k.inputs[7].default_value = (.36, .35, .345, 1); L.new(k.outputs[2], b.inputs['Base Color'])
    cx = paso(N, L, mt(N, L, 'ADD', el(.76, .47, .155, .185, .10), mt(N, L, 'MULTIPLY', mt(N, L, 'SUBTRACT', ruido(N, L, p, 16, 3), .5), .5)), 1.0, .80)          # el charco del hundimiento
    g1, _ = gotas(N, L, p, 74, .62); g2, _ = gotas(N, L, p, 190, .60); fu = mt(N, L, 'MULTIPLY', paso(N, L, r, 1.45, 1.0), mt(N, L, 'SUBTRACT', 1., cx)); h = mt(N, L, 'MULTIPLY', mt(N, L, 'ADD', g1, mt(N, L, 'MULTIPLY', g2, .45)), fu); hay = mt(N, L, 'MINIMUM', mt(N, L, 'MULTIPLY', h, 3.), 1.)
    L.new(mt(N, L, 'MAXIMUM', mt(N, L, 'MULTIPLY', w, .9), hay), b.inputs['Coat Weight']); b.inputs['Coat IOR'].default_value = 1.33; ro = N.new('ShaderNodeMix'); L.new(cx, ro.inputs['Factor']); ro.inputs[2].default_value, ro.inputs[3].default_value = .10, .012; L.new(ro.outputs[0], b.inputs['Coat Roughness'])
    prev = b.inputs['Normal'].links[0].from_socket if b.inputs['Normal'].links else None; ge = N.new('ShaderNodeNewGeometry').outputs['Normal']; mn = N.new('ShaderNodeMix'); mn.data_type = 'VECTOR'; L.new(cx, mn.inputs['Factor'])
    if prev is not None: L.new(prev, mn.inputs[4])
    else: L.new(ge, mn.inputs[4])
    L.new(ge, mn.inputs[5]); on = mt(N, L, 'MULTIPLY', ruido(N, L, p, 34, 2), mt(N, L, 'MULTIPLY', cx, .8)); L.new(relieve(N, L, mt(N, L, 'ADD', h, on), .0021, 1., mn.outputs[1]), b.inputs['Coat Normal'])


class Cap2(A.Detras):
    def __init__(s, fuera=True):
        super().__init__(); s.A.hundir(1.); s.cinta(1.); sc = s.s; vl = sc.view_layers[0]
        for o in list(bpy.data.objects):
            if o.name == 'LuzAviso': bpy.data.objects.remove(o)
            elif o.type == 'MESH' and o.lightgroup == 'botones': o.lightgroup = 'cuadro'
            elif o.name in ('LuzPiloto', 'LuzPilotoSuelo'): bpy.data.objects.remove(o)          # aquí las luces rojas son de verdad
            elif o.name in ('LuzFuera', 'LuzBruma'): o.visible_camera = o.visible_glossy = False
        for g in ('techo', 'ambar'): vl.lightgroups.add(name=g)
        x = vl.aovs.add(); x.name = 'm_cristal'; x.type = 'VALUE'; vl.use_pass_z = True
        s.puertas = {n: bpy.data.objects[n] for n in ('PuertaTD', 'PuertaCI')}; s.luces(); s.alfombra(); mojar_asiento(); pintura(); cristal(); s.entorno()
        c = sc.cycles; c.sample_clamp_indirect = 2.; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 8; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.adaptive_min_samples = 6; sc.render.film_transparent = False
    def ver(s, ocultar=()):
        """Qué ve la cámara. El cristal de delante a la derecha lo pone montar2.py (gotas que corren, reflejos y enfoque)."""
        for o in bpy.data.objects:
            if o.type == 'MESH': o.visible_camera = not (o.name.startswith(('Luz', 'FrontDoorGlass')) or any(k in o.name for k in ocultar))
    def puerta(s, n, gr): e = s.puertas[n]; e.rotation_euler = (0, 0, math.radians(gr if n == 'PuertaTD' else -gr))
    def lampara(s, nombre, loc, w, grupo, r=.03, area=None, hacia=(0, 0, -1)):
        l = bpy.data.lights.new(nombre, 'AREA' if area else 'POINT'); l.energy = w; o = bpy.data.objects.new(nombre, l); o.location = loc; bpy.context.scene.collection.objects.link(o); o.lightgroup = grupo; o.visible_camera = False
        if area: l.shape = 'RECTANGLE'; l.size, l.size_y = area; o.rotation_euler = Vector(hacia).to_track_quat('-Z', 'Y').to_euler()
        else: l.shadow_soft_size = r
        return o
    def luces(s):
        s.lampara('Techo1', (-.03, -.335, 1.312), 5., 'techo', area=(.09, .035)); s.lampara('Techo2', (-.02, .93, 1.352), 7., 'techo', area=(.13, .035), hacia=(-.15, -.18, -1)); s.lampara('Pies', (-.62, .06, .40), .55, 'techo', area=(.05, .02), hacia=(.42, .55, -.62))          # la de dentro: delante, detrás y la de los pies
        p = s.lampara('Bajo', (0, 0, 0), .5, 'techo', area=(.05, .03), hacia=(-.30, .05, -1)); p.parent = s.puertas['PuertaTD']; p.location = (-.03, .62, -.46); p = s.lampara('BajoDifusa', (0, 0, 0), 6.5, 'techo', area=(.20, .06), hacia=(-.05, .55, -1)); p.parent = s.puertas['PuertaTD']; p.location = (-.03, .62, -.46); p.visible_glossy = False          # y la que llevan las puertas por debajo, que alumbra el suelo
        for i, (x, y, z, w) in enumerate(((-1.012, -.60, 1.045, 5), (1.012, -.60, 1.045, 5), (-.90, -2.05, .76, 14), (.90, -2.05, .76, 14), (-.76, 2.36, .79, 14), (.76, 2.36, .79, 14))): s.lampara(f'Ambar{i}', (x, y, z), w, 'ambar', .025)
        for i, x in enumerate((-.70, .70)): s.lampara(f'Piloto{i}', (x, 2.44, .86), 16, 'piloto', .05)
        rojo, rojo2, amb = emisor('EmiRojo', 9.), emisor('EmiRojo2', 1.6), emisor('EmiAmbar', 12.)
        for o in bpy.data.objects:
            if o.type != 'MESH': continue
            for pre, m, g in (('MainReflectors Taillight', rojo, 'piloto'), ('Reflector TrunkTaillight', rojo, 'piloto'), ('Diffuser TrunkTaillight', rojo2, 'piloto'), ('Diffusers Taillight', rojo2, 'piloto'), ('Diffuser 3 Taillight', amb, 'ambar'), ('Side Diffuser', amb, 'ambar'), ('Glass Turnsignal_turnsignal', amb, 'ambar'), ('MirrorTurnsignal', amb, 'ambar'), ('PuertaCI·MirrorTurnsignal', amb, 'ambar')):
                if o.name.startswith(pre): o.data.materials.clear(); o.data.materials.append(m); o.lightgroup = g
        m = bpy.data.materials.get('Glass_Taillight')
        if m:
            N, L, out = E.nodos(m); t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.85, .30, .28, 1); g = N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .03; f = N.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.35; x = N.new('ShaderNodeMixShader'); L.new(f.outputs[0], x.inputs[0]); L.new(t.outputs[0], x.inputs[1]); L.new(g.outputs[0], x.inputs[2]); L.new(x.outputs[0], out.inputs[0])
    def alfombra(s):
        m, b, N, L = mat('Alfombrilla', (.020, .020, .022), .82); p = pos_(N); q = N.new('ShaderNodeSeparateXYZ'); L.new(p, q.inputs[0]); pelo = mt(N, L, 'ADD', mt(N, L, 'MULTIPLY', ruido(N, L, p, 900, 2), .6), mt(N, L, 'MULTIPLY', ruido(N, L, p, 260, 3), .5)); L.new(color(N, L, paso(N, L, pelo, .35, .75), (.024, .024, .026), (.085, .084, .086)), b.inputs['Base Color']); L.new(relieve(N, L, pelo, .0022), b.inputs['Normal']); b.inputs['Sheen Weight'].default_value = .3
        a, g, w = mancha(N, L, p); barro(N, L, b, a, g, w, p, .0040, agua=1.); bpy.data.objects['Rear Carpet_Shell_0'].data.materials.clear(); bpy.data.objects['Rear Carpet_Shell_0'].data.materials.append(m)
        for n in ('Shell', 'Plastic', 'rubber'):                # el umbral y lo de alrededor también se manchan (solo por debajo de 46 cm)
            m = bpy.data.materials.get(n)
            if not m or not any(k.type == 'BSDF_PRINCIPLED' for k in m.node_tree.nodes): continue
            b = principled(m); N, L = m.node_tree.nodes, m.node_tree.links; p = pos_(N); q = N.new('ShaderNodeSeparateXYZ'); L.new(p, q.inputs[0]); z = paso(N, L, q.outputs[2], .47, .42); a, g, w = mancha(N, L, p); barro(N, L, b, mt(N, L, 'MULTIPLY', a, z), mt(N, L, 'MULTIPLY', g, z), w, p, .003)
    def entorno(s):
        malla('Suelo', [(-2.75, -40, 0), (14, -40, 0), (14, 60, 0), (-2.75, 60, 0)], [(0, 1, 2, 3)], asfalto())
        m, b, N, L = mat('Hierba', (.02, .03, .015), .6); p = pos_(N); h = ruido(N, L, p, 7, 5, .7); L.new(color(N, L, paso(N, L, h, .35, .7), (.006, .009, .004), (.040, .052, .022)), b.inputs['Base Color']); L.new(relieve(N, L, h, .10), b.inputs['Normal']); b.inputs['Roughness'].default_value = .42
        malla('Cuneta', [(-2.75, -40, 0), (-2.75, 60, 0), (-4.6, 60, -.55), (-4.6, -40, -.55), (-14, 60, .5), (-14, -40, .5)], [(0, 3, 2, 1), (3, 5, 4, 2)], m)
        g, b, N, L = mat('Galvanizado', (.36, .37, .38), .42, .85); p = pos_(N); L.new(relieve(N, L, gotas(N, L, p, 70, .5)[0], .0015), b.inputs['Normal']); L.new(paso(N, L, ruido(N, L, p, 11, 4), .3, .7, .28, .55), b.inputs['Roughness'])
        z = np.array([(.0, .43), (.055, .455), (.062, .50), (.012, .555), (.0, .59), (.012, .625), (.062, .68), (.055, .725), (.0, .75)]); X = -2.36; V = []; ys = (-30, 45)
        for y in ys: V += [(X + d, y, h) for d, h in z]
        n = len(z); o = malla('Quitamiedos', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], g, True)
        for y in np.arange(-28, 45, 4.): c = [(-2.42 + sx * .05, y + sy * .03, h) for h in (-.2, .74) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; malla('Poste', c, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], g)
        import glob; r = np.random.default_rng(12); med = {q['img']: q for i in range(3) for q in json.load(open(os.path.join(P0, 'out', 'arboles', f'medidas_{i}.json')))}; ma = {}
        for k in range(95):
            n = list(med)[int(r.integers(len(med)))]; q = med[n]; lado = -1 if r.random() < .62 else 1; d = 3.2 + 11 * r.random() ** 1.3 if lado < 0 else 13.5 + 9 * r.random(); x = lado * d + (-2.4 if lado < 0 else 0); y = r.uniform(-26, 52); h, w = q['alto'] * r.uniform(.8, 1.15), q['ancho'] * r.uniform(.85, 1.15)
            if n not in ma:
                m = bpy.data.materials.new(n); N, L, out = E.nodos(m); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(P0, 'out', 'arboles', n)); di = N.new('ShaderNodeBsdfDiffuse'); tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(t.outputs[0], di.inputs[0]); L.new(t.outputs[1], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(di.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); ma[n] = m
            u = Vector((-(y - .8), x, 0)).normalized(); b0 = -.6 if lado < 0 else -.1; o = malla('Arbol', [(x - u.x * w / 2, y - u.y * w / 2, b0), (x + u.x * w / 2, y + u.y * w / 2, b0), (x + u.x * w / 2, y + u.y * w / 2, b0 + h), (x - u.x * w / 2, y - u.y * w / 2, b0 + h)], [(0, 1, 2, 3)], ma[n]); uv = o.data.uv_layers.new(); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])


def camara(s, ojo, guin, cab, alab, fov):
    c = bpy.data.objects.get('cam2')
    if c is None: d = bpy.data.cameras.new('cam2'); c = bpy.data.objects.new('cam2', d); s.collection.objects.link(c); d.clip_start = .01; d.clip_end = 300; d.sensor_fit = 'VERTICAL'
    s.camera = c; c.data.type = 'PERSP'; c.data.angle = math.radians(fov); B = K.base(guin, cab, alab); c.matrix_world = Matrix(((B[0][0], B[1][0], -B[2][0], ojo[0]), (B[0][1], B[1][1], -B[2][1], ojo[1]), (B[0][2], B[1][2], -B[2][2], ojo[2]), (0, 0, 0, 1))); return c


def calcular(s, d, W, H, spp, extra, limpio=True):
    """Todas las luces por separado, sin ruido → .npy (media precisión), con distancia (z) y máscaras."""
    r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.use_border = False; s.cycles.samples = spp; os.makedirs(d, exist_ok=True)
    if s.compositing_node_group: bpy.data.node_groups.remove(s.compositing_node_group)
    t = bpy.data.node_groups.new('C', 'CompositorNodeTree'); s.compositing_node_group = t; N, L = t.nodes, t.links; rl = N.new('CompositorNodeRLayers'); f = N.new('CompositorNodeOutputFile'); f.directory = d + '/'; f.file_name = ''; f.format.media_type = 'IMAGE'; f.format.file_format = 'OPEN_EXR'; f.format.color_depth = '16'; f.format.exr_codec = 'ZIP'
    for g in GR:
        q = N.new('CompositorNodeDenoise'); q.inputs['Prefilter'].default_value = 'Fast' if limpio else 'None'; q.inputs['Quality'].default_value = 'High' if limpio else 'Balanced'
        L.new(rl.outputs['Combined_' + g], q.inputs['Image']); L.new(rl.outputs['Denoising Albedo'], q.inputs['Albedo']); L.new(rl.outputs['Denoising Normal'], q.inputs['Normal']); f.file_output_items.new('RGBA', g); L.new(q.outputs[0], f.inputs[g])
    for a in ('m_pantalla', 'm_cuadro', 'm_cristal'): f.file_output_items.new('FLOAT', a); L.new(rl.outputs[a], f.inputs[a])
    f.file_output_items.new('FLOAT', 'z'); L.new(rl.outputs['Depth'], f.inputs['z']); r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', 4)); t0 = time.time(); bpy.ops.render.render(); t0 = time.time() - t0; A_ = {}
    for n in sorted(os.listdir(d)):
        if n.endswith('.exr'):
            im = bpy.data.images.load(os.path.join(d, n)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1]; g = n[:-4]; A_[g] = (np.minimum(a[..., 0], 500) if g == 'z' or g.startswith('m_') else a[..., :3]).astype(np.float16); bpy.data.images.remove(im); os.remove(os.path.join(d, n))
    return A_, t0


def tono(x): a, b, c, d, e = 2.51, .03, 2.43, .59, .14; return np.clip(x * (a * x + b) / (x * (c * x + d) + e), 0, 1) ** (1 / 2.2)
def guardar_png(y, ruta):
    h, w = y.shape[:2]; im = bpy.data.images.new('png', w, h); im.colorspace_settings.name = 'Non-Color'; b = np.ones((h, w, 4), np.float32); b[..., :3] = y[::-1]; im.pixels.foreach_set(b.ravel()); im.filepath_raw = ruta; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)


if __name__ == '__main__':
    a = sys.argv[1:]; t0 = time.time()
    if a[0] in ('mov', 'tira'):                              # mov TRAMO paso proceso/procesos [alto] [muestras]   ·   tira TRAMO cada [alto] [muestras]: hoja pequeña para ver el recorrido
        C = Cap2(); sc = C.s; n = K.nfot(a[1]); q = K.mov(a[1], np.arange(-1, n + 1) / K.FPS); print(f'preparar {time.time() - t0:.1f} s', flush=True); sc.render.fps = K.FPS
        for i in range(n + 2):
            c = camara(sc, q['ojo'][i], q['guin'][i], q['cab'][i], q['alab'][i], q['fov'][i]); c.rotation_mode = 'QUATERNION'; Q = c.matrix_world.to_quaternion(); L_ = c.matrix_world.to_translation()
            if i and Q.dot(QA) < 0: Q.negate()
            QA = Q.copy(); c.location, c.rotation_quaternion = L_, Q; f = i; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.keyframe_insert('lens', frame=f)
            for nom, k in (('PuertaTD', 'td'), ('PuertaCI', 'ci')): C.puerta(nom, q[k][i]); C.puertas[nom].keyframe_insert('rotation_euler', frame=f)
        ma = None
        if a[1] == 'tocar':
            import tocar; ma = tocar.Mano(C)
            for i in range(n + 2): b_, l_, _ = tocar.gesto((i - 1) / K.FPS); ma.poner(b_, l_, marco=i)
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.motion_blur_position = 'CENTER'; sc.cycles.sample_clamp_direct = 30
        C.ver()
        ti = a[0] == 'tira'; paso_ = int(a[2]); pr, prs = (0, 1) if ti else (int(x) for x in a[3].split('/')); H = int(a[3 if ti else 4]) if len(a) > (3 if ti else 4) else (270 if ti else 960); spp = int(a[4 if ti else 5]) if len(a) > (4 if ti else 5) else (5 if ti else 20); W = H * 9 // 16; ti_ = []
        dd = os.path.join(O, 'prueba' if ti else 'mov', a[1]); os.makedirs(dd, exist_ok=True)
        for i in ([int(x) for x in os.environ['SOLO'].split(',')] if 'SOLO' in os.environ else list(range(*(int(x) for x in os.environ.get('RANGO', f'0-{n}').split('-')), paso_))[pr::prs]):
            f_ = os.path.join(dd, f'{i:03d}.npz')
            if not ti and os.path.exists(f_): continue
            if ma: b_, _, m_ = tocar.gesto(i / K.FPS); ma.ceder(b_, m_)
            sc.frame_set(i + 1); z, t = calcular(sc, os.path.join(dd, f'tmp{i:03d}'), W, H, spp, {}, False); os.rmdir(os.path.join(dd, f'tmp{i:03d}'))
            if ti: ti_.append(tono(sum(z[g].astype(np.float32) * np.array(MEZ[g], np.float32) for g in GR)))
            else:
                w = {g: (x.view(np.uint16) + 8 & 0xFFF0) if g in GR else x.view(np.uint16) & 0xFFC0 for g, x in z.items() if g != 'm_cristal' and (g in GR or g == 'z' or x.max() > 0)}; np.savez_compressed(f_ + '.tmp.npz', **w); os.replace(f_ + '.tmp.npz', f_)
            print(f'{a[0].upper()} {a[1]} {i}: {t:.1f} s', flush=True)
        if ti: k = 8; ti_ += [np.zeros_like(ti_[0])] * (-len(ti_) % k); guardar_png(np.vstack([np.hstack(ti_[j:j + k]) for j in range(0, len(ti_), k)]), os.path.join(O, 'prueba', f'tira_{a[1]}.png')); os.rmdir(dd)
    if a[0] in ('prueba', 'vista'):
        C = Cap2(); print(f'preparar {time.time() - t0:.1f} s', flush=True); esc = float(a[2]) if len(a) > 2 else .25
        for n in a[1].split(','):
            v = K.VISTAS[n]; C.puerta('PuertaTD', v.get('td', 0)); C.puerta('PuertaCI', v.get('ci', 0)); camara(C.s, v['ojo'], v['guin'], v['cab'], v.get('alab', 0), v['fov']); W, H = v.get('res', (1080, 1920)); d = os.path.join(O, 'vistas' if a[0] == 'vista' else 'prueba', n)
            C.ver(v.get('ocultar', ()))
            if 'mano' in v: import tocar; ma = tocar.Mano(C); b, l, mo = (v['mano'], 0., 1.) if not isinstance(v['mano'], tuple) else v['mano']; ma.poner(b, l); ma.ceder(b, mo); C.ver()
            q, t = calcular(C.s, d, int(W * esc), int(H * esc), int(a[3]) if len(a) > 3 else 12, {}, a[0] == 'vista')
            if a[0] == 'vista':
                for g, z in q.items(): np.save(os.path.join(d, g + '.npy'), z)
                json.dump({**{k: (list(z) if isinstance(z, tuple) else z) for k, z in v.items()}, 'W': int(W * esc), 'H': int(H * esc)}, open(os.path.join(d, 'cam.json'), 'w'))
            m = sum(q[g].astype(np.float32) * np.array(MEZ[g], np.float32) for g in GR); guardar_png(tono(m * float(os.environ.get('EXPO', 1))), os.path.join(O, 'prueba', n + '.png')); print(f'{a[0].upper()} {n}: {t:.1f} s', {g: round(float(np.percentile(q[g].astype(np.float32), 95)), 4) for g in GR}, flush=True)
            if a[0] == 'prueba':
                import shutil; shutil.rmtree(d, ignore_errors=True)
