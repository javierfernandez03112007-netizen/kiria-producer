"""Todas las escenas: ESC[nombre] = (monta, pon)."""
import importlib
from plan import *
from plato import *
ESC = {}
for m in ('escena_movil', 'escena_chip', 'escena_cubos', 'escena_balanza', 'escena_centro'):
    try: ESC.update(importlib.import_module(m).ESC)
    except ModuleNotFoundError as e:
        if m not in str(e): raise
