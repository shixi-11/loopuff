# Small software renderer: 3D shapes -> shaded -> quantised to hand-picked colour ramps -> pixel art.
import numpy as np, math
from numba import njit, prange
from PIL import Image
BOX,CYL,SPH,CAP,RING,CONE=0,1,2,3,4,5
def rot(yaw=0,pitch=0,roll=0):
    y,p,r=[math.radians(a) for a in (yaw,pitch,roll)]
    Ry=np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]])
    Rx=np.array([[1,0,0],[0,math.cos(p),-math.sin(p)],[0,math.sin(p),math.cos(p)]])
    Rz=np.array([[math.cos(r),-math.sin(r),0],[math.sin(r),math.cos(r),0],[0,0,1]])
    return Ry@Rx@Rz
class Scene:
    def __init__(s): s.p=[];s.M=np.eye(3);s.T=np.zeros(3);s.S=1.;s.oid=0;s.lights=[]
    def frame(s,T=(0,0,0),R=None,S=1.): s.T=np.array(T,float);s.M=np.eye(3) if R is None else R;s.S=S
    def obj(s): s.oid+=1;return s.oid
    def add(s,t,c,h,mat,R=None,r=0.,tex=0,o=None):
        R=np.eye(3) if R is None else R
        c=s.T+s.S*(s.M@np.array(c,float));R=(s.M@R).T
        h=np.array(h,float)*s.S
        s.p.append([t,*c,*R.ravel(),*h,r*s.S,mat,s.oid if o is None else o,tex])
    def box(s,c,h,m,**k): s.add(BOX,c,h,m,**k)
    def cyl(s,c,rad,hh,m,**k): s.add(CYL,c,(rad,hh,0),m,**k)
    def sph(s,c,h,m,**k): s.add(SPH,c,h if hasattr(h,'__len__') else (h,h,h),m,**k)
    def cap(s,a,b,rad,m,**k):
        # capsule in local frame between a and b
        a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L
        u=np.cross(d,[0,0,1.]);u=u if np.linalg.norm(u)>1e-3 else np.cross(d,[1.,0,0]);u/=np.linalg.norm(u);w=np.cross(u,d)
        s.add(CAP,(a+b)/2,(rad,L/2,0),m,R=np.stack([u,d,w],1),**k)
@njit(fastmath=True,cache=True)
def sd(P,i,x,y,z):
    p=P[i];t=p[0]
    x-=p[1];y-=p[2];z-=p[3]
    a=p[4]*x+p[5]*y+p[6]*z;b=p[7]*x+p[8]*y+p[9]*z;c=p[10]*x+p[11]*y+p[12]*z
    r=p[16]
    if t==0:
        qa=abs(a)-p[13]+r;qb=abs(b)-p[14]+r;qc=abs(c)-p[15]+r
        o=math.sqrt(max(qa,0.)**2+max(qb,0.)**2+max(qc,0.)**2)
        return o+min(max(qa,qb,qc),0.)-r
    if t==1:
        q=math.sqrt(a*a+c*c)-p[13]+r;h=abs(b)-p[14]+r
        return math.sqrt(max(q,0.)**2+max(h,0.)**2)+min(max(q,h),0.)-r
    if t==2:
        k0=math.sqrt((a/p[13])**2+(b/p[14])**2+(c/p[15])**2);k1=math.sqrt((a/p[13]**2)**2+(b/p[14]**2)**2+(c/p[15]**2)**2)
        return k0*(k0-1.)/(k1+1e-9)
    if t==3:
        h=min(max(b,-p[14]),p[14]);return math.sqrt(a*a+(b-h)**2+c*c)-p[13]
    if t==4: # flat ring: radius p13, half width p14, half height p15
        q=abs(math.sqrt(a*a+c*c)-p[13])-p[14];h=abs(b)-p[15]
        return math.sqrt(max(q,0.)**2+max(h,0.)**2)+min(max(q,h),0.)
    # cone/frustum along y: bottom radius p13, half height p14, top radius p15
    rr=p[13]+(p[15]-p[13])*(b/p[14]*.5+.5);q=(math.sqrt(a*a+c*c)-rr)*.8;h=abs(b)-p[14]
    return max(q,h)
@njit(fastmath=True,cache=True)
def mp(P,x,y,z):
    # parts with texture 9 melt into one soft body
    d=1e9;k=-1;e=1e9;m=-1;f=1e9
    for i in range(P.shape[0]):
        v=sd(P,i,x,y,z)
        if P[i,19]==9:
            if v<f:f=v;m=i
            h=max(.26-abs(e-v),0.)/.26 if e<1e8 else 0.
            e=min(e,v)-h*h*.26*.25
        elif v<d:d=v;k=i
    if e<d:d=e;k=m
    return d,k
