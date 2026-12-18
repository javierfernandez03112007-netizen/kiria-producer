# Anatomía del cuello (máquina «Almohada · anatomía», rama `alm-anatomia`)

## LISTO (6.ª ronda): **el plano F ya se puede renderizar entero** — `./render_rango.sh F 497 580` (commit 755cf1c, con la persona ac0489b)
- Con la persona alm-persona **ac0489b** (apoyo rehecho con la almohada definitiva): boca arriba con 15° de flexión respecto
  al reposo de MakeHuman, error 28; la cabeza descansa en el hueco y el cuello no se ve doblado (`muestras/planos_F_554_definitiva.jpg`).
- `marcas_F.json` regenerado (497–580). Cabeza, C4 y T4 quedan exactamente en línea: espalda = T4, cuello = centro de C4 y
  **cabeza = la recta T4→C4 prolongada dentro del cráneo** (a la distancia de un punto del eje de la cabeza 6 cm sobre los
  cóndilos). A «en» (554): pendientes 0,541 y 0,541; el punto cae sobre la cabeza, detrás de la oreja.
- Por qué así y no el centro geométrico del cráneo: la columna sana tiene lordosis (≈ 13,6° entre T4→C4 y C4→eje de la
  cabeza, guardado en `angulo_eje_cabeza_grados`) y el centro del cráneo queda por delante de la columna. Forzar la postura
  para alinearlo (probado: `ALINEAR_F=1` en planos_f.py, +11,7° de flexión) despega la cabeza de la almohada y dobla el
  cuello: peor y anatómicamente falso. Por defecto no se toca la pose de la persona.
- Si la persona vuelve a cambiar la pose: `marcas_F.py` otra vez (≈ 2 min, sin renderizar).

## LISTO (5.ª ronda: marcas de la raya «en línea»)
- `marcas_F.json`: {"puntos": {"cabeza"|"cuello"|"espalda": {"497": [x, y], … "580": …}}} en píxeles de 1080×1920
  (x = u·1080, y = (1 − v)·1920). cabeza = centro del cráneo (occipital + parietales + frontal), cuello = centro de C4,
  espalda = T4 (un nivel bajo T3 siguiendo la columna; T4 no está en la escena). Lo genera `marcas_F.py` sin renderizar
  (≈ 2 min; F_A/F_B para otro rango). Con la pose actual (forma definitiva, 24°, ver aviso abajo) los tres casi en línea: a
  «en» (554) pendientes 0,51 (cabeza→C4) y 0,56 (C4→T4). **Si la persona cambia la pose de boca arriba, volver a generarlo.**
- `render_rango`: 32 muestras + OIDN por defecto y `use_persistent_data = True`.

## LISTO (4.ª ronda: forma definitiva y render repartido)
- `planos_f.py` usa ya la forma definitiva `../forma_ajustada.json` (copiada de claude/stoic-newton-ja94mt cf57684 y subida a esta
  rama; variable `FORMA` para otra).
- `render_rango.sh F A B` (+ `render_rango.py`): fotogramas A..B a 30 fps en `frames/f/NNNN.png` (salta los hechos; escribe a
  `.tmp.png` y renombra) → `chunks/f_A_B.mp4` (1080×1920, 30 fps, crf 14). En una máquina limpia instala bpy y ffmpeg, baja
  BodyParts3D y MakeHuman y monta alm-persona y alm-dormitorio en /tmp. Plano F entero: `./render_rango.sh F 497 580`.
  Probado de punta a punta con `PCT=50 SPP=24 ./render_rango.sh F 554 554` (montar ≈ 1,5 min, 40 s el fotograma a 540×960).
- ⚠ **Con la almohada definitiva, `poses.posar('boca_arriba')` de la persona deja el cuello flexionado 24°** (error 75,
  `punto_cabeza` y = 0,652) en vez de en línea (≈ 9° y error 0,14 con la provisional): la cabeza queda alta sobre el hueco
  (muestra `muestras/planos_F_554_definitiva.jpg`). Es el solucionador de la persona con la nueva forma (o la colocación de la
  almohada en el ANCLA); la anatomía sigue la pose que le den (columna repartida, 0 mm de hueco en C1). Hasta que la persona lo
  ajuste, F no enseña «en línea»: no renderizar el plano F entero todavía.

## LISTO (3.ª ronda: plano F y corte del plano E, `planos_f.py`)
- `planos_f.py`, mismo modelo que `planos_abc.py` (alm-dormitorio; lo importa: tiempos, persona vestida, edredón, cámara):
  `E = montar_F(pct, spp)` → dormitorio de noche con la lámpara de la mesilla encendida al fondo, persona boca arriba en la
  almohada del cliente cargada del JSON (`FORMA`, por defecto `../forma_provisional.json`: al llegar la definitiva solo cambia
  el archivo), relleno frío suave del lado de la cámara (`RELLENO_F` = 3 W; sin él el cuello quedaba en sombra).
  `plano('F', f, E)` con f a 30 fps: piel del lado derecho (−X, el de la cámara) translúcida en 0,4 s desde «Cabeza» (16,56),
  columna recta (≈ 9° de flexión total, repartida), acercamiento lento y perfil exacto a la altura del cuello a «en» (18,48).
  La línea recta va en el montaje.
