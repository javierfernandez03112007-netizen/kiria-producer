"""El dormitorio de «Almohada cervical» (planos A, B, C y J; fondo de D, E y G).

    import sys; sys.path.insert(0, '.../blender/dormitorio')
    import dormitorio as D
    D.escena_base()                       # Cycles, AgX, sin DOF/bloom (opcional si ya tienes tu escena)
    R = D.construir_dormitorio(luz='noche')    # o 'manana'
    A = D.almohada_alta()                 # almohada genérica alta (≈ 19 cm) en el sitio de la del cliente
    B = D.almohada_blanda()               # de plumas; B['hundir'](t) con t = 0..1 (se hunde ≈ 8 cm)
    cams = D.camaras()                    # CAM_A, CAM_B, CAM_C, CAM_J (1080×1920)

Ejes y medidas: ../CONTRATO.md (metros, Z arriba; cama 1,50 × 2,00 centrada en x = 0, cabecero en y = +1,00,
colchón arriba en z = 0,55). El empty ANCLA_ALMOHADA marca el sitio de la almohada del cliente (0, 0,70, 0,54).
Assets: CC0 de Poly Haven (ph.py, caché en cache/, fuera de git). Ver FUENTES.md.
"""
import os, sys, math, json, hashlib
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix, Euler

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import ph

# ---------------------------------------------------------------- medidas
CAMA_W, CAMA_L, TOP = 1.50, 2.00, 0.55
CAB_Y = 1.00                    # cara del colchón en la cabecera
PARED_Y = 1.12                  # pared del cabecero
X_IZQ, X_DER = -2.05, 2.00      # paredes laterales (la ventana, en la derecha)
Y_PIES = -3.30                  # pared del fondo (detrás de la cámara)
TECHO = 2.60
VEN_Y0, VEN_Y1 = -1.30, -0.10   # hueco de la ventana (en la pared derecha)
VEN_Z0, VEN_Z1 = 0.80, 2.25
MESILLA_X = 1.07
ANCLA = (0.0, 0.70, 0.54)


# ---------------------------------------------------------------- utilidades
def col(nombre='Dormitorio'):
    c = bpy.data.collections.get(nombre)
    if c is None:
        c = bpy.data.collections.new(nombre)
        bpy.context.scene.collection.children.link(c)
    return c


def enlazar(ob, c=None):
    (c or col()).objects.link(ob)
    return ob


def malla(nombre, verts, caras, c=None, suave=True):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in caras])
    me.update()
    if suave:
        me.shade_smooth()
    return enlazar(bpy.data.objects.new(nombre, me), c)


def caja(nombre, lo, hi, bisel=0.0, segs=3, mat=None, c=None):
    lo, hi = np.array(lo, float), np.array(hi, float)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector(((v.co.x + 0.5) * (hi[0] - lo[0]), (v.co.y + 0.5) * (hi[1] - lo[1]), (v.co.z + 0.5) * (hi[2] - lo[2])))
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    ob = enlazar(bpy.data.objects.new(nombre, me), c)
    ob.location = Vector(lo)
    if bisel > 0:
        b = ob.modifiers.new('bisel', 'BEVEL'); b.width = bisel; b.segments = segs; b.limit_method = 'NONE'
        me.shade_smooth()
        ob.modifiers.new('wn', 'WEIGHTED_NORMAL').keep_sharp = False
    if mat:
        me.materials.append(mat)
    return ob


def activo(ob):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def aplicar_mods(ob):
    activo(ob)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---------------------------------------------------------------- materiales
def _nodos(m):
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    return nt, nt.nodes, nt.links


def _media_lineal(ruta):
    from PIL import Image
    a = np.asarray(Image.open(ruta).convert('RGB').resize((64, 64)), float) / 255.0
    a = a ** 2.2
    return float((0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]).mean())


def pbr(nombre, tex, tam=1.0, tinte=None, contraste=1.0, rugo=None, bump=1.0, coord='Object', proy='BOX',
        sheen=0.0, spec=0.5, coat=0.0, rot=0.0, res='2k', sss=0.0):
    """Material PBR con texturas de Poly Haven. tam = metros que ocupa una repetición. tinte: color de base
    (se conserva la variación de luminancia de la textura, con «contraste»). rugo = (mín, máx) para remapear la rugosidad."""
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = _nodos(m)
    t = ph.textura(tex, res)
    out = nd.new('ShaderNodeOutputMaterial')
    bs = nd.new('ShaderNodeBsdfPrincipled')
    lk.new(bs.outputs[0], out.inputs['Surface'])
    tc = nd.new('ShaderNodeTexCoord')
    mp = nd.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / tam, 1 / tam, 1 / tam)
    mp.inputs['Rotation'].default_value = (0, 0, rot)
    lk.new(tc.outputs[coord], mp.inputs['Vector'])

    def im(ruta, nc):
        n = nd.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(ruta, check_existing=True)
        if nc:
            n.image.colorspace_settings.name = 'Non-Color'
        if coord != 'UV':
            n.projection = proy
            n.projection_blend = 0.3
        lk.new(mp.outputs[0], n.inputs['Vector'])
        return n

    d = im(t['diff'], False)
    if tinte is None:
        lk.new(d.outputs['Color'], bs.inputs['Base Color'])
    else:
        mu = _media_lineal(t['diff'])
        bw = nd.new('ShaderNodeRGBToBW'); lk.new(d.outputs['Color'], bw.inputs[0])
        mr = nd.new('ShaderNodeMapRange'); mr.clamp = True
        mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = mu
        mr.inputs['To Min'].default_value = 1 - contraste; mr.inputs['To Max'].default_value = 1.0
        mx = nd.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1.0
        mx.inputs['A'].default_value = (*tinte, 1)
        lk.new(mr.outputs[0], mx.inputs['B'])
        lk.new(bw.outputs[0], mr.inputs['Value'])
        lk.new(mx.outputs['Result'], bs.inputs['Base Color'])
        if sss > 0:
            bs.inputs['Subsurface Weight'].default_value = sss
            lk.new(mx.outputs['Result'], bs.inputs['Base Color'])
    if 'rough' in t:
        r = im(t['rough'], True)
        if rugo:
            mr2 = nd.new('ShaderNodeMapRange')
            mr2.inputs['To Min'].default_value, mr2.inputs['To Max'].default_value = rugo
            lk.new(r.outputs['Color'], mr2.inputs['Value'])
            lk.new(mr2.outputs[0], bs.inputs['Roughness'])
        else:
            lk.new(r.outputs['Color'], bs.inputs['Roughness'])
    if 'nor' in t and bump > 0:
        n = im(t['nor'], True)
        nm = nd.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump
        if coord == 'UV':
            nm.space = 'TANGENT'
        lk.new(n.outputs['Color'], nm.inputs['Color'])
        lk.new(nm.outputs[0], bs.inputs['Normal'])
    bs.inputs['Specular IOR Level'].default_value = spec
    if sheen:
        bs.inputs['Sheen Weight'].default_value = sheen
        bs.inputs['Sheen Roughness'].default_value = 0.5
    if coat:
        bs.inputs['Coat Weight'].default_value = coat
        bs.inputs['Coat Roughness'].default_value = 0.25
    return m


def mat_simple(nombre, color, rugo=0.5, spec=0.5, metal=0.0):
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = _nodos(m)
    out = nd.new('ShaderNodeOutputMaterial'); bs = nd.new('ShaderNodeBsdfPrincipled')
    bs.inputs['Base Color'].default_value = (*color, 1); bs.inputs['Roughness'].default_value = rugo
    bs.inputs['Specular IOR Level'].default_value = spec; bs.inputs['Metallic'].default_value = metal
    lk.new(bs.outputs[0], out.inputs['Surface'])
    return m


