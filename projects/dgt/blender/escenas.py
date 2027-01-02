"""Cada escena vive en su archivo y solo se carga la que se pide; el reloj de la voz se aplica aquí."""
import importlib; from comun import *; from plan import FPS, TOMAS, reloj
ARCH = dict(prensa='prensa', canon='canon', ciudad='ciudad', puertas='puertas', cerradura='cerradura', chat='chat', archivo='archivo', coches='coches', ip='ip', calle='calle', movil='movil')
def escena(k): monta, pon = importlib.import_module(ARCH[k]).ESC[k]; return monta, (lambda O, t: pon(O, reloj(k, t)))
