// EL MUPI de la isleta: mueble antracita con su cristal, y dentro un rollo con dos carteles, el de antes (mar y cielo, sin texto) y el NUESTRO (la venta del vídeo).
//   const Q = await makeMupi(THREE, R, ctx)  → { G, set(t, cam), cartel }        cartel = el plano a × alto (z = MUPI.z + 0,02), iluminado por dentro
// El cartel es UN plano con un sombreador sencillo y capas ya horneadas (mupi_fondo, mupi_letras, mupi_precio, mupi_mar .webp): no se redibuja nada por fotograma.
//   S.cartel(t): sube el rollo (antes → cinta oscura → el nuestro) y da un golpecito al clavarse · T.elite: la placa · T.todo → T.temario: las letras, de izquierda a derecha ·
//   TB.clava: el 75 € pasa del 30 % a encendido de golpe, crece un 6 % y vuelve (S.precio) · T.euros: la cinta. Escribe colores de pantalla (sin mapeo de tono): el blanco es blanco y nada se quema.
import * as THREE from 'three';
import { Piezas, Relieve, RB, CY, barra, chapa, rect, mat, lienzo, tx, V, H, cl, mx, sm, rnd } from './camion_kit.js';

const BANDA = 0.085;                                                       // alto de la cinta oscura entre los dos carteles (en altos de cartel)
const FR = 0.055, FO = -0.12, PZ = 0.02;                                   // frente y fondo del mueble, y plano del cartel, desde MUPI.z

