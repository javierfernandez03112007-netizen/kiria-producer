# Estudio de bombero renderizado con Cycles (luz real: sombras suaves, rebotes, el neón y las tiras LED iluminan la pared)
# para ponerlo detrás de la persona del vídeo del sorteo, en lugar de la pared blanca de su salón.
#   /root/bpyenv/bin/python estudio_blender.py <salida_sin_extension> <capa> [muestras] [ancho] [alto]
#   capa: base (llave cálida, ambiente, LED, neón) | r0 | r1 | r2 (los focos rojos de detrás del sillón, por separado
#   para que el fuego parpadee al componer) | all. Sale un .npy float16 lineal (RGB) que se suma al componer.
# Medidas en metros. Pared en el plano y=0 (mira hacia −y), suelo más bajo que el real para que la pared siga hasta abajo.
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

OUT, LAYER = sys.argv[1], sys.argv[2]
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 256
RW = int(sys.argv[4]) if len(sys.argv) > 4 else 1296
RH = int(sys.argv[5]) if len(sys.argv) > 5 else 1620
TEX = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TEX, exist_ok=True)
on = lambda k: LAYER in ("all", k)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SPP
sc.cycles.use_denoising = True
sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.max_bounces = 8
sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RW, RH, 100
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.film_transparent = False
sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("HILOS", "4"))

# ------------------------------------------------------------------ materiales
def mat(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, coat=0.0, emit=None, strength=0.0, image=None, alpha=1.0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    if image:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(image)
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1.0)
        b.inputs["Emission Strength"].default_value = strength if on("base") or name.startswith("neon") and on("base") else 0.0
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
    if bump:
        sc_, st = bump
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc_; n.inputs["Detail"].default_value = 8.0
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = st; bp.inputs["Distance"].default_value = 0.002
        nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
        # un poco de variación de color en el yeso
        mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 0.18
        n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 3.0; n2.inputs["Detail"].default_value = 4.0
        mix.inputs["A"].default_value = (*color, 1.0)
        nt.links.new(n2.outputs["Color"], mix.inputs["B"]); nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    return m

def img_tex(name, w, h, draw):
    p = os.path.join(TEX, name + ".png")
    im = Image.new("RGB", (w, h)); draw(ImageDraw.Draw(im), w, h, im); im.save(p); return p

def font(sz, bold=True):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()

def maltese(d, cx, cy, R, fill):
    for k in range(4):
        a = k * math.pi / 2
        P = lambda rr, aa: (cx + math.cos(a + aa) * rr, cy + math.sin(a + aa) * rr)
        d.polygon([P(R * 0.16, -0.75), P(R, -0.42), P(R * 0.8, 0), P(R, 0.42), P(R * 0.16, 0.75), (cx, cy)], fill=fill)

def draw_cross(d, w, h, im):
    for y in range(h):
        t = abs(y - h * 0.45) / h
        d.line([(0, y), (w, y)], fill=(int(118 - 70 * t), int(22 - 12 * t), int(18 - 10 * t)))
    maltese(d, w / 2, h * 0.44, w * 0.36, (215, 166, 72))
    maltese(d, w / 2, h * 0.44, w * 0.29, (155, 27, 20))
    d.ellipse([w / 2 - w * 0.1, h * 0.44 - w * 0.1, w / 2 + w * 0.1, h * 0.44 + w * 0.1], fill=(215, 166, 72))
    f = font(int(w * 0.09)); d.text((w / 2, h * 0.445), "112", fill=(155, 27, 20), font=f, anchor="mm")
    f = font(int(w * 0.075)); d.text((w / 2, h * 0.88), "BOMBEROS", fill=(215, 166, 72), font=f, anchor="mm")

