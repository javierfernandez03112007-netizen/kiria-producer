# Fondo claro de estudio para la foto del sorteo: ciclorama blanquecino (sin llegar a blanco) y cosas de bombero alrededor
# (extintor, casco, manguera enrollada con su racor, camión de bomberos de juguete, botas y un hacha apoyada en la pared),
# dejando el centro libre para la persona y los rótulos. Misma cámara que la foto (agachado a 1,34 m, pared a 1,8 m).
#   /root/bpyenv/bin/python claro_blender.py <salida_sin_extension> [muestras] [ancho] [alto]   → .npy lineal (RGB)
import bpy, bmesh, math, os, sys, random
import numpy as np
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 96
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

_src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "estudio_blender.py"), encoding="utf-8").read().split("\n")
def _trozo(a, b):
    i = next(k for k, l in enumerate(_src) if l.startswith(a)); j = next(k for k, l in enumerate(_src) if l.startswith(b) and k > i)
    return "\n".join(_src[i:j])
exec(_trozo("# ------------------------------------------------------------------ materiales", "# pared, suelo y zócalo"))
exec(_trozo("def shelf(", "# ------------------------------------------------------------------ el decorado"))
exec(_trozo("def light(", "if on(\"base\"):"))
random.seed(7)

# ------------------------------------------------------------------ habitación: pared blanquecina, rodapié blanco y suelo de madera clara
def tarima():
    W_, H_ = 2048, 1024
    im = Image.new("RGB", (W_, H_)); d = ImageDraw.Draw(im); pw = H_ // 8
    for r in range(8):
        x = -random.randint(0, 600)
        while x < W_:
            L = random.randint(500, 1100); base = random.choice([(196, 160, 118), (204, 168, 126), (188, 152, 110), (210, 176, 134)])
            d.rectangle([x, r * pw, x + L, (r + 1) * pw], fill=base)
            for _ in range(36):
                y = random.uniform(r * pw, (r + 1) * pw); k = random.uniform(0.88, 0.97)
                d.line([(x, y), (x + L, y + random.uniform(-3, 3))], fill=tuple(int(c * k) for c in base), width=1)
            d.line([(x, r * pw), (x, (r + 1) * pw)], fill=(150, 116, 82), width=2)
            x += L
        d.line([(0, r * pw), (W_, r * pw)], fill=(150, 116, 82), width=2)
    p = os.path.join(TEX, "tarima.png"); im.save(p); return p

def tex_mat(name, img, scale, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b_ = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*scale, 1)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(img); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    nt.links.new(t.outputs["Color"], b_.inputs["Base Color"]); b_.inputs["Roughness"].default_value = rough
    return m

pared = mat("pared", srgb2lin((228, 223, 214)), 0.9, bump=(90.0, 0.05))
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 1.75), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object
o.scale = (6, 3.5, 1); o.data.materials.append(pared)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -2, 0)); o = bpy.context.object
o.scale = (6, 4, 1); o.data.materials.append(tex_mat("tarima", tarima(), (6 / 2.4, 4 / 1.2), 0.38))
box(6, 0.016, 0.09, mat("rodapie", srgb2lin((240, 238, 232)), 0.4), 0, -0.008, 0.045, bevel=0.003)

# ------------------------------------------------------------------ piezas nuevas
G = {
    "manguera": mat("manguera", srgb2lin((178, 30, 30)), 0.55, bump=(300.0, 0.25)),
    "laton": mat("laton", srgb2lin((214, 170, 80)), 0.25, metal=1.0),
    "mango": mat("mango", srgb2lin((150, 100, 60)), 0.45),
    "hoja": mat("hoja", srgb2lin((190, 22, 26)), 0.3, coat=0.6),
    "filo": mat("filo", srgb2lin((205, 208, 212)), 0.2, metal=1.0),
    "bota": mat("bota", srgb2lin((24, 24, 26)), 0.45, coat=0.3),
    "reflex": mat("reflex", srgb2lin((222, 220, 120)), 0.3, emit=srgb2lin((60, 60, 20)), strength=0.6),
    "suela": mat("suela", srgb2lin((40, 34, 30)), 0.8),
    "casco_rojo": mat("casco_rojo", srgb2lin((196, 20, 26)), 0.22, coat=1.0),
}