export async function makeMupi(_, R, ctx) {
  const { scene, E, S, T, SIT, M, renderer } = ctx, Q = SIT.MUPI, TB = S.TB, G = new THREE.Group(); G.name = 'mupi'; G.position.set(Q.x, 0, Q.z); G.rotation.y = Q.giro;
  const carga = async n => { const t = await new THREE.TextureLoader().loadAsync(new URL(`./mupi_${n}.webp`, import.meta.url).href); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 2; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const [tF, tL, tP, tM] = await Promise.all(['fondo', 'letras', 'precio', 'mar'].map(carga));

  // ---------------------------------------------------------------- el mueble
  const [cs, xs] = lienzo(64, 32); xs.fillStyle = 'rgb(96,0,0)'; xs.fillRect(0, 0, 64, 32); const tSuc = new THREE.DataTexture(new Uint8Array([88, 0, 0, 255]), 1, 1); tSuc.needsUpdate = true;
  const sol = E.sol.color.clone().multiplyScalar(E.sol.intensity / Math.PI), luzEn = (a, k) => new THREE.Color(a[0] * (sol.r * k + 0.30), a[1] * (sol.g * k + 0.36), a[2] * (sol.b * k + 0.46)), U = { tSuc: { value: tSuc }, uFac: { value: luzEn([0.44, 0.37, 0.30], 0.52) }, uAsf: { value: luzEn([0.17, 0.165, 0.16], 0.74) }, uLed: { value: new THREE.Color(0, 0, 0) } };
  const gris = mat({ color: 0x343a3f, metalness: 0.25, roughness: 0.46 }, U, { polvo: 0.9, bajos: 0.07, canto: 0.10, cCanto: 0x6a6f73, var: 0.035, sitio: 0.7 }), oscuro = mat({ color: 0x17191b, roughness: 0.62 }, U, { polvo: 0.7, bajos: 0.5, var: 0.08 }), inox = mat({ color: 0xb9bcbe, metalness: 0.9, roughness: 0.32 }, U, { polvo: 0.4, bajos: 0.5, var: 0.05 }), junta = mat({ color: 0x0b0c0d, roughness: 0.72 }, U, { polvo: 0.1, bajos: 0.03, sitio: 0, var: 0.1 });
  const P = new Piezas(), f4 = v => +v.toFixed(4), B = (x0, x1, y0, y1, z0, z1, m, r = 0.01, s = 1) => P.add(RB(f4(x1 - x0), f4(y1 - y0), f4(z1 - z0), r, s), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), pone = (P2, hu, e, m, z, b = 0.005, s = 2) => P.add(chapa(P2, hu, e, b, s), m, 0, 0, z);
  const a = Q.a / 2, w = Q.ancho / 2, y0 = Q.y0, y1 = Q.y0 + Q.alto, yB = 0.60, yT = Q.total, suelo = Q.isleta[4], jg = 0.007;
  pone(rect(-w, w, yB, yT, 0.060), [], 0.120, gris, FO, 0.016, 4);                                                                                                 // el armario, cantos redondos
  pone(rect(-w + 0.014, w - 0.014, yB + 0.014, yT - 0.014, 0.048), [rect(-a - jg, a + jg, y0 - jg, y1 + jg).reverse()], FR - 0.004, gris, 0.004, 0.009, 3);       // la puerta, con su hueco
  pone(rect(-w + 0.006, w - 0.006, yB + 0.006, yT - 0.006, 0.054), [], 0.006, junta, -0.002, 0);                                                                   // la ranura entre los dos
  pone(rect(-a - jg - 0.002, a + jg + 0.002, y0 - jg - 0.002, y1 + jg + 0.002), [rect(-a, a, y0, y1).reverse()], FR - 0.004 - PZ + 0.006, junta, PZ - 0.004, 0.0015, 1);          // la goma del cristal
  B(-0.47, 0.47, suelo + 0.012, yB + 0.02, FO + 0.018, 0.012, gris, 0.014, 2); B(-0.455, 0.455, yB - 0.030, yB + 0.004, FO + 0.012, 0.020, junta, 0.004); B(-0.53, 0.53, suelo, suelo + 0.014, FO - 0.06, 0.085, oscuro, 0.004); for (const x of [-0.49, 0.49]) for (const z of [FO - 0.03, 0.055]) { P.add(CY(0.014, 0.018, 6), inox, x, suelo + 0.022, z); P.add(CY(0.022, 0.004, 14), inox, x, suelo + 0.016, z); }
  for (const y of [y0 + 0.30, y1 - 0.30]) { P.add(CY(0.0125, 0.008, 18).rotateX(H), inox, a + 0.058, y, FR + 0.002); P.add(RB(0.003, 0.012, 0.003, 0.001).clone(), junta, a + 0.058, y, FR + 0.0065); } for (const y of [y0 + 0.12, (y0 + y1) / 2, y1 - 0.12]) P.add(CY(0.009, 0.075, 12), gris, -w + 0.010, y, FR - 0.012);      // cierres y bisagras
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) B(s * 0.30 - 0.055, s * 0.30 + 0.055, yB + 0.072 + k * 0.011, yB + 0.0765 + k * 0.011, FR - 0.0015, FR + 0.0006, junta, 0.001);                                                                           // rejillas de ventilación
  if (!M || !M.calle) { const [x0, x1, z0, z1, h] = Q.isleta, c = mat({ color: 0x9a958b, roughness: 0.92 }, U, { polvo: 0.5, bajos: 0.3, sitio: 0, var: 0.2 }); B(x0 - Q.x, x1 - Q.x, 0, h, z0 - Q.z, z1 - Q.z, c, 0.02, 2); }                               // (solo en pruebas sin calle)
  const rel = new Relieve(P, { ejes: [0, 1, 2], u: [-0.9, 0.9], v: [0, 2.9], nu: 180, nv: 290, piso: -3, filtro: q => q.g.attributes.position.array[1] > 0.13 || true });
  P.cada(q => { const p = q.g.attributes.position.array, n = q.g.attributes.normal.array, k = q.g.attributes.aK.array; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; const liso = y > yB + 0.012 && (n[i + 2] > 0.985 && z > FR - 0.006 || Math.abs(n[i]) > 0.985 && Math.abs(x) > w - 0.02); if (Math.abs(x) < 0.85 && z > FO + 0.02 && !liso) k[i / 3 * 2] = rel.luz(x, y, z, n[i], n[i + 1], n[i + 2], 0.25) * (y < yB ? mx(0.62, 1, sm(suelo, suelo + 0.25, y)) : 1); } });
  P.monta(G);
  { const [c, x] = lienzo(256, 96); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 96); x.filter = 'blur(9px)'; x.fillStyle = '#fff'; x.fillRect(32, 30, 192, 36); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.60).rotateX(-H), new THREE.MeshBasicMaterial({ color: 0x08090a, alphaMap: tx(c, false), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(0, suelo + 0.003, -0.02); m.renderOrder = 2; G.add(m); }

  // ---------------------------------------------------------------- el cartel
  const u = { tF: { value: tF }, tL: { value: tL }, tP: { value: tP }, tM: { value: tM }, uR: { value: 0 }, uOn: { value: new THREE.Vector4(0.3, 0, 0, 0.45) }, uPre: { value: new THREE.Vector4(0.3, 1, 0, -1) }, uLoc: { value: new THREE.Vector2(Q.a, Q.alto) }, uVe: { value: 1.0 }, uCam: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec2 vU; varying vec3 vL; void main(){ vU=vec2(uv.x,1.-uv.y); vL=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vL; uniform sampler2D tF, tL, tP, tM; uniform float uR; uniform vec4 uOn, uPre; uniform vec2 uLoc; uniform vec3 uCam; uniform float uVe;
      const float BA=${BANDA.toFixed(4)};
      vec4 toma(sampler2D s, vec2 p, vec4 c){ vec2 e=1./(c.yw-c.xz), q=(p-c.xz)*e; q.y=1.-q.y; return texture2D(s,q); }                 // capa s, que ocupa la caja c (x0, x1, y0, y1) del cartel
      float ar(float a, float b, float x){ return smoothstep(a,b,x); }
      vec3 nuestro(vec2 p){                                                  // 0…1 desde arriba a la izquierda
        vec3 c=toma(tF,p,vec4(0.,1.,0.,1.)).rgb; vec2 h=(p-vec2(.5,.69))/vec2(.46,.19); float on=clamp((uPre.x-.3)/.7,0.,1.); c=1.-(1.-c)*(1.-exp(-dot(h,h))*vec3(.36,.125,.016)*(on*on+uPre.z*1.6)); c*=.86+.14*on+uPre.z*.5;
        if(p.y>.146&&p.y<.518){ vec4 q=toma(tL,p,vec4(0.,1.,.146,.600)); float k=p.y<.257?uOn.x:mix(.20,1.,p.y<.352?ar(0.,.07,uOn.y-p.x):ar(0.,.07,uOn.z-p.x)); c=c*(1.-q.a)+q.rgb*k; }
        else if(p.y>.858&&p.y<.940){ vec4 q=toma(tL,p-vec2(0.,.340),vec4(0.,1.,.146,.600)); c=c*(1.-q.a)+q.rgb*uOn.w; }
        vec2 o=vec2(.5,.6895), e=(p-o)/uPre.y+o; if(e.x>.030&&e.x<.970&&e.y>.515&&e.y<.866){ vec4 q=toma(tP,e,vec4(.030,.970,.515,.866)); float oro=smoothstep(.30,.62,q.r), g=(e.x+(e.y-.69)*.42-uPre.w)/.050; c=c*(1.-q.a)+q.rgb*mix(vec3(.35,.275,.165),vec3(1.+uPre.z*.35),on); c+=oro*exp(-g*g)*vec3(.42,.38,.26); }
        return min(c,1.); }
      void main(){
        float s=vU.y+uR*(1.+BA); vec3 c;
        if(s<1.){ c=toma(tM,vec2(vU.x,s),vec4(0.,1.,0.,1.)).rgb; c*=1.16-.16*c; }
        else if(s<1.+BA){ float b=(s-1.)/BA; c=vec3(.030,.031,.034)+.018*sin(b*3.14159)+vec3(.20,.20,.19)*(ar(.030,.0,abs(b-.14))+ar(.030,.0,abs(b-.86)))+.03*ar(.012,.0,abs(b-.5)); }
        else c=s-1.-BA<1.?nuestro(vec2(vU.x,s-1.-BA)):vec3(.012);
        // la caja de luz: algo menos en las esquinas, la sombra del marco (el sol da de arriba y de la izquierda) y la goma
        vec2 q=vU*uLoc, r=min(q,uLoc-q), z=vU*2.-1.; c*=1.-.07*dot(z*z,z*z)*.5; c*=1.-.17*max(ar(.056,.044,q.y),ar(.034,.024,q.x)); c*=.80+.20*ar(0.,.016,min(r.x,r.y));
        // el cristal: lo que hay detrás de la cámara (cielo, la hilera de casas del otro lado de la plaza y el suelo), tenue; se desplaza con el dron
        vec3 v=normalize(vL-uCam); v.z=-v.z; float az=v.x/max(v.z,.05), al=v.y/max(v.z,.05), q0=az*4.4+7.3, i0=floor(q0), f0=fract(q0), h0=.10+.17*fract(sin(i0*12.99)*437.58), h1=.10+.17*fract(sin((i0+1.)*12.99)*437.58), te=mix(h0,h1,ar(.965,1.,f0));
        vec2 ve=abs(fract(vec2(az*17.,al*15.))-.5); vec3 casa=mix(vec3(.050,.046,.041),vec3(.040,.038,.036),fract(i0*.5)*2.)*(1.-.34*ar(.30,.24,ve.x)*ar(.32,.25,ve.y));
        vec3 re=mix(vec3(.030,.029,.028),casa,ar(-.035,-.02,al)); re=mix(re,mix(vec3(.108,.114,.122),vec3(.072,.086,.108),ar(.1,.6,al)),ar(te-.009,te+.009,al)); c=1.-(1.-c)*(1.-re*uVe); gl_FragColor=vec4(c,1.); }` });
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(Q.a, Q.alto), m); cartel.position.set(0, (y0 + y1) / 2, PZ); cartel.name = 'cartel'; cartel.renderOrder = -1; G.add(cartel); scene.add(G); G.updateMatrixWorld(true);
  const golpe = x => (x > 0 ? Math.sin(x * 40) * Math.exp(-x * 11) : 0), inv = cartel.matrixWorld.clone().invert();

  const set = (t, cam) => {
    const D = Math.max(0.12, T.temario - T.todo);
    u.uR.value = S.cartel(t) + 0.0085 * golpe(t - TB.cartel - 0.50);
    const pl = sm(T.elite - 0.04, T.elite + 0.08, t), w1 = mx(-0.08, 1.02, sm(T.todo - 0.06, T.todo + D * 0.58, t)), w2 = mx(-0.08, 1.02, sm(T.todo + D * 0.22, T.temario - 0.005, t)), ci = mx(0.45, 1, sm(T.euros - 0.26, T.euros - 0.12, t)); u.uOn.value.set(mx(0.34, 1, pl), w1, w2, ci);
    const on = sm(TB.clava - 0.035, TB.clava + 0.01, t), k = S.precio(t), des = t > TB.clava - 0.02 ? Math.exp(-(t - TB.clava + 0.02) / 0.10) * on : 0, br = (a0, d) => mx(-0.35, 1.35, cl((t - a0) / d));
    u.uPre.value.set(mx(0.30, 1, on), 1 + 0.06 * Math.sin(Math.PI * k), des, t < T.euros + 0.2 ? br(TB.clava + 0.10, 0.55) : br(T.euros + 0.2, 0.70));
    if (cam) u.uCam.value.copy(cam.position).applyMatrix4(inv);
  };
  return { G, set, cartel };
}
