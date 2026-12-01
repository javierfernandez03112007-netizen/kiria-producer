# Fondo navideño «de bombero» para la foto del sorteo (Cycles, con desenfoque de cámara real): pared de ladrillo de parque
# de bomberos, guirnalda con luces, árbol con bolas, cascos en miniatura y luces, regalos, un casco con gorro de Papá Noel
# y un camión de bomberos de juguete con corona. La cámara es la de la foto (persona agachada a 1,34 m, pared a 1,8 m).
#   /root/bpyenv/bin/python navidad_blender.py <salida_sin_extension> [muestras] [ancho] [alto]   → .npy lineal (RGB)
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 128
RW = int(sys.argv[3]) if len(sys.argv) > 3 else 1080; RH = int(sys.argv[4]) if len(sys.argv) > 4 else 1350
LAYER = "all"; on = lambda k: True
TEX = os.path.join(os.path.dirname(os.path.abspath(OUT)), "tex"); os.makedirs(TEX, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SPP
sc.cycles.use_denoising = True; sc.cycles.denoiser = "OPENIMAGEDENOISE"; sc.cycles.max_bounces = 8
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = RW, RH, 100
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"
sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("HILOS", "4"))

# las piezas y materiales del estudio (casco, camión de juguete, extintor…)
_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "estudio_blender.py"), encoding="utf-8").read().split("\n")
def _trozo(a, b):
    i = next(k for k, l in enumerate(_src) if l.startswith(a)); j = next(k for k, l in enumerate(_src) if l.startswith(b) and k > i)
    return "\n".join(_src[i:j])
exec(_trozo("# ------------------------------------------------------------------ materiales", "# pared, suelo y zócalo"))
exec(_trozo("def shelf(", "# ------------------------------------------------------------------ el decorado"))
exec(_trozo("def light(", "if on(\"base\"):"))

random.seed(12)
# ------------------------------------------------------------------ texturas: ladrillo y madera del suelo
def brick_imgs():
    W_, H_ = 2048, 1024                     # 2,4 m × 1,2 m de pared
    col = Image.new("RGB", (W_, H_), (58, 52, 48)); hgt = Image.new("L", (W_, H_), 40)
    dc, dh = ImageDraw.Draw(col), ImageDraw.Draw(hgt)
    bw, bh, m = int(0.215 / 2.4 * W_), int(0.065 / 1.2 * H_), 9
    for r in range(H_ // (bh + m) + 2):
        off = (bw // 2) if r % 2 else 0
        for c in range(-1, W_ // (bw + m) + 2):
            x0 = c * (bw + m) + off; y0 = r * (bh + m)
            base = random.choice([(124, 48, 36), (138, 56, 40), (112, 42, 32), (150, 66, 46), (98, 38, 30), (132, 60, 46)])
            v = random.uniform(0.82, 1.1)
            cc = tuple(int(min(255, k * v)) for k in base)
            dc.rectangle([x0, y0, x0 + bw, y0 + bh], fill=cc); dh.rectangle([x0, y0, x0 + bw, y0 + bh], fill=210)
            for _ in range(14):                 # manchas y desgaste
                px, py = random.uniform(x0, x0 + bw), random.uniform(y0, y0 + bh); rr = random.uniform(2, 9)
                k2 = random.uniform(0.75, 1.15); c2 = tuple(int(min(255, k * v * k2)) for k in base)
                dc.ellipse([px - rr, py - rr, px + rr, py + rr], fill=c2)
    p1, p2 = os.path.join(TEX, "ladrillo.png"), os.path.join(TEX, "ladrillo_h.png")
    col.save(p1); hgt.save(p2); return p1, p2

def floor_img():
    W_, H_ = 2048, 1024
    im = Image.new("RGB", (W_, H_)); d = ImageDraw.Draw(im)
    pw = H_ // 8
    for r in range(8):
        x = -random.randint(0, 600)
        while x < W_:
            L = random.randint(500, 1100); base = random.choice([(122, 84, 52), (132, 92, 58), (112, 76, 46), (140, 98, 62)])
            d.rectangle([x, r * pw, x + L, (r + 1) * pw], fill=base)
            for _ in range(40):
                y = random.uniform(r * pw, (r + 1) * pw); a = random.uniform(0.1, 0.3)
                d.line([(x, y), (x + L, y + random.uniform(-3, 3))], fill=tuple(int(k * (1 - a * 0.5)) for k in base), width=1)
            d.line([(x, r * pw), (x, (r + 1) * pw)], fill=(60, 40, 26), width=3)
            x += L
        d.line([(0, r * pw), (W_, r * pw)], fill=(58, 38, 24), width=3)
    p = os.path.join(TEX, "suelo.png"); im.save(p); return p

def tex_mat(name, img, scale, rough, bump_img=None, bump_str=0.4):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*scale, 1)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(img); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    if bump_img:
        th = nt.nodes.new("ShaderNodeTexImage"); th.image = bpy.data.images.load(bump_img); th.image.colorspace_settings.name = "Non-Color"
        nt.links.new(mp.outputs["Vector"], th.inputs["Vector"])
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump_str; bp.inputs["Distance"].default_value = 0.004
        nt.links.new(th.outputs["Color"], bp.inputs["Height"]); nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    return m

bc, bhm = brick_imgs()
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 1.75), rotation=(math.pi / 2, 0, 0)); wl = bpy.context.object
wl.scale = (6, 3.5, 1); wl.data.materials.append(tex_mat("ladrillo", bc, (6 / 2.4, 3.5 / 1.2), 0.85, bhm, 0.5))
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -2, 0)); fl = bpy.context.object
fl.scale = (6, 4, 1); fl.data.materials.append(tex_mat("suelo", floor_img(), (6 / 2.4, 4 / 1.2), 0.32))
box(6, 0.02, 0.1, M["black"], 0, -0.01, 0.05)

