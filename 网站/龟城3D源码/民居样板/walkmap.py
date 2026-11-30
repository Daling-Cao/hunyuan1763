import sys, asyncio, json, numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright
ST=0.1; X0,X1,Z0,Z1=-25,24,-28,40
LAYS=sys.argv[1:] or ['yijin','liangjin','pumian','sanhe','yaoyuan','jie','dazhai','nongjia']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(viewport={'width':320,'height':200})
    for lay in LAYS:
      await pg.goto('file:///root/qing/dist/浑源民居样板_院落.html?'+(('type='+lay[2:]) if lay.startswith('t:') else ('lay='+lay)))
      await pg.wait_for_function('window.__ready',timeout=90000)
      sp=await pg.evaluate('[GATE_X=0]') if False else None
      g=await pg.evaluate(f'window.__grid({X0},{X1},{Z0},{Z1},{ST})')
      json.dump(await pg.evaluate('window.__doorsInfo()'),open(f'/root/qing/shots/map/{lay.replace(":","_")}.doors.json','w'))
      F=np.array([[c[0] for c in r] for r in g]); B=np.array([[c[1] for c in r] for r in g],bool)
      clr=ndimage.distance_transform_edt(~B)*ST
      # 从出生点洪水填充：离障碍物 >=0.25，相邻高差 <=0.5
      spawn={'yijin':(6.9,24.5),'liangjin':(6.6,30),'pumian':(0,9),'sanhe':(7.3,18.5),'yaoyuan':(0,19),'jie':(0,7),'dazhai':(7.05,37),'nongjia':(0,20),'chedian':(0,6)}.get(lay,(0,8))
      H,W=B.shape; ok=clr>=0.25
      si=int((spawn[1]-Z0)/ST); sj=int((spawn[0]-X0)/ST)
      R=np.zeros_like(B); st=[(si,sj)]; R[si,sj]=True
      while st:
        i,j=st.pop()
        for di,dj in ((1,0),(-1,0),(0,1),(0,-1)):
          a,c=i+di,j+dj
          if 0<=a<H and 0<=c<W and not R[a,c] and ok[a,c] and abs(F[a,c]-F[i,j])<=0.5: R[a,c]=True; st.append((a,c))
      img=np.zeros((H,W,3),np.uint8)+40
      img[~B]=(90,90,90)
      img[R]=(200,230,200)
      wid=ndimage.maximum_filter(np.where(R,clr,0),size=11)*2   # 这一带最宽的地方大约多宽（米）
      nar=R&(wid<1.0); img[nar]=(255,140,0); img[R&(wid<0.8)]=(230,0,0)
      np.save(f'/root/qing/shots/map/{lay.replace(":","_")}.npy',np.stack([F,B,R,wid]))
      img[B]=(0,0,0)
      im=Image.fromarray(img).resize((W*2,H*2),Image.NEAREST); d=ImageDraw.Draw(im)
      for x in range(X0,X1,5): d.line([((x-X0)/ST*2,0),((x-X0)/ST*2,H*2)],fill=(60,60,200))
      for z in range(Z0,Z1,5): d.line([(0,(z-Z0)/ST*2),(W*2,(z-Z0)/ST*2)],fill=(60,60,200))
      for x in range(X0,X1,5): d.text(((x-X0)/ST*2+2,2),str(x),fill=(255,255,0))
      for z in range(Z0,Z1,5): d.text((2,(z-Z0)/ST*2+2),str(z),fill=(255,255,0))
      im.save(f'/root/qing/shots/map/{lay.replace(":","_")}.png')
      print(lay,'reach',int(R.sum()),'narrow<0.9m',int(nar.sum()),'free-unreached',int(((~B)&(~R)&(clr>=0.25)).sum()))
    await b.close()
asyncio.run(main())
