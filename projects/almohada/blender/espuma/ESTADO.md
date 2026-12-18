# Espuma y tejido (máquina «Almohada · espuma», rama alm-espuma) — planos H e I

## Estado (en marcha)
- **Plano H · `espuma.py`**: hecho en primera versión. Muestras en `muestras/H_*.jpg`.
  - `corte(t)`: la almohada entera (t=0); la mitad izquierda (x<0) se separa y sale por la izquierda; la cámara se acerca
    a la mitad que queda con la cara del corte de frente (encuadre automático: la almohada siempre entera en el cuadro).
  - Corte por el plano de simetría x = 0 (`CORTE_X=…` para otro). Funda fina de 2,5 mm (la de almohada2.py cortada, con
    grosor y canto de tela) y dentro el núcleo de espuma viscoelástica crema (0,80, 0,775, 0,715) con **poros de verdad**:
    celdas de Voronoi 3D cortadas por el plano (copas con paredes finas, ventanas hondas a la celda de detrás, dos escalas),
    desplazamiento real con subdivisión adaptativa (aguanta la macro).
  - `macro(t)`: la cámara a 2–4 cm de la cara del corte (≈ 1 s), todo enfocado.
  - `apretar(t)`: empujón de cámara al plano corto (0–0,45) mientras la mano baja; la mano aprieta ≈ 2,8 cm (`PROF`).
    Deformación procedural: campo con la forma de la mano (lo que se mete bajo la superficie, redondeado + cubeta ancha),
    entero arriba y cero en la base; funda, ribete y cara del corte se hunden juntos y los poros se aplastan con ella
    (los poros van pegados a la posición sin deformar).
  - `recuperar(t)`: la mano se retira deprisa (0–0,25) y la huella se queda y se borra despacio (hasta t=1; con H de
    27,64 − 26,44 ≈ 1,2 s, o lo que dure el tramo).
  - Mano: `mano.obtener_mano()` usa `mano_derecha()` de `../persona/persona.py` cuando exista; mientras, una provisional
    sacada del cuerpo de MakeHuman (`mh_blender.py` de alm-persona): palma plana, dedos juntos, pulgar pegado, muñeca
    doblada 35° (el antebrazo sale por arriba del cuadro). Su piel es provisional.
- **Plano I · `tejido.py`**: en marcha (macro del acolchado con pelusa y puntadas de hilo, malla spacer de dos capas).

## Uso
```
/opt/bpy/bin/python espuma.py [--forma forma.json] muestras [corte0 corte05 corte1 macro apretar05 apretar1 recuperar02 recuperar05 recuperar1]
/opt/bpy/bin/python espuma.py --forma ../forma_ajustada.json frame apretar 0.6 salida.jpg
/opt/bpy/bin/python espuma.py --forma F anim recuperar 0 1 36 carpeta/
```
`W`, `H`, `SPP` (por defecto 540×960, 32). La forma se lee SIEMPRE del JSON que se pase (o `FORMA=`); cambiar a
`forma_ajustada.json` no necesita tocar nada más.

## Tiempos (540×960, 32 muestras, 4 núcleos)
- Construir la escena: ≈ 50 s (almohada2 ≈ 25 s + corte y mano).
- corte / apretar / recuperar: 12–23 s por fotograma. macro: ≈ 80 s (desplazamiento fino).
- 1080×1920: pendiente de medir (estimado ×4).

## Lo que falta
- Plano I entero; tiempos a 1080×1920; cambiar a la mano de la persona cuando suba.
