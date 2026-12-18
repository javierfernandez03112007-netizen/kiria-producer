"""Renders de prueba de la anatomía (fondo neutro, maniquí MakeHuman, almohadas provisionales).

    /opt/bpy/bin/python muestras.py columna|posturas|lateral_f|revelar|nuca  [--res 540] [--spp 48]

Salida: muestras/<nombre>.jpg (y el tiempo de render en pantalla).
"""
import argparse
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import anatomia as AN  # noqa: E402

OUT = os.path.join(HERE, 'muestras')


def escena(res=540, spp=48, fondo=(0.62, 0.62, 0.63)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = spp
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 8; sc.cycles.transparent_max_bounces = 16
    sc.render.resolution_x = res; sc.render.resolution_y = res * 16 // 9
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    w = bpy.data.worlds.new('mundo'); sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*fondo, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    return sc


def luz(nombre, pos, mira, energia, tam=1.0, color=(1, 1, 1)):
    ld = bpy.data.lights.new(nombre, 'AREA'); ld.energy = energia; ld.size = tam; ld.color = color
    ob = bpy.data.objects.new(nombre, ld); bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    d = Vector(mira) - Vector(pos)
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob


def camara(pos, mira, lente=50):
    cd = bpy.data.cameras.new('cam'); cd.lens = lente; cd.sensor_width = 36; cd.sensor_fit = 'HORIZONTAL'
    cd.dof.use_dof = False
    ob = bpy.data.objects.new('cam', cd); bpy.context.scene.collection.objects.link(ob)
    ob.location = pos
    ob.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = ob
    return ob


def suelo(z=0.0, color=(0.55, 0.55, 0.56), tam=20):
    bpy.ops.mesh.primitive_plane_add(size=tam, location=(0, 0, z))
    ob = bpy.context.active_object
    m = bpy.data.materials.new('suelo'); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = 0.8
    ob.data.materials.append(m)
    return ob


def render(nombre):
    os.makedirs(OUT, exist_ok=True)
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, nombre + '.jpg')
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t0
    print(f'RENDER {nombre}: {dt:.1f} s a {sc.render.resolution_x}x{sc.render.resolution_y}, {sc.cycles.samples} muestras')
    return dt


def luces_estudio(c):
    c = Vector(c)
    luz('clave', c + Vector((-1.2, -1.0, 1.2)), c, 45, 1.2)
    luz('relleno', c + Vector((1.5, -0.8, 0.3)), c, 18, 1.5)
    luz('contra', c + Vector((0.6, 1.4, 0.9)), c, 35, 0.8)


def cama_simple():
    """Colchón gris (parte de arriba en z = 0,55) para las muestras."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.55 - 0.11))
    ob = bpy.context.active_object; ob.scale = (1.5, 2.0, 0.22)
    bev = ob.modifiers.new('b', 'BEVEL'); bev.width = 0.04; bev.segments = 6
    m = bpy.data.materials.new('colchon'); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (0.72, 0.72, 0.73, 1); p.inputs['Roughness'].default_value = 0.9
    ob.data.materials.append(m)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    return ob


def almohada_generica(alto, fondo=0.40, ancho=0.62, blanda=False, yc=0.72):
    """Almohada genérica (no la del cliente): un cojín rectangular redondeado de «alto» m, centrado en y = yc."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, yc, 0.55 + alto / 2 - 0.01))
    ob = bpy.context.active_object; ob.scale = (ancho, fondo, alto)
    bpy.ops.object.transform_apply(scale=True)
    bev = ob.modifiers.new('b', 'BEVEL'); bev.width = min(alto, fondo) * 0.45; bev.segments = 8
    if blanda:   # la cabeza la hunde: un hoyo ancho en el centro
        bpy.ops.object.modifier_apply(modifier='b')
        sub = ob.modifiers.new('s', 'SUBSURF'); sub.levels = 3
        bpy.ops.object.modifier_apply(modifier='s')
        for v in ob.data.vertices:
            if v.co.z > 0:
                r2 = (v.co.x / 0.16) ** 2 + ((v.co.y - 0.0) / 0.13) ** 2
                v.co.z -= alto * 0.62 * math.exp(-r2)
    else:
        sub = ob.modifiers.new('s', 'SUBSURF'); sub.levels = 2
    m = bpy.data.materials.new('funda'); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (0.86, 0.86, 0.85, 1); p.inputs['Roughness'].default_value = 0.85
    ob.data.materials.append(m)
    for s in ob.data.polygons:
        s.use_smooth = True
    return ob


