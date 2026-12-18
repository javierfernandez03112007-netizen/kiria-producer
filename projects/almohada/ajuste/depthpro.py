"""Profundidad métrica y campo de visión con Depth Pro (ONNX) de la foto limpia."""
import sys, time
import numpy as np
import onnxruntime as ort
from PIL import Image
mod, img, sal = sys.argv[1:4]
so = ort.SessionOptions(); so.intra_op_num_threads = 4
s = ort.InferenceSession(mod, so, providers=['CPUExecutionProvider'])
print([(i.name, i.shape, i.type) for i in s.get_inputs()], [(o.name, o.shape) for o in s.get_outputs()])
im = Image.open(img).convert('RGB'); W, H = im.size
x = np.asarray(im.resize((1536, 1536), Image.BICUBIC)).astype(np.float32) / 255.0
x = (x - 0.5) / 0.5
x = x.transpose(2, 0, 1)[None]
t0 = time.time()
out = s.run(None, {s.get_inputs()[0].name: x})
print('tiempo', round(time.time() - t0, 1), 's')
for o, v in zip(s.get_outputs(), out):
    print(o.name, v.shape, float(np.min(v)), float(np.max(v)))
np.savez(sal, *out)
