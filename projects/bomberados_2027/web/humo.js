// EL HUMO BLANCO DE PRÁCTICAS (lo crea y lo mueve escala.js): sale por la parte de arriba de la ventana de la 4 (y un hilo por la 3), resbala por el dintel, sube y se va hacia la derecha y hacia el fondo. Sin fuego ni resplandor.
//   makeHumo(THREE, { S, SIT }) → { G, set(t, cam) }
// Es un volumen cortado en lonchas paralelas a la fachada, cada una recortada a donde de verdad hay humo (pinta pocos píxeles): cada una se prueba contra la profundidad (las personas, la escala y el muro lo tapan de verdad) y la densidad se calcula en el punto del MUNDO: no atraviesa la fachada y no pasa por delante de ella.
// El ruido es un bloque 3D que se repite: sube un número ENTERO de vueltas en T.end, así que el último fotograma enlaza con el primero.
export function makeHumo(THREE, { S, SIT }) {
  const { TORRE: Q, VENTANA: W, planta } = SIT, TB = S.TB, TEnd = S.T.end, G = new THREE.Group(); G.name = 'humo';
  // ---------------------------------------------------------------- el bloque de ruido (48³, dos octavas que se repiten; el shader suma otra). El segundo canal es el mismo ruido un paso hacia el sol: con uno y otro sale la luz sin leer más
  const N = 48, d = new Uint8Array(N * N * N * 2), nu = (a, b, c) => 255 * Math.min(1, Math.max(0, (0.62 * val(a, b, c, 4, 1) + 0.38 * val(a, b, c, 9, 2) - 0.5) * 1.5 + 0.5)), hs = (x, y, z, p, k) => { x = (x + p) % p; y = (y + p) % p; z = (z + p) % p; const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 19.19) * 43758.5453; return s - Math.floor(s); }, sv = f => f * f * (3 - 2 * f);
  const val = (x, y, z, p, k) => { const X = x * p, Y = y * p, Z = z * p, i = Math.floor(X), j = Math.floor(Y), l = Math.floor(Z), u = sv(X - i), v = sv(Y - j), w = sv(Z - l), m = (a, b, c) => a + (b - a) * c, q = (a, b) => m(hs(i, j + a, l + b, p, k), hs(i + 1, j + a, l + b, p, k), u); return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w); };
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const a = x / N, b = y / N, c = z / N; d[2 * o] = nu(a, b, c); d[2 * o + 1] = nu((a + 0.925) % 1, (b + 0.05) % 1, (c + 0.12) % 1); }
  const tex = new THREE.Data3DTexture(d, N, N, N); tex.format = THREE.RGFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping; tex.unpackAlignment = 1; tex.needsUpdate = true;
  // ---------------------------------------------------------------- una nube por ventana: planta, fuerza y alto que llega a subir. La columna es la misma cuenta en el shader y aquí (para recortar cada loncha)
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, X0 = W.x0, X1 = W.x1, Y1 = W.y1;
  const hay = (x, h, z, H) => { const k = Math.min(4, Math.max(0, h)), cx = 2.02 + 0.30 * k + 0.16 * k * k, cz = 0.10 + 0.10 * Math.min(k, 0.8) - 0.34 * Math.max(0, k - 0.55), r = 0.24 + 0.27 * k; return h > -0.10 && h < H && Math.hypot((x - cx) / (r * 1.9 * (1 - 0.12 * k)), (z - cz) / r) < 0.98; };
  const NUBES = [{ y: planta(4), f: 1, h: 3.1, n: 10 }, { y: planta(3), f: 0.55, h: 0.55, n: 4 }].map(o => {
    const L = [], Zd = o.f === 1 ? [-1.6, -1.1, -0.65, -0.35, -0.12] : [-1.2, -0.6, -0.2]; for (const [i, z] of Zd.entries()) L.push([z < -0.5 ? 0.35 : X0 - 0.02, X1 + 0.02, o.y + Y1 - 1.45, o.y + Y1 + 0.06, z, i ? z - Zd[i - 1] : 0.5, 0]);
    const za = o.f === 1 ? -1.35 : -0.15, zb = o.f === 1 ? 0.72 : 0.50, dz = (zb - za) / o.n; for (let i = 0; i < o.n; i++) { const z = za + (i + 0.5) * dz; let a = 9, b = -9, c = 9, d = -9; for (let x = 0.4; x < 8; x += 0.05) for (let h = -0.1; h < o.h; h += 0.05) { const y = o.y + Y1 - 0.22 + h; if (z < 0 && x < Q.x1 && y < Q.alto + 0.05 || !hay(x, h, z, o.h)) continue; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, h); d = Math.max(d, h); } if (b > a) L.push([a - 0.05, b + 0.05, o.y + Y1 - 0.27 + c, o.y + Y1 - 0.17 + d, z, dz, 1]); }
    L.sort((p, q) => p[4] - q[4]);                                                                      // de la del fondo a la más cercana
    const pos = [], ex = [], idx = []; L.forEach(([a, b, c, d, z, e, k], i) => { for (const [x, y] of [[a, c], [b, c], [a, d], [b, d]]) { pos.push(x, y, z); ex.push(e, k); } const j = i * 4; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(ex, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const U = { uT: { value: tex }, uY: { value: o.y }, uH: { value: o.h }, uF: { value: 1 }, uS1: { value: 0 }, uS2: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, glslVersion: THREE.GLSL3, vertexShader: `in vec2 aE; out vec3 vP; out vec2 vE; void main(){ vP=position; vE=aE; gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }`,
      fragmentShader: `precision highp sampler3D; uniform sampler3D uT; uniform float uY, uH, uF, uS1, uS2; in vec3 vP; in vec2 vE; out vec4 pc_fragColor;
      #define gl_FragColor pc_fragColor
      #include <common>
      const float X0=${W.x0.toFixed(3)}, X1=${W.x1.toFixed(3)}, Y1=${W.y1.toFixed(3)}, XT=${Q.x1.toFixed(3)}, YT=${(Q.alto + 0.35).toFixed(3)};
      void main(){
        vec3 p=vP; float y=p.y-uY, h=y-(Y1-.22), D;                                     // h: metros por encima de la boca
        float k=clamp(h,0.,4.), cx=2.02+.30*k+.16*k*k, cz=.10+.10*min(k,.8)-.34*max(0.,k-.55), r=.24+.27*k;
        vec2 q=(p.xz-vec2(cx,cz))/vec2(r*1.9*(1.-.12*k),r); float plu=smoothstep(1.,.05,dot(q,q))*smoothstep(-.10,.16,h)*(1.-smoothstep(uH*.35,uH,h));
        plu*=vE.y; float boca=smoothstep(X0-.02,X0+.12,p.x+smoothstep(-.40,-.55,p.z))*(1.-smoothstep(X1-.12,X1+.02,p.x)), baja=1.15*smoothstep(-.30,-.80,p.z)+.42, tec=smoothstep(Y1-baja,Y1-baja*.35,y+.07*sin(p.x*3.+uS1*6.283));      // la capa del techo baja más al fondo, detrás de ella
        float den=(1.-vE.y)*tec*boca*(1.-smoothstep(Y1-.03,Y1+.05,y))*(1.-smoothstep(.06,.30,p.z));      // dentro, pegado al techo, y rebosando por el dintel
        float muro=p.x<XT+.02&&p.y<YT?smoothstep(.0,.16,p.z):1.; if(p.x>XT) muro=max(muro,smoothstep(.0,.22,p.x-XT)); if(p.y>YT-.3) muro=max(muro,smoothstep(YT-.3,YT+.1,p.y)); plu*=muro;
        D=max(plu,den*.95); if(D<.012||uF<.01) discard;
        vec3 s=vec3(p.x*.42-p.y*.10,p.y*.40,p.z*.42); vec2 A=texture(uT,s-vec3(0,uS1,0)).rg; float a=A.r, b=texture(uT,s*2.7+vec3(.3,-uS2,.1)).r, n=a*.66+b*.34;
        float e=mix(.30,.50,clamp(h/uH,0.,1.)); D*=smoothstep(e-.16,e+.34,n+.28*D-.10); if(D<.006) discard;
        float lu=A.g, sol=clamp(.62+1.9*(a-lu)+.25*(1.-D),0.,1.);             // la cara que mira al sol (izquierda, arriba y hacia el dron), clara; la otra, gris azulada
        float som=mix(.80,1.,max(smoothstep(-.35,.10,p.z),smoothstep(0.,.5,h)));                                  // dentro no da el sol
        vec3 c=mix(vec3(.36,.42,.52),vec3(1.02,.93,.80),sol)*som; gl_FragColor=vec4(c,1.-exp(-D*uF*vE.x*mix(2.4,4.2,vE.y)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const me = new THREE.Mesh(g, m); me.renderOrder = 7; me.name = 'humo_' + Math.round(o.y / 3.1); G.add(me); return { ...o, U, me }; });
  // lo fuerte que sale: entero al principio; se va aclarando despacio (unos 2 s) desde que él le coge el brazo, y siempre queda algo detrás de ella; vuelve mientras el dron mira la lona
  const fuerza = t => 1 - 0.55 * sm(TB.agarra - 0.4, TB.miran + 1.4, t) * (1 - sm(TB.cambio, TB.cambio + 1.2, t));
  function set(t) { for (const { U, f } of NUBES) { U.uF.value = f * fuerza(t); U.uS1.value = 7 * t / TEnd; U.uS2.value = 13 * t / TEnd; } }      // vueltas enteras del bloque (≈ 0,47 m/s hacia arriba)
  return { G, set, fuerza };
}
