// «IA en el espacio»: LO QUE SE VE A ESCALA DE LA TIERRA (escena LEJOS, en km, centro de la Tierra en el origen).
//   - La órbita del amanecer al atardecer (heliosíncrona): un anillo de luz a 520 km justo sobre la frontera del día y la noche (frase 4),
//     que se dibuja (dibujo 0–1), y el satélite que la recorre como un punto de luz con estela (fase, en vueltas).
//   - El millón (frase 5): puntos de luz en anillos que pasan cerca de los polos (inclinación ≈ 97,6°), agrupados alrededor de la línea
//     del amanecer (sol casi constante, como presenta SpaceX sus satélites de Starmind), entre 500 y 2.000 km; se encienden por tandas
//     (millon 0–1) y se mueven por su órbita (t, s). Es un PERMISO para hasta 1.000.000: el dibujo no dice que existan.
//   const O = crearOrbita(LEJOS)
//   O.set({ SOL, Q, dibujo, fase, punto, millon, tM, brillo, grosor, red, foco })   Q = el giro de la Tierra (el mismo que T.set),   red = brillo de las líneas de las órbitas del millón   SOL = dirección del Sol (unitaria, ejes de LEJOS)
//   foco (km, ejes de LEJOS; opcional): el millón se enciende desde ese punto hacia fuera (los vecinos primero) y no anillo a anillo
//   vecinos (0–1; con foco): el enjambre de satélites alrededor del foco, para verlo de cerca (ver «los vecinos»)
//   vecinosOla (km; opcional): los vecinos se encienden hasta esa distancia del foco (si no se da, con la ola del millón)
//   O.posSat(fase, SOL)   dónde está el satélite (km) en esa fase
import * as THREE from 'three';
import { RT } from './tierra.js';

const ALT = 520, INC = THREE.MathUtils.degToRad(97.6);

// base del plano de la órbita del amanecer: la normal casi hacia el Sol (el plano contiene la frontera del día y la noche); el anillo
// pasa cerca de los polos (eje y de la Tierra en three.js)
function baseOrbita(SOL, polo, giroExtra = 0, out = {}) {
  // normal del plano: el Sol proyectado en el ecuador, inclinada INC − 90° (heliosíncrona del amanecer). Ejes de la Tierra (polo = su eje
  // con el giro actual), porque la órbita no gira con la Tierra: va con el Sol.
  const s = SOL.clone().addScaledVector(polo, -SOL.dot(polo)); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize();
  const n = s.clone().applyAxisAngle(polo, giroExtra);
  const eje = new THREE.Vector3().crossVectors(polo, n).normalize();     // nodo ascendente (en el ecuador)
  n.applyAxisAngle(eje, INC - Math.PI / 2);
  const u = eje.clone(), v = new THREE.Vector3().crossVectors(n, u).normalize();
  out.n = n; out.u = u; out.v = v; return out;
}

