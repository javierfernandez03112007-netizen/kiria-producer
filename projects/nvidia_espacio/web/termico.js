// «IA en el espacio»: LA CÁMARA TÉRMICA (la misma paleta en todas las piezas). Lo frío en azul, lo templado en morado y rojo, lo caliente
// en naranja y amarillo, lo que quema en blanco: como las cámaras térmicas de verdad (paleta «arcoíris»). En el vídeo es como se ve el
// calor (frases 6 y 7: los chips, el café del termo, el líquido, los radiadores y su luz infrarroja).
//   import { colorTermico, PALETA_GLSL, crearTermico } from './termico.js';
//   colorTermico(x, color?)          x de 0 (frío) a 1 (lo más caliente) → THREE.Color (lineal; > 1 en lo blanco, para el florecido)
//   PALETA_GLSL                      la misma en GLSL: vec3 paletaTermica(float x)
//   const TM = crearTermico()        uniformes comunes del barrido: TM.U.term (0–1, cuánto de la escena se ve en térmico),
//                                    TM.U.plano (vec4: dirección (xyz, mundo) y posición del frente del barrido (w, metros): lo que queda
//                                    por detrás del frente (dot(p, dir) < w) ya está en térmico; w muy grande = todo), TM.U.ancho (m, el borde)
//   TM.termizar(material, temp, opciones?)  añade al material el modo térmico (onBeforeCompile). temp: 0–1, o un objeto { value }
//                                    para animarlo; opciones.grad = [x, y, z, k] (la temperatura sube k por metro a lo largo de ese eje
//                                    LOCAL de la pieza), opciones.instTemp = true (la temperatura de cada instancia en instanceColor.r)
//   TM.material(temp)                material ya solo térmico (MeshBasic con la paleta), para lo que solo existe en la vista térmica
import * as THREE from 'three';

const PAL = [
  [0.00, [0.010, 0.014, 0.10]],
  [0.12, [0.020, 0.060, 0.45]],
  [0.26, [0.080, 0.180, 0.95]],
  [0.38, [0.330, 0.040, 0.62]],
  [0.50, [0.780, 0.020, 0.200]],
  [0.62, [1.000, 0.180, 0.020]],
  [0.75, [1.000, 0.520, 0.000]],
  [0.87, [1.000, 0.880, 0.120]],
  [1.00, [1.600, 1.550, 1.200]],
];
export function colorTermico(x, c = new THREE.Color()) {
  x = Math.min(1, Math.max(0, x));
  for (let i = 1; i < PAL.length; i++) {
    if (x <= PAL[i][0]) {
      const [a, ca] = PAL[i - 1], [b, cb] = PAL[i], u = (x - a) / (b - a), s = u * u * (3 - 2 * u);
      return c.setRGB(ca[0] + (cb[0] - ca[0]) * s, ca[1] + (cb[1] - ca[1]) * s, ca[2] + (cb[2] - ca[2]) * s);
    }
  }
  const l = PAL[PAL.length - 1][1]; return c.setRGB(l[0], l[1], l[2]);
}
const f3 = v => `vec3(${v.map(x => x.toFixed(4)).join(', ')})`;
export const PALETA_GLSL = `vec3 paletaTermica(float x){
  x = clamp(x, 0.0, 1.0);
  ${PAL.slice(1).map(([b, cb], i) => { const [a, ca] = PAL[i]; return `if (x <= ${b.toFixed(3)}) { float u = smoothstep(${a.toFixed(3)}, ${b.toFixed(3)}, x); return mix(${f3(ca)}, ${f3(cb)}, u); }`; }).join('\n  ')}
  return ${f3(PAL[PAL.length - 1][1])};
}`;

export function crearTermico() {
  const U = {
    term: { value: 0 },                                    // 0 = nada en térmico, 1 = lo barrido en térmico
    plano: { value: new THREE.Vector4(0, 1, 0, 1e6) },     // dirección del barrido y posición del frente (w); 1e6 = todo
    ancho: { value: 0.04 },                                // grosor del borde luminoso del frente (m)
    ruidoT: { value: 0.0 },                                // tiempo para el parpadeo leve del sensor (s)
  };
  function termizar(mat, temp, op = {}) {
    const uT = typeof temp === 'object' ? temp : { value: temp };
    const g = op.grad || [0, 1, 0, 0];
    mat.userData.temp = uT;
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      sh.uniforms.uTerm = U.term; sh.uniforms.uPlano = U.plano; sh.uniforms.uAncho = U.ancho; sh.uniforms.uRuidoT = U.ruidoT;
      sh.uniforms.uTemp = uT; sh.uniforms.uGrad = { value: new THREE.Vector4(...g) };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWPosT; varying float vTempL;
          uniform vec4 uGrad;`)
        .replace('#include <fog_vertex>', `#include <fog_vertex>
          { vec4 wpT = vec4(transformed, 1.0);
            float tl = dot(transformed, uGrad.xyz) * uGrad.w;
            #ifdef USE_INSTANCING
              wpT = instanceMatrix * wpT;
            #endif
            ${op.instTemp ? '#ifdef USE_INSTANCING_COLOR\n tl += instanceColor.r;\n #endif' : ''}
            vWPosT = (modelMatrix * wpT).xyz; vTempL = tl; }`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vWPosT; varying float vTempL;
          uniform float uTerm, uAncho, uTemp, uRuidoT; uniform vec4 uPlano;
          ${PALETA_GLSL}`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
          {
            float dP = dot(vWPosT, uPlano.xyz) - uPlano.w;
            float kT = uTerm * (1.0 - smoothstep(-uAncho * 0.5, 0.0, dP));
            float borde = uTerm * (1.0 - smoothstep(0.0, uAncho, abs(dP + uAncho * 0.5))) * step(uPlano.w, 1e5);
            // la vista térmica: la temperatura de la pieza, con un sombreado muy suave (las cámaras térmicas ven bordes) y un grano leve
            vec3 nT = normalize(cross(dFdx(vWPosT), dFdy(vWPosT)));
            float sombreo = 0.80 + 0.20 * abs(dot(nT, normalize(cameraPosition - vWPosT)));
            float gr = fract(sin(dot(floor(gl_FragCoord.xy * 0.5) + floor(uRuidoT * 24.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
            vec3 tc = paletaTermica(uTemp + vTempL + gr * 0.012) * sombreo;
            gl_FragColor.rgb = mix(gl_FragColor.rgb, tc, kT);
            gl_FragColor.a = mix(gl_FragColor.a, 1.0, kT * ${op.opacoEnTermico === false ? '0.0' : '1.0'});
            gl_FragColor.rgb += vec3(0.6, 0.85, 1.0) * borde * 2.5;
          }`);
    };
    mat.customProgramCacheKey = () => 'termico|' + (op.instTemp ? 'i' : '') + (op.opacoEnTermico === false ? 't' : '');
    mat.needsUpdate = true;
    return mat;
  }
  function material(temp, op = {}) {
    const m = new THREE.MeshBasicMaterial({ color: colorTermico(typeof temp === 'object' ? temp.value : temp), transparent: !!op.transparente, depthWrite: !op.transparente });
    const uT = typeof temp === 'object' ? temp : { value: temp };
    m.userData.temp = uT;
    m.onBeforeRender = () => { colorTermico(uT.value, m.color); };
    return m;
  }
  return { U, termizar, material, colorTermico, PALETA_GLSL };
}