# ------------------------------------------------------------------ materiales de Navidad
G = {
    "pino": mat("pino", srgb2lin((24, 66, 36)), 0.75, bump=(220.0, 0.35)),
    "rojo": mat("bola_roja", srgb2lin((176, 16, 22)), 0.18, coat=1.0),
    "oro": mat("bola_oro", srgb2lin((222, 172, 70)), 0.22, metal=1.0),
    "plata": mat("bola_plata", srgb2lin((214, 218, 224)), 0.15, metal=1.0),
    "blanco": mat("papel_blanco", srgb2lin((236, 232, 222)), 0.5),
    "papel_rojo": mat("papel_rojo", srgb2lin((168, 20, 28)), 0.45),
    "papel_verde": mat("papel_verde", srgb2lin((22, 84, 52)), 0.45),
    "papel_oro": mat("papel_oro", srgb2lin((200, 150, 60)), 0.3, metal=0.6),
    "lazo_oro": mat("lazo_oro", srgb2lin((226, 180, 80)), 0.25, metal=0.8),
    "lazo_rojo": mat("lazo_rojo", srgb2lin((190, 18, 30)), 0.3),
    "piel": mat("piel_blanca", srgb2lin((240, 238, 232)), 0.95, bump=(400.0, 0.6)),
    "luz": mat("luz", (0, 0, 0), 1.0, emit=srgb2lin((255, 196, 120)), strength=40.0),
    "estrella": mat("estrella", srgb2lin((240, 190, 80)), 0.2, metal=1.0, emit=srgb2lin((255, 210, 120)), strength=4.0),
    "tronco": mat("tronco", srgb2lin((70, 46, 30)), 0.8),
    "maceta": mat("maceta", srgb2lin((150, 24, 28)), 0.4, coat=0.5),
}