export function crearOrbita(LEJOS) {
  const O = { grupo: new THREE.Group() }; LEJOS.add(O.grupo);
  const SOL = new THREE.Vector3(1, 0, 0), POLO = new THREE.Vector3(0, 1, 0);

  // ---- el anillo de luz: una cinta que mira a la cámara (línea de grosor constante en pantalla) hecha con puntos muy juntos
  const NA = 2048;
  const posA = new Float32Array(NA * 3), uA = new Float32Array(NA);
  for (let i = 0; i < NA; i++) uA[i] = i / NA;
  const gA = new THREE.BufferGeometry();
  gA.setAttribute('position', new THREE.BufferAttribute(posA, 3)); gA.setAttribute('u', new THREE.BufferAttribute(uA, 1));
  const uniA = { dibujo: { value: 0 }, fase: { value: 0 }, brillo: { value: 1 }, pr: { value: window.PR || 1 }, grosor: { value: 3.0 } };
  const matA = new THREE.ShaderMaterial({
    uniforms: uniA, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float u; uniform float dibujo, fase, pr, grosor; varying float vK;
      void main(){
        // se dibuja desde la posición del satélite hacia atrás; delante del satélite, más tenue
        float d = fract(fase - u);                 // 0 = el satélite, sube hacia atrás
        float vis = step(d, dibujo);
        vK = vis * (0.45 + 1.2 * exp(-d * 14.0));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = grosor * pr * vis;
      }`,
    fragmentShader: `uniform float brillo; varying float vK;
      void main(){ vec2 q = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(q)); if (vK <= 0.0) discard;
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * a * vK * brillo * 1.6, 1.0); }`,
  });
  const anillo = new THREE.Points(gA, matA); anillo.frustumCulled = false; anillo.renderOrder = 3; O.grupo.add(anillo);

  // ---- el satélite: un punto muy brillante con su destello
  const uniS = { k: { value: 0 }, pr: { value: window.PR || 1 } };
  const gS = new THREE.BufferGeometry(); gS.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  const matS = new THREE.ShaderMaterial({
    uniforms: uniS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float pr; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 34.0 * pr; }`,
    fragmentShader: `uniform float k; void main(){ vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
      float a = exp(-r * r * 60.0) * 6.0 + exp(-r * 7.0) * 0.6 + max(0.0, 1.0 - abs(q.x) * 60.0) * max(0.0, 1.0 - r) * 0.5 + max(0.0, 1.0 - abs(q.y) * 60.0) * max(0.0, 1.0 - r) * 0.5;
      gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * a * k, 1.0); }`,
  });
  const sat = new THREE.Points(gS, matS); sat.frustumCulled = false; sat.renderOrder = 4; O.grupo.add(sat);

  // ---- el millón: no se pintan un millón (no se distinguirían): 320 anillos con su línea tenue (la red de luz) y 90.000 puntos que la
  // recorren; de lejos parecen la nube entera. Los planos se reparten alrededor de la línea del amanecer (más densos cerca de ella).
  const NR = 320, PR_ = 280, NM = NR * PR_, SEG = 160;
  let a = 987654321; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const anillos = [];
  for (let r = 0; r < NR; r++) {
    const g = (rnd() + rnd() + rnd() + rnd() - 2) * 0.9;                     // ≈ normal, sigma ≈ 0,52 rad (30°)
    anillos.push({ giro: Math.max(-1.45, Math.min(1.45, g)), alt: 500 + 1500 * Math.pow(rnd(), 1.4), f0: rnd(), orden: rnd() });
  }
  anillos.sort((x, y) => Math.abs(x.giro) - Math.abs(y.giro));               // se encienden primero los de la línea del amanecer
  anillos.forEach((x, i) => { x.orden = Math.min(0.97, (i / NR) * 0.9 + rnd() * 0.07); });
  const pM = new Float32Array(NM * 3), aM = new Float32Array(NM * 4);
  for (let r = 0; r < NR; r++) for (let k = 0; k < PR_; k++) {
    const i = r * PR_ + k, A = anillos[r];
    aM[i * 4] = A.giro; aM[i * 4 + 1] = A.alt; aM[i * 4 + 2] = A.f0 + k / PR_ + (rnd() - 0.5) * 0.002; aM[i * 4 + 3] = A.orden + rnd() * 0.02;
  }
  const NRL = 130;                                                         // anillos con su línea (los demás, solo puntos)
  const pL = new Float32Array(NRL * SEG * 2 * 3), aL = new Float32Array(NRL * SEG * 2 * 4);
  for (let r = 0; r < NRL; r++) for (let k = 0; k < SEG; k++) for (let e = 0; e < 2; e++) {
    const i = (r * SEG + k) * 2 + e, A = anillos[Math.floor(r * NR / NRL)];
    aL[i * 4] = A.giro; aL[i * 4 + 1] = A.alt; aL[i * 4 + 2] = (k + e) / SEG; aL[i * 4 + 3] = A.orden;
  }
  const VS_ORB = `attribute vec4 dat; uniform float millon, tM, Re; uniform vec3 sol, sN, polo;
      vec3 rot(vec3 p, vec3 k, float a){ return p * cos(a) + cross(k, p) * sin(a) + k * dot(k, p) * (1.0 - cos(a)); }
      vec3 posOrb(vec4 d, float mueve){
        vec3 Y = polo;
        vec3 n = rot(sN, Y, d.x);
        vec3 e = normalize(cross(Y, n));
        n = rot(n, e, ${(INC - Math.PI / 2).toFixed(5)});
        vec3 u = e, v = normalize(cross(n, u));
        float w = 6.2831853 / (5400.0 + d.y * 1.6);           // una vuelta en ≈ 95–125 min, acelerada en la vista (× 60)
        float ang = 6.2831853 * d.z + w * tM * 60.0 * mueve;
        return (u * cos(ang) + v * sin(ang)) * (Re + d.y);
      }
      float alSol(vec3 p){ float dS = dot(p, sol); float hS = length(p - sol * dS); return (dS > 0.0 || hS > Re + 40.0) ? 1.0 : 0.1; }
      // el orden en que se enciende cada punto: el de su anillo o, con foco (conFoco 1), su distancia al foco (nuestro satélite): se
      // encienden primero los vecinos y la ola de luces da la vuelta a la Tierra
      uniform vec3 foco; uniform float conFoco;
      float orden(vec4 d, vec3 p){ return mix(d.w, 0.93 * clamp(length(p - foco) / (2.0 * Re + 4000.0), 0.0, 1.0) + 0.04 * fract(d.w * 53.1), conFoco); }`;
  const gM = new THREE.BufferGeometry();
  gM.setAttribute('position', new THREE.BufferAttribute(pM, 3)); gM.setAttribute('dat', new THREE.BufferAttribute(aM, 4));
  const uniM = { millon: { value: 0 }, tM: { value: 0 }, sol: { value: SOL }, pr: { value: window.PR || 1 }, Re: { value: RT }, brillo: { value: 1 },
    sN: { value: new THREE.Vector3() }, polo: { value: POLO }, red: { value: 1 }, foco: { value: new THREE.Vector3() }, conFoco: { value: 0 } };
  const matM = new THREE.ShaderMaterial({
    uniforms: uniM, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${VS_ORB} uniform float pr; varying float vK;
      void main(){
        vec3 p = posOrb(dat, 1.0);
        float o = orden(dat, p), on = smoothstep(o, o + 0.04, millon);
        vK = on * alSol(p) * (0.6 + 0.4 * fract(dat.w * 91.7));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.8 + 1.4 * fract(dat.w * 37.0)) * pr * on;
      }`,
    fragmentShader: `uniform float brillo; varying float vK;
      void main(){ if (vK <= 0.001) discard; vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0; float a = exp(-r * r * 5.0);
        gl_FragColor = vec4(vec3(1.0, 0.88, 0.66) * a * vK * brillo * 1.1, 1.0); }`,
  });
  const nube = new THREE.Points(gM, matM); nube.frustumCulled = false; nube.renderOrder = 3; O.grupo.add(nube);
  const gL = new THREE.BufferGeometry();
  gL.setAttribute('position', new THREE.BufferAttribute(pL, 3)); gL.setAttribute('dat', new THREE.BufferAttribute(aL, 4));
  const matL = new THREE.ShaderMaterial({
    uniforms: uniM, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${VS_ORB} varying float vK;
      void main(){
        vec3 p = posOrb(dat, 0.0);
        float o = orden(dat, p), on = smoothstep(o, o + 0.06, millon);
        vK = on * alSol(p);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float brillo, red; varying float vK; void main(){ if (vK <= 0.001) discard; gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * vK * brillo * red * 0.05, 1.0); }`,
  });
  const lineas = new THREE.LineSegments(gL, matL); lineas.frustumCulled = false; lineas.renderOrder = 3; O.grupo.add(lineas);

  // ---- los vecinos: el millón visto de cerca. Los 90.000 puntos de arriba quedan a cientos de km unos de otros: de cerca no se ve
  // ninguno. Estos 7.000 rodean a nuestro satélite (el foco) en su misma capa, de 80 m a 3.000 km (repartidos en logaritmos: a cualquier
  // distancia de la cámara hay vecinos a la vista) y se encienden en la misma ola que el millón: al alejarse la cámara, cada vez más
  // lucecitas alrededor, antes de que se vea la Tierra entera con su nube. O.set({ vecinos: 0–1 }).
  const NV = 7000, aV = new Float32Array(NV * 4);
  for (let i = 0; i < NV; i++) {
    const D = 0.08 * Math.pow(37500, rnd());                                  // de 80 m a 3.000 km
    aV[i * 4] = rnd() * Math.PI * 2; aV[i * 4 + 1] = D; aV[i * 4 + 2] = (rnd() - 0.35) * Math.min(0.3 * D, 160); aV[i * 4 + 3] = rnd();
  }
  const gV = new THREE.BufferGeometry();
  gV.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); gV.setAttribute('dat', new THREE.BufferAttribute(aV, 4));
  uniM.vec = { value: 0 }; uniM.olaKm = { value: -1 };
  const matV = new THREE.ShaderMaterial({
    uniforms: uniM, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${VS_ORB} uniform float pr, vec, olaKm; varying float vK, vG;
      void main(){
        vec3 up = normalize(foco), e1 = normalize(cross(polo, up)), e2 = cross(up, e1);
        vec3 p = normalize(foco + (e1 * cos(dat.x) + e2 * sin(dat.x)) * dat.y) * (length(foco) + dat.z);
        float on;
        if (olaKm > 0.0) {                                       // la ola propia (O.set vecinosOla, km): se encienden los que quedan dentro
          float Dr = dat.y * (0.75 + 0.5 * fract(dat.w * 53.1));  // (frente de ola no del todo redondo)
          on = (1.0 - smoothstep(olaKm * 0.6, olaKm, Dr)) * vec;
        } else {
          float o = 0.93 * clamp(length(p - foco) / (2.0 * Re + 4000.0), 0.0, 1.0) + 0.04 * fract(dat.w * 53.1);
          on = smoothstep(o, o + 0.04, millon) * vec;
        }
        vG = step(0.82, fract(dat.w * 17.3));                      // uno de cada cinco: más fuerte y con una crucecita (el destello de los paneles)
        vK = on * alSol(p) * (0.55 + 0.45 * fract(dat.w * 91.7)) * (1.0 + 1.2 * vG);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (3.0 + 2.6 * fract(dat.w * 37.0)) * (1.0 + 1.6 * vG) * pr * min(on * 4.0, 1.0);
      }`,
    // (más brillantes que los de lejos: de cerca, cada uno es un satélite al Sol)
    fragmentShader: `uniform float brillo; varying float vK, vG;
      void main(){ if (vK <= 0.001) discard; vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0;
        float a = exp(-r * r * 7.0 * (1.0 + 1.6 * vG)) + 0.25 * exp(-r * 2.5);
        vec2 aq = abs(q) * 2.0;
        a += vG * 0.7 * (exp(-aq.y * 26.0) * pow(max(1.0 - aq.x, 0.0), 2.0) + exp(-aq.x * 26.0) * pow(max(1.0 - aq.y, 0.0), 2.0));
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.76) * a * vK * brillo * 6.0, 1.0); }`,
  });
  const vecinos = new THREE.Points(gV, matV); vecinos.frustumCulled = false; vecinos.renderOrder = 3; O.grupo.add(vecinos);

  const B = {};
  O.posSat = (fase, s = SOL, out = new THREE.Vector3()) => {
    baseOrbita(s, POLO, 0, B);
    const ang = fase * Math.PI * 2;
    return out.copy(B.u).multiplyScalar(Math.cos(ang)).addScaledVector(B.v, Math.sin(ang)).multiplyScalar(RT + ALT);
  };
  O.set = ({ SOL: s, Q, dibujo = 0, fase = 0, punto = 0, millon = 0, tM = 0, brillo = 1, grosor = 3, red = 1, foco = null, vecinos: kv = 0, vecinosOla = -1 } = {}) => {
    uniM.conFoco.value = foco ? 1 : 0; if (foco) uniM.foco.value.copy(foco);
    vecinos.visible = !!foco && kv > 0.001 && (millon > 0.001 || vecinosOla > 0); uniM.vec.value = kv; uniM.olaKm.value = vecinosOla;
    if (s) SOL.copy(s).normalize();
    POLO.set(0, 1, 0); if (Q) POLO.applyQuaternion(Q);
    baseOrbita(SOL, POLO, 0, B);
    const pa = gA.attributes.position;
    for (let i = 0; i < NA; i++) {
      const ang = (i / NA) * Math.PI * 2, r = RT + ALT;
      pa.setXYZ(i, (B.u.x * Math.cos(ang) + B.v.x * Math.sin(ang)) * r, (B.u.y * Math.cos(ang) + B.v.y * Math.sin(ang)) * r, (B.u.z * Math.cos(ang) + B.v.z * Math.sin(ang)) * r);
    }
    pa.needsUpdate = true;
    anillo.visible = dibujo > 0.001; uniA.dibujo.value = dibujo; uniA.fase.value = fase; uniA.brillo.value = brillo; uniA.grosor.value = grosor;
    sat.visible = punto > 0.001; uniS.k.value = punto;
    O.posSat(fase, SOL, _p); gS.attributes.position.setXYZ(0, _p.x, _p.y, _p.z); gS.attributes.position.needsUpdate = true;
    nube.visible = lineas.visible = millon > 0.001; uniM.millon.value = millon; uniM.tM.value = tM; uniM.brillo.value = brillo; uniM.red.value = red;
    uniM.sN.value.copy(SOL).addScaledVector(POLO, -SOL.dot(POLO)).normalize();
  };
  const _p = new THREE.Vector3();
  O.base = s => baseOrbita(s || SOL, POLO, 0, {});
  return O;
}
