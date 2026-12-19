# Persona (máquina «Almohada · persona», rama `alm-persona`)

Hombre de ≈ 35 años, 1,79 m (MakeHuman CC0, cuerpo `hombre` del kit), fotorrealista en Cycles: piel con subsurface
(random walk «skin»), poros, microdetalle y variación de color (mejillas, nariz, orejas, párpados, nudillos, codos, rodillas),
barba de un día (curvas de 0,8 mm + sombra en la piel), cejas y pelo corto de verdad (curvas de pelo de Blender, ≈ 70.000
pelos con mechones y degradado en la nuca), pestañas (curvas, una versión con los ojos cerrados y otra abiertos), globos
oculares con iris, uñas, camiseta gris lisa y pantalón de pijama oscuro.

## Cómo se usa
```python
import sys; sys.path.insert(0, '<repo>/projects/almohada/blender/persona')
import persona, poses
P = persona.construir_persona()          # ≈ 15 s. Opciones: pelo=False, ropa=False, n_pelo=70000
poses.posar('boca_arriba', 1.0, P)       # o persona.posar(...): mismas poses
persona.asentar_ropa(P, [colchon, almohada_raiz])   # opcional, solo poses quietas: simula la tela (≈ 35 s) y la deja fija
P.ojos(False)                            # ojos abiertos (plano C); True = cerrados (por defecto)
P.respirar(v)                            # 0–1, shape key del pecho y la tripa (y de la camiseta)
M = persona.mano_derecha(k=0.3)          # mano y antebrazo sueltos; persona.posar_mano(M, k) → k = 0 apoyada … 1 apretando
```
- `mh_blender.py`: `arm, cuerpo = mh_blender.importar('hombre')` → armature de 74 huesos (nombres de MakeHuman, iguales que el
  kit) + malla con todos los pesos (normalizados) y modificador Armature. 1,79 m, pies en z = 0, mira a −Y, brazos en A.
  Atributo `mh_idx` = índice en el base.obj. **No cambiar nombres de hueso ni escala** (la anatomía cuelga de aquí).
  `construir_persona()` usa ese mismo esqueleto y subdivide la piel dos veces (≈ 214.000 vértices) conservando los pesos.
- Poses (`poses.py`), con la cama de CONTRATO.md (colchón en z = 0,55, almohada con origen en (0, 0,70, 0,54)):
  - `boca_arriba`: occipucio en el hueco central (y ≈ 0,705), cabeza hundida 1,2 cm, el cuello apoyado en el contorno
    (lo comprime ≈ 2 cm), la espalda hundida 2,2 cm en el colchón, cuello neutro.
  - `de_lado` (`lado=+1`: sobre el costado izquierdo, mira a +X, oreja sobre el ala x = +0,20; `lado=-1` al revés): el hombro
    de abajo por delante de la almohada, hundido ≈ 4,5 cm en el colchón; rodillas dobladas.
  - `girar` (t 0→1): las piernas se doblan primero, el cuerpo rueda y la cabeza pasa del hueco al ala.
  - `cuello_doblado_alta`: almohada genérica de 14 cm (`poses.AlmohadaGenerica(alto=0.14)`, origen (0, 0,79, 0,54)): cuello flexionado.
  - `cuello_hundido`: genérica blanda (`AlmohadaGenerica(alto=0.13, hundido=0.085)`): la cabeza se hunde, cuello en extensión.
  - `incorporarse_nuca` (t 0→1): se sienta (el tronco sube ≈ 98°, las piernas quietas en la cama) y desde t ≈ 0,45 se lleva la
    mano derecha a la nuca (IK con el codo hacia fuera).
  El solucionador mide el apoyo con un mapa de alturas de la almohada: por defecto `apoyo_provisional.npz` (la provisional);
  con la definitiva: `poses.guardar_apoyo(objeto_almohada)` una vez, o `posar(..., apoyo=poses.Apoyo(objeto))`.
  `posar()` devuelve lo resuelto (ángulo del cuello, error).
