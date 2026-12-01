# Recorte de la persona con ISNet / U2Net-human (modelos de rembg, onnxruntime, CPU).
import numpy as np, onnxruntime as ort, cv2

_S = {}
def _sess(name):
    if name not in _S:
        o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.inter_op_num_threads = 1
        _S[name] = ort.InferenceSession(f"/root/.u2net/{name}.onnx", o, providers=["CPUExecutionProvider"])
    return _S[name]

def alpha(img_rgb, model="isnet-general-use"):
    """img_rgb: uint8 HxWx3 → alfa float32 HxW en [0,1]."""
    h, w = img_rgb.shape[:2]
    if model.startswith("isnet"):
        size, mean, std = 1024, (0.5, 0.5, 0.5), (1.0, 1.0, 1.0)
    else:
        size, mean, std = 320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
    x = cv2.resize(img_rgb, (size, size), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    x = x / np.max(x)
    x = (x - np.array(mean, np.float32)) / np.array(std, np.float32)
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    s = _sess(model)
    y = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]
    y = (y - y.min()) / max(1e-6, (y.max() - y.min()))
    return cv2.resize(y.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)

def refine(img_rgb, a, r=8, eps=1e-4):
    """Afina el borde del alfa con un filtro guiado por la imagen (pelo, dedos)."""
    g = img_rgb.astype(np.float32) / 255.0
    return np.clip(cv2.ximgproc.guidedFilter(g, a.astype(np.float32), r, eps), 0, 1)