def draw_plan(d, w, h, im):
    d.rectangle([0, 0, w, h], fill=(23, 58, 99))
    for x in range(0, w, w // 24): d.line([(x, 0), (x, h)], fill=(52, 84, 122))
    for y in range(0, h, w // 24): d.line([(0, y), (w, y)], fill=(52, 84, 122))
    X = lambda v: w * (0.1 + v * 0.8); Y = lambda v: h * (0.78 - v * 0.55); lw = max(2, w // 200); c = (233, 241, 255)
    d.line([(X(0), Y(0.12)), (X(0), Y(0.72)), (X(0.68), Y(0.72)), (X(0.7), Y(0.95)), (X(0.9), Y(0.95)), (X(1), Y(0.6)), (X(1), Y(0.12)), (X(0), Y(0.12))], fill=c, width=lw)
    for i in range(3): d.rectangle([X(0.05 + i * 0.21), Y(0.62), X(0.05 + i * 0.21) + w * 0.8 * 0.18, Y(0.62) + h * 0.55 * 0.4], outline=c, width=lw)
    for v in (0.18, 0.82):
        r = w * 0.055; d.ellipse([X(v) - r, Y(0.1) - r, X(v) + r, Y(0.1) + r], outline=c, width=lw)
        r = w * 0.022; d.ellipse([X(v) - r, Y(0.1) - r, X(v) + r, Y(0.1) + r], outline=c, width=lw)
    d.line([(X(0.02), Y(0.8)), (X(0.66), Y(0.8))], fill=c, width=lw); d.line([(X(0.02), Y(0.86)), (X(0.66), Y(0.86))], fill=c, width=lw)
    for i in range(9): d.line([(X(0.02 + i * 0.08), Y(0.8)), (X(0.02 + i * 0.08), Y(0.86))], fill=c, width=lw)
    d.text((w * 0.1, h * 0.93), "AUTOBOMBA URBANA PESADA · ALZADO", fill=c, font=font(int(w * 0.035), False), anchor="lm")

def draw_shield(d, w, h, im):
    d.rectangle([0, 0, w, h], fill=(243, 239, 228))
    maltese(d, w / 2, h * 0.38, w * 0.38, (179, 20, 26))
    d.ellipse([w / 2 - w * 0.13, h * 0.38 - w * 0.13, w / 2 + w * 0.13, h * 0.38 + w * 0.13], fill=(243, 239, 228))
    d.text((w / 2, h * 0.385), "112", fill=(179, 20, 26), font=font(int(w * 0.12)), anchor="mm")
    d.text((w / 2, h * 0.8), "BOMBEROS", fill=(27, 27, 27), font=font(int(w * 0.1)), anchor="mm")

def draw_wood(d, w, h, im):
    import random; random.seed(3)
    d.rectangle([0, 0, w, h], fill=(107, 67, 41))
    for i in range(90):
        y = random.random() * h; a = random.random()
        col = (40, 20, 8) if random.random() < 0.5 else (150, 104, 66)
        pts = [(x, y + math.sin(x * 0.01 + i) * 3 + (random.random() - 0.5) * 2) for x in range(0, w + 32, 32)]
        d.line(pts, fill=tuple(int(107 * (1 - a * 0.3) + c_ * a * 0.3) for c_ in col), width=1 + int(random.random() * 2))

def ribbon(name, cols):
    def dr(d, w, h, im):
        for i, c in enumerate(cols): d.rectangle([i * w / len(cols), 0, (i + 1) * w / len(cols), h], fill=c)
    return img_tex(name, 96, 240, dr)

srgb2lin = lambda c: tuple(((x / 255) / 12.92) if x / 255 <= 0.04045 else (((x / 255) + 0.055) / 1.055) ** 2.4 for x in c)
M = {
    "wall": mat("wall", srgb2lin((58, 61, 68)), 0.88, bump=(140.0, 0.12)),
    "floor": mat("floor", srgb2lin((44, 38, 34)), 0.5),
    "wood": mat("wood", rough=0.45, image=img_tex("wood", 1024, 128, draw_wood)),
    "red": mat("red", srgb2lin((190, 18, 24)), 0.3, coat=0.6),
    "redDark": mat("redDark", srgb2lin((120, 12, 16)), 0.45),
    "white": mat("white", srgb2lin((238, 238, 232)), 0.4),
    "chrome": mat("chrome", srgb2lin((220, 224, 228)), 0.15, metal=1.0),
    "alu": mat("alu", srgb2lin((180, 186, 193)), 0.32, metal=0.8),
    "tire": mat("tire", srgb2lin((22, 22, 22)), 0.8),
    "glass": mat("glass", srgb2lin((26, 36, 44)), 0.05, metal=0.5),
    "black": mat("black", srgb2lin((16, 16, 18)), 0.45),
    "gold": mat("gold", srgb2lin((216, 165, 60)), 0.25, metal=1.0),
    "silver": mat("silver", srgb2lin((205, 208, 212)), 0.22, metal=1.0),
    "bronze": mat("bronze", srgb2lin((168, 104, 58)), 0.3, metal=1.0),
    "felt": mat("felt", srgb2lin((21, 32, 58)), 1.0),
    "helmet": mat("helmet", srgb2lin((240, 192, 24)), 0.25, coat=1.0),
    "pot": mat("pot", srgb2lin((42, 42, 44)), 0.6),
    "leaf": mat("leaf", srgb2lin((47, 90, 42)), 0.5),
    "matboard": mat("matboard", srgb2lin((235, 230, 218)), 0.85),
    "led": mat("led", (0, 0, 0), 1.0, emit=srgb2lin((255, 205, 140)), strength=18.0),
    "neon1": mat("neon1", (0, 0, 0), 1.0, emit=srgb2lin((255, 90, 20)), strength=14.0),
    "neon2": mat("neon2", (0, 0, 0), 1.0, emit=srgb2lin((255, 176, 46)), strength=14.0),
    "blueL": mat("blueL", (0, 0, 0), 1.0, emit=srgb2lin((42, 92, 255)), strength=3.0),
    "headL": mat("headL", (0, 0, 0), 1.0, emit=srgb2lin((255, 244, 214)), strength=2.0),
}
for k in ("led", "neon1", "neon2", "blueL", "headL"):
    if not on("base"):
        M[k].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.0

# ------------------------------------------------------------------ geometría
def link(o, parent=None):
    if parent is not None: o.parent = parent
    return o

def box(sx, sy, sz, m, x, y, z, parent=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object
    o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"
    o.data.materials.append(m); return link(o, parent)

def cyl(r, depth, m, x, y, z, rot=(0, 0, 0), parent=None, verts=48, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, vertices=verts, location=(x, y, z), rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=depth, vertices=verts, location=(x, y, z), rotation=rot)
    o = bpy.context.object; o.data.materials.append(m)
    bpy.ops.object.shade_smooth(); return link(o, parent)

def sphere(r, m, x, y, z, scale=(1, 1, 1), parent=None, seg=48, ring=24):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=ring, location=(x, y, z)); o = bpy.context.object
    o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return link(o, parent)

def torus(R, r, m, x, y, z, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=12, location=(x, y, z), rotation=rot)
    o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return link(o, parent)

def lathe(profile, m, x, y, z, parent=None, steps=64):
    me = bpy.data.meshes.new("lathe"); bm = bmesh.new()
    vs = [bm.verts.new((px, 0, pz)) for px, pz in profile]
    for a, b in zip(vs[:-1], vs[1:]): bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=steps, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("lathe", me); bpy.context.collection.objects.link(o); o.location = (x, y, z)
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return link(o, parent)

def plane_img(w, h, img, x, y, z, parent=None, rough=0.8):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object
    o.scale = (w, h, 1); m = mat("img_" + os.path.basename(img), rough=rough, image=img); o.data.materials.append(m)
    return link(o, parent)

def group(x, y, z, rz=0.0, s=1.0):
    o = bpy.data.objects.new("g", None); bpy.context.collection.objects.link(o)
    o.location = (x, y, z); o.rotation_euler = (0, 0, rz); o.scale = (s, s, s); return o

# pared, suelo y zócalo
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 1.5), rotation=(math.pi / 2, 0, 0)); w_ = bpy.context.object
w_.scale = (8, 4, 1); w_.data.materials.append(M["wall"])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -2, -0.35)); f_ = bpy.context.object; f_.scale = (8, 4, 1); f_.data.materials.append(M["floor"])
box(8, 0.015, 0.08, M["black"], 0, -0.008, -0.31)

