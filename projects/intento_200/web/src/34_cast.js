// ---------------------------------------------------------------- «Intento 200»: LOS PERSONAJES
// El chaval (sudadera roja con capucha, gorro de lana mostaza, vaqueros anchos y zapatillas blancas de patinar) y sus dos amigos: él con gorra del revés
// y camiseta blanca, que lo graba todo con el móvil; ella con coleta y chaqueta verde, sentada en el banco de granito. Más el monopatín.
const CAST = {};
function phone() { const g = new THREE.Group(); const body = rboxM(0.074, 0.152, 0.009, 0.008, stdM(0x18191c, 0.3, { metalness: 0.5 }), 2); g.add(body);
  const c = cnv(256, 512), x = c.getContext('2d'); const grd = x.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, '#6a8fb8'); grd.addColorStop(0.6, '#e0a070'); grd.addColorStop(1, '#8a7a6a'); x.fillStyle = grd; x.fillRect(0, 0, 256, 512);
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 0, 256, 40); x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(30, 20, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 22px Inter'; x.fillText('00:14', 48, 28);
  x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 5; x.beginPath(); x.arc(128, 460, 26, 0, 7); x.stroke(); x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(128, 460, 18, 0, 7); x.fill();
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.142), new THREE.MeshStandardMaterial({ map: texOf(c), emissive: 0xffffff, emissiveMap: texOf(c), emissiveIntensity: 0.9, roughness: 0.15 }));
  scr.position.z = 0.0048; scr.rotation.y = 0; const back = scr.clone(); back.material = stdM(0x2a2b2f, 0.35, { metalness: 0.4 }); back.position.z = -0.0048; back.rotation.y = Math.PI; g.add(scr, back);
  const lens = cyl(0.006, 0.006, 0.003, stdM(0x050505, 0.1, { metalness: 0.7 }), 14); lens.rotation.x = Math.PI / 2; lens.position.set(-0.022, 0.058, -0.006); g.add(lens); shadowAll(g, true, false); return g; }
function buildCast(G) {
  const A = person({ seed: 21, h: 1.74, skin: 0xe0b392, hairStyle: 'short', hairC: 0x3a2618, eye: 0x4d2f17, top: 0xb5342b, topType: 'long', hood: true, legs: 0x4f6f9e, baggy: 1.32, skate: true, shoes: 0xece9e2, soleC: 0xf6f3ec, hat: 'beanie', hatC: 0xd99a2e, stringC: 0xf1e6d0 });
  G.add(A); CAST.A = A;
  const B = person({ seed: 33, h: 1.8, skin: 0xa97a5c, hairStyle: 'buzz', hairC: 0x1d1512, eye: 0x3b2414, top: 0xeeebe4, topType: 'tee', legs: 0x23262c, baggy: 1.22, skate: true, shoes: 0x1e1f22, soleC: 0xf0ede6, hat: 'capB', hatC: 0x1f3a5e });
  G.add(B); CAST.B = B; const ph = phone(); G.add(ph); CAST.phone = ph;
  const C = person({ seed: 47, h: 1.66, female: true, skin: 0xf0cdb4, hairStyle: 'pony', hairC: 0x2e2018, eye: 0x2f6b8a, top: 0x5f6e3c, topType: 'coat', legs: 0x3a4a6b, baggy: 1.1, skate: true, shoes: 0xd8d2c4, soleC: 0xf0ede6 });
  G.add(C); CAST.C = C;
  const bd = skateboard(); G.add(bd); CAST.board = bd;
  const bd2 = skateboard({ wheel: 0xf3d36a, bush: 0x4a9ad8, shield: 0x2a6ad8 }); G.add(bd2); CAST.board2 = bd2; bd2.visible = false;     // la del amigo (en el suelo, junto a él)
}
