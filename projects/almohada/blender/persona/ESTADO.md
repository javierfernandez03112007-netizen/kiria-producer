# Persona (máquina «Almohada · persona», rama alm-persona)

## Listo
- `mh_blender.py`: `arm, cuerpo = mh_blender.importar('hombre')` → armature (74 huesos, nombres de MakeHuman, iguales que el
  kit) + malla (13.380 vértices en cuadriláteros, UV, todos los pesos normalizados, modificador Armature). 1,79 m, pies en
  z = 0, mira a −Y, brazos en A. Atributo `mh_idx` = índice en el base.obj. `mh_blender.ayudantes(cuerpo, arm)`: ojos y pestañas.
  Caché: `bomberados/plantillas/realismo/fetch_assets.py` + `bake_mh.py` (o la baja sola si falta).

## En marcha
- `persona.py` (piel, pelo, cara, ropa, poses), `mano_derecha()`, muestras.
