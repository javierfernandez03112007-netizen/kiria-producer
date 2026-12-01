// ---------------------------------------------------------------- «Así funciona: el chip»: LUZ Y FONDO
// Reflejos: un estudio de fotografía en HDR (Poly Haven, CC0; el mismo del microondas) para que el cristal y el metal del móvil y de la máquina
// tengan brillos de caja de luz de verdad. Fondo: una esfera oscura con degradado (arriba / abajo) y un halo detrás del objeto, que cambia de tono
// en cada tramo (fábrica ámbar, móvil azul, arena cálida, silicio naranja, vacío violeta…). Luces: principal con sombra, contraluz y relleno suave,
// colocadas alrededor de lo que mira la cámara.
const ASSET = '/projects/chip_euv/web/assets/', PH = '/projects/microondas/web/assets/ph/';
const ENV = { file: 'brown_photostudio_02', res: '4k', rot: 0, env: 1 };
const TEXL = new THREE.TextureLoader(), PENDING = [];
function tx(path, srgb = true, rep = null) { let ok; PENDING.push(new Promise(a => { ok = a; })); const t = TEXL.load(path.startsWith('/') ? path : ASSET + path, () => ok(), undefined, () => { console.error('ERROR textura ' + path); ok(); });
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = 8; return t; }
function waitLoads() { return Promise.all(PENDING); }
const C3 = h => new THREE.Color(h);
// ---- el fondo: degradado vertical + halo (en espacio de vista: siempre detrás del objeto, hacia donde mira la cámara)
const BG_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`;
const BG_FS = `uniform vec3 top, bot, halo, fwd; uniform float haloK, haloW, grain; varying vec3 vW;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec3 d = normalize(vW); float y = d.y * 0.5 + 0.5; vec3 c = mix(bot, top, smoothstep(0.0, 1.0, y));
    float a = max(0.0, dot(d, normalize(fwd))); c += halo * haloK * pow(a, haloW);
    c += (h21(gl_FragCoord.xy) - 0.5) * grain; gl_FragColor = vec4(c, 1.0); }`;
let PMREM = null;
async function loadEnv() {
  PMREM = new THREE.PMREMGenerator(renderer);
  const hdr = await new RGBELoader().loadAsync(PH + `${ENV.file}/${ENV.file}_${window.ENVRES || ENV.res}.hdr`); hdr.mapping = THREE.EquirectangularReflectionMapping;
  S.envTex = PMREM.fromEquirectangular(hdr).texture; hdr.dispose();
  scene.environment = S.envTex; scene.environmentIntensity = 1; scene.environmentRotation = new THREE.Euler(0, ENV.rot, 0);
  const U = { top: { value: C3(0x0a0c10) }, bot: { value: C3(0x020203) }, halo: { value: C3(0x223044) }, fwd: { value: new THREE.Vector3(0, 0, -1) }, haloK: { value: 0.6 }, haloW: { value: 6 }, grain: { value: 0.006 } };
  S.bg = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), new THREE.ShaderMaterial({ uniforms: U, vertexShader: BG_VS, fragmentShader: BG_FS, side: THREE.BackSide, depthWrite: false, depthTest: false }));
  S.bg.renderOrder = -100; S.bg.frustumCulled = false; scene.add(S.bg); S.bgU = U;
  scene.background = null; S.fog = new THREE.FogExp2(0x000000, 0); scene.fog = S.fog;
}
// reflejos «de dentro de la máquina»: una sala oscura con unas pocas luces de panel violetas y azules (para espejos, gotas y metal interior)
function darkEnv(cols = ['#7a5cff', '#3aa0ff', '#ffffff'], k = 1) { const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050409, side: THREE.BackSide })));
  const R = rng(5); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5 + R() * 3, 0.5 + R() * 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar((0.6 + R() * 1.4) * k), side: THREE.DoubleSide }));
    const a = R() * Math.PI * 2, e = (R() - 0.3) * 1.2; m.position.set(Math.cos(a) * 8 * Math.cos(e), Math.sin(e) * 8, Math.sin(a) * 8 * Math.cos(e)); m.lookAt(0, 0, 0); sc.add(m); }
  return PMREM.fromScene(sc, 0.02).texture; }
// pone a un grupo entero los reflejos «de dentro» (cada material, una vez)
function useEnv(root, env, k = 1) { root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial) { m.envMap = env; m.envMapIntensity = k * (m.userData.envK ?? 1); m.needsUpdate = true; } }); }
// fondo y niebla de un tramo: { top, bot, halo, haloK, haloW, fog: [color, densidad], env }
const _bc = new THREE.Color(), _bd = new THREE.Color();
function bgSet(B) { const U = S.bgU; U.top.value.set(B.top); U.bot.value.set(B.bot); U.halo.value.set(B.halo); U.haloK.value = B.haloK ?? 0.6; U.haloW.value = B.haloW ?? 6;
  if (B.fog) { S.fog.color.set(B.fog[0]); S.fog.density = B.fog[1]; } else S.fog.density = 0; scene.environmentIntensity = B.env ?? 1; }
// mezcla de dos fondos (k = 0 → A, 1 → B)
function bgMix(A, B, k) { const mix = (a, b) => '#' + _bc.set(a).lerp(_bd.set(b), k).getHexString();
  bgSet({ top: mix(A.top, B.top), bot: mix(A.bot, B.bot), halo: mix(A.halo, B.halo), haloK: lerp(A.haloK ?? 0.6, B.haloK ?? 0.6, k), haloW: lerp(A.haloW ?? 6, B.haloW ?? 6, k),
    fog: A.fog || B.fog ? [mix((A.fog || B.fog)[0], (B.fog || A.fog)[0]), lerp(A.fog ? A.fog[1] : 0, B.fog ? B.fog[1] : 0, k)] : null, env: lerp(A.env ?? 1, B.env ?? 1, k) }); }
// ---- luces: principal (foco con sombra), contraluz y relleno; se colocan alrededor de lo que mira la cámara (rig)
function buildLights() {
  const key = new THREE.SpotLight(0xffffff, 0, 0, 0.6, 0.6, 1.4); key.castShadow = true; key.shadow.mapSize.set(window.SHMAP || 2048, window.SHMAP || 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.002; key.shadow.radius = 3;
  const rim = new THREE.SpotLight(0xffffff, 0, 0, 0.7, 0.7, 1.4), fill = new THREE.DirectionalLight(0xffffff, 0), hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0);
  scene.add(key, key.target, rim, rim.target, fill, fill.target, hemi); S.L = { key, rim, fill, hemi };
}
// lightRig: luces para un objeto en «c» de tamaño «r»: R = { key: [color, intensidad, dirección], rim: [...], fill: [...], hemi: [cielo, suelo, intensidad] }
// las direcciones van en el espacio de la CÁMARA: x = a su derecha, y = arriba, z = hacia la cámara (así el objeto se ve igual de bien lo gire como lo gire)
const _lv = new THREE.Vector3(), _lf = new THREE.Vector3(), _lr = new THREE.Vector3(), _lu = new THREE.Vector3();
function lightRig(c, r, R) { const L = S.L; _lf.subVectors(c, cam.position).normalize(); _lr.crossVectors(_lf, _v(0, 1, 0)).normalize(); _lu.crossVectors(_lr, _lf).normalize();
  const put = (l, spec, dist) => { if (!spec) { l.intensity = 0; return; } l.color.set(spec[0]); l.intensity = spec[1] * (R.ref && l.isSpotLight ? (r / R.ref) ** 2 : 1); const d = spec[2];   // con «ref», la luz da lo mismo sea cual sea el tamaño del objeto
    _lv.set(0, 0, 0).addScaledVector(_lr, d[0]).addScaledVector(_lu, d[1]).addScaledVector(_lf, -d[2]).normalize(); l.position.copy(c).addScaledVector(_lv, r * dist); l.target.position.copy(c); };
  put(L.key, R.key, 4); put(L.rim, R.rim, 4); put(L.fill, R.fill, 6);
  if (L.key.isSpotLight) { L.key.distance = r * 12; L.key.shadow.camera.near = r * 0.5; L.key.shadow.camera.far = r * 10; }
  if (L.rim.isSpotLight) L.rim.distance = r * 12;
  if (R.hemi) { L.hemi.color.set(R.hemi[0]); L.hemi.groundColor.set(R.hemi[1]); L.hemi.intensity = R.hemi[2]; } else L.hemi.intensity = 0; }
// materiales con su propia intensidad de reflejos (las demás usan scene.environment tal cual)
const ENVMATS = new Set();
function envMat(m, k = 1) { if (!m || !m.isMeshStandardMaterial) return; m.envMapIntensity = k; ENVMATS.add(m); }
function envAll(root, k = 1) { root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) envMat(m, k); }); }