def mat_visillo():
    """Visillo fino (voile): deja pasar la luz difusa y algo de la directa."""
    m = bpy.data.materials.new('visillo')
    nt, nd, lk = _nodos(m)
    out = nd.new('ShaderNodeOutputMaterial')
    dif = nd.new('ShaderNodeBsdfDiffuse'); dif.inputs['Color'].default_value = (0.80, 0.78, 0.74, 1)
    tr = nd.new('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (0.82, 0.80, 0.76, 1)
    tp = nd.new('ShaderNodeBsdfTransparent')
    sh = nd.new('ShaderNodeBsdfSheen'); sh.inputs['Color'].default_value = (0.9, 0.9, 0.88, 1)
    m1 = nd.new('ShaderNodeMixShader'); m1.inputs[0].default_value = 0.5
    lk.new(dif.outputs[0], m1.inputs[1]); lk.new(tr.outputs[0], m1.inputs[2])
    m2 = nd.new('ShaderNodeMixShader')
    lw = nd.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
    # más opaco de canto (como la tela de verdad), más transparente de frente
    mr = nd.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = 0.58; mr.inputs['To Max'].default_value = 0.10
    lk.new(lw.outputs['Facing'], mr.inputs['Value'])
    lk.new(mr.outputs[0], m2.inputs[0])
    lk.new(tp.outputs[0], m2.inputs[1]); lk.new(m1.outputs[0], m2.inputs[2])
    m3 = nd.new('ShaderNodeAddShader')
    mx = nd.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.08
    lk.new(m2.outputs[0], mx.inputs[1]); lk.new(sh.outputs[0], mx.inputs[2])
    lk.new(mx.outputs[0], out.inputs['Surface'])
    nd.remove(m3)
    return m


def mat_cristal():
    m = bpy.data.materials.new('cristal')
    nt, nd, lk = _nodos(m)
    out = nd.new('ShaderNodeOutputMaterial')
    tp = nd.new('ShaderNodeBsdfTransparent')
    gl = nd.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.0
    fr = nd.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value = 1.5
    mx = nd.new('ShaderNodeMixShader')
    lk.new(fr.outputs[0], mx.inputs[0]); lk.new(tp.outputs[0], mx.inputs[1]); lk.new(gl.outputs[0], mx.inputs[2])
    lk.new(mx.outputs[0], out.inputs['Surface'])
    return m


def mat_pantalla():
    """Tela de la pantalla de la lámpara: lino blanco roto que se ilumina por dentro."""
    m = bpy.data.materials.new('pantalla')
    nt, nd, lk = _nodos(m)
    t = ph.textura('rough_linen')
    out = nd.new('ShaderNodeOutputMaterial')
    tc = nd.new('ShaderNodeTexCoord'); mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5, 5, 5)
    lk.new(tc.outputs['Object'], mp.inputs['Vector'])
    n = nd.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(t['nor'], check_existing=True)
    n.image.colorspace_settings.name = 'Non-Color'; n.projection = 'BOX'; n.projection_blend = 0.3
    lk.new(mp.outputs[0], n.inputs['Vector'])
    nm = nd.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.6
    lk.new(n.outputs['Color'], nm.inputs['Color'])
    dif = nd.new('ShaderNodeBsdfDiffuse'); dif.inputs['Color'].default_value = (0.78, 0.72, 0.62, 1)
    tr = nd.new('ShaderNodeBsdfTranslucent'); tr.inputs['Color'].default_value = (0.85, 0.74, 0.58, 1)
    lk.new(nm.outputs[0], dif.inputs['Normal']); lk.new(nm.outputs[0], tr.inputs['Normal'])
    mx = nd.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.45
    lk.new(dif.outputs[0], mx.inputs[1]); lk.new(tr.outputs[0], mx.inputs[2])
    lk.new(mx.outputs[0], out.inputs['Surface'])
    return m


def mat_emision(nombre, color, fuerza):
    m = bpy.data.materials.new(nombre)
    nt, nd, lk = _nodos(m)
    out = nd.new('ShaderNodeOutputMaterial'); em = nd.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*color, 1); em.inputs['Strength'].default_value = fuerza
    lk.new(em.outputs[0], out.inputs['Surface'])
    return m


_MATS = {}


def mats():
    """Biblioteca de materiales del dormitorio (se crean una vez)."""
    if _MATS and all(m.name in bpy.data.materials for m in _MATS.values()):
        return _MATS
    _MATS.clear()
    _MATS['pared'] = pbr('pared_pintada', 'plastered_wall_04', tam=2.2, tinte=(0.79, 0.75, 0.69), contraste=0.10,
                         rugo=(0.82, 0.95), bump=0.12, spec=0.35)
    _MATS['techo'] = pbr('techo', 'plastered_wall_04', tam=2.5, tinte=(0.80, 0.79, 0.76), contraste=0.06,
                         rugo=(0.85, 0.95), bump=0.08, spec=0.3)
    _MATS['suelo'] = pbr('suelo_roble', 'laminate_floor_02', tam=1.35, rugo=(0.38, 0.62), bump=0.5, spec=0.5, coat=0.15,
                         rot=math.pi / 2)
    _MATS['roble'] = pbr('roble_claro', 'oak_veneer_01', tam=0.9, rugo=(0.45, 0.65), bump=0.35, spec=0.45, coat=0.1)
    _MATS['rodapie'] = mat_simple('rodapie_lacado', (0.78, 0.77, 0.74), rugo=0.35, spec=0.5)
    _MATS['marco'] = mat_simple('marco_ventana', (0.80, 0.80, 0.78), rugo=0.3, spec=0.5)
    _MATS['sabana'] = pbr('sabana_algodon', 'stretch_poplin', tam=0.25, tinte=(0.80, 0.79, 0.76), contraste=0.08,
                          rugo=(0.75, 0.9), bump=0.35, sheen=0.35, spec=0.3)
    _MATS['funda'] = pbr('funda_nordica', 'rough_linen', tam=0.30, tinte=(0.75, 0.71, 0.64), contraste=0.14,
                         rugo=(0.78, 0.92), bump=0.9, sheen=0.4, spec=0.3)
    _MATS['funda_alm'] = pbr('funda_almohada', 'stretch_poplin', tam=0.22, tinte=(0.81, 0.80, 0.78), contraste=0.06,
                             rugo=(0.72, 0.88), bump=0.35, sheen=0.35, spec=0.3)
    _MATS['cabecero'] = pbr('cabecero_lino', 'rough_linen', tam=0.30, tinte=(0.46, 0.43, 0.39), contraste=0.18,
                            rugo=(0.8, 0.95), bump=0.7, sheen=0.5, spec=0.3)
    _MATS['visillo'] = mat_visillo()
    _MATS['cristal'] = mat_cristal()
    _MATS['pantalla'] = mat_pantalla()
    _MATS['ceramica'] = mat_simple('ceramica_lampara', (0.70, 0.66, 0.60), rugo=0.32, spec=0.5)
    _MATS['laton'] = mat_simple('laton_cepillado', (0.62, 0.50, 0.33), rugo=0.35, metal=1.0)
    _MATS['metal_negro'] = mat_simple('barra_cortina', (0.05, 0.05, 0.05), rugo=0.4, metal=1.0)
    _MATS['maniqui'] = mat_simple('maniqui', (0.55, 0.45, 0.40), rugo=0.55, spec=0.4)
    return _MATS


