# /opt/vis/bin/python comprueba_saltos.py <video>: diferencia entre fotogramas vecinos; avisa de fotogramas sueltos (parpadeos) y de quietos
import cv2, numpy as np, sys
v=cv2.VideoCapture(sys.argv[1]); P=[]
while True:
    ok,f=v.read()
    if not ok: break
    P.append(cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),(108,192),interpolation=cv2.INTER_AREA).astype(np.float32))
P=np.array(P); n=len(P); d=np.abs(P[1:]-P[:-1]).mean((1,2)); d2=np.abs(P[2:]-P[:-2]).mean((1,2))
print(n,'fotogramas; mediana de cambio %.2f'%np.median(d))
print('parpadeos (i distinto de sus vecinos, que se parecen entre sí):',[(i+1,round((i+1)/30,2),round(float(min(d[i],d[i+1])),1),round(float(d2[i]),1)) for i in range(n-2) if min(d[i],d[i+1])>3.0 and d2[i]<.55*min(d[i],d[i+1])])
print('quietos (<0,12):',[(i+1,round((i+1)/30,2)) for i in range(n-1) if d[i]<.12][:40])
print('cambios grandes:',[(i+1,round((i+1)/30,2),round(float(d[i]),1)) for i in range(n-1) if d[i]>16])
print('fin contra principio: %.1f'%np.abs(P[-1]-P[0]).mean())
