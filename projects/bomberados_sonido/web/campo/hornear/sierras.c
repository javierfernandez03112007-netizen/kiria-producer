// LAS SIERRAS: tres filas de montes (el páramo de enfrente, una sierra baja, una alta) vistas desde el bombero, ±34°; relieve con cresterías y vaguadas, sol y sombra propia, matorral, roca y tierra. gcc -O3 -ffast-math sierras.c -lm; ./a.out salida.f32
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static float fr(float x) { return x - floorf(x); } static unsigned hs(int x, int y) { unsigned h = x * 374761393u + y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); } static float h2(int x, int y) { return (hs(x, y) & 0xffffff) / 16777216.0f; }
static float n2(float x, float y) { int i = floorf(x), j = floorf(y); float f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); float a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
static float fb(float x, float y, int o) { float s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * n2(x, y); float t = x * 1.6f + y * 1.2f; y = y * 1.6f - x * 1.2f + 3.7f; x = t; a *= .5f; } return s; }
static float ri(float x, float y, int o) { float s = 0, a = .5f, p = 1; for (int i = 0; i < o; i++) { float n = 1 - fabsf(2 * n2(x, y) - 1); n *= n; s += a * n * p; p = fminf(1, n * 1.6f); float t = x * 1.6f + y * 1.2f; y = y * 1.6f - x * 1.2f + 9.1f; x = t; a *= .52f; } return s; }
static float sm(float a, float b, float x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
static const float RR[3] = { 6400, 9200, 13600 }, Y0[3] = { -46, -60, -90 }, Y1[3] = { 84, 380, 830 };
static int OC = 9;
static float alt(int k, float x, float z) { float r = sqrtf(x * x + z * z), a = atan2f(z, x);
  if (k == 0) { float b = RR[0] + 1500 * (fb(a * 7 + 3, 1.5f, 3) - .5f) - 500 * ri(a * 26, r / 2600, 3), u = (r - b) / 420, t = 26 + 34 * fb(a * 5 + 9, 4.4f, 3) * sm(.25f, .55f, fb(a * 9 + 20, 7.7f, 2)); float s = sm(0, 1, u); return -40 + (t + 40) * s + (1 - s) * s * 55 * (ri(x / 260, z / 260, OC - 3) - .45f) + 3 * fb(x / 60, z / 60, 3); }
  if (k == 1) { float e = sm(-1500, 500, r - RR[1]) * sm(2600, 700, r - RR[1]), f = .35f + .65f * sm(.25f, .7f, fb(a * 5.2f + 31, 2.2f, 3)); return -40 + 360 * e * f * (.50f + .62f * ri(x / 1500 + .35f * fb(z / 700, x / 700, 3), z / 1500, OC)); }
  float e = sm(-2300, 700, r - RR[2]) * sm(3400, 900, r - RR[2]), f = .30f + .70f * sm(.22f, .68f, fb(a * 4.1f + 57, 8.2f, 3)); return -40 + 850 * e * f * (.52f + .60f * ri(x / 2500 + .4f * fb(z / 1100 + 5, x / 1100, 3), z / 2500 + 3, OC)); }
int main(int ac, char **av) { const int W = 4096, H = 340, SS = 2; float *o = calloc(3 * W * H * 4, 4); const float SX = -.496f, SY = .327f, SZ = .804f, OY = 60;
  for (int k = 0; k < 3; k++) { float d0 = RR[k] - (k == 0 ? 900 : k == 1 ? 1500 : 2300), d1 = RR[k] + (k == 0 ? 1500 : k == 1 ? 1100 : 1500), st = k == 0 ? 5 : k == 1 ? 9 : 14;
    #pragma omp parallel for schedule(dynamic, 16) num_threads(2)
    for (int i = 0; i < W * SS; i++) { float az = ((i + .5f) / (W * SS) * 2 - 1) * .593412f, ca = cosf(az), sa = sinf(az); int top = H * SS;                       // de abajo arriba
      for (float d = d0; d < d1 && top > 0; d += st) { float x = d * ca, z = d * sa, y = alt(k, x, z), yp = OY + (y - OY) * RR[k] / d; int f = (Y1[k] - yp) / (Y1[k] - Y0[k]) * H * SS; if (f < 0) f = 0; if (f >= top) continue;
        float e = k == 0 ? 6 : k == 1 ? 12 : 18, nx = alt(k, x - e, z) - alt(k, x + e, z), nz = alt(k, x, z - e) - alt(k, x, z + e), ny = 2 * e, l = sqrtf(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l; float s = nx * SX + ny * SY + nz * SZ, so = 1; if (s < 0) s = 0; for (float q = 30; q < 2200; q *= 1.8f) { float hh = alt(k, x + SX * q, z + SZ * q) - (y + SY * q); so = fminf(so, 1 - sm(-4, 10, hh)); }
        float m = fb(x / 210, z / 210, 5), m2 = fb(x / 45 + 9, z / 45, 4), pen = 1 - ny, veg = sm(.33f, .62f, m + .25f * (m2 - .5f) - .55f * pen + (k == 0 ? .10f : .06f)), ro = sm(.20f, .42f, pen + .5f * (m2 - .5f)) * (k ? 1 : .5f); float c[3] = { .175f, .150f, .095f }, v[3] = { .062f, .076f, .040f }, r[3] = { .20f, .185f, .165f }; if (k == 0) { c[0] = .30f; c[1] = .24f; c[2] = .15f; }
        if (k == 0) { float b = sm(.35f, .65f, fr(y / 17 + m)); r[0] = .38f + .1f * b; r[1] = .31f + .1f * b; r[2] = .22f + .08f * b; } float amb = .55f + .45f * ny; for (int g = 0; g < 3; g++) c[g] = c[g] * (.8f + .5f * m2); 
        for (int g = 0; g < 3; g++) { float q = c[g] + (r[g] - c[g]) * ro; q = q + (v[g] * (.6f + .8f * m2) - q) * veg; c[g] = q * (((float[]){ 12.4f, 10.0f, 7.1f })[g] * s * so + ((float[]){ .95f, 1.18f, 1.60f })[g] * amb) / 3.14159f; }
        for (int j = f; j < top; j++) { float *p = o + ((k * H + j / SS) * W + i / SS) * 4; 
          p[0] += c[0]; p[1] += c[1]; p[2] += c[2]; p[3] += 1; } top = f; } } }
  for (int i = 0; i < 3 * W * H; i++) if (o[i * 4 + 3] > 0) { for (int g = 0; g < 3; g++) o[i * 4 + g] /= o[i * 4 + 3]; o[i * 4 + 3] /= SS * SS; }
  FILE *f = fopen(av[1], "wb"); fwrite(o, 4, 3 * W * H * 4, f); fclose(f); return 0; }
