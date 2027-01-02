// LA LUZ de «¡Sin atar!», DE CINE: la última hora de la tarde, con el sol bajo (19°) y dorado. La misma de «¡Ya ha explotado!», pero el dron mira A LO LARGO de la presa (hacia −X): el sol entra por detrás de él y por la izquierda, desde el valle:
// las caras que miran al dron llevan sol, las sombras largas se van hacia el fondo y a la derecha, sobre la coronación, y la pared (y la lona) lo reciben de lado. La usan la escena y todas las pruebas. ACES con exposición 1,0 y, encima, el ACABADO de cine.
//   const E = await ponLuz(R, THREE, renderer, scene, { fondo })   → { sol, dir, irradiancia, hdr, env, seguir(p), sombraTam(m) }      LA DIRECCIÓN DEL SOL SE LEE DE E.dir (y su color, de E.sol.color); nadie la escribe a mano
// sol medido (E.dir): [0,763, 0,327, 0,557], 19° de altura: una cosa de 1 m de alto echa 2,9 m de sombra, hacia −X y −Z
export const HDRI = window.HDRI_LUZ ?? 'qwantani_late_afternoon_puresky', ROT = window.ROT_LUZ ?? -1.78, CIE = window.CIE_LUZ ?? 0.85, SOL = window.SOL_LUZ ?? 1.35, EXPO = window.EXPO_LUZ ?? 1;
// EL ACABADO (lo que haría un colorista): contraste en S, sombras un punto hacia el azul verdoso, luces hacia el ámbar, y las esquinas algo más oscuras. Va dentro del mapeo de tonos de three: lo llevan todos los
// materiales que incluyan <tonemapping_fragment> (también los ShaderMaterial propios). No toca los rótulos ni desenfoca nada. window.SIN_ACABADO = true lo quita (para comparar)
function acabado(THREE, renderer) {
  const C = THREE.ShaderChunk, n = new THREE.Vector2(); renderer.getDrawingBufferSize(n); if (window.SIN_ACABADO || C.tonemapping_pars_fragment.includes('acabadoCine')) return;
  const G = `vec3 acabadoCine( vec3 c ) {
    c = pow( clamp( c, 0.0, 1.0 ), vec3( 0.4545 ) ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = clamp( l + ( c - l ) * 1.08, 0.0, 1.0 );
    const float P = 0.46; c = mix( P * pow( c / P, vec3( 1.18 ) ), 1.0 - ( 1.0 - P ) * pow( ( 1.0 - c ) / ( 1.0 - P ), vec3( 1.18 ) ), step( P, c ) );
    l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c += 0.032 * l * ( 1.0 - l ) * ( 1.0 - l ) * 4.0 * vec3( -0.9, 0.15, 1.0 ) + 0.045 * pow( l, 1.3 ) * vec3( 1.0, 0.42, -0.85 );
    vec2 q = gl_FragCoord.xy / vec2( ${n.x.toFixed(1)}, ${n.y.toFixed(1)} ) - vec2( 0.5, 0.52 ); float r = clamp( length( q * vec2( 0.95, 1.05 ) ) / 0.70 - 0.35, 0.0, 1.0 ); c *= 1.0 - 0.40 * pow( r, 1.6 );
    return pow( clamp( c, 0.0, 1.0 ), vec3( 2.2 ) );
  }\n`, s = C.tonemapping_pars_fragment, i = s.indexOf('vec3 ACESFilmicToneMapping'), j = i < 0 ? -1 : s.indexOf('return saturate( color );', i);
  if (j > 0) C.tonemapping_pars_fragment = s.slice(0, i) + G + s.slice(i, j) + 'return acabadoCine( color );' + s.slice(j + 25);
  if (!C.tonemapping_pars_fragment.includes('return acabadoCine')) throw new Error('luz.js: no encuentro el mapeo ACES para poner el acabado');
}
export async function ponLuz(R, THREE, renderer, scene, o = {}) {
  R.prepararRenderer(renderer, { exposicion: EXPO }); renderer.toneMapping = THREE.ACESFilmicToneMapping; acabado(THREE, renderer);
  const E = await R.entorno(renderer, scene, { hdri: HDRI, fondo: o.fondo ?? false, rotacion: ROT, intensidad: CIE, sol: SOL, recorte: 24, sombraTam: o.sombraTam ?? 18, sombraRes: 4096 });
  E.sombraTam = m => { const c = E.sol.shadow.camera; if (Math.abs(c.right - m / 2) < 0.01) return; c.left = c.bottom = -m / 2; c.right = c.top = m / 2; c.updateProjectionMatrix(); };
  E.seguir(new THREE.Vector3(0, 0.8, -0.6));
  return E;
}
