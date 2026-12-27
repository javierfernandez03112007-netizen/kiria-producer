// EL AIRE que comparten el terreno, los pinos y los montes: lo mojado (descarga.js), la luz del fuego (fuego.js) y la bruma de la distancia. Se monta después de esos dos módulos.
//   const aire = makeAire(THREE, { fuego, agua })  → { U, glsl, set(t) }      En tu sombreador: uniforms: { ...aire.U }, fragmentShader: aire.glsl + '…'
//   vec3 mas(vec3 w, vec3 c, vec3 alb, float alt)  c: color ya iluminado (lineal, antes de ACES) · alb: color del material · w: punto del mundo → lo moja, le suma el fuego y la bruma
//   Sueltas: float mojado(vec3 w, float t) (0 seco … 1 empapado) · vec3 luzFuego(vec3 w, vec3 n) · vec3 bruma(vec3 c, vec3 w) · uniform float uT (el reloj)
export function makeAire(THREE, { fuego, agua } = {}) {
  const U = { ...(fuego ? fuego.luzU : {}), ...(agua ? agua.mojadoU : {}), uT: { value: 0 }, uMo: { value: 1 }, uBr: { value: 0.00026 }, uBrC: { value: new THREE.Vector3(0.56, 0.70, 0.90) } };
  const glsl = `${fuego ? fuego.luzGLSL : 'vec3 luzFuego(vec3 w, vec3 n) { return vec3(0.0); }'}
${agua ? agua.mojadoGLSL : 'float mojado(vec3 w, float t) { return 0.0; }'}
uniform float uT, uBr, uMo; uniform vec3 uBrC;
vec3 bruma(vec3 c, vec3 w) { return mix(c, uBrC, 1.0 - exp(-max(0.0, length(w - cameraPosition) - 40.0) * uBr)); }
vec3 mas(vec3 w, vec3 c, vec3 alb, float alt) { c = c * (1.0 - 0.36 * uMo * mojado(w, uT)) + alb * luzFuego(w, vec3(0.0)); return bruma(c, w); }
`;
  return { U, glsl, set(t, seca = 0) { U.uT.value = t; U.uMo.value = 1 - seca; } };
}