def shelf(x0, x1, h, depth=0.2):
    L = x1 - x0; cx = (x0 + x1) / 2
    box(L, depth, 0.035, M["wood"], cx, -depth / 2, h - 0.0175, bevel=0.003)
    box(L - 0.04, 0.012, 0.005, M["led"], cx, -0.03, h - 0.038)

def toy_truck(x, y, z, rz, length, ladder):
    g = group(x, y, z, rz, length)
    box(1.0, 0.34, 0.07, M["black"], 0, 0, 0.115, g)
    box(0.27, 0.36, 0.31, M["red"], 0.365, 0, 0.30, g, bevel=0.02)
    box(0.02, 0.30, 0.13, M["glass"], 0.497, 0, 0.36, g)
    for s in (-1, 1): box(0.15, 0.01, 0.11, M["glass"], 0.39, s * 0.181, 0.37, g)
    box(0.70, 0.36, 0.30, M["red"], -0.13, 0, 0.295, g, bevel=0.015)
    for i in range(3):
        for s in (-1, 1): box(0.19, 0.008, 0.16, M["alu"], -0.4 + i * 0.215, s * 0.182, 0.31, g)
    for s in (-1, 1): box(0.96, 0.006, 0.025, M["white"], 0.02, s * 0.183, 0.19, g)
    box(0.04, 0.36, 0.05, M["chrome"], 0.515, 0, 0.155, g)
    for s in (-1, 1): cyl(0.022, 0.01, M["headL"], 0.5, s * 0.12, 0.215, rot=(0, math.pi / 2, 0), parent=g, verts=24)
    box(0.05, 0.26, 0.028, M["redDark"], 0.38, 0, 0.47, g)
    for s in (-1, 1): box(0.045, 0.1, 0.024, M["blueL"], 0.38, s * 0.065, 0.475, g)
    for xx in (-0.33, 0.33):
        for s in (-1, 1):
            cyl(0.085, 0.06, M["tire"], xx, s * 0.165, 0.085, rot=(math.pi / 2, 0, 0), parent=g, verts=32)
            cyl(0.04, 0.064, M["chrome"], xx, s * 0.166, 0.085, rot=(math.pi / 2, 0, 0), parent=g, verts=24)
    if ladder:
        for s in (-1, 1): box(0.86, 0.018, 0.018, M["alu"], -0.08, s * 0.085, 0.478, g)
        for i in range(10): box(0.012, 0.17, 0.012, M["alu"], -0.48 + i * 0.09, 0, 0.478, g)
        box(0.08, 0.12, 0.06, M["alu"], -0.42, 0, 0.47, g)
    else:
        box(0.6, 0.3, 0.03, M["alu"], -0.13, 0, 0.46, g)
        for i in range(3): torus(0.045, 0.018, M["white"], -0.3 + i * 0.12, 0, 0.5, parent=g)
    return g