# ---------------------------------------------------------------- escena / render
def escena_base(res=(1080, 1920), pct=100, muestras=128):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = muestras
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 8
    sc.cycles.diffuse_bounces = 4
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 6
    sc.cycles.transparent_max_bounces = 12
    sc.cycles.sample_clamp_indirect = 10.0
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    sc.cycles.denoising_prefilter = 'ACCURATE'
    sc.render.use_persistent_data = True
    sc.cycles.blur_glossy = 0.5
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = pct
    sc.render.use_motion_blur = False
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 92
    sc.render.fps = 30
    return sc


# ---------------------------------------------------------------- habitación
def habitacion(c):
    M = mats()
    e = 0.15   # grosor de muros (cerrados: la luz solo entra por la ventana)
    caja('suelo', (X_IZQ - e, Y_PIES - e, -e), (X_DER + e, PARED_Y + e, 0.0), mat=M['suelo'], c=c)
    caja('techo', (X_IZQ - e, Y_PIES - e, TECHO), (X_DER + e, PARED_Y + e, TECHO + e), mat=M['techo'], c=c)
    caja('pared_cabecero', (X_IZQ - e, PARED_Y, 0), (X_DER + e, PARED_Y + e, TECHO), mat=M['pared'], c=c)
    caja('pared_fondo', (X_IZQ - e, Y_PIES - e, 0), (X_DER + e, Y_PIES, TECHO), mat=M['pared'], c=c)
    caja('pared_izq', (X_IZQ - e, Y_PIES, 0), (X_IZQ, PARED_Y, TECHO), mat=M['pared'], c=c)
    # pared derecha con el hueco de la ventana
    xa, xb = X_DER, X_DER + e
    caja('pared_der_1', (xa, Y_PIES, 0), (xb, VEN_Y0, TECHO), mat=M['pared'], c=c)
    caja('pared_der_2', (xa, VEN_Y1, 0), (xb, PARED_Y, TECHO), mat=M['pared'], c=c)
    caja('pared_der_3', (xa, VEN_Y0, 0), (xb, VEN_Y1, VEN_Z0), mat=M['pared'], c=c)
    caja('pared_der_4', (xa, VEN_Y0, VEN_Z1), (xb, VEN_Y1, TECHO), mat=M['pared'], c=c)
    # rodapié lacado de 8 cm
    h, g = 0.08, 0.012
    caja('rodapie_cab', (X_IZQ, PARED_Y - g, 0), (X_DER, PARED_Y, h), bisel=0.003, mat=M['rodapie'], c=c)
    caja('rodapie_fondo', (X_IZQ, Y_PIES, 0), (X_DER, Y_PIES + g, h), bisel=0.003, mat=M['rodapie'], c=c)
    caja('rodapie_izq', (X_IZQ, Y_PIES, 0), (X_IZQ + g, PARED_Y, h), bisel=0.003, mat=M['rodapie'], c=c)
    caja('rodapie_der', (X_DER - g, Y_PIES, 0), (X_DER, PARED_Y, h), bisel=0.003, mat=M['rodapie'], c=c)
    ventana(c)


def ventana(c):
    """Ventana de dos hojas (marco lacado blanco, parteluz) en la pared derecha; vierteaguas y alféizar."""
    M = mats()
    x0, x1 = X_DER + 0.03, X_DER + 0.10       # el marco, metido en el muro
    f = 0.055                                  # ancho del perfil
    y0, y1, z0, z1 = VEN_Y0, VEN_Y1, VEN_Z0, VEN_Z1
    b = 0.004
    caja('marco_inf', (x0, y0, z0), (x1, y1, z0 + f), bisel=b, mat=M['marco'], c=c)
    caja('marco_sup', (x0, y0, z1 - f), (x1, y1, z1), bisel=b, mat=M['marco'], c=c)
    caja('marco_a', (x0, y0, z0), (x1, y0 + f, z1), bisel=b, mat=M['marco'], c=c)
    caja('marco_b', (x0, y1 - f, z0), (x1, y1, z1), bisel=b, mat=M['marco'], c=c)
    ym = 0.5 * (y0 + y1)
    caja('parteluz', (x0 + 0.005, ym - f * 0.9, z0), (x1 - 0.005, ym + f * 0.9, z1), bisel=b, mat=M['marco'], c=c)
    # hojas: perfil interior de cada hoja
    for k, (ya, yb) in enumerate(((y0 + f, ym - f * 0.9), (ym + f * 0.9, y1 - f))):
        g = 0.045
        caja(f'hoja{k}_inf', (x0 + 0.01, ya, z0 + f), (x1 - 0.015, yb, z0 + f + g), bisel=b, mat=M['marco'], c=c)
        caja(f'hoja{k}_sup', (x0 + 0.01, ya, z1 - f - g), (x1 - 0.015, yb, z1 - f), bisel=b, mat=M['marco'], c=c)
        caja(f'hoja{k}_a', (x0 + 0.01, ya, z0 + f), (x1 - 0.015, ya + g, z1 - f), bisel=b, mat=M['marco'], c=c)
        caja(f'hoja{k}_b', (x0 + 0.01, yb - g, z0 + f), (x1 - 0.015, yb, z1 - f), bisel=b, mat=M['marco'], c=c)
        cr = caja(f'cristal{k}', (0.5 * (x0 + x1) - 0.002, ya + g, z0 + f + g), (0.5 * (x0 + x1) + 0.002, yb - g, z1 - f - g),
                  mat=M['cristal'], c=c)
        cr.visible_shadow = False
    # manilla (latón cepillado, genérica)
    caja('manilla', (x0 - 0.025, ym + f * 0.9 + 0.012, 1.40), (x0 - 0.008, ym + f * 0.9 + 0.028, 1.53), bisel=0.006, mat=M['laton'], c=c)
    # alféizar interior de piedra clara (pintado igual que el rodapié)
    caja('alfeizar', (X_DER - 0.035, y0 - 0.04, z0 - 0.03), (x0 + 0.002, y1 + 0.04, z0), bisel=0.004, mat=M['rodapie'], c=c)


def visillo(c, abierto=False):
    """Dos paños de visillo con pliegues, de la barra al suelo. abierto=True: recogidos a los lados de la ventana."""
    M = mats()
    xr = X_DER - 0.11
    zt, zb = 2.42, 0.015
    # barra
    bpy.ops.mesh.primitive_cylinder_add(radius=0.011, depth=(VEN_Y1 - VEN_Y0) + 0.70, location=(xr, 0.5 * (VEN_Y0 + VEN_Y1), zt + 0.03),
                                        rotation=(math.pi / 2, 0, 0), vertices=24)
    br = bpy.context.active_object; br.name = 'barra_cortina'; br.data.materials.append(M['metal_negro'])
    for cc in br.users_collection: cc.objects.unlink(br)
    c.objects.link(br); br.data.shade_smooth()
    for lado in (0, 1):
        if abierto:
            ancho = 0.30
            ya = VEN_Y0 - 0.32 if lado == 0 else VEN_Y1 + 0.02
            amp, per = 0.045, 0.055
        else:
            ancho = 0.5 * (VEN_Y1 - VEN_Y0) + 0.30
            ya = VEN_Y0 - 0.30 if lado == 0 else 0.5 * (VEN_Y0 + VEN_Y1)
            amp, per = 0.030, 0.11
        nu, nv = int(ancho / 0.008) + 2, 90
        rng = np.random.default_rng(7 + lado)
        fase = rng.uniform(0, 6.28)
        V, F = [], []
        for j in range(nv):
            t = j / (nv - 1)
            z = zt - t * (zt - zb)
            for i in range(nu):
                s = i / (nu - 1)
                y = ya + s * ancho
                # pliegues: más marcados arriba (cabezal fruncido), se abren algo abajo
                a = amp * (1.0 - 0.25 * t) * (0.85 + 0.15 * math.sin(3.1 * s + fase))
                ph_ = 2 * math.pi * (y - ya) / per * (1 - 0.06 * t) + 0.4 * math.sin(2.3 * t + fase)
                x = xr - 0.035 - a * (0.5 + 0.5 * math.sin(ph_))
                x += 0.006 * math.sin(7 * t + 3 * s + fase) * t
                V.append((x, y, z))
        for j in range(nv - 1):
            for i in range(nu - 1):
                a = j * nu + i
                F.append((a, a + 1, a + nu + 1, a + nu))
        ob = malla(f'visillo_{lado}', V, F, c=c)
        ob.data.materials.append(M['visillo'])
        so = ob.modifiers.new('grosor', 'SOLIDIFY'); so.thickness = 0.0008
    return br