- `corte_lateral(E, t)` para el plano E (a «contorno», 14,72): piel translúcida + la almohada se corta por su plano medio
  (caja booleana que entra de −X a x = 0; la cara del corte es espuma), enseñando el contorno bajo la nuca. E necesita
  'A' (anatomía) y 'almohada' (y 'ribete'); el corte se anima con la posición de 'cortador' (frame= pone claves).
- Rutas: variables `PERSONA` y `DORMITORIO` (copias de trabajo de alm-persona y alm-dormitorio).
  Muestras a 540×960 y 48 muestras: `muestras/planos_F_499/533/566.jpg` y `planos_E_corte.jpg`; ≈ 80 s por fotograma
  (90 s el corte); montar ≈ 2 min.

## LISTO (2.ª ronda, arreglos de la sesión principal del 18-12)
1. **Dentro de la persona de verdad** (alm-persona 83c93c6): `P = persona.construir_persona()`, `A = AN.construir(P.arm,
   P.cuerpo, extras=[P.objs.get('camiseta')])`, `persona.posar(...)`. Muestras `persona_plano_a.jpg` (almohada alta, 38°),
   `persona_en_linea.jpg` (boca arriba en la provisional), `persona_nuca.jpg` (plano C) — `prueba_persona.py`.
2. **Piel translúcida con fundido suave de 2,5 cm** (sin borde duro, sin grosor ni pared beige; queda un velo del 10 %). Mismas
   funciones y llamadas: `revelar`, `tension`, `marcar_nuca`, `vista_lateral` (no han cambiado de nombre ni de argumentos).
3. **Discos**: fibrocartílago blanco azulado, translúcido (mucha dispersión + algo de transmisión), láminas finas; su forma
   de riñón es la de la malla. La tráquea y el tiroides (los «cilindros blancos con anillos») tienen ahora su material rosado.
4. **Fuera la hebra que colgaba bajo T3** (esófago) y los bordes deshilachados: los tejidos blandos se cortan en T2/T3
   (`Z_CORTE`), por debajo de la zona translúcida.
5. Caras a media distancia en las muestras.
- **Aviso para la persona**: con ropa (`construir_persona()` por defecto), `poses.posar('cuello_doblado_alta'|'boca_arriba')`
  no encuentra el apoyo (`punto_cabeza: None`, error ≈ 273.000, flexión −10°). Pasa también SIN la anatomía: es de su rama.
  Con `ropa=False` sale bien (38°). Mis muestras tumbadas van sin ropa por eso.
- La mancha gris en la mejilla de las muestras es la sombra de barba de la persona, no la ventana.

## Qué hay
- `anatomia.py`: base del cráneo y bóveda (occipital, parietales, temporales, frontal, esfenoides), C1–C7 (atlas, axis…, con
  cuerpo, apófisis espinosa y transversas: son las mallas reales de BodyParts3D), T1–T3, discos C2/C3 … T3/T4, hioides,
  clavículas y escápulas; músculos con fibras: trapecio (descendente y transverso), esplenio de la cabeza, semiespinoso de la
  cabeza, elevador de la escápula, esternocleidomastoideo; y, para que el lateral sea completo, escalenos, largo de la cabeza,
  largo del cuello, tráquea, tiroides y esófago. Lordosis cervical natural: la de BodyParts3D, sin tocar.
- Todo dentro del cuerpo MakeHuman «hombre» (el de `persona/mh_blender.py`): nada asoma por la piel (`encaje.py` lo mide:
  huesos ≥ 0 mm bajo la piel, músculos a ≥ 3 mm).
- `fetch_bp3d.py`: baja las 78 mallas (≈ 70 MB) a `cache/bp3d/` (fuera de git). `FUENTES.md`: licencia y crédito
  (BodyParts3D, CC BY-SA 2.1 JP: uso comercial con atribución → **poner el crédito en la descripción del anuncio**).
- `muestras.py` (escenas de prueba) y `prueba_persona.py` (con el cuerpo y las poses de la persona).

## Cómo se usa
```python
import sys; sys.path += ['projects/almohada/blender/anatomia', 'projects/almohada/blender/persona']
import anatomia as AN, mh_blender, poses
arm, cuerpo = mh_blender.importar('hombre')        # o AN.cuerpo_mh() (el mismo cuerpo, sin la piel de la persona)
A = AN.construir(arm, cuerpo)                       # ANTES de posar (lee el reposo); ≈ 6 s
poses.posar('cuello_doblado_alta', 1.0, (arm, cuerpo))
AN.revelar(A, t, 'lado_d')                          # t 0→1: la piel del cuello se abre limpia (lado_d = lado derecho de
                                                    # la persona, −X; lado_i; nuca)
AN.vista_lateral(A, 'd')                            # en los planos de lado: quita del lado de la cámara lo que tapa la columna
AN.tension(A, t)                                    # 1 = tensos (rojo vivo, abombados, fibra marcada); 0 = en reposo
AN.marcar_nuca(A, t)                                # plano C: ventana en la nuca + músculos de la nuca tensos y rojos
AN.angulo_cuello(A)                                 # comprobación: flexión de cada vértebra y hueco C1–cráneo (mm)
```
- Las funciones de efecto aceptan `frame=` para poner claves (animación por fotogramas) o se llaman antes de cada render.
- `revelar` usa el atributo `rest` del cuerpo (reposo; `construir` lo añade si falta) y envuelve **todos** los materiales del
  cuerpo con el grupo de nodos `revelar_piel`. **Si la ropa (cuello de la camiseta) o el pelo llegan a la ventana**, hay que
  envolver también su material: `AN.envolver_piel(mat)`, darle a ese objeto el atributo `rest` (sus vértices en reposo, en el
  espacio del esqueleto) y añadirlo a `A['pieles_extra']` si se quiere que `revelar` lo encuentre.