def helmet(x, y, z, rz, r):
    g = group(x, y, z, rz, 1.0)
    dome = sphere(r, M["helmet"], 0, 0, 0, scale=(1.0, 1.12, 0.92), parent=g, seg=64, ring=32)
    bm = bmesh.new(); bm.from_mesh(dome.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS"); bm.to_mesh(dome.data); bm.free()
    for k in (-0.5, 0.0, 0.5):                                   # las costillas: medio aro de delante a atrás por encima
        cu = bpy.data.curves.new("costilla", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r * 0.045; cu.bevel_resolution = 3
        sp = cu.splines.new("POLY"); n = 24; sp.points.add(n)
        for i in range(n + 1):
            a = math.pi * i / n
            sp.points[i].co = (0, -math.cos(a) * r * 1.12 * 0.99, math.sin(a) * r * 0.92 * 0.99, 1)
        o = bpy.data.objects.new("costilla", cu); bpy.context.collection.objects.link(o); o.parent = g
        o.rotation_euler = (0, 0, k * 0.55); o.data.materials.append(M["helmet"])
    b = cyl(r, r * 0.06, M["helmet"], 0, r * 0.28, 0, parent=g, verts=64); b.scale = (1.42, 1.75, 1.0)
    e = torus(r, r * 0.035, M["black"], 0, r * 0.28, 0, parent=g); e.scale = (1.42, 1.75, 1.0)
    # el escudo de delante
    shp = img_tex("escudo", 256, 300, draw_shield)
    me = bpy.data.meshes.new("escudo"); bm = bmesh.new()
    pts = [(-0.5, 0.5), (0.5, 0.5), (0.5, -0.1)] + [(0.5 * math.cos(a), -0.1 - 0.52 * math.sin(a)) for a in np.linspace(0.15, math.pi - 0.15, 14)] + [(-0.5, -0.1)]
    vs = [bm.verts.new((px, 0, pz)) for px, pz in pts]; fc = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for lp in fc.loops: lp[uv].uv = (lp.vert.co.x + 0.5, (lp.vert.co.z + 0.62) / 1.12)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("escudo", me); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat("escudo", rough=0.45, image=shp))
    o.parent = g; o.location = (0, -r * 1.13, r * 0.52); o.rotation_euler = (-0.35, 0, 0); o.scale = (r * 0.95,) * 3
    sol = o.modifiers.new("s", "SOLIDIFY"); sol.thickness = 0.004
    box(r * 1.0, r * 0.06, r * 0.12, M["gold"], 0, -r * 1.0, r * 0.98, g)
    return g

def trophy(x, y, z, h):
    g = group(x, y, z)
    box(h * 0.5, h * 0.42, h * 0.18, M["black"], 0, 0, h * 0.09, g, bevel=0.003)
    prof = [(0, 0), (0.42, 0), (0.42, 0.08), (0.2, 0.12), (0.12, 0.3), (0.08, 0.42), (0.1, 0.5), (0.34, 0.62), (0.44, 0.95), (0.46, 1.0), (0.4, 1.0), (0.3, 0.68), (0.0, 0.6)]
    lathe([(px * h * 0.5, pz * h) for px, pz in prof], M["gold"], 0, 0, h * 0.18, parent=g)
    return g

def books(n, x, z, ydepth, hmin, hmax):
    import random; random.seed(5)
    cols = [(110, 27, 27), (31, 42, 68), (201, 185, 143), (44, 59, 44), (138, 90, 43), (48, 48, 58)]
    cx = x
    for i in range(n):
        w = 0.025 + random.random() * 0.02; h = hmin + random.random() * (hmax - hmin); d = 0.13 + random.random() * 0.04
        box(w, d, h, mat(f"book{i}", srgb2lin(cols[i % len(cols)]), 0.7), cx + w / 2, -ydepth, z + h / 2, bevel=0.002)
        cx += w + 0.002

def extinguisher(x, y, z, h):
    g = group(x, y, z); r = h * 0.16
    cyl(r, h * 0.78, M["red"], 0, 0, h * 0.39, parent=g)
    sphere(r, M["red"], 0, 0, h * 0.78, parent=g, seg=32, ring=16)
    cyl(r * 0.35, h * 0.1, M["black"], 0, 0, h * 0.9, parent=g, verts=24, r2=r * 0.4)
    box(r * 1.4, r * 0.35, h * 0.03, M["black"], r * 0.3, 0, h * 0.97, g)
    box(r * 2.02, r * 0.2, h * 0.18, M["white"], 0, -r * 0.92, h * 0.45, g)
    return g

def medals(x, y, z, w, h):
    g = group(x, y, z); f = 0.02; d = 0.05
    box(w, d, f, M["black"], 0, -d / 2, h / 2 - f / 2, g); box(w, d, f, M["black"], 0, -d / 2, -h / 2 + f / 2, g)
    box(f, d, h, M["black"], -w / 2 + f / 2, -d / 2, 0, g); box(f, d, h, M["black"], w / 2 - f / 2, -d / 2, 0, g)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -0.003, 0), rotation=(math.pi / 2, 0, 0)); fe = bpy.context.object
    fe.scale = (w - 2 * f, h - 2 * f, 1); fe.data.materials.append(M["felt"]); fe.parent = g
    sets = [(M["gold"], [(183, 28, 28), (249, 198, 35), (183, 28, 28)]), (M["silver"], [(242, 242, 242), (198, 40, 40), (242, 242, 242)]),
            (M["bronze"], [(30, 58, 138), (211, 47, 47), (30, 58, 138)])]
    for i, (met, cols) in enumerate(sets):
        xx = (i - 1) * (w * 0.28); rh = h * 0.36
        plane_img(w * 0.12, rh, ribbon(f"cinta{i}", cols), xx, -0.008, h * 0.16, parent=g, rough=0.7)
        zz = h * 0.16 - rh / 2 - w * 0.07
        cyl(w * 0.085, 0.006, met, xx, -0.012, zz, rot=(math.pi / 2, 0, 0), parent=g)
        cyl(w * 0.05, 0.004, met, xx, -0.016, zz, rot=(math.pi / 2, 0, 0), parent=g, verts=5)
    box(w * 0.5, 0.004, h * 0.07, M["gold"], 0, -0.006, -h * 0.36, g)
    # cristal delante
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -d + 0.002, 0), rotation=(math.pi / 2, 0, 0)); gl = bpy.context.object
    gl.scale = (w - 2 * f, h - 2 * f, 1); gl.parent = g
    gm = bpy.data.materials.new("vidrio"); gm.use_nodes = True; nt = gm.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"]); gs = nt.nodes.new("ShaderNodeBsdfGlass"); gs.inputs["Roughness"].default_value = 0.0
    tr_ = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader"); mx.inputs["Fac"].default_value = 0.9
    nt.links.new(gs.outputs[0], mx.inputs[1]); nt.links.new(tr_.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    gl.data.materials.append(gm)
    return g

def picture(x, y, z, w, h, img, frame_mat):
    g = group(x, y, z); f = 0.022; d = 0.03
    box(w, d, f, frame_mat, 0, -d / 2, h / 2 - f / 2, g, bevel=0.002); box(w, d, f, frame_mat, 0, -d / 2, -h / 2 + f / 2, g, bevel=0.002)
    box(f, d, h, frame_mat, -w / 2 + f / 2, -d / 2, 0, g, bevel=0.002); box(f, d, h, frame_mat, w / 2 - f / 2, -d / 2, 0, g, bevel=0.002)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -0.004, 0), rotation=(math.pi / 2, 0, 0)); mb = bpy.context.object
    mb.scale = (w - 2 * f, h - 2 * f, 1); mb.data.materials.append(M["matboard"]); mb.parent = g
    m_ = 0.035
    plane_img(w - 2 * f - 2 * m_, h - 2 * f - 2 * m_, img, 0, -0.006, 0, parent=g)
    return g