def _malla_mundo(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    oe = ob.evaluated_get(dg)
    me = oe.to_mesh()
    V = np.array([ob.matrix_world @ v.co for v in me.vertices])
    F = [tuple(p.vertices) for p in me.polygons]
    oe.to_mesh_clear()
    return V, F


def acostar(arm, cuerpo, y_cabeza=0.70, hundir=0.012):
    """Tumba el cuerpo boca arriba (cabeza hacia +Y, cara arriba) con la espalda alta en el colchón (hundida «hundir»)
    y el punto más bajo de la cabeza en y = y_cabeza. Devuelve la altura de ese punto (para la almohada)."""
    arm.rotation_euler = (-math.pi / 2, 0, 0); arm.location = (0, 0, 0)
    bpy.context.view_layer.update()
    V, _ = _malla_mundo(cuerpo)
    R = np.zeros(len(cuerpo.data.vertices) * 3); cuerpo.data.attributes['rest'].data.foreach_get('vector', R)
    R = R.reshape(-1, 3)
    esp = V[(R[:, 2] > 1.15) & (R[:, 2] < 1.42) & (np.abs(R[:, 0]) < 0.15)]
    cab = V[(R[:, 2] > 1.62)]
    j = np.argmin(cab[:, 2])
    dz = 0.55 - hundir - esp[:, 2].min()
    arm.location = (0, y_cabeza - cab[j, 1], dz)
    bpy.context.view_layer.update()
    return cab[j, 2] + dz


def apoyar(almohada, cuerpo, holgura=0.0):
    """Hunde la superficie de la almohada donde la pisa el cuerpo (rayos hacia arriba contra el cuerpo posado)."""
    from mathutils.bvhtree import BVHTree
    V, F = _malla_mundo(cuerpo)
    bvh = BVHTree.FromPolygons([Vector(v) for v in V], F)
    mw = almohada.matrix_world; mi = mw.inverted()
    me = almohada.data
    for v in me.vertices:
        w = mw @ v.co
        hit = bvh.ray_cast(w - Vector((0, 0, 0.3)), Vector((0, 0, 1)), 0.6)
        if hit[0] is not None and hit[0].z < w.z + holgura:
            # dentro del cuerpo: baja al contacto
            hit2 = bvh.ray_cast(w + Vector((0, 0, 1e-4)), Vector((0, 0, 1)), 0.5)
            if hit2[0] is not None and (hit2[1].dot(Vector((0, 0, 1))) > 0):   # estamos dentro (la salida mira hacia arriba)
                v.co = mi @ Vector((w.x, w.y, hit[0].z - holgura))
    me.update()


def base(contexto=True, piel=True):
    arm, cu = AN.cuerpo_mh()
    A = AN.construir(arm, cu if piel else None, contexto=contexto)
    if not piel:
        cu.hide_render = True
    return A, arm, cu


# ------------------------------------------------------------------------------------------------------- muestras
def m_columna(a):
    escena(a.res, a.spp, fondo=(0.80, 0.80, 0.81))
    A, arm, cu = base(contexto=False, piel=False)
    for n in AN.MUSCULOS + AN.PROFUNDOS + AN.DELANTE:
        if n in A['obj']:
            AN.mostrar(A, n, False)
    c = (0, -0.04, 1.58)
    luces_estudio(c)
    camara((-0.50, 0.30, 1.62), (0, -0.04, 1.55), 85)
    return render('columna')


def m_conjunto(a):
    """Cuello de pie, piel abierta por el lado derecho: para revisar el encaje."""
    escena(a.res, a.spp, fondo=(0.80, 0.80, 0.81))
    A, arm, cu = base()
    AN.revelar(A, 1.0, 'lado_d')
    if a.lateral:
        AN.vista_lateral(A, 'd')
    AN.posar_cuello(arm, a.pose, 1.0)
    AN.tension(A, a.tension)
    c = (0, -0.03, 1.57)
    luces_estudio(c)
    camara((-0.80, -0.05, 1.62), (0, -0.03, 1.55), 85)
    return render('conjunto_' + a.pose + ('_lateral' if a.lateral else ''))


def m_posturas(a):
    """Las tres posturas tumbado, vistas de lado: almohada alta (doblado), blanda (hundido) y la del cliente (en línea)."""
    escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
    A, arm, cu = base()
    cama_simple()
    pose = a.pose
    AN.posar_cuello(arm, pose, 1.0)
    zc = acostar(arm, cu)
    if pose == 'cuello_doblado_alta':
        alm = almohada_generica(zc - 0.55 + 0.035)
    elif pose == 'cuello_hundido':
        alm = almohada_generica(zc - 0.55 + 0.07, blanda=True)
    else:
        import almohada2
        B = almohada2.construir(json.load(open(os.path.join(os.path.dirname(HERE), 'forma_provisional.json'))))
        alm = B['almohada']
        for o in (B['almohada'], B['ribete']):
            if o:
                o.location = (0, 0.70, 0.54)
                o.rotation_euler = (0, 0, 0)
    for md in list(alm.modifiers):
        bpy.context.view_layer.objects.active = alm
        bpy.ops.object.modifier_apply(modifier=md.name)
    apoyar(alm, cu)
    AN.revelar(A, 1.0, 'lado_d')
    AN.vista_lateral(A, 'd')
    AN.tension(A, 0.0 if pose == 'boca_arriba' else 1.0)
    print('flexión medida:', AN.angulo_cuello(A), ' cabeza apoyada a z =', round(zc, 3))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    def cen(n):
        ob = A['obj'][n]; me = ob.evaluated_get(dg).to_mesh()
        p = np.array([ob.matrix_world @ v.co for v in me.vertices]).mean(0); ob.evaluated_get(dg).to_mesh_clear()
        return Vector(p)
    c = (cen('C4') + cen('occipital')) / 2
    luces_estudio(c)
    if a.cerca:
        camara(c + Vector((-0.62, -0.02, 0.06)), c, 70)
    else:
        camara((-0.78, 0.56, 0.70), (0, 0.585, 0.655), 50)
    return render('postura_' + pose + ('_cerca' if a.cerca else ''))


def _cerca_lateral(A, a, dist=0.62, lente=70, dz=0.06):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    def cen(n):
        ob = A['obj'][n]; me = ob.evaluated_get(dg).to_mesh()
        p = np.array([ob.matrix_world @ v.co for v in me.vertices]).mean(0); ob.evaluated_get(dg).to_mesh_clear()
        return Vector(p)
    c = (cen('C4') + cen('occipital')) / 2
    return c


def m_secuencia(a):
    """Plano A en tres tiempos sobre la almohada alta: piel cerrada, abriéndose y abierta con los músculos tensos."""
    escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
    A, arm, cu = base()
    cama_simple()
    AN.posar_cuello(arm, 'cuello_doblado_alta', 1.0)
    zc = acostar(arm, cu)
    alm = almohada_generica(zc - 0.55 + 0.035)
    for md in list(alm.modifiers):
        bpy.context.view_layer.objects.active = alm
        bpy.ops.object.modifier_apply(modifier=md.name)
    apoyar(alm, cu)
    AN.vista_lateral(A, 'd')
    c = _cerca_lateral(A, a)
    luces_estudio(c)
    camara(c + Vector((-0.62, -0.02, 0.06)), c, 70)
    t = 0
    for i, (r, te) in enumerate(((0.0, 0.0), (0.45, 0.3), (1.0, 1.0))):
        AN.revelar(A, r, 'lado_d'); AN.tension(A, te)
        t += render(f'revelar_{i}')
    return t


def m_tension(a):
    """El mismo cuello abierto, de lado y de pie: músculos en reposo (izquierda) y tensos (derecha)."""
    escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
    A, arm, cu = base()
    AN.revelar(A, 1.0, 'lado_d')
    c = Vector((0, -0.02, 1.565))
    luces_estudio(c)
    camara(c + Vector((-0.55, 0.05, 0.02)), c, 70)
    AN.tension(A, 0.0); render('tension_0')
    AN.tension(A, 1.0); render('tension_1')


def m_nuca(a):
    """Plano C: sentado, visto desde atrás; la nuca se abre y sus músculos se marcan en rojo."""
    escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
    A, arm, cu = base()
    AN.posar_cuello(arm, 'cuello_doblado_alta', 0.3)
    c = Vector((0, 0.03, 1.56))
    luces_estudio(c)
    camara(c + Vector((-0.30, 0.55, 0.12)), c, 70)
    AN.marcar_nuca(A, 0.0); render('nuca_0')
    AN.marcar_nuca(A, 1.0); render('nuca_1')


def m_lateral_f(a):
    """Plano F: de lado, boca arriba sobre la almohada provisional del cliente, con el cuello en línea (la línea va en
    el montaje). Cámara exactamente lateral."""
    escena(a.res, a.spp, fondo=(0.42, 0.42, 0.43))
    A, arm, cu = base()
    cama_simple()
    AN.posar_cuello(arm, 'boca_arriba', 1.0)
    acostar(arm, cu)
    import almohada2
    B = almohada2.construir(json.load(open(os.path.join(os.path.dirname(HERE), 'forma_provisional.json'))))
    for o in (B['almohada'], B['ribete']):
        if o:
            o.location = (0, 0.70, 0.54)
    alm = B['almohada']
    for md in list(alm.modifiers):
        bpy.context.view_layer.objects.active = alm
        bpy.ops.object.modifier_apply(modifier=md.name)
    apoyar(alm, cu)
    AN.revelar(A, 1.0, 'lado_d'); AN.vista_lateral(A, 'd'); AN.tension(A, 0.0)
    c = _cerca_lateral(A, a)
    luces_estudio(c)
    camara(Vector((-0.75, c.y - 0.06, c.z + 0.005)), Vector((0, c.y - 0.06, c.z + 0.005)), 50)
    return render('plano_f')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('que')
    ap.add_argument('--res', type=int, default=540)
    ap.add_argument('--spp', type=int, default=48)
    ap.add_argument('--pose', default='boca_arriba')
    ap.add_argument('--tension', type=float, default=0.0)
    ap.add_argument('--lateral', action='store_true')
    ap.add_argument('--cerca', action='store_true')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    {'columna': m_columna, 'conjunto': m_conjunto, 'posturas': m_posturas, 'secuencia': m_secuencia, 'tension': m_tension,
     'nuca': m_nuca, 'lateral_f': m_lateral_f}[a.que](a)
