"""«Asiento trasero 2»: el coche ENTERO, con las puertas que se abren. Parte del interior ya preparado (out/coche.blend) y le devuelve lo de fuera
(ruedas, paragolpes, pilotos, aletas…) del modelo libre, sin ninguna marca (ni emblemas ni letras). Separa las puertas por lados y las cuelga de sus bisagras.
    /opt/bpy/bin/python blender/coche2.py            → out/coche2.blend
Puertas: «PuertaTD» (trasera derecha) y «PuertaCI» (la del conductor): vacíos con el eje en la bisagra; girar en Z (+ abre la TD, − abre la CI)."""
import os, re
import bpy, bmesh
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); P = os.path.abspath(os.path.join(AQUI, '..'))
GLB, INT, SAL = (os.path.join(P, 'out', *q) for q in (('modelos', 'coche.glb'), ('coche.blend',), ('coche2.blend',)))
MARCA = re.compile(r'^(Emblem|Lettering|Logo Head|Rim Emblem|SteeringWheel Emblem|FrontCamera|Null_null|Gas/Brake|Brake Disc|Caliper|Wheelhub|Misc Head)')
FUERA = re.compile(r'^(Rim|Tire|Grille|LowerGrille|Emitters|Glass Headlight|Glass Running|Glass Turn|Bumper|Exhaust|Foglight|Diffuser|MainReflectors|Frame|Chrome Frame|Taillight|Reflector|Underbody|Trunk_|Side Diff|'
                   r'Lightbulb|Plastic bits|Shell Headlight|Chrome trim Head|Windsheild ?Wiper|WindsheildWiper|LeafCatcher|Fender|MIrrorTurn|MirrorTurn|Hood_)')
TRAS = ('Door Rear', 'RearDoorGlass', 'Plane.027_DoorPanelRear'); DEL = ('Door Front', 'FrontDoorGlass', 'Plane.057_DoorPanelFront', 'MIrror', 'MirrorTurn')
BISAGRA = {'PuertaTD': (-.868, .175, .80), 'PuertaCI': (.868, -.865, .80)}


def mundo(o): me = o.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); M = np.array(o.matrix_world); return V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]


def partir(o, lado):
    """Deja en o solo lo del otro lado y devuelve un objeto nuevo con lo de este (lado: −1 derecha, +1 izquierda)."""
    x = mundo(o)[:, 0] * lado > 0
    if x.all() or not x.any(): return o if x.all() else None
    n = o.copy(); n.data = o.data.copy(); bpy.context.scene.collection.objects.link(n)
    for ob, quita in ((n, ~x), (o, x)):
        b = bmesh.new(); b.from_mesh(ob.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.nonzero(quita)[0]], context='VERTS'); b.to_mesh(ob.data); b.free(); ob.data.update()
    return n


def main():
    bpy.ops.wm.open_mainfile(filepath=INT); antes = set(bpy.data.objects); mats = {m.name: m for m in bpy.data.materials}
    bpy.ops.import_scene.gltf(filepath=GLB); nuevos = [o for o in bpy.data.objects if o not in antes]
    for o in nuevos:
        if o.type == 'MESH' and FUERA.match(o.name) and not MARCA.match(o.name): M = o.matrix_world.copy(); o.parent = None; o.matrix_world = M
    for o in nuevos:
        if o.type != 'MESH' or o.parent is not None or not FUERA.match(o.name) or MARCA.match(o.name): bpy.data.objects.remove(o, do_unlink=True)
    for o in bpy.data.objects:                                # los materiales que ya estaban preparados, los mismos
        if o not in antes and o.type == 'MESH':
            for s in o.material_slots:
                b = re.sub(r'\.\d{3}$', '', s.material.name) if s.material else ''
                if s.material and s.material.name not in mats and b in mats: s.material = mats[b]
    for p, (pref, lado) in {'PuertaTD': (TRAS, -1), 'PuertaCI': (DEL, 1)}.items():
        e = bpy.data.objects.new(p, None); e.location = BISAGRA[p]; bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update(); k = 0
        for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(pref)]:
            n = partir(o, lado)
            if n is None: continue
            n.name = f'{p}·{o.name}'[:60]; M = n.matrix_world.copy(); n.parent = e; n.matrix_parent_inverse = e.matrix_world.inverted(); n.matrix_world = M; k += 1
        print(p, k, 'piezas')
    for _ in range(3):
        for q in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
            for x in list(q):
                if x.users == 0: q.remove(x)
    for im in bpy.data.images:
        if not im.packed_file and im.source == 'FILE': im.pack()
    bpy.ops.wm.save_as_mainfile(filepath=SAL, compress=True); print('guardado', SAL, os.path.getsize(SAL) // 2 ** 20, 'MB', len(bpy.data.objects), 'objetos', [m.name for m in bpy.data.materials])


main()
