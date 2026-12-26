"""«Asiento trasero»: la escena de noche dentro del coche y sus vistas (Blender Cycles), con CADA LUZ POR SEPARADO (grupos de luz):
  pantalla  la pantalla central (blanca: el color y el parpadeo se ponen al montar)      cuadro   el cuadro de mandos
  fuera     la carretera iluminada por los faros, que rebota hacia dentro                cielo    la noche
  piloto    las luces rojas de atrás en la lluvia (se ven por la luneta)                 botones  los iconos de los mandos
  aviso     el testigo del cinturón que va en el techo, encima del retrovisor
La cámara son los ojos de quien conduce y no se mueve del sitio: basta con calcular cada vista UNA vez; montar.py gira la mirada dentro.
    /opt/bpy/bin/python blender/escena.py VISTA [escala] [muestras]     → out/vistas/VISTA/{grupo}.exr, alfa.exr, m_*.exr, cam.json
Ejes: metros, Z arriba, el coche mira a −Y; +X = izquierda (conductor). Guiñada positiva = girar la cabeza a la derecha."""
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
P = os.path.abspath(os.path.join(AQUI, '..'))
GRUPOS = ['pantalla', 'cuadro', 'fuera', 'cielo', 'piloto', 'botones', 'aviso']
OJO = Vector((0.38, -0.02, 1.24))              # los ojos de quien conduce
ESPEJO = Vector((0.0029, -0.412, 1.2806))      # centro del retrovisor
MIRA_ATRAS = Vector((-0.34, 1.05, 1.13))       # adonde apunta el retrovisor: el asiento de atrás a la derecha y la luneta
GIRO_ESPEJO = 0.47
CAM_ESPEJO = Vector((0.02, -0.40, 1.25))


def direccion(guinada, cabeceo):
    a, b = math.radians(guinada), math.radians(cabeceo)
    return Vector((-math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))


def nodos(m):
    m.use_nodes = True; m.node_tree.nodes.clear(); N = m.node_tree.nodes
    return N, m.node_tree.links, N.new('ShaderNodeOutputMaterial')


def aov(N, L, nombre, valor=1.0):
    a = N.new('ShaderNodeOutputAOV'); a.aov_name = nombre; a.inputs['Value'].default_value = valor


def mat_pantalla(nombre, mascara):
    """Para la cámara, cristal negro (el contenido lo pinta montar.py); para todo lo demás, una luz blanca."""
    m = bpy.data.materials.new(nombre); N, L, out = nodos(m)
    lp = N.new('ShaderNodeLightPath'); mx = N.new('ShaderNodeMixShader'); em = N.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.0
    b = N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0.006, 0.006, 0.007, 1); b.inputs['Roughness'].default_value = 0.09
    L.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); L.new(em.outputs[0], mx.inputs[1]); L.new(b.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    aov(N, L, mascara); return m


def luz_malla(nombre, V, F, expr, grupo, camara=False):
    """Superficie que emite según una fórmula del punto (expr(N, L, posición) → enchufe con la fuerza)."""
    me = bpy.data.meshes.new(nombre); me.from_pydata(V, [], F); o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o)
    m = bpy.data.materials.new(nombre); N, L, out = nodos(m); em = N.new('ShaderNodeEmission'); g = N.new('ShaderNodeNewGeometry')
    L.new(expr(N, L, g.outputs['Position']), em.inputs['Strength']); L.new(em.outputs[0], out.inputs[0])
    me.materials.append(m); o.lightgroup = grupo; o.visible_camera = camara; o.visible_shadow = False
    return o


def gauss(ejes):
    """exp(−Σ((p−c)/s)²) de las coordenadas dadas: {0: (cx, sx), 1: (cy, sy)…} × fuerza"""
    def f(N, L, pos, k=ejes.get('k', 1.0)):
        sx = N.new('ShaderNodeSeparateXYZ'); L.new(pos, sx.inputs[0]); acc = None
        for e in (0, 1, 2):
            if e not in ejes:
                continue
            c, s = ejes[e]
            a = N.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; L.new(sx.outputs[e], a.inputs[0]); a.inputs[1].default_value = c
            d = N.new('ShaderNodeMath'); d.operation = 'DIVIDE'; L.new(a.outputs[0], d.inputs[0]); d.inputs[1].default_value = s
            q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(d.outputs[0], q.inputs[0]); L.new(d.outputs[0], q.inputs[1])
            if acc is None:
                acc = q
            else:
                z = N.new('ShaderNodeMath'); z.operation = 'ADD'; L.new(acc.outputs[0], z.inputs[0]); L.new(q.outputs[0], z.inputs[1]); acc = z
        n = N.new('ShaderNodeMath'); n.operation = 'MULTIPLY'; L.new(acc.outputs[0], n.inputs[0]); n.inputs[1].default_value = -1
        x = N.new('ShaderNodeMath'); x.operation = 'EXPONENT'; L.new(n.outputs[0], x.inputs[0])
        r = N.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; L.new(x.outputs[0], r.inputs[0]); r.inputs[1].default_value = k
        return r.outputs[0]
    return f


