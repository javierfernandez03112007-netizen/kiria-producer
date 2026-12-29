"""Fotogramas sueltos en grande para mirar el detalle.  /opt/bpy/bin/python grande.py SALIDA_DIR t1,t2,… [w h m]"""
import sys; sys.argv = [sys.argv[0], sys.argv[1], sys.argv[2], *(sys.argv[3:6] or ('540', '960', '8'))]; exec(open('tira.py').read())
