// «IA en el espacio»: LA TIERRA DE VERDAD, en kilómetros y con el centro en el origen (escena LEJOS de nucleo.js).
// Texturas de Solar System Scope (CC BY 4.0, hechas con imágenes de la NASA), reducidas y juntadas por three.js (examples/textures/planets,
// r170): día, noche (las luces de las ciudades) y una de tres canales (R relieve, G rugosidad: tierra áspera / mar liso, B nubes).
// Lo que hace el sombreador: el día con la luz del Sol (que llega roja y débil a la frontera del día y la noche, según el aire que
// atraviesa), el brillo del Sol en el mar, las nubes, las ciudades encendidas en la noche y el aire entre el suelo y la cámara. Encima, la
// atmósfera calculada rayo a rayo (densidad que cae con la altura): la línea azul fina del borde y el rojo del amanecer. Y estrellas tenues y el Sol (un disco muy brillante: el florecido le pone
// el destello; la Tierra lo tapa de verdad cuando está detrás).
//   const T = await crearTierra(LEJOS, renderer)
//   T.set({ SOL, Q, rot, luces }) dirección del Sol (unitaria), giro de la Tierra (Q de T.giro, o rot sobre su eje y) y ciudades (0–1)
//   T.giro(lon, lat, rumbo)      el giro que pone ese punto debajo de CERCA (en +y, con su norte hacia −z)
//   T.alCamara(camL)             estrellas y Sol alrededor de la cámara; atmósfera por dentro o por fuera
//   T.paraEntorno(sí)            sin estrellas ni Sol (para el reflejo de la Tierra en las piezas)
//   T.lonlat(lon, lat, alt)      punto de la superficie (km) en los ejes de LEJOS con el giro actual
import * as THREE from 'three';

export const RT = 6371;                 // radio de la Tierra (km)
const RA = RT + 100;                    // techo de la atmósfera que se pinta (km)
const DSOL = 4e5;                       // a qué distancia de la cámara se pinta el Sol (km); su tamaño en el cielo es el de verdad (0,53°)

