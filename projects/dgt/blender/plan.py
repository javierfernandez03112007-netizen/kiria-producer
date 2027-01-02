"""Reloj del vídeo de la DGT (segundos de vídeo). De aquí salen el movimiento, los sonidos y los subtítulos.
Provisional hasta que llegue la voz de Javi: el primer golpe cae justo al empezar «Veintiún años»."""
FPS = 30
GOLPE = .10                                                   # la prensa toca la chapa
DUR = 57.; TOTAL = round(DUR * FPS)
T_DGT, T_ENJ, T_ROMPE, T_OSC, T_AGUJ = 3.25, 4.30, 4.92, 5.75, 8.70          # se escribe DGT · entra el enjambre · revienta el muro · a oscuras · por el agujero del tornillo
TOMAS = dict(prensa=(0., 2.10), canon=(2.10, 8.95))