def cama(c):
    """Bancada de roble claro, colchón con sábana bajera y cabecero tapizado."""
    M = mats()
    W, L = CAMA_W, CAMA_L
    r = 0.025
    # bancada: largueros de roble alrededor del colchón (z 0,12 → 0,36) y patas
    g = 0.035
    caja('larguero_izq', (-W / 2 - g - 0.005, -L / 2 - g, 0.12), (-W / 2 - 0.005, CAB_Y, 0.36), bisel=0.006, mat=M['roble'], c=c)
    caja('larguero_der', (W / 2 + 0.005, -L / 2 - g, 0.12), (W / 2 + g + 0.005, CAB_Y, 0.36), bisel=0.006, mat=M['roble'], c=c)
    caja('travesano_pies', (-W / 2 - g - 0.005, -L / 2 - g - 0.005, 0.12), (W / 2 + g + 0.005, -L / 2 - 0.005, 0.36), bisel=0.006,
         mat=M['roble'], c=c)
    for sx in (-1, 1):
        for y in (-L / 2 - 0.02, CAB_Y - 0.05):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.022, depth=0.13, location=(sx * (W / 2 - 0.01), y, 0.065), vertices=32)
            p = bpy.context.active_object; p.name = 'pata'; p.data.materials.append(M['roble']); p.data.shade_smooth()
            for cc in p.users_collection: cc.objects.unlink(p)
            c.objects.link(p)
    # colchón con la sábana bajera puesta (la tela se ve tirante en las esquinas y con alguna arruga suave)
    col_ = caja('colchon', (-W / 2, -L / 2, 0.30), (W / 2, CAB_Y, TOP), mat=M['sabana'], c=c)
    me = col_.data
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.045, segments=6, affect='EDGES', profile=0.5)
    bm.to_mesh(me); bm.free()
    sub = col_.modifiers.new('sub', 'SUBSURF'); sub.levels = 2; sub.render_levels = 3
    # arrugas suaves de la bajera
    tx = bpy.data.textures.new('arrugas_bajera', 'MUSGRAVE') if hasattr(bpy.types, 'MusgraveTexture') else bpy.data.textures.new('arrugas_bajera', 'CLOUDS')
    tx.noise_scale = 0.18
    dp = col_.modifiers.new('arrugas', 'DISPLACE'); dp.texture = tx; dp.strength = 0.004; dp.mid_level = 0.5
    dp.texture_coords = 'GLOBAL'
    me.shade_smooth()
    # cabecero tapizado en lino gris piedra, con un vivo en el borde
    cab = caja('cabecero', (-0.86, PARED_Y - 0.085, 0.32), (0.86, PARED_Y - 0.005, 1.30), mat=M['cabecero'], c=c)
    me = cab.data
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.03, segments=5, affect='EDGES', profile=0.55)
    bm.to_mesh(me); bm.free()
    sub = cab.modifiers.new('sub', 'SUBSURF'); sub.levels = 2; sub.render_levels = 3
    tx2 = bpy.data.textures.new('acolchado_cab', 'CLOUDS'); tx2.noise_scale = 0.25
    dp = cab.modifiers.new('relleno', 'DISPLACE'); dp.texture = tx2; dp.strength = 0.004; dp.direction = 'Y'
    dp.texture_coords = 'GLOBAL'
    me.shade_smooth()
    return col_


def mesilla(c, x, lado):
    """Mesilla nórdica de roble claro con un cajón (sin tirador: ranura) y patas cónicas."""
    M = mats()
    w, d, h = 0.46, 0.38, 0.52
    y1 = PARED_Y - 0.02
    y0 = y1 - d
    x0, x1 = x - w / 2, x + w / 2
    caja(f'mesilla{lado}_cuerpo', (x0, y0, 0.17), (x1, y1, h), bisel=0.008, segs=3, mat=M['roble'], c=c)
    # frente del cajón: un poco hundido, con su junta
    caja(f'mesilla{lado}_cajon', (x0 + 0.02, y0 - 0.004, 0.20), (x1 - 0.02, y0 + 0.01, h - 0.05), bisel=0.004, mat=M['roble'], c=c)
    caja(f'mesilla{lado}_ranura', (x0 + 0.12, y0 - 0.006, h - 0.075), (x1 - 0.12, y0 + 0.02, h - 0.055), bisel=0.004,
         mat=mat_simple('sombra_ranura', (0.08, 0.06, 0.04), rugo=0.8) if 'sombra_ranura' not in bpy.data.materials else bpy.data.materials['sombra_ranura'], c=c)
    for sx in (x0 + 0.045, x1 - 0.045):
        for sy in (y0 + 0.045, y1 - 0.045):
            bpy.ops.mesh.primitive_cone_add(radius1=0.014, radius2=0.02, depth=0.17, location=(sx, sy, 0.085), vertices=24)
            p = bpy.context.active_object; p.name = f'mesilla{lado}_pata'; p.data.materials.append(M['roble']); p.data.shade_smooth()
            for cc in p.users_collection: cc.objects.unlink(p)
            c.objects.link(p)
    return (x, 0.5 * (y0 + y1), h)


