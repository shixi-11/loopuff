import fast,sys,json
from px import *
W,H=240,120
def build(arms='down',flag=False):
    s=Scene();st=M['stone'];stl=M['steel'];wh=M['white']
    # paved terrace
    g=s.obj();s.box((0,-.5,0),(30,.5,9),st,tex=3,o=g)
    # low wall along the back edge
    o=s.obj();s.box((0,.16,-4.6),(30,.34,.3),st,r=.04,tex=2,o=o)
    # skyline
    rng=np.random.default_rng(9)
    for i in range(24):
        x=-17+i*1.5+rng.uniform(-.3,.3);h=rng.uniform(1.,3.6)*(1 if abs(x-1)>4 else .62);o=s.obj();z=-10-rng.random()*2
        s.box((x,h/2-.8,z),(rng.uniform(.45,.85),h/2+.5,.7),stl,r=.04,o=o,tex=2)
        if rng.random()<.5:s.box((x,h+.1,z),(.05,.55,.05),stl,o=o)
        if rng.random()<.8:s.box((x+rng.uniform(-.2,.2),h*.6-.3,z+.72),(.08,.15,.05),M['lamp'],o=s.obj())
    # lamp post
    for x,z in((-5.5,-1.6),):
        o=s.obj();s.cyl((x,.12,z),.32,.14,st,o=o,r=.04);s.cyl((x,1.7,z),.08,1.6,stl,o=o);s.box((x,3.86,z),(.34,.09,.34),st,o=o,r=.03);s.box((x,3.1,z),(.3,.07,.3),st,o=o)
        s.box((x,3.48,z),(.2,.3,.2),M['lamp'],o=s.obj());s.lights.append([x,3.4,z+.5,2.6,.3])
    # planters
    for x,z,n in((-3.7,-2.9,3),(7.0,-2.4,4)):
        o=s.obj();s.box((x,.3,z),(.95,.32,.42),st,r=.06,tex=2,o=o);o=s.obj();r2=np.random.default_rng(n)
        for i in range(6):s.sph((x-.72+i*.29,.78+r2.random()*.22,z+r2.uniform(-.12,.2)),.31,M['leaf'],o=o)
    # mailbox: stone foot, short post, amber box with a window and a coral lid
    am=M['amber'];s.frame((-1.4,0,.1),rot(yaw=24))
    o=s.obj();s.box((0,.12,0),(.72,.13,.55),st,r=.05,tex=2,o=o);s.box((0,.6,0),(.2,.5,.2),stl,o=o)
    Rz=rot(pitch=90);w=1.;y=1.95;d=.78
    def arch(k,zc,dep,m,o,lo=0.):
        s.box((0,y-.36+lo/2,zc),(w-k,.44-lo/2,dep),m,r=.02,o=o);s.cyl((0,y,zc),w-k,dep,m,R=Rz,r=.02,o=o)
    o=s.obj();arch(0,0,d,am,o)
    o=s.obj();arch(-.07,d-.04,.07,M['coral'],o)
    o=s.obj();arch(.12,d+.02,.06,M['dark'],o,lo=.1)
    o=s.obj();s.box((0,y-.88,d+.26),(.92,.05,.26),M['coral'],R=rot(pitch=16),o=o)
    fx=1.12;o=s.obj()
    if flag:s.box((fx,2.2,.1),(.06,.75,.07),stl,o=o);s.box((fx,2.78,.42),(.06,.22,.34),M['blue'],o=s.obj())
    else:s.box((fx,1.5,.5),(.06,.06,.45),stl,o=o);s.box((fx,1.42,1.05),(.06,.28,.24),M['blue'],o=s.obj())
    s.boxc=s.T+s.M@np.array((0,y-.1,d+.1));s.frame()
    # little robot
    x=2.35;z=.7;s.frame((x,0,z),rot(yaw=-14),1.)
    o=s.obj()
    for a in(-1,1):s.box((a*.27,.13,.06),(.2,.14,.28),stl,r=.08,o=o);s.cyl((a*.24,.36,0),.1,.18,stl,o=o)
    o=s.obj();s.box((0,.86,0),(.5,.42,.36),wh,r=.2,o=o)
    s.box((0,.86,.34),(.2,.15,.05),M['blue'],r=.04,o=s.obj())
    o=s.obj()
    for a in(-1,1):
        if arms=='up':s.cap((a*.52,1.08,.05),(a*.86,1.72,.12),.12,wh,o=o);s.sph((a*.92,1.86,.13),.17,M['blue'],o=s.obj())
        else:s.cap((a*.55,1.05,.05),(a*.68,.62,.16),.12,wh,o=o);s.sph((a*.69,.48,.18),.16,M['blue'],o=s.obj())
    o=s.obj();s.box((0,1.92,0),(.78,.58,.5),wh,r=.24,o=o)
    s.box((0,1.88,.46),(.6,.38,.08),M['dark'],r=.1,o=s.obj())
    o=s.obj()
    for a in(-1,1):s.box((a*.82,1.9,0),(.1,.2,.2),M['blue'],r=.05,o=o)
    s.cyl((0,2.68,0),.04,.24,stl,o=s.obj());s.sph((0,2.98,0),.13,M['lamp'],o=s.obj())
    s.frame()
    # result board
    x=5.35;z=-.3
    o=s.obj();s.box((x,.12,z),(1.0,.14,.5),st,r=.05,tex=2,o=o)
    for a in(-1,1):s.box((x+a*.62,.62,z),(.11,.5,.11),stl,o=o)
    o=s.obj();s.box((x,2.0,z),(1.32,.98,.2),st,r=.06,tex=2,o=o)
    s.box((x,2.0,z+.2),(1.12,.78,.05),M['dark'],o=s.obj())
    for a in(-1,1):s.sph((x+a*1.15,3.1,z),.1,M['lamp'],o=s.obj())
    return s