@njit(fastmath=True,cache=True)
def grad(P,x,y,z,e):
    return mp(P,x+e,y,z)[0]-mp(P,x-e,y,z)[0],mp(P,x,y+e,z)[0]-mp(P,x,y-e,z)[0],mp(P,x,y,z+e)[0]-mp(P,x,y,z-e)[0]
@njit(fastmath=True,cache=True)
def march(P,o,d,tmax,n):
    t=0.02
    for _ in range(n):
        s,k=mp(P,o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t)
        if s<0.0012*max(1.,t*.1):return t,k
        t+=s
        if t>tmax:break
    return -1.,-1
@njit(parallel=True,fastmath=True,cache=True)
def render(P,W,H,eye,F,R_,U,fov,L,amb,plights,tmax,ortho):
    out=np.zeros((H,W,12))
    for j in prange(H):
        for i in range(W):
            u=(i+.5-W/2)/H*2*fov;v=-(j+.5-H/2)/H*2*fov
            if ortho>0:
                o=eye+R_*u*ortho+U*v*ortho;d=F.copy()
            else:
                o=eye.copy();d=F+R_*u+U*v;d/=math.sqrt((d*d).sum())
            t,k=march(P,o,d,tmax,160)
            if k<0:continue
            q=o+d*t;e=.004
            n=np.array([sd(P,k,q[0]+e,q[1],q[2])-sd(P,k,q[0]-e,q[1],q[2]),sd(P,k,q[0],q[1]+e,q[2])-sd(P,k,q[0],q[1]-e,q[2]),sd(P,k,q[0],q[1],q[2]+e)-sd(P,k,q[0],q[1],q[2]-e)])
            if P[k,19]==9:
                gx,gy,gz=grad(P,q[0],q[1],q[2],e);n[0]=gx;n[1]=gy;n[2]=gz
            n/=math.sqrt((n*n).sum())+1e-9
            dl=max(0.,(n*L).sum());sh=1.
            if dl>0:
                a,b=march(P,q+n*.03,L,40.,90)
                if b>=0:sh=0.
            ao=0.;w=1.
            for s in range(1,5):
                h=.09*s;dd,_=mp(P,q[0]+n[0]*h,q[1]+n[1]*h,q[2]+n[2]*h);ao+=(h-dd)*w;w*=.7
            ao=min(1.,max(0.,1.-1.6*ao))
            hs=d-L;hs/=-math.sqrt((hs*hs).sum());sp=max(0.,(n*hs).sum())**24*sh
            warm=0.
            for m in range(plights.shape[0]):
                pl=plights[m];vv=pl[:3]-q;dist=math.sqrt((vv*vv).sum());vv/=dist
                c=max(0.,(n*vv).sum())
                if c>0:
                    a,b=march(P,q+n*.03,vv,dist-pl[4],60)
                    if b<0:warm+=c*pl[3]/(1+dist*dist)
            lum=(amb*(.55+.45*n[1])*ao+dl*sh*(1-amb)*(.6+.4*ao))
            out[j,i,0]=1;out[j,i,1]=k;out[j,i,2]=lum;out[j,i,3]=warm;out[j,i,4]=t
            out[j,i,5]=n[0];out[j,i,6]=n[1];out[j,i,7]=n[2];out[j,i,8]=q[0];out[j,i,9]=q[1];out[j,i,10]=q[2];out[j,i,11]=sp
    return out
