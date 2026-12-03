// «Cámara del móvil»: LOS PLANOS MACRO DEL SENSOR. Realista y a escala real (unidades: metros; 1 mm = 0,001).
// Tres decorados en un estudio oscuro con su propia luz (capa 7: ni la luz ni las sombras tocan la calle):
//   1. 'modulo' — el módulo de cámara de un móvil: barril con 6 lentes asféricas de verdad (lentes con cara de gaviota), filtro IR azulado,
//      soporte y el sensor (dado de silicio sobre la placa, con hilos de oro). Se despieza con s.explode y sube con s.lift.
//   2. 'una'    — el mismo dado de 48 MP (9,8 × 7,3 mm de zona activa) apoyado en la uña de un pulgar (piel con poros, pliegues y huella).
//   3. 'comp'   — el sensor «full frame» (36 × 24 mm) en su encapsulado cerámico junto al del móvil; 12 siluetas del pequeño
//      (4 × 3) lo cubren una a una (s.tile) y cotas de ingeniería «36 × 24 mm» / «9,8 × 7,3 mm» (s.labels).
// De cerca (s.bayer) la zona activa enseña el mosaico RGGB con sus microlentes (los 48 MP de verdad son «quad Bayer»: s.quad = 1).
// Reglas de imagen: sin desenfoque, sin bloom, sin brillos falsos, tono neutro. El arcoíris del sensor es difracción calculada
// (red de 1,22 µm de paso) con las luces reales del estudio.
// API:  await buildSensor(S)  ·  sensorAt(S, t, s)  ·  sensorCam(tLocal) → [px,py,pz, lx,ly,lz, fov]  ·  SENSOR_CAMS (encuadres de mundo)
//   s = { show, explode, lift, bayer, thumb, ff, tile, labels, set?, quad?, fade? } (0–1). show 0 (o sin s) lo esconde todo.
//   Con s.t definido (la historia) todo sale de s.t (segundos desde el corte al sensor) y la cámara de sensorCam(s.t).
import * as THREE from 'three';
import { T as HT_T } from './historia.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const MM = 0.001;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const ss = x => x * x * (3 - 2 * x);
const sm = (t, a, b) => ss(seg(t, a, b));
const eo = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, k) => a + (b - a) * k;
const LAYER = 7;
// dónde está cada decorado (lejos de la calle; separados para que no se vean entre ellos)
const POS = { modulo: V3(0, -50, 0), una: V3(0.4, -50, 0), comp: V3(-0.4, -50, 0) };

// ---------------------------------------------------------------- ruido (rápido, determinista)
const HT = new Float32Array(65536);
{ let s = 0x9e3779b9 >>> 0; for (let i = 0; i < 65536; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; HT[i] = s / 4294967296; } }
const h2 = (i, j) => HT[((i * 374761393 + j * 668265263) >>> 0) & 65535];
const h3 = (i, j, k) => HT[((i * 374761393 + j * 668265263 + k * 2147483647) >>> 0) & 65535];
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let k = 0; k < o; k++) { s += a * vn(x * f + k * 17.3, y * f - k * 9.1); f *= 2.03; a *= 0.5; } return s; }
// red de Voronoi: distancia al borde de celda (F2 − F1) en coordenadas de celdas
function vor(x, y) { const i = Math.floor(x), j = Math.floor(y); let f1 = 9, f2 = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = i + a, cj = j + b, px = ci + h2(ci, cj) * 0.9 + 0.05, py = cj + h3(ci, cj, 7) * 0.9 + 0.05, d = Math.hypot(x - px, y - py);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  return f2 - f1; }

// ---------------------------------------------------------------- texturas de lienzo
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texOf(c, color = true, flip = true) { const t = new THREE.CanvasTexture(c); t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flip;
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
// textura de datos a partir de un búfer RGBA (Uint8ClampedArray) de w × h (fila 0 = v 0)
function texData(px, w, h, color, wrapV = false) { const t = new THREE.DataTexture(new Uint8Array(px.buffer), w, h, THREE.RGBAFormat);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; if (wrapV) t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
// alturas (mm) → mapa de normales (espacio tangente, +v en verde). sx, sy: mm por texel
function normalFrom(H, w, h, sx, sy, k = 1, wrapY = false) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const xl = x > 0 ? x - 1 : x, xr = x < w - 1 ? x + 1 : x, sxx = typeof sx === 'number' ? sx : sx[x];
    const yd = y > 0 ? y - 1 : (wrapY ? h - 1 : y), yu = y < h - 1 ? y + 1 : (wrapY ? 0 : y);
    const dx = (H[y * w + xr] - H[y * w + xl]) / ((xr - xl) * sxx || 1) * k, dy = (H[yu * w + x] - H[yd * w + x]) / (((yu - yd + h) % h || 1) * sy) * k;
    const nx = -dx, ny = -dy, L = Math.hypot(nx, ny, 1), o = (y * w + x) * 4;
    px[o] = (nx / L * 0.5 + 0.5) * 255; px[o + 1] = (ny / L * 0.5 + 0.5) * 255; px[o + 2] = (1 / L * 0.5 + 0.5) * 255; px[o + 3] = 255;
  }
  return px;
}

// ---------------------------------------------------------------- parches de sombreado
// PCSS (sombra suave con contacto duro) para la luz principal, en vez del PCF fijo de three.js
const SH = { uShK: { value: 0.01 }, uShMaxR: { value: 0.02 }, uShMinR: { value: 0.0008 } };
const PCSS_GLSL = /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform float uShK, uShMaxR, uShMinR;
const vec2 PD[ 16 ] = vec2[ 16 ]( vec2( -0.94201624, -0.39906216 ), vec2( 0.94558609, -0.76890725 ), vec2( -0.09418410, -0.92938870 ), vec2( 0.34495938, 0.29387760 ),
  vec2( -0.91588581, 0.45771432 ), vec2( -0.81544232, -0.87912464 ), vec2( -0.38277543, 0.27676845 ), vec2( 0.97484398, 0.75648379 ),
  vec2( 0.44323325, -0.97511554 ), vec2( 0.53742981, -0.47373420 ), vec2( -0.26496911, -0.41893023 ), vec2( 0.79197514, 0.19090188 ),
  vec2( -0.24188840, 0.99706507 ), vec2( -0.81409955, 0.91437590 ), vec2( 0.19984126, 0.78641367 ), vec2( 0.14383161, -0.14100790 ) );
