# Fuentes — «DÍA 5/7 · Ranking ELO» (anuncio de Adrián Luna, fila «VIERNES 4», vídeo 1)

- **Lo que hace el ranking ELO de BOMBERADOS** (un número con tu nivel frente a toda España; partidas 1 contra 1 con otros
  opositores; ganar a uno con más puntos suma más y perder resta; ranking de tu provincia y nacional; retar a quien quieras):
  texto de Adrián en Notion (fila «VIERNES 4», vídeo 1). El vídeo no añade ninguna función que no esté en ese texto.
- **«Pruébala gratis 5 días»** (línea 10): está en la toma de Javi (12 dic 09:47) pero no en el texto de Adrián ni en la web:
  la tiene que CONFIRMAR Adrián (ver DESCRIPCION.txt). Si no existe, se corta la frase y la píldora de la placa (cue `prueba`).
- **Las cifras de ELO de la escena son de EJEMPLO** (no hay grabaciones del ranking de la app), calculadas con la fórmula Elo
  clásica con K = 32: puntuación esperada E = 1 / (1 + 10^((R_rival − R_tú) / 400)) y cambio ΔR = K · (S − E), con S = 1 si
  ganas y 0 si pierdes (redondeado al entero):

  | partida | tú | rival | resultado | E | ΔR | queda |
  |---|---|---|---|---|---|---|
  | 1 (en el móvil) | 1.200 | 1.450 | gana | 0,1917 | +25,87 → **+26** | **1.226** |
  | 2 (en el móvil) | 1.226 | 1.050 | pierde | 0,7336 | −23,48 → **−23** | **1.203** |
  | 3 (marcador) | 1.203 | 1.203 | gana | 0,5000 | +16,00 → **+16** | 1.219 |
  | 4 (marcador) | 1.219 | 1.420 | pierde | 0,2392 | −7,65 → **−8** | 1.211 |
  | 5 (marcador) | 1.211 | 1.430 | gana | 0,2209 | +24,93 → **+25** | **1.236** |

  Es la idea que cuenta el guion: ganar a uno con más puntos suma mucho (+26) y perder con uno con menos resta mucho (−23).
  La K y la puntuación de salida de la app no están confirmadas: si llegan las reales, se cambian en `web/elo_real.js`
  (P1, R1, P2, R2, P3, PF y showNum) y en `sfx_track.py` (los mismos números: el sonido de cada tablilla).
- **Puestos y puntuaciones de los rankings** (7.º de tu provincia, 312.º nacional, las filas de alrededor, «RETADO»): inventados
  para la escena; los nombres de los demás van tapados con barras grises (no hay nombres ni fotos de nadie).
- **Las pantallas del móvil** (Ranking ELO, Partida ELO 1 contra 1, ranking de tu provincia y nacional, RETAR): RECREACIONES con
  el estilo de la app (tarjetas oscuras, naranja de la marca). No son capturas de la app.
- **El mapa de España** está dibujado en la escena (contornos aproximados de `projects/bomberados_app_callejeros/`, sin nombres de
  sitios; Canarias en su recuadro). Las chinchetas no son jugadores reales: solo reparten opositores por toda España.
- **El podio de tu provincia** (el 1.º tapado con «?») y el comentario «Mi provincia es…»: de ejemplo (no se nombra ninguna provincia).
- **Efectos de sonido** (`assets/sfx/`): copiados de `projects/bomberados_app_retos/assets/sfx/` (mismo origen que allí); los clics
  de las tablillas, los «tin» de los hilos y las campanitas de la prueba gratis están sintetizados en `sfx_track.py`.
- Sin marcas de fuera ni fotos de personas: la mesa, el marcador, el móvil y el podio están modelados en la propia escena.
