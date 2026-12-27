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

## Episodio 002 en adelante: más rápido y con varias máquinas
`hacer_ep002.sh` va por pasos (para otro episodio, copiarlo y cambiar el número):
1. `bash hacer_ep002.sh voz AUDIO.mp3` → reconoce la voz (entiende cifras y nombres raros y dice en qué se aparta del guion), quita parones y recoloca todo. Commit y push.
2. Una máquina ayudante por toma: `bash projects/pesqueros/maquina.sh 002 COMMIT render-pes2-TOMA TOMA` (≈ 1–2 min cada una). Las tomas con nombres de seguidores **solo se dibujan aquí** (la lista es privada: `--nombres archivo.json`, fuera del repositorio).
3. `bash hacer_ep002.sh aqui TRABAJO NOMBRES.json` (tomas con nombres + música + efectos) y 4. `bash hacer_ep002.sh final TRABAJO` (recoge con `junta.sh`, rótulos y vídeo; los trozos salen ya con la calidad de entrega).
- **Tiempos reales del 002** (27-12): voz 15 s · 14 máquinas, todas acabadas a los 4 min de abrirlas · tomas con nombres, música y mezcla aquí, 5,5 min (es lo más lento: lanzarlo a la vez que las máquinas) · recoger las tomas, 2 min · montaje, 2 min 40 s. Hacen falta ≈ 2 GB libres de disco.
- **Al recoger**, `junta.sh` rechaza las tomas dibujadas con otra versión de la voz o de las escenas. `comprueba_voz.py VIDEO MODELO 002` dice si se entiende cada palabra con la música puesta (99 %).
- **Sin voz todavía**: `voz/estima.py` da tiempos provisionales a partir del guion y se puede hacer todo menos el dibujo final. Pasada entera a 360×640 y un fotograma de cada tres: ≈ 2,5 min; sirve para ver el ritmo, los rótulos y los pasos.
- **Un solo reloj**: `web/ep002_plan.js` (palabras clave) + `web/ep002_ritmo.js` (cada golpe) → los usan la escena, los rótulos y, por `web/ep002_golpes.mjs`, la música y los efectos. Nada se coloca a mano.
- `web/comun2d.js`: letras, píldoras, muñecos, corazones, olas y subtítulos sacados del 001 para cualquier episodio. `sonido/partitura.py`: filas de notas, redobles y golpes de orquesta.
- La mancha blanca que salía en el agua en el centro del mundo era el campo de costa sin poner (`uCampo` tapaba el cuadro de 0 a 1 m): arreglado en `motor.js`.
- Antes de lanzar el dibujo definitivo, **un fotograma a tamaño completo de cada toma con sus rótulos** (`rueda.mjs … --lista f` y `monta.mjs … --lista`): ahí se vio que cada número tenía que ir con su flecha sobre su barco y que el cartel del final tapaba uno.
- Barcos de la comunidad: `web/siete.js` (nombre, clase, colores, región), dibujo en `barcos2.js`; las cifras oficiales, en `registro/oficial.js` (con su prueba).

## Piezas que se reutilizan
- Mundo: `mundo.js` (islas, seis regiones, flota), `barcos.js` (10 tipos), `piezas.js`, `episodio.js` (`REPARTO`: Nora, Bocata, doña Cuentas…; se arman por partes con `f(g, 'C')` cuerpo y `f(g, 'H')` cabeza).
- Marcas de color por copia (`f`): 0 normal · .25 persona que se mueve · 1 siempre en color · 2 silueta por ocupar (dorada, a trazos) · 3 barco que se pinta a lo largo (`U.uPinta`).
- 2D: `rot` (letras), `pildora` (contadores), `ola`, `nubes`, `abreCorazon`, `pergamino`, `comentario`, `region`, `SUB` (subtítulos con *clave*, | línea, ^ grande).
- Registro: `registro/motor.js` (16 pruebas en `prueba.mjs`). **Ninguna cifra de barcos se escribe a mano: sale de ahí.** Cuaderno privado con mapa, barcos, registro, episodios y textos: `cuaderno/` (enlace en MEMORIA.md).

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
