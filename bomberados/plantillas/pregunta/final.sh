#!/bin/bash
# Todas las comprobaciones del mp4 terminado, a la vez (≈ 12 s): tamaño, fotogramas, volumen, pico, que se decodifique entero y que no haya huecos de audio.
#   bomberados/plantillas/pregunta/final.sh bomberados_<nombre>
cd "$(dirname "$0")/../../.."; P=projects/$1; M=$P/out/$1.mp4; O=$(mktemp -d)
( ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=width,height,r_frame_rate,nb_read_packets,pix_fmt,codec_name -of csv=p=0 $M; ffprobe -v error -show_entries format=duration,size,bit_rate -of csv=p=0 $M ) > $O/1.txt 2>&1 &
( ffmpeg -hide_banner -nostats -i $M -vn -af ebur128=peak=true -f null - 2>&1 | tail -n 14 ) > $O/2.txt 2>&1 &
( timeout 100 ffmpeg -v error -i $M -f null - ; echo "decodifica: $?" ) > $O/3.txt 2>&1 &
( ffprobe -v error -select_streams a:0 -show_entries packet=pts_time -of csv=p=0 $M | python3 -c "import sys; t=[float(x.strip().strip(',')) for x in sys.stdin if x.strip().strip(',')]; d=[(round((b-a)*1000,1),round(a,2)) for a,b in zip(t,t[1:])]; print('hueco de audio mayor', max(d), 'ms; paquetes', len(t))" ) > $O/4.txt 2>&1 &
wait; cat $O/1.txt $O/2.txt $O/3.txt $O/4.txt; rm -r "$O"