def lampara(c, pos, encendida=True, potencia=18.0, nombre='lampara'):
    """Lámpara de mesilla: pie de cerámica torneado y pantalla de tambor en lino, bombilla cálida (≈ 2700 K)."""
    M = mats()
    x, y, z = pos
    # pie torneado (perfil de revolución)
    perfil = [(0.0, 0.0), (0.060, 0.0), (0.064, 0.006), (0.062, 0.014), (0.075, 0.05), (0.082, 0.10), (0.078, 0.15),
              (0.062, 0.20), (0.040, 0.235), (0.022, 0.25), (0.018, 0.262), (0.0, 0.262)]
    n = 64
    V, F = [], []
    for (r, h) in perfil:
        for k in range(n):
            a = 2 * math.pi * k / n
            V.append((x + r * math.cos(a), y + r * math.sin(a), z + h))
    for j in range(len(perfil) - 1):
        for k in range(n):
            a, b = j * n + k, j * n + (k + 1) % n
            F.append((a, b, b + n, a + n))
    pie = malla(f'{nombre}_pie', V, F, c=c); pie.data.materials.append(M['ceramica'])
    pie.modifiers.new('sub', 'SUBSURF').levels = 1
    # tija de latón
    bpy.ops.mesh.primitive_cylinder_add(radius=0.006, depth=0.12, location=(x, y, z + 0.262 + 0.06), vertices=16)
    t = bpy.context.active_object; t.name = f'{nombre}_tija'; t.data.materials.append(M['laton'])
    for cc in t.users_collection: cc.objects.unlink(t)
    c.objects.link(t)
    # pantalla de tambor (abierta arriba y abajo)
    zb, zt, rb, rt = z + 0.28, z + 0.50, 0.17, 0.15
    V, F = [], []
    for j, (r, h) in enumerate(((rb, zb), (0.5 * (rb + rt), 0.5 * (zb + zt)), (rt, zt))):
        for k in range(96):
            a = 2 * math.pi * k / 96
            V.append((x + r * math.cos(a), y + r * math.sin(a), h))
    for j in range(2):
        for k in range(96):
            a, b = j * 96 + k, j * 96 + (k + 1) % 96
            F.append((a, b, b + 96, a + 96))
    pan = malla(f'{nombre}_pantalla', V, F, c=c); pan.data.materials.append(M['pantalla'])
    so = pan.modifiers.new('grosor', 'SOLIDIFY'); so.thickness = 0.002
    # bombilla
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.032, location=(x, y, z + 0.40), segments=32, ring_count=16)
    bo = bpy.context.active_object; bo.name = f'{nombre}_bombilla'; bo.data.shade_smooth()
    for cc in bo.users_collection: cc.objects.unlink(bo)
    c.objects.link(bo)
    luz = None
    if encendida:
        bo.data.materials.append(mat_emision(f'{nombre}_filamento', (1.0, 0.66, 0.36), 3.0))
        ld = bpy.data.lights.new(f'{nombre}_luz', 'POINT'); ld.energy = potencia; ld.shadow_soft_size = 0.03
        ld.color = (1.0, 0.68, 0.40)
        luz = enlazar(bpy.data.objects.new(f'{nombre}_luz', ld), c); luz.location = (x, y, z + 0.40)
        bo.visible_shadow = False
    else:
        bo.data.materials.append(mat_simple('bombilla_apagada', (0.8, 0.8, 0.78), rugo=0.2))
    return luz


# ---------------------------------------------------------------- edredón (simulación de tela)
def _rejilla(nx, ny, x0, x1, y0, y1, z):
    xs, ys = np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)
    V = [(x, y, z) for y in ys for x in xs]
    F = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    return np.array(V), F


def _simular(ob, colisionadores, frames, ajustes, cache_key):
    """Simula la tela de ob con los colisionadores y aplica el resultado. Cachea las posiciones en cache/sim/."""
    ruta = os.path.join(ph.CACHE, 'sim', cache_key + '.npy')
    compartida = os.path.join(AQUI, 'sim', cache_key + '.npy')     # en git: todas las máquinas de render, la misma tela
    if os.path.exists(compartida):
        ruta = compartida
    me = ob.data
    if os.path.exists(ruta):
        P = np.load(ruta)
        if len(P) == len(me.vertices):
            me.vertices.foreach_set('co', P.ravel()); me.update()
            return ob
    sc = bpy.context.scene
    for o in colisionadores:
        if not any(m.type == 'COLLISION' for m in o.modifiers):
            o.modifiers.new('colision', 'COLLISION')
        o.collision.thickness_outer = 0.004
        o.collision.cloth_friction = 40.0
    cl = ob.modifiers.new('tela', 'CLOTH')
    s = cl.settings
    for k, v in ajustes.items():
        if k.startswith('col_'):
            setattr(cl.collision_settings, k[4:], v)
        else:
            setattr(s, k, v)
    cl.point_cache.frame_start = 1
    cl.point_cache.frame_end = frames
    sc.frame_start, sc.frame_end = 1, frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    P = np.array([v.co[:] for v in ev.data.vertices])
    ob.modifiers.remove(cl)
    me.vertices.foreach_set('co', P.ravel()); me.update()
    sc.frame_set(1)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    np.save(ruta, P)
    return ob


def edredon(c, colisionadores=(), y_borde=None, vuelta=0.26, clave_extra=''):
    """Edredón nórdico (240 × 220 cm) con la funda de lino lavado, doblado hacia atrás arriba, que cae por los lados
    y por los pies. colisionadores: objetos extra (la persona) sobre los que cae. Devuelve el objeto."""
    M = mats()
    if y_borde is None:
        y_borde = 0.36 if colisionadores else 0.28   # con alguien debajo, hasta el pecho
    W = 2.40
    y_pie = -CAMA_L / 2 - 0.36
    largo = (y_borde - y_pie) + vuelta
    paso = 0.026
    nx, ny = int(W / paso) + 1, int(largo / paso) + 1
    V, F = _rejilla(nx, ny, -W / 2, W / 2, y_pie, y_pie + largo, TOP + 0.07)
    # doblez: la parte que pasa de y_borde se dobla hacia los pies, encima
    m = V[:, 1] > y_borde
    V[m, 1] = 2 * y_borde - V[m, 1]
    # con alguien debajo, el edredón empieza ya pegado a su silueta (si cae desde arriba, resbala hacia los pies)
    if colisionadores:
        dg = bpy.context.evaluated_depsgraph_get()
        alto = np.full(len(V), TOP)
        for o in colisionadores:
            e = o.evaluated_get(dg); Mi = o.matrix_world.inverted()
            for i, (x, y, _) in enumerate(V):
                p = Mi @ Vector((x, y, 3.0)); d = (Mi.to_3x3() @ Vector((0, 0, -1))).normalized()
                ok, loc, *_ = e.ray_cast(p, d)
                if ok:
                    alto[i] = max(alto[i], (o.matrix_world @ loc).z)
        # suavizado de la silueta (la tela no se mete en los huecos)
        A = alto.reshape(ny, nx)
        for _ in range(6):
            A = np.maximum(A, 0.25 * (np.roll(A, 1, 0) + np.roll(A, -1, 0) + np.roll(A, 1, 1) + np.roll(A, -1, 1)) - 0.004)
        V[:, 2] = A.ravel() + 0.03
    V[m, 2] += 0.06
    # lo que sobresale por los lados y los pies, ya algo caído (la simulación termina el trabajo)
    rng = np.random.default_rng(3)
    V[:, 2] += rng.normal(0, 0.002, len(V))
    ob = malla('edredon', V, F, c=c)
    ob.data.materials.append(M['funda'])
    # colisionador del colchón (caja simple, más rápida que la malla con arrugas)
    cc = caja('col_colchon', (-CAMA_W / 2 - 0.002, -CAMA_L / 2 - 0.002, 0.30), (CAMA_W / 2 + 0.002, CAB_Y, TOP + 0.002), bisel=0.04, segs=4, c=c)
    aplicar_mods(cc)
    cs = caja('col_suelo', (-2, -2.5, -0.1), (2, 2, 0.0), c=c)
    cr = caja('col_bancada', (-CAMA_W / 2 - 0.045, -CAMA_L / 2 - 0.045, 0.12), (CAMA_W / 2 + 0.045, CAB_Y, 0.36), c=c)
    cols = [cc, cs, cr] + list(colisionadores)
    h = hashlib.md5()
    h.update(np.round(V, 4).tobytes())
    for o in colisionadores:
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg)
        h.update(np.round(np.array([o.matrix_world @ v.co for v in e.data.vertices]), 3).tobytes())
    h.update(clave_extra.encode())
    ajustes = dict(quality=6, mass=0.6, tension_stiffness=12, compression_stiffness=12, shear_stiffness=6,
                   bending_stiffness=2.5, air_damping=2.0, tension_damping=8, bending_damping=1.0,
                   col_use_self_collision=True, col_self_distance_min=0.012, col_distance_min=0.010, col_collision_quality=4)
    _simular(ob, cols, 60 if colisionadores else 70, ajustes, 'edredon_' + h.hexdigest()[:12])
    for o in (cc, cs, cr):
        bpy.data.objects.remove(o)
    # grosor del relleno, bordes redondeados, bultos del relleno y arrugas finas de la funda
    so = ob.modifiers.new('relleno', 'SOLIDIFY'); so.thickness = 0.035; so.offset = 1.0; so.use_even_offset = True
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    t1 = bpy.data.textures.new('bultos_relleno', 'CLOUDS'); t1.noise_scale = 0.22; t1.noise_depth = 1
    d1 = ob.modifiers.new('bultos', 'DISPLACE'); d1.texture = t1; d1.strength = 0.010; d1.texture_coords = 'GLOBAL'
    t2 = bpy.data.textures.new('arrugas_funda', 'CLOUDS'); t2.noise_scale = 0.08; t2.noise_depth = 2
    d2 = ob.modifiers.new('arrugas', 'DISPLACE'); d2.texture = t2; d2.strength = 0.0025; d2.texture_coords = 'GLOBAL'
    ob.data.shade_smooth()
    return ob


