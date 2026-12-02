# bg-glas.webp: dunkler Streifen zwischen senkrechter Kante (x~667) und schwarzem Bogen (x~725-765) -> Weiß wie in der linken Ellipse
# Aufruf: bg_streifen_weiss.py <ein.webp> <aus.webp>   (Original: git show f995761:assets/img/bg-glas.webp)
import sys, numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); H,W,_=a.shape; L=a.mean(2); out=a.copy()
# linke Kante je Zeile = stärkster Abfall hell->dunkel zwischen 655 und 682, dann glatt gefittet
ys=np.arange(H); d=np.array([655+np.argmin(L[max(0,y-4):y+5,657:682].mean(0)-L[max(0,y-4):y+5,655:680].mean(0))+1 for y in ys],float)
p=np.polyfit(ys,d,2); r=abs(d-np.polyval(p,ys)); ok=r<3; p=np.polyfit(ys[ok],d[ok],2); xl=np.polyval(p,ys)
print('links', xl[0],xl[H//2],xl[-1],'Ausreisser',int((~ok).sum()))
# rechte Kante = erster sehr dunkler Pixel (schwarzer Bogen), Median-geglättet
xr=np.array([700+np.argmax(L[y,700:790]<60) for y in ys],float); xr=np.array([np.median(xr[max(0,y-3):y+4]) for y in ys]); print('rechts', xr[0],xr[H//2],xr[-1])
# ganz unten kreuzt eine dünne helle/dunkle Linie: dort endet das Weiß schon an ihr
for y in range(872,H):
    i=np.argmax(abs(L[y,700:770]-np.median(L[y,690:705]))>14); xr[y]=min(xr[y],700+i) if i else xr[y]
tex=a[150:700,200:320]; tex=np.concatenate([tex,tex[::-1]])[:H]; tex=np.concatenate([tex,tex[:,::-1]],1)
for y in ys:
    x0=int(xl[y])-1; x1=int(xr[y])+(4 if y<872 else 0)
    for x in range(x0,x1):
        left=min(1,max(0,(x+.5-xl[y])/1.6+.5))                       # weiche linke Kante
        right=1. if x<xr[y]-6 or y>=872 else min(1,max(0,(L[y,x]-30)/85))      # Kantenglättung des schwarzen Bogens behalten
        k=left*right; out[y,x]=a[y,x]*(1-k)+tex[y,x-x0]*k
Image.fromarray(out.round().clip(0,255).astype('uint8')).save(sys.argv[2],quality=90,method=6)