export async function crearTierra(LEJOS, renderer) {
  const tl = new THREE.TextureLoader();
  const carga = async (f, srgb) => {
    const t = await tl.loadAsync(new URL('./tex/' + f, import.meta.url).href);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  const [tDia, tNoche, tBRN] = await Promise.all([carga('earth_day_4096.jpg', true), carga('earth_night_4096.jpg', true), carga('earth_bump_roughness_clouds_4096.jpg', false)]);

  const T = { RT, RA };
  const SOL = new THREE.Vector3(1, 0, 0);

  // ---------------------------------------------------------------- aire: cuánto aire atraviesa un rayo (función de Chapman, aproximación de
  // Schüler) — con ella la luz del Sol llega roja y débil cerca de la frontera del día y la noche (y nada detrás de la Tierra), el suelo del
  // borde se ve a través de la bruma y el cielo es azul de día y rojo al amanecer. tau: espesor óptico vertical del aire (rojo, verde, azul).
  const HS = 9.0, TAU = new THREE.Vector3(0.050, 0.115, 0.28);
  const CHAP = `float chap(float X, float h, float mu){            // columna de aire desde la altura h (en alturas de escala) hacia mu; 1 = la vertical desde el suelo
      float c = sqrt(1.5708 * (X + h));
      if (mu >= 0.0) return c / ((c - 1.0) * mu + 1.0) * exp(-h);
      float x0 = sqrt(max(1.0 - mu * mu, 0.0)) * (X + h), c0 = sqrt(1.5708 * x0);
      return 2.0 * c0 * exp(min(X - x0, 60.0)) - c / ((c - 1.0) * (-mu) + 1.0) * exp(-h);
    }`;

  // ---------------------------------------------------------------- el planeta
  const uT = { tDia: { value: tDia }, tNoche: { value: tNoche }, tBRN: { value: tBRN }, sol: { value: SOL }, luces: { value: 1 },
    Re: { value: RT }, Hs: { value: HS }, tau: { value: TAU } };
  const matT = new THREE.ShaderMaterial({
    uniforms: uT,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec2 vUv;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D tDia, tNoche, tBRN; uniform vec3 sol, tau; uniform float luces, Re, Hs;
      varying vec3 vN; varying vec3 vP; varying vec2 vUv;
      ${CHAP}
      float hashC(vec2 c, float s) {                                     // número al azar por celda (enteros, sin senos: no se degrada lejos)
        uvec2 q = uvec2(ivec2(c) + ivec2(65536)) * uvec2(1597334673u, 3812015801u);
        uint n = (q.x ^ q.y ^ uint(s * 977.0)) * 1597334673u;
        return float(n) * (1.0 / 4294967296.0);
      }
      // un punto de luz por celda (si toca): posición, brillo (pocos muy fuertes, muchos flojos) y color (sodio naranja o led blanco);
      // media 1 para no cambiar el brillo de la ciudad vista de lejos. xyz = color por brillo, w = brillo.
      vec4 chispas(vec2 uv, float sc, float P) {
        vec2 g = uv * vec2(4096.0, 2048.0) * sc, c = floor(g), f = fract(g);
        float hh = hashC(c, sc);
        vec2 pp = vec2(fract(hh * 7.13), fract(hh * 3.71)) * 0.5 + 0.25;
        float on = step(1.0 - P, fract(hh * 13.7)), a = fract(hh * 31.1);
        float d2 = dot(f - pp, f - pp);
        float v = on * exp(-d2 * 50.0) / (0.0628 * P) * (0.25 + 3.0 * a * a * a);
        vec3 tinte = fract(hh * 91.3) > 0.72 ? vec3(0.86, 1.03, 1.3) : vec3(1.05, 0.98, 0.9);
        return vec4(tinte * v, v);
      }
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vP), l = normalize(sol);
        float mu = dot(n, l), nv = max(dot(n, v), 0.0), X = Re / Hs;
        vec3 dia = texture2D(tDia, vUv).rgb, noche = texture2D(tNoche, vUv).rgb, brn = texture2D(tBRN, vUv).rgb;
        float nube = smoothstep(0.16, 0.85, brn.b);
        float mar = 1.0 - smoothstep(0.3, 0.7, brn.g);
        // la luz del Sol que llega al suelo y a las nubes (5 km más arriba: la pillan un poco después de ponerse en el suelo)
        vec3 blanco = vec3(1.0, 0.965, 0.925);
        vec3 luz = blanco * exp(-tau * 0.5 * max(chap(X, 0.0, mu) - 1.0, 0.0));
        vec3 luzN = blanco * exp(-tau * 0.5 * max(chap(X, 0.55, mu) - exp(-0.55), 0.0));
        float lamb = max(mu, 0.0), lambN = max(mu + 0.04, 0.0);
        float crep = smoothstep(-0.12, 0.04, mu);                       // la luz del cielo en el crepúsculo (muy poca)
        vec3 suelo = dia * (lamb * 1.3 * luz + 0.012 * crep * vec3(0.55, 0.62, 0.85)) * (1.0 - 0.3 * nube);
        // el Sol reflejado en el mar (con Fresnel: más fuerte de lado)
        vec3 h = normalize(l + v); float nh = max(dot(n, h), 0.0);
        float fres = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
        float spec = (pow(nh, 420.0) * 9.0 + pow(nh, 60.0) * 0.35) * mar * step(0.0, mu) * (1.0 - nube);
        suelo += luz * spec * (0.25 + fres * 3.0);
        vec3 nubes = vec3(0.92, 0.94, 0.97) * (lambN * 1.4 * luzN + 0.016 * crep * vec3(0.55, 0.62, 0.85));
        vec3 col = mix(suelo, nubes, nube);
        // las ciudades de noche (la textura trae un fondo azul oscuro: se quita)
        float noche01 = 1.0 - smoothstep(-0.16, 0.03, mu);
        vec3 ciudad = max(noche - vec3(0.06, 0.06, 0.10), vec3(0.0));
        vec3 brilloC = ciudad * ciudad;
        // de cerca la textura (≈ 10 km por téxel) se estira y cada ciudad sería una mancha naranja borrosa: se rompe en puntos de luz (barrios,
        // pueblos, carreteras) con el mismo brillo medio, como en las fotos nocturnas desde la Estación Espacial. Los puntos van en una rejilla
        // fija sobre el suelo (no bailan al mover la cámara) y sólo salen las rejillas que la pantalla puede ver: magMin = píxeles por téxel en
        // la dirección más aplastada (cerca del horizonte); una rejilla sale cuando sus celdas miden más de 2–4,5 píxeles, y al acercarse se
        // pasa a la siguiente, más fina (1,5 → 3 → 6 → 12 celdas por téxel).
        vec2 fw = fwidth(vUv) * vec2(4096.0, 2048.0);
        float magMin = 1.0 / max(max(fw.x, fw.y), 1e-4);
        vec3 tinteC = vec3(1.0);
        if (magMin > 3.0 && brilloC.r > 1e-5) {
          float P = clamp(sqrt(brilloC.r) * 4.0, 0.15, 0.85);              // más puntos donde la ciudad es más densa
          vec4 m = vec4(1.0);
          for (int e = 0; e < 4; e++) {
            float sc = 1.5 * pow(2.0, float(e)), w = smoothstep(2.0, 4.5, magMin / sc);
            if (w <= 0.0) break;
            m = mix(m, chispas(vUv, sc, P), w * 0.62);                     // queda algo del resplandor de fondo entre los puntos
          }
          brilloC *= m.w; tinteC = m.xyz / max(m.w, 1e-4);
        }
        col += brilloC * tinteC * vec3(1.0, 0.78, 0.5) * 9.0 * luces * noche01 * (1.0 - 0.75 * nube);
        // el aire entre el suelo y la cámara (que está por encima de la atmósfera): apaga el suelo del borde; la bruma la pone la atmósfera
        col *= exp(-tau * chap(X, 0.0, nv));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const tierra = new THREE.Mesh(new THREE.SphereGeometry(RT, 256, 128), matT);
  tierra.name = 'TIERRA'; LEJOS.add(tierra);
  T.tierra = tierra;

  // ---------------------------------------------------------------- la atmósfera (rayo a rayo: el aire que ve la cámara, iluminado por la luz
  // del Sol que le llega después de atravesar su propio aire; de día azul, en el amanecer rojo, detrás de la Tierra nada)
  const uA = { sol: { value: SOL }, Re: { value: RT }, Ra: { value: RA }, Hs: { value: HS }, tau: { value: TAU }, kAtm: { value: 0.16 } };
  const matA = new THREE.ShaderMaterial({
    uniforms: uA, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: `varying vec3 vP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 sol, tau; uniform float Re, Ra, Hs, kAtm; varying vec3 vP;
      ${CHAP}
      vec2 esf(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; if (h < 0.0) return vec2(1e12, -1e12); h = sqrt(h); return vec2(-b - h, -b + h); }
      void main(){
        vec3 o = cameraPosition, d = normalize(vP - o);
        vec2 ta = esf(o, d, Ra), te = esf(o, d, Re);
        float t0 = max(ta.x, 0.0), t1 = ta.y;
        if (te.x > 0.0) t1 = min(t1, te.x);
        if (t1 <= t0) discard;
        const int N = 24;
        float X = Re / Hs, dt = (t1 - t0) / float(N), od = 0.0, cs = dot(d, sol);
        vec3 beta = tau / Hs, acc = vec3(0.0);
        for (int i = 0; i < N; i++) {
          vec3 p = o + d * (t0 + (float(i) + 0.5) * dt);
          float r = length(p), hh = (r - Re) / Hs, dens = exp(-hh), mus = dot(p / r, sol);
          vec3 tr = exp(-tau * chap(X, hh, mus) - beta * (od + 0.5 * dens * dt));
          acc += dens * tr * dt;
          od += dens * dt;
        }
        float fase = 0.75 + 0.5 * cs * cs + 3.0 * pow(max(cs, 0.0), 20.0);
        gl_FragColor = vec4(beta * acc * kAtm * fase, 1.0);
      }`,
  });
  const atm = new THREE.Mesh(new THREE.SphereGeometry(RA, 256, 128), matA);
  atm.name = 'ATMOSFERA'; atm.renderOrder = 2; LEJOS.add(atm);
  T.atm = atm;

  // ---------------------------------------------------------------- estrellas (tenues: con el Sol dando, casi no se ven)
  const NE = 2600, pe = new Float32Array(NE * 3), ce = new Float32Array(NE * 3), se = new Float32Array(NE);
  let a = 12345; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < NE; i++) {
    const z = rnd() * 2 - 1, f = rnd() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    pe[i * 3] = s * Math.cos(f); pe[i * 3 + 1] = z; pe[i * 3 + 2] = s * Math.sin(f);
    const b = 0.05 + 0.9 * Math.pow(rnd(), 6), tc = rnd();
    ce[i * 3] = b * (0.85 + 0.15 * tc); ce[i * 3 + 1] = b * 0.92; ce[i * 3 + 2] = b * (1.05 - 0.15 * tc);
    se[i] = 1.0 + 1.6 * Math.pow(rnd(), 3);
  }
  const ge = new THREE.BufferGeometry();
  ge.setAttribute('position', new THREE.BufferAttribute(pe, 3)); ge.setAttribute('color', new THREE.BufferAttribute(ce, 3)); ge.setAttribute('tam', new THREE.BufferAttribute(se, 1));
  const matE = new THREE.ShaderMaterial({
    uniforms: { pr: { value: window.PR || 1 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float tam; attribute vec3 color; uniform float pr; varying vec3 vC;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = tam * pr; }`,
    fragmentShader: `uniform float k; varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.15, length(q)); gl_FragColor = vec4(vC * a * k, 1.0); }`,
  });
  const estrellas = new THREE.Points(ge, matE); estrellas.scale.setScalar(DSOL * 1.5); estrellas.frustumCulled = false; estrellas.renderOrder = -2;
  LEJOS.add(estrellas); T.estrellas = estrellas;

  // ---------------------------------------------------------------- el Sol (disco de 0,53° muy brillante; la Tierra lo tapa)
  const uS = { tinte: { value: new THREE.Color(1, 0.97, 0.92) }, k: { value: 1 } };
  const matS = new THREE.ShaderMaterial({
    uniforms: uS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 tinte; uniform float k; varying vec2 vUv;
      void main(){
        float r = length(vUv - 0.5) * 2.0 * 10.0;           // en radios del Sol (el cuadro mide 20 radios)
        float disco = 1.0 - smoothstep(0.9, 1.05, r);
        // (el halo se apaga del todo antes del borde del cuadro: si no, se ve el cuadro gris contra el negro)
        float halo = (0.5 * exp(-r * 1.1) + 0.05 * exp(-r * 0.3)) * (1.0 - smoothstep(6.0, 9.8, r));
        gl_FragColor = vec4(tinte * (disco * 90.0 + halo * 8.0) * k, 1.0);
      }`,
  });
  const radSol = DSOL * Math.tan(THREE.MathUtils.degToRad(0.265));
  const solM = new THREE.Mesh(new THREE.PlaneGeometry(radSol * 20, radSol * 20), matS);
  solM.frustumCulled = false; solM.renderOrder = -1; LEJOS.add(solM); T.sol = solM;

  // ---------------------------------------------------------------- control
  const _x = new THREE.Vector3();
  // ORIENTACIÓN: la escena CERCA siempre está encima del punto (0, RT + altura, 0): arriba = +y (lejos de la Tierra), norte = −z, este = +x.
  // Para elegir qué hay debajo se gira la Tierra: T.giro(lon, lat, rumbo) pone ese punto en +y con su norte hacia −z (girado «rumbo»
  // grados hacia el este). T.set({ Q }) admite también el giro ya hecho (un Quaternion).
  const geo = (lon, lat) => { const la = THREE.MathUtils.degToRad(lat), lo = THREE.MathUtils.degToRad(lon); return [la, lo]; };
  T.giro = (lon, lat, rumbo = 0) => {
    const [la, lo] = geo(lon, lat), S = Math.sin(la), C = Math.cos(la), s = Math.sin(lo), c = Math.cos(lo);
    const e = new THREE.Vector3(-s, 0, -c), n = new THREE.Vector3(-S * c, C, S * s), u = new THREE.Vector3(C * c, S, -C * s);
    const Ms = new THREE.Matrix4().makeBasis(e, n, u), Mt = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
    const Rm = Mt.multiply(Ms.transpose());
    const q = new THREE.Quaternion().setFromRotationMatrix(Rm);
    if (rumbo) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -THREE.MathUtils.degToRad(rumbo)));
    return q;
  };
  T.set = ({ SOL: s, Q, rot = 0, luces = 1 }) => {
    if (s) SOL.copy(s).normalize();
    if (Q) tierra.quaternion.copy(Q); else tierra.rotation.set(0, rot, 0);
    uT.luces.value = luces;
  };
  T.alCamara = camL => {
    const C = camL.position;
    estrellas.position.copy(C);
    solM.position.copy(C).addScaledVector(SOL, DSOL); solM.lookAt(C);
    // el Sol visto a través de la atmósfera (rozando el borde): más rojo y más débil
    const hm = C.dot(SOL) < 0 ? _x.copy(C).cross(SOL).length() - RT : 1e9;
    const rojo = 1 - THREE.MathUtils.smoothstep(hm, 4, 70), k = THREE.MathUtils.smoothstep(hm, -3, 22);
    uS.tinte.value.setRGB(1.0, 0.97 - 0.5 * rojo, 0.92 - 0.75 * rojo); uS.k.value = 0.15 + 0.85 * k;
    const dentro = C.length() < RA;
    matA.side = dentro ? THREE.BackSide : THREE.FrontSide;
  };
  T.paraEntorno = si => { estrellas.visible = !si; solM.visible = !si; };
  T.lonlat = (lon, lat, alt = 0) => {
    const [la, lo] = geo(lon, lat), r = RT + alt;
    // en la esfera de three.js la longitud 0 mira a +x y la 90° E a −z; después, el giro actual de la Tierra
    return new THREE.Vector3(r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)).applyQuaternion(tierra.quaternion);
  };
  return T;
}
