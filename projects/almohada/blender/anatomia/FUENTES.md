# Fuentes y licencias · anatomía del cuello

## Mallas anatómicas: BodyParts3D
- **BodyParts3D**, © 2008 Life Science Integrated Database Center (DBCLS), licencia **Creative Commons Reconocimiento-CompartirIgual
  2.1 Japón (CC BY-SA 2.1 JP)**: permite el uso comercial con atribución. Original: http://lifesciencedb.jp/bp3d/ ·
  licencia: https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en
- Crédito que pide la licencia (ponerlo en la descripción o los créditos del anuncio):
  **«BodyParts3D, © 2008 Life Science Integrated Database Center, licensed under CC Attribution-Share Alike 2.1 Japan»**.
- Copia usada (STL en milímetros, sin cambios): https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
  (`assets/BodyParts3D_data/stl/FMA*.stl`), bajada por `fetch_bp3d.py` a `cache/bp3d/` (fuera de git).
- Piezas (identificador FMA en `fetch_bp3d.py`): occipital, parietales, temporales, frontal, esfenoides (+ cara solo sin piel:
  maxilares, cigomáticos, nasales, etmoides, vómer, palatinos, lagrimales, mandíbula), hioides, C1–C7, T1–T3, discos C2/C3 … T3/T4,
  clavículas, escápulas; músculos: trapecio (porciones descendente y transversa), esplenio de la cabeza, semiespinoso de la
  cabeza, elevador de la escápula, esternocleidomastoideo, escalenos anterior, medio y posterior, largo de la cabeza, largo del
  cuello (tres porciones); tráquea, cartílago tiroides y esófago.
- **Adaptación** (CompartirIgual se aplica a las mallas adaptadas): escala 1,08 y traslación al cuerpo MakeHuman «hombre»,
  giro de 3° del tórax respecto al cráneo, compresión de lo que está delante de los cuerpos vertebrales en la base del cuello
  y ajuste suave bajo la piel (`anatomia.py`: `WARP`, `_conformar`); cráneo un 4,5 % más pequeño. No se ha cambiado la forma
  de las vértebras de C1 a C7.

## Cuerpo y esqueleto: MakeHuman
- Malla base, esqueleto y pesos de MakeHuman (CC0), horneados por el kit `bomberados/plantillas/realismo/bake_mh.py`
  (cuerpo «hombre»). Ver `bomberados/plantillas/realismo/README.md`.

## Referencias anatómicas (para el reparto del movimiento y las fibras)
- Reparto de la flexión entre las articulaciones cervicales (más en C4–C6 y en C0/C1): valores típicos de los manuales de
  biomecánica (White y Panjabi, *Clinical Biomechanics of the Spine*, 2.ª ed., 1990, tabla de rangos por segmento). Es un
  reparto aproximado para que la imagen sea correcta, no un dato que se cite en el vídeo.
- Dirección de las fibras: trapecio y esplenio en abanico hacia su inserción (acromion/clavícula y apófisis mastoides);
  esternocleidomastoideo, elevador, semiespinoso, escalenos y largos a lo largo de su eje (Gray's Anatomy, 41.ª ed., cuello).

## Honestidad (anuncio)
- Las imágenes enseñan la postura (cuello doblado / hundido / en línea) y los músculos; no dicen ni sugieren que la almohada
  cure dolores, vértigos ni nada médico. Los músculos «tensos» son un recurso visual del plano, no un diagnóstico.
