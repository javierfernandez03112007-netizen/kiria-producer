# uso, desde la carpeta que contiene vistas/: python3 pinos_lejos_empaquetar.py <web/pinos_lejos> 80 80   (calidad del color y del alfa)
# vistas/ → web/pinos_lejos/: color0-1.webp (vivos) y color2.webp (quemados): raíz del color/CM, con alfa; y lejos.json (celdas, medidas y malla de relieve)
import json,numpy as np,sys,os
from PIL import Image
D='vistas/'; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); J=json.load(open(D+'lista.json')); CM=0.16; N=4096; P=6; NU,NV=8,18; AZ=[-40,-20,0,20,40]; EL=[10,28,46,64,82]; TI=list(J['I'])
def relleno(c,a):   # pull-push: rellena donde no hay hoja con el color de alrededor
    def baja(x): h,w=x.shape[:2]; x=np.pad(x,((0,h%2),(0,w%2))+((0,0),)*(x.ndim-2)); return (x[::2,::2]+x[1::2,::2]+x[::2,1::2]+x[1::2,1::2])/4
    W=[a]; C=[c*a[...,None]]
    while min(W[-1].shape)>1: W.append(baja(W[-1])); C.append(baja(C[-1]))
    r=C[-1]/np.maximum(W[-1],1e-9)[...,None]
    for w,x in zip(W[-2::-1],C[-2::-1]): up=r.repeat(2,0).repeat(2,1)[:w.shape[0],:w.shape[1]]; k=np.clip(w*4,0,1)[...,None]; r=x/np.maximum(w,1e-9)[...,None]*k+up*(1-k)
    return r
V=[]
for v in J['L']:
    h,w=v['h'],v['w']; c=np.fromfile(D+v['f']+'.col','f4').reshape(h,w,4)[::-1]; d=np.fromfile(D+v['f']+'.dep','f4').reshape(h,w)[::-1]; a=c[...,3]; ys=np.where((a>.02).any(1))[0]; xs=np.where((a>.02).any(0))[0]; y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
    c,d,a=c[y0:y1,x0:x1],d[y0:y1,x0:x1],a[y0:y1,x0:x1]; rgb=c[...,:3]/np.maximum(a,1e-6)[...,None]; z=d/np.maximum(a,1e-6)-20; v.update(rgb=rgb,z=z,a=a,cx=x0-w/2,cy=h/2-y0,cw=x1-x0,ch=y1-y0); V.append(v)   # cx: borde izquierdo y cy: borde de arriba, en píxeles desde el centro del árbol
print('píxeles útiles',sum((v['cw']+2*P)*(v['ch']+2*P) for v in V)/N/N,'atlas')
# cada árbol entero en un atlas (0 y 1); los tres quemados, en el 2, más pequeño
ar=lambda n:sum((v['cw']+2*P)*(v['ch']+2*P) for v in V if v['n']==n and not v['q']); gr={}; su=[0,0]
for n in sorted(TI,key=lambda n:-ar(n)): k=int(su[1]<su[0]); gr[n]=k; su[k]+=ar(n)
TAM=[(4096,4096),(4096,4096),(4096,3712)]
for at in (0,1,2):
    x=y=hh=0
    for v in sorted([v for v in V if (2 if v['q'] else gr[v['n']])==at],key=lambda v:-v['ch']):
        w,h=(v['cw']+2*P+1)//2*2,(v['ch']+2*P+1)//2*2
        if x+w>TAM[at][0]: x=0; y+=hh; hh=0
        v['at'],v['px'],v['py'],v['W'],v['H']=at,x,y,w,h; x+=w; hh=max(hh,h)
    print('atlas',at,'hasta',y+hh); assert y+hh<=TAM[at][1]
