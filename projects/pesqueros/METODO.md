# Pesqueros al poder · cómo se hace un episodio

Encargo completo en `ENCARGO.md`. Estilo: **dibujo animado / videojuego de barcos, muy detallado, nunca realista ni infantil**, siempre el mismo mundo. Todo es propio: motor 3D con tinta y color plano
(three.js), letras, música y efectos. Episodio 001 hecho el 26-12-2026: 47,5 s, 1080×1920, 30 fps, −15 LUFS.

## Orden
1. **Guion** en un bloque → Javi manda el MP3 (voz Danny v4) → `voz/ajustar.py 001` (solo acorta silencios) → `voz/ep001_tiempos.json`, con el segundo de cada palabra. Todo cuelga de esos tiempos.
2. **`web/ep001_plan.js`**: las tomas, de qué fotograma a cuál. Se solapan unos 6 fotogramas donde hay un paso de un plano a otro.
3. **`web/ep001.js`**: una escena por toma. Un fotograma suelto: `node web/rueda.mjs 001 <carpeta> --tomas faro --lista 860`; a tamaño pequeño, `--w 270 --h 480 --ss 1`.
4. **`web/ep001_2d.js`**: mapa, rótulos, contadores, subtítulos (cada palabra salta al sonar) y pasos (ola, nubes, corazón, niebla). Vista previa en segundos: `node web/monta.mjs 001 <tomas> <carpeta> --mapa <carpeta> --e .25 --paso 10`.
5. **`sonido/ep001_musica.py`** (la partitura, con los cortes en el pulso y el tema de la serie) y **`sonido/ep001.py`** (efectos y mezcla con la voz).
6. **`bash hacer_ep001.sh <carpeta>`** lo hace entero: tomas ≈ 18 min con tres procesos y ≈ 5 min lo demás. Si solo cambian letras o sonido: `bash hacer_ep001.sh <carpeta> solo`.
7. **Comprobar**: `comprueba_saltos.py` (solo debe avisar en los relámpagos), `comprueba_voz.py` (todas las palabras se entienden) y hojas de fotogramas miradas una a una.

## Piezas que se reutilizan
- Mundo: `mundo.js` (islas, seis regiones, flota), `barcos.js` (10 tipos), `piezas.js`, `episodio.js` (`REPARTO`: Nora, Bocata, doña Cuentas…; se arman por partes con `f(g, 'C')` cuerpo y `f(g, 'H')` cabeza).
- Marcas de color por copia (`f`): 0 normal · .25 persona que se mueve · 1 siempre en color · 2 silueta por ocupar (dorada, a trazos) · 3 barco que se pinta a lo largo (`U.uPinta`).
- 2D: `rot` (letras), `pildora` (contadores), `ola`, `nubes`, `abreCorazon`, `pergamino`, `comentario`, `region`, `SUB` (subtítulos con *clave*, | línea, ^ grande).
- Registro: `registro/motor.js` (14 pruebas en `prueba.mjs`). **Ninguna cifra de barcos se escribe a mano: sale de ahí.** Cuaderno privado con mapa, barcos, registro, episodios y textos: `cuaderno/` (enlace en MEMORIA.md).

## Lo aprendido
- **Sombras que se quedaban**: three.js solo se salta un objeto si `visible === false`; con `undefined` lo dibuja. Hay que dar siempre un booleano (`!!`).
- **Música**: `fluidsynth` de cuatro en cuatro (cada uno carga el banco entero en memoria) y `VOCES=<carpeta>` guarda lo ya tocado: al retocar solo se repite la voz que cambia.
- **Mezcla**: la música baja 9 dB y los efectos 8 **palabra a palabra** (con los tiempos de la voz, no con su volumen: los finales de frase son flojos y se los comía). La voz se empareja (`nivela`). Resultado: 12 dB por encima de mediana y ninguna palabra por debajo de +2.
- **El golpe final va justo después de la última palabra**, no encima.
- El lienzo ignora un grosor de línea 0: sin contorno hay que no trazar.
- Las nubes de paso necesitan contorno y sombra en cada bola: si no, quedan unos fotogramas en blanco liso.
- **Como lo quiere Javi** (26-12): nada de ficheros para descargar mientras se trabaja; fotos del proceso en el chat y, al final, el vídeo.

## Ojo con las reglas
Un TikTok que se haga viral vacía el mar (100.000 likes = −2.000 barcos). El registro nunca baja de cero y la historia ya lo resuelve: la Niebla no hunde los barcos, se los lleva a otra ciudad del Océano Desconocido (se descubre en el episodio 5).
