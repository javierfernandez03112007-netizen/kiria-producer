#!/bin/bash
# bash cuaderno/arma.sh: junta el cuaderno (página, motor del registro, dibujante 3D e imágenes) en out/cuaderno, listo para publicar
set -e; cd "$(dirname "$0")/.."; S=out/cuaderno; rm -rf $S; mkdir -p $S/{cuaderno,registro,web/fuentes,marca,img}
cp cuaderno/index.html $S/; cp cuaderno/{app,contenido,palabras}.js cuaderno/estilo.css $S/cuaderno/; cp registro/motor.js $S/registro/; cp web/{marca,cromo,silueta,parte,motor,arte,barcos,piezas,mundo,escenas,episodio,numeros}.js web/dibuja.html $S/web/; cp web/fuentes/*.woff2 $S/web/fuentes/; cp ../carretera/web/node_modules/three/build/three.module.min.js $S/
[ -f out/1_identidad/letrero.png ] || node web/pagina.mjs web/lamina.html out/1_identidad/letrero.png 1600 660 --claro 1 --datos '{"l":"letrero"}'
cp out/1_identidad/logo_animado.mp4 $S/img/; for k in portada_de_la_serie foto_de_perfil logo_transparente presentacion_4x5 presentacion_16x9 portada_episodio_001 personajes colores_y_letras; do cp out/1_identidad/$k.png $S/img/marca_$k.png; done; i=1; for f in out/1_identidad/destacados/*.png; do cp "$f" $S/img/destacado_$i.png; i=$((i+1)); done; cp out/2_mapa/mapa_gigante.jpg out/2_mapa/mapa_movil.jpg $S/img/
/opt/vis/bin/python - <<'PY'
from PIL import Image; import glob, subprocess, concurrent.futures as cf
S='out/cuaderno/img/'; I=lambda f: Image.open(f)
def g(f, sal, w=None, q=82, caja=None, fondo=None):
    i=I(f); i=i.crop(caja) if caja else i
    if fondo and i.mode=='RGBA': b=Image.new('RGB',i.size,fondo); b.paste(i,mask=i.split()[3]); i=b
    if w and w<i.width: i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    i=i if (i.mode=='RGBA' and sal.endswith('webp')) else i.convert('RGB'); i.save(S+sal,quality=q,**({'method':5} if sal.endswith('webp') else {'optimize':True,'subsampling':0}))
B='out/5_episodio_001/base/'; T=[(B+'cartel_ancho.png','cabecera.webp',1600,80),('out/1_identidad/letrero.png','logo.webp',1200,88),('out/2_mapa/mapa_movil.jpg','mapa.webp',900,80),('out/2_mapa/mapa_gigante.jpg','mapa_grande.webp',2160,78),(B+'09_puerto_vacio.png','parte.webp',1080,84),('marca/barco.png','../marca/barco.webp',760,88)]
T+=[(f'out/4_barcos/limpios/{i}.png',f'barco_{i}.webp',1080,88) for i in range(1,11)]
for i,k in enumerate(['central','norte','paraiso','tormentas','industrial','desconocido'],1):
    f=glob.glob(f'out/3_regiones/{i}_*.png')[0]; T+=[(f,f'region_{k}.webp',400,80),(f,f'region_{k}.jpg',None,92)]
for k in ['01_la_gota','02_se_pinta_el_puerto','03_seis_mares','09_puerto_vacio','10_la_primera_sin_pintar','11_el_faro','12_la_niebla']: T+=[(B+k+'.png',f'escena_{k}.webp',400,80),(B+k+'.png',f'escena_{k}.jpg',None,92)]
for k,c in dict(nora='#7CEBE0',telmo='#FFD98A',remache='#FFB45E',cuentas='#A9E5B4',bocata='#8FD6FF').items(): T+=[(f'marca/reparto/{k}.png',f'{k}.webp',720,86)]; T+=[(f'marca/reparto/{k}.png',f'escena_{k}.webp',400,80,None,c),(f'marca/reparto/{k}.png',f'escena_{k}.jpg',None,92,None,c)] if k in ('nora','cuentas') else []
T+=[(B+'12_la_niebla.png','niebla.webp',720,84,(0,240,1080,1240))]
for k in ['portada_de_la_serie','foto_de_perfil','logo_transparente','presentacion_4x5','presentacion_16x9','portada_episodio_001','personajes','colores_y_letras']: T+=[(f'out/1_identidad/{k}.png',f'marca_{k}.webp',480,82)]
with cf.ProcessPoolExecutor(4) as e: list(e.map(g,*zip(*[(t+(None,)*6)[:6] for t in T]))) if False else [f.result() for f in [e.submit(g,*t) for t in T]]
PY
ffmpeg -v error -y -ss 3 -i out/1_identidad/logo_animado.mp4 -frames:v 1 -vf scale=720:-1 $S/img/logo_animado.webp; find $S -type f | wc -l; du -sh $S | cut -f1; find $S -size +5M -exec ls -la {} \; | awk '{print $5,$9}'