- Muestras: `/opt/bpy/bin/python muestras.py boca_arriba,cara,de_lado,mano,girar,cuello_doblado_alta,cuello_hundido,incorporarse_nuca --tela`
  (colchón simple de `escena.py` y la almohada provisional; luz suave de dormitorio).

## Muestras (`muestras/`, 540×960, 40 muestras; `cara.jpg` a 1080×1920)
`boca_arriba`, `cara` (plano medio de la cara dormida en la almohada), `de_lado`, `girar` (t = 0,5), `cuello_doblado_alta`,
`cuello_hundido`, `incorporarse_mitad` (t = 0,5), `incorporarse_nuca` (t = 1, ojos abiertos), `mano`.

## Tiempos (CPU, 4 hilos)
- Construir la persona: ≈ 15 s. Resolver una pose: < 1 s. Asentar la ropa (tela): ≈ 35 s por pose.
- Render 540×960, 40 muestras + OIDN: ≈ 18–30 s el plano medio del cuerpo; ≈ 45 s el plano medio de la cara (pelo).
- 1080×1920, 128 muestras (umbral adaptativo 0,03) + OIDN, plano medio de la cara: **≈ 7 min (425 s) por fotograma** (medido; en este contenedor de 4 hilos). Para el vídeo: 48–64 muestras (OIDN limpia
  bien) y, en planos abiertos, `construir_persona(n_pelo=40000)`; sin probar, calculo ≈ 2–3 min por fotograma.

## Lo que falta / límites
- La almohada no se deforma con la cabeza: la cabeza entra ≈ 1,2 cm en la malla y el cuello ≈ 2 cm (boca arriba), lo
  hace la sesión principal / «espuma». `posar()` devuelve `hundido_cabeza`, `hundido_cuello` y el punto de cada uno.
- La tela simulada (`asentar_ropa`) es para poses quietas; en `girar` e `incorporarse_nuca` animados la ropa sigue al
  esqueleto (sin simular). Si hace falta tela en esas animaciones: simular por fotogramas en la máquina de render.
- Cara de MakeHuman: a media distancia aguanta; en primerísimo plano sigue algo lisa (sin arrugas finas de expresión). Las
  manos, sin venas ni arrugas en los nudillos.
- En `girar` a mitad del giro el brazo de abajo pasa por el aire hacia delante (se ve bien de lejos; de cerca, mejor un
  encuadre que no lo tenga delante de la cámara).
- Colchón y dormitorio de las muestras: provisionales (`escena.py`); el bueno es el de `alm-dormitorio`.
- Pelo, cejas, barba y pestañas se pegan a la piel con «Deform Curves on Surface» (siguen a cualquier pose y a los
  párpados); si ese nodo fallara, se cuelgan del hueso de la cabeza (aviso en la consola).

## Planos E y G animados (`planos_eg.py`) — LISTO
```python
E = planos_eg.montar('E')        # o 'G'. ≈ 1,5 min (persona + dormitorio de noche con la lámpara + edredón + almohada del JSON)
planos_eg.plano('E', f, E)       # f = fotograma del vídeo a 30 fps: E 374–496 (12,48–16,56 s), G 581–681 (19,36–22,72 s)
D.render('sal.jpg', E['cam'])
```
- Línea de órdenes: `DORMITORIO=<worktree de alm-dormitorio>/projects/almohada/blender/dormitorio /opt/bpy/bin/python planos_eg.py E 380,406,446 muestras/planos/plano [pct] [spp]`
  (por defecto lee el dormitorio de `/tmp/alm-dormitorio`). La almohada es `dormitorio.almohada_provisional()` (el JSON de
  la forma): al llegar la definitiva solo cambia ese archivo, y el apoyo de las poses se mide sobre esa misma malla.
- **E**: se tumba desde medio incorporado (`incorporarse_nuca` t = 0,32, mezclado con `boca_arriba`); la cabeza entra en el
  hueco a «hueco» (13,52) con un acercamiento de cámara; cierra los ojos 0,3 s después. A «contorno» (14,72) la cámara baja a
  una vista lateral a la altura de la almohada con el contorno bajo la nuca (el corte de anatomía, de la máquina de anatomía).
