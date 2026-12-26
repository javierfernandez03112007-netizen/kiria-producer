// Luces y ruido que comparten todos los sombreadores de la carretera. Unidades de verdad: candelas, lux y cd/m² (así el brillo de cada cosa sale solo:
// el asfalto mojado casi no devuelve luz, la pintura ≈ 15 veces más y un captafaros te mira a los ojos).
export const COMUN = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
uniform float uLargas; uniform float uNiebla; uniform vec3 uOjo;
float hash1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hash3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash1(i), hash1(i + vec2(1, 0)), f.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return ruido(p) * .5 + ruido(p * 2.03 + 7.) * .27 + ruido(p * 4.1 + 3.) * .15 + ruido(p * 8.3) * .08; }
const float FX = 0.66, FY = -2.15, FZ = 0.66;          // los faros en el coche (m): a los lados, por delante de los ojos y bajos
// intensidad (cd) de un faro hacia la dirección d (normalizada, espacio del coche: −Y delante, +X izquierda)
float candelas(vec3 d){
  float a = degrees(atan(d.x, -d.y)), b = degrees(asin(clamp(d.z, -1., 1.)));
  if (d.y > -0.02) return 0.; float lado = smoothstep(.02, .45, -d.y);                          // de lado se apaga poco a poco (si no, la barandilla parece cortada)
  float corte = smoothstep(.9, -.5, b - clamp(-a, 0., 9.) * .17);                               // cruce: corte arriba, sube un poco a la derecha
  float cruce = corte * (11000. * exp(-pow((a + 1.5) / 15., 2.) - pow((b + 1.6) / 2.4, 2.)) + 3000. * exp(-pow(a / 27., 2.) - pow((b + 5.) / 6., 2.)));
  float larga = 30000. * exp(-pow(a / 7.5, 2.) - pow((b - .6) / 3.2, 2.)) + 9500. * exp(-pow(a / 19., 2.) - pow((b - 3.) / 7.5, 2.)) + 3200. * exp(-pow(a / 38., 2.) - pow((b - 7.) / 15., 2.));
  return cruce + larga * uLargas + 60. * exp(-pow(a / 60., 2.) - pow(b / 30., 2.)) * lado;
}
// luz (lux) que llega a p de cada faro, perpendicular al rayo; dir = hacia el faro
float faro(vec3 p, float lado, out vec3 dir){ vec3 v = vec3(lado * FX, FY, FZ) - p; float r2 = dot(v, v); dir = v / sqrt(r2); return candelas(-dir) / max(r2, .25) * exp(-uNiebla * sqrt(r2)); }
float luxTotal(vec3 p){ vec3 d; return faro(p, 1., d) + faro(p, -1., d); }
// luz recibida por una superficie con normal n; «ret» = parte que devuelve aunque el rayo venga rasante (hierba, piedra, grano del asfalto)
float lambert(vec3 p, vec3 n, float ret){ vec3 a, b; float ea = faro(p, 1., a), eb = faro(p, -1., b); return ea * (max(dot(n, a), 0.) * (1. - ret) + ret) + eb * (max(dot(n, b), 0.) * (1. - ret) + ret); }
vec3 bruma(vec3 col, vec3 p, float extra){ float r = length(p - uOjo); return col * exp(-uNiebla * r) * extra; }
const vec3 FARO = vec3(1.0, .955, .86), CIELO = vec3(.0052, .0068, .0098);
`;
// el trazado: cada cosa vive en (s = metros de carretera, u = a la izquierda del eje, z) y se dobla con la curva
export const RUTA = /* glsl */`
uniform highp sampler2D uRuta; uniform float uS0; uniform float uEsp;
vec3 punto(float s){ float x = clamp(s - uS0, 0., 330.); int i = int(floor(x)); return mix(texelFetch(uRuta, ivec2(i, 0), 0).xyz, texelFetch(uRuta, ivec2(i + 1, 0), 0).xyz, x - float(i)); }
vec3 aCoche(float s, float u, float z){ vec3 r = punto(s); return vec3(r.xy + vec2(cos(r.z), sin(r.z)) * u, z * uEsp); }
float altura(float u, float s){
  float n = (ruido(vec2(s * .11, u * .23)) - .5) * 1.5 + (ruido(vec2(s * .43, u * .7)) - .5) * .5;
  if (u > 4.05) { float d = u - 4.05; float cuneta = -.34 * smoothstep(0., .55, d) * smoothstep(1.5, .75, d); float t = max(d - 1.05, 0.); return cuneta + t * (1.05 - .35 * smoothstep(3., 9., t)) + n * smoothstep(.4, 3., t); }
  if (u < -4.9) { float d = -4.9 - u; return -d * .62 + n * smoothstep(.4, 4., d) - .05 * smoothstep(0., .5, d); }
  return 0.;
}
`;
// ------------------------------------------------------------------ capítulo 2 (con la A): el túnel. Solo con window.TUNEL; sin él, ningún sombreador cambia
export const TUNEL = /* glsl */`
#define TUNEL 1
uniform highp sampler2D uLuces; uniform vec2 uTun; uniform float uCar, uPil;        // uLuces: para cada metro, las dos lámparas de al lado (s, cuánto luce, s, cuánto luce) · uTun: la boca y el final · uCar: dónde está el coche · uPil: cuánto lucen los pilotos (mirando hacia atrás)
const vec3 SODIO = vec3(1., .50, .165); const float UL = -4.72, ZL = 2.95;
float una(vec2 l, vec3 q, vec3 n, float ret){ if (l.y <= 0.) return 0.; float ds = l.x - q.x; vec3 v = vec3(sign(ds) * max(abs(ds) - 1.45, 0.), UL + .16 - q.y, ZL - .05 - q.z); float r2 = dot(v, v) + .03; vec3 d = v / sqrt(r2); float em = .22 + .78 * max(dot(-d, vec3(0., .80, -.60)), 0.); return l.y * em * (max(dot(n, d), 0.) * (1. - ret) + ret) / r2; }
vec4 deS(float s){ return texelFetch(uLuces, ivec2(clamp(int(floor(s)), 0, 2047), 0), 0); }
// lux de las lámparas en un punto del camino q = (s, u, z) con normal n (en los mismos ejes), y lo que rebota de las paredes
float lamparas(vec3 q, vec3 n, float ret){ vec4 l = deS(q.x); return 560. * (una(l.xy, q, n, ret) + una(l.zw, q, n, ret)) + 4.2 * (l.y * exp(-pow((l.x - q.x) / 8.5, 2.)) + l.w * exp(-pow((l.z - q.x) / 8.5, 2.))) * step(uTun.x, q.x); }
// los pilotos traseros, en rojo, sobre lo que queda detrás
float pilotos(vec3 p, vec3 n){ float e = 0.; for (int i = -1; i < 2; i += 2) { vec3 v = vec3(float(i) * .68, 2.36, .84) - p; float r2 = dot(v, v) + .1; vec3 d = v / sqrt(r2); e += max(-d.y, 0.) * (max(dot(n, d), 0.) * .85 + .15) / r2; } return e * 190. * uPil; }
`;
