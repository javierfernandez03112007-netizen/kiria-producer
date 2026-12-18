# Ajuste de la almohada a la foto del cliente

Scripts para copiar la forma de la almohada de la foto del cliente (la foto **no** se guarda aquí: va en `assets/ref/`, que está en `.gitignore`;
tampoco se guardan los derivados de la foto: foto limpia, máscaras, profundidad, segmentación).

Orden (en una carpeta de trabajo con la foto):
1. `borrar_etiquetas.py` — borra las etiquetas, líneas y puntos con LaMa (ONNX, Hugging Face `Carve/LaMa-ONNX`) → foto limpia.
2. `profundidad.py` — profundidad relativa con Depth Anything V2 Large (ONNX, `onnx-community/depth-anything-v2-large`).
3. `seg2.py`, `textura.py`, `seg4.py` — silueta y separación tela/malla (clasificador por textura con zonas marcadas a mano).
4. `cam_simetria.py` — cámara de la foto: la nube 3D (profundidad → 3D) reflejada en x = 0 tiene que encajar consigo misma; base en el suelo; medidas 62 × 37 × 12 (`DMAX`, `HMAX`).
5. `init_nube.py` → `ajuste_nube.py` — forma inicial y ajuste directo del modelo (`modelo3.py` = `../blender/forma2.py`) a la nube 3D.
6. `ajuste_m4.py` — retoque en la imagen (silueta, costura, sombreado, profundidad) con CMA-ES; `relieve.py` — corrección fina del relieve (1 cm).
7. `ver4.py` — comprobación: bordes del modelo sobre la foto, render sombreado y profundidad foto/modelo.

El estado final (JSON) es el que lee `../blender/almohada2.py`.