# ------------------------------------------------------------------ el árbol (izquierda)
def arbol(x, y, H, R):
    cyl(R * 0.45, 0.28, G["maceta"], x, y, 0.14, verts=48, r2=R * 0.38)
    cyl(0.05, 0.4, G["tronco"], x, y, 0.4)
    tiers = 6
    for i in range(tiers):
        z0 = 0.42 + i * (H - 0.5) / tiers; r = R * (1 - i / tiers) * 1.05 + 0.06
        cyl(r, (H - 0.5) / tiers * 1.7, G["pino"], x, y, z0 + (H - 0.5) / tiers * 0.85, verts=64, r2=0.02)
    pts = []
    for k in range(420):                        # luces, bolas y cascos sobre la superficie del cono
        u = random.random() ** 0.8; z = 0.5 + u * (H - 0.62); rr = R * (1 - (z - 0.42) / (H - 0.42)) * 1.02 + 0.03
        a = random.uniform(-math.pi * 0.95, math.pi * 0.95) - math.pi / 2     # la mitad que mira a la cámara (−y)
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr, z, rr))
    for i, (px, py, pz, rr) in enumerate(pts):
        if i % 3 == 0: sphere(0.011, G["luz"], px, py, pz, seg=12, ring=8)
        elif i % 11 == 1: sphere(0.035 + random.random() * 0.012, random.choice([G["rojo"], G["rojo"], G["oro"], G["plata"]]), px, py - 0.01, pz - 0.03, seg=24, ring=16)
        elif i % 29 == 4: helmet(px, py - 0.02, pz - 0.03, random.uniform(-0.6, 0.6), 0.032)
    # estrella
    st = bpy.data.meshes.new("estrella"); bm = bmesh.new(); vs = []
    for k in range(10):
        a = math.pi / 2 + k * math.pi / 5; r = 0.11 if k % 2 == 0 else 0.045
        vs.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    bm.faces.new(vs); bm.to_mesh(st); bm.free()
    o = bpy.data.objects.new("estrella", st); bpy.context.collection.objects.link(o); o.location = (x, y - 0.02, H + 0.06)
    o.modifiers.new("s", "SOLIDIFY").thickness = 0.02; o.data.materials.append(G["estrella"])

arbol(-0.98, -0.42, 1.95, 0.52)