def espejo():
    o = bpy.data.objects['RearviewMirror_Shell_0']; me = o.data
    n = Vector((0.1304, 0.9847, -0.1159)).normalized()
    u = ((OJO - ESPEJO).normalized() + (MIRA_ATRAS - ESPEJO).normalized()).normalized()
    R = n.rotation_difference(u).to_matrix().to_4x4()
    # el cristal, con su propio material (las caras planas que miran atrás)
    MW = o.matrix_world.copy(); R3 = MW.to_3x3().inverted().transposed()
    m = bpy.data.materials.new('EspejoCristal'); N, L, out = nodos(m); g = N.new('ShaderNodeBsdfGlossy'); g.inputs[0].default_value = (0.82, 0.84, 0.85, 1); g.inputs['Roughness'].default_value = 0.0
    L.new(g.outputs[0], out.inputs[0]); aov(N, L, 'm_espejo'); me.materials.append(m); k = len(me.materials) - 1; c = 0
    for p in me.polygons:
        nn = (R3 @ p.normal).normalized(); d = (MW @ p.center).dot(n)
        if nn.dot(n) > 0.99 and d > -0.575:
            p.material_index = k; c += 1
    S = Matrix.Diagonal((1.22, 1.22, 1.22, 1))
    T = Matrix.Translation(ESPEJO)
    G = Matrix.Rotation(math.radians(9.66 * GIRO_ESPEJO), 4, u)           # recto en la imagen, visto desde los ojos
    o.matrix_world = T @ G @ R @ S @ T.inverted() @ MW
    print('espejo: caras de cristal', c, 'normal', [round(x, 4) for x in u])
    return u