- **G**: boca arriba; `girar` de «de» (20,56 − 0,15) a «alas» (21,60): la cabeza acaba en el ala x = +0,20; la cámara pasa
  a estar de frente a la cara. El brazo de abajo se desliza por la sábana.
- **Gancho de la espuma**: `E['hundir_bajo'] = f(E, f, apoyo)`; se llama en cada fotograma con `apoyo` = dónde y cuánto entra
  la cabeza (y el cuello) en la almohada (`planos_eg.apoyo_actual(E)`).
- Muestras: `muestras/planos/plano_E_380/406/446.jpg`, `plano_G_595/625/656.jpg` (540×960, 48 muestras): ≈ 95 s cada una.
- Arreglado: la muestra del solucionador ya no lee grupos que no son huesos (`piel_visible`): se puede posar con la ropa puesta.

## Render repartido de E y G (`render_rango.sh`) — LISTO
- `./render_rango.sh E|G A B` → `chunks/eg_A_B.mp4` (1080×1920, 30 fps, crf 14). Fotogramas en `frames/eg_<plano>/NNNN.png`
  (fuera de git); salta los ya hechos y escribe cada uno con un nombre temporal hasta acabarlo, así se puede relanzar tras un reinicio.
  E: 374–496, G: 581–681. Ajustes por defecto: 100 % y 64 muestras + OIDN (como alm-dormitorio); `PCT=25 SPP=16` para probar.
- En una máquina limpia: instala bpy 5.3.1 en /opt/bpy y ffmpeg si faltan; baja `alm-dormitorio` a /tmp/alm-dormitorio y,
  si existe, `alm-espuma` a /tmp/alm-espuma. La primera vez baja los assets de Poly Haven y de MakeHuman (≈ 2 min más).
- `hundir_bajo(E, f, apoyo)` se carga de `alm-espuma/.../espuma/hundir.py` si existe; si no, la almohada no se hunde y no falla.
- Probado en un clon limpio de la rama: `PCT=25 SPP=16 ./render_rango.sh G 656 656` → vídeo de 1080×1920 a 30 fps; relanzado, «faltan 0».

## Almohada definitiva (forma_ajustada.json, de claude/stoic-newton-ja94mt cf57684) — LISTO
- `../forma_ajustada.json` subido a esta rama. `escena.forma_almohada()` y `planos_eg.almohada_cliente()` la usan si está
  (si no, la provisional). Apoyo rehecho con ella: `apoyo.npz` (`poses.Apoyo()` lo prefiere a `apoyo_provisional.npz`).
- Con la forma definitiva (contorno ≈ 11,5 cm, hueco ≈ 6,5 cm hacia y local +0,06): boca arriba la cabeza va ≈ 6 cm más hacia
  el cabecero, cuello en 15° de flexión, cabeza hundida 0,9 cm y contorno comprimido ≈ 3,3 cm bajo el cuello (lo hunde la
  espuma). De lado: inclinación 13,5°, cabeza 1,3 cm en el ala. Cámaras de E desplazadas 6 cm.
- Revisado: `muestras/planos/plano_E_406/446.jpg`, `plano_G_595/656.jpg`.

## Marcas 2D, planos D y J y render rápido — LISTO
- `marcas_E.json`, `marcas_G.json` (`marcas.py`, sin render): {"puntos": {nombre: {fotograma: [x, y]}}} en píxeles de 1080×1920
  (origen arriba a la izquierda), solo fotogramas con el punto dentro del encuadre (no se comprueba si algo lo tapa: el hueco
  queda bajo la cabeza), y "mundo" con el punto 3D. E: «hueco» (13,40–14,80 s; visible 402–444), «contorno» (14,70–16,50;
  visible desde 441, cuando la cámara llega a la vista lateral). G: «ala» (21,50–22,70; 645–681). Puntos de la forma definitiva:
  hueco (0, 0,732, 0,586), contorno (0, 0,616, 0,661), ala (0,224, 0,644, 0,654).
