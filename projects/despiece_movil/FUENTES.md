# Fuentes · La pieza más cara (28-12-2026)

La red del entorno no abre estas páginas enteras: las cifras salen de los extractos del buscador de la propia página y se han cruzado con otra fuente.

| Lo que dice el guion | Dato | Fuente |
|---|---|---|
| «costs more than all the others put together», «more than half», «a year ago… a fifth» | En un móvil de gama baja, la memoria (RAM + almacenamiento) es el **54 %** del coste de los componentes en el 3.er trimestre de 2026; un año antes, el **20 %**. 54 > 46 → más que todo lo demás junto | Counterpoint: counterpointresearch.com/en/reports/memory-price-crisis-great-threat-to-affordability · DIGITIMES 16-11-2026 · Seoul Economic Daily 12-11-2026 |
| «a cheap phone» | En los de más de 600 $ es ≈ 43 % (estimación): ahí NO supera a todo lo demás. Por eso el guion dice «cheap» | custerconsulting.com (cita a Counterpoint, 3T 2026) |
| «one piece», «the size of a fingernail» | Muchos móviles llevan la RAM y el almacenamiento en un solo encapsulado (eMCP / uMCP); el de Samsung mide 11,5 × 13 mm | news.samsung.com/us (LPDDR5 uMCP) · kingston.com/en/embedded/emcp |
| «billions of tiny buckets… full or empty» | RAM: cada celda es un transistor y un condensador, cargado o descargado; cada chip tiene miles de millones. Flash: cada celda guarda electrones atrapados. Simplificación: las flash modernas distinguen varios niveles por celda | en.wikipedia.org/wiki/Dynamic_random-access_memory · ibm.com/think/topics/nand-flash |
| «AI is swallowing it» | Cerca de la mitad de la producción disponible de DRAM y NAND está ya comprometida en contratos de varios años y pedidos ligados a la IA | IDC, en digitaltoday.co.kr/en/view/137133 |
| «as much memory as six thousand phones» | Un armario NVIDIA Vera Rubin NVL72 lleva hasta **54 TB** de LPDDR5X (el tipo de memoria de los móviles). 54.000 GB ÷ 8 GB de RAM por móvil = **6.750** (cuenta propia). Sin contar sus 20,7 TB de HBM4 | nvidia.com/en-us/data-center/vera-rubin-nvl72 · ficha de Supermicro |
| «no relief until late 2028» | IDC espera alivio en la segunda mitad de 2028; el precio medio de un móvil sube otro 16,5 % en 2027 (682 $) | idc.com/resource-center/blog/smartphones-and-pcs-forecast-to-drop-by-double-digits-in-2027 · theregister.com 3-12-2026 |
| «give yours a new battery» | Cambiarla cuesta una fracción de un móvil nuevo y puede alargarle la vida uno o dos años; compensa si aún va a tener actualizaciones | which.co.uk (cuándo cambiar la batería) · t-mobile.com/dialed-in (reparar o cambiar) |

A propósito, el guion no dice: que la IA se quede con «toda» la memoria, el famoso «70 % de todos los chips de memoria» (es de la memoria de gama alta), marcas ni precios.

## Cómo se rehace
1. `texturas.py` (placa, grabados, baterías, pantallas), `fotos.py` (las 16 fotos ya están en `assets/fotos/`), `dibujo.py` (el panda en puntos, sale de la portada de «El peluche») y `texturas_centro.py` → `out/tex/`.
2. `cola.py` dibuja con Blender los fotogramas de `out/pel/cola.txt` (uno de cada cuatro) y `piloto.py` pide los que hagan falta y monta (`compose_despiece.py --pel`). `blender/ancha.py` saca de la última imagen de los cubos la pantalla del móvil de la balanza.
3. `sonido/musica.py` → `out/musica.wav`; `sonido/sonido.py` → `out/sonido.wav`; `sonido/comprueba_voz.py` mide si se entiende la voz.
4. `blender/portada3d.py` y `portada.py` → portada y miniatura. `comprobar.py` antes de entregar.