def tex(o,mat,prim):
    t=P[np.maximum(prim,0),19];x,y,z=o[...,8],o[...,9],o[...,10];v=np.zeros(prim.shape)
    row=np.floor(z/1.15);cx=np.floor(x/1.9+(row%2)*.5);fx=(x/1.9+(row%2)*.5)%1;fz=(z/1.15)%1
    v+=np.where(t==3,-.3+(hsh(cx,row)-.5)*.13-((fx<.045)|(fz<.09))*.1-np.clip(np.abs(x-.5)-4,0,8)*.02,0)
    v+=np.where(t==2,(hsh(np.floor(x*1.3),np.floor(y*1.6),3)-.5)*.1,0);return v
def go(name,**k):
    global P
    s=build(**k);bg=sky(W,H,seed=21,hi=2.6,stars=46);ball(bg,196,20,11,'stone',L=(-.75,.5,.25),cut=.02)
    P,pr,out=shoot(s,W,H,(0,3.3,17),(0,2.05,0),fov=24.6,L=(-.55,.72,.62),amb=.34)
    img,*_=paint(P,pr,out,bg,tex=tex,contrast=1.08,gamma=.92,dither=.4)
    for p in((-5.5,3.48,-1.6),):
        a,b,_=proj(s,p);glow(img,a,b,15,(246,189,76),.5)
    save(img,name);return s,img
if __name__=='__main__':
    s,a=go('mb0');_,b=go('mb1',arms='up',flag=True)
    pts=dict(window=tuple(s.boxc),face=(2.35-.29,1.88,1.22),hands=(2.35,2.6,.9),board=[(4.23,2.78,-.05),(6.47,1.22,-.05)],antenna=(2.35,2.98,.7))
    for k,v in pts.items():print(k,[tuple(round(q,1) for q in proj(s,p)[:2]) for p in (v if isinstance(v,list) else [v])])
    d=(np.abs(a-b).sum(2)>0);ys,xs=np.where(d);print(xs.min(),xs.max(),ys.min(),ys.max())
