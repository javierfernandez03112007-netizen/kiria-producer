"""«Asiento trasero»: prepara el coche de la serie a partir del modelo libre (out/modelos/coche.glb, CC BY, ver FUENTES.md).
Quita lo de fuera que no se ve y TODA marca (emblema, banderas, pantallas), cambia el cuero claro por uno oscuro (salpicadero, puertas) y gris
(asientos), saca los iconos de los botones para iluminarlos y adelanta el asiento del copiloto (deja ver el asiento de atrás en el espejo).
    /opt/bpy/bin/python blender/coche.py            → out/coche.blend
Ejes: metros, Z arriba, el coche mira a −Y; +X = izquierda del coche (el conductor)."""
import os
import re
import bpy
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
P = os.path.abspath(os.path.join(AQUI, '..'))
GLB = os.path.join(P, 'out', 'modelos', 'coche.glb')
SAL = os.path.join(P, 'out', 'coche.blend')

FUERA = re.compile(r'^(Rim|Tire|Brake Disc|Caliper|Wheelhub|Grille|LowerGrille|Emitters|Glass Headlight|Glass Running|Glass Turn|Bumper|Exhaust|Foglight|'
                   r'Diffuser|MainReflectors|Frame|Chrome Frame|Taillight|Reflector|Lettering|Emblem|SteeringWheel Emblem|Rim Emblem|Underbody|Trunk_|Side Diff|'
                   r'Lightbulb|Misc Head|Logo Head|Plastic bits|Shell Headlight|Chrome trim Head|Windsheild ?Wiper|WindsheildWiper|LeafCatcher|FrontCamera|Null_null|'
                   r'Gas/Brake|Fender|MIrrorTurn|MirrorTurn|Hood_)')


def srgb(*c):
    return np.array(c, np.float32) / 255


def pix(im):
    w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    return a.reshape(h, w, 4)


def poner(im, a):
    im.pixels.foreach_set(a.astype(np.float32).ravel()); im.update(); im.pack()


def nueva(nombre, a, cs='sRGB'):
    im = bpy.data.images.new(nombre, a.shape[1], a.shape[0], alpha=False); im.colorspace_settings.name = cs
    b = np.ones(a.shape[:2] + (4,), np.float32); b[..., :3] = a if a.ndim == 3 else a[..., None]
    poner(im, b); return im


def erosion(g, r, f=np.minimum):
    o = g.copy()
    for d in range(1, r + 1):
        for s in (d, -d):
            o = f(o, np.roll(g, s, 0))
    g2 = o.copy()
    for d in range(1, r + 1):
        for s in (d, -d):
            o = f(o, np.roll(g2, s, 1))
    return o


CUERO = {'Dashboard': srgb(40, 38, 38), 'DoorPanelFront': srgb(44, 42, 41), 'DoorPanelRear': srgb(44, 42, 41), 'CenterConsole': srgb(38, 36, 36),
         'Steeringwheel': srgb(34, 33, 33), 'Front_Seat': srgb(128, 119, 111), 'Rear_Seats': srgb(136, 126, 117), 'Shell': srgb(112, 108, 105)}