# ---------------------------------------------------------------- almohadas genéricas
def _caja_cosida(ax, ay, az, paso):
    """Malla cerrada de almohada: cara de arriba y de abajo (rejillas) cosidas por el borde (la costura).
    Devuelve V, F, índice de la costura (lista ordenada de vértices)."""
    nx, ny = int(round(ax / paso)) + 1, int(round(ay / paso)) + 1
    xs, ys = np.linspace(-ax / 2, ax / 2, nx), np.linspace(-ay / 2, ay / 2, ny)
    idx = {}
    V = []
    def vid(i, j, cara):
        borde = i in (0, nx - 1) or j in (0, ny - 1)
        k = (i, j, 'b' if borde else cara)
        if k not in idx:
            idx[k] = len(V)
            V.append((xs[i], ys[j], 0.0 if borde else (az if cara == 't' else -az)))
        return idx[k]
    F = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            F.append((vid(i, j, 't'), vid(i + 1, j, 't'), vid(i + 1, j + 1, 't'), vid(i, j + 1, 't')))
            F.append((vid(i, j + 1, 'b2'), vid(i + 1, j + 1, 'b2'), vid(i + 1, j, 'b2'), vid(i, j, 'b2')))
    # la cara de abajo usa la etiqueta 'b2' para los interiores
    V = np.array(V)
    ring = []
    for i in range(nx): ring.append(idx[(i, 0, 'b')])
    for j in range(1, ny): ring.append(idx[(nx - 1, j, 'b')])
    for i in range(nx - 2, -1, -1): ring.append(idx[(i, ny - 1, 'b')])
    for j in range(ny - 2, 0, -1): ring.append(idx[(0, j, 'b')])
    for k, i in idx.items():
        if k[2] == 'b2':
            V[i, 2] = -az
    return V, F, ring


def _almohada(nombre, ax, ay, alto, presion, rigidez, semilla, c):
    M = mats()
    V, F, ring = _caja_cosida(ax, ay, 0.01, 0.012)
    ob = malla(nombre, V, F, c=c)
    ob.data.materials.append(M['funda_alm'])
    rng = np.random.default_rng(semilla)
    me = ob.data
    P = np.array([v.co[:] for v in me.vertices]); P[:, 2] += rng.normal(0, 0.0008, len(P))
    me.vertices.foreach_set('co', P.ravel()); me.update()
    ajustes = dict(quality=8, mass=0.25, tension_stiffness=rigidez, compression_stiffness=rigidez, shear_stiffness=rigidez / 3,
                   bending_stiffness=0.05, air_damping=4.0, use_pressure=True, uniform_pressure_force=presion,
                   pressure_factor=1.0, effector_weights=None)
    ajustes.pop('effector_weights')
    ob.location = (0, 0, 0)
    key = f'{nombre}_{ax}_{ay}_{presion}_{rigidez}_{semilla}_v2'
    sc = bpy.context.scene
    g0 = sc.gravity[:]
    sc.gravity = (0, 0, 0)
    _simular(ob, [], 40, ajustes, key)
    sc.gravity = g0
    # a su alto exacto, apoyada (base plana en contacto con el colchón, aplastada un poco por el peso)
    P = np.array([v.co[:] for v in me.vertices])
    zmin, zmax = P[:, 2].min(), P[:, 2].max()
    z = (P[:, 2] - zmin) / (zmax - zmin)            # 0 abajo, 1 arriba
    # aplastar la mitad de abajo contra el colchón (contacto plano, como apoya de verdad)
    zb = np.where(z < 0.5, 0.5 * (1 - (1 - 2 * z) ** 2.5), z)
    P[:, 2] = zb * alto
    me.vertices.foreach_set('co', P.ravel()); me.update()
    ob['costura'] = ring
    return ob


def _vivo(ob, ring, nombre, c, r=0.0028):
    """Vivo (cordoncillo) de la costura alrededor de la almohada."""
    M = mats()
    P = np.array([ob.data.vertices[i].co[:] for i in ring])
    cu = bpy.data.curves.new(nombre, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1)
    for p, q in zip(sp.points, P):
        p.co = (*q, 1)
    sp.use_cyclic_u = True
    cu.bevel_depth = r; cu.bevel_resolution = 3
    o = enlazar(bpy.data.objects.new(nombre, cu), c)
    o.data.materials.append(M['funda_alm'])
    o.parent = ob
    return o


def _finos(ob, fuerza=0.0012):
    sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    t = bpy.data.textures.new(ob.name + '_arrugas', 'CLOUDS'); t.noise_scale = 0.03; t.noise_depth = 2
    d = ob.modifiers.new('arrugas', 'DISPLACE'); d.texture = t; d.strength = fuerza; d.texture_coords = 'OBJECT'
    ob.data.shade_smooth()


def almohada_alta(c=None, alto=0.17):
    """Almohada genérica «mala» alta: ≈ 19 cm, 70 × 45 cm, funda de algodón blanca. Centrada en el sitio de la del cliente."""
    c = c or col()
    ob = _almohada('almohada_alta', 0.70, 0.45, alto, presion=6.0, rigidez=40, semilla=11, c=c)
    ring = list(ob['costura'])
    ob.location = (ANCLA[0], ANCLA[1] + 0.075, ANCLA[2])
    _vivo(ob, ring, 'almohada_alta_vivo', c)
    _finos(ob)
    # una leve marca de la cabeza (2 cm), animable
    hundir = _hundimiento(ob, 0.02, -0.04, radio=0.12)
    return {'almohada': ob, 'hundir': hundir, 'alto': alto}


def almohada_blanda(c=None, alto=0.14, hundido=0.08):
    """Almohada genérica de plumas: 70 × 45 cm, ≈ 14 cm suelta; con la cabeza se hunde ≈ 8 cm (shape key 'hundida').
    Devuelve {'almohada', 'hundir'}: hundir(t) pone el hundimiento (0..1) y hundir(t, frame) lo anima."""
    c = c or col()
    ob = _almohada('almohada_blanda', 0.70, 0.45, alto, presion=1.6, rigidez=6, semilla=23, c=c)
    ring = list(ob['costura'])
    ob.location = (ANCLA[0], ANCLA[1] + 0.075, ANCLA[2])
    vivo = _vivo(ob, ring, 'almohada_blanda_vivo', c)
    _finos(ob, 0.0025)
    hundir = _hundimiento(ob, hundido, -0.04, radio=0.15, plumas=True)
    return {'almohada': ob, 'hundir': hundir, 'alto': alto}


