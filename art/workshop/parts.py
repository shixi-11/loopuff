# Shared subjects and effects for the covers and the workshop bands.
import os,sys
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","covers"))
from px import *
ST=M['steel'];S=M['stone'];MW,MB=M['white'],M['blue']
def tank(s,T,yaw,main,k=1.,tur=0,el=4,glowc='lamp',o3=False):
    # x = forward, y = up, z = right hand side
    s.frame(T,rot(yaw),k);tr=M['dark'];mm=M[main]
    for sd_ in(-1,1):
        o=s.obj();z=sd_*1.06
        s.box((0,.42,z),(1.55,.36,.32),tr,r=.3,o=o,tex=4);s.box((0,.36,z),(1.15,.34,.33),tr,r=.1,o=o,tex=4)
        for i in range(-2,3): # road wheels
            ow=s.obj();s.cyl((i*.56,.33,z+sd_*.27),.25,.1,M['steel'],R=rot(0,90),r=.03,o=ow);s.cyl((i*.56,.33,z+sd_*.36),.1,.05,mm,R=rot(0,90),o=ow)
        of=s.obj();s.box((-.05,.86,z),(1.72,.06,.4),mm,r=.03,o=of);s.box((1.68,.76,z),(.2,.05,.38),mm,R=rot(0,0,-32),r=.03,o=of)
        s.box((-.75,1.0,z*1.02),(.42,.1,.22),mm,r=.03,o=s.obj());s.box((.55,.98,z*1.02),(.3,.08,.2),ST,r=.03,o=s.obj())
        s.sph((1.52,1.02,sd_*.78),.12,M[glowc],o=s.obj())
    o=s.obj();s.box((-.1,.78,0),(1.55,.34,.78),mm,r=.06,o=o);s.box((1.32,.72,0),(.42,.26,.76),mm,R=rot(0,0,-24),r=.05,o=o)
    s.box((-1.5,.95,0),(.2,.22,.6),ST,r=.03,o=s.obj())
    for z in(-.35,0,.35): s.box((-1.05,1.13,z),(.28,.025,.1),tr,o=s.obj())
    s.frame(np.array(T)+k*(rot(yaw)@np.array([.0,0,0])),rot(yaw+tur),k)
    o=s.obj();s.cyl((-.1,1.2,0),.72,.08,ST,o=o)
    o=s.obj();s.box((-.1,1.48,0),(.78,.27,.68),mm,r=.16,o=o);s.box((-.85,1.5,0),(.28,.2,.5),mm,r=.08,o=o);s.box((.55,1.46,0),(.32,.2,.36),mm,r=.1,o=o)
    R=rot(0,0,el);a=np.array([.8,1.48,0]);d=R@np.array([1.,0,0])
    o=s.obj();s.cap(a,a+d*1.55,.115,mm,o=o);s.cap(a+d*.0,a+d*.35,.19,mm,o=o)
    o=s.obj();s.cap(a+d*1.5,a+d*1.78,.18,ST,o=o)
    muzzle=s.T+s.S*(s.M@(a+d*2.0))
    o=s.obj();s.cyl((-.3,1.8,.22),.26,.07,mm,r=.03,o=o);s.cyl((-.3,1.88,.22),.17,.05,ST,o=o)
    s.box((.12,1.8,-.3),(.13,.09,.13),ST,r=.02,o=s.obj());s.box((.24,1.81,-.3),(.03,.05,.09),M['cyan'],o=s.obj())
    o=s.obj();s.cap((-.75,1.7,-.4),(-.95,2.75,-.4),.025,ST,o=o);s.sph((-.95,2.78,-.4),.07,M[glowc],o=s.obj())
    d=s.M@d;s.frame();return muzzle,d
def V(*a): return np.array(a,float)
def ship(s,T,R,k):
    # forward = +x, up = +y, right = +z
    s.frame(T,R,k)
    o=s.obj();s.box((.1,0,0),(1.5,.3,.42),MW,r=.22,o=o);s.box((1.75,-.02,0),(.55,.2,.28),MW,r=.17,o=o);s.box((2.45,-.05,0),(.5,.1,.14),MW,r=.09,o=o)
    s.box((-.9,.12,0),(.7,.3,.5),MB,r=.12,o=s.obj())
    s.sph((.85,.3,0),(.62,.27,.25),M['steel'],o=s.obj());s.sph((1.0,.44,.02),(.26,.1,.09),M['cyan'],o=s.obj());s.box((.05,.36,0),(.5,.12,.17),MB,r=.08,o=s.obj())
    for q in(-1,1):
        o=s.obj()
        for i in range(26): # swept wing out of tapering ribs
            f=i/25;s.box((-.35-f*.85,-.08-f*.05,q*(.45+f*1.8)),(.82-f*.45,.075-f*.02,.05),MW,r=.02,o=o)
        o=s.obj()
        for i in range(12): f=i/11;s.box((-.72-f*.36,.0-f*.02,q*(1.15+f*.5)),(.2,.04,.04),M['amber'],o=o)
        o=s.obj();s.cap(V(-1.6,-.12,q*2.3),V(.35,-.12,q*2.3),.1,MB,o=o);s.cap(V(.3,-.12,q*2.3),V(.62,-.12,q*2.3),.055,M['steel'],o=o)
        o=s.obj();s.box((-1.35,.55,q*.55),(.34,.42,.06),MW,R=rot(0,q*18,0),r=.03,o=o);s.box((-1.45,.95,q*.68),(.26,.09,.07),M['amber'],R=rot(0,q*18,0),r=.02,o=o)
        o=s.obj();s.cyl((-1.55,.05,q*.42),.27,.42,M['steel'],R=rot(0,0,90),r=.05,o=o);s.cyl((-1.98,.05,q*.42),.19,.05,M['cyan'],R=rot(0,0,90),o=s.obj())
    pts=[s.T+k*(R@V(-2.05,.05,q*.42)) for q in(-1,1)];guns=[s.T+k*(R@V(.95,-.12,q*2.3)) for q in(-1,1)];back=R@V(-1.,0,0)
    s.frame();return pts,guns,back
