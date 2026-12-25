"""Baja los modelos libres de la serie (Objaverse, licencia CC BY) a out/modelos/ (no van al repo: pesan mucho).
Uso: python3 blender/bajar_modelos.py    Los datos de cada modelo (autor y licencia) están en FUENTES.md."""
import os
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
SAL = os.path.join(AQUI, '..', 'out', 'modelos')
B = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'
M = {'coche': 'glbs/000-124/9462b07c10244fd4a28d86846dc9e3a9.glb'}
os.makedirs(SAL, exist_ok=True)
for n, p in M.items():
    f = os.path.join(SAL, n + '.glb')
    if not os.path.exists(f):
        subprocess.run(['curl', '-sSL', '--retry', '4', '-o', f, B + p], check=True)
    print(n, os.path.getsize(f) // 1024, 'KB')