def _hundimiento(ob, prof, y_local, radio=0.14, plumas=False):
    """Shape key 'hundida': la cabeza (centrada en local (0, y_local)) hunde la parte de arriba 'prof' metros; el
    relleno se reparte y abomba alrededor. Devuelve una función hundir(t, frame=None)."""
    me = ob.data
    if not me.shape_keys:
        ob.shape_key_add(name='Basis')
    sk = ob.shape_key_add(name='hundida')
    P = np.array([v.co[:] for v in me.vertices])
    H = P[:, 2].max()
    dx, dy = P[:, 0], (P[:, 1] - y_local) * 1.25
    d = np.hypot(dx, dy)
    w = np.exp(-(d / radio) ** 2.2)
    alt = np.clip(P[:, 2] / H, 0, 1)
    Q = P.copy()
    Q[:, 2] = P[:, 2] - prof * w * alt ** 1.3
    # abombado alrededor de la cabeza (el relleno se aparta)
    rim = np.exp(-((d - radio * 1.45) / (radio * 0.55)) ** 2)
    Q[:, 2] += prof * 0.22 * rim * alt
    out = np.where(d > 1e-6, 1.0, 0.0)
    Q[:, 0] += prof * 0.10 * rim * dx / np.maximum(d, 1e-6) * out
    Q[:, 1] += prof * 0.10 * rim * (P[:, 1] - y_local) / np.maximum(d, 1e-6) * out
    if plumas:
        # pliegues radiales de la funda alrededor del hueco
        ang = np.arctan2(dy, dx)
        Q[:, 2] += 0.004 * np.sin(9 * ang + 1.3) * rim * alt + 0.002 * np.sin(17 * ang) * w * alt
    for i, v in enumerate(sk.data):
        v.co = Q[i]
    sk.value = 0.0

    def hundir(t, frame=None):
        sk.value = float(t)
        if frame is not None:
            sk.keyframe_insert('value', frame=frame)
    return hundir


# ---------------------------------------------------------------- maniquí (hasta tener la persona de alm-persona)
def maniqui(c=None, apoyo_z=None, cabeza_y=0.69):
    """Maniquí liso boca arriba (metabolas), solo para encajar planos hasta tener la persona de alm-persona.
    apoyo_z: altura de la superficie de la almohada donde apoya el occipucio. El cuerpo va hacia −Y, la espalda sobre
    el colchón; con una almohada alta el cuello queda doblado hacia delante de forma natural."""
    c = c or col()
    mb = bpy.data.metaballs.new('maniqui'); mb.resolution = 0.010; mb.render_resolution = 0.008; mb.threshold = 0.6
    ob = enlazar(bpy.data.objects.new('maniqui_mb', mb), c)
    az = apoyo_z if apoyo_z is not None else TOP + 0.10
    E = []

    def bola(p, r, tipo='BALL', size=None):
        e = mb.elements.new(); e.type = tipo; e.co = p; e.radius = r
        if size:
            e.size_x, e.size_y, e.size_z = size
        return e

    def cadena(pts, rs, paso=0.025):
        pts = [Vector(p) for p in pts]
        for a, b, ra, rb in zip(pts[:-1], pts[1:], rs[:-1], rs[1:]):
            n = max(2, int((b - a).length / paso))
            for k in range(n):
                t = k / n
                bola(a.lerp(b, t), ra + (rb - ra) * t)
        bola(pts[-1], rs[-1])
    hc = Vector((0, cabeza_y, az + 0.095))
    bola(hc, 0.115, 'ELLIPSOID', (0.80, 1.00, 0.85))                     # cráneo
    bola(hc + Vector((0, -0.075, 0.02)), 0.07, 'ELLIPSOID', (0.85, 0.8, 0.9))   # cara / mandíbula
    esp = TOP + 0.005                                                       # la espalda, sobre el colchón
    hombro = Vector((0, 0.47, esp + 0.10))
    cuello0 = hc + Vector((0, -0.06, -0.05))
    cadena([cuello0, cuello0.lerp(hombro, 0.5) + Vector((0, 0, 0.01)), hombro], [0.055, 0.058, 0.07])
    # tronco y caderas
    cadena([(0, 0.44, esp + 0.10), (0, 0.20, esp + 0.11), (0, -0.05, esp + 0.10), (0, -0.25, esp + 0.10)],
           [0.12, 0.14, 0.13, 0.14])
    for sx in (-1, 1):
        cadena([(sx * 0.10, 0.42, esp + 0.10), (sx * 0.17, 0.40, esp + 0.09)], [0.10, 0.07])
        cadena([(sx * 0.12, 0.25, esp + 0.09), (sx * 0.12, -0.05, esp + 0.09)], [0.10, 0.09])
        # brazos junto al cuerpo
        cadena([(sx * 0.21, 0.40, esp + 0.07), (sx * 0.25, 0.12, esp + 0.05), (sx * 0.26, -0.12, esp + 0.04),
                (sx * 0.25, -0.26, esp + 0.035)], [0.05, 0.04, 0.035, 0.04])
        # piernas
        cadena([(sx * 0.09, -0.28, esp + 0.09), (sx * 0.10, -0.70, esp + 0.07), (sx * 0.11, -1.05, esp + 0.05),
                (sx * 0.13, -1.15, esp + 0.10)], [0.085, 0.06, 0.045, 0.04])
    ob.data.materials.append(mats()['maniqui'])
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    o2 = enlazar(bpy.data.objects.new('maniqui', me), c)
    me.materials.clear(); me.materials.append(mats()['maniqui'])
    # las metabolas quedan más finas que sus radios: se apoya la espalda en el colchón y el occipucio en la almohada
    P = np.array([v.co[:] for v in me.vertices])
    cab = P[:, 1] > cabeza_y - 0.05
    cue = P[:, 1] < 0.40
    dz_c = (az - 0.008) - P[cab, 2].min()
    dz_b = (TOP + 0.002) - P[cue, 2].min()
    t = np.clip((P[:, 1] - 0.40) / (cabeza_y - 0.05 - 0.40), 0, 1)
    t = t * t * (3 - 2 * t)
    P[:, 2] += dz_b + (dz_c - dz_b) * t
    me.vertices.foreach_set('co', P.ravel()); me.update()
    me.shade_smooth()
    return o2


# ---------------------------------------------------------------- luces
def mundo(hdri_id, fuerza, rot_z=0.0):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('mundo'); sc.world = w
    w.use_nodes = True
    nt = w.node_tree; nd, lk = nt.nodes, nt.links
    bg = nd['Background']
    env = nd.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(ph.hdri(hdri_id), check_existing=True)
    tc = nd.new('ShaderNodeTexCoord'); mp = nd.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rot_z)
    lk.new(tc.outputs['Generated'], mp.inputs['Vector']); lk.new(mp.outputs[0], env.inputs['Vector'])
    lk.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = fuerza
    return w


def sol(nombre, direccion, fuerza, color, angulo_deg, c):
    ld = bpy.data.lights.new(nombre, 'SUN'); ld.energy = fuerza; ld.color = color; ld.angle = math.radians(angulo_deg)
    o = enlazar(bpy.data.objects.new(nombre, ld), c)
    o.rotation_euler = Vector(direccion).to_track_quat('-Z', 'Y').to_euler()
    return o


