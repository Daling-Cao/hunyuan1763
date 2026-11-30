import sys,json,numpy as np
from scipy import ndimage
ST=0.1;X0,Z0=-25,-28
for lay in sys.argv[1:]:
  F,B,R,wid=np.load(f'shots/map/{lay}.npy'); B=B>0
  clr=ndimage.distance_transform_edt(~B)*ST
  D=json.load(open(f'shots/map/{lay}.doors.json'))
  print('==',lay,len(D),'doors')
  for d in D:
    if d['y']>1.5: continue
    cx,cz=(d['x0']+d['x1'])/2,(d['z0']+d['z1'])/2
    ax='z' if d['z1']-d['z0']<d['x1']-d['x0'] else 'x'   # 门的法线方向
    w=max(d['x1']-d['x0'],d['z1']-d['z0'])
    res=[]
    for s in (-1,1):
      run=0
      for k in range(2,16):
        t=k*ST*s; x,z=(cx,cz+t) if ax=='z' else (cx+t,cz)
        i,j=int(round((z-Z0)/ST)),int(round((x-X0)/ST))
        if B[i,j]: break
        run=k*ST
      # 门外 0.7 米处，横着多宽
      t=0.7*s; x,z=(cx,cz+t) if ax=='z' else (cx+t,cz)
      i,j=int(round((z-Z0)/ST)),int(round((x-X0)/ST))
      res.append((run,round(clr[i,j]*2,2)))
    bad=[r for r in res if r[0]<1.0 or r[1]<0.8]
    if bad: print(f'  door@({cx:.1f},{cz:.1f}) y{d["y"]:.2f} w{w:.2f} {d["kind"]} sides(free depth, width@0.7m)={res}')
