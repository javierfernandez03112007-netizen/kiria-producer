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
  - `cuello_doblado_alta`: almohada genérica de 16 cm (`poses.AlmohadaGenerica(alto=0.16)`, origen (0, 0,79, 0,54)): cuello flexionado.
  - `cuello_hundido`: genérica blanda (`AlmohadaGenerica(alto=0.13, hundido=0.085)`): la cabeza se hunde, cuello en extensión.
  - `incorporarse_nuca` (t 0→1): se sienta (el tronco sube ≈ 98°, las piernas quietas en la cama) y desde t ≈ 0,45 se lleva la
    mano derecha a la nuca (IK con el codo hacia fuera).
  El solucionador mide el apoyo con un mapa de alturas de la almohada: por defecto `apoyo_provisional.npz` (la provisional);
  con la definitiva: `poses.guardar_apoyo(objeto_almohada)` una vez, o `posar(..., apoyo=poses.Apoyo(objeto))`.
  `posar()` devuelve lo resuelto (ángulo del cuello, error).
- Muestras: `/opt/bpy/bin/python muestras.py boca_arriba,cara,de_lado,mano,girar,cuello_doblado_alta,cuello_hundido,incorporarse_nuca --tela`
  (colchón simple de `escena.py` y la almohada provisional; luz suave de dormitorio).

## Tiempos (CPU, 4 hilos)
- Construir la persona: ≈ 15 s. Resolver una pose: < 1 s. Asentar la ropa (tela): ≈ 35 s por pose.
- Render 540×960, 40 muestras + OIDN: ≈ 15–25 s plano medio del cuerpo; ≈ 50 s el primer plano de la cara (pelo).
- 1080×1920: ver abajo (medido).

## Lo que falta / límites
- La almohada no se deforma con la cabeza (la cabeza entra ≈ 1,2 cm en la malla, el cuello ≈ 2 cm): lo hace la sesión
  principal / «espuma» (las penetraciones salen en lo que devuelve `posar`).
- La tela simulada solo en poses quietas; en `girar` e `incorporarse_nuca` la ropa sigue al esqueleto (sin simulación).
- Cara de MakeHuman: a media distancia aguanta; en primerísimo plano sigue algo lisa (sin arrugas finas de expresión).
