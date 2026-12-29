// LA LUZ DE DENTRO de la casa (casa.js): el sol que entra por la ventana (recortado por el hueco, calculado, no por el mapa de sombras), el cielo que llega según lo lejos que se esté de la ventana, y el rebote cálido del suelo y de las baldosas.
// Nada de luces de three: es un parche barato (sin ruido) para cualquier material Standard/Physical.   const L = makeLuz(THREE, SIT, E) → { dentro(material, { k (rebote), frente (luz de frente) }) → el mismo material }
export function makeLuz(THREE, SIT, E) {
  const { ventana: W } = SIT.CASA, Z = SIT.CASA.z, d = E && E.dir ? E.dir.clone().normalize() : new THREE.Vector3(-0.496, 0.327, 0.804).normalize();
  const U = { uCaj: { value: new THREE.Vector4(3.24, 5.96, 2.75, 0) }, uSolD: { value: d }, uHue: { value: new THREE.Vector4(W.x0 + 0.02, W.x1 - 0.13, W.y0 + 0.03, W.y1 - 0.09) }, uHuZ: { value: new THREE.Vector4(Z, Z - 0.24, (W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2) }, uAmb: { value: new THREE.Vector4(0.95, 0.15, 0.8, 1) } };
  const dentro = (m, o = {}) => { if (m.userData.dentro) return m; m.userData.dentro = true; const f = m.onBeforeCompile, k0 = m.customProgramCacheKey ? m.customProgramCacheKey() : '', re = (o.k ?? 1).toFixed(3), fr = (o.frente ?? 0).toFixed(3);
    m.onBeforeCompile = function (s, r) { if (f) f.call(this, s, r); Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDen;').replace('#include <project_vertex>', '#include <project_vertex>\nvDen = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vDen; uniform vec3 uSolD; uniform vec4 uHue, uHuZ, uAmb, uCaj;
        float huecoS(float z) { float e = (z - vDen.z) / uSolD.z; if (e < 0.004) return 1.0; vec2 q = vDen.xy + uSolD.xy * e; float w = 0.004 + 0.009 * e; vec4 a = smoothstep(vec4(-w), vec4(w), vec4(q.x - uHue.x, uHue.y - q.x, q.y - uHue.z, uHue.w - q.y)); return a.x * a.y * a.z * a.w; }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (vDen.x > uCaj.x && vDen.x < uCaj.y && vDen.y < uCaj.z && vDen.z < uHuZ.x - 0.001) { float so = min(huecoS(uHuZ.x), huecoS(uHuZ.y)); reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so;
          vec3 nW = inverseTransformDirection(normal, viewMatrix), aV = vec3(clamp(vDen.x, uHue.x, uHue.y), clamp(vDen.y, uHue.z, uHue.w), uHuZ.y) - vDen, cV = vec3(uHuZ.z, uHuZ.w, uHuZ.y) - vDen; float pr = max(0.0, uHuZ.y - vDen.z), l2 = dot(cV, cV), en = smoothstep(uHuZ.y, uHuZ.x, vDen.z);
          float ve = clamp(0.30 + 0.70 * dot(nW, normalize(cV)), 0.0, 1.0) * uAmb.x / (1.0 + uAmb.z * l2) + uAmb.y; ve = mix(ve, 1.0, en);
          reflectedLight.indirectDiffuse *= ve; reflectedLight.indirectSpecular *= ve * 0.9;
          float su = clamp(0.55 - 0.45 * nW.y + 0.25 * nW.x, 0.0, 1.0) * (1.0 - en) / (1.0 + 0.35 * l2); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.300, 0.235, 0.165) * su * ${re} + diffuseColor.rgb * vec3(1.02, 0.96, 0.88) * ${fr} * (0.40 + 0.60 * max(nW.z, 0.0)) * (1.0 - en); }`); };
    m.customProgramCacheKey = () => k0 + '|dentro' + re + fr; m.needsUpdate = true; return m; };
  return { dentro, U };
}