def montar(manos_=True):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(P, 'out', os.environ.get('COCHE', 'coche.blend')))
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    n = espejo()
    for obj, mat, gr, masc in (('InfoTainment Screen_infotainmentScreen_0', 'P1', 'pantalla', 'm_pantalla'), ('SpeedoScreen_Speedometer_0', 'P2', 'cuadro', 'm_cuadro')):
        o = bpy.data.objects[obj]; o.data.materials.clear(); o.data.materials.append(mat_pantalla(mat, masc)); o.lightgroup = gr
    for o in bpy.data.objects:
        if o.type == 'MESH' and any(sl.material and sl.material.node_tree and 'ICONOS' in sl.material.node_tree.nodes for sl in o.material_slots):
            o.lightgroup = 'botones'
    # fuera: el asfalto iluminado por los faros (luz fría que entra por el parabrisas desde abajo) y la bruma delante del morro
    luz_malla('LuzFuera', [(-7, -30, 0.02), (7, -30, 0.02), (7, -4, 0.02), (-7, -4, 0.02)], [(0, 1, 2, 3)], gauss({0: (0, 3.6), 1: (-10, 6.5), 'k': 1.0}), 'fuera')
    luz_malla('LuzBruma', [(-6, -9, -0.2), (6, -9, -0.2), (6, -9, 3.0), (-6, -9, 3.0)], [(0, 3, 2, 1)], gauss({0: (0, 3.0), 2: (0.8, 0.9), 'k': 0.35}), 'fuera')
    # detrás: la lluvia y el asfalto teñidos por los pilotos (se ve por la luneta)
    luz_malla('LuzPiloto', [(-5, 5.2, -0.3), (5, 5.2, -0.3), (5, 5.2, 4.0), (-5, 5.2, 4.0)], [(0, 1, 2, 3)], gauss({0: (0, 2.0), 2: (0.6, 0.85), 'k': 1.0}), 'piloto', camara=True)
    luz_malla('LuzPilotoSuelo', [(-3, 2.6, 0.02), (3, 2.6, 0.02), (3, 5.1, 0.02), (-3, 5.1, 0.02)], [(0, 1, 2, 3)], gauss({0: (0, 1.3), 1: (3.2, 1.3), 'k': 0.8}), 'piloto')
    # testigo del cinturón en la moldura negra del techo, encima del retrovisor (el dibujo del icono lo pone montar.py)
    c = Vector((-0.005, -0.4125, 1.3245)); nn = Vector((0.0, 0.72, -0.69)).normalized(); a1 = Vector((1, 0, 0)); a2 = nn.cross(a1); c += nn * 0.0015
    luz_malla('LuzAviso', [tuple(c + a1 * sx * 0.010 + a2 * sy * 0.0055) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], gauss({'k': 1.0, 0: (0, 9.0)}), 'aviso')
    if manos_:                                     # quien conduce: manos, mangas y rodillas
        sys.path.insert(0, AQUI); import manos; manos.poner(s)
    w = bpy.data.worlds.new('noche'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = 1.0
    w.lightgroup = 'cielo'
    vl = s.view_layers[0]
    for g in GRUPOS:
        vl.lightgroups.add(name=g)
    for a in ('m_espejo', 'm_pantalla', 'm_cuadro'):
        x = vl.aovs.add(); x.name = a; x.type = 'VALUE'
    vl.cycles.denoising_store_passes = True
    c = s.cycles
    c.use_denoising = False; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 10
    c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = 0.8; c.sample_clamp_indirect = 3.0; c.sample_clamp_direct = 0; c.use_light_tree = True
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02; c.adaptive_min_samples = 16
    s.render.film_transparent = True; c.film_exposure = 1.0; s.view_settings.view_transform = 'Raw' if 'Raw' in [v.identifier for v in s.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    return s, n


# ---------------------------------------------------------------- vistas
VISTAS = {
    # desde los ojos: todo el salpicadero, la luna, el espejo y el lado del copiloto (sin el volante, que gira aparte)
    'general': dict(tipo='pano', loc=OJO, guin=(-42, 80), cab=(-62, 36), ppg=20, spp=40, ocultar=['SteeringWheel_', 'Mano', 'Manga']),
    'lado': dict(tipo='pano', loc=OJO, guin=(74, 178), cab=(-52, 40), ppg=11, spp=48, ocultar=['SteeringWheel_', 'Mano', 'Manga']),
    'volante': dict(tipo='pano', loc=OJO, guin=(-58, 60), cab=(-78, -8), ppg=22, spp=44, solo=['SteeringWheel_', 'Mano', 'Manga']),
    'pantalla': dict(tipo='persp', loc=OJO, guin=29.3, cab=-24.4, fov=30, res=(1000, 1500), spp=48, ocultar=['SteeringWheel_']),
    'retrovisor': dict(tipo='persp', loc=OJO, guin=43.9, cab=5.5, fov=27, res=(1600, 1300), spp=48, ocultar=['SteeringWheel_']),
    # la mirada «dentro» del espejo: el asiento de atrás a la derecha (se monta del revés, como en un espejo)
    'dentro': dict(tipo='persp', loc=Vector((-0.07, 0.0, 1.31)), a=Vector((-0.40, 0.90, 0.82)), fov=59.7, res=(1500, 1950), spp=56, ocultar=['RearviewMirror', 'CeilingConsole']),
    # pruebas
    'p_frente': dict(tipo='persp', loc=OJO, guin=3, cab=-10, fov=78, res=(1080, 1920), spp=48),
    'p_pantalla': dict(tipo='persp', loc=OJO, guin=28.8, cab=-20.4, fov=34, res=(1080, 1920), spp=48),
    'p_espejo': dict(tipo='persp', loc=OJO, guin=43.9, cab=8.0, fov=44, res=(1080, 1920), spp=48),
    'c1': dict(tipo='persp', loc=Vector((-0.02, -0.15, 1.30)), a=Vector((-0.42, 0.90, 0.80)), fov=58, res=(1080, 1920), spp=48, ocultar=['RearviewMirror', 'CeilingConsole']),
    'c2': dict(tipo='persp', loc=Vector((-0.12, 0.08, 1.31)), a=Vector((-0.42, 0.90, 0.76)), fov=62, res=(1080, 1920), spp=48, ocultar=['RearviewMirror', 'CeilingConsole']),
    'p_dentro': dict(tipo='persp', loc=CAM_ESPEJO, guin=180 - 14, cab=-12, fov=60, res=(1080, 1920), spp=48, ocultar=['RearviewMirror', 'CeilingConsole']),
}


def camara(s, v):
    if 'a' in v:                                   # vista dada por el punto al que mira
        d = (v['a'] - v['loc']).normalized(); v['cab'] = math.degrees(math.asin(d.z)); v['guin'] = math.degrees(math.atan2(-d.x, -d.y))
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); s.collection.objects.link(o); o.location = v['loc']; c.clip_start = 0.01; c.clip_end = 200
    if v['tipo'] == 'persp':
        d = direccion(v['guin'], v['cab']); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(v['fov']); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); W, H = v['res']
    else:
        c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; o.rotation_euler = direccion(0, 0).to_track_quat('-Z', 'Y').to_euler()
        c.longitude_min, c.longitude_max = [math.radians(x) for x in v['guin']]; c.latitude_min, c.latitude_max = [math.radians(x) for x in v['cab']]
        W, H = [int(round((b - a) * v['ppg'])) for a, b in (v['guin'], v['cab'])]
    s.camera = o
    return o, W, H


