// El mapeo tonal AgX de engine/revelado.py, la misma fórmula, por bloques y con instrucciones vectoriales (≈ 20 veces más rápido que con numpy).
#include <math.h>
void agx(const float *x, long n, float gana, const float *I, const float *O, float contraste, float sat, float *y) {
    enum { B = 1024 }; float c[3][B], v[3][B], l[B];
    for (long a = 0; a < n; a += B) {
        const int m = n - a < B ? (int)(n - a) : B; const float *p = x + a * 3; float *q = y + a * 3;
        for (int i = 0; i < m; i++) { c[0][i] = fmaxf(p[i * 3] * gana, 1e-10f); c[1][i] = fmaxf(p[i * 3 + 1] * gana, 1e-10f); c[2][i] = fmaxf(p[i * 3 + 2] * gana, 1e-10f); }
        for (int k = 0; k < 3; k++) {
            const float *M = I + k * 3;
            for (int i = 0; i < m; i++) { float t = (log2f(M[0] * c[0][i] + M[1] * c[1][i] + M[2] * c[2][i]) + 12.47393f) / 16.5f; t = t < 0 ? 0 : t > 1 ? 1 : t; float w = t * t, u = w * w; t = 15.5f * u * w - 40.14f * u * t + 31.96f * u - 6.868f * w * t + .4298f * w + .1191f * t - .00232f; v[k][i] = t > 1e-9f ? t : 1e-9f; }
            for (int i = 0; i < m; i++) v[k][i] = powf(v[k][i], contraste);
        }
        for (int i = 0; i < m; i++) l[i] = .2126f * v[0][i] + .7152f * v[1][i] + .0722f * v[2][i];
        for (int k = 0; k < 3; k++) for (int i = 0; i < m; i++) v[k][i] = l[i] + sat * (v[k][i] - l[i]);
        for (int k = 0; k < 3; k++) { const float *M = O + k * 3; for (int i = 0; i < m; i++) { float t = M[0] * v[0][i] + M[1] * v[1][i] + M[2] * v[2][i]; q[i * 3 + k] = t < 0 ? 0 : t > 1 ? 1 : t; } }
    }
}
// el mayor de los tres canales (numpy tarda mucho con .max(-1)); si abs = 1, de |x|
void mayor(const float *x, long n, int abs, float *y) {
    if (abs) for (long i = 0; i < n; i++) { float a = fabsf(x[i * 3]), b = fabsf(x[i * 3 + 1]), c = fabsf(x[i * 3 + 2]); a = a > b ? a : b; y[i] = a > c ? a : c; }
    else for (long i = 0; i < n; i++) { float a = x[i * 3], b = x[i * 3 + 1], c = x[i * 3 + 2]; a = a > b ? a : b; y[i] = a > c ? a : c; }
}
