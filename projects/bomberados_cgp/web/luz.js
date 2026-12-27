// LA LUZ de «Abajo cortan la luz», DE CINE: la última luz, con el cielo todavía claro (Belfast, 10 minutos después de ponerse el sol; Poly Haven, CC0). El sol ya no da: lo dorado queda al fondo de la calle (a la izquierda del
// que mira la fachada, −X), arriba el azul malva con nubecillas, y la fachada recibe el cielo entero: se lee toda, pero las ventanas encendidas mandan. La usan la escena y todas las pruebas.
//   const E = await ponLuz(R, THREE, renderer, scene, { fondo: true })      la fachada, en z = 0 y mirando a +Z; la calle, a lo largo de X
//   E = { sol, dir, hdr, env, rot, cielo, amb, fondo, seguir(p), sombraTam(m), brillo(material, k) }
//   · o.hacia = [x, z]: hacia dónde queda el resplandor de la puesta (por defecto, [−0,97, 0,25]: el fondo de la calle por la izquierda). [0, −1] = detrás de las casas. Si la fachada lleva la luz horneada, el horno ha de usar el MISMO giro (E.rot)
//   · sol: no es el sol: es la parte más clara del cielo hecha DirectionalLight con SOMBRA MUY BLANDA (la que dejan balcones, toldos, cornisa y personas). Su dirección se lee de E.dir y su color, de E.sol.color.
//   · amb: la luz media del cielo (Vector3), para los sombreadores propios.   · E.rot y E.cielo: giro y fuerza del HDRI, para reflejarlo en los cristales (ventanas.js los usa).
//   · o.env = false: lo mate no consulta el mapa de entorno (lo más caro de cada punto en esta máquina): el cielo va en 9 números (LightProbe) y solo reflejan los materiales a los que se les pida con E.brillo(m, k).
// ACES con exposición 1 y, encima, el ACABADO de cine (el de bomberados_sonido, con la viñeta y el contraste más bajos: la imagen ya es oscura). No añade brillos ni desenfoca nada.
export const LUZ = { hdri: 'belfast_sunset_puresky', nubes: './hdri/belfast_sunset_puresky_cielo8k.jpg', rot: -1.77, hacia: [-0.7, -0.7], ambiente: 0.34, fondoK: 0.92, dosel: 0.45, rebote: 0.42, expo: 1, sat: 1.06, con: 1.14, vin: 0.26 };
const BRILLO = 1.12;                                                                              // acimut (en la foto) del resplandor por donde se ha puesto el sol
function acabado(THREE, renderer, K) {
  const C = THREE.ShaderChunk, n = new THREE.Vector2(); renderer.getDrawingBufferSize(n); if (window.SIN_ACABADO || C.tonemapping_pars_fragment.includes('acabadoCine')) return; const f = x => x.toFixed(3);
  const G = `vec3 acabadoCine( vec3 c ) {
    c = pow( clamp( c, 0.0, 1.0 ), vec3( 0.4545 ) ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = clamp( l + ( c - l ) * ${f(K.sat)}, 0.0, 1.0 );
    const float P = 0.42; c = mix( P * pow( c / P, vec3( ${f(K.con)} ) ), 1.0 - ( 1.0 - P ) * pow( ( 1.0 - c ) / ( 1.0 - P ), vec3( ${f(K.con)} ) ), step( P, c ) );
    l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c += 0.032 * l * ( 1.0 - l ) * ( 1.0 - l ) * 4.0 * vec3( -0.9, 0.15, 1.0 ) + 0.045 * pow( l, 1.3 ) * vec3( 1.0, 0.42, -0.85 );
    vec2 q = gl_FragCoord.xy / vec2( ${f(n.x)}, ${f(n.y)} ) - vec2( 0.5, 0.52 ); float r = clamp( length( q * vec2( 0.95, 1.05 ) ) / 0.70 - 0.35, 0.0, 1.0 ); c *= 1.0 - ${f(K.vin)} * pow( r, 1.6 );
    return pow( clamp( c, 0.0, 1.0 ), vec3( 2.2 ) );
  }\n`, s = C.tonemapping_pars_fragment, i = s.indexOf('vec3 ACESFilmicToneMapping'), j = i < 0 ? -1 : s.indexOf('return saturate( color );', i);
  if (j > 0) C.tonemapping_pars_fragment = s.slice(0, i) + G + s.slice(i, j) + 'return acabadoCine( color );' + s.slice(j + 25);
  if (!C.tonemapping_pars_fragment.includes('return acabadoCine')) throw new Error('luz.js: no encuentro el mapeo ACES para poner el acabado');
}
export async function ponLuz(R, THREE, renderer, scene, o = {}) {
  const C = { ...LUZ, ...(window.LUZ || {}), ...o }; if (C.hacia) C.rot = BRILLO - Math.atan2(C.hacia[1], C.hacia[0]); R.prepararRenderer(renderer, { exposicion: C.expo }); renderer.toneMapping = THREE.ACESFilmicToneMapping; acabado(THREE, renderer, C);
  // sol: 0 y luego se le da color: estos HDRI no tienen disco de sol por encima del recorte y R.entorno dividiría 0 / 0 (todo negro)
  const E = await R.entorno(renderer, scene, { hdri: C.hdri, fondo: false, rotacion: C.rot, intensidad: 1, sol: 0, recorte: 24, sombraTam: o.sombraTam ?? 26, sombraRes: o.sombraRes ?? 2048 });
  // el cielo, medido en la propia foto: color medio (amb), hacia dónde está lo más claro de lo que VE la fachada (z > 0) y los 9 armónicos de la irradiancia
  const { data, width: W, height: H } = E.hdr.image, p = 8, v = new THREE.Vector3(), amb = [0, 0, 0], col = [0, 0, 0], c1 = Math.cos(C.rot), s1 = Math.sin(C.rot), T = 2 * Math.PI, sh = new THREE.SphericalHarmonics3(), b = new Array(9);
  for (let y = p / 2; y < H; y += p) { const th = (0.5 - y / H) * Math.PI, dO = (T / W * p) * (Math.PI / H * p) * Math.cos(th);
    for (let x = p / 2; x < W; x += p) { const ph = (x / W - 0.5) * T, i = (y * W + x) * 4, a = Math.cos(th) * Math.cos(ph), e = Math.cos(th) * Math.sin(ph), d = new THREE.Vector3(a * c1 + e * s1, Math.sin(th), -a * s1 + e * c1);
      THREE.SphericalHarmonics3.getBasisAt(d, b); for (let k = 0; k < 9; k++) { const s = b[k] * dO; sh.coefficients[k].x += data[i] * s; sh.coefficients[k].y += data[i + 1] * s; sh.coefficients[k].z += data[i + 2] * s; }
      if (y > H / 2) continue; const l = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722, w = d.z > 0 ? l * l * dO : 0; v.addScaledVector(d, w); for (let k = 0; k < 3; k++) { amb[k] += data[i + k] * dO; col[k] += data[i + k] * w; } } }
  const cielo = C.ambiente * T / ((amb[0] + amb[1] + amb[2]) / 3), cm = Math.max(...col), D = v.normalize(); D.y = Math.max(D.y, 0.62); D.z = Math.max(D.z, 0.38); D.normalize(); E.dir.copy(D);
  E.rot = C.rot; E.cielo = cielo; E.amb = new THREE.Vector3(...amb).multiplyScalar(cielo / T); const rel = 1 - C.dosel * 0.55;
  E.sol.color.setRGB(col[0] / cm, col[1] / cm, col[2] / cm); E.sol.intensity = C.dosel * Math.PI * C.ambiente; renderer.shadowMap.type = THREE.PCFShadowMap; E.sol.shadow.radius = 5; E.sol.shadow.normalBias = 0.05;
  if (o.env === false) { scene.environment = null; const s2 = sh.clone(); s2.scale(cielo * rel); E.sonda = new THREE.LightProbe(s2, 1); scene.add(E.sonda); } else scene.environmentIntensity = cielo * rel;
  E.brillo = (m, k = 1) => { m.envMap = E.env; m.envMapIntensity = cielo * k; m.envMapRotation.set(0, C.rot, 0); m.needsUpdate = true; return m; };
  E.rebote = new THREE.HemisphereLight(0x000000, new THREE.Color(1.0, 0.86, 0.74), C.ambiente * Math.PI * C.rebote); scene.add(E.rebote);      // lo que devuelven la acera y las casas de enfrente: sin esto, los balcones por debajo salen negros
  // el fondo: el color, del HDRI; el detalle de las nubes, de la foto de 8k (a 2k salen borrosas): color · foto / foto emborronada
  if (o.fondo !== false) { const nub = await new THREE.TextureLoader().loadAsync(new URL(C.nubes, import.meta.url).href); nub.colorSpace = THREE.SRGBColorSpace; nub.wrapS = THREE.RepeatWrapping; nub.generateMipmaps = true; nub.minFilter = THREE.LinearMipmapLinearFilter;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { h: { value: E.hdr }, n: { value: nub }, r: { value: new THREE.Vector2(Math.cos(-C.rot), Math.sin(-C.rot)) }, k: { value: cielo * C.fondoK } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform sampler2D h, n; uniform vec2 r; uniform float k; void main(){ vec3 q = normalize(vec3(d.x * r.x + d.z * r.y, d.y, -d.x * r.y + d.z * r.x)); vec2 u = vec2(atan(q.z, q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5); vec3 c = textureLod(h, u, 0.0).rgb;
        if (u.y > 0.503) { vec2 w = vec2(u.x, u.y * 2.0 - 1.0); c *= clamp((textureLod(n, w, 0.0).rgb + 0.01) / (textureLod(n, w, 2.6).rgb + 0.01), 0.6, 1.6); } gl_FragColor = vec4(c * k, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    E.fondo = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m); E.fondo.frustumCulled = false; E.fondo.renderOrder = 1000; scene.add(E.fondo); }
  E.sombraTam = m => { const c = E.sol.shadow.camera; if (Math.abs(c.right - m / 2) < 0.01) return; c.left = c.bottom = -m / 2; c.right = c.top = m / 2; c.updateProjectionMatrix(); };
  E.seguir(new THREE.Vector3(0, 8, 0)); console.log('> luz', C.hdri, 'cielo ' + cielo.toFixed(3), 'amb', E.amb.toArray().map(x => x.toFixed(2)).join(' '), 'dir', D.toArray().map(x => x.toFixed(3)).join(' ')); return E;
}