def salida(s, nombre, dir_, grupos=None, rapido=False):
    """Compositor: cada grupo de luz limpio de ruido por separado → un EXR por grupo."""
    t = bpy.data.node_groups.new('C', 'CompositorNodeTree'); s.compositing_node_group = t; N, L = t.nodes, t.links
    rl = N.new('CompositorNodeRLayers'); f = N.new('CompositorNodeOutputFile'); f.directory = dir_; f.file_name = ''
    f.format.media_type = 'IMAGE'; f.format.file_format = 'OPEN_EXR'; f.format.color_depth = '16'; f.format.exr_codec = 'DWAA' if 'DWAA' in [e.identifier for e in f.format.bl_rna.properties['exr_codec'].enum_items] else 'ZIP'
    for g in grupos or GRUPOS:
        d = N.new('CompositorNodeDenoise')
        if rapido:                                  # sin limpiar antes las guías: 5 veces más rápido y, a oscuras, igual
            d.inputs['Prefilter'].default_value = 'None'; d.inputs['Quality'].default_value = 'Balanced'
        L.new(rl.outputs['Combined_' + g], d.inputs['Image']); L.new(rl.outputs['Denoising Albedo'], d.inputs['Albedo']); L.new(rl.outputs['Denoising Normal'], d.inputs['Normal'])
        f.file_output_items.new('RGBA', g); L.new(d.outputs[0], f.inputs[g])
    f.file_output_items.new('FLOAT', 'alfa'); L.new(rl.outputs['Alpha'], f.inputs['alfa'])
    for a in ('m_espejo', 'm_pantalla', 'm_cuadro'):
        f.file_output_items.new('FLOAT', a); L.new(rl.outputs[a], f.inputs[a])


def empaquetar(d):
    """Los EXR de Blender → un .npy por grupo (media precisión, fila 0 = arriba), que se abren al instante y sin copiar a memoria."""
    for f in sorted(os.listdir(d)):
        if not f.endswith('.exr'):
            continue
        im = bpy.data.images.load(os.path.join(d, f)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size
        a = np.empty(w * h * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, im.channels)[::-1]
        g = f[:-4]; a = a[..., 0] if (g == 'alfa' or g.startswith('m_')) else a[..., :3]
        np.save(os.path.join(d, g + '.npy'), a.astype(np.float16)); bpy.data.images.remove(im); os.remove(os.path.join(d, f))


def render(nombre, escala=1.0, spp=None, v=None, s=None, dir_=None):
    v = v or VISTAS[nombre]
    if s is None:
        s, _ = montar()
    o, W, H = camara(s, v)
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = max(8, int(W * escala)), max(8, int(H * escala)), 100
    s.cycles.samples = spp or v['spp']
    for ob in bpy.data.objects:
        if ob.type != 'MESH':
            continue
        if any(ob.name.startswith(k) for k in v.get('ocultar', [])):
            ob.visible_camera = False
        if 'solo' in v and not any(ob.name.startswith(k) for k in v['solo']) and not ob.name.startswith('Luz'):
            ob.is_holdout = True
    d = dir_ or os.path.join(P, 'out', 'vistas', nombre); os.makedirs(d, exist_ok=True)
    salida(s, nombre, d + '/')
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HILOS', 4))
    t = time.time(); bpy.ops.render.render(); dt = time.time() - t
    empaquetar(d)
    json.dump(dict(tipo=v['tipo'], loc=list(v['loc']), guin=v['guin'], cab=v['cab'], fov=v.get('fov'), W=s.render.resolution_x, H=s.render.resolution_y), open(os.path.join(d, 'cam.json'), 'w'))
    print(f'VISTA {nombre} {s.render.resolution_x}x{s.render.resolution_y} {s.cycles.samples} muestras: {dt:.1f} s', sorted(os.listdir(d)), flush=True)


if __name__ == '__main__':
    a = [x for x in sys.argv[1:]]
    if a and a[0].endswith('.py'):
        a = a[1:]
    render(a[0], float(a[1]) if len(a) > 1 else 1.0, int(a[2]) if len(a) > 2 else None)