def manguera(x, y, z, r_ext, vueltas, grosor):
    """manguera plana enrollada sobre el suelo, con el racor de latón asomando."""
    cu = bpy.data.curves.new("manguera", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = grosor; cu.bevel_resolution = 2
    sp = cu.splines.new("POLY"); n = int(vueltas * 64); sp.points.add(n)
    for i in range(n + 1):
        u = i / 64.0; a = u * 2 * math.pi; r = r_ext - (u / vueltas) * (r_ext - 0.06)
        sp.points[i].co = (math.cos(a) * r, math.sin(a) * r, 0, 1)
    ob = bpy.data.objects.new("manguera", cu); bpy.context.collection.objects.link(ob)
    ob.location = (x, y, z + grosor); ob.scale = (1, 1, 0.45); ob.data.materials.append(G["manguera"])
    cyl(grosor * 1.4, 0.09, G["laton"], x + r_ext + 0.04, y, z + grosor, rot=(0, math.pi / 2, 0), verts=32)
    for k in (-1, 1): cyl(grosor * 0.5, 0.05, G["laton"], x + r_ext + 0.05, y + k * grosor * 1.4, z + grosor, rot=(math.pi / 2, 0, 0), verts=16)

def hacha(x, y, L, inclin):
    """hacha de bombero apoyada en la pared."""
    g = group(x, y, 0, 0)
    h = cyl(0.018, L, G["mango"], 0, 0, L / 2, verts=24, parent=g)
    box(0.2, 0.03, 0.09, G["hoja"], -0.07, 0, L - 0.06, g, bevel=0.004)
    box(0.04, 0.032, 0.11, G["filo"], -0.18, 0, L - 0.06, g)
    box(0.11, 0.028, 0.035, G["hoja"], 0.08, 0, L - 0.05, g, bevel=0.003)
    g.rotation_euler = (0, inclin, 0)
    return g

def bota(x, y, rz):
    g = group(x, y, 0, rz)
    box(0.28, 0.11, 0.05, G["suela"], 0.03, 0, 0.025, g, bevel=0.01)
    box(0.24, 0.105, 0.09, G["bota"], 0.04, 0, 0.09, g, bevel=0.03)
    cyl(0.062, 0.3, G["bota"], -0.04, 0, 0.27, verts=32, parent=g)
    for zz in (0.2, 0.3): cyl(0.064, 0.025, G["reflex"], -0.04, 0, zz, verts=32, parent=g)
    return g

# ------------------------------------------------------------------ el decorado: a los lados de la persona y cerca de la pared
# (cámara en y = −1,8: un punto a profundidad d sale en x' = 540 + 857·x/d; el suelo solo se ve entre d ≈ 1,2 y 1,8)
manguera(-0.95, -0.12, 0.0, 0.22, 4.5, 0.024)
extinguisher(-0.72, -0.2, 0.0, 0.5)
bota(-0.5, -0.4, 0.6); bota(-0.38, -0.47, 0.35)
helmet(-0.62, -0.52, 0.004, 0.6, 0.12)
toy_truck(0.74, -0.3, 0.0, math.pi + 0.55, 0.6, True)
casco2 = helmet(0.56, -0.5, 0.004, -0.8, 0.11)
for ob in casco2.children:
    if ob.data and hasattr(ob.data, "materials") and len(ob.data.materials) and ob.data.materials[0] == M["helmet"]: ob.data.materials[0] = G["casco_rojo"]
hacha(1.02, -0.05, 0.95, 0.3)
picture(-0.95, 0, 2.05, 0.3, 0.36, img_tex("cruz", 700, 820, draw_cross), M["black"])

# ------------------------------------------------------------------ luz de estudio clara y suave
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True
wd.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.55, 0.56, 1)
wd.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.12
light("AREA", "llave", (-1.8, -2.6, 2.4), (0, 0, 0.8), (1.0, 0.95, 0.9), float(os.environ.get("LLAVE", "75")), size=2.4)
light("AREA", "relleno", (1.9, -2.4, 1.8), (0, 0, 0.8), (0.95, 0.97, 1.0), float(os.environ.get("RELLENO", "38")), size=2.2)
light("AREA", "pared", (0, -1.2, 3.0), (0, 0, 1.6), (1.0, 0.98, 0.95), float(os.environ.get("PARED", "28")), size=2.5)

cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); bpy.context.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -1.8, 0.83); cam.rotation_euler = (math.pi / 2, 0, 0)
fpx = 857.0 * RW / 1080.0
cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36.0; cd.lens = fpx * 36.0 / RW
cd.shift_y = 77.0 * RW / 1080.0 / max(RW, RH)
cd.dof.use_dof = True; cd.dof.focus_distance = 1.34; cd.dof.aperture_fstop = float(os.environ.get("FSTOP", "2.8"))

sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
sc.render.filepath = OUT + ".exr"
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(OUT + ".exr")
px = np.array(im.pixels[:], dtype=np.float32).reshape(RH, RW, 4)[::-1, :, :3]
np.save(OUT + ".npy", px.astype(np.float16)); os.remove(OUT + ".exr")
print("ok", OUT, px.mean(axis=(0, 1)), px.max())
