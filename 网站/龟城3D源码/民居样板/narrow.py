import sys,numpy as np
from scipy import ndimage
ST=0.1;X0,Z0=-25,-28
for lay in sys.argv[1:]:
  F,B,R,wid=np.load(f'shots/map/{lay}.npy'); B=B>0; R=R>0
  nar=R&(wid<1.0); lab,n=ndimage.label(nar)
  print('==',lay)
  for k in range(1,n+1):
    ii,jj=np.where(lab==k)
    if len(ii)<4: continue
    print(f'  narrow x{X0+jj.min()*ST:.1f}..{X0+jj.max()*ST:.1f} z{Z0+ii.min()*ST:.1f}..{Z0+ii.max()*ST:.1f} y{F[ii,jj].mean():.2f} minw{wid[ii,jj].min():.2f} n{len(ii)}')
  clr=ndimage.distance_transform_edt(~B)*ST
  un=(~B)&(~R)&(clr>=0.25); lab,n=ndimage.label(un)
  for k in range(1,n+1):
    ii,jj=np.where(lab==k)
    if len(ii)<30: continue
    print(f'  UNREACHED x{X0+jj.min()*ST:.1f}..{X0+jj.max()*ST:.1f} z{Z0+ii.min()*ST:.1f}..{Z0+ii.max()*ST:.1f} y{F[ii,jj].mean():.2f} n{len(ii)}')