def drone(s,T,R,k):
    s.frame(T,R,k);o=s.obj();s.sph((0,0,0),(.62,.34,.62),M['coral'],o=o);s.cyl((0,-.02,0),.78,.09,M['steel'],r=.04,o=s.obj())
    s.sph((.42,.12,0),(.22,.16,.22),M['hot'],o=s.obj())
    for q in(-1,1):
        o=s.obj();s.box((.15,0,q*1.0),(.55,.07,.3),M['coral'],R=rot(q*-28),r=.04,o=o);s.box((.62,0,q*1.18),(.28,.05,.09),M['purple'],R=rot(q*-28),r=.03,o=o)
    s.frame()
FIRE=[(255,250,224),(255,232,150),(250,186,74),(222,106,54)]
def star(img,cx,cy,R,cols=FIRE,seed=2,p=2.5):
    H,W,_=img.shape;ph=np.random.default_rng(seed).random()*6
    for y in range(int(cy-R),int(cy+R)+2):
        for x in range(int(cx-R),int(cx+R)+2):
            if not(0<=x<W and 0<=y<H):continue
            q=math.hypot(x-cx,y-cy);t=math.atan2(y-cy,x-cx);rr=R*(.55+.45*abs(math.cos(t*p+ph))**2.2)
            if q<rr: img[y,x]=cols[min(len(cols)-1,int(q/rr*len(cols)))]
def sparks(img,cx,cy,r0,r1,n,cols=FIRE,seed=3,sq=.8):
    H,W,_=img.shape;rng=np.random.default_rng(seed)
    for _ in range(n):
        t=rng.uniform(0,6.28);r=rng.uniform(r0,r1);x,y=int(cx+math.cos(t)*r),int(cy+math.sin(t)*r*sq)
        if 0<=x<W and 0<=y<H: img[y,x]=cols[rng.integers(len(cols))]
def skyline(s,z,x0,x1,step,seed,hh=(1.,3.4),lit=.7):
    rng=np.random.default_rng(seed);x=x0
    while x<x1:
        h=rng.uniform(*hh);zz=z-rng.random()*4;o=s.obj()
        s.box((x,h/2,zz),(rng.uniform(.7,1.4),h/2,.9),ST,r=.05,o=o,tex=2)
        if rng.random()<.5:s.box((x,h+.7,zz),(.1,1.,.1),ST,o=o)
        for q in range(2):
            if rng.random()<lit:s.box((x+rng.uniform(-.5,.5),h*rng.uniform(.3,.8),zz+.9),(.12,.25,.06),M['lamp'],o=s.obj())
        x+=step+rng.uniform(-.5,.5)
def lamp(s,x,z,h=3.6,k=1.):
    o=s.obj();s.cyl((x,.25,z),.32,.25,S,o=o);s.cyl((x,h/2,z),.08,h/2,ST,o=o);s.box((x,h+.45,z),(.24,.1,.24),S,o=o)
    s.box((x,h,z),(.17,.38,.17),M['lamp'],o=s.obj());s.lights.append([x,h-.2,z+.6,2.4*k,.3])
def tiles(w=1.9,d=1.,dark=-.28,far=.018):
    def f(o,mat,prim,P):
        t=P[np.maximum(prim,0),19];x,y,z=o[...,8],o[...,9],o[...,10];v=np.zeros(prim.shape)
        row=np.floor(z/d);sh=(row%2)*.5;cx=np.floor(x/w+sh);fx=(x/w+sh)%1;fz=(z/d)%1
        v+=np.where(t==3,dark+(hsh(cx,row)-.5)*.12-((fx<.05)|(fz<.09))*.12-np.clip(-z-6,0,12)*far,0)
        v+=np.where(t==2,(hsh(np.floor(x*1.3),np.floor(y*1.6),3)-.5)*.12,0)
        v+=np.where(t==5,(hsh(prim*1.,prim*0.)-.5)*.26,0)
        return v
    return f