def hexs(s): return np.array([[int(c[i:i+2],16) for i in (1,3,5)] for c in s.split()],float)
RAMPS=dict(
 stone=hexs('#071219 #0e2029 #17323b #284b53 #41686c #688c89 #97b2a6 #c5d3c0 #e8ecd8'),
 steel=hexs('#050d14 #0a1922 #11272f #1b3a42 #2c5258 #47716f #6f958c'),
 amber=hexs('#1f1512 #45260f #7a4414 #b06a1a #db9328 #f6bd4c #ffdf8c #fff6d0'),
 coral=hexs('#260e18 #551c2a #8a3038 #c04c48 #ea735f #ff9f82 #ffd0b0'),
 green=hexs('#08201f #0e3d36 #176150 #26906d #45bd8c #82e0ae #c8f7d2'),
 purple=hexs('#17132f #2c255a #48408c #6a5fbe #9084e4 #b9aff8 #e2dcff'),
 blue=hexs('#0a1830 #143456 #225885 #3a83b8 #67b2e0 #a2d8f5 #def4ff'),
 leaf=hexs('#07201c #0d3429 #165036 #2a7345 #559a50 #96c465'),
 lamp=hexs('#a85f1a #f2a63a #ffd879 #fff4cc'),
 hot=hexs('#d8443c #ff8a5c #ffd0a0 #fff2dc'),
 cyan=hexs('#2f8fc0 #7fd4f4 #d4f6ff #ffffff'),
 brick=hexs('#1f1016 #452026 #743630 #a2523f #c97556 #e8a27c #fccfa6'),
 dark=hexs('#03090e #060f16 #0a1820 #11262f #1d3a42'),
 teal=hexs('#08202a #0e3d48 #176470 #269497 #46c3bd #86e6dc #ccfaf2'),
 wood=hexs('#1c120c #3a2416 #63411f #8d6230 #b98a48 #dcb671 #f3dca6'),
 sage=hexs('#14262a #2b4647 #4c6c68 #718f86 #94ac9e #b6c7b4 #d8e0cb #f0f3e0'),
 pcb=hexs('#061b17 #0b3329 #12503d #1d7152 #36986c #6cc48f'),
 mint=hexs('#3f9f86 #8fe8c4 #d8ffe9 #ffffff'),
 white=hexs('#101d2a #22394a #41607a #6f91a8 #a3c0cc #d3e3e2 #f7f8ee'),
)
NAMES=list(RAMPS);M={n:i for i,n in enumerate(NAMES)}
EMIT={M['lamp'],M['hot'],M['cyan'],M['mint']}
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
def shoot(sc,W,H,eye,at,fov=30,L=(-.5,.8,.6),amb=.3,ss=3,tmax=80,ortho=0,up=(0,1,0)):
    eye,at=np.array(eye,float),np.array(at,float);F=at-eye;F/=np.linalg.norm(F)
    R_=np.cross(F,np.array(up,float));R_/=np.linalg.norm(R_);U=np.cross(R_,F)
    L=np.array(L,float);L/=np.linalg.norm(L)
    P=np.array(sc.p,float);pl=np.array(sc.lights,float).reshape(-1,5)
    f=math.tan(math.radians(fov)/2)
    big=render(P,W*ss,H*ss,eye,F,R_,U,f,L,amb,pl,tmax,float(ortho))
    sc.cam=(eye,F,R_,U,f,ortho,W,H)
    # majority object per pixel, then average its samples
    b=big.reshape(H,ss,W,ss,12).transpose(0,2,1,3,4).reshape(H,W,ss*ss,12)
    kid=np.where(b[...,0]>0,b[...,1],-1).astype(int)
    out=np.zeros((H,W,12));prim=np.full((H,W),-1)
    for j in range(H):
        for i in range(W):
            v,c=np.unique(kid[j,i],return_counts=True)
            m=v[np.argmax(c+(v==kid[j,i,ss*ss//2])*.5)]
            if m<0 and (kid[j,i]<0).sum()<=ss*ss*.55: m=v[1:][np.argmax(c[1:])] if len(v)>1 else m
            prim[j,i]=m
            if m>=0: out[j,i]=b[j,i][kid[j,i]==m].mean(0)
    return P,prim,out
def proj(sc,p):
    eye,F,R_,U,f,ortho,W,H=sc.cam;d=np.array(p,float)-eye;z=d@F
    k=ortho if ortho else z
    return W/2+(d@R_)/k/f*H/2, H/2-(d@U)/k/f*H/2, z
def paint(P,prim,out,bg,contrast=1.15,gamma=.8,dither=.55,outline=True,tex=None,rim=0.12,warmk=1.):
    H,W=prim.shape;img=bg.astype(float).copy();by=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]
    hit=prim>=0
    mat=np.where(hit,P[np.maximum(prim,0),17],-1).astype(int);ob=np.where(hit,P[np.maximum(prim,0),18],-1).astype(int)
    lum=np.clip(out[...,2]*contrast,0,1)**gamma+out[...,11]*.35
    if tex is not None: lum=lum+tex(out,mat,prim)
    depth=np.where(hit,out[...,4],1e9)
    edge=np.zeros((H,W),bool);lit=np.zeros((H,W),bool)
    if outline:
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
            nd=np.roll(depth,(dy,dx),(0,1));no=np.roll(ob,(dy,dx),(0,1));np_=np.roll(prim,(dy,dx),(0,1))
            ys=slice(None)
            near=hit&(no!=ob)&(nd>depth+.05)
            if (dy,dx)==(1,0): lit|=near          # neighbour above is behind -> upper edge catches light
            else: edge|=near if (dy,dx)!=(0,1) else np.zeros_like(near)
    lum=np.where(edge&~lit,lum*.55,lum);lum=np.where(lit,lum+rim,lum)
    for m in np.unique(mat[hit]):
        r=RAMPS[NAMES[m]];n=len(r);s=mat==m
        v=lum[s]*(n-1)
        if m in EMIT: v=np.full(s.sum(),n-1.2)+(lum[s]-.5)
        idx=np.clip(np.floor(v+.5+(by[s]-.5)*(dither*(.45 if NAMES[m] in('stone','steel','brick','white') else 1.))),0,n-1).astype(int)
        c=r[idx]
        w=np.floor(np.clip(out[...,3][s]*warmk*(1. if NAMES[m] in('stone','steel','dark','leaf') else .35),0,1)*5+.5+(by[s]-.5)*.35)/5
        if m not in EMIT:
            lr=RAMPS['amber'];li=np.clip(np.floor((lum[s]*.75+w*.45)*(len(lr)-1)+by[s]*.5),0,len(lr)-1).astype(int)
            w=np.clip(w,0,.8)[:,None];c=c*(1-w)+lr[li]*w
        img[s]=c
    return img,depth,ob,mat
SKY=hexs('#030a12 #050f19 #071722 #0b212c #113039 #1b434a')
def sky(W,H,seed=1,lo=0.,hi=2.2,stars=60,power=1.6):
    rng=np.random.default_rng(seed);by=BAY[np.arange(H)[:,None]%4,np.arange(W)[None]%4]
    v=lo+(hi-lo)*(np.arange(H)[:,None]/H)**power+0*np.arange(W)[None]
    img=SKY[np.clip(np.floor(v+by),0,5).astype(int)].copy()
    for _ in range(stars):
        x,y=rng.integers(W),int(rng.random()**1.2*H*.85);b=rng.random()
        img[y,x]=[(74,110,118),(140,172,168),(226,236,214)][0 if b<.55 else 1 if b<.88 else 2]
        if b>.95:
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                if 0<=x+dx<W and 0<=y+dy<H: img[y+dy,x+dx]=(92,130,134)
    return img
def ball(img,cx,cy,r,ramp,L=(-.6,.55,.55),seed=3,crat=10,cut=0.,bands=None):
    H,W,_=img.shape;R=RAMPS[ramp] if isinstance(ramp,str) else ramp;rng=np.random.default_rng(seed)
    L=np.array(L)/np.linalg.norm(L);cs=[(rng.normal(size=3),rng.uniform(.1,.3)) for _ in range(crat)]
    for y in range(max(0,int(cy-r)),min(H,int(cy+r)+2)):
        for x in range(max(0,int(cx-r)),min(W,int(cx+r)+2)):
            a,b=(x+.5-cx)/r,-(y+.5-cy)/r;q=a*a+b*b
            if q>1:continue
            n=np.array([a,b,math.sqrt(1-q)]);v=max(0,n@L)
            for c,s in cs:
                c=c/np.linalg.norm(c);d=np.linalg.norm(n-c)
                if d<s: v*=.72
                elif d<s*1.25: v*=1.12
            if bands: v*=1+bands*math.sin(b*9+math.sin(a*4)*.7)
            k=int(np.clip(v*(len(R)-1)+(BAY[y%4,x%4]-.5)*.9+.1,0,len(R)-1))
            if v<cut and k==0: continue
            img[y,x]=R[k]
def glow(img,cx,cy,r,col,a=.8,step=4,mask=None):
    H,W,_=img.shape;y,x=np.mgrid[0:H,0:W];d=np.hypot(x-cx,y-cy)/r;v=np.clip(1-d,0,1)**1.6*a
    v=np.floor(v*step+BAY[y%4,x%4])/step
    if mask is not None:v=v*mask
    img[:]=img+(np.array(col,float)-img)*v[...,None]*.9
def line(img,x0,y0,x1,y1,col,a=1.,mask=None):
    n=int(max(abs(x1-x0),abs(y1-y0)))+1
    for t in np.linspace(0,1,n):
        x,y=int(x0+(x1-x0)*t),int(y0+(y1-y0)*t)
        if 0<=x<img.shape[1] and 0<=y<img.shape[0] and (mask is None or mask[y,x]): img[y,x]=img[y,x]*(1-a)+np.array(col,float)*a
def save(img,name,k=4):
    im=Image.fromarray(np.clip(img,0,255).astype('uint8'));im.save(name+'.png');im.resize((im.width*k,im.height*k),0).save(name+f'@{k}.png')
def hsh(a,b,s=0):
    v=np.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return v-np.floor(v)