def neon(x, y, z, s):
    P = [(0, -1), (0.55, -0.75), (0.7, -0.2), (0.45, 0.35), (0.5, 0.75), (0.15, 0.45), (0.05, 1.0), (-0.3, 0.55), (-0.6, 0.2), (-0.65, -0.35), (-0.45, -0.8)]
    for k, (sc_, dz, m) in enumerate(((s, 0, M["neon1"]), (s * 0.48, -s * 0.34, M["neon2"]))):
        cu = bpy.data.curves.new(f"neon{k}", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = s * 0.035; cu.bevel_resolution = 4
        sp = cu.splines.new("NURBS"); sp.points.add(len(P) - 1)
        for i, (px, pz) in enumerate(P): sp.points[i].co = (px * sc_, 0, pz * sc_ + dz, 1)
        sp.use_cyclic_u = True; sp.order_u = 4; sp.resolution_u = 24
        o = bpy.data.objects.new(f"neon{k}", cu); bpy.context.collection.objects.link(o); o.location = (x, y - 0.03, z)
        o.data.materials.append(m)
    # soporte de metacrilato
    for px, pz in ((-0.5, -0.8), (0.5, -0.8), (0, 0.9)):
        cyl(0.006, 0.03, M["chrome"], x + px * s, y - 0.015, z + pz * s, rot=(math.pi / 2, 0, 0), verts=12)

# ------------------------------------------------------------------ el decorado (el encuadre abarca ±0,84 m de pared; el sillón
# tapa por debajo de 0,76 m y la cabeza el centro entre 0,9 y 1,4 m)
shelf(-1.0, -0.27, 0.98)
toy_truck(-0.5, -0.1, 0.98, -0.32, 0.31, True)
books(4, -0.86, 0.98, 0.09, 0.15, 0.2)
shelf(-1.0, -0.3, 1.30)
helmet(-0.5, -0.11, 1.30 + 0.004, -0.5, 0.1)
trophy(-0.77, -0.09, 1.30, 0.17)
picture(-0.6, 0, 1.66, 0.32, 0.4, img_tex("cruz", 700, 820, draw_cross), M["black"])
shelf(0.27, 1.0, 0.95)
toy_truck(0.47, -0.1, 0.95, math.pi + 0.38, 0.28, False)
extinguisher(0.75, -0.1, 0.95, 0.15)
medals(0.58, 0, 1.27, 0.28, 0.34)
picture(0.6, 0, 1.66, 0.44, 0.3, img_tex("plano", 1000, 640, draw_plan), M["wood"])
neon(0.28, 0, 1.56, 0.1)

# ------------------------------------------------------------------ luces
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True
wd.node_tree.nodes["Background"].inputs["Color"].default_value = (0.018, 0.02, 0.025, 1)
wd.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0 if on("base") else 0.0

def light(kind, name, loc, target, color, power, size=0.1, spot=None):
    ld = bpy.data.lights.new(name, kind); ld.color = color; ld.energy = power
    if kind == "AREA": ld.shape = "DISK"; ld.size = size
    else: ld.shadow_soft_size = size
    if spot: ld.spot_size, ld.spot_blend = spot
    o = bpy.data.objects.new(name, ld); bpy.context.collection.objects.link(o); o.location = loc
    d = Vector(target) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o

if on("base"):
    light("AREA", "llave", (-1.7, -3.0, 2.5), (0, 0, 1.15), (1.0, 0.86, 0.72), float(os.environ.get("LLAVE", "110")), size=1.6)
    light("AREA", "relleno", (1.8, -2.6, 1.4), (0, 0, 1.1), (0.75, 0.82, 1.0), float(os.environ.get("RELLENO", "18")), size=1.2)
RX = [-0.56, 0.0, 0.58]
for i, x in enumerate(RX):
    if on(f"r{i}"):
        light("SPOT", f"rojo{i}", (x, -0.26, 0.66), (x * 1.12, 0, 1.45), (1.0, 0.2 if i != 1 else 0.27, 0.045),
              float(os.environ.get("ROJO", "140")), size=0.05, spot=(math.radians(95), 0.9))

# ------------------------------------------------------------------ cámara (la misma que el móvil: 66° vertical sobre el 9:16 entero;
# la ventana 4:5 del vídeo es la franja de filas 600..2220 de 2304, a escala 0,6)
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -2.3, 1.0); cam.rotation_euler = (math.pi / 2, 0, 0)
FW, FH, OY, WW, WH = 1296, 2304, 600, 1296, 1620
fpx = (FH / 2) / math.tan(math.radians(33))
cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36.0
cd.lens = fpx * 36.0 / WW
cd.shift_y = -((OY + WH / 2) - FH / 2) / max(WW, WH)

sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
sc.render.filepath = OUT + ".exr"
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(OUT + ".exr")
px = np.array(im.pixels[:], dtype=np.float32).reshape(RH, RW, 4)[::-1, :, :3]
np.save(OUT + ".npy", px.astype(np.float16))
os.remove(OUT + ".exr")
print("ok", OUT, px.mean(axis=(0, 1)), px.max())
