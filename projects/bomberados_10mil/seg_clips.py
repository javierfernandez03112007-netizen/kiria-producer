# Saca los fotogramas de los 4 clips (HLG 4K → SDR, ventana 4:5 y=1000..3700, a 1296×1620) y el alfa ISNet de cada uno.
import subprocess, sys, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seg
SRC = "/home/user/kiria-producer/projects/bomberados_10mil/out/src"
OUT = "/home/user/kiria-producer/projects/bomberados_10mil/out/seg"
W, H = 1296, 1620
VF = ("crop=2160:2700:0:1000,zscale=tin=arib-std-b67:min=bt2020nc:pin=bt2020:rin=tv:t=linear:npl=203,format=gbrpf32le,"
      "zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv:w=%d:h=%d:f=lanczos,format=rgb24" % (W, H))
clips = sys.argv[1:] or ["1", "2", "3", "4"]
for c in clips:
    d = f"{OUT}/clip{c}"; os.makedirs(d, exist_ok=True)
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", f"{SRC}/clip{c}.mov", "-vf", VF, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         stdout=subprocess.PIPE)
    i = 0
    while True:
        buf = p.stdout.read(W * H * 3)
        if len(buf) < W * H * 3: break
        im = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        cv2.imwrite(f"{d}/f{i:04d}.jpg", im[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 96])
        a = seg.alpha(im, "isnet-general-use")
        cv2.imwrite(f"{d}/a{i:04d}.png", (a * 255 + 0.5).astype(np.uint8))
        i += 1
        if i % 30 == 0: print(c, i, flush=True)
    p.wait(); print("clip", c, "frames", i, flush=True)
print("FIN", flush=True)