- `planos_dj.py`: D (272–373), mañana con sol de la ventana (luz del plano C), la almohada sola; órbita lenta y a «mariposa»
  (11,52) sube a cenital (la mariposa entera, centrada, franja y 380–560 libre). J (985–1094), noche, duerme boca arriba con
  la cabeza en el hueco, ojos cerrados y respiración; la cámara se aleja y sube. En el final de J el tercio de arriba es
  cabecero en penumbra, pero la lámpara de la mesilla asoma en y ≈ 160–530 px (si molesta, oscurecer en el montaje o apagarla).
- `render_rango.sh E|G|D|J A B` → `chunks/eg_A_B.mp4` o `chunks/dj_A_B.mp4`. Por defecto 32 muestras + OIDN (limpio a 540×960)
  y `use_persistent_data`. Muestras: `muestras/planos/plano_D_280/346/365.jpg`, `plano_J_990/1040/1090.jpg` (≈ 45–65 s cada una a 540×960).

## Hundimiento de la espuma propio (sin alm-espuma) — LISTO
- `planos_eg.hundir_propio(E, f)` (se usa si no hay `alm-espuma/.../hundir.py`; también en J): en cada fotograma baja los
  vértices de la almohada bajo la cabeza y el cuello lo que entran (+2 mm para no tocar la piel), con caída gaussiana
  (σ = 2,2 cm, ≈ 5 cm de ancho, sin bordes) y la base quieta. En E la espuma cede en 0,4 s desde que la cabeza la toca
  (`E['t_contacto']`, buscado en los fotogramas del plano al montar: sin estado, el render por rangos da lo mismo).
- Medido: E boca arriba hunde hasta ≈ 4,6 cm bajo el cuello en el contorno; G de lado ≈ 1,7 cm en el ala.
- Arreglado: en `girar` la persona quedaba 2,7 cm por encima del ala al final (el brazo de abajo la levantaba).
- Muestras: `muestras/planos/plano_E_410.jpg` (cabeza en el hueco), `plano_E_446.jpg` (contorno hundido bajo la nuca),
  `plano_G_656.jpg` (cabeza en el ala).

## Ronda del 19-12 — LISTO (commit final f3e6c76)
- **D en cenital** (solo fotogramas ≥ 338; lo que depende de `s_up`, que empieza a 11,27 s): la almohada ocupa ≈ 75–79 % del
  ancho, cenital de verdad y centrada; al subir la cámara se aparta un poco para que no se corte por los lados. Muestras
  `muestras/planos/plano_D_345/365/373.jpg`. Render: `./render_rango.sh D 338 373`.
- **E con el corte lateral** desde «contorno» (14,72 s; el 441 = 14,70 s aún sin corte, sigue a 440 sin salto de cámara ni de
  pose): la anatomía de alm-anatomia (`anatomia.py` de 755cf1c, como su `corte_lateral()` de planos_f.py) pero del lado de
  nuestra cámara (+X, el izquierdo de la persona: `revelar('lado_i')` + `vista_lateral('i')`); la piel del cuello translúcida
  en 0,6 s y la almohada cortada por su plano medio (caja booleana de +X a x = 0, la cara del corte de espuma), con el
  contorno bajo la nuca. Antes de «contorno» todo eso está oculto y el booleano apagado. La cámara no cambia: `marcas_E.json`
  sigue valiendo. Muestras `plano_E_446/470/496.jpg`. Render: `./render_rango.sh E 441 496` (baja alm-anatomia 755cf1c a
  /tmp/alm-anatomia con sus mallas).
- El render de E lanzado el 19-12 a las 00:16 se cortó (la máquina se reinició) sin ningún fotograma: no hay trozo que subir.
- **Render hecho aquí:** E 441–468 con el código nuevo (corte lateral), ≈ 3,6 min por fotograma a 1080×1920 y 32 muestras →
  `chunks/eg_441_468.mp4` (28 fotogramas, 1080×1920, 30 fps, crf 14) en la rama **render-alm-persona** (ba83819).
  Falta E 469–496: `./render_rango.sh E 469 496`.
