// Lleva la rejilla de píxeles de un fotograma a otro instante (malla con memoria de profundidad) y devuelve, para cada píxel de destino, de qué punto del origen viene.
// gcc -O3 -march=native -ffast-math -shared -fPIC -o intermedios.so intermedios.c -lm
#include <math.h>
#include <string.h>
#include <stdint.h>
static inline float mn3(float a, float b, float c) { float m = a < b ? a : b; return m < c ? m : c; }
static inline float mx3(float a, float b, float c) { float m = a > b ? a : b; return m > c ? m : c; }
// dx,dy: desplazamiento de cada píxel; z: distancia a la cámara (menos de 9000); salida: bx,by punto de origen; ok: 1 = bien, 0 = estirado (hueco que se ha tapado); zb: distancia
void lleva(const float *dx, const float *dy, const float *z, int w, int h, float maxlado, float *bx, float *by, float *zb, uint8_t *ok) {
    long n = (long)w * h; for (long i = 0; i < n; i++) { zb[i] = 1e9f; bx[i] = i % w; by[i] = i / w; ok[i] = 0; }
    for (int y = 0; y < h - 1; y++) for (int x = 0; x < w - 1; x++) {
        long i0 = (long)y * w + x; long I[4] = {i0, i0 + 1, i0 + w, i0 + w + 1}; float U[4] = {x, x + 1, x, x + 1}, V[4] = {y, y, y + 1, y + 1}, X[4], Y[4];
        for (int k = 0; k < 4; k++) { X[k] = U[k] + dx[I[k]]; Y[k] = V[k] + dy[I[k]]; }
        for (int t = 0; t < 2; t++) {
            int a = t ? 1 : 0, b = t ? 3 : 1, c = 2; float xa = X[a], ya = Y[a], xb = X[b], yb = Y[b], xc = X[c], yc = Y[c];
            float x0 = mn3(xa, xb, xc), x1 = mx3(xa, xb, xc), y0 = mn3(ya, yb, yc), y1 = mx3(ya, yb, yc); if (x1 < 0 || y1 < 0 || x0 > w - 1 || y0 > h - 1) continue;
            float D = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya); int roto = (x1 - x0 > maxlado || y1 - y0 > maxlado || D <= 1e-6f); if (fabsf(D) < 1e-6f || x1 - x0 > 80 || y1 - y0 > 80) continue;
            float s = 1.f / D, pen = roto ? 1e4f : 0.f; int ix0 = (int)ceilf(x0 - 1e-3f), ix1 = (int)floorf(x1 + 1e-3f), iy0 = (int)ceilf(y0 - 1e-3f), iy1 = (int)floorf(y1 + 1e-3f);
            if (ix0 < 0) ix0 = 0; if (iy0 < 0) iy0 = 0; if (ix1 > w - 1) ix1 = w - 1; if (iy1 > h - 1) iy1 = h - 1;
            for (int py = iy0; py <= iy1; py++) for (int px = ix0; px <= ix1; px++) {
                float qx = px - xa, qy = py - ya, l1 = (qx * (yc - ya) - (xc - xa) * qy) * s, l2 = ((xb - xa) * qy - qx * (yb - ya)) * s, l0 = 1.f - l1 - l2; if (l0 < -2e-3f || l1 < -2e-3f || l2 < -2e-3f) continue;
                float zz = l0 * z[I[a]] + l1 * z[I[b]] + l2 * z[I[c]] + pen; long o = (long)py * w + px;
                if (zz < zb[o]) { zb[o] = zz; bx[o] = l0 * U[a] + l1 * U[b] + l2 * U[c]; by[o] = l0 * V[a] + l1 * V[b] + l2 * V[c]; ok[o] = !roto; }
            }
        }
    }
    for (long i = 0; i < n; i++) if (zb[i] > 9000.f) zb[i] = zb[i] > 1e8f ? 9e3f : zb[i] - 1e4f;
}
// muestreo cúbico (Catmull-Rom) de nc canales entrelazados en los puntos bx,by
void toma(const float *src, int w, int h, int nc, const float *bx, const float *by, float *dst) {
    for (long i = 0; i < (long)w * h; i++) {
        float x = bx[i], y = by[i]; if (x < 0) x = 0; if (y < 0) y = 0; if (x > w - 1) x = w - 1; if (y > h - 1) y = h - 1; int ix = (int)x, iy = (int)y; float fx = x - ix, fy = y - iy;
        float cx[4] = {-.5f * fx + fx * fx - .5f * fx * fx * fx, 1 - 2.5f * fx * fx + 1.5f * fx * fx * fx, .5f * fx + 2 * fx * fx - 1.5f * fx * fx * fx, -.5f * fx * fx + .5f * fx * fx * fx}, cy[4] = {-.5f * fy + fy * fy - .5f * fy * fy * fy, 1 - 2.5f * fy * fy + 1.5f * fy * fy * fy, .5f * fy + 2 * fy * fy - 1.5f * fy * fy * fy, -.5f * fy * fy + .5f * fy * fy * fy};
        float r[4] = {0, 0, 0, 0}, lo[4] = {1e9f, 1e9f, 1e9f, 1e9f}, hi[4] = {-1e9f, -1e9f, -1e9f, -1e9f};
        for (int j = 0; j < 4; j++) { int yy = iy + j - 1; yy = yy < 0 ? 0 : yy > h - 1 ? h - 1 : yy; for (int k = 0; k < 4; k++) { int xx = ix + k - 1; xx = xx < 0 ? 0 : xx > w - 1 ? w - 1 : xx; const float *p = src + ((long)yy * w + xx) * nc; float c = cx[k] * cy[j]; for (int q = 0; q < nc; q++) { r[q] += c * p[q]; if (j > 0 && j < 3 && k > 0 && k < 3) { if (p[q] < lo[q]) lo[q] = p[q]; if (p[q] > hi[q]) hi[q] = p[q]; } } } }
        for (int q = 0; q < nc; q++) { float m = .35f * (hi[q] - lo[q]), v = r[q]; dst[i * nc + q] = v < lo[q] - m ? lo[q] - m : v > hi[q] + m ? hi[q] + m : v; }
    }
}
// cada píxel toma el movimiento de lo más cercano que tenga alrededor (radio r): los bordes de pelo y las orillas desenfocadas siguen al objeto de delante
void delante(const float *z, const float *v, int w, int h, int nc, int r, float *zo, float *vo) {
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
        long m = (long)y * w + x; float mz = z[m];
        for (int j = -r; j <= r; j++) { int yy = y + j; if (yy < 0 || yy >= h) continue; for (int i = -r; i <= r; i++) { int xx = x + i; if (xx < 0 || xx >= w || i * i + j * j > r * r + 1) continue; long k = (long)yy * w + xx; if (z[k] < mz) { mz = z[k]; m = k; } } }
        long o = (long)y * w + x; zo[o] = mz; for (int c = 0; c < nc; c++) vo[(long)c * w * h + o] = v[(long)c * w * h + m];
    }
}