def principled(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def imagen_de(m, entrada):
    s = principled(m).inputs[entrada]
    vistos, cola = set(), [l.from_node for l in s.links]
    while cola:
        n = cola.pop()
        if n in vistos:
            continue
        vistos.add(n)
        if n.type == 'TEX_IMAGE':
            return n
        for i in n.inputs:
            cola += [l.from_node for l in i.links]
    return None


def grano(m, escala=900.0, prof=0.00012, fuerza=0.55):
    """Grano fino de cuero o de plástico blando encima del mapa de normales del modelo (en coordenadas del propio objeto)."""
    nt = m.node_tree; b = principled(m); N = nt.nodes; L = nt.links
    co = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = escala
    v2 = N.new('ShaderNodeTexNoise'); v2.inputs['Scale'].default_value = escala * 0.35; v2.inputs['Detail'].default_value = 3
    mx = N.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = 0.6
    L.new(co.outputs['Object'], v.inputs['Vector']); L.new(co.outputs['Object'], v2.inputs['Vector'])
    L.new(v.outputs['Distance'], mx.inputs[0]); L.new(v2.outputs['Fac'], mx.inputs[2])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = fuerza; bp.inputs['Distance'].default_value = prof
    L.new(mx.outputs[0], bp.inputs['Height'])
    prev = b.inputs['Normal'].links
    if prev:
        L.new(prev[0].from_socket, bp.inputs['Normal'])
    L.new(bp.outputs['Normal'], b.inputs['Normal'])


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB)
    n0 = len(bpy.data.objects)
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and FUERA.match(o.name):
            bpy.data.objects.remove(o, do_unlink=True)
    # las mallas, sin padres (las transformaciones quedan en cada objeto)
    for o in list(bpy.data.objects):
        if o.type == 'MESH':
            M = o.matrix_world.copy(); o.parent = None; o.matrix_world = M
    for o in list(bpy.data.objects):
        if o.type != 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    print('objetos', n0, '→', len(bpy.data.objects))

    for nombre, col in CUERO.items():
        m = bpy.data.materials[nombre]; b = principled(m)
        nb, no = imagen_de(m, 'Base Color'), imagen_de(m, 'Roughness')
        a = pix(nb.image)[..., :3].copy(); orm = pix(no.image)[..., :3]
        R, G, B = a[..., 0], a[..., 1], a[..., 2]
        beis = np.clip((R - B - 0.03) / 0.05, 0, 1) * np.clip((R - 0.42) / 0.12, 0, 1)
        lum = a.mean(2, keepdims=True); media = float(lum[beis > 0.9].mean())
        nuevo = col[None, None] * np.clip(lum / media, 0.3, 1.25)
        o = a * (1 - beis[..., None]) + nuevo * beis[..., None]
        azul = (B > R + 0.05)                                    # las banderitas de los asientos
        if 'Seat' in nombre:
            o[erosion(azul.astype(np.float32), 7, np.maximum) > 0.5] = col
        # iconos de los botones: cosas claras y finas sobre negro que no son metal
        g = a.min(2); fondo = erosion(g, 5); fondo = erosion(fondo, 5, np.maximum)
        ico = np.clip((g - fondo - 0.18) / 0.2, 0, 1) * (fondo < 0.16) * (orm[..., 2] < 0.5) * (beis < 0.1)
        nb.image = nueva('col_' + nombre, o)
        print(f'{nombre:16s} beis {beis.mean():.2f}  iconos {(ico > 0.5).mean() * 100:.2f} %')
        if nombre in ('Steeringwheel', 'CenterConsole', 'Dashboard'):
            if nombre == 'Dashboard':            # solo los mandos del clima: en el resto del salpicadero serían las costuras
                k = bpy.data.objects['Knobs_Dashboard_0']; m = m.copy(); m.name = 'Mandos'; b = principled(m)
                for sl in k.material_slots:
                    sl.link = 'OBJECT'; sl.material = m
            t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = nueva('ico_' + nombre, ico, 'Non-Color'); t.name = 'ICONOS'
            m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
        b.inputs['Specular IOR Level'].default_value = 0.4
        if nombre in ('Dashboard', 'DoorPanelFront', 'DoorPanelRear', 'Steeringwheel', 'Front_Seat', 'Rear_Seats'):
            grano(m, 700 if 'Seat' in nombre else 1100)
    # el cristal de la palanca llevaba una marca
    m = bpy.data.materials['crystal']
    for n in list(m.node_tree.nodes):
        if n.type == 'TEX_IMAGE':
            m.node_tree.nodes.remove(n)
    # vidrio fino: deja pasar casi todo y refleja lo de dentro según el ángulo
    for nombre, tinte in (('Glass', 0.93),):
        m = bpy.data.materials[nombre]; nt = m.node_tree; nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (tinte, tinte, tinte, 1)
        gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.0
        # (el vidrio tiene grosor pero no refracta: en la cara de salida se invierte el índice o a 60° saldría como un espejo opaco)
        fr = nt.nodes.new('ShaderNodeFresnel'); ge = nt.nodes.new('ShaderNodeNewGeometry'); mr = nt.nodes.new('ShaderNodeMapRange')
        mr.inputs['To Min'].default_value = 1.5; mr.inputs['To Max'].default_value = 1 / 1.5; nt.links.new(ge.outputs['Backfacing'], mr.inputs['Value']); nt.links.new(mr.outputs[0], fr.inputs[0])
        k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 0.8; k.use_clamp = True
        mx = nt.nodes.new('ShaderNodeMixShader'); L = nt.links
        L.new(fr.outputs[0], k.inputs[0]); L.new(k.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    # tapa lisa donde iba el emblema del volante
    v = bpy.data.objects['SteeringWheel_Steeringwheel_0']; me = bpy.data.meshes.new('SteeringWheel_Tapa'); n = 48
    from mathutils import Vector
    eje = Vector((0.0, 0.9643, 0.2648)); c = Vector((0.3857, -0.5405, 0.8478)); a1 = Vector((1, 0, 0)); a2 = eje.cross(a1)
    V = [c + eje * 0.0022] + [c + eje * h + (a1 * np.cos(t) + a2 * np.sin(t)) * r for r, h in ((0.012, 0.0020), (0.020, 0.0008), (0.0255, -0.003)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + k * n + i, 1 + (k + 1) * n + i, 1 + (k + 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n) for k in range(2) for i in range(n)]
    me.from_pydata([tuple(x) for x in V], [], F); me.shade_smooth(); t = bpy.data.objects.new('SteeringWheel_Tapa', me); bpy.context.scene.collection.objects.link(t)
    mt = bpy.data.materials.new('TapaVolante'); mt.use_nodes = True; b = principled(mt); b.inputs['Base Color'].default_value = (0.012, 0.012, 0.012, 1); b.inputs['Roughness'].default_value = 0.35; me.materials.append(mt)
    for o in bpy.data.objects:
        if o.name.startswith('Passenger Seat'):
            o.location.y -= 0.20; o.location.z -= 0.02
    for im in list(bpy.data.images):
        if im.users == 0:
            bpy.data.images.remove(im)
        elif not im.packed_file:
            im.pack()
    bpy.ops.wm.save_as_mainfile(filepath=SAL, compress=False)
    print('guardado', SAL, os.path.getsize(SAL) // 2**20, 'MB')


main()
