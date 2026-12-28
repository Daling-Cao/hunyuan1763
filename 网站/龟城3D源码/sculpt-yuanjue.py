"""Photograph-guided, single-sided relief meshes, coordinates manually traced in reference pixels.
Run from 网站/龟城3D源码. Requires numpy, scipy, trimesh. No image brightness to depth conversion.
"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from pathlib import Path
import base64, trimesh, sys
OUT=Path('../../3D打印/圆觉寺塔')
OUT.mkdir(exist_ok=True,parents=True)
def surface(bounds,step=.5):
    global X,Y,Z
    x,y,u,v=bounds
    X,Y=np.meshgrid(np.linspace(x,u,round((u-x)/step)+1),np.linspace(y,v,round((v-y)/step)+1))
    Z=np.zeros_like(X)
def blend(a,b,r=1.3):
    return np.maximum(a,b)+np.maximum(r-np.abs(a-b),0)**2/(4*r)
def patch(x0,y0,x1,y1):
    a,b=np.searchsorted(X[0],[x0,x1])
    c,d=np.searchsorted(Y[:,0],[y0,y1])
    return np.s_[c:d,a:b]
def stamp(p,profile,z,base,mode):
    a=Z[p]
    if mode=='cut': a-=profile*z
    elif mode=='add': a+=profile*z
    else: a[:]=np.where(profile>0,blend(a,base+profile*(z-base),.88),a)
def ell(x,y,rx,ry,z,b=0,t=0,m='',power=.55):
    r=max(rx,ry)+1;p=patch(x-r,y-r,x+r,y+r)
    u=X[p]-x;v=Y[p]-y;c=np.cos(t);s=np.sin(t)
    stamp(p,np.maximum(0,1-((u*c+v*s)/rx)**2-((v*c-u*s)/ry)**2)**power,z,b,m)
def block(x,y,w,h,r,z,bevel=3,m=''):
    p=patch(x-w/2-1,y-h/2-1,x+w/2+1,y+h/2+1)
    a=np.abs(X[p]-x)-w/2+r; b=np.abs(Y[p]-y)-h/2+r
    d=r-np.hypot(np.maximum(a,0),np.maximum(b,0))-np.minimum(np.maximum(a,b),0)
    stamp(p,np.sin(np.clip(d/bevel,0,1)*np.pi/2),z,0,m)
def stroke(points,r,z,b=0,m='',smooth=True):
    q=np.array(points,float).reshape(-1,2)
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
    a=np.linspace(0,s[-1],int(s[-1]*3)+2)
    curve=CubicSpline(s,q,bc_type='natural')(a) if smooth else np.stack([np.interp(a,s,v) for v in q.T],1)
    p=patch(*(curve.min(0)-r-1),*(curve.max(0)+r+1))
    d=cKDTree(curve).query(np.stack((X[p],Y[p]),axis=2))[0]
    stamp(p,np.sqrt(np.maximum(0,1-(d/r)**2)),z,b,m)
def inc(points,r=1.4,z=2.2):
    stroke(points,r,z,m='cut')
def ridge(points,r=1.7,z=1.8):
    stroke(points,r,z,m='add')
def scroll(x,y,r,ang,sign=1,z=14,b=9,width=2.6):
    t=np.linspace(0,1,39); a=ang+sign*t*8.6
    stroke(np.c_[x+r*(1-.94*t)*np.cos(a),y+r*(1-.94*t)*np.sin(a)],width,z,b)
def guardian():
    # Reference one, shoulders supporting the head slab, hands resting on folded legs.
    block(351,211,182,285,8,4,5)
    for x in (267,434): block(x,210,13,284,5,7,3)
    for s in (-1,1):
        x=351+s*59
        ell(x,103,23,29,14,3)
        for v in (85,99,111):ell(x,v,21,8,18,8,t=s*.08)
        ell(351+s*49,156,26,39,23,6,t=s*.12)
        ell(351+s*25,171,33,49,26,8,t=-s*.12)
    ell(351,187,57,51,25,9)
    ell(351,238,53,44,28,8)
    ell(351,209,46,16,24,8)
    for s in (-1,1):
        ell(351+s*25,192,29,27,29,18,t=-s*.1)
        ell(351+s*24,199,3,2,1.3,m='add')
        # Upper arm, grooves, forearm and fingers
        ell(351+s*61,144,17,26,28,11,t=-s*.14)
        ell(351+s*62,178,15,28,25,10,t=s*.05)
        ell(351+s*62,224,14,31,26,9,t=-s*.05)
        ell(351+s*63,264,14,22,25,8,t=-s*.18)
        for y in (159,194,249):
            inc([351+s*74,y,351+s*63,y-2,351+s*51,y+1],1.6,3)
        for j in range(3):
            x=351+s*(54+5*j)
            inc([x,264,x+s,273,x+s*2,280],.98,2)
        ell(351+s*31,291,39,30,27,10,t=-s*.5)
        ell(351+s*41,313,32,28,22,6,t=-s*.07)
        block(351+s*42,331,65,29,8,20,6)
        ell(351+s*44,326,31,13,25,10,t=s*.11)
        for j in range(3):
            x=351+s*(6+12*j)
            inc([x,286-j*5,x+s*13,297-j*6,x+s*16,310-j*4],1.36,2.7)
            ridge([x+3*s,285-j*5,x+s*16,296-j*6,x+s*19,309-j*4],1.46,1.1)
        inc([351+s*8,314,351+s*30,312,351+s*63,307],1.3,2)
        ridge([351+s*15,319,351+s*30,325,351+s*60,319],1.8,1.8)
        inc([351+s*11,329,351+s*23,332,351+s*55,326],1.4,1.8)
        inc([351+s*52,143,351+s*49,159,351+s*47,177,351+s*44,196],1.2,1.8)
    inc([304,214,329,218,360,219,394,216],2,3.8)
    inc([310,258,330,274,351,281,373,273,392,256],1.6,2.6)
    inc([351,189,351,201,352,214],1.25,1.7)
    ell(351,113,36,43,32,13)
    ell(351,132,28,25,31,19)
    for s in (-1,1):
        ell(351+s*32,119,6,13,25,12)
        ell(351+s*17,122,14,14,32,23)
        ridge([351+s*3,104,351+s*15,99,351+s*26,101],2.2,3.6)
        inc([351+s*3,107,351+s*14,102,351+s*25,103],1.2,3.3)
        inc([351+s*6,110,351+s*15,106,351+s*23,109,351+s*16,112,351+s*6,110],1.05,3.2)
        ell(351+s*15,109,2,2,1.8,m='cut')
        inc([351+s*9,126,351+s*16,132,351+s*19,141],1,2.1)
    ell(351,89,29,14,26,13)
    ridge([323,91,352,94,378,91],2.3,3)
    inc([324,95,351,98,378,95],1.4,2)
    ell(351,116,6,14,37,22)
    ell(351,125,10,5,37,23)
    for x in (345,357):ell(x,127,2.3,1.4,3.3,m='cut')
    ridge([339,137,348,133,354,133,364,137],2.2,2.5)
    inc([338,138,351,136,364,138],1.65,4.2)
    ridge([342,140,351,141,361,140],1.8,2)
    inc([344,144,351,146,359,144],1,1.7)

def flower():
    # Second photograph. Rounded square, central boss, two tiers of folded petals.
    block(314,195,161,146,34,10,7)
    block(314,195,145,131,32,3.8,4,'cut')
    for s in (-1,1):
        def mirrored(coords):
            return [314+s*(v-314) if i%2==0 else v for i,v in enumerate(coords)]
        def stem(points,w=3.1,h=15):
            stroke(mirrored(points),w,h,7)
        stem([314,139,335,134,355,140,374,154,379,181,373,202,378,225,360,245,342,252,314,248],3.7,14)
        stem([314,183,327,165,348,159,360,166,356,178,343,179,339,172,347,169],3.7)
        stem([314,151,320,145,333,146,343,156,353,155,359,151],3.3,15)
        stem([314,166,325,162,326,155,320,152,314,154],2.7,15)
        stem([314,181,325,177,338,183,342,192,354,197,365,192],3.6)
        stem([343,184,354,189,365,184,366,176],2.4,14)
        stem([314,214,320,203,331,202,335,209,329,215,324,210],3.2,17)
        stem([326,201,333,192,351,201,359,216,371,218],3.7)
        stem([336,211,345,218,360,224,370,221,369,207,362,202],3.0,15)
        stem([314,229,323,223,338,229,353,235,362,229,354,224],3.4,16)
        stem([314,240,325,236,333,241,345,242],2.9)
        stem([319,192,329,185,334,191],2.9,17)
        ell(314+s*38,215,9,4,14,7,t=s*.5)
        ell(314+s*20,237,6,6,17,9)
        ell(314+s*16,154,5.5,4,16,8)
    for s in (-1,1):
        for x,y,r in [(366,167,4),(351,180,4),(339,155,3),(334,222,4),(323,193,4)]:
            ell(314+s*(x-314),y,r,r,15.3,7)
    ell(314,194,14,13,16,7)
    ell(314,194,9,9,21,12)
    ell(314,229,10,9,16,8)
    inc([305,231,314,224,323,231],1.2,2)
    for y in (77,278):
        block(314,y+24,148,48,21,12,6)
        ell(314,y+22,49,23,17,9)
        for s in (-1,1):
            x=314+s*57
            ell(x,y+24,17,22,17,9)
            inc([314+s*36,y+8,314+s*42,y+19,314+s*62,y+35],1.45,3.4)
            ridge([314+s*32,y+9,314+s*41,y+24,314+s*55,y+37],1.6,1.3)
    block(314,325,155,38,12,11,5)
    inc([244,319,265,321,277,328,294,334,314,330,332,334,350,328,361,320,385,319],1.5,2.4)

def head(x,y,w):
    ell(x,y,w,w*1.22,10,3)
    ell(x,y-w*.93,w*.84,w*.58,9,3)
    ell(x,y-w*1.48,w*.35,w*.32,9,3)
    for d in (-1,1):
        ell(x+d*w*.91,y,w*.2,w*.36,8.5,3)
        inc([x+d*2,y,x+d*w*.45,y-1,x+d*w*.69,y-2],1,1.8)
        ridge([x+d*2,y-3,x+d*w*.45,y-5,x+d*w*.69,y-4],1,1.2)
    ell(x,y+2,2.35,4.2,12,8)
    inc([x-4,y+7,x,y+8,x+4,y+7],1,1.5)
def musician(x,y,s,drum):
    # Local silhouette coordinates about the head; two unlike musicians at the feet of the pier.
    def path(seq):return [x+s*p if i%2==0 else y+p for i,p in enumerate(seq)]
    def tube(seq,w,z): stroke(path(seq),w,z,2)
    def crease(seq,w=1.3,z=1.9):inc(path(seq),w,z)
    ell(x,y+46,27,42,10,2,t=-s*.18)
    ell(x+6*s,y+83,36,26,10,3)
    tube([-15,65,-33,90,-54,104,-69,104],9,10)
    tube([9,78,33,94,46,109,66,103],10,10)
    for d in (1,-1):
        tube([d*12,60,d*32,71,d*50,94,d*61,96],5,8)
        for j in range(3):crease([d*(10+j*5),74,d*(20+j*6),85,d*(25+j*7),96])
        tube([d*4,20,d*15,31,-d*10,53],3,11)
    if drum:
        tube([-8,60,8,66,32,77,42,94],11,12)
        for t in (0,1):
            tube([-10+t*31,48+t*19,-15+t*31,60+t*19,-22+t*31,71+t*19],3.4,15)
        for j in range(4):crease([-9+j*8,54+j*5,-17+j*8,68+j*5])
        tube([-12,24,-39,33,-47,15,-58,10],7,12)
        tube([18,30,39,40,28,58],8,12)
        tube([-61,8,-33,37,-12,59],2.1,14)
        tube([32,54,10,71],2,15)
    else:
        ell(x+s*4,y+55,28,19,13,6,t=-s*.4)
        tube([7,56,39,32,73,11],5,14)
        for j in range(3): tube([-11,60+j*3,27,39+j*3,71,10+j*3],.93,15)
        tube([-17,23,-34,51,-8,57],8,14)
        tube([17,32,39,54,51,28],7,13)
        for j in range(3): tube([58+j*5,15-j*3,62+j*5,22-j*3],2,15)
        ell(x+s*51,y+28,7,6,16,9)
        ell(x-s*7,y+57,8,5,16,8)
    for j in (0,1):
        crease([-22,72+j*4,2,76+j*4,24,71+j*4])
    head(x,y,15)
def surround(one):
    # Frames, spandrels, top and bottom courses. Corners developed onto one plane.
    x0=X.min();x1=X.max();mid=(x0+x1)/2
    if one:
        block(mid,54,x1-x0+8,42,3,14,4)
        block(mid,359,x1-x0+8,24,3,12,4)
        block(351,46,210,61,6,20,5)
        block(350,356,219,23,4,16,4)
        block(177,111,176,113,6,6,5)
        ell(205,211,54,78,4,0)
        stroke([103,166,146,164,203,177,221,210,226,268,217,318,202,350],9,7,3)
        inc([103,169,149,167,197,179,216,215,221,268,213,316,196,349],1.8,1.8)
        block(484,111,121,98,6,6,5)
        stroke([145,159,175,164,210,171,249,168],7,7,2)
        stroke([462,160,494,169,511,192,531,190],12,6,2)
        musician(171,225,1,True)
        stroke([469,157,490,179,483,216,507,245,495,274,515,312,509,341],8,10,3)
        for x,y,r,d in [(484,213,16,-1),(508,254,17,1),(485,283,20,-1),(509,326,19,1)]:
            scroll(x,y,r,.32,d,14,4,3.8)
        for x,y,t in [(470,181,-.7),(501,195,.6),(468,229,-.45),(512,287,.55),(488,319,-.6)]:
            ell(x,y,8,20,10,2,t)
            inc([x+12*np.sin(t),y-13,x,y,x-12*np.sin(t),y+13],1.4,2.1)
    else:
        block(mid,56,x1-x0+10,43,3,18,4)
        block(mid,351,x1-x0+10,30,3,16,3)
        block(mid,104,x1-x0+10,63,5,4,3)
        for x in (178,451):
            block(x,134,157,65,6,6,5)
        for side in (-1,1):
            q=[314+side*230,152,314+side*209,160,314+side*193,182,314+side*188,230,314+side*195,276,314+side*228,332]
            stroke(q,10,7,2)
            inc(q,1.35,1.4)
            block(314+side*132,170,109,14,5,5,3)
        for d in (-1,1):
            inc([314+d*75,123,314+d*116,126,314+d*169,124,314+d*208,127],1.2,1.9)
        musician(156,211,1,False)
        musician(469,211,-1,True)

def solid(name,width,height,depth,step):
    import manifold3d as md
    # Uniform XY, continuous single-valued face over a flat 3.2 mm back. No islands.
    a=gaussian_filter(np.maximum(0,Z[::-1]),.91)
    # Very slight surface undulation, avoid turning photographic shadows into grooves.
    rng=np.random.default_rng(1763)
    detail=np.zeros_like(a)
    for r,amp in [(1.28,.051),(4.5,.072),(13,.095)]:
        n=gaussian_filter(rng.normal(size=a.shape),r)
        detail+=n*(amp/n.std())
    a=depth*a/a.max()
    a=np.clip(a+detail*np.minimum(1,a/3),0,depth)
    a=3.2+a
    h,w=a.shape
    x,y=np.meshgrid(np.linspace(0,width,w),np.linspace(0,height,h))
    verts=np.column_stack([x.ravel(),y.ravel(),a.ravel()])
    ids=np.arange(w*h).reshape(h,w)
    i=ids[:-1,:-1].ravel()
    top=np.vstack([np.column_stack([i,i+1,i+w]),np.column_stack([i+1,i+w+1,i+w])])
    rim=np.r_[ids[0,:-1],ids[:-1,-1],ids[-1,:0:-1],ids[:0:-1,0]]
    base=np.arange(len(rim))+h*w
    down=verts[rim].copy();down[:,2]=0
    v=np.vstack([verts,down,[width/2,height/2,0]])
    j=np.roll(rim,-1);k=np.roll(base,-1)
    f=np.vstack([top,np.column_stack([rim,base,j]),np.column_stack([j,base,k]),np.column_stack([k,base,np.full(len(k),len(v)-1)])])
    obj=md.Manifold(md.Mesh(v.astype('f'),f.astype('uint32')))
    assert obj.status()==md.Error.NoError
    del v,f,verts,top
    obj=obj.simplify(.022)
    assert obj.status()==md.Error.NoError and obj.genus()==0 and len(obj.decompose())==1
    mesh=obj.to_mesh()
    tm=trimesh.Trimesh(mesh.vert_properties[:,:3],mesh.tri_verts,process=False)
    assert tm.is_volume and tm.euler_number==2 and tm.body_count==1 and tm.bounds[0,2]==0
    tm.export(OUT/(name+'.stl'))
    loaded=trimesh.load(OUT/(name+'.stl'))
    assert loaded.is_volume and loaded.body_count==1 and loaded.euler_number==2
    print(name,len(tm.faces),tm.extents,'volume cm3',round(tm.volume/1000,1),flush=True)
    return tm
def web(name,region):
    x,y,u,v=region
    from scipy.ndimage import map_coordinates
    yy,xx=np.meshgrid(np.linspace(y,v,280),np.linspace(x,u,376),indexing='ij')
    a=map_coordinates(gaussian_filter(Z,1.3),[(yy-Y.min())/(Y[1,0]-Y.min()),(xx-X.min())/(X[0,1]-X.min())],mode='nearest')
    a=np.pad(np.clip(a*255/np.max(a),0,255).astype('uint8'),4,mode='edge')
    return 'export const '+name+"='"+base64.b64encode(a.tobytes()).decode()+"';\n"
def main():
    js='// Generated by sculpt-yuanjue.py from hand-modelled geometry.\n'
    specs=[
        ('YJ_Guardian',(258,72,444,350),94,141,18,.48),
        ('YJ_Floral',(229,122,399,269),120,104,11,.34),
        ('YJ_Corner',(96,42,538,366),208,152,16,.59),
        ('YJ_Musicians',(76,41,552,355),216,142,12,.57)]
    for i,(name,region,w,h,d,step) in enumerate(specs):
        surface(region,step)
        if i>1:surround(i==2)
        if i%2==0:guardian()
        else:flower()
        if i==0:js+=web('bearer',region)
        if i==1:js+=web('floral',region)
        if i==2:js+=web('foliage',(448,151,534,352))
        if i==3:
            js+=web('lute',(78,175,236,337))
            js+=web('drummer',(391,174,548,337))
            js+=web('pier',(228,77,400,337))
        if '--web' not in sys.argv: solid(name,w,h,d,step)
    Path('src/buildings/yuanjue-photo.js').write_text(js,encoding='utf8')
if __name__=='__main__':main()
