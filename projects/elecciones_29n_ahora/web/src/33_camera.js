// ---------------------------------------------------------------- 29N · ¿Y AHORA QUÉ?: LA CÁMARA (un solo plano, siempre moviéndose).
// De cerca, el atril de Sánchez (dimite) → se abre a las cuatro pantallas y el hemiciclo (184) → el haz de Vox al PP → el atril del PP (sus promesas) →
// el de Vox (las suyas) → los dos («dependerá del pacto») → vuelta al atril de Sánchez (gestora, acta, en funciones) → las cuatro → otra vez Sánchez (bucle).
let CK = [], CUTS = [];
function buildCam() { const T = TL, E = END, WIDE = [[0.0, 2.15, 8.2], [0.0, 2.55, 0.0], 50], HEMI_SHOT = [[0.0, 2.9, 5.6], [0.0, 3.75, -5.2], 46], DUO = [[-0.55, 2.35, 5.0], [-0.55, 2.35, 0.0], 50];
  // de frente a un atril (la plantilla de la serie): gira «th» alrededor de los rótulos, se acerca con «k» y sube «dy» mirando algo hacia abajo
  const mid = (n, th, k, dy = 0) => { const ry = lectRy(n), a = ry + th, d = 2.88 - 0.2 * k, y0 = S.FL + 1.6, sx = lectX(n) + Math.sin(ry) * 0.12, sz = lectZ(n) + Math.cos(ry) * 0.12;
    return [[sx + Math.sin(a) * d, y0 + dy, sz + Math.cos(a) * d], [sx, y0 + dy * (1 - d / (d + 0.52)), sz], 44]; };
  const PP = 0, PS = 1, VX = 2;
  CK = [
    [0, ...mid(PS, 0.0, 1.0, 0.12)],                                         // Sánchez y su rótulo «SECRETARIO GENERAL DEL PSOE»
    [T.dimite + 0.7, ...mid(PS, -0.07, 1.2, 0.22)],                          // «dimite»: cae el rótulo, se apaga la pantalla
    [T.psoe1 + 0.55, ...mid(PS, -0.03, 0.6, 0.1)],
    [T.pp1 + 0.6, [0.0, 2.25, 7.4], [0.0, 2.9, -1.0], 50],                   // se abre: las cuatro pantallas y el hemiciclo (se enciende el PP, luego Vox)
    [T.n184 + 0.3, ...HEMI_SHOT],                                            // 184 y la raya de 176
    [T.cambia + 0.2, [0.0, 2.8, 5.9], [0.0, 3.5, -5.2], 46],                 // «¿qué te cambia a ti?»
    [T.apoya + 0.1, ...DUO],                                                 // «si Vox le apoya»: el haz de Vox al PP
    [T.feijoo + 0.3, [-1.0, 2.3, 4.6], [-1.1, 2.25, 0.0], 48],
    [T.presidente2 + 0.2, ...mid(PP, 0.08, 0.5, 0.1)],                       // «presidente en enero»: el calendario
    [T.L[3] + 0.4, ...mid(PP, -0.12, 0.9, 0.2)],                             // lo que prometió el PP: la nómina sin IRPF…
    [T.iva - 0.1, ...mid(PP, -0.04, 1.1, 0.26)],                             // …y la cesta con IVA 0 %
    [T.mientras, ...mid(PP, 0.14, 0.9, 0.18)],
    [T.E[3], ...mid(PP, 0.1, 0.8, 0.12)],
    [T.L[4] + 0.6, ...mid(VX, -0.14, 0.9, 0.2)],                             // lo que prometió Vox: los hijos y el IRPF…
    [T.repatriar + 0.1, ...mid(VX, -0.02, 1.1, 0.26)],                       // …el avión…
    [T.espanoles + 0.1, ...mid(VX, 0.14, 0.9, 0.18)],                        // …el podio
    [T.E[4], ...mid(VX, 0.08, 1.1, 0.22)],
    [T.L[5] + 0.5, ...DUO],                                                  // «dependerá del pacto»: los dos atriles y el haz
    [T.abascal + 0.2, ...mid(VX, 0.1, 0.6, 0.1)],                            // «Abascal aún no dice si quiere ministros»
    [T.E[5], ...mid(VX, 0.04, 0.9, 0.16)],
    [T.L[6] + 0.55, ...mid(PS, -0.1, 0.7, 0.12)],                            // «¿y Sánchez?»: gestora y acta
    [T.acta + 0.2, ...mid(PS, 0.04, 1.15, 0.26)],
    [T.E[6], ...mid(PS, 0.1, 1.0, 0.2)],
    [T.sigue + 0.4, ...mid(PS, -0.06, 0.9, 0.16)],                           // «en funciones»: el reloj de arena
    [T.E[7], ...mid(PS, -0.12, 1.15, 0.24)],
    [T.manda + 0.7, ...WIDE],                                                // «mándaselo…»: las cuatro
    [E - 0.9, [0.0, 2.2, 7.6], [0.0, 2.7, 0.0], 50],
    [E, ...mid(PS, 0.0, 1.0, 0.12)],                                         // vuelve al principio (bucle)
  ];
  for (let i = 1; i < CK.length; i++) if (CK[i][0] <= CK[i - 1][0]) console.error('ERROR claves de cámara desordenadas en ' + i + ': ' + CK[i - 1][0].toFixed(2) + ' → ' + CK[i][0].toFixed(2)); }
function camAt(t) { return camKeys(clamp(t, 0, END), CK); }
function prevT(t, dt) { return Math.max(0, t - dt); }
function whiteAt(t) { return 0; }
function flashAt(t) { return 0; }
// sin desenfoque de fondo (cuesta el 40 % del render y en este plató casi no se nota)
function dofAt(t, st) { return { focus: st.p.distanceTo(st.l), scale: 0 }; }
