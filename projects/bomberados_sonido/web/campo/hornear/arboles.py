# empaqueta lo de arboles.c en web/campo/arboles.webp: color ya iluminado (radiancia ÷ π × 6, en sRGB), sin halo en los bordes, y alfa
import numpy as np, cv2, sys, os
from scipy import ndimage as nd
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); a = np.fromfile(sys.argv[1], np.float32).reshape(8 * 224, 9 * 224, 4)
for f in range(8):
    for c in range(9):
        q = a[f * 224:(f + 1) * 224, c * 224:(c + 1) * 224]; m = q[..., 3] > .15
        i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); w = cv2.GaussianBlur(q[i[0], i[1], :3], (0, 0), 2); q[..., :3] = np.where(m[..., None], q[..., :3], w)
c = np.clip(a[..., :3] / np.pi * 6 / 4.4, 0, 1); s = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); im = np.dstack([s[..., ::-1], a[..., 3]]); im = (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8); im = np.pad(im, ((0, 2048 - im.shape[0]), (0, 2048 - im.shape[1]), (0, 0)))
cv2.imwrite(O + '/arboles.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86])
if len(sys.argv) > 2: al = im[..., 3:] / 255; cv2.imwrite(sys.argv[2], (im[..., :3] * al + np.array([150, 190, 205]) * (1 - al)).astype(np.uint8))