float shD( sampler2D m, vec2 uv ) { return unpackRGBAToDepth( texture2D( m, uv ) ); }
float getShadowPCSS( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias;
  if ( shadowCoord.x < 0.0 || shadowCoord.x > 1.0 || shadowCoord.y < 0.0 || shadowCoord.y > 1.0 || shadowCoord.z > 1.0 ) return 1.0;
  float zR = shadowCoord.z;
  float an = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  mat2 ro = mat2( cos( an ), sin( an ), -sin( an ), cos( an ) );
  float sum = 0.0, n = 0.0;
  for ( int i = 0; i < 12; i ++ ) { float d = shD( shadowMap, shadowCoord.xy + ro * PD[ i ] * uShMaxR ); if ( d < zR ) { sum += d; n += 1.0; } }
  if ( n < 0.5 ) return 1.0;
  float pr = clamp( ( zR - sum / n ) * uShK, uShMinR, uShMaxR );
  float lit = 0.0;
  for ( int i = 0; i < 16; i ++ ) lit += step( zR, shD( shadowMap, shadowCoord.xy + ro * PD[ i ] * pr ) );
  return mix( 1.0, lit / 16.0, shadowIntensity );
}
#endif
`;
// difusa «envuelta» por canal (la luz entra en la piel: el rojo llega más lejos detrás de la línea de sombra)
// (con SEN_NB, el difuso usa por canal una mezcla con la normal de la piel antes de los pliegues: la luz que viaja bajo la piel
//  suaviza el sombreado de los relieves pequeños, más en rojo que en azul; los brillos siguen usando la forma de verdad)
const WRAP_GLSL = /* glsl */`{
  vec3 nW = normalize( mix( geometryNormal, gSmoothN, 0.6 ) ); float ndl = dot( nW, directLight.direction );
  #ifdef SEN_NB
    vec3 ndc = mix( vec3( ndl ), vec3( dot( normalize( vNb ), directLight.direction ) ), uNbK );
  #else
    vec3 ndc = vec3( ndl );
  #endif
  vec3 wd = clamp( ( ndc + uWrap ) / ( 1.0 + uWrap ), 0.0, 1.0 );
  reflectedLight.directDiffuse += wd * directLight.color * BRDF_Lambert( material.diffuseColor ); }`;
// difracción de la red de microlentes (zona activa): λ = d·|(V+L)ₜ|/m, color espectral (ajuste multilóbulo CIE → sRGB lineal)
const DIFF_GLSL = /* glsl */`
uniform vec3 uGx, uGy; uniform float uPitch, uDiffK, uSig, uMosaic, uQuad; uniform vec2 uPix; uniform vec3 uDL[ 3 ]; uniform vec3 uDC[ 3 ];
float gL( float x, float m, float a, float b ) { float s = x < m ? a : b; float t = ( x - m ) / s; return exp( -0.5 * t * t ); }
vec3 spec( float l ) {
  float X = 1.056 * gL( l, 599.8, 37.9, 31.0 ) + 0.362 * gL( l, 442.0, 16.0, 26.7 ) - 0.065 * gL( l, 501.1, 20.4, 26.2 );
  float Y = 0.821 * gL( l, 568.8, 46.9, 40.5 ) + 0.286 * gL( l, 530.9, 16.3, 31.1 );
  float Z = 1.217 * gL( l, 437.0, 11.8, 36.0 ) + 0.681 * gL( l, 459.0, 26.0, 13.8 );
  return max( vec3( 3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z ), 0.0 );
}
vec3 diffraction( vec3 N, vec3 Vd ) {
  vec3 acc = vec3( 0.0 ); float is2 = 1.0 / ( uSig * uSig ), dnm = uPitch * 1000.0;
  for ( int s = 0; s < 3; s ++ ) {
    vec3 L = uDL[ s ]; float nl = dot( N, L ); if ( nl <= 0.0 ) continue;
    vec3 u = Vd + L; float ux = abs( dot( u, uGx ) ), uy = abs( dot( u, uGy ) );
    vec3 c = vec3( 0.0 );
    for ( int m = 1; m <= 3; m ++ ) { float fm = float( m ), e = 1.0 / ( fm * fm );
      c += e * spec( dnm * ux / fm ) * exp( -uy * uy * is2 );
      c += e * spec( dnm * uy / fm ) * exp( -ux * ux * is2 ); }
    float rd = abs( ux - uy ) * 0.7071; c += 0.45 * spec( dnm * 0.5 * ( ux + uy ) ) * exp( -rd * rd * is2 );
    acc += c * uDC[ s ] * smoothstep( 0.0, 0.25, nl );
  }
  return acc;
}
`;
// aplica los parches a un material de three.js: o = { pcss, wrap: [r,g,b], ao, active: uniforms, gSmooth }
// spec: multiplica solo los reflejos del entorno (las cajas de luz), no su luz difusa: las cajas son las fuentes de verdad y brillan más
// que el relleno ambiente que da el mismo mapa (una caja que diera la luz de la principal tendría ≈ 2,3 veces el brillo que tiene en el mapa)
function patch(mat, o = {}) {
  const key = ['pcss', 'wrap', 'ao', 'active', 'spec', 'nb'].filter(k => o[k]).join('-') + (o.spec ? o.spec : '');
  mat.customProgramCacheKey = () => 'sen-' + key;
  mat.onBeforeCompile = sh => {
    let fs = sh.fragmentShader, vs = sh.vertexShader;
    if (o.nb) {
      sh.uniforms.uNbK = { value: new THREE.Vector3(...o.nb) };
      vs = vs.replace('#include <common>', '#include <common>\nattribute vec3 aNb; varying vec3 vNb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNb = normalMatrix * aNb;');
      fs = '#define SEN_NB\n' + fs.replace('#include <common>', '#include <common>\nvarying vec3 vNb; uniform vec3 uNbK;');
    }
    if (o.spec) fs = fs.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      radiance *= ${o.spec.toFixed(3)}; clearcoatRadiance *= ${o.spec.toFixed(3)};`);
    if (o.pcss) {
      Object.assign(sh.uniforms, SH);
      fs = fs.replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + PCSS_GLSL)
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.split('getShadow( directionalShadowMap[ i ]').join('getShadowPCSS( directionalShadowMap[ i ]'));
    }
    if (o.wrap) {
      sh.uniforms.uWrap = { value: new THREE.Vector3(...o.wrap) };
      fs = fs.replace('#include <lights_physical_pars_fragment>', 'uniform vec3 uWrap;\nvec3 gSmoothN = vec3( 0.0, 0.0, 1.0 );\n' +
        THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', WRAP_GLSL))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\ngSmoothN = nonPerturbedNormal;');
    }
    if (o.ao) {
      vs = vs.replace('#include <common>', '#include <common>\nattribute float aAO; varying float vAO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO = aAO;');
      fs = fs.replace('#include <common>', '#include <common>\nvarying float vAO;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= mix( 1.0, vAO, 0.85 ); reflectedLight.directDiffuse *= mix( 1.0, vAO, 0.35 );
        #if defined( USE_SHEEN )
          sheenSpecularIndirect *= vAO;
        #endif
        #if defined( USE_CLEARCOAT )
          clearcoatSpecularIndirect *= vAO;
        #endif`);
    }
    if (o.active) {
      Object.assign(sh.uniforms, o.active);
      fs = fs.replace('#include <common>', '#include <common>\n' + DIFF_GLSL + '\nfloat gMV = 0.0; vec2 gF = vec2( 0.0 );')
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 pp = vUv * uPix; vec2 fw = fwidth( pp ); float pxs = max( fw.x, fw.y );
            gMV = uMosaic * ( 1.0 - smoothstep( 0.16, 0.45, pxs ) );
            vec2 cell = floor( pp ); gF = fract( pp ) * 2.0 - 1.0;
            vec2 cc = uQuad > 0.5 ? floor( cell * 0.5 ) : cell; vec2 par = mod( cc, 2.0 );
            vec3 cf = par.x < 0.5 ? ( par.y < 0.5 ? vec3( 0.42, 0.018, 0.02 ) : vec3( 0.03, 0.26, 0.045 ) ) : ( par.y < 0.5 ? vec3( 0.03, 0.26, 0.045 ) : vec3( 0.02, 0.05, 0.38 ) );
            float grid = smoothstep( 0.84, 0.97, max( abs( gF.x ), abs( gF.y ) ) );
            diffuseColor.rgb = mix( diffuseColor.rgb, mix( cf, vec3( 0.012 ), grid ), gMV ); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.16, gMV );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float r4 = pow( pow( abs( gF.x ), 4.0 ) + pow( abs( gF.y ), 4.0 ), 0.25 ); float rr = min( r4, 0.97 );
            vec2 g = gF * ( 0.75 / sqrt( 1.0 - rr * rr ) ) * ( 1.0 - smoothstep( 0.9, 1.0, r4 ) );
            normal = normalize( mix( normal, normalize( normal + g.x * uGx + g.y * uGy ), gMV ) ); }`)
        .replace('#include <opaque_fragment>', 'outgoingLight += diffraction( normalize( nonPerturbedNormal ), normalize( vViewPosition ) ) * uDiffK * ( 1.0 - gMV );\n#include <opaque_fragment>');
    }
    sh.fragmentShader = fs; sh.vertexShader = vs;
  };
  return mat;
}

// ---------------------------------------------------------------- estudio: entorno (reflejos de cajas de luz) y fondo
function studioEnv(renderer) {
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float y = normalize(vP).y; gl_FragColor = vec4(mix(vec3(0.010), vec3(0.045, 0.046, 0.05), smoothstep(-0.4, 0.9, y)), 1.0); }' })));
  // (cajas con el borde difuminado unos 0,25 m: con el borde duro, el cubo de 256 px se escalonaba en los reflejos de espejo, como el cristal del full frame)
  const box = (w, h, p, I, col) => { const f = 0.25, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { c: { value: new THREE.Color(col).multiplyScalar(I) }, f: { value: new THREE.Vector2(Math.min(0.45, f / w), Math.min(0.45, f / h)) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 c; uniform vec2 f; varying vec2 vU;
        void main(){ vec2 e = smoothstep(vec2(0.0), f, vU) * smoothstep(vec2(0.0), f, 1.0 - vU); gl_FragColor = vec4(c, e.x * e.y); }` }));
    m.position.copy(p); m.lookAt(0, 0, 0); es.add(m); };
  box(5.5, 3.6, V3(-3.2, 7, 3.6), 5.0, 0xfff6ee);    // caja grande: arriba, a la izquierda, delante (la principal)
  box(1.1, 6.5, V3(6.2, 3.4, -4.6), 7.0, 0xffffff);   // tira detrás a la derecha (recorte)
  box(0.9, 5.5, V3(-6.8, 2.2, -3.4), 2.6, 0xeef3ff);  // tira detrás a la izquierda
  box(4.5, 2.6, V3(1.8, 1.6, 8.0), 0.9, 0xffffff);    // relleno flojo delante
  box(9, 0.5, V3(0, -1.2, -8), 0.6, 0xffffff);        // línea de suelo al fondo (reflejo largo en los cantos)
  box(1.6, 5.5, V3(1.2, 8.5, -3.6), 4.0, 0xffffff);   // techo: tira encima y algo atrás (brillo alargado en lo que mira hacia arriba: uña, cristales)
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(es, 0, 0.1, 100); pm.dispose(); return rt.texture;
}
// fondo de estudio: esfera sin luz con degradado suave (gris carbón, algo más claro detrás del sujeto)
function backdrop(r, c0, c1, spotDir) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { c0: { value: new THREE.Color(...c0) }, c1: { value: new THREE.Color(...c1) }, sd: { value: spotDir.clone().normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0, c1, sd; varying vec3 vP;
      void main(){ vec3 d = normalize(vP); float k = smoothstep(-0.5, 0.95, d.y) * 0.6 + 0.4 * pow(max(dot(d, sd), 0.0), 3.0);
        gl_FragColor = vec4(mix(c0, c1, k), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.userData.bd = true; return m;
}
// suelo de estudio lejos por debajo (sin luz): charco de luz suave bajo el sujeto que se apaga hacia el borde (como un fondo continuo)
function floorPool(r, c0, c1, rPool) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ depthWrite: false,
    uniforms: { c0: { value: new THREE.Color(...c0) }, c1: { value: new THREE.Color(...c1) }, rp: { value: rPool } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 c0, c1; uniform float rp; varying vec2 vP;
      void main(){ float k = exp(-dot(vP, vP) / (rp * rp)); gl_FragColor = vec4(mix(c0, c1, k), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.userData.bd = true; return m;
}
// ---------------------------------------------------------------- geometría de revolución con aristas vivas entre piezas
// pieces: polilíneas [r, y] (mm) recorridas en sentido antihorario alrededor del sólido (normal hacia fuera = (dy, −dr)); mats: índice de material por pieza
function lathe(pieces, mats, segs = 72) {
  const pos = [], nor = [], idx = [], g = new THREE.BufferGeometry(); let start = 0;
  pieces.forEach((P, pi) => {
    const n = P.length, base = pos.length / 3;
    for (let j = 0; j <= segs; j++) { const a = j / segs * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < n; i++) { const [r, y] = P[i], p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(n - 1, i + 1)], dr = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dr, dy) || 1;
        pos.push(r * ca, y, r * sa); nor.push(dy / L * ca, -dr / L, dy / L * sa); } }
    for (let j = 0; j < segs; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * n + i, b = base + (j + 1) * n + i; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const cnt = segs * (n - 1) * 6; g.addGroup(start, cnt, mats ? mats[pi] : 0); start += cnt;
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
const curve = (f, a, b, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const r = lerp(a, b, i / n); o.push([r, f(r)]); } return o; };
// lente: { rca: radio útil, rout: radio total, yt(r), yb(r) caras de arriba y de abajo (mm, centro de la lente en y = 0) }
function lensGeo(L) {
  const ytc = L.yt(L.rca), ybc = L.yb(L.rca);
  return lathe([curve(L.yb, 0, L.rca), [[L.rca, ybc], [L.rout, ybc]], [[L.rout, ybc], [L.rout, ytc]], [[L.rout, ytc], [L.rca, ytc]], curve(L.yt, L.rca, 0)], [0, 0, 1, 0, 0], 96);
}
const sag = (c, A4 = 0, A6 = 0) => r => c * r * r / (1 + Math.sqrt(Math.max(1e-6, 1 - c * c * r * r))) + A4 * r ** 4 + A6 * r ** 6;
// las 6 lentes de un objetivo de móvil (de la de fuera, L1, a la del sensor, L6). Formas típicas de patente: menisco, asferas con punto de inflexión
const LENSES = [
  { rca: 2.15, rout: 2.75, tc: 0.95, top: sag(0.25), bot: sag(0.04), y0: 5.35, y1: 24.4 },
  { rca: 2.1, rout: 2.85, tc: 0.3, top: sag(0.12), bot: r => -sag(0.25)(r), y0: 4.6, y1: 21.6 },
  { rca: 2.45, rout: 3.2, tc: 0.42, top: sag(0.08, -0.01), bot: sag(-0.05, 0.008), y0: 3.98, y1: 18.9 },
  { rca: 2.9, rout: 3.6, tc: 0.55, top: r => -sag(0.12)(r), bot: sag(0.17), y0: 3.3, y1: 16.1 },
  { rca: 3.6, rout: 4.15, tc: 0.7, top: sag(0.1, -0.004), bot: sag(0.18, -0.008), y0: 2.45, y1: 13.2 },
  { rca: 4.4, rout: 4.75, tc: 0.5, top: r => -(0.35 * (r / 4.4) ** 2 - 0.55 * (r / 4.4) ** 4), bot: r => 0.45 * (r / 4.4) ** 2 - 0.62 * (r / 4.4) ** 4, y0: 1.62, y1: 10.2 },
].map(L => ({ ...L, yt: r => L.tc / 2 - L.top(r), yb: r => -L.tc / 2 + L.bot(r) }));

// ---------------------------------------------------------------- el dado del sensor (silicio): textura de la periferia y zona activa
const DIE = { w: 11.6, d: 9.4, h: 0.25, aw: 9.8, ad: 7.3, pads: 44, padsS: 12, pitch: 0.22 };
let DIE_TEX = null;
function dieTextures() {
  if (DIE_TEX) return DIE_TEX;
  const k = 176, W = Math.round(DIE.w * k), H = Math.round(DIE.d * k), c = canvas(W, H), g = c.getContext('2d'), m = canvas(W, H), q = m.getContext('2d');
  const X = x => (x + DIE.w / 2) * k, Z = z => (z + DIE.d / 2) * k;   // mm (centro del dado) → píxel
  g.fillStyle = '#28262f'; g.fillRect(0, 0, W, H); q.fillStyle = 'rgb(0,52,0)'; q.fillRect(0, 0, W, H);   // (G = rugosidad, B = metal)
  // bandas de circuitos alrededor de la zona activa: convertidores (arriba y abajo, rayas verticales finas) y drivers de fila (lados)
  const ax = DIE.aw / 2, az = DIE.ad / 2;
  for (const s of [-1, 1]) {
    const z0 = s > 0 ? az + 0.12 : -DIE.d / 2 + 0.42, z1 = s > 0 ? DIE.d / 2 - 0.42 : -az - 0.12;
    for (let x = -ax; x < ax; x += 0.022) { const v = 44 + 10 * h2(Math.round(x * 100), s); g.fillStyle = `rgb(${v},${v - 2},${v + 9})`; g.fillRect(X(x), Z(z0), 0.012 * k, (z1 - z0) * k); }
    for (let b = 0; b < 9; b++) { const x = -ax + b * DIE.aw / 9 + 0.1; g.fillStyle = 'rgba(92,80,52,0.35)'; g.fillRect(X(x), Z(lerp(z0, z1, 0.35)), (DIE.aw / 9 - 0.25) * k, (z1 - z0) * 0.3 * k); }
    const x0 = s > 0 ? ax + 0.12 : -DIE.w / 2 + 0.42, x1 = s > 0 ? DIE.w / 2 - 0.42 : -ax - 0.12;
    for (let z = -az; z < az; z += 0.02) { const v = 40 + 8 * h2(Math.round(z * 100), s + 5); g.fillStyle = `rgb(${v},${v},${v + 7})`; g.fillRect(X(x0), Z(z), (x1 - x0) * k, 0.011 * k); }
  }
  g.fillStyle = '#121116'; g.fillRect(X(-ax - 0.1), Z(-az - 0.1), (DIE.aw + 0.2) * k, (DIE.ad + 0.2) * k);   // píxeles negros ópticos (borde)
  // anillo de sellado y almohadillas de aluminio (con la marca de la punta de prueba)
  g.strokeStyle = '#6a6a72'; g.lineWidth = 0.035 * k; g.strokeRect(0.05 * k, 0.05 * k, W - 0.1 * k, H - 0.1 * k);
  const pad = (x, z, w, d) => { g.fillStyle = '#a9a9b0'; g.fillRect(X(x - w / 2), Z(z - d / 2), w * k, d * k); g.fillStyle = 'rgba(70,70,78,0.5)'; g.fillRect(X(x - w * 0.2), Z(z - d * 0.15), w * 0.4 * k, d * 0.3 * k);
    q.fillStyle = 'rgb(0,90,255)'; q.fillRect(X(x - w / 2), Z(z - d / 2), w * k, d * k); };
  for (const p of diePads()) pad(p.x, p.z, p.side ? 0.1 : 0.075, p.side ? 0.075 : 0.1);
  g.fillStyle = '#8d8d95'; g.font = `${Math.round(0.16 * k)}px Inter, Arial`; g.fillText('S48-Q 1/1.28 BSI', X(-DIE.w / 2 + 0.25), Z(DIE.d / 2 - 0.2));
  const tex = texOf(c, true, true), mr = texOf(m, false, true);   // (cara +y de BoxGeometry: v = 1 en −z = fila 0 del lienzo con flipY)
  DIE_TEX = { tex, mr }; return DIE_TEX;
}
// almohadillas: dos filas largas (lados ±z) y dos cortas (±x); a 0,12 mm del borde
function diePads() {
  const o = [];
  for (const s of [-1, 1]) for (let i = 0; i < DIE.pads; i++) o.push({ x: (i - (DIE.pads - 1) / 2) * DIE.pitch, z: s * (DIE.d / 2 - 0.12), rot: s > 0 ? 0 : Math.PI, side: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < DIE.padsS; i++) o.push({ x: s * (DIE.w / 2 - 0.12), z: (i - (DIE.padsS - 1) / 2) * DIE.pitch * 1.4, rot: s > 0 ? Math.PI / 2 : -Math.PI / 2, side: 1 });
  return o;
}
const ACTIVE = [];   // materiales de zona activa (se actualizan por fotograma: ejes de la red y luces en espacio de vista)
function activeMaterial(env, pitch, pix) {
  const u = { uGx: { value: V3(1, 0, 0) }, uGy: { value: V3(0, 0, 1) }, uPitch: { value: pitch }, uDiffK: { value: 0.15 }, uSig: { value: 0.011 }, uMosaic: { value: 1 }, uQuad: { value: 0 },
    uPix: { value: new THREE.Vector2(...pix) }, uDL: { value: [V3(0, 1, 0), V3(0, 1, 0), V3(0, 1, 0)] }, uDC: { value: [V3(0, 0, 0), V3(0, 0, 0), V3(0, 0, 0)] } };
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.012, 0.011, 0.02), roughness: 0.2, metalness: 0, specularIntensity: 0.5,
    envMap: env, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.defines.USE_UV = ''; patch(m, { pcss: true, active: u }); const A = { m, u, mesh: null }; ACTIVE.push(A); return A;
}
// dado con su zona activa (el mismo en el módulo, en la uña y en la comparación)
function makeDie(env) {
  const T = dieTextures(), side = new THREE.MeshPhysicalMaterial({ color: 0x232328, roughness: 0.45, metalness: 0.3, envMap: env });
  const top = new THREE.MeshPhysicalMaterial({ map: T.tex, roughnessMap: T.mr, metalnessMap: T.mr, roughness: 1, metalness: 1, clearcoat: 0.35, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 0.8 });
  patch(side, { pcss: true }); patch(top, { pcss: true });
  const G = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(DIE.w, DIE.h, DIE.d), [side, side, top, side, side, side]); box.position.y = DIE.h / 2; G.add(box);
  const A = activeMaterial(env, 1.22, [8064, 6048]);
  const act = new THREE.Mesh(new THREE.PlaneGeometry(DIE.aw, DIE.ad).rotateX(-Math.PI / 2), A.m); act.position.y = DIE.h + 0.0015; G.add(act); A.mesh = act;
  G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { G, A };
}
// hilos de oro (25 µm) de las almohadillas a los dedos de la placa: instancias de un mismo arco, con la bola y la cuña
function wires(env, pads, drop, reach) {
  const P0 = V3(0, 0, 0), P3 = V3(0, -drop, reach), cv = new THREE.CubicBezierCurve3(P0, V3(0, 0.34, 0.04), V3(0, 0.2 - drop * 0.3, reach - 0.36), P3);
  const gold = new THREE.MeshPhysicalMaterial({ color: 0xffc46b, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.3 }); patch(gold, { pcss: true });
  const geo = new THREE.TubeGeometry(cv, 16, 0.0125, 5, false), ball = new THREE.SphereGeometry(0.034, 10, 6).scale(1, 0.55, 1), wedge = new THREE.SphereGeometry(0.03, 10, 6).scale(1, 0.4, 1.7);
  const n = pads.length, IW = new THREE.InstancedMesh(geo, gold, n), IB = new THREE.InstancedMesh(ball, gold, n), IE = new THREE.InstancedMesh(wedge, gold, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1), up = V3(0, 1, 0);
  pads.forEach((p, i) => { q.setFromAxisAngle(up, p.rot); const o = V3(p.x, 0, p.z); m.compose(o, q, one); IW.setMatrixAt(i, m);
    m.compose(o.clone().add(V3(0, 0.012, 0)), q, one); IB.setMatrixAt(i, m); m.compose(o.clone().add(P3.clone().applyQuaternion(q)).add(V3(0, 0.008, 0)), q, one); IE.setMatrixAt(i, m); });
  const G = new THREE.Group(); G.add(IW, IB, IE); G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return G;
}
// ---------------------------------------------------------------- 1. EL MÓDULO DE CÁMARA (placa, dado, soporte, filtro IR, 6 lentes, espaciadores, barril)
const PCB = { w: 17, d: 15.5, h: 0.55 };
function pcbTextures() {
  const k = 120, W = PCB.w * k, H = PCB.d * k, c = canvas(W, H), g = c.getContext('2d'), m = canvas(W, H), q = m.getContext('2d');
  const X = x => (x + PCB.w / 2) * k, Z = z => (z + PCB.d / 2) * k;
  g.fillStyle = '#121c17'; g.fillRect(0, 0, W, H); q.fillStyle = 'rgb(0,95,0)'; q.fillRect(0, 0, W, H);
  // pistas bajo la máscara (algo más claras) y vías
  g.strokeStyle = '#1b2a22'; g.lineWidth = 0.13 * k; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const a = h2(i, 3), b = h2(i, 4), s = i % 4; g.beginPath();
    if (s < 2) { const z = (s ? 1 : -1) * (5.9 + a * 1.6), x0 = -8 + b * 6; g.moveTo(X(x0), Z(z)); g.lineTo(X(x0 + 5 + a * 6), Z(z)); g.lineTo(X(x0 + 6 + a * 6), Z(z + (s ? 0.9 : -0.9))); }
    else { const x = (s === 2 ? 1 : -1) * (6.9 + a * 1.4), z0 = -6 + b * 8; g.moveTo(X(x), Z(z0)); g.lineTo(X(x), Z(z0 + 3 + a * 3)); }
    g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = (h2(i, 9) - 0.5) * 16, z = (h2(i, 11) - 0.5) * 14.5; if (Math.abs(x) < 6.9 && Math.abs(z) < 5.9) continue;
    g.fillStyle = '#c9a85a'; g.beginPath(); g.arc(X(x), Z(z), 0.13 * k, 0, 7); g.fill(); g.fillStyle = '#0b100d'; g.beginPath(); g.arc(X(x), Z(z), 0.06 * k, 0, 7); g.fill();
    q.fillStyle = 'rgb(0,60,255)'; q.beginPath(); q.arc(X(x), Z(z), 0.13 * k, 0, 7); q.fill(); }
  // dedos de oro donde aterrizan los hilos
  for (const p of diePads()) { const o = V3(0, 0, 0.85).applyAxisAngle(V3(0, 1, 0), p.rot).add(V3(p.x, 0, p.z)), lng = p.side ? [0.34, 0.13] : [0.13, 0.34];
    g.fillStyle = '#d9b75e'; g.fillRect(X(o.x - lng[0] / 2), Z(o.z - lng[1] / 2), lng[0] * k, lng[1] * k); q.fillStyle = 'rgb(0,55,255)'; q.fillRect(X(o.x - lng[0] / 2), Z(o.z - lng[1] / 2), lng[0] * k, lng[1] * k); }
  // serigrafía
  g.fillStyle = '#d8d8cf'; g.font = `600 ${0.42 * k}px Inter, Arial`; g.fillText('CM-48 R2', X(-8.1), Z(7.45)); g.fillText('1', X(7.7), Z(-6.9));
  g.strokeStyle = '#d8d8cf'; g.lineWidth = 0.05 * k; g.strokeRect(X(-7.6), Z(-6.7), 15.2 * k, 13.4 * k);
  return { tex: texOf(c, true, true), mr: texOf(m, false, true) };
}
function flexTexture() {
  const c = canvas(2048, 512), g = c.getContext('2d'); g.fillStyle = '#5a3110'; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(150,92,40,0.7)'; g.fillRect(0, 40 + i * 31, 2048, 9); }
  g.fillStyle = 'rgba(255,220,160,0.08)'; for (let i = 0; i < 300; i++) g.fillRect(h2(i, 1) * 2048, h2(i, 2) * 512, 3, 3);
  return texOf(c, true, true);
}
const MOD = { parts: [], die: null, M: null };
function buildModulo(env) {
  const M = new THREE.Group(); M.scale.setScalar(MM); M.position.copy(POS.modulo); M.rotation.y = Math.PI / 2; MOD.M = M;   // (dado en vertical; la flexible se va hacia atrás)
  const P = pcbTextures();
  const mask = new THREE.MeshPhysicalMaterial({ map: P.tex, roughnessMap: P.mr, metalnessMap: P.mr, roughness: 1, metalness: 1, clearcoat: 0.8, clearcoatRoughness: 0.22, envMap: env });
  const fr4 = new THREE.MeshPhysicalMaterial({ color: 0x3b3826, roughness: 0.75, envMap: env });
  patch(mask, { pcss: true }); patch(fr4, { pcss: true });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(PCB.w, PCB.h, PCB.d), [fr4, fr4, mask, fr4, fr4, fr4]); pcb.position.y = -PCB.h / 2; M.add(pcb);
  const flex = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 9), patch(new THREE.MeshPhysicalMaterial({ map: flexTexture(), roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15, envMap: env }), { pcss: true }));
  flex.position.set(PCB.w / 2 + 18 - 0.2, -0.3, 0); M.add(flex);
  // condensadores 0201 en el margen (cuerpo cerámico y extremos estañados)
  const caps = [[7.95, -6, 1], [7.95, -4.8, 1], [7.95, 4.8, 1], [7.95, 6, 1], [-7.95, -2, 1], [-7.95, 2, 1], [-5, 7.1, 0], [-3.8, 7.1, 0], [3.8, 7.1, 0], [5, 7.1, 0], [0, -7.1, 0], [1.2, -7.1, 0]];
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.3, 0.3), patch(new THREE.MeshPhysicalMaterial({ color: 0x9c8158, roughness: 0.62, envMap: env }), { pcss: true }), caps.length);
  const ends = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.31, 0.31), patch(new THREE.MeshPhysicalMaterial({ color: 0xc8c8c4, metalness: 1, roughness: 0.34, envMap: env }), { pcss: true }), caps.length * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V3(1, 1, 1);
  caps.forEach(([x, z, along], i) => { q.setFromAxisAngle(V3(0, 1, 0), along ? Math.PI / 2 : 0); m4.compose(V3(x, 0.15, z), q, one); body.setMatrixAt(i, m4);
    for (const s of [-1, 1]) { const o = V3(s * 0.24, 0, 0).applyQuaternion(q).add(V3(x, 0.155, z)); m4.compose(o, q, one); ends.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m4); } });
  M.add(body, ends);
  // el sensor: dado pegado a la placa (0,02 mm de pegamento) y sus hilos
  const die = makeDie(env); die.G.position.y = 0.02; M.add(die.G); MOD.die = die;
  const W = wires(env, diePads(), DIE.h + 0.02, 0.85); W.position.y = 0.02 + DIE.h; M.add(W);
  // soporte negro (dos escalones: abajo deja sitio al dado y a los hilos; arriba, la ventana del filtro)
  const black = patch(new THREE.MeshPhysicalMaterial({ color: 0x0c0c0d, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, envMap: env, envMapIntensity: 0.8 }), { pcss: true });
  const rr = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const frame = (w, d, iw, id, h) => { const s = rr(w, d, 0.6); s.holes.push(rr(iw, id, 0.25)); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2); };
  const holder = new THREE.Group(); const h1 = new THREE.Mesh(frame(14.8, 13, 13, 11, 0.7), black), h2m = new THREE.Mesh(frame(14.8, 13, 10, 8.2, 0.35), black); h2m.position.y = 0.7; holder.add(h1, h2m); M.add(holder);
  // filtro IR (cristal azulado con capa dicroica: refleja magenta y cian según el ángulo)
  const irMat = patch(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.02, ior: 1.52, thickness: 0.21, attenuationColor: new THREE.Color(0.45, 0.76, 1.0), attenuationDistance: 0.0005,
    iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [320, 520], specularIntensity: 1, envMap: env, envMapIntensity: 1.8 }), { spec: 1.8 });
  const ir = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.21, 8.8), irMat); M.add(ir);
  // lentes (plástico óptico transparente con antirreflejos verdoso-violeta; canto entintado de negro) y espaciadores negros
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.015, ior: 1.55, thickness: 0.6, specularIntensity: 1, envMap: env, envMapIntensity: 2.2,
    iridescence: 0.6, iridescenceIOR: 1.33, iridescenceThicknessRange: [200, 420] });
  const ink = patch(new THREE.MeshPhysicalMaterial({ color: 0x080809, roughness: 0.45, envMap: env }), { pcss: true });
  const spacerM = patch(new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.75, envMap: env, envMapIntensity: 0.6 }), { pcss: true });
  const parts = [], add = (o, y0, y1, a) => { M.add(o); o.position.y = y0; parts.push({ o, y0, y1, a }); };
  // barril (con rosca fina por fuera y labio delantero con la apertura)
  const thr = []; for (let y = 0.25; y < 4.6; y += 0.35) thr.push([5.25, y], [5.38, y + 0.17]); thr.push([5.25, 4.9]);
  const barrel = new THREE.Mesh(lathe([[[4.8, 0], [5.25, 0]], [[5.25, 0], ...thr], [[5.25, 4.9], [5.05, 5.1]], [[5.05, 5.1], [2.05, 5.1]], [[2.05, 5.1], [1.9, 4.95], [1.9, 4.75]], [[1.9, 4.75], [4.8, 4.75]], [[4.8, 4.75], [4.8, 0]]], null, 96),
    patch(new THREE.MeshPhysicalMaterial({ color: 0x111113, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.35, envMap: env }), { pcss: true }));
  add(barrel, 1.3, 27.5, 0);
  LENSES.forEach((L, i) => {
    add(new THREE.Mesh(lensGeo(L), [glass, ink]), L.y0 + (i === 5 ? 0.13 : 0), L.y1, 0.06 + i * 0.06);
    if (i < 5) { const N = LENSES[i + 1], ro = Math.max(L.rout, N.rout), ri = Math.min(Math.max(L.rca, N.rca) + 0.08, ro - 0.35);
      add(new THREE.Mesh(lathe([[[ri, -0.015], [ro, -0.015]], [[ro, -0.015], [ro, 0.015]], [[ro, 0.015], [ri, 0.015]], [[ri, 0.015], [ri, -0.015]]], null, 96), spacerM),
        (L.y0 + N.y0) / 2 + 0.02, (L.y1 + N.y1) / 2, 0.09 + i * 0.06); }
  });
  add(ir, 1.155, 7.0, 0.42); add(holder, 0, 3.6, 0.48);
  MOD.parts = parts;
  M.traverse(o => { if (o.isMesh) { o.castShadow = !(o.material === glass || (Array.isArray(o.material) && o.material[0] === glass) || o === ir); o.receiveShadow = true; } });
  const bd = backdrop(400, [0.004, 0.004, 0.0045], [0.012, 0.012, 0.0135], V3(-0.4, 0.4, -1)); bd.position.y = 16; M.add(bd);
  const fp = floorPool(400, [0.004, 0.004, 0.0045], [0.075, 0.075, 0.08], 70); fp.position.y = -45; M.add(fp);
  return M;
}
function moduloAt(explode, lift) {
  for (const p of MOD.parts) { const k = ss(seg(explode, p.a, p.a + 0.52)); p.o.position.y = lerp(p.y0, p.y1, k) + lift * 75; }
}
// ---------------------------------------------------------------- 2. EL PULGAR (una sola superficie de piel) CON SU UÑA
// marco local (mm): x a los lados, y hacia la uña, z hacia la mano; la yema acaba en z = −Lc. Sección: superelipse (arriba más curvada, abajo la yema).
const TH = { Lc: 8.5, p: 2.6, nt: 1.9, nb: 2.3, len: 88, NV: 360 };
const bump = (z, c, w) => Math.exp(-(((z - c) / w) ** 2));
function thSec(z) {   // semiancho, alto de arriba y de abajo, centro y factor k de la punta (z < 0: punta ancha, de superelipse)
  const zz = Math.max(z, 0), k = z < 0 ? Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z / TH.Lc), TH.p)), 1 / TH.p) : 1;
  return { k, a: 11.4 + 0.5 * bump(zz, 28, 8) + 2.4 * sm(zz, 34, 90), bt: 6.6 + 0.4 * bump(zz, 29, 6) + 1.6 * sm(zz, 34, 90), bb: 8.0 - 1.0 * sm(zz, 14, 32) + 1.0 * sm(zz, 40, 90), yc: -0.9 * Math.pow(1 - k, 1.5) };
}
function thPoint(z, th, o) {   // punto de la piel base (sin pliegues) en el ángulo th (0 = abajo, π = arriba)
  const s = thSec(z), cs = Math.sin(th), cn = -Math.cos(th), top = cn >= 0, n = top ? TH.nt : TH.nb, ex = 2 / n;
  o.x = s.a * s.k * Math.sign(cs) * Math.pow(Math.abs(cs), ex); o.y = s.yc + (top ? s.bt : s.bb) * s.k * Math.sign(cn) * Math.pow(Math.abs(cn), ex); o.z = z; o.cn = cn; o.k = s.k; return o;
}
function skinTop(x, z) {   // altura de la piel base por arriba en (x, z)
  const s = thSec(z), ak = s.a * s.k; if (ak <= 1e-6) return s.yc;
  const cs = Math.min(1, Math.pow(Math.min(1, Math.abs(x) / ak), TH.nt / 2)), cn = Math.sqrt(1 - cs * cs); return s.yc + s.bt * s.k * Math.pow(cn, 2 / TH.nt);
}
// la uña en planta: semiancho, línea del pliegue de la cutícula, línea del hiponiquio (fin del lecho) y borde libre
const NAIL = { hw: z => 7.5 + 0.35 * seg(z, 14, -3.5), fold: x => 14.0 - 3.2 * Math.pow(Math.abs(x / 7.6), 2.3), hyp: x => -1.0 + 0.9 * (x / 7.6) ** 2, free: x => -3.4 + 2.0 * (x / 7.9) ** 2 + 0.16 * (vn(x * 0.9 + 5.5, 2.2) - 0.5) };
function nailSD(x, z) { const lat = Math.abs(x) - NAIL.hw(z), prox = z - NAIL.fold(x), dist = NAIL.hyp(x) - z; return { sd: Math.max(lat, prox, dist), lat, prox, dist }; }
function nailTop(x, z) {
  // (la placa se curva hacia abajo en los 2,2 mm del borde y se mete bajo los pliegues, sin bisel)
  // (hacia la punta los pliegues laterales se acaban y la placa ya no se mete: las esquinas del borde libre quedan sueltas)
  const zh = NAIL.hyp(x), base = (xx, zz) => { const din = Math.min(NAIL.hw(zz) - Math.abs(xx), NAIL.fold(xx) - zz), q = 1 - cl(din / 2.2);
    return skinTop(xx, zz) + 0.1 - 0.44 * q * q * sm(zz - NAIL.hyp(xx), 0.2, 3.0); };
  if (z >= zh) return base(x, z);
  const y0 = base(x, zh), sl = (base(x, zh + 0.3) - y0) / 0.3, d = zh - z; return y0 - sl * d - 0.03 * d * d;
}
// desplazamiento de la piel junto a la uña (lecho hundido, pliegues laterales y proximal que montan sobre la placa)
// (perfil sin aristas: la piel baja bajo la placa con la misma pendiente con la que sube el pliegue, que es un rodillo redondo de ≈ 2 mm)
function foldD(x, z) {
  const { sd, lat, prox, dist } = nailSD(x, z);
  if (sd < 0) return -0.55 * (1 - Math.exp(sd / 0.27));
  const side = sm(Math.max(lat, prox) - dist, -0.3, 0.3), pr = sm(prox - lat, -0.3, 0.3);   // (alto y ancho que cambian a lo largo del borde: nada es regular)
  const A = lerp(0.34 * sm(z - NAIL.hyp(x), 0.2, 3.0), 0.44, pr) * (0.78 + 0.44 * vn(x / 2.6 + 3.7, z / 2.6 + 1.3)), s0 = lerp(0.55, 0.7, pr) * (0.85 + 0.3 * vn(x / 3.1 + 9.1, z / 3.1 + 4.4)), u = sd / s0;
  return A * side * (u < 1 ? u * Math.exp(1 - u) : Math.exp(-(((sd - s0) / 1.25) ** 2)));   // sube con la pared del surco y baja despacio, sin pie marcado
}
function buildThumbSkin(env, dieRel) {
  // anillos a lo largo: la punta (α de 0 a π/2) y luego z, denso donde está la uña
  const rings = []; const NC = 70; for (let i = 0; i <= NC; i++) { const al = (i / NC) * Math.PI / 2; rings.push(-TH.Lc * Math.pow(Math.cos(al), 2 / TH.p)); }
  for (let z = 0.16; z < TH.len; ) { rings.push(z); z += z < 20 ? 0.16 : z < 34 ? 0.26 : 0.6 + (z - 34) * 0.02; }
  const NU = rings.length, NV = TH.NV, pos = new Float32Array(NU * (NV + 1) * 3), cnA = new Float32Array(NU * (NV + 1)), o = {};
  for (let i = 0; i < NU; i++) for (let j = 0; j <= NV; j++) { thPoint(rings[i], (j / NV) * Math.PI * 2, o); const q = (i * (NV + 1) + j); pos[q * 3] = o.x; pos[q * 3 + 1] = o.y; pos[q * 3 + 2] = o.z; cnA[q] = o.cn; }
  // u = longitud de arco por el meridiano de arriba (para las texturas)
  const uArr = new Float32Array(NU); { let acc = 0; const jt = NV / 2; for (let i = 1; i < NU; i++) { const a = ((i - 1) * (NV + 1) + jt) * 3, b = (i * (NV + 1) + jt) * 3; acc += Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]); uArr[i] = acc; } }
  const Lu = uArr[NU - 1], Wt = warpU(Lu), uv = new Float32Array(NU * (NV + 1) * 2), idx = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j <= NV; j++) { const q = i * (NV + 1) + j; uv[q * 2] = warpU(uArr[i]) / Wt; uv[q * 2 + 1] = j / NV; }
  for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = (i + 1) * (NV + 1) + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // pliegues de la uña (a lo largo de la normal, solo por arriba)
  const nor = g.attributes.normal.array, ao = new Float32Array(NU * (NV + 1)), nb = new Float32Array(nor);   // nb: normales de la piel sin pliegues
  for (let q = 0; q < NU * (NV + 1); q++) { const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2], w = sm(cnA[q], 0.15, 0.45);
    let a = 1;
    { // forma orgánica: ondulación suave lejos de la uña (nada es perfectamente simétrico)
      const away = Math.max(1 - w, sm(nailSD(x, z).sd, 1.5, 4)), d = 0.5 * (fbm(x / 7 + 3.1, z / 9, 3) + 0.6 * fbm(y / 6 + 7.3, z / 9 + 2.2, 3) - 0.8) * away;
      pos[q * 3] += nor[q * 3] * d; pos[q * 3 + 1] += nor[q * 3 + 1] * d; pos[q * 3 + 2] += nor[q * 3 + 2] * d; }
    if (w > 0) { const d = foldD(x, z) * w; pos[q * 3] += nor[q * 3] * d; pos[q * 3 + 1] += nor[q * 3 + 1] * d; pos[q * 3 + 2] += nor[q * 3 + 2] * d;
      const { sd } = nailSD(x, z); a *= lerp(1, 0.62 + 0.38 * sm(Math.abs(sd), 0, 0.3), w);
      if (z < NAIL.hyp(x) && z > NAIL.free(x) - 0.6 && Math.abs(x) < NAIL.hw(z)) a *= lerp(1, 0.55, w);   // bajo el borde libre
    }
    ao[q] = a * dieAO(dieRel, x, pos[q * 3 + 1], z); }
  g.computeVertexNormals();
  for (let j = 0; j <= NV; j++) { nor[j * 3] = nb[j * 3] = 0; nor[j * 3 + 1] = nb[j * 3 + 1] = -0.25; nor[j * 3 + 2] = nb[j * 3 + 2] = -0.97; }   // el polo de la punta
  g.setAttribute('aAO', new THREE.BufferAttribute(ao, 1)); g.setAttribute('aNb', new THREE.BufferAttribute(nb, 3));
  return { g, rings, uArr, Lu };
}
// la textura de la piel da más resolución a los primeros 40 mm (la uña y la punta); más allá, comprimida
const warpU = a => (a < 40 ? a : 40 + 0.35 * (a - 40)), unwarpU = w => (w < 40 ? w : 40 + (w - 40) / 0.35);
// oclusión bajo el dado apoyado (dieRel: matriz inversa del dado en el marco del pulgar)
const _v = V3(0, 0, 0);
function dieAO(R, x, y, z) {
  if (!R) return 1; _v.set(x, y, z).applyMatrix4(R); const gap = Math.max(0, -_v.y), e = Math.max(Math.abs(_v.x) - DIE.w / 2, Math.abs(_v.z) - DIE.d / 2);
  return 1 - 0.78 * Math.exp(-gap / 0.5) * (1 - sm(e, -0.3, 1.3));
}
// texturas de la piel (en el espacio u = a lo largo, v = alrededor): color, rugosidad y relieve → normales
function skinTextures(sk) {
  const W = 1536, H = 1536, Wt = warpU(sk.Lu), Cv = 56, N = W * H;
  const col = new Uint8ClampedArray(N * 4), rgh = new Uint8ClampedArray(N * 4), Hh = new Float32Array(N), sxA = new Float32Array(W), zc = new Float32Array(W), arcC = new Float32Array(W);
  for (let c = 0, i = 0; c < W; c++) { const arc = unwarpU((c + 0.5) / W * Wt); arcC[c] = arc; while (i < sk.uArr.length - 2 && sk.uArr[i + 1] < arc) i++;
    zc[c] = lerp(sk.rings[i], sk.rings[i + 1], cl((arc - sk.uArr[i]) / (sk.uArr[i + 1] - sk.uArr[i]))); sxA[c] = (arc < 40 ? 1 : 1 / 0.35) * Wt / W; }
  const o = {};
  for (let r = 0; r < H; r++) { const v = (r + 0.5) / H, th = v * Math.PI * 2, Y = v * Cv, dyw = Math.min(Y, Cv - Y);
    for (let c = 0; c < W; c++) {
      const z = zc[c], X = arcC[c], q = r * W + c; thPoint(z, th, o); const x = o.x, top = sm(o.cn, 0.1, 0.45), ns = nailSD(x, z), sd = ns.sd;
      let h = 0;
      const crease = 1 - sm(vor(X / 0.36, Y / 0.36), 0, 0.09); h -= 0.006 * crease * (0.6 + 0.4 * top);   // red fina de surcos
      h += 0.003 * (vn(X / 0.07, Y / 0.07) - 0.5);                                                       // grano y poros
      let kn = 0;   // pliegues del nudillo (por arriba, de lado a lado, curvados, que aparecen y se pierden)
      if (top > 0 && z > 19 && z < 36) { const m = top * (1 - sm(Math.abs(x), 5, 9.5)) * sm(z, 19, 22) * (1 - sm(z, 32, 36));
        for (let n = 0; n < 11; n++) { const cz = 21 + n * 1.15 + 0.5 * (h2(n, 5) - 0.5), dz = z + 1.1 * (fbm(x / 4 + n, n * 1.7, 2) - 0.5) - 0.02 * x * x - cz;
          const amp = (0.008 + 0.018 * h2(n, 6)) * sm(fbm(x / 2.2 + n * 3.1, n, 2), 0.3, 0.6), wdt = 0.1 + 0.1 * h2(n, 8);
          kn += amp * Math.exp(-((dz / wdt) ** 2)) * m; }
        kn += 0.004 * (fbm(x / 0.6, z / 0.25, 3) - 0.5) * m; h -= kn; }
      const pulp = (1 - sm(o.cn, -0.1, 0.25)) * (1 - sm(z, 12, 20));   // huella dactilar en la yema
      if (pulp > 0) { const rho = Math.hypot((X - 7) / 1.0, dyw / 1.25); h += 0.0075 * Math.sin(2 * Math.PI * rho / 0.46 + 3 * fbm(X / 2, Y / 2, 2)) * pulp; }
      const side = sm(Math.max(ns.lat, ns.prox) - ns.dist, -0.3, 0.3);
      if (sd > 0 && top > 0) h -= 0.005 * (0.5 + 0.5 * Math.sin(2 * Math.PI * sd / 0.24 + 2 * vn(X, Y))) * Math.exp(-sd / 0.9) * top * side;   // arrugas junto a la uña
      Hh[q] = h;
      const knk = cl(kn / 0.02), knz = top * bump(z, 27, 4.5) * (1 - sm(Math.abs(x), 5, 9));
      const red = cl(0.5 * Math.exp(-Math.max(sd, 0) / 2.2) * top + 0.55 * pulp + 0.45 * (1 - o.k) + 0.25 * knz + 0.3 * (fbm(X / 5, Y / 5, 3) - 0.35));
      const pale = 0.4 * top * sm(z, 15, 30) * (1 - knz), mot = 1 + 0.07 * (fbm(X / 2.5, Y / 2.5, 3) - 0.5) + 0.035 * (vn(X / 0.5, Y / 0.5) - 0.5), dark = (1 - 0.07 * crease) * (1 - 0.1 * knk) * (1 - 0.05 * knz);
      const rim = sd > 0 ? Math.exp(-(((sd - 0.25) / 0.18) ** 2)) * top * side : 0;   // borde seco de la cutícula y de los pliegues
      const R = lerp(lerp(lerp(222, 208, red), 228, pale) * mot * dark, 232, rim * 0.2), G = lerp(lerp(lerp(172, 132, red), 186, pale) * mot * dark, 204, rim * 0.2),
        B = lerp(lerp(lerp(146, 114, red), 156, pale) * mot * dark, 188, rim * 0.2);
      col[q * 4] = R; col[q * 4 + 1] = G; col[q * 4 + 2] = B; col[q * 4 + 3] = 255;
      rgh[q * 4 + 1] = cl(0.42 + 0.14 * crease + 0.12 * rim - 0.05 * pulp + 0.06 * knk + 0.08 * (vn(X / 1.5, Y / 1.5) - 0.5)) * 255; rgh[q * 4 + 3] = 255;
    } }
  return { map: texData(col, W, H, true, true), nrm: texData(normalFrom(Hh, W, H, sxA, Cv / H, 1, true), W, H, false, true), rgh: texData(rgh, W, H, false, true) };
}
// la uña: placa (arriba), su cara de abajo y el canto del borde libre. (s, t): s de lado a lado, t del borde libre a la raíz (bajo el pliegue)
function nailXZ(s, t) { const x0 = (2 * s - 1) * 7.6, z = lerp(NAIL.free(x0), NAIL.fold(x0) + 1.6, t); return { x: (2 * s - 1) * NAIL.hw(z), z }; }
function nailTextures() {
  const W = 1024, H = 1024, N = W * H, col = new Uint8ClampedArray(N * 4), rgh = new Uint8ClampedArray(N * 4), Hh = new Float32Array(N);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const { x, z } = nailXZ((c + 0.5) / W, (r + 0.5) / H), q = r * W + c;
    const zh = NAIL.hyp(x) + 0.36 * (fbm(x * 1.1, 3.3, 3) - 0.5) + 0.12 * (vn(x * 4.2, 7.7) - 0.5), zf = NAIL.fold(x), zl = zf - 3.3 + 2.4 * (x / 7) ** 2;   // (la «sonrisa» del borde libre, irregular)
    const str = 0.03 * (fbm(x * 5, z * 0.22, 3) - 0.5) + 0.018 * (fbm(x * 16 + 5, z * 0.4, 2) - 0.5);   // estrías a lo largo (irregulares)
    let R = 224 * (1 + str), G = 170 * (1 + str * 1.2), B = 160 * (1 + str);
    const band = Math.exp(-(((z - zh - 0.35) / 0.3) ** 2)) * 0.6; R = lerp(R, 204, band); G = lerp(G, 122, band); B = lerp(B, 118, band);   // banda onicodérmica
    const lun = sm(z - zl, -0.5, 0.8) * 0.4; R = lerp(R, 236, lun); G = lerp(G, 204, lun); B = lerp(B, 194, lun);                          // lúnula
    const fe = (1 - sm(z - zh, -0.12, 0.12)) * 0.9, fv = 1 + 0.05 * (fbm(x * 3.3, z * 2.1, 3) - 0.5);   // borde libre (blanco roto, con algo de variación)
    R = lerp(R, 236 * fv, fe); G = lerp(G, 224 * fv, fe); B = lerp(B, 206 * fv, fe);
    // cutícula: tira fina y mate pegada a la placa justo fuera del pliegue (se ve 0,3–0,6 mm de ella, de borde irregular)
    const cut = sm(z - (zf - 0.72 - 0.28 * fbm(x * 2.6, 1.1, 3)), -0.06, 0.1) * 0.55; R = lerp(R, 228, cut); G = lerp(G, 194, cut); B = lerp(B, 180, cut);
    const ed = 1 - sm(NAIL.hw(z) - Math.abs(x), 0, 1.0); R *= 1 - 0.04 * ed; G *= 1 - 0.07 * ed; B *= 1 - 0.05 * ed;
    col[q * 4] = R; col[q * 4 + 1] = G; col[q * 4 + 2] = B; col[q * 4 + 3] = 255;
    Hh[q] = 0.0025 * str / 0.04 + 0.004 * (fbm(x * 9, z * 0.35, 3) - 0.5) + cut * 0.005 * vn(x * 25, z * 25);
    rgh[q * 4 + 1] = cl(0.28 + 0.5 * cut + 0.12 * fe) * 255; rgh[q * 4 + 3] = 255;
  }
  return { map: texData(col, W, H, true), nrm: texData(normalFrom(Hh, W, H, 15.2 / W, 19 / H, 1), W, H, false), rgh: texData(rgh, W, H, false) };
}
function buildNail(dieRel) {
  const NS = 100, NT = 150, pos = [], uv = [], ao = [], idx = [], grid = (dy, aoF) => { const b = pos.length / 3;
    for (let j = 0; j <= NT; j++) for (let i = 0; i <= NS; i++) { const s = i / NS, t = j / NT, { x, z } = nailXZ(s, t), y = nailTop(x, z) + dy; pos.push(x, y, z); uv.push(s, t);
      ao.push(aoF ? lerp(0.5, 1, sm(Math.min(NAIL.hw(z) - Math.abs(x), NAIL.fold(x) - z), 0, 0.8)) * dieAO(dieRel, x, y, z) : 0.8); }
    return b; };
  const T0 = grid(0, true), B0 = grid(-0.45, false);
  for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1;
    idx.push(T0 + a, T0 + b, T0 + a + 1, T0 + a + 1, T0 + b, T0 + b + 1); idx.push(B0 + a, B0 + a + 1, B0 + b, B0 + a + 1, B0 + b + 1, B0 + b); }
  const S0 = pos.length / 3;   // canto del borde libre (t = 0)
  for (let i = 0; i <= NS; i++) { const s = i / NS, { x, z } = nailXZ(s, 0), y = nailTop(x, z); pos.push(x, y, z, x, y - 0.45, z); uv.push(s, 0, s, 0); ao.push(0.9, 0.7); }
  for (let i = 0; i < NS; i++) { const t0 = S0 + i * 2, t1 = t0 + 2; idx.push(t0, t1, t0 + 1, t1, t1 + 1, t0 + 1); }
  for (const s of [0, 1]) { const L0 = pos.length / 3;   // cantos de los lados (se ven solo cerca de la punta, donde la placa ya no va bajo el pliegue)
    for (let j = 0; j <= NT; j++) { const { x, z } = nailXZ(s, j / NT), y = nailTop(x, z); pos.push(x, y, z, x, y - 0.45, z); uv.push(s, j / NT, s, j / NT); ao.push(0.85, 0.6); }
    for (let j = 0; j < NT; j++) { const t0 = L0 + j * 2, t1 = t0 + 2; if (s === 0) idx.push(t0, t0 + 1, t1, t1, t0 + 1, t1 + 1); else idx.push(t0, t1, t0 + 1, t1, t1 + 1, t0 + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aAO', new THREE.Float32BufferAttribute(ao, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const UNA = { U: null, die: null };
function buildUna(env) {
  const U = new THREE.Group(); U.scale.setScalar(MM); U.position.copy(POS.una); UNA.U = U;
  const TG = new THREE.Group(); TG.rotation.x = 0.2; U.add(TG);   // el pulgar, con la uña un poco girada hacia la cámara
  // el dado apoyado en la cresta de la uña (rígido y plano sobre una uña curva: toca por el centro y vuela por los lados)
  // (en vertical, como en el módulo: el lado largo a lo largo de la uña)
  const zc = 5.6, sl = (nailTop(0, zc + 2.5) - nailTop(0, zc - 2.5)) / 5, phi = Math.atan(sl);
  let y0 = -1e9; for (let ix = 0; ix <= 16; ix++) for (let iz = 0; iz <= 16; iz++) { const x = (ix / 16 - 0.5) * DIE.d, z = zc + (iz / 16 - 0.5) * DIE.w * Math.cos(phi); y0 = Math.max(y0, nailTop(x, z) - sl * (z - zc)); }
  const die = makeDie(env); die.G.position.set(0, y0 + 0.004, zc); die.G.rotation.set(-phi, Math.PI / 2, 0); TG.add(die.G); die.G.updateMatrix(); UNA.die = die;
  const dieRel = die.G.matrix.clone().invert();
  const sk = buildThumbSkin(env, dieRel), tx = skinTextures(sk);
  const skin = patch(new THREE.MeshPhysicalMaterial({ map: tx.map, normalMap: tx.nrm, roughnessMap: tx.rgh, roughness: 1, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 0.8, 0.74),
    clearcoat: 0.12, clearcoatRoughness: 0.3, ior: 1.4, specularIntensity: 0.75, envMap: env, envMapIntensity: 0.55 }), { pcss: true, wrap: [0.45, 0.2, 0.13], ao: true, spec: 1.3, nb: [0.7, 0.45, 0.3] });
  const sMesh = new THREE.Mesh(sk.g, skin); sMesh.receiveShadow = true; TG.add(sMesh);
  const nt = nailTextures();
  const nail = patch(new THREE.MeshPhysicalMaterial({ map: nt.map, normalMap: nt.nrm, roughnessMap: nt.rgh, roughness: 1, clearcoat: 0.85, clearcoatRoughness: 0.1, ior: 1.5, specularIntensity: 0.7,
    sheen: 0.15, sheenRoughness: 0.4, sheenColor: new THREE.Color(1, 0.9, 0.86), envMap: env, envMapIntensity: 0.9 }), { pcss: true, wrap: [0.3, 0.14, 0.1], ao: true, spec: 2.3 });
  const nMesh = new THREE.Mesh(buildNail(dieRel), nail); nMesh.receiveShadow = true; TG.add(nMesh);
  const bd = backdrop(400, [0.004, 0.004, 0.0045], [0.012, 0.012, 0.0135], V3(0.2, 0.5, -1)); bd.position.z = 10; U.add(bd);
  const fp = floorPool(400, [0.004, 0.004, 0.0045], [0.08, 0.079, 0.082], 75); fp.position.set(4, -55, -6); U.add(fp);
  return U;
}
// ---------------------------------------------------------------- 3. LA COMPARACIÓN: full frame (36 × 24 mm) junto al del móvil, 12 siluetas y cotas
const FF = { w: 39.0, d: 28.2, h: 0.5, aw: 36, ad: 24, pads: 110, pitch: 0.3, pz: -14, mz: 22 };
let FF_TEX = null;
function ffDieTextures() {   // periferia del dado grande (misma receta que el pequeño, a otra escala)
  if (FF_TEX) return FF_TEX;
  const k = 52, W = Math.round(FF.w * k), H = Math.round(FF.d * k), c = canvas(W, H), g = c.getContext('2d'), m = canvas(W, H), q = m.getContext('2d');
  const X = x => (x + FF.w / 2) * k, Z = z => (z + FF.d / 2) * k, ax = FF.aw / 2, az = FF.ad / 2;
  g.fillStyle = '#2a2833'; g.fillRect(0, 0, W, H); q.fillStyle = 'rgb(0,52,0)'; q.fillRect(0, 0, W, H);
  for (const s of [-1, 1]) { const z0 = s > 0 ? az + 0.2 : -FF.d / 2 + 0.5, z1 = s > 0 ? FF.d / 2 - 0.5 : -az - 0.2;
    for (let x = -ax; x < ax; x += 0.06) { const v = 44 + 10 * h2(Math.round(x * 50), s); g.fillStyle = `rgb(${v},${v - 2},${v + 9})`; g.fillRect(X(x), Z(z0), 0.035 * k, (z1 - z0) * k); }
    for (let b = 0; b < 16; b++) { g.fillStyle = 'rgba(92,80,52,0.35)'; g.fillRect(X(-ax + b * FF.aw / 16 + 0.15), Z(lerp(z0, z1, 0.3)), (FF.aw / 16 - 0.35) * k, (z1 - z0) * 0.35 * k); }
    const x0 = s > 0 ? ax + 0.2 : -FF.w / 2 + 0.4, x1 = s > 0 ? FF.w / 2 - 0.4 : -ax - 0.2;
    for (let z = -az; z < az; z += 0.05) { const v = 40 + 8 * h2(Math.round(z * 50), s + 5); g.fillStyle = `rgb(${v},${v},${v + 7})`; g.fillRect(X(x0), Z(z), (x1 - x0) * k, 0.03 * k); } }
  g.fillStyle = '#121116'; g.fillRect(X(-ax - 0.15), Z(-az - 0.15), (FF.aw + 0.3) * k, (FF.ad + 0.3) * k);
  g.strokeStyle = '#6a6a72'; g.lineWidth = 0.06 * k; g.strokeRect(0.08 * k, 0.08 * k, W - 0.16 * k, H - 0.16 * k);
  for (const p of ffPads()) { g.fillStyle = '#a9a9b0'; g.fillRect(X(p.x - 0.06), Z(p.z - 0.08), 0.12 * k, 0.16 * k); q.fillStyle = 'rgb(0,90,255)'; q.fillRect(X(p.x - 0.06), Z(p.z - 0.08), 0.12 * k, 0.16 * k); }
  FF_TEX = { tex: texOf(c, true, true), mr: texOf(m, false, true) }; return FF_TEX;
}
function ffPads() { const o = []; for (const s of [-1, 1]) for (let i = 0; i < FF.pads; i++) o.push({ x: (i - (FF.pads - 1) / 2) * FF.pitch, z: s * (FF.d / 2 - 0.2), rot: s > 0 ? 0 : Math.PI, side: 0 }); return o; }
// suelo del encapsulado / sustrato: máscara o cerámica con los dedos de oro donde aterrizan los hilos
function padFloorTex(w, d, base, pads, reach, k) {
  const W = Math.round(w * k), H = Math.round(d * k), c = canvas(W, H), g = c.getContext('2d'), m = canvas(W, H), q = m.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, W, H); q.fillStyle = 'rgb(0,110,0)'; q.fillRect(0, 0, W, H);
  for (const p of pads) { const o = V3(0, 0, reach).applyAxisAngle(V3(0, 1, 0), p.rot).add(V3(p.x, 0, p.z)), sz = p.side ? [0.34, 0.13] : [0.13, 0.34];
    g.fillStyle = '#d9b75e'; g.fillRect((o.x - sz[0] / 2 + w / 2) * k, (o.z - sz[1] / 2 + d / 2) * k, sz[0] * k, sz[1] * k); q.fillStyle = 'rgb(0,55,255)'; q.fillRect((o.x - sz[0] / 2 + w / 2) * k, (o.z - sz[1] / 2 + d / 2) * k, sz[0] * k, sz[1] * k); }
  return { tex: texOf(c, true, true), mr: texOf(m, false, true) };
}
const COMP = { C: null, tiles: null, tileCtx: null, tileKey: '', labels: null, ff: null, phone: null };
function buildComp(env) {
  const C = new THREE.Group(); C.scale.setScalar(MM); C.position.copy(POS.comp); COMP.C = C;
  // mesa: gris oscuro mate con un poco de variación, sombra de contacto pintada (oclusión ambiental) bajo cada pieza
  const ao = canvas(1024, 1024), g = ao.getContext('2d'), sc = 1024 / 400, P = (x) => (x + 200) * sc;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  const blob = (x, z, w, d, blur, a) => { g.filter = `blur(${blur}px)`; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(P(x - w / 2), P(z - d / 2), w * sc, d * sc); g.filter = 'none'; };
  blob(0, FF.pz, 46.5, 38, 2, 0.7); blob(0, FF.pz, 50, 42, 9, 0.35); blob(0, FF.mz, 13.6, 11.4, 1.5, 0.6); blob(0, FF.mz, 16, 14, 6, 0.3);
  const sp = canvas(512, 512), h = sp.getContext('2d'), im = h.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) { const x = i % 512, y = (i / 512) | 0, v = 30 + 7 * fbm(x / 40, y / 40, 4) + 4 * h2(x, y); im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v + 1; im.data[i * 4 + 3] = 255; }
  h.putImageData(im, 0, 0); const spT = texOf(sp, true, true); spT.wrapS = spT.wrapT = THREE.RepeatWrapping; spT.repeat.set(3, 3);
  const aoT = texOf(ao, false, true);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), patch(new THREE.MeshPhysicalMaterial({ map: spT, aoMap: aoT, aoMapIntensity: 1, roughness: 0.66,
    specularIntensity: 0.5, envMap: env, envMapIntensity: 0.55 }), { pcss: true }));
  table.receiveShadow = true; C.add(table);
  // el full frame: base cerámica, paredes, anillo de oro, dado con zona activa, hilos y cristal
  const cer = patch(new THREE.MeshPhysicalMaterial({ color: 0x1f1d1c, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, envMap: env }), { pcss: true });
  const fl = padFloorTex(40.4, 31, '#24211f', ffPads(), 0.9, 40), floor = patch(new THREE.MeshPhysicalMaterial({ map: fl.tex, roughnessMap: fl.mr, metalnessMap: fl.mr, roughness: 1, metalness: 1, envMap: env }), { pcss: true });
  const F = new THREE.Group(); F.position.z = FF.pz; C.add(F); COMP.ff = F;
  const base = new THREE.Mesh(new THREE.BoxGeometry(46, 1.6, 37.5), cer); base.position.y = 0.8; F.add(base);
  const fpl = new THREE.Mesh(new THREE.PlaneGeometry(40.4, 31).rotateX(-Math.PI / 2), floor); fpl.position.y = 1.602; F.add(fpl);
  const rr = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const frame = (w, d, iw, id, hh, r1, r2) => { const s = rr(w, d, r1); s.holes.push(rr(iw, id, r2)); return new THREE.ExtrudeGeometry(s, { depth: hh, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2); };
  const walls = new THREE.Mesh(frame(46, 37.5, 40.4, 31, 1.4, 1.2, 0.5), cer); walls.position.y = 1.6; F.add(walls);
  const gold = patch(new THREE.MeshPhysicalMaterial({ color: 0xf1c67a, metalness: 1, roughness: 0.28, envMap: env }), { pcss: true });
  const ring = new THREE.Mesh(frame(42.6, 33.2, 40.4, 31, 0.04, 0.8, 0.5), gold); ring.position.y = 3.0; F.add(ring);
  const T = ffDieTextures(), side = patch(new THREE.MeshPhysicalMaterial({ color: 0x3a3a40, roughness: 0.5, metalness: 0.2, envMap: env }), { pcss: true });
  const top = patch(new THREE.MeshPhysicalMaterial({ map: T.tex, roughnessMap: T.mr, metalnessMap: T.mr, roughness: 1, metalness: 1, clearcoat: 0.6, clearcoatRoughness: 0.06, envMap: env }), { pcss: true });
  const die = new THREE.Mesh(new THREE.BoxGeometry(FF.w, FF.h, FF.d), [side, side, top, side, side, side]); die.position.y = 1.6 + 0.02 + FF.h / 2; F.add(die);
  const A = activeMaterial(env, 5.9, [6000, 4000]); A.u.uSig.value = 0.02; A.u.uDiffK.value = 0.12;
  const act = new THREE.Mesh(new THREE.PlaneGeometry(FF.aw, FF.ad).rotateX(-Math.PI / 2), A.m); act.position.y = 1.62 + FF.h + 0.0015; F.add(act); A.mesh = act;
  const Wf = wires(env, ffPads(), FF.h + 0.02, 0.9); Wf.position.y = 1.62 + FF.h; F.add(Wf);
  const coverM = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.35, iridescenceIOR: 1.38, iridescenceThicknessRange: [220, 380],
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMap: env, envMapIntensity: 0.9 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(41.8, 0.5, 32.4), coverM); cover.position.y = 3.04 + 0.25; cover.renderOrder = 2; F.add(cover);
  // el del móvil: el mismo dado sobre su sustrato con hilos
  const M = new THREE.Group(); M.position.z = FF.mz; C.add(M); COMP.phone = M;
  const st = padFloorTex(13.4, 11.2, '#121c17', diePads(), 0.85, 120), edge = patch(new THREE.MeshPhysicalMaterial({ color: 0x3b3826, roughness: 0.75, envMap: env }), { pcss: true });
  const smask = patch(new THREE.MeshPhysicalMaterial({ map: st.tex, roughnessMap: st.mr, metalnessMap: st.mr, roughness: 1, metalness: 1, clearcoat: 0.8, clearcoatRoughness: 0.22, envMap: env }), { pcss: true });
  const sub = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.4, 11.2), [edge, edge, smask, edge, edge, edge]); sub.position.y = 0.2; M.add(sub);
  const d2 = makeDie(env); d2.G.position.y = 0.42; M.add(d2.G); COMP.phoneDie = d2;
  const W2 = wires(env, diePads(), DIE.h + 0.02, 0.85); W2.position.y = 0.42 + DIE.h; M.add(W2);
  C.traverse(o => { if (o.isMesh && o !== cover) { o.castShadow = o !== table; o.receiveShadow = true; } });
  // las 12 siluetas (4 × 3 = 39,2 × 21,9 mm: misma superficie que 36 × 24 con un 1 % de diferencia) encima del cristal
  const tc = canvas(2048, Math.round(2048 * 21.9 / 39.2)), tt = texOf(tc, true, true);
  COMP.tiles = new THREE.Mesh(new THREE.PlaneGeometry(39.2, 21.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, toneMapped: false }));
  COMP.tiles.position.set(0, 3.6, FF.pz); COMP.tiles.renderOrder = 5; C.add(COMP.tiles); COMP.tileCtx = { c: tc, t: tt };
  // cotas de ingeniería en la mesa: «36 × 24 mm» y «9,8 × 7,3 mm» (texto blanco limpio, sin brillos)
  const lc = canvas(2000, 1280), lk = 40, LX = x => (x + 25) * lk, LZ = z => (z - 4) * lk, lg = lc.getContext('2d');
  const dim = (x0, x1, zObj, zLine, txt) => { lg.strokeStyle = '#fff'; lg.fillStyle = '#fff'; lg.lineCap = 'butt';
    lg.lineWidth = 0.09 * lk; for (const x of [x0, x1]) { lg.beginPath(); lg.moveTo(LX(x), LZ(zObj + 0.6)); lg.lineTo(LX(x), LZ(zLine + 1.0)); lg.stroke(); }
    lg.lineWidth = 0.13 * lk; lg.beginPath(); lg.moveTo(LX(x0), LZ(zLine)); lg.lineTo(LX(x1), LZ(zLine)); lg.stroke();
    for (const [x, s] of [[x0, 1], [x1, -1]]) { lg.beginPath(); lg.moveTo(LX(x), LZ(zLine)); lg.lineTo(LX(x + s * 1.3), LZ(zLine - 0.36)); lg.lineTo(LX(x + s * 1.3), LZ(zLine + 0.36)); lg.closePath(); lg.fill(); }
    lg.font = `600 ${Math.round(2.7 * lk)}px Inter, Arial`; lg.textAlign = 'center'; lg.textBaseline = 'top'; lg.fillText(txt, LX((x0 + x1) / 2), LZ(zLine + 0.9)); };
  COMP.drawLabels = () => { lg.clearRect(0, 0, lc.width, lc.height); dim(-FF.aw / 2, FF.aw / 2, FF.pz + 37.5 / 2, FF.pz + 37.5 / 2 + 2.4, '36 × 24 mm'); dim(-DIE.aw / 2, DIE.aw / 2, FF.mz + 5.6, FF.mz + 5.6 + 2.2, '9,8 × 7,3 mm'); COMP.labels.material.map.needsUpdate = true; };
  COMP.labels = new THREE.Mesh(new THREE.PlaneGeometry(50, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texOf(lc, true, true), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  COMP.labels.position.set(0, 0.03, 4 + 16); COMP.labels.renderOrder = 5; C.add(COMP.labels);
  const bd = backdrop(250, [0.003, 0.003, 0.0033], [0.02, 0.02, 0.022], V3(0, 0.3, -1)); C.add(bd);
  return C;
}
function drawTiles(tile) {
  const n = tile * 12, key = n.toFixed(3); if (key === COMP.tileKey) return; COMP.tileKey = key;
  const { c, t } = COMP.tileCtx, g = c.getContext('2d'), k = c.width / 39.2; g.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 12; i++) { const a = cl(n - i); if (a <= 0) continue; const cx = (i % 4) * 9.8 + 4.9, cz = Math.floor(i / 4) * 7.3 + 3.65, sc = lerp(1.06, 1, eo(a));
    g.globalAlpha = a; g.strokeStyle = '#fff'; g.lineWidth = 0.16 * k; g.strokeRect((cx - 4.9 * sc) * k + g.lineWidth / 2, (cz - 3.65 * sc) * k + g.lineWidth / 2, 9.8 * sc * k - g.lineWidth, 7.3 * sc * k - g.lineWidth);
    g.fillStyle = '#fff'; g.font = `600 ${Math.round(2.4 * k)}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), cx * k, cz * k); }
  g.globalAlpha = 1; t.needsUpdate = true;
}
// ---------------------------------------------------------------- luces del estudio (por decorado), cámara y estado
const D2R = Math.PI / 180;
const B = { G: null, ready: false, shown: false, saved: null, fade: null, shSet: '', F1: null, F2: null, W2: null };
const LT = { key: null, kick: null };
// direcciones (desde el sujeto hacia la luz): principal arriba-izquierda-delante (con sombra suave), recorte detrás a la derecha
// (colocado para que la red del sensor difracte hacia la cámara) y una tira detrás a la izquierda (solo reflejos y difracción)
const SETS = {
  modulo: { c: () => POS.modulo.clone().add(V3(0, 0.014, 0)), key: V3(-0.45, 0.8, 0.4), kick: V3(0.566, 0.616, -0.547), strip: V3(-0.85, 0.3, -0.45), half: 0.042, kI: 2.7, kickI: 2.3 },
  una: { c: () => UNA.dieWorld.clone(), key: V3(-0.75, 0.55, 0.36), kick: V3(0.62, 0.5, -0.6), strip: V3(-0.85, 0.3, -0.45), half: 0.026, kI: 3.1, kickI: 2.2, difFrom: 'modulo' },
  comp: { c: () => POS.comp.clone().add(V3(0, 0.002, 0.004)), key: V3(-0.42, 0.82, 0.38), kick: V3(0.5, 0.746, -0.44), strip: V3(-0.85, 0.3, -0.45), half: 0.045, kI: 2.6, kickI: 2.0 },
};
function lightSet(name) {
  const C = SETS[name], c = C.c();
  for (const [l, d, I] of [[LT.key, C.key, C.kI], [LT.kick, C.kick, C.kickI]]) { l.position.copy(c).addScaledVector(d.clone().normalize(), 0.3); l.target.position.copy(c); l.intensity = I; l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
  const sc = LT.key.shadow.camera;
  if (B.shSet !== name) { sc.left = -C.half; sc.right = C.half; sc.top = C.half; sc.bottom = -C.half; sc.near = 0.18; sc.far = 0.45; sc.updateProjectionMatrix(); B.shSet = name; }
  const th = Math.tan(0.22); SH.uShK.value = (sc.far - sc.near) * th / (2 * C.half); SH.uShMaxR.value = 0.012 * th / (2 * C.half); SH.uShMinR.value = 1.6 / 2048;
}
// (en la uña, la difracción usa las luces del módulo puestas en el marco del dado: así el corte por coincidencia del chip a la uña
//  conserva el mismo arcoíris en el mismo sitio, y luego cambia solo al alejarse la cámara)
function activeUpdate(A, cam, set, p) {
  const C = SETS[set], D = C.difFrom && B.Rrel ? SETS[C.difFrom] : C, mw = A.mesh.matrixWorld, vi = cam.matrixWorldInverse;
  A.u.uGx.value.set(1, 0, 0).transformDirection(mw).transformDirection(vi); A.u.uGy.value.set(0, 0, -1).transformDirection(mw).transformDirection(vi);
  [D.key, D.kick, D.strip].forEach((d, i) => { const v = A.u.uDL.value[i].copy(d).normalize(); if (D !== C) v.transformDirection(B.Rrel); v.transformDirection(vi); });
  A.u.uDC.value[0].set(1, 0.96, 0.92).multiplyScalar(D.kI * 0.22); A.u.uDC.value[1].set(1, 1, 1).multiplyScalar(D.kickI * 0.5); A.u.uDC.value[2].set(0.95, 0.97, 1).multiplyScalar(0.35);
  A.u.uMosaic.value = p.bayer; A.u.uQuad.value = p.quad ? 1 : 0;
}
const _b = new THREE.Box3();
function nearFor(root, cam) { let d = 1e9; root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh || o.userData.bd || !o.visible || !o.geometry) return; _b.setFromObject(o); d = Math.min(d, _b.distanceToPoint(cam.position)); }); return d; }
const isVis = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
// encuadres: órbita {c (a dónde mira), az, el, d} → [px, py, pz, lx, ly, lz, fov]
const camOrbit = (o, fov = 30) => [o.c.x + o.d * Math.sin(o.az) * Math.cos(o.el), o.c.y + o.d * Math.sin(o.el), o.c.z + o.d * Math.cos(o.az) * Math.cos(o.el), o.c.x, o.c.y, o.c.z, fov];
const orbitOf = (p, c) => { const v = p.clone().sub(c), d = v.length(); return { c: c.clone(), az: Math.atan2(v.x, v.z), el: Math.asin(v.y / d), d }; };
const lerpOrbit = (A, B2, k) => ({ c: A.c.clone().lerp(B2.c, k), az: lerp(A.az, B2.az, k), el: lerp(A.el, B2.el, k), d: lerp(A.d, B2.d, k) });
// el mismo encuadre relativo a un dado (para el corte por coincidencia del módulo a la uña)
function orbitF(dieG) { const m = dieG.matrixWorld.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)), az = -12 * D2R, el = 56 * D2R, d = 75;   // (sin el giro de 90° del dado)
  return orbitOf(V3(d * Math.sin(az) * Math.cos(el), DIE.h + d * Math.sin(el), d * Math.cos(az) * Math.cos(el)).applyMatrix4(m), V3(0, DIE.h, -2.5).applyMatrix4(m)); }
// tiempos (segundos desde el corte al sensor) sacados de la voz (historia.js); si no están, los de tiempos.json de hoy
// (se leen de tiempos.json con la palabra exacta: en historia.js T.una cae en «una», no en «uña», porque las dos se normalizan igual)
function tlFromLines(lines) {
  const w = lines[2].words, find = re => { for (const x of w) if (re.test(x.w)) return x.start - 0.03; return NaN; };
  const d1 = typeof HT_T.d1 === 'number' && isFinite(HT_T.d1) ? HT_T.d1 : (lines[1].end + lines[2].start) / 2 + 0.06, d2 = (lines[2].end + lines[3].start) / 2;
  const o = { sensor: find(/^sensor/i) - d1, una: find(/^uña/i) - d1, n12: find(/^12/) - d1, camara: find(/^cámara/i) - d1, fin: d2 - d1 };
  return Object.values(o).every(v => isFinite(v)) ? o : null;
}
function TLs() {
  if (B.TL) return B.TL;
  const T = HT_T || {}, ok = v => typeof v === 'number' && isFinite(v);
  if (!ok(T.d1) || !ok(T.una)) return { sensor: 0.32, una: 2.09, n12: 3.08, camara: 5.08, fin: 6.3 };
  return { sensor: T.sensor - T.d1, una: T.una - T.d1, n12: T.n12 - T.d1, camara: T.camara - T.d1, fin: ok(T.d2) ? T.d2 - T.d1 : 6.3 };
}
// la historia: todo sale de tLocal
function storyParams(tl) {
  const L = TLs(), set = tl < L.una ? 'modulo' : tl < L.n12 ? 'una' : 'comp';
  return { set, explode: seg(tl, L.sensor - 0.02, L.sensor + 1.0), lift: sm(tl, L.sensor + 0.98, L.una - 0.15), bayer: 1, tile: seg(tl, L.n12 + 0.04, L.n12 + 1.42),
    labels: sm(tl, L.camara - 0.03, L.camara + 0.45), fade: Math.max(1 - sm(tl, 0, 0.4), sm(tl, L.fin - 0.33, L.fin - 0.02)) };
}
export function sensorCam(tl) {
  if (!B.ready) return [0, -49.8, 0.2, 0, -50, 0, 30];
  const L = TLs();
  if (tl < L.una) {   // el módulo en tres cuartos (giro lento) → se acerca al dado mientras las lentes se van
    const A0 = { c: SETS.modulo.c(), az: -31 * D2R, el: 21 * D2R, d: 0.125 }, A1 = { c: SETS.modulo.c(), az: -24 * D2R, el: 24 * D2R, d: 0.112 };
    const a = lerpOrbit(A0, A1, sm(tl, 0, L.sensor + 1.0));
    return camOrbit(tl < L.sensor + 0.98 ? a : lerpOrbit(a, B.F1, sm(tl, L.sensor + 0.98, L.una - 0.02)));
  }
  if (tl < L.n12) {   // corte al mismo encuadre sobre la uña → se aleja y se ve el pulgar
    const Wd = { ...B.W2, az: B.W2.az + 3 * D2R * seg(tl, L.una, L.n12) };
    return camOrbit(lerpOrbit(B.F2, Wd, eo(seg(tl, L.una, L.una + 0.7))));
  }
  const k = seg(tl, L.n12, L.fin);   // la comparación: acercamiento lento
  return camOrbit({ c: SETS.comp.c(), az: lerp(-3, 2, k) * D2R, el: lerp(63, 65, k) * D2R, d: lerp(0.205, 0.186, ss(k)) });
}
export const SENSOR_CAMS = {};
export const SENSOR_T = TLs;

export async function buildSensor(S) {
  try {
    try { await document.fonts.load('600 64px Inter'); } catch (e) { /* sin Inter: Arial */ }
    try { B.TL = tlFromLines(await (await fetch('../tiempos.json')).json()); } catch (e) { B.TL = null; }
    const env = studioEnv(S.renderer), G = new THREE.Group(); G.name = 'sensor'; G.visible = false; B.G = G;
    G.add(buildModulo(env), buildUna(env), buildComp(env)); COMP.drawLabels();
    LT.key = new THREE.DirectionalLight(0xfff2e6, 2.7); LT.kick = new THREE.DirectionalLight(0xf4f7ff, 2.2);
    LT.key.castShadow = true; LT.key.shadow.mapSize.set(2048, 2048); LT.key.shadow.bias = -0.0002; LT.key.shadow.normalBias = 0.00001;
    G.add(LT.key, LT.key.target, LT.kick, LT.kick.target);
    const fade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { op: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float op; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, op); }' }));
    fade.frustumCulled = false; fade.renderOrder = 1000; B.fade = fade; G.add(fade);
    G.traverse(o => o.layers.set(LAYER));
    G.updateMatrixWorld(true);
    UNA.dieWorld = V3(0, DIE.h, 0).applyMatrix4(UNA.die.G.matrixWorld);
    B.F1 = orbitF(MOD.die.G); B.F2 = orbitF(UNA.die.G);
    B.Rrel = UNA.die.G.matrixWorld.clone().multiply(MOD.die.G.matrixWorld.clone().invert());   // del marco del dado del módulo al de la uña
    B.W2 = { c: UNA.dieWorld.clone().add(V3(0, 0, 0.003)), az: -10 * D2R, el: 47 * D2R, d: 0.155 };
    const actC = V3(1.3, DIE.h, -0.7).applyMatrix4(MOD.die.G.matrixWorld);
    Object.assign(SENSOR_CAMS, {
      modulo: camOrbit({ c: SETS.modulo.c(), az: -26 * D2R, el: 22 * D2R, d: 0.118 }),       // s: { show: 1, explode: 1 }
      chip: camOrbit(B.F1),                                                                     // s: { show: 1, explode: 1, lift: 1 }
      una: camOrbit(B.W2),                                                                      // s: { show: 1, thumb: 1 }
      comparacion: camOrbit({ c: SETS.comp.c(), az: 0, el: 64 * D2R, d: 0.195 }),             // s: { show: 1, ff: 1, tile: 1, labels: 1 }
      bayer: camOrbit({ c: actC, az: -15 * D2R, el: 60 * D2R, d: 0.00012 }),                  // s: { show: 1, explode: 1, lift: 1, bayer: 1 }
    });
    for (const k in SENSOR_CAMS) SENSOR_CAMS[k] = SENSOR_CAMS[k].map(v => Math.round(v * 1e7) / 1e7);
    B.ready = true;
    if (window.SENSOR_DEBUG) console.error('ERROR? (aviso) SENSOR_CAMS ' + JSON.stringify(SENSOR_CAMS));
  } catch (e) { console.error('ERROR sensor build ' + (e.stack || e)); throw e; }
}
function hide(S) {
  if (!B.shown) return; B.shown = false; const v = B.saved;
  B.G.visible = false; S.cam.layers.mask = v.mask; S.cam.near = v.near; S.cam.far = v.far; S.cam.updateProjectionMatrix();
  S.scene.background = v.bg; if (S.movil && S.movil.cam) S.movil.cam.layers.mask = v.pmask;
}
function showOn(S) {
  if (B.shown) return; B.shown = true;
  B.saved = { mask: S.cam.layers.mask, near: S.cam.near, far: S.cam.far, bg: S.scene.background, pmask: S.movil && S.movil.cam ? S.movil.cam.layers.mask : 1 };
  if (!B.G.parent) S.scene.add(B.G);
  B.G.visible = true; S.cam.layers.set(LAYER); S.cam.children.forEach(c => c.traverse(o => o.layers.enable(LAYER)));   // (el fundido de main.js va pegado a la cámara)
  S.scene.background = new THREE.Color(0, 0, 0);
  if (S.movil && S.movil.cam) S.movil.cam.layers.set(31);   // la vista en directo del móvil no se ve aquí: que no pinte la calle en balde
}
export function sensorAt(S, t, s) {
  if (!B.ready) return;
  try {
    if (!s || !s.show) { hide(S); return; }
    showOn(S);
    const cam = S.cam; let p;
    if (s.t !== undefined && s.t !== null) { p = storyParams(s.t); const c = sensorCam(s.t); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.fov = c[6]; }
    else { const set = s.set === 'comparacion' ? 'comp' : s.set || ((s.ff > 0 || s.tile > 0 || s.labels > 0) ? 'comp' : s.thumb > 0 ? 'una' : 'modulo');
      p = { set, explode: s.explode || 0, lift: s.lift || 0, bayer: s.bayer || 0, tile: s.tile || 0, labels: s.labels || 0, fade: s.fade || 0 }; }
    p.quad = !!s.quad;
    MOD.M.visible = p.set === 'modulo'; UNA.U.visible = p.set === 'una'; COMP.C.visible = p.set === 'comp';
    if (p.set === 'modulo') moduloAt(p.explode, p.lift);
    COMP.tiles.visible = p.tile > 0.001; if (COMP.tiles.visible) drawTiles(p.tile);
    COMP.labels.visible = p.labels > 0.003; COMP.labels.material.opacity = cl(p.labels);
    lightSet(p.set);
    cam.updateMatrixWorld();
    const root = p.set === 'modulo' ? MOD.M : p.set === 'una' ? UNA.U : COMP.C;
    cam.near = cl(nearFor(root, cam) * 0.5, 2e-6, 0.01); cam.far = 1.2; cam.updateProjectionMatrix();
    for (const A of ACTIVE) if (A.mesh && isVis(A.mesh)) activeUpdate(A, cam, p.set, p);
    B.fade.material.uniforms.op.value = cl(p.fade); B.fade.visible = p.fade > 0.001;
  } catch (e) { console.error('ERROR sensor ' + (e.stack || e)); }
}
