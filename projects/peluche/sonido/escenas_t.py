"""Instantes que salen de las escenas 3D (caen los papeles, se encienden las ventanas); los escribe tiempos.py."""
import json, os; D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../datos/instantes.json'))); PAPELES, VENTANAS = D['papeles'], D['ventanas']
