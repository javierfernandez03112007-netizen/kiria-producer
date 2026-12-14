// «IA en el espacio»: EL TERMO (frases 3 y 6). Un termo de acero inoxidable de los de toda la vida, sin marca ni letras, que flota en
// órbita: cuerpo de acero cepillado en círculos (como sale del torno), hombro y cuello más estrechos, labio enrollado, vaso-tapón con
// una banda estriada para agarrarlo, tapón interior de plástico negro con su rosca y su junta, y un aro de goma en la base. Por dentro, de
// verdad: dos paredes de acero soldadas en el labio (la de dentro plateada por fuera, como un espejo) con el hueco de VACÍO entre ellas,
// el café con su menisco y una línea de crema, la boca con su rosca de plástico y el fondo con su tapa y su cámara de aire.
// Todo son perfiles cerrados con las esquinas redondeadas girados en DOS MITADES (delante z ≥ 0, detrás z ≤ 0) más sus caras de corte
// (planas, en z = 0): lo que se ve cortado es geometría de verdad (profundidad y sombras buenas), no un truco de recorte. Las roscas son
// hélices a derechas de 5 mm de paso: el tapón sube exactamente por ellas.
//   import { crearTermo } from './termo.js';
//   const TT = crearTermo(THREE, MT, TM);   scene.add(TT.grupo);   TT.set({ tapon, corte, ... })   (barato: llamable en cada subfotograma)
//   TT.grupo     origen = centro del cuerpo; eje = +y local (boca arriba). Cuerpo 0,30 m (−0,151 → +0,150), con tapón 0,32 m; Ø 0,09 m
//   TT.eje       (0, 1, 0)
//   TT.anclas    (metros, en el grupo) boca (centro de la boca, en el labio), tapon (centro del tapón: se mueve con set), cafe (centro de la
//                cara cortada del café), vacio (en el hueco de vacío de la cara cortada, lado +x) y vacioIzq (lado −x), paredDentro,
//                paredFuera (en la cara cortada, lado +x), fondo, arriba (lo más alto del tapón cerrado), garganta (dentro del cuello)
//   TT.medidas   alto, altoConTapon, radio, radioBoca, yBoca, yCafe, hueco (m)
//   TT.materiales / TT.temps   por si hay que retocar algo desde fuera
//   TT.realce    uniformes ({ value }) del realce del acero de fuera, para que se lea a contraluz (el amanecer de la frase 3): entorno
//                (1,8: reflejo del entorno ×), borde (1,3: los cantos cogen lo que hay alrededor), luz (1,2: dos luces suaves pegadas a la
//                cámara, arriba a la izquierda y a la derecha, sin sombras, solo para este acero: las rayas del cepillado y el disco torneado
//                del tapón). 1, 0, 0 = acero «de verdad» (solo el Sol y la Tierra: a contraluz sale casi negro). No tocan la vista térmica
//   TT.triangulos ≈ 125.000 (las dos mitades y las caras del corte)
// set(estado): números (los que faltan valen lo de por defecto; el resultado depende solo de ellos, en cualquier orden). Solo mueve,
// enciende/apaga y cambia uniformes: nada se crea dentro.
//   tapon        0–1 (0)     0–0,6: el tapón se desenrosca (2 vueltas a izquierdas vistas desde arriba, subiendo 1 cm por la rosca: en
//                            0,5–0,6 asoma la rosca del cuello bajo el vaso); 0,6–1: se suelta, sale recto de la boca y se aleja girando
//                            despacio y volcándose (en 1 está ≈ 0,28 m más arriba y 0,22 m de lado, con 1,4 vueltas más y 50° de vuelco)
//   taponRumbo   rad (0)     hacia dónde se aleja el tapón, girando alrededor de +y: 0 = hacia +x, π/2 = hacia −z, π = hacia −x …
//   corte        0–1 (0)     el termo cortado por la mitad (plano z = 0; el corte mira a +z: la cámara, en +z). Con 0 < corte < 1 la mitad
//                            de delante se despega (0–0,3), se desliza de lado girando y se va (en ≈ 0,45 ya no tapa nada); en 1 ya no
//                            está y queda el corte limpio: café, crema, pared de dentro, hueco de vacío, pared de fuera, tapón y vaso
//   corteLado    ±1 (1)      hacia qué lado se va la mitad de delante (+x / −x)
//   termicoCafe  0–1 (0,92)  temperatura del café en la vista térmica (TM.U.term = 1): la pared de dentro va 0,1 por debajo y se enfría
//                            hacia el cuello; la de fuera, fría (0,12), algo más templada en el cuello por donde se escapa el calor (hasta
//                            0,4 en el labio); el tapón 0,25–0,55; lo que da al hueco de vacío es espejo (emite casi nada) y sale negro
//   boca         0–1 (1)     1 = por dentro todo negro (ni el Sol ni el reflejo de la Tierra llegan dentro: para meterse por la boca con la
//                            cámara y que el plano se funda a negro); 0 = luz de verdad (el Sol si entra por la boca; del entorno casi
//                            nada, cuanto más hondo menos); con el corte se va iluminando (corte = 1: luz normal, sea cual sea boca)
//   olas         s (0)       tiempo del meneo del café (≈ 1 mm, dos modos lentos); 0 = quieto
//   cafe         0/1 (1)     0 = sin café (para poner otra cosa en su sitio, p. ej. los chips)
// Ojo (para el director): con el termo de cerca, r.sombra.sesgo ≈ 0,0012–0,0025 × escala del grupo (el 0,02 del núcleo es para piezas
// de metros: aquí movería las sombras 2 cm). En la vista térmica la luz no cuenta (la paleta sustituye al color), así que ahí da igual.
// El corte está pensado con tapon = 0 (si no, la mitad del tapón gira con él).
export function crearTermo(THREE, MT, TM) {
  const PI = Math.PI, TAU = 2 * PI, MM = 0.001;
  const PASO = 5;                 // paso de las roscas (mm): 2 vueltas = 1 cm
  const YT = 130;                 // centro del tapón cerrado (mm): su origen
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const eio = t => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  // punto clave de un perfil (mm): f > 0 radio del redondeo, 0 esquina viva, < 0 punto suave; m = material del tramo que SALE de él
  // (null = no se pinta: queda tapado; 'eje' = sobre el eje); T = [A, B]: temperatura de la cara cortada = A + B · café
  const k = (r, y, f, m, T = [0, 0], o = {}) => ({ r, y, f, m, A: T[0], B: T[1], w: o.w ?? 0, ao: o.ao ?? 1 });
  // temperaturas (y en mm, cerrado)
  const Tfuera = y => [y < 60 ? 0.12 : 0.12 + 0.003111 * (y - 60), 0];                 // pared de fuera: fría; el cuello, templado
  const Tdentro = y => { const u = cl((y - 80) / 67); return [0.42 * u - 0.1 * (1 - u), 1 - u]; };   // pared de dentro: café − 0,1
  const Tinserto = y => [1.444 - 0.00698 * y, 0];                                       // la rosca de la boca: 0,6 abajo, 0,42 arriba
  const Ttapon = y => [0.55 - 0.30 * (y - 122.5) / 48.1, 0];                            // tapón: 0,55 abajo (vapor), 0,25 arriba
  const Tcafe = y => [0.03 * (y + 36) / 97, 1];                                         // café: un pelín más caliente arriba
  const Cte = v => [v, 0];

  // ---------------------------------------------------------------- uniformes y texturas (una vez)
  const U = { ola: { value: new THREE.Vector4(0, 0, 0.035, 0.0645) }, tc: { value: 0.92 },
    // realce del acero de fuera (para que se lea a contraluz, en el amanecer de la frase 3): reflejo del entorno × entorno; borde =
    // Fresnel de lo que hay alrededor (muy difuminado, medio desaturado) en los cantos; luz = dos luces suaves pegadas a la cámara (arriba
    // a la izquierda y a la derecha, sin sombras), solo para el acero de fuera: las rayas de brillo del cepillado y el disco del tapón
    entorno: { value: 1.8 }, borde: { value: 1.3 }, luz: { value: 1.2 } };
  // oclusión por profundidad (aoMap por uv1.x = cuánta luz del entorno llega): con scene.environment, envMapIntensity no vale (r170)
  const texAO = (() => {
    const N = 256, d = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = i; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, N, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.channel = 1; t.needsUpdate = true; return t;
  })();
  // burbujitas de la crema (mapa de normales)
  const texBurbujas = (() => {
    const S = 128; let a = 9871; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    const H = new Float32Array(S * S);
    for (let n = 0; n < 260; n++) {
      const cx = rnd() * S, cy = rnd() * S, rr = 1.0 + rnd() * rnd() * 4.5, R = Math.ceil(rr);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const d = Math.hypot(dx + (cx % 1), dy + (cy % 1)) / rr; if (d >= 1) continue;
        const x = ((Math.floor(cx) + dx) % S + S) % S, y = ((Math.floor(cy) + dy) % S + S) % S;
        H[y * S + x] -= Math.sqrt(1 - d * d) * rr * 0.35;
      }
    }
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const hx = H[y * S + (x + 1) % S] - H[y * S + (x - 1 + S) % S], hy = H[((y + 1) % S) * S + x] - H[((y - 1 + S) % S) * S + x];
      const nx = -hx * 0.6, ny = -hy * 0.6, l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
      im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.anisotropy = 4; return t;
  })();

  // ---------------------------------------------------------------- materiales (clones: cada uno con su temperatura)
  const P = o => new THREE.MeshPhysicalMaterial(o);
  // acero cepillado en círculos: las rayas del roughnessMap van a lo largo de u (alrededor) y el brillo se estira a lo largo del eje
  // (anisotropía girada 90°): la raya de luz del cilindro sale fina y nítida, como en un termo de verdad
  // (rugosidad × el mapa de rayas, que vale ≈ 0,47: 0,7 → ≈ 0,33, satinado; el 0,3 de MT.acero daría un espejo que solo refleja el negro)
  const acero = (o = {}) => { const m = MT.acero.clone(); m.anisotropyRotation = PI / 2; m.roughness = 0.7; return Object.assign(m, o); };
  const plast = (o = {}) => Object.assign(MT.goma.clone(), { color: new THREE.Color(0x161616), roughness: 0.46 }, o);
  const M = {
    cuerpo: acero(), cuello: acero(), vaso: acero(),
    fondo: acero({ roughness: 0.85 }),
    interior: P({ color: new THREE.Color(0.66, 0.67, 0.69), metalness: 1, roughness: 0.3, aoMap: texAO }),      // dentro del termo
    plata: P({ color: new THREE.Color(0.97, 0.96, 0.93), metalness: 1, roughness: 0.05, aoMap: texAO }),        // espejo del vacío
    gap: P({ color: new THREE.Color(0.78, 0.79, 0.81), metalness: 1, roughness: 0.12, aoMap: texAO }),          // el otro lado del vacío
    inserto: plast({ aoMap: texAO }), plastico: plast(), tapon: plast(),
    junta: Object.assign(MT.goma.clone(), { color: new THREE.Color(0x0c0c0c), roughness: 0.62 }),
    pie: Object.assign(MT.goma.clone(), { color: new THREE.Color(0x111111), roughness: 0.8 }),
    crema: P({ color: new THREE.Color(0x9a6a40), roughness: 0.5, metalness: 0, normalMap: texBurbujas, normalScale: new THREE.Vector2(0.5, 0.5), aoMap: texAO }),
    // caras del corte: acero recién cortado (satinado, con algo de difuso para que se lea aunque refleje el negro del espacio), plástico,
    // café y crema
    corteAcero: P({ color: new THREE.Color(0.60, 0.61, 0.63), metalness: 0.55, roughness: 0.9, roughnessMap: MT.acero.roughnessMap }),
    cortePlast: P({ color: new THREE.Color(0x232323), metalness: 0, roughness: 0.62 }),
    corteCafe: P({ color: new THREE.Color(0x2e1709), metalness: 0, roughness: 0.2 }),
    corteCrema: P({ color: new THREE.Color(0xa87444), metalness: 0, roughness: 0.55, normalMap: texBurbujas, normalScale: new THREE.Vector2(0.5, 0.5) }),
  };
  const base = { interior: M.interior.color.clone(), crema: M.crema.color.clone() };
  const temps = {};
  // parche propio (antes que el térmico): las caras del corte llevan su temperatura por vértice (aTA + aTB · café) y la meten en z
  // (≤ 0,01 mm, invisible) para que TM.termizar la lea con grad = [0, 0, 1, 1e5]; el café y la crema, el meneo de la superficie;
  // negro: lo que da al hueco de vacío (espejo: no emite) sale NEGRO en la vista térmica. Ese trozo va detrás del bloque de TM.termizar
  // (su replace mete su bloque justo detrás de '#include <opaque_fragment>', delante del nuestro) y usa sus uniformes (uTerm, uPlano…)
  function prepara(key, temp, o = {}) {
    const m = M[key];
    if (o.corte || o.olas || o.negro || o.acero) {
      m.onBeforeCompile = sh => {
        if (o.olas) sh.uniforms.uOla = U.ola;
        if (o.corte) sh.uniforms.uTc = U.tc;
        if (o.acero) {
          Object.assign(sh.uniforms, { uEntornoT: U.entorno, uBordeT: U.borde, uLuzT: U.luz });
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
              uniform float uEntornoT, uBordeT, uLuzT;`)
            .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
              {
                if ( uLuzT > 0.0 ) {
                  IncidentLight luzR; luzR.visible = true;
                  luzR.direction = normalize( vec3( -0.55, 0.65, 0.5 ) ); luzR.color = vec3( 0.86, 0.91, 1.0 ) * ( 0.8 * uLuzT );
                  RE_Direct( luzR, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
                  luzR.direction = normalize( vec3( 0.85, -0.35, 0.25 ) ); luzR.color = vec3( 0.86, 0.91, 1.0 ) * uLuzT;
                  RE_Direct( luzR, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
                }
                float nvR = saturate( dot( geometryNormal, geometryViewDir ) ), frR = pow( 1.0 - nvR, 3.0 );
                #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular ) && defined( ENVMAP_TYPE_CUBE_UV )
                  radiance *= uEntornoT;
                  vec3 rvR = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
                  vec3 bgR = textureCubeUV( envMap, envMapRotation * rvR, 0.85 ).rgb * envMapIntensity;
                  bgR = mix( vec3( dot( bgR, vec3( 0.2126, 0.7152, 0.0722 ) ) ), bgR, 0.45 );     // medio desaturado: acero, no latón
                  totalEmissiveRadiance += bgR * uBordeT * frR * diffuseColor.rgb;
                #endif
              }`);
        }
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', `#include <common>
            ${o.corte ? 'attribute float aTA; attribute float aTB; uniform float uTc;' : ''}
            ${o.olas ? 'uniform vec4 uOla;' : ''}`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            ${o.olas ? 'transformed.y += (uOla.x * transformed.x + uOla.y * transformed.z) * smoothstep(uOla.z, uOla.w, transformed.y);' : ''}
            ${o.corte ? 'transformed.z += (aTA + aTB * uTc) * 1.0e-5;' : ''}`);
        if (o.negro) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
          { float dPn = dot(vWPosT, uPlano.xyz) - uPlano.w;
            float kNn = uTerm * (1.0 - smoothstep(-uAncho * 0.5, 0.0, dPn));
            gl_FragColor.rgb *= 1.0 - 0.94 * kNn; }`);
      };
    }
    const u = { value: temp }; temps[key] = u;
    TM.termizar(m, u, o.corte ? { grad: [0, 0, 1, 1e5] } : o.grad ? { grad: o.grad } : {});
    if (o.corte || o.olas || o.negro || o.acero) {   // otra clave de programa: si no, compartiría el de otro termizado sin este parche
      const tag = 'termico|termo-' + (o.corte ? 'c' : '') + (o.olas ? 'o' : '') + (o.negro ? 'n' : '') + (o.acero ? 'a' : '');
      m.customProgramCacheKey = () => tag; m.defines = Object.assign(m.defines || {}, { TERMO_PARCHE: 1 });
    }
  }
  prepara('cuerpo', 0.12, { acero: true }); prepara('cuello', -0.0667, { grad: [0, 1, 0, 3.111], acero: true });
  prepara('vaso', 0.22, { acero: true }); prepara('fondo', 0.12, { acero: true }); prepara('pie', 0.12);
  prepara('interior', 1.077, { grad: [0, 1, 0, -4.15] });          // café − 0,1 a la altura del café, más fría hacia el cuello
  prepara('plata', 0.0, { negro: true }); prepara('gap', 0.0, { negro: true });
  prepara('inserto', 1.444, { grad: [0, 1, 0, -6.98] });
  prepara('plastico', 0.30); prepara('tapon', 0.503, { grad: [0, 1, 0, -6.237] }); prepara('junta', 0.40);
  prepara('crema', 0.94, { olas: true });
  prepara('corteAcero', 0, { corte: true }); prepara('cortePlast', 0, { corte: true });
  prepara('corteCafe', 0, { corte: true, olas: true }); prepara('corteCrema', 0, { corte: true, olas: true });

  // ---------------------------------------------------------------- perfiles → muestras (con redondeos), tramos y polígono
  function muestras(keys, maxSeg = 5) {
    const n = keys.length, out = [];
    const Cn = keys.map((q, i) => {
      const p = keys[(i - 1 + n) % n], s = keys[(i + 1) % n];
      let ax = q.r - p.r, ay = q.y - p.y; const l1 = Math.hypot(ax, ay); ax /= l1; ay /= l1;
      let bx = s.r - q.r, by = s.y - q.y; const l2 = Math.hypot(bx, by); bx /= l2; by /= l2;
      const th = Math.acos(cl(ax * bx + ay * by, -1, 1)), turn = Math.sign(ax * by - ay * bx) || 1;
      const o = { q, ax, ay, bx, by, th, turn, P1: [q.r, q.y], P2: [q.r, q.y], f: 0 };
      if (q.f > 0 && th > 1e-3) {
        let f = q.f, t = f * Math.tan(th / 2); const tm = 0.48 * Math.min(l1, l2);
        if (t > tm) { t = tm; f = t / Math.tan(th / 2); }
        o.P1 = [q.r - ax * t, q.y - ay * t]; o.P2 = [q.r + bx * t, q.y + by * t]; o.f = f;
        const nx = turn > 0 ? -ay : ay, ny = turn > 0 ? ax : -ax;
        o.c = [o.P1[0] + nx * f, o.P1[1] + ny * f];
      }
      return o;
    });
    const push = (r, y, tr, ty, m, q, sub = false, q2 = null, t = 0) => {
      const L = (a, b) => q2 ? a + (b - a) * t : a;
      out.push({ r: Math.max(0, r), y, tr, ty, m, sub, A: L(q.A, q2?.A), B: L(q.B, q2?.B), w: L(q.w, q2?.w), ao: L(q.ao, q2?.ao) });
    };
    for (let i = 0; i < n; i++) {
      const c = Cn[i], q = c.q, mi = keys[(i - 1 + n) % n].m;
      if (c.f) {
        let nk = Math.max(2, Math.ceil(c.th / (PI / 12))); if (nk % 2) nk++;
        const a0 = Math.atan2(c.P1[1] - c.c[1], c.P1[0] - c.c[0]);
        for (let j = 0; j <= nk; j++) {
          const a = a0 + c.turn * c.th * j / nk, ca = Math.cos(a), sa = Math.sin(a);
          const r = c.c[0] + c.f * ca, y = c.c[1] + c.f * sa, tr = -c.turn * sa, ty = c.turn * ca;
          if (j * 2 < nk) push(r, y, tr, ty, mi, q);
          else if (j * 2 === nk) { push(r, y, tr, ty, mi, q); if (mi !== q.m) push(r, y, tr, ty, q.m, q); }
          else push(r, y, tr, ty, q.m, q);
        }
      } else if (q.f < 0) {
        let tx = c.ax + c.bx, ty = c.ay + c.by; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        push(q.r, q.y, tx, ty, mi, q); if (mi !== q.m) push(q.r, q.y, tx, ty, q.m, q);
      } else { push(q.r, q.y, c.ax, c.ay, mi, q); push(q.r, q.y, c.bx, c.by, q.m, q); }
      const c2 = Cn[(i + 1) % n], L = Math.hypot(c2.P1[0] - c.P2[0], c2.P1[1] - c.P2[1]), ns = Math.ceil(L / maxSeg);
      for (let j = 1; j < ns; j++) { const t = j / ns; push(c.P2[0] + (c2.P1[0] - c.P2[0]) * t, c.P2[1] + (c2.P1[1] - c.P2[1]) * t, c.bx, c.by, q.m, q, true, c2.q, t); }
    }
    return out;
  }
  // tramos de un mismo material (las fronteras van repetidas, una por tramo: cosido sin grietas); s = longitud de arco (mm)
  function tramos(S) {
    const n = S.length; let i0 = -1, runs = [];
    for (let i = 0; i < n; i++) if (S[i].m !== S[(i - 1 + n) % n].m) { i0 = i; break; }
    if (i0 < 0) runs = [{ m: S[0].m, pts: [...S, S[0]] }];
    else {
      let cur = null;
      for (let j = 0; j < n; j++) { const s = S[(i0 + j) % n]; if (!cur || s.m !== cur.m) { cur = { m: s.m, pts: [] }; runs.push(cur); } cur.pts.push(s); }
    }
    for (const t of runs) { let s = 0; t.pts = t.pts.map((p, i) => { if (i) s += Math.hypot(p.r - t.pts[i - 1].r, p.y - t.pts[i - 1].y); return { ...p, s }; }); }
    return runs;
  }
  function poligono(S) {
    const o = [];
    for (const p of S) { const l = o[o.length - 1]; if (!l || Math.hypot(p.r - l.r, p.y - l.y) > 1e-6) o.push(p); }
    while (o.length > 3 && Math.hypot(o[0].r - o[o.length - 1].r, o[0].y - o[o.length - 1].y) <= 1e-6) o.pop();
    return o;
  }
  const triangula = poly => THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p.r, p.y)), []);

  // ---------------------------------------------------------------- cubos de geometría: grupo (cuerpo/tapon) × mitad × material
  const BK = new Map();
  const cubo = (g, h, m, sec = false) => {
    const key = g + '|' + h + '|' + m + (sec ? '|corte' : '');
    let b = BK.get(key); if (!b) { b = { g, h, m, sec, P: [], N: [], UV: [], UV1: [], TA: [], TB: [], I: [] }; BK.set(key, b); }
    return b;
  };
  const indices = (b, base, n, m) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = base + j * m + i, c = a + m; b.I.push(a, a + 1, c, a + 1, c + 1, c); }
  };
  // superficie de revolución de un tramo entre f0 y f1 (n segmentos); rib(φ) = estrías (mm, hacia dentro) por el peso w de cada muestra
  function tornear(b, pts, f0, f1, n, { dy = 0, rib = null } = {}) {
    const base = b.P.length / 3, m = pts.length, e = 1e-4;
    for (let j = 0; j <= n; j++) {
      const f = f0 + (f1 - f0) * j / n, c = Math.cos(f), s = Math.sin(f);
      const rb = rib ? rib(f) : 0, rd = rib ? (rib(f + e) - rib(f - e)) / (2 * e) : 0;
      for (let i = 0; i < m; i++) {
        const q = pts[i], w = q.w || 0, r = q.r + w * rb;
        b.P.push(r * c * MM, (q.y + dy) * MM, r * s * MM);
        if (rib && w) {
          const tx = q.tr * c, ty = q.ty, tz = q.tr * s, fx = -r * s + w * rd * c, fz = r * c + w * rd * s;
          const nx = ty * fz, ny = tz * fx - tx * fz, nz = -ty * fx, l = Math.hypot(nx, ny, nz) || 1;
          b.N.push(nx / l, ny / l, nz / l);
        } else b.N.push(q.ty * c, -q.tr, q.ty * s);
        b.UV.push(f / TAU * 3, q.s / 60); b.UV1.push(q.ao, 0.5);
      }
    }
    indices(b, base, n, m);
  }
  // cara plana del corte (z = 0): lado +1 → x = r (φ = 0), −1 → x = −r (φ = π); nz = +1 mira a +z (mitad de detrás), −1 a −z
  function cara(b, poly, tri, lado, nz, dy = 0) {
    const base = b.P.length / 3;
    for (const q of poly) { b.P.push(lado * q.r * MM, (q.y + dy) * MM, 0); b.N.push(0, 0, nz); b.UV.push(q.r / 60, q.y / 60); b.UV1.push(1, 0.5); b.TA.push(q.A); b.TB.push(q.B); }
    for (const [a, c, d] of tri) {
      const pa = poly[a], pc = poly[c], pd = poly[d];
      const area = lado * ((pc.r - pa.r) * (pd.y - pa.y) - (pd.r - pa.r) * (pc.y - pa.y));
      if (area * nz >= 0) b.I.push(base + a, base + c, base + d); else b.I.push(base + a, base + d, base + c);
    }
  }
  // una pieza de revolución: sus tramos en las dos mitades y sus caras de corte
  function pieza(keys, { g = 'cuerpo', dy = 0, seg = 96, corte, rib = null, fino = false, maxSeg = 5 }) {
    const S = muestras(keys, maxSeg);
    for (const t of tramos(S)) {
      if (!t.m || t.m === 'eje') continue;
      const pts = fino ? t.pts : t.pts.filter((p, i) => !p.sub || i === 0 || i === t.pts.length - 1);
      if (pts.length < 2) continue;
      tornear(cubo(g, 'frente', t.m), pts, 0, PI, seg / 2, { dy, rib });
      tornear(cubo(g, 'atras', t.m), pts, PI, TAU, seg / 2, { dy, rib });
    }
    const poly = poligono(S), tri = triangula(poly);
    for (const [h, nz] of [['atras', 1], ['frente', -1]]) { const b = cubo(g, h, corte, true); cara(b, poly, tri, 1, nz, dy); cara(b, poly, tri, -1, nz, dy); }
  }
  // rosca: hélice a derechas (sube al girar a izquierdas visto desde arriba) de un diente redondeado; macho (hacia fuera) o hembra (hacia
  // dentro); r0 = radio de la base del diente, yc0 = altura de su línea media en φ = fa; los extremos se afinan (sin tapas)
  function rosca({ g = 'cuerpo', dy = 0, r0, macho, yc0, fa, vueltas, mat, corte, temp, aoF = null, porVuelta = 160 }) {
    const alto = 1.2, ancho = 2.4, cresta = 0.9;
    const keys = macho
      ? [k(0, -ancho / 2, 0, mat), k(alto, -cresta / 2, 0.25, mat), k(alto, cresta / 2, 0.25, mat), k(0, ancho / 2, 0, null)]
      : [k(0, ancho / 2, 0, mat), k(-alto, cresta / 2, 0.25, mat), k(-alto, -cresta / 2, 0.25, mat), k(0, -ancho / 2, 0, null)];
    const S = muestras(keys, 10), poly = poligono(S), tri = triangula(poly);
    const run = tramos(S).find(t => t.m === mat).pts;
    const fb = fa + vueltas * TAU, H = f => sm(f, fa, fa + 0.75) * sm(f, fb, fb - 0.75), yc = f => yc0 - PASO * (f - fa) / TAU;
    const cortes = []; for (let q = Math.ceil(fa / PI); q * PI < fb; q++) if (q * PI > fa + 1e-9) cortes.push(q * PI);
    const lim = [fa, ...cortes, fb], e = 1e-4;
    for (let i = 0; i < lim.length - 1; i++) {
      const g0 = lim[i], g1 = lim[i + 1], h = Math.sin((g0 + g1) / 2) > 0 ? 'frente' : 'atras', b = cubo(g, h, mat);
      const n = Math.max(2, Math.ceil((g1 - g0) / TAU * porVuelta)), base = b.P.length / 3, m = run.length;
      for (let j = 0; j <= n; j++) {
        const f = g0 + (g1 - g0) * j / n, c = Math.cos(f), sn = Math.sin(f), hh = H(f), hd = (H(f + e) - H(f - e)) / (2 * e), y0 = yc(f);
        for (const q of run) {
          const R = r0 + q.r * hh;
          b.P.push(R * c * MM, (y0 + q.y + dy) * MM, R * sn * MM);
          const tx = q.tr * hh * c, ty = q.ty, tz = q.tr * hh * sn, fx = -R * sn + q.r * hd * c, fy = -PASO / TAU, fz = R * c + q.r * hd * sn;
          const nx = ty * fz - tz * fy, ny = tz * fx - tx * fz, nz = tx * fy - ty * fx, l = Math.hypot(nx, ny, nz) || 1;
          b.N.push(nx / l, ny / l, nz / l); b.UV.push(f / TAU * 3, q.s / 60); b.UV1.push(aoF ? aoF(y0 + q.y) : 1, 0.5);
        }
      }
      indices(b, base, n, m);
    }
    for (const f of cortes) {                                     // el diente cortado donde la hélice cruza el plano z = 0
      const hh = H(f); if (hh < 0.03) continue;
      const y0 = yc(f), T = temp(y0), lado = Math.cos(f) > 0 ? 1 : -1;
      const pf = poly.map(q => ({ r: r0 + q.r * hh, y: y0 + q.y, A: T[0], B: T[1] }));
      cara(cubo(g, 'atras', corte, true), pf, tri, lado, 1, dy); cara(cubo(g, 'frente', corte, true), pf, tri, lado, -1, dy);
    }
  }

  // ---------------------------------------------------------------- las piezas (mm; perfiles cerrados en sentido antihorario en (r, y))
  // EL CASCO: pared de fuera (Ø 90, 1,4 mm), hombro con repisa, cuello Ø 67 con rosca, labio enrollado, y por dentro la pared de dentro
  // (1,3 mm) soldada en el labio; entre las dos, el hueco de vacío (3,6 mm = 8 % del radio en el cuerpo, 3 mm en el cuello)
  pieza([
    k(0, -143.0, 0, 'gap', Tfuera(-143)),                 // fondo del casco (por debajo: la cámara de aire de la tapa del fondo)
    k(44.0, -143.0, 3, 'gap', Tfuera(-143)),              // el casco se estrecha bajo la tapa del fondo (se ve por la rendija)
    k(44.0, -137.7, 0.3, 'cuerpo', Tfuera(-137)),         // la junta con la tapa del fondo (ranura fina)
    k(45.0, -136.7, 0.3, 'cuerpo', Tfuera(-136)),
    k(45.0, 60.0, -1, 'cuello', Tfuera(60)),              // desde aquí el acero se templa hacia el cuello (vista térmica)
    k(45.0, 88.0, 5.5, 'cuello', Tfuera(88)),             // hombro
    k(36.0, 88.0, 1.8, 'cuello', Tfuera(88)),             // repisa donde asienta el vaso
    k(33.5, 91.0, 1.8, 'cuello', Tfuera(91)),             // cuello
    k(33.5, 145.0, 0.8, 'cuello', Tfuera(145)),           // labio enrollado
    k(34.5, 147.4, 1.5, 'cuello', Tfuera(147)),
    k(31.0, 151.2, 2.8, 'cuello', Tfuera(150)),
    // por dentro (ao = cuánta luz del entorno llega por la boca: casi nada en cuanto se baja): detrás de la rosca de plástico, el cuello,
    // el hombro y la pared de dentro
    k(27.8, 147.0, 0.6, 'interior', Tdentro(147), { ao: 0.5 }),
    k(27.8, 121.0, 0, 'interior', Tdentro(121), { ao: 0.12 }),
    k(27.8, 86.0, 2.0, 'interior', Tdentro(86), { ao: 0.05 }),
    k(32.4, 83.2, 3.0, 'interior', Tdentro(83), { ao: 0.04 }),
    k(38.7, 79.5, 4.0, 'interior', Tdentro(79), { ao: 0.035 }),
    k(38.7, -133.0, 7.0, 'interior', Tdentro(-133), { ao: 0.02 }),
    k(0, -132.0, 0, 'eje', Tdentro(-132), { ao: 0.02 }),
    k(0, -133.3, 0, 'plata', Tdentro(-133)),              // la cara de fuera de la pared de dentro: espejo (da al vacío)
    k(40.0, -134.3, 8.3, 'plata', Tdentro(-134)),
    k(40.0, 80.0, 4.0, 'plata', Tdentro(80)),
    k(33.0, 84.0, 3.0, 'plata', Tdentro(84)),
    k(29.1, 86.5, 2.0, 'plata', Tdentro(86)),
    k(29.1, 141.6, 1.4, 'gap', Tdentro(141.6)),           // arriba del hueco: las dos paredes se juntan
    k(32.1, 141.6, 1.4, 'gap', Tfuera(141.6)),
    k(32.1, 90.5, 3.2, 'gap', Tfuera(90)),
    k(35.35, 86.6, 3.2, 'gap', Tfuera(86)),
    k(43.6, 86.6, 4.1, 'gap', Tfuera(86)),
    k(43.6, -137.0, 0.5, 'gap', Tfuera(-137)),
    k(42.6, -138.0, 0.5, 'gap', Tfuera(-138)),
    k(42.6, -141.6, 1.5, 'gap', Tfuera(-141)),
    k(0, -141.6, 0, 'eje', Tfuera(-141)),
  ], { seg: 128, corte: 'corteAcero', maxSeg: 5 });
  // la tapa del fondo (acero algo más mate) con su cámara de aire, y el aro de goma
  pieza([
    k(0, -148.6, 0, 'fondo', Cte(0.12)), k(26.0, -148.9, -1, 'fondo', Cte(0.12)), k(29.0, -150.0, 1.5, 'fondo', Cte(0.12)),
    k(45.0, -150.0, 4.5, 'fondo', Cte(0.12)), k(45.0, -137.6, 0.35, 'fondo', Cte(0.12)), k(44.0, -137.6, 0.3, 'gap', Cte(0.12)),
    k(44.0, -143.0, 0, 'gap', Cte(0.12)), k(44.0, -149.0, 3.5, 'gap', Cte(0.12)), k(29.0, -149.0, 1.0, 'gap', Cte(0.12)),
    k(26.0, -147.9, -1, 'gap', Cte(0.12)), k(0, -147.6, 0, 'eje', Cte(0.12)),
  ], { seg: 128, corte: 'corteAcero' });
  pieza([
    k(30.5, -150.0, 0, 'pie', Cte(0.12)), k(30.5, -151.2, 0.5, 'pie', Cte(0.12)), k(37.5, -151.2, 0.5, 'pie', Cte(0.12)), k(37.5, -150.0, 0, null, Cte(0.12)),
  ], { seg: 96, corte: 'cortePlast' });
  // el café (solo se ve cortado) y la crema con el menisco
  const menisco = [[38.2, 61.6], [37.5, 61.0], [36.5, 60.65], [35.0, 60.45], [33.0, 60.4]];
  pieza([
    k(0, -132.0, 0, null, Tcafe(-132)), k(38.7, -133.0, 7.0, null, Tcafe(-133)), k(38.7, 62.4, 0, null, Tcafe(62)),
    ...menisco.map(([r, y]) => k(r, y, -1, null, Tcafe(y))), k(0, 60.4, 0, 'eje', Tcafe(60)),
  ], { seg: 96, corte: 'corteCafe', maxSeg: 4 });
  pieza([
    k(0, 60.4, 0, null, [0.02, 1], { ao: 0 }), ...menisco.slice().reverse().map(([r, y]) => k(r, y, -1, null, [0.02, 1], { ao: 0 })),
    k(38.7, 62.4, 0, null, [0.02, 1], { ao: 0 }),
    k(38.7, 64.0, 0, 'crema', [0.02, 1], { ao: 0 }), k(38.2, 63.2, -1, 'crema', [0.02, 1], { ao: 0 }), k(37.5, 62.6, -1, 'crema', [0.02, 1], { ao: 0 }),
    k(36.5, 62.25, -1, 'crema', [0.02, 1], { ao: 0 }), k(35.0, 62.05, -1, 'crema', [0.02, 1], { ao: 0 }), k(33.0, 62.0, -1, 'crema', [0.02, 1], { ao: 0 }),
    k(0, 62.0, 0, 'eje', [0.02, 1], { ao: 0 }),
  ], { seg: 96, corte: 'corteCrema', maxSeg: 4 });
  // la rosca de plástico de la boca (por dentro del cuello); se oscurece hacia abajo (oclusión) para que la garganta sea negra
  const aoBoca = y => 0.03 + 0.97 * Math.pow(sm(y, 124, 146.5), 1.3);
  pieza([
    k(27.8, 121.0, 0, null, Tinserto(121)), k(27.8, 146.8, 0.3, 'inserto', Tinserto(146.8), { ao: 1 }),
    k(25.9, 146.8, 0.3, 'inserto', Tinserto(146.8), { ao: 1 }), k(25.2, 146.1, 0.3, 'inserto', Tinserto(146.1), { ao: aoBoca(146.1) }),
    k(25.2, 121.0, 0.6, 'inserto', Tinserto(121), { ao: aoBoca(121) }),
  ], { seg: 96, corte: 'cortePlast', fino: true, maxSeg: 2.5 });
  // las roscas del cuerpo: la del cuello (acero, para el vaso) y la de la boca (plástico, para el tapón); 1,5 vueltas
  // (la del cuello va baja, 93–101 mm: con el tapón a media vuelta (tapon 0,5, 7,5 mm arriba) ya asoma su vuelta de abajo)
  const FA = 0.3, YR = 100.5;
  rosca({ r0: 33.5, macho: true, yc0: YR, fa: FA, vueltas: 1.5, mat: 'cuello', corte: 'corteAcero', temp: Tfuera });
  rosca({ r0: 25.2, macho: false, yc0: 144.0, fa: FA, vueltas: 1.5, mat: 'inserto', corte: 'cortePlast', temp: Tinserto, aoF: aoBoca });

  // EL TAPÓN (en su sitio, con origen en su centro, y = 130 mm): vaso de acero con banda estriada, collar de plástico con la rosca por
  // dentro, tapón interior de plástico con su rosca y la junta tórica
  const dT = -YT;
  pieza([
    k(41.5, 88.6, 0.3, 'vaso', Cte(0.22)), k(42.5, 88.6, 0.3, 'vaso', Cte(0.22)), k(42.5, 164.0, 7.0, 'vaso', Cte(0.22)),
    k(20.0, 171.3, -1, 'vaso', Cte(0.22)), k(0, 171.6, 0, 'eje', Cte(0.22)), k(0, 170.6, 0, 'vaso', Cte(0.22)),
    k(20.0, 170.3, -1, 'vaso', Cte(0.22)), k(41.5, 164.0, 6.0, 'vaso', Cte(0.22)),
  ], { g: 'tapon', dy: dT, seg: 128, corte: 'corteAcero' });
  const NR = 72, HR = 0.42;                                       // estrías: 72 alrededor, 0,42 mm de hondo
  const rib = f => { let t = (f / TAU * NR) % 1; if (t < 0) t += 1; return -HR * Math.pow(0.5 - 0.5 * Math.cos(TAU * t), 0.85); };
  pieza([
    k(42.5, 141.0, 0, 'vaso', Cte(0.22), { w: 0 }), k(43.0, 141.0, 0.3, 'vaso', Cte(0.22), { w: 1 }),
    k(43.0, 156.0, 0.3, 'vaso', Cte(0.22), { w: 1 }), k(42.5, 156.0, 0, null, Cte(0.22), { w: 0 }),
  ], { g: 'tapon', dy: dT, seg: NR * 8, corte: 'corteAcero', rib });
  pieza([
    k(35.4, 89.4, 0.3, 'plastico', Cte(0.30)), k(41.5, 89.4, 0, null, Cte(0.30)), k(41.5, 106.5, 0, 'plastico', Cte(0.30)), k(35.4, 106.5, 0.5, 'plastico', Cte(0.30)),
  ], { g: 'tapon', dy: dT, seg: 96, corte: 'cortePlast' });
  pieza([
    k(0, 122.5, 0, 'tapon', Ttapon(122.5)), k(23.0, 122.5, 1.5, 'tapon', Ttapon(122.5)), k(23.0, 149.0, 0.3, 'tapon', Ttapon(149)),
    k(27.3, 149.0, 0.5, 'tapon', Ttapon(149)), k(27.3, 153.0, 0.5, 'tapon', Ttapon(153)), k(20.0, 153.0, 0.8, 'tapon', Ttapon(153)),
    k(20.0, 161.0, 0.8, 'tapon', Ttapon(161)), k(30.0, 161.0, 0.6, 'tapon', Ttapon(161)), k(30.0, 167.37, 0, null, Ttapon(167)),
    k(20.0, 170.3, -1, null, Ttapon(170)), k(0, 170.6, 0, 'eje', Ttapon(170.6)),
  ], { g: 'tapon', dy: dT, seg: 96, corte: 'cortePlast' });
  pieza(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return k(26.2 + 1.1 * Math.cos(a), 147.9 + 1.1 * Math.sin(a), -1, 'junta', Cte(0.40)); }),
    { g: 'tapon', dy: dT, seg: 64, corte: 'cortePlast' });
  // sus roscas, intercaladas medio paso con las del cuerpo (el vaso gira 2 vueltas y queda libre); 1 vuelta cada una
  rosca({ g: 'tapon', dy: dT, r0: 35.4, macho: false, yc0: YR - PASO / 2, fa: FA, vueltas: 1.0, mat: 'plastico', corte: 'cortePlast', temp: () => Cte(0.30) });
  rosca({ g: 'tapon', dy: dT, r0: 23.0, macho: true, yc0: 144.0 - PASO / 2, fa: FA, vueltas: 1.0, mat: 'tapon', corte: 'cortePlast', temp: Ttapon });

  // ---------------------------------------------------------------- mallas y grupos
  const grupo = new THREE.Group(); grupo.name = 'termo';
  const cuerpoAtras = new THREE.Group(), frenteC = new THREE.Group();
  const taponG = new THREE.Group(), taponAtras = new THREE.Group(), frenteT = new THREE.Group();
  grupo.add(cuerpoAtras, frenteC, taponG); taponG.add(taponAtras, frenteT);
  const mallas = [];
  for (const b of BK.values()) {
    if (!b.I.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.UV, 2));
    geo.setAttribute('uv1', new THREE.Float32BufferAttribute(b.UV1, 2));
    if (b.sec) { geo.setAttribute('aTA', new THREE.Float32BufferAttribute(b.TA, 1)); geo.setAttribute('aTB', new THREE.Float32BufferAttribute(b.TB, 1)); }
    geo.setIndex(b.I); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, M[b.m]); mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = 'termo:' + b.g + ':' + b.h + ':' + b.m;
    mesh.userData = { sec: b.sec, h: b.h, cafe: b.m === 'corteCafe' || b.m === 'corteCrema' || b.m === 'crema' };
    (b.g === 'cuerpo' ? (b.h === 'atras' ? cuerpoAtras : frenteC) : (b.h === 'atras' ? taponAtras : frenteT)).add(mesh);
    mallas.push(mesh);
  }
  const triangulos = mallas.reduce((s, m) => s + m.geometry.index.count / 3, 0);

  // ---------------------------------------------------------------- anclas y medidas
  const V3 = (x, y, z) => new THREE.Vector3(x * MM, y * MM, z * MM);
  const anclas = {
    boca: V3(0, 150.2, 0), tapon: V3(0, YT, 0), cafe: V3(0, -36, 0), vacio: V3(41.8, -20, 0), vacioIzq: V3(-41.8, -20, 0),
    paredDentro: V3(39.35, 0, 0), paredFuera: V3(44.3, 0, 0), fondo: V3(0, -151.2, 0), arriba: V3(0, 171.6, 0), garganta: V3(0, 110, 0),
  };
  const medidas = { alto: 0.3014, altoConTapon: 0.3228, radio: 0.045, radioBoca: 0.024, yBoca: 0.1502, yCafe: 0.062, hueco: 0.0036 };

  // ---------------------------------------------------------------- set (puro: solo transformaciones, visibilidad y uniformes)
  const Y = new THREE.Vector3(0, 1, 0), C0 = new THREE.Vector3(0, YT * MM, 0), PIV = new THREE.Vector3(0, 0, 0.02);
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _ax = new THREE.Vector3();
  function set(e = {}) {
    const tapon = cl(e.tapon ?? 0), rumbo = e.taponRumbo ?? 0, corte = cl(e.corte ?? 0), lado = (e.corteLado ?? 1) < 0 ? -1 : 1;
    const Tc = e.termicoCafe ?? 0.92, olas = e.olas ?? 0, boca = cl(e.boca ?? 1), conCafe = (e.cafe ?? 1) >= 0.5;
    // el tapón: 2 vueltas por la rosca (empieza despacio), y luego suelto: sale recto, se aparta y vuelca, girando cada vez más despacio
    let vueltas, sube, lat = 0, vuelco = 0;
    if (tapon <= 0.6) { const x = tapon / 0.6; vueltas = 2 * x * x * (1.5 - 0.5 * x); sube = PASO * vueltas * MM; }
    else {
      const u = (tapon - 0.6) / 0.4;
      vueltas = 2 + 2 * u - 0.6 * u * u; sube = 2 * PASO * MM + 0.010 * u + 0.27 * u * u;
      lat = 0.22 * Math.pow(sm(u, 0.2, 1), 1.2); vuelco = 0.9 * sm(u, 0.18, 1);
    }
    const dx = Math.cos(rumbo), dz = -Math.sin(rumbo);
    taponG.position.set(dx * lat, C0.y + sube, dz * lat);
    _q.setFromAxisAngle(Y, TAU * vueltas);
    _q2.setFromAxisAngle(_ax.set(dz, 0, -dx), vuelco);
    taponG.quaternion.copy(_q2).multiply(_q);
    anclas.tapon.copy(taponG.position);
    // la mitad de delante: se despega, se desliza de lado girando y se va
    const a = sm(corte, 0, 0.3), b = eio(cl((corte - 0.06) / 0.94));
    _e.set(-0.25 * b, lado * 0.85 * b, -lado * 0.3 * b, 'YXZ'); _q.setFromEuler(_e);
    frenteC.quaternion.copy(_q);
    frenteC.position.copy(PIV).applyQuaternion(_q).negate().add(PIV).add(_v.set(lado * 0.42 * b, 0.03 * b, 0.010 * a + 0.12 * b));
    frenteT.quaternion.copy(_q);
    frenteT.position.copy(C0).applyQuaternion(_q).add(frenteC.position).sub(C0);
    frenteC.visible = frenteT.visible = corte < 0.999;
    for (const m of mallas) m.visible = (!m.userData.cafe || conCafe) && (!m.userData.sec || corte > 0.0005);
    // la luz de dentro: por la boca entra poca luz del entorno (oclusión por hondura, salvo con el corte); boca = 1: negro del todo
    const fin = 1 - boca * (1 - corte), aoI = 1 - corte;
    M.interior.color.copy(base.interior).multiplyScalar(fin);
    M.crema.color.copy(base.crema).multiplyScalar(fin); M.crema.specularIntensity = fin;
    M.interior.aoMapIntensity = M.crema.aoMapIntensity = M.inserto.aoMapIntensity = aoI;
    // temperaturas que siguen al café, y el meneo
    U.tc.value = Tc; temps.crema.value = Tc + 0.02; temps.interior.value = Tc + 0.157;
    const A1 = 0.0009 * Math.sin(TAU * 0.83 * olas), A2 = 0.0006 * Math.sin(TAU * 1.27 * olas) * Math.sin(TAU * 0.31 * olas + 0.9);
    U.ola.value.set(A1 / 0.0387, A2 / 0.0387, 0.035, 0.0645);
  }
  set({});
  return { grupo, set, anclas, eje: new THREE.Vector3(0, 1, 0), medidas, materiales: M, temps, triangulos, partes: { taponG, frenteC, frenteT },
    realce: { entorno: U.entorno, borde: U.borde, luz: U.luz } };
}