- La zona translúcida: elipsoide alrededor de un punto del cuello en reposo (`CENTROS` en `anatomia.py`), crece y se aclara con t;
  fundido `FUNDIDO` = 2,5 cm, velo `VELO` = 10 %. Por dentro (caras traseras fuera de la zona) carne roja oscura.

## Cómo sigue el esqueleto (importante para la persona)
- Cráneo → hueso `head`. T1–T3 → `spine01`. Clavículas → `clavicle.L/R`; escápulas → `shoulder01.L/R`.
- C7…C1: huesos nuevos `anat_C7…anat_C1` (+ `anat_Cx_r`, rígidos) que `construir` añade al MISMO esqueleto. La cadena sigue con
  Spline IK una curva Bézier (`columna_curva`, oculta) enganchada a `spine01` (disco C7/T1), `neck01` (disco C4/C5) y `head`
  (cóndilos): el final de la columna queda siempre pegado al cráneo (0 mm en todas las poses probadas). El giro de cada
  vértebra es la mezcla tórax→cabeza con el reparto anatómico (`ACUMULADO`: C7/T1 10 %, C6/C7 12 %, C5/C6 15 %, C4/C5 14 %,
  C3/C4 12 %, C2/C3 10 %, C1/C2 10 %, C0/C1 17 %).
- Músculos y tejidos blandos: junto a la piel siguen los pesos de la piel de MakeHuman; a ≥ 12 mm (20 mm los de delante), la
  columna. Así no se salen al posar.
- Con `poses.posar` de la persona (copia de su rama del 18-12): `cuello_doblado_alta` → 38° (C7 3,7° … C1 31,6°, cabeza 38°),
  hueco C1–cráneo 0 mm.

## Tiempos (CPU de 4 núcleos, Cycles + OIDN)
- 540×960, 32 muestras: 12–27 s por fotograma (según lo que ocupe el cuello en pantalla). `construir`: ≈ 6 s.
- **1080×1920, 128 muestras: 342 s por fotograma** (plano lateral de cerca con la piel abierta, `muestras.py posturas --pose
  cuello_doblado_alta --cerca --res 1080 --spp 128`; la muestra `postura_cuello_doblado_alta_cerca.jpg` es ese render). Con 64
  muestras y OIDN, ≈ 170 s (el ruido lo limpia bien: las fibras son textura, no geometría).
- Las piezas de anatomía solo cuestan cuando se ven: en los planos sin ventana, `AN.mostrar(A, list(A['obj']), False)`.

## Muestras (`muestras/`)
`columna.jpg` (columna sola, con la cara), `postura_*_cerca.jpg` (doblado / hundido / en línea sobre la almohada provisional),
`revelar_0/1/2.jpg` (la piel se abre), `tension_0/1.jpg`, `nuca_0/1.jpg` (plano C), `plano_f.jpg` (plano F, lateral exacto),
`persona_*.jpg` (con el esqueleto y las poses de la persona).

## Lo que falta / avisos
- Tendones y aponeurosis en blanco nacarado (rombo del trapecio en C7–T1, extremos de cada músculo). En la línea media de la
  nuca, abajo (T1–T2), se ven dos manchitas rojas entre los dos trapecios (la punta de una apófisis espinosa): en un plano de
  la nuca muy cerca, tapar con el rombo un poco más grande (`_tendones`).
- La cara de MakeHuman no coincide con la de BodyParts3D: con piel no se ponen mandíbula ni huesos de la cara (no se ven: la
  ventana es del cuello). Sin piel (`columna.jpg`) sí.
- El tórax de BodyParts3D es más grueso que el de MakeHuman: el esternón y las costillas no se ponen (no se ven) y la base del
  cuello por delante va un poco comprimida (`WARP`). Las vértebras C1–C7 no se deforman.
- Giro de la cabeza a un lado (no hay en los planos): la columna no se tuerce (Spline IK sin giro axial).
- El trapecio va hasta T3–T4 (no entero): en una ventana mayor que la de ahora, ampliar con la porción ascendente (FMA33581/3).
- La almohada en las muestras es la provisional y genérica (sin espuma de verdad): las pisa `muestras.apoyar()` (contacto
  por rayos), no la máquina de la espuma.
- Honestidad: solo postura (doblado / en línea); nada de diagnósticos ni de que la almohada cure nada.
