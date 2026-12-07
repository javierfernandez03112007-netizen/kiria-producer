"""Hornea el cuerpo del vídeo de la sentadilla: MakeHuman (CC0) atlético, 1,80 m, con el mismo esqueleto y pesos que el kit de realismo
(bomberados/plantillas/realismo/bake_mh.py). Salida: bomberados/plantillas/realismo/cache/mh_atleta.json (no va al repo; lo hace preparar.sh).
    python3 projects/sentadilla/bake_atleta.py"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, "..", "..", "bomberados", "plantillas", "realismo")
sys.path.insert(0, KIT)
import bake_mh  # noqa: E402

ATLETA = [("caucasian-male-young", 1.0),
          ("universal-male-young-maxmuscle-averageweight", 0.6), ("universal-male-young-maxmuscle-minweight", 0.4),
          ("buttocks-volume-incr", 0.25), ("l-upperleg-muscle-incr", 0.35), ("r-upperleg-muscle-incr", 0.35)]

if __name__ == "__main__":
    bake_mh.bake("atleta", ATLETA, 1.80)