def luces(luz, c, cerrado):
    sc = bpy.context.scene
    L = {}
    if luz == 'noche':
        mundo('moonlit_golf', 0.35, rot_z=math.radians(200))
        # luna: fría, alta y suave; entra por la ventana a través del visillo
        L['luna'] = sol('luna', (-1.0, 0.45, -0.70), 1.6, (0.55, 0.68, 1.0), 1.5, c)
        # un portal de luz en el hueco (cielo nocturno que entra difuso)
        ld = bpy.data.lights.new('cielo_ventana', 'AREA'); ld.shape = 'RECTANGLE'
        ld.size, ld.size_y = (VEN_Y1 - VEN_Y0), (VEN_Z1 - VEN_Z0)
        ld.energy = 14.0; ld.color = (0.50, 0.62, 1.0)
        o = enlazar(bpy.data.objects.new('cielo_ventana', ld), c)
        o.location = (X_DER + 0.13, 0.5 * (VEN_Y0 + VEN_Y1), 0.5 * (VEN_Z0 + VEN_Z1))
        o.rotation_euler = Vector((-1, 0, 0)).to_track_quat('-Z', 'Y').to_euler()
        o.data.cycles.is_portal = False
        L['cielo'] = o
        sc.view_settings.exposure = 0.9
    else:
        mundo('lakeside_sunrise', 1.0, rot_z=math.radians(-20))
        # sol bajo de primera hora, cálido y nítido: la ventana se dibuja en la pared y en la cama
        L['sol'] = sol('sol', (-1.0, 0.55, -0.50), 9.0, (1.0, 0.84, 0.68), 0.55, c)
        sc.view_settings.exposure = 0.6
    return L


# ---------------------------------------------------------------- todo junto
def construir_dormitorio(luz='noche', persona=None, almohada=True, edredon_sobre=None, cortina=None, edredon_borde=None):
    """Crea el dormitorio completo en la escena actual.
    luz: 'noche' (luna fría por la ventana + lámpara cálida) o 'manana' (sol cálido rasante, sombra nítida de la ventana).
    edredon_sobre: objetos (la persona) sobre los que se simula el edredón; None = sin nadie.
    edredon_borde: y del borde doblado del edredón (por defecto 0,36 con alguien debajo, 0,28 sin nadie).
    cortina: 'cerrada' | 'abierta' (por defecto: cerrada de noche, abierta por la mañana).
    Devuelve un dict con los objetos principales."""
    sc = bpy.context.scene
    c = col()
    habitacion(c)
    colchon = cama(c)
    abierta = (cortina == 'abierta') if cortina else (luz == 'manana')
    visillo(c, abierto=abierta)
    p_izq = mesilla(c, -MESILLA_X, 'izq')
    p_der = mesilla(c, MESILLA_X, 'der')
    noche = luz == 'noche'
    # de noche se enciende la de la derecha (el lado de las cámaras: da en la cara y el cuello)
    l2 = lampara(c, p_izq, encendida=False, nombre='lampara_izq')
    l1 = lampara(c, p_der, encendida=noche, potencia=7.0, nombre='lampara_der')
    ed = edredon(c, colisionadores=list(edredon_sobre or []), y_borde=edredon_borde)
    an = bpy.data.objects.new('ANCLA_ALMOHADA', None); an.empty_display_type = 'ARROWS'; an.empty_display_size = 0.2
    an.location = ANCLA
    enlazar(an, c)
    L = luces(luz, c, not abierta)
    return {'coleccion': c, 'colchon': colchon, 'edredon': ed, 'ancla': an, 'luces': L, 'lampara': l1}


def almohada_provisional(c=None):
    """La almohada del cliente (forma_ajustada.json, la definitiva; si falta, la provisional), puesta en el ANCLA."""
    sys.path.insert(0, os.path.dirname(AQUI))
    import almohada2
    base = os.path.dirname(AQUI)
    ruta = os.path.join(base, 'forma_ajustada.json')          # la definitiva (Javi, 18-12); si no está, la provisional
    if not os.path.exists(ruta):
        ruta = os.path.join(base, 'forma_provisional.json')
    est = json.load(open(ruta))
    A = almohada2.construir(est)
    for k in ('almohada', 'ribete'):
        o = A[k]
        if o.parent is None:
            o.location = Vector(ANCLA)
    return A


# ---------------------------------------------------------------- cámaras
def _camara(nombre, pos, mira, lente, c, roll=0.0):
    cd = bpy.data.cameras.new(nombre); cd.lens = lente; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36.0
    cd.dof.use_dof = False; cd.clip_start = 0.02; cd.clip_end = 50
    o = enlazar(bpy.data.objects.new(nombre, cd), c)
    apuntar(o, pos, mira, roll)
    return o


def apuntar(o, pos, mira, roll=0.0):
    o.location = Vector(pos)
    d = Vector(mira) - Vector(pos)
    q = d.to_track_quat('-Z', 'Y')
    o.rotation_euler = (q @ Euler((0, 0, roll)).to_quaternion()).to_euler()


# (posición, punto al que mira, lente). Cabeza boca arriba en ≈ (0, 0,62, 0,70).
CAMS = {
    # A: noche, de lado y algo alto: cabeza, cuello y hombros sobre la almohada alta
    'CAM_A': ((0.95, 0.12, 1.05), (0.0, 0.58, 0.72), 32),
    # B: perfil casi puro a la altura del colchón, para leer el ángulo del cuello en cada almohada
    'CAM_B': ((1.25, 0.58, 0.80), (0.0, 0.62, 0.70), 40),
    # C: mañana, tres cuartos desde los pies: la persona incorporada, la ventana y el sol en la pared
    'CAM_C': ((1.15, -1.05, 1.30), (0.05, 0.45, 0.88), 30),
    # J: noche, empieza cerca y se aleja (ver camara_J)
    'CAM_J': ((0.70, 0.05, 1.10), (0.0, 0.60, 0.68), 30),
}
VISTA = ((1.55, -3.1, 1.65), (-0.1, 0.2, 0.55), 20)   # general, solo para revisar
MUESTRA = ((-1.25, -1.55, 1.35), (0.45, 0.55, 0.72), 22)   # muestras: cama, mesilla y ventana
ALMOHADA = ((0.80, -0.22, 1.02), (0.0, 0.70, 0.64), 34)    # muestras de las almohadas
J_FIN = ((1.55, -1.75, 1.75), (0.0, 0.35, 0.65), 30)


def camaras(c=None, plano_J=(1, 79)):
    """Cámaras verticales 1080×1920 de los planos A, B, C y J. CAM_J lleva su alejamiento animado entre los
    fotogramas plano_J (por defecto 1–79 = 2,63 s a 30 fps), con salida y llegada suaves."""
    c = c or col()
    out = {}
    for k, (p, m, f) in CAMS.items():
        out[k] = _camara(k, p, m, f, c)
    out['CAM_VISTA'] = _camara('CAM_VISTA', *VISTA, c)
    out['CAM_MUESTRA'] = _camara('CAM_MUESTRA', *MUESTRA, c)
    out['CAM_ALMOHADA'] = _camara('CAM_ALMOHADA', *ALMOHADA, c)
    cj = out['CAM_J']
    f0, f1 = plano_J
    n = f1 - f0
    for i in range(n + 1):
        t = i / n
        s = t * t * (3 - 2 * t)
        p = Vector(CAMS['CAM_J'][0]).lerp(Vector(J_FIN[0]), s)
        m = Vector(CAMS['CAM_J'][1]).lerp(Vector(J_FIN[1]), s)
        apuntar(cj, p, m)
        cj.keyframe_insert('location', frame=f0 + i)
        cj.keyframe_insert('rotation_euler', frame=f0 + i)
    return out


def render(ruta, cam, muestras=None, pct=None):
    sc = bpy.context.scene
    sc.camera = cam
    if muestras:
        sc.cycles.samples = muestras
    if pct:
        sc.render.resolution_percentage = pct
    sc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