C=[np.zeros((h,w,4),np.uint8) for w,h in TAM]; Z=[np.full((h//2,w//2),128,np.uint8) for w,h in TAM]
for v in V:
    W,H=v['W'],v['H']; a=np.zeros((H,W)); a[P:P+v['ch'],P:P+v['cw']]=v['a']; c=np.zeros((H,W,4)); c[P:P+v['ch'],P:P+v['cw'],:3]=v['rgb']; c[P:P+v['ch'],P:P+v['cw'],3]=v['z']; r=relleno(c,a); v['zr'],v['ar']=r[...,3],a
    col=np.sqrt(np.clip(r[...,:3]/CM,0,1))*255; C[v['at']][v['py']:v['py']+H,v['px']:v['px']+W]=np.concatenate([col,a[...,None]*255],2).round().astype(np.uint8)
    zz=r[...,3]; w2=a+1e-4; q=lambda x:x[::2,::2]+x[1::2,::2]+x[::2,1::2]+x[1::2,1::2]; Z[v['at']][v['py']//2:(v['py']+H)//2,v['px']//2:(v['px']+W)//2]=np.clip(128+10*q(zz*w2)/q(w2),0,255).round().astype(np.uint8)
for i in (0,1,2): Image.fromarray(C[i],'RGBA').save(f'{OUT}/color{i}.webp',quality=int(sys.argv[2]),alpha_quality=int(sys.argv[3]),exact=True,method=4)
# malla de relieve: por árbol y altura, filas de arriba abajo con su ancho (unión de los cinco acimutes) y en cada nudo la profundidad media de las hojas cercanas
idx={(v['q'],v['n'],v['az'],v['el']):v for v in V}; mal=[]; cel=[]
for n in TI:
    for el in EL:
        vs=[idx[0,n,az,el] for az in AZ]; pm=vs[0]['ppm']; tp=max(v['cy'] for v in vs)/pm+.12; bo=min(v['cy']-v['ch'] for v in vs)/pm-.12; Y=np.linspace(tp,bo,NV); lo=np.zeros(NV); hi=np.zeros(NV); dy=Y[0]-Y[1]
        for j in range(NV):
            L=[];R=[]
            for v in vs:
                r0=int((v['cy']/pm-(Y[j]+dy))*pm); r1=int((v['cy']/pm-(Y[j]-dy))*pm); s=v['a'][max(r0,0):max(r1,1)]
                if s.size and (s>.1).any(): xs=np.where((s>.1).any(0))[0]; L.append((v['cx']+xs[0])/pm); R.append((v['cx']+xs[-1])/pm)
            lo[j],hi[j]=(min(L)-.1,max(R)+.1) if L else (-.3,.3)
        for v in vs:
            m=[]; w=v['a']; yy=(v['cy']-np.arange(v['ch'])-.5)/pm; xx=(v['cx']+np.arange(v['cw'])+.5)/pm
            for j in range(NV):
                wy=np.exp(-((yy-Y[j])/(dy*.55))**2)
                for i in range(NU): X=lo[j]+(hi[j]-lo[j])*i/(NU-1); g=max(.35,(hi[j]-lo[j])/(NU-1)*.7); wx=np.exp(-((xx-X)/g)**2); W2=w*wy[:,None]*wx[None]; s=W2.sum(); far=np.exp(-((yy-Y[j])/2.)**2)[:,None]*np.exp(-((xx-X)/2.)**2)[None]*w; z=(W2*v['z']).sum()+.02*(far*v['z']).sum(); s=s+.02*far.sum(); ee=np.radians(el); hh2=(Y[j]/np.cos(ee))/J['I'][n]['H']+.5; kt=np.clip((.42-hh2)/.17,0,1) if el<=46 else 0; zz=(z/s if s>1e-6 else 0)*(1-kt)+kt*Y[j]*np.tan(ee); m+=[round(float(zz),2),round(float(X),2),round(float(Y[j]),2)]
            mal.append(m)
for v in V: cel.append([TI.index(v['n'])+9*v['q'],AZ.index(v['az']),EL.index(v['el']),v['at'],v['px']+P-v['cx'],v['py']+P+v['cy'],v['px'],v['py'],v['W'],v['H'],v['ppm']])   # u = c4 + X·ppm, v = c5 − Y·ppm (píxeles)
json.dump(dict(tam=TAM,atlas=[gr[n] for n in TI],CM=CM,NU=NU,NV=NV,tipos=TI,alto={n:J['I'][n]['H'] for n in TI},cel=cel,mal=mal),open(f'{OUT}/lejos.json','w'),separators=(",",":"),default=float)
os.system(f'ls -la {OUT}; du -sb {OUT}')
