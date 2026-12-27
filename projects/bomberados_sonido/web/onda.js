// EL SONIDO, HECHO VISIBLE: el FRENTE (una cortina baja de polvo que corre por los campos a 340 m/s), la ONDA en el aire (una membrana transparente que dobla lo que hay detrás: refracción de verdad,
// con una copia del cuadro), los PÁJAROS que levantan el vuelo cuando les pasa por debajo y EL GOLPE en la terraza. Todo es función pura de S.frente(t) y t − TB.bum: hacia atrás, se recoge solo.
//   makeOnda → { G, set(t, cam) }   · órdenes de pintado: 16 el aire · 17 el polvo · 18 los pájaros · 24–25 el golpe
export async function makeOnda(THREE, R, { E, renderer, S, T, SIT, P }) {
  const { D, LLANO, hT, h1, cl, mx, sm, HEROE } = SIT, G = new THREE.Group(); G.name = 'onda';
  const SOL = E && E.dir ? E.dir.clone().normalize() : new THREE.Vector3(-0.496, 0.327, 0.804);
  const CSOL = E && E.sol ? E.sol.color.clone() : new THREE.Color(1, 0.80, 0.57); CSOL.multiplyScalar(1 / Math.max(CSOL.r, CSOL.g, CSOL.b));        // el color del sol (dorado): el polvo se tiñe de él
  // ---------------------------------------------------------------- ruido 3D que se repite (64³): bultos de polvo
  const N3 = 64, dat = new Uint8Array(N3 ** 3); {
    const oct = [[4, 0.42, 11], [8, 0.27, 23], [16, 0.18, 37], [32, 0.13, 53]].map(([f, a, s]) => { const v = new Float32Array(f ** 3); for (let i = 0; i < v.length; i++) v[i] = h1(i * 1.37 + s * 101.3); return [f, a, v]; }), acc = new Float32Array(N3 ** 3); let lo = 9, hi = -9;
    for (const [f, a, v] of oct) { const st = f / N3, ix = [], fr = []; for (let i = 0; i < N3; i++) { const q = i * st, k = Math.floor(q), u = q - k; ix.push([k % f, (k + 1) % f]); fr.push(u * u * (3 - 2 * u)); }
      for (let z = 0, o = 0; z < N3; z++) for (let y = 0; y < N3; y++) { const g = (X, Y, Z) => v[X + f * (Y + f * Z)], [z0, z1] = ix[z], [y0, y1] = ix[y], fz = fr[z], fy = fr[y]; for (let x = 0; x < N3; x++, o++) { const [x0, x1] = ix[x], fx = fr[x], b = mx(mx(mx(g(x0, y0, z0), g(x1, y0, z0), fx), mx(g(x0, y1, z0), g(x1, y1, z0), fx), fy), mx(mx(g(x0, y0, z1), g(x1, y0, z1), fx), mx(g(x0, y1, z1), g(x1, y1, z1), fx), fy), fz); acc[o] += a * (f > 4 ? 1 - Math.abs(2 * b - 1) : b); } } }
    for (const q of acc) { lo = Math.min(lo, q); hi = Math.max(hi, q); } for (let i = 0; i < acc.length; i++) dat[i] = 255 * (acc[i] - lo) / (hi - lo);
  }
  const T3 = new THREE.Data3DTexture(dat, N3, N3, N3); T3.format = THREE.RedFormat; T3.type = THREE.UnsignedByteType; T3.minFilter = T3.magFilter = THREE.LinearFilter; T3.wrapS = T3.wrapT = T3.wrapR = THREE.RepeatWrapping; T3.unpackAlignment = 1; T3.needsUpdate = true;

  // ---------------------------------------------------------------- LA CORTINA DE POLVO: telas verticales, una detrás de otra, que cortan el mismo volumen de ruido
  const CAPAS = [58, 49, 41, 34, 28, 22.5, 17.5, 13, 9.5, 6.5, 4, 2, 0.6], NA = 170, NV = 2, angs = Array.from({ length: NA + 1 }, (_, i) => { const u = i / NA * 2 - 1; return Math.PI * (0.10 * u + 0.90 * u * u * u); });
  const gC = new THREE.BufferGeometry(), nv = CAPAS.length * (NA + 1) * 2, pos = new Float32Array(nv * 3), dato = new Float32Array(nv * 4), mas = new Float32Array(nv * 2), idx = [];
  CAPAS.forEach((d, c) => { for (let i = 0; i < NA; i++) { const a = (c * (NA + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  gC.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); gC.setAttribute('dato', new THREE.BufferAttribute(dato, 4).setUsage(THREE.DynamicDrawUsage)); gC.setAttribute('mas', new THREE.BufferAttribute(mas, 2).setUsage(THREE.DynamicDrawUsage)); gC.setIndex(idx);
  const U = { ruido: { value: T3 }, sol: { value: SOL }, fre: { value: 0 }, am: { value: 0 }, luz: { value: 0 }, alto: { value: 12 }, noc: { value: 0 }, csol: { value: CSOL }, esc: { value: 1 }, blando: { value: 0.3 } };
  const mC = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`attribute vec4 dato; attribute vec2 mas; varying vec4 vD; varying float vDist, vH, vK; void main() { vD = dato; vH = mas.x; vK = mas.y; vec4 m = viewMatrix * modelMatrix * vec4(position, 1.0); vDist = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */`precision highp sampler3D;
uniform sampler3D ruido; uniform vec3 sol, csol; uniform float fre, am, luz, alto, noc, esc, blando; varying vec4 vD; varying float vDist, vH, vK;
const mat3 GIRO = mat3(0.7533, 0.5276, -0.3928, -0.3214, 0.8309, 0.4544, 0.5661, -0.2161, 0.7955);                    // el ruido se lee girado: si no, se le nota la cuadrícula
void main() {                                                                                                      // vD: a lo largo (m) · altura sobre el suelo (m) · metros por detrás del frente · grosor de la capa
  float s = vD.x, y = vD.y, d = vD.z;
  vec3 q = GIRO * vec3(s, y * 1.35, d * 0.8 + fre * 0.16) / esc;                                                           // el polvo se queda algo atrás del frente: la cortina va «rodando»
  float n1 = texture(ruido, q / 52.0).r, h = y / (vH * smoothstep(-1.0, 9.0, d + 5.0 * n1) * (1.0 - 0.35 * smoothstep(20.0, 60.0, d))), k = 0.10 + h * 0.86 + 0.60 * smoothstep(10.0, 60.0, d);       // perfil: arranca a ras de suelo, sube en 9 m y se va posando
  if (1.45 * (0.42 * n1 + 0.50) < k) discard;                                                                      // aquí no puede haber polvo: no se lee más
  float n2 = texture(ruido, q.zxy / 21.0 + n1 * 0.10).r, n3 = texture(ruido, q.yzx / 6.7 + n2 * 0.08).r;
  float n = 0.42 * n1 + 0.36 * n2 + 0.22 * n3, den = smoothstep(0.0, blando, n * 1.45 - k);
  float a = (1.0 - exp(-den * vD.w * 0.30)) * am * vK * smoothstep(0.0, 15.0, d + 9.0 * n1 - 3.0); if (a < 0.004) discard;
  float m2 = texture(ruido, (q + GIRO * (sol.zyx * vec3(1.0, 1.35, 0.8) * 5.0)).zxy / 21.0 + n1 * 0.10).r;                                   // más polvo hacia el sol = más sombra
  float ce = 1.0 - 0.55 * smoothstep(180.0, 700.0, vDist), l = clamp(0.52 + ce * (2.5 * (n2 - m2) + 0.25 * (n3 - 0.5)) + 0.38 * (h - 0.25) + 0.9 * (n1 - 0.5) + 0.16 * (1.0 - smoothstep(2.0, 14.0, d)), 0.0, 1.10);     // de lejos, menos contraste fino
  vec3 c = mix(vec3(0.230, 0.165, 0.105), vec3(0.90, 0.745, 0.560) * csol, l);
  c += vec3(0.55, 0.16, 0.03) * luz * 0.35 * smoothstep(0.2, 1.0, h);
  c = mix(c, vec3(0.66, 0.52, 0.40), 0.35 * (1.0 - exp(-vDist / 1500.0)));                                          // la bruma del aire
  gl_FragColor = vec4(c * (1.0 - noc), a * (1.0 - 0.45 * smoothstep(0.35, 1.0, h)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const cortina = new THREE.Mesh(gC, mC); cortina.frustumCulled = false; cortina.renderOrder = 17; G.add(cortina);
  function ponCortina(f, alto, esc, lejos) {                                                                        // lejos: 1 si se ve el anillo entero (desde lo alto o si es pequeño); si no, el lado de allá no se pinta
    const ampl = Math.min(cl((D - f) * 0.16, 5, 115), f * 0.10), av = angs.map(a => { const s = f * a / esc; return ampl * (1.5 * (SIT.n2(s / 88 + 41.3, f / 420) - 0.62) + 0.75 * (SIT.n2(s / 31 + 17.9, f / 170) - 0.5) + 0.35 * (SIT.n2(s / 12 + 5.3, f / 80) - 0.5)); });       // el borde no es un círculo: lenguas que se adelantan y entrantes (m), a lo largo del frente
    const cerca = f > D - 235; let o = 0; U.blando.value = cerca ? 0.50 : 0.32;                                    // de cerca llena la pantalla: la mitad de telas, el doble de gruesas
    CAPAS.forEach((d, c) => { const no = cerca && c % 2, r = Math.max(0.5, f - d), gr = (c ? CAPAS[Math.max(0, c - (cerca ? 2 : 1))] - d : 9); for (let i = 0; i <= NA; i++) { const a = angs[i], rr = Math.max(0.5, r + av[i]), x = D - rr * Math.cos(a), z = rr * Math.sin(a), y = hT(x, z), s = r * a / esc, al = alto * (0.42 + 0.75 * SIT.n2(s / 34 + 3.1, f / 260 + d / 60) + 0.42 * SIT.n2(s / 12 + 8.7, f / 110 + d / 25)), al2 = al * (1 - 0.5 * lejos * (1 - Math.abs(Math.cos(a)))), ve = mx(1 - sm(0.9, 1.5, Math.abs(a)), 1, lejos), tope = no ? -0.6 : al2 * 1.2; for (let v = 0; v < 2; v++, o++) { pos[o * 3] = x; pos[o * 3 + 1] = y + (v ? tope : -0.6); pos[o * 3 + 2] = z; dato[o * 4] = r * a; dato[o * 4 + 1] = v ? tope : -0.6; dato[o * 4 + 2] = d; dato[o * 4 + 3] = gr; mas[o * 2] = al2; mas[o * 2 + 1] = ve; } } });
    gC.attributes.position.needsUpdate = gC.attributes.dato.needsUpdate = gC.attributes.mas.needsUpdate = true;
  }

  // ---------------------------------------------------------------- LA ONDA EN EL AIRE: una esfera con centro en el depósito que dobla lo que se ve a través
  const NT = 144, NE = 40, gE = new THREE.BufferGeometry(), uv = [], ie = []; for (let j = 0; j <= NE; j++) for (let i = 0; i <= NT; i++) { const u = i / NT * 2 - 1; uv.push(Math.PI * (0.10 * u + 0.90 * u * u * u), j / NE, 0); } for (let j = 0; j < NE; j++) for (let i = 0; i < NT; i++) { const a = j * (NT + 1) + i; ie.push(a, a + 1, a + NT + 1, a + 1, a + NT + 2, a + NT + 1); } gE.setAttribute('position', new THREE.Float32BufferAttribute(uv, 3)); gE.setIndex(ie);
  const tam = new THREE.Vector2(); let CUA = null;
  const UE = { cua: { value: null }, ruido: { value: T3 }, tam: { value: new THREE.Vector2(1, 1) }, pr: { value: 1 }, fre: { value: 0 }, am: { value: 0 }, emax: { value: 1 }, techo: { value: 90 }, rpx: { value: 100 }, cen: { value: new THREE.Vector3(D, LLANO, 0) }, limbo: { value: 0 }, lento: { value: 0 }, membr: { value: 0 }, tapa: { value: new THREE.Vector4() } };
  const mE = new THREE.ShaderMaterial({ uniforms: UE, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: /* glsl */`uniform float fre, emax; uniform vec3 cen; varying vec3 vN, vW; void main() { float e = position.y * emax, a = position.x; vec3 n = vec3(-cos(a) * cos(e), sin(e), sin(a) * cos(e)); vN = n; vec4 w = modelMatrix * vec4(cen + n * fre, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`precision highp sampler3D;
uniform sampler2D cua; uniform sampler3D ruido; uniform vec2 tam; uniform float pr, fre, am, techo, rpx, limbo, membr, lento; uniform vec4 tapa; uniform vec3 cen; varying vec3 vN, vW;
void main() {
  vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float f = dot(N, V), x = f * f * rpx * 0.5; if (f < 0.0) discard;       // x: píxeles (a tamaño completo) desde el borde de la esfera
  vec3 Ns = (viewMatrix * vec4(N, 0.0)).xyz; vec2 dir = normalize(Ns.xy + 1e-5); float y = vW.y - cen.y;
  float xl = (x - 1.7) / mix(1.0, 1.7, lento), li = limbo * exp(-xl * xl) * mix(1.0, 1.7, lento), lb = limbo * exp(-x / 16.0);
  float n = texture(ruido, vec3(vW.z / 90.0, y / 60.0, fre / 900.0)).r - 0.5, zz = vW.z / 190.0, h = y / (techo * sqrt(max(0.0004, 1.0 - zz * zz)));    // la membrana: un arco de «techo» metros de alto y 380 de ancho que se nos echa encima y nos pasa por arriba
  float cabe = step(abs(zz), 0.985), sube = smoothstep(1.0, 0.0, h), me = membr * cabe * sube * step(h, 1.0);
  float px = 1.0 / max(fwidth(h), 1e-5), dt = (1.0 - h) * px / pr, filo = membr * cabe * exp(-dt * dt / 1.69), hal = membr * cabe * step(0.0, dt) * exp(-max(dt, 0.0) / 22.0);
  float on = sin(h * 15.0 + 5.0 * n) * me;
  vec2 o = dir * (lb * 10.0 - li * 6.0) + vec2(n * 5.0 * me, on * 4.0 - hal * 9.0);
  vec2 sp = gl_FragCoord.xy / pr; float ta = smoothstep(0.75, 1.25, length((sp - tapa.xy) / tapa.zw)); o *= ta * am;   // donde está el bombero, no se dobla (la copia lo lleva a él)
  vec3 c = texture2D(cua, (gl_FragCoord.xy + o * pr) / tam).rgb;
  c += am * (li * 0.42 + lb * 0.05 + filo * 0.15 + hal * 0.03 + 0.02 * me * (0.6 + on)) * vec3(0.94, 0.98, 1.0);
  float a = am * clamp(max(lb * 6.0, max(max(me, hal) * 40.0, filo * 3.0)), 0.0, 1.0); if (a < 0.004) discard;
  gl_FragColor = vec4(c, a);
}` });
  const aire = new THREE.Mesh(gE, mE); aire.frustumCulled = false; aire.renderOrder = 16; G.add(aire);
  aire.onBeforeRender = r => { r.getDrawingBufferSize(tam); if (!CUA || CUA.image.width !== tam.x || CUA.image.height !== tam.y) { if (CUA) CUA.dispose(); CUA = new THREE.FramebufferTexture(tam.x, tam.y); CUA.minFilter = CUA.magFilter = THREE.LinearFilter; CUA.generateMipmaps = false; UE.cua.value = CUA; UE.tam.value.copy(tam); UE.pr.value = tam.x / 1080; } r.copyFramebufferToTexture(CUA); };

  // ---------------------------------------------------------------- LOS PÁJAROS: tres bandadas posadas en los campos; echan a volar cuando el frente les pasa por debajo
  const BAN = [[1505, -95, 22, 26], [1700, 62, 20, 20], [1838, -34, 18, 13]], AV = [];
  BAN.forEach(([r, z, n, an], b) => { for (let i = 0; i < n; i++) { const k = AV.length * 7 + 3, zz = z + (h1(k) - 0.5) * 2 * an, rr = r + (h1(k + 1) - 0.5) * 2 * an * 0.8, x = D - Math.sqrt(rr * rr - zz * zz); AV.push({ x, z: zz, y: hT(x, zz), r: rr, k, v: 0.75 + 0.6 * h1(k + 2), l: h1(k + 3) - 0.5, e: 0.85 + 0.4 * h1(k + 4), re: 2 + 16 * h1(k + 5), la: b === 1 ? 1 : -1 }); } });
  const gA = new THREE.BufferGeometry();                                                                            // cuerpo de huso y dos alas de dos tramos; la punta del ala (z) se mueve en el sombreador
  { const p = [0, 0, -0.42, 0.055, 0.02, -0.05, -0.055, 0.02, -0.05, 0, 0.06, 0, 0, -0.05, 0, 0, 0.01, 0.40, 0.07, 0, 0.44, -0.07, 0, 0.44], ix = [0, 1, 3, 0, 3, 2, 0, 4, 1, 0, 2, 4, 1, 5, 3, 3, 5, 2, 1, 4, 5, 4, 2, 5, 5, 6, 7]; for (const s of [1, -1]) { const b = p.length / 3; p.push(0.03 * s, 0.02, -0.16, 0.03 * s, 0.02, 0.12, 0.36 * s, 0.02, -0.20, 0.36 * s, 0.02, 0.05, 0.78 * s, 0.02, 0.02); ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); } gA.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gA.setIndex(ix); }
  const fase = new Float32Array(AV.length); gA.setAttribute('fase', new THREE.InstancedBufferAttribute(fase, 1));
  const mA = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { noc: U.noc },
    vertexShader: /* glsl */`attribute float fase; varying float vL; void main() { vec3 p = position; float a = abs(p.x), al = sin(fase); p.y += al * 0.95 * max(0.0, a - 0.03) - 0.55 * max(0.0, a - 0.36) * (al + 0.6 * cos(fase)); p.x *= 1.0 - 0.18 * abs(al); vL = 0.5 + 0.5 * al * step(0.05, a); vec4 m = viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */`uniform float noc; varying float vL; void main() { gl_FragColor = vec4(mix(vec3(0.022, 0.022, 0.026), vec3(0.075, 0.072, 0.070), vL) * (1.0 - noc), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const aves = new THREE.InstancedMesh(gA, mA, AV.length); aves.frustumCulled = false; aves.renderOrder = 18; G.add(aves);
  const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
  function ponAves(f) {                                                                                             // q: segundos (de sonido) desde que les pasó: vuelan más deprisa de lo que da el reloj, porque el frente tarda 1–2 s en llegar
    AV.forEach((a, i) => { const q = (f - a.r - a.re) / 340; if (q < 0) { O.scale.setScalar(0); O.position.set(a.x, a.y, a.z); } else { const s = 1 - Math.exp(-q * 2.2), hh = 13 * q * a.v / (0.35 + 0.35 * q) + 0.6 * Math.sin(q * 5 + a.k), ad = 15 * q * a.v * s, la = (9 * a.la * a.v + 16 * a.l) * q * s; O.position.set(a.x - ad, a.y + 0.4 + hh * s, a.z + la); O.rotation.set(-0.5 * (1 - 0.6 * s), Math.PI / 2 + Math.PI + Math.atan2(la, ad + 0.01) * 0.8, 0.25 * Math.sin(q * 3 + a.k)); O.scale.setScalar(1.45 * a.e * cl(q * 12)); } O.updateMatrix(); aves.setMatrixAt(i, O.matrix); fase[i] = q * 2 * Math.PI * (5.2 + 2 * h1(a.k + 6)) + a.k; });
    aves.instanceMatrix.needsUpdate = true; gA.attributes.fase.needsUpdate = true;
  }

  // ---------------------------------------------------------------- EL GOLPE EN LA TERRAZA: polvo que salta del borde y del suelo hacia el dron (−X), un anillo a ras de suelo y arenilla
  const tP = await new THREE.TextureLoader().loadAsync(new URL('./onda/polvo.webp', import.meta.url).href); tP.colorSpace = THREE.NoColorSpace; tP.generateMipmaps = true; tP.minFilter = THREE.LinearMipmapLinearFilter; tP.anisotropy = 2;

  // LAS LENGUAS: bocanadas bajas de varios tamaños que van por delante de la cortina, a ras de suelo, y le deshacen el borde. Viajan con el frente y hierven despacio (función de f, no del reloj)
  const NL = 150, LE = Array.from({ length: NL }, (_, i) => { const u = (i + 0.9 * h1(i + 7100)) / NL * 2 - 1, g = Math.pow(h1(i + 7200), 2.2); return { a: Math.PI * (0.085 * u + 0.30 * u * u * u), g, ade: h1(i + 7300), k: i, v: Math.floor(8 * h1(i + 7400)) }; });
  const gL = new THREE.InstancedBufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gL.setIndex([0, 1, 2, 0, 2, 3]); gL.instanceCount = NL;
  const lA = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4).setUsage(THREE.DynamicDrawUsage), lB = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4).setUsage(THREE.DynamicDrawUsage); gL.setAttribute('sitio', lA); gL.setAttribute('modo', lB);
  const mL = new THREE.ShaderMaterial({ uniforms: { tex: { value: tP }, luz: U.luz, noc: U.noc, csol: U.csol }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 sitio, modo; varying vec2 vU; varying vec3 vL; void main() { vec4 m = viewMatrix * modelMatrix * vec4(sitio.xyz, 1.0); float c = cos(modo.z), s = sin(modo.z); vec2 q = position.xy, w = vec2(c * q.x - s * q.y, (s * q.x + c * q.y) * modo.w) * sitio.w; m.xy += w; gl_Position = projectionMatrix * (m + vec4(0.0, 0.0, 6.0, 0.0)); gl_Position = vec4((projectionMatrix * m).xy / (projectionMatrix * m).w * gl_Position.w, gl_Position.zw); float v = modo.y; vU = (vec2(mod(v, 4.0), floor(v / 4.0)) + q * 0.485 + 0.5) / vec2(4.0, 2.0); vL = vec3(modo.x, w.y / (sitio.w * modo.w), -m.z); }`,
    fragmentShader: /* glsl */`uniform sampler2D tex; uniform float luz, noc; uniform vec3 csol; varying vec2 vU; varying vec3 vL; void main() {
  vec4 q = texture2D(tex, vU); float a = q.a * vL.x * smoothstep(-0.62, 0.10, vL.y); if (a < 0.004) discard;                                                          // el pie se deshace poco a poco: ni raya ni corte con el suelo
  float l = smoothstep(0.10, 0.95, q.r); vec3 c = mix(vec3(0.215, 0.158, 0.105), vec3(0.88, 0.735, 0.560) * csol, l) + vec3(0.19, 0.056, 0.010) * luz * smoothstep(0.0, 1.0, vL.y); c = mix(c, vec3(0.66, 0.52, 0.40), 0.35 * (1.0 - exp(-vL.z / 1500.0))); gl_FragColor = vec4(c * (1.0 - noc), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const lenguas = new THREE.Mesh(gL, mL); lenguas.frustumCulled = false; lenguas.renderOrder = 17.5; G.add(lenguas);
  function ponLenguas(f, am, esc) {
    const am2 = Math.min(cl((D - f) * 0.16, 5, 115), f * 0.10), cre = cl((D - f) / 420, 0.42, 1.25) * Math.min(1, f / 500);
    LE.forEach((q, i) => { const s = f * q.a / esc, av = am2 * (1.5 * (SIT.n2(s / 88 + 41.3, f / 420) - 0.62) + 0.75 * (SIT.n2(s / 31 + 17.9, f / 170) - 0.5)), vi = SIT.n2(q.k * 3.7 + 0.5, f / 190 + q.k), w = (8 + 24 * q.g) * cre * (0.75 + 0.5 * vi), r = Math.max(1, f - 2 + av + am2 * (0.95 * q.ade * q.ade * (0.4 + vi) - 0.10)), x = D - r * Math.cos(q.a), z = r * Math.sin(q.a);
      lA.setXYZW(i, x, hT(x, z) + w * 0.16, z, w); lB.setXYZW(i, am * (0.42 + 0.55 * vi) * (1 - 0.40 * q.ade), q.v, (h1(q.k + 7500) - 0.5) * 0.5 + 0.25 * (vi - 0.5), 0.36 + 0.16 * h1(q.k + 7600)); });
    lA.needsUpdate = lB.needsUpdate = true;
  }
  // cada nube: sitio, a dónde va (m), tamaño, cuánto tarda, fuerza. El sitio se elige para que NUNCA le tape: por detrás de él puede subir; por delante, a ras de suelo o a los lados
  const PU = []; const nube = (x, z, dx, dy, dz, r, a, ret, dur, al = 0.8) => PU.push({ x, z, dx, dy, dz, r, a, ret, dur, al, k: PU.length });
  for (let i = 0; i < 26; i++) { const z = -13 + 26 * (i + h1(i + 40)) / 26, x = SIT.BORDE(z) - 1.5 + 2 * h1(i + 60); nube(x, z, -2.6 - 2.2 * h1(i + 70), 1.3 + 2.0 * h1(i + 80), 0.6 * (h1(i + 90) - 0.5), 1.8 + 1.4 * h1(i + 100), 0.95, -(x - HEROE.x) / 340 - 0.04, 1.45 + 0.4 * h1(i + 110)); }                     // el borde del páramo, detrás de él
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + h1(i + 140), q = 0.9 + 3.4 * h1(i + 150), x = HEROE.x + 0.5 + q * Math.cos(a), z = HEROE.z + q * Math.sin(a) * 1.1; if (z < -2.3 && x < 4) continue; nube(x, z, -1.7 - 1.6 * h1(i + 160), 0.08 + 0.22 * h1(i + 170), 0.9 * Math.sin(a), 0.85 + 0.75 * h1(i + 180), 0.85, 0.012 * h1(i + 190), 1.20 + 0.35 * h1(i + 200), 0.46); }   // a ras de suelo, alrededor
  const gP = new THREE.InstancedBufferGeometry(); gP.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gP.setIndex([0, 1, 2, 0, 2, 3]); gP.instanceCount = PU.length;
  const pA = new THREE.InstancedBufferAttribute(new Float32Array(PU.length * 4), 4), pB = new THREE.InstancedBufferAttribute(new Float32Array(PU.length * 4), 4); gP.setAttribute('sitio', pA); gP.setAttribute('modo', pB);
  const mP = new THREE.ShaderMaterial({ uniforms: { tex: { value: tP }, luz: U.luz, csol: { value: CSOL } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 sitio, modo; varying vec2 vU; varying float vA; varying vec3 vW; void main() { vec4 m = viewMatrix * modelMatrix * vec4(sitio.xyz, 1.0); float c = cos(modo.z), s = sin(modo.z); vec2 q = position.xy; m.xy += vec2(c * q.x - s * q.y, (s * q.x + c * q.y) * modo.w) * sitio.w; vW = (inverse(viewMatrix) * m).xyz; gl_Position = projectionMatrix * m; float v = modo.y; vU = (vec2(mod(v, 4.0), floor(v / 4.0)) + q * 0.485 + 0.5) / vec2(4.0, 2.0); vA = modo.x; }`,
    fragmentShader: /* glsl */`uniform sampler2D tex; uniform float luz; uniform vec3 csol; varying vec2 vU; varying float vA; varying vec3 vW; void main() {
  vec4 q = texture2D(tex, vU); float a = q.a * vA; if (a < 0.004) discard;
  a *= smoothstep(-0.03, 0.32, vW.y);                                                                               // se funde con el suelo, sin corte
  vec3 dv = vW - cameraPosition; float kt = (${SIT.TUBO.alto.toFixed(2)} - cameraPosition.y) / min(dv.y, -1e-3), zt = cameraPosition.z + dv.z * kt, xt = cameraPosition.x + dv.x * kt;      // por dónde pasa esta mirada a la altura de la tubería…
  a *= mix(1.0, smoothstep(0.1, 3.0, xt - vW.x), (1.0 - smoothstep(0.10, 0.20, abs(zt))) * step(1.0, kt));           // … si da en ella justo detrás de la nube, se funde también
  float kh = (${HEROE.x.toFixed(2)} - cameraPosition.x) / max(dv.x, 1e-3); vec3 H = cameraPosition + dv * kh;       // y a él (ni a la columna) no le tapa
  a *= 1.0 - 0.75 * step(1.0, kh) * (1.0 - smoothstep(0.42, 0.90, abs(H.z - (${(HEROE.z + 0.2).toFixed(2)})))) * smoothstep(-0.1, 0.5, H.y) * (1.0 - smoothstep(1.9, 2.4, H.y));
  float l = smoothstep(0.12, 0.90, q.r); vec3 c = mix(vec3(0.150, 0.120, 0.100), vec3(1.02, 0.86, 0.72) * csol, l) + vec3(0.10, 0.035, 0.008) * luz; gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const golpe = new THREE.Mesh(gP, mP); golpe.frustumCulled = false; golpe.renderOrder = 24; G.add(golpe);
  // la arenilla: piedrecitas y motas con su parábola
  const NG = 420, gG = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x7d6747, roughness: 1 }), NG), GR = Array.from({ length: NG }, (_, i) => { const a = h1(i + 1000) * 6.283, q = 0.7 + 7 * Math.pow(h1(i + 2000), 0.8), x = HEROE.x + 1.5 + q * Math.cos(a), z = HEROE.z + q * Math.sin(a) * 1.2; return { x: Math.min(x, SIT.BORDE(z)), z, vx: -2.2 - 4.5 * h1(i + 3000), vy: 0.8 + 3.2 * Math.pow(h1(i + 4000), 1.6), vz: 1.6 * (h1(i + 5000) - 0.5), s: 0.003 + 0.008 * Math.pow(h1(i + 6000), 2.5), k: i }; });
  gG.frustumCulled = false; gG.renderOrder = 25; G.add(gG);
  function ponGolpe(q, f, cam) {
    const L = PU.map(p => { const u = (q - p.ret) / p.dur; if (u <= 0 || u >= 1) return null; const s = 1 - Math.exp(-u * 5.5), x = p.x + p.dx * s - 0.35 * u, z = p.z + p.dz * s; return { x, y: hT(x, z) + p.r * p.al * 0.30 + p.dy * (1 - Math.exp(-u * 4)) - 0.25 * u * u, z, r: p.r * (0.30 + 0.85 * s), a: p.a * f * sm(0, 0.025, u) * Math.pow(1 - u, 1.35), al: p.al, v: p.k % 8, g: (h1(p.k + 300) - 0.5) * (p.al < 0.6 ? 0.25 : 0.7) + 0.25 * u * (h1(p.k + 310) - 0.5) }; }).filter(Boolean);
    for (const p of L) p.d = -(p.x - cam.position.x) * (p.x - cam.position.x) - (p.z - cam.position.z) * (p.z - cam.position.z); L.sort((a, b) => a.d - b.d);
    L.forEach((p, i) => { pA.setXYZW(i, p.x, p.y, p.z, p.r); pB.setXYZW(i, p.a, p.v, p.g, p.al); }); gP.instanceCount = L.length; pA.needsUpdate = pB.needsUpdate = true;
    GR.forEach((p, i) => { const vy = p.vy * f, tv = 2 * vy / 9.8, u = Math.min(q, tv), x = p.x + p.vx * f * (1 - Math.exp(-u * 2)) / 2, z = p.z + p.vz * u; O.position.set(x, hT(x, z) + vy * u - 4.9 * u * u + 0.004, z); O.rotation.set(p.k + 9 * u, p.k * 2 + 7 * u, 0); O.scale.set(1.5, 0.7, 1).multiplyScalar(q > 0 ? p.s * (1 - sm(1.2, 1.7, q)) : 0); O.updateMatrix(); gG.setMatrixAt(i, O.matrix); }); gG.instanceMatrix.needsUpdate = true;
  }

  function set(t, cam) {
    const f = S.frente(t), A = S.frenteA(t) * (t > S.TB.cae && t < S.TB.vacio ? Math.pow(1 - sm(S.TB.cae + 0.06, S.TB.vacio - 0.05, t), 1.4) : 1), mundo = S.hayMundo(t); G.visible = mundo && S.vacio(t) < 0.98; if (!G.visible) return;
    const F = 960 / Math.tan(cam.fov * Math.PI / 360), dep = cam.position.x < D ? Math.hypot(D - cam.position.x, cam.position.y - LLANO, cam.position.z) : 100, chico = 1 - sm(220, 620, f);     // chico: 1 cuando el anillo aún es pequeño (cámara lenta)
    U.fre.value = f; U.luz.value = S.luz(t); U.noc.value = S.vacio(t); U.alto.value = mx(12.5, 19, chico) * (1 - 0.3 * sm(D - 60, D - 10, f)); U.esc.value = mx(1, 1.5, chico);
    U.am.value = A * sm(8, 70, f) * (1 - 0.35 * sm(D - 190, D - 90, f)) * (1 - sm(D - 46, D - 1, f)); cortina.visible = lenguas.visible = U.am.value > 0.004; if (cortina.visible) ponLenguas(f, U.am.value, U.esc.value); if (cortina.visible) ponCortina(f, U.alto.value, U.esc.value, Math.max(chico, sm(40, 160, cam.position.y)));
    const lim = 1 - sm(700, 1000, f), mem = sm(380, 800, f) * (1 - sm(D - 170, D - 45, f)); UE.fre.value = f; UE.am.value = A * sm(10, 60, f); UE.limbo.value = lim; UE.lento.value = S.vuelta(t) === 3 || S.vuelta(t) === 4 ? 1 : 0; UE.membr.value = mem; UE.techo.value = 78; UE.emax.value = mx(Math.PI / 2, Math.asin(Math.min(1, UE.techo.value * 1.15 / Math.max(f, 80))), sm(700, 1000, f)); UE.rpx.value = f / Math.max(50, Math.sqrt(Math.max(1, dep * dep - f * f))) * F;
    aire.visible = UE.am.value > 0.004 && lim + mem > 0.004 && dep > f + 20;
    if (aire.visible) { const c = P('cuerpo', t), v = c.clone().project(cam), h = F / Math.max(0.6, c.distanceTo(cam.position)); UE.tapa.value.set((v.x * 0.5 + 0.5) * 1080, (v.y * 0.5 + 0.5) * 1920, 0.62 * h, 1.15 * h); }
    aves.visible = A > 0.01 && f > BAN[0][0] - 60; if (aves.visible) ponAves(f);
    let q = -1, fz = 0; S.golpes.forEach((b, i) => { if (t >= b - 0.09 && t < b + 1.75) { q = t - b; fz = i ? 0.55 : 1; } }); golpe.visible = gG.visible = fz > 0; if (fz) ponGolpe(q, fz, cam);
  }
  return { G, set, ondas: { cortina, lenguas, aire, aves, golpe, gG } };
}