# ------------------------------------------------------------------ guirnalda con luces en lo alto de la pared
def guirnalda(x0, x1, z, sag, n=60):
    cu = bpy.data.curves.new("guirnalda", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.055; cu.bevel_resolution = 3
    sp = cu.splines.new("POLY"); sp.points.add(n)
    P = []
    for i in range(n + 1):
        u = i / n; X = x0 + (x1 - x0) * u; Z = z - sag * 4 * u * (1 - u); P.append((X, Z)); sp.points[i].co = (X, -0.08, Z, 1)
    o = bpy.data.objects.new("guirnalda", cu); bpy.context.collection.objects.link(o); o.data.materials.append(G["pino"])
    for i, (X, Z) in enumerate(P):
        if i % 2 == 0: sphere(0.012, G["luz"], X + random.uniform(-0.02, 0.02), -0.13, Z + random.uniform(-0.04, 0.03), seg=12, ring=8)
        if i % 9 == 4: sphere(0.03, random.choice([G["rojo"], G["oro"]]), X, -0.12, Z - 0.06, seg=20, ring=12)
for (a, b) in ((-1.6, -0.35), (-0.35, 0.9), (0.9, 2.0)):
    guirnalda(a, b, 2.32, 0.22)

for k in range(13):                                    # hilos de luces que cuelgan de la guirnalda
    X = -1.05 + k * 0.18 + random.uniform(-0.03, 0.03); L = random.uniform(0.35, 0.9)
    for j in range(int(L / 0.09)):
        sphere(0.009, G["luz"], X + random.uniform(-0.01, 0.01), -0.05, 2.2 - j * 0.09 - random.uniform(0, 0.03), seg=10, ring=6)
light("SPOT", "suelo_izq", (-1.3, -0.35, 0.05), (-1.0, 0, 1.4), (1.0, 0.55, 0.25), 30.0, size=0.1, spot=(math.radians(80), 0.9))
light("SPOT", "suelo_der", (1.35, -0.35, 0.05), (1.0, 0, 1.4), (1.0, 0.55, 0.25), 30.0, size=0.1, spot=(math.radians(80), 0.9))

# ------------------------------------------------------------------ regalos a la derecha, con el casco con gorro de Papá Noel
def regalo(x, y, z, s, papel, lazo, rz=0.0):
    g = group(x, y, z, rz)
    box(s[0], s[1], s[2], papel, 0, 0, s[2] / 2, g, bevel=0.004)
    box(s[0] + 0.004, 0.05, s[2] + 0.004, lazo, 0, 0, s[2] / 2, g)
    box(0.05, s[1] + 0.004, s[2] + 0.004, lazo, 0, 0, s[2] / 2, g)
    for k in (-1, 1):
        t = torus(0.045, 0.014, lazo, k * 0.04, 0, s[2] + 0.03, rot=(math.pi / 2, k * 0.5, 0), parent=g); t.scale = (1, 0.7, 1)
    return g
regalo(0.86, -0.3, 0.0, (0.42, 0.36, 0.3), G["papel_rojo"], G["lazo_oro"], 0.15)
regalo(0.82, -0.32, 0.3, (0.3, 0.28, 0.24), G["blanco"], G["lazo_rojo"], -0.2)
regalo(1.22, -0.42, 0.0, (0.3, 0.3, 0.22), G["papel_verde"], G["lazo_oro"], 0.4)
regalo(0.55, -0.55, 0.0, (0.2, 0.2, 0.16), G["papel_oro"], G["lazo_rojo"], -0.35)
# el casco, con gorro de Papá Noel, encima de los regalos
hz = 0.54 + 0.004
helmet(0.82, -0.33, hz, -0.35, 0.1)
cyl(0.085, 0.24, G["rojo"], 0.82, -0.31, hz + 0.17, rot=(0.25, 0, -0.2), verts=48, r2=0.012)
torus(0.083, 0.024, G["piel"], 0.82, -0.33, hz + 0.075, rot=(0.12, 0, 0))
sphere(0.032, G["piel"], 0.8, -0.27, hz + 0.29, seg=24, ring=16)
# camión de bomberos de juguete con su corona
toy_truck(-0.42, -0.62, 0.0, 0.45, 0.5, True)
cr = torus(0.07, 0.022, G["pino"], -0.42 + 0.26 * math.cos(-0.45) * 0, -0.62 - 0.0, 0.0, rot=(math.pi / 2, 0, 0))
cr.location = (-0.42 + 0.5 * 0.52 * math.cos(0.45), -0.62 - 0.5 * 0.52 * math.sin(0.45) - 0.01, 0.5 * 0.33); cr.rotation_euler = (math.pi / 2, 0, -0.45)
extinguisher(1.32, -0.25, 0.0, 0.42)
regalo(1.32, -0.25, 0.42 * 0.99, (0.001, 0.001, 0.001), G["lazo_rojo"], G["lazo_rojo"])

# ------------------------------------------------------------------ luz: cálida y suave desde delante a la izquierda, el resto lo dan las luces
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True
wd.node_tree.nodes["Background"].inputs["Color"].default_value = (0.012, 0.012, 0.016, 1)
light("AREA", "llave", (-1.6, -2.6, 2.2), (0, 0, 0.9), (1.0, 0.82, 0.62), float(os.environ.get("LLAVE", "55")), size=1.8)
light("AREA", "relleno", (1.8, -2.2, 1.2), (0, 0, 0.8), (0.8, 0.85, 1.0), float(os.environ.get("RELLENO", "8")), size=1.2)
light("POINT", "arbol", (-0.95, -0.9, 1.1), (0, 0, 1), (1.0, 0.7, 0.4), 18.0, size=0.4)

# ------------------------------------------------------------------ cámara de la foto, con desenfoque de fondo
cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -1.8, 0.83); cam.rotation_euler = (math.pi / 2, 0, 0)
fpx = 857.0 * RW / 1080.0
cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36.0; cd.lens = fpx * 36.0 / RW
cd.shift_y = 77.0 * RW / 1080.0 / max(RW, RH)
cd.dof.use_dof = True; cd.dof.focus_distance = 1.34; cd.dof.aperture_fstop = float(os.environ.get("FSTOP", "0.3")); cd.dof.aperture_blades = 7

sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
sc.render.filepath = OUT + ".exr"
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(OUT + ".exr")
px = np.array(im.pixels[:], dtype=np.float32).reshape(RH, RW, 4)[::-1, :, :3]
np.save(OUT + ".npy", px.astype(np.float16)); os.remove(OUT + ".exr")
print("ok", OUT, px.mean(axis=(0, 1)), px.max())
