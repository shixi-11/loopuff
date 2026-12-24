from px import *
W,H=240,120;s=Scene();S=M['stone'];ST=M['steel']
def tank(T,yaw,main,k=1.,tur=0,el=4,glowc='lamp',o3=False):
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
g=s.obj();s.box((0,-.5,0),(60,.5,40),S,tex=3,o=g)
mz,dr=tank((-1.7,0,1.5),20,'amber',1.3,tur=8,el=4)
s.lights.append([mz[0]+.5,mz[1]+.1,mz[2]+.5,3.2,.1])
# enemy tank beyond the breach
em,_=tank((8.75,0,-3.5),205,'coral',1.15,tur=-8,el=3,glowc='hot')
# brick wall with a hole blown through it
rng=np.random.default_rng(4);wall=s.obj()
def brick(x,y,z,R=None,o=None): s.box((x,y,z),(.41,.2,.26),M['brick'],R=R,r=.045,tex=5,o=o or s.obj())
wx,wz=5.7,-3.8;ang=10;Rw=rot(ang)
for r in range(6):
    for c in range(-4,7):
        u=(c+(r%2)*.5)*.86;y=.21+r*.42
        top=9 if u<-.9 else 2.9-(u+.9)*1.5 if u<.8 else .35 if u<1.8 else .5
        if y>top+rng.uniform(-.25,.25): continue
        if r==5 and rng.random()<.3: continue
        v=Rw@np.array([u,0,0]);brick(wx+v[0],y,wz+v[2],Rw,wall)
for i in range(9):
    brick(wx+rng.uniform(-1.2,1.2),.18,wz+rng.uniform(.5,2.4),rot(rng.uniform(0,180),rng.uniform(-20,20),rng.uniform(-10,10)))
fly=[]
for i in range(6):
    p=(wx-.2+rng.uniform(-1.3,1.0),2.7+rng.uniform(0,1.5),wz+rng.uniform(.3,1.2));brick(*p,R=rot(*rng.uniform(0,180,3)))
s.lights.append([wx-.5,2.0,wz+1.0,1.8,.1])
# the base being defended: shielded beacon on a stepped plinth
bx,bz=-7.6,-3.2;o=s.obj()
s.box((bx,.25,bz),(1.7,.25,1.7),S,r=.06,o=o,tex=2);s.box((bx,.7,bz),(1.15,.25,1.15),S,r=.06,o=o,tex=2)
for a in(-1,1):
    for b in(-1,1): s.box((bx+a*.85,1.5,bz+b*.85),(.17,.75,.17),S,r=.03,o=s.obj());s.box((bx+a*.85,2.3,bz+b*.85),(.12,.1,.12),M['lamp'],o=s.obj())
s.box((bx,1.75,bz),(.42,.42,.42),M['green'],R=rot(30,35.3,45),r=.03,o=s.obj());s.lights.append([bx,1.6,bz+1.1,.9,.2])
s.cyl((bx,1.0,bz),.4,.1,M['steel'],o=s.obj())
# skyline
rng=np.random.default_rng(9)
for i in range(30):
    x=-30+i*2.2+rng.uniform(-.5,.5);h=rng.uniform(1.,3.4);z=-19-rng.random()*4;o=s.obj()
    s.box((x,h/2,z),(rng.uniform(.7,1.4),h/2,.9),ST,r=.05,o=o,tex=2)
    if rng.random()<.5:s.box((x,h+.7,z),(.1,1.,.1),ST,o=o)
    for q in range(2):
        if rng.random()<.7:s.box((x+rng.uniform(-.5,.5),h*rng.uniform(.3,.8),z+.9),(.12,.25,.06),M['lamp'],o=s.obj())
for x,z in((-11.6,-1.),(1.4,-7.5)):
    o=s.obj();s.cyl((x,.25,z),.32,.25,S,o=o);s.cyl((x,1.9,z),.08,1.7,ST,o=o);s.box((x,4.1,z),(.24,.1,.24),S,o=o);s.box((x,3.65,z),(.17,.38,.17),M['lamp'],o=s.obj());s.lights.append([x,3.3,z+.6,2.6,.3])
bg=sky(W,H,seed=4,hi=4.5,stars=60,power=1.1);ball(bg,161,12,8,'stone',L=(-.75,.4,.3),cut=.02,seed=8)
P,pr,out=shoot(s,W,H,(1.9,4.9,18),(.75,1.75,-1),fov=27,L=(-.45,.75,.65),amb=.3)
def tex(o,mat,prim):
    t=P[np.maximum(prim,0),19];x,y,z=o[...,8],o[...,9],o[...,10];v=np.zeros(prim.shape)
    row=np.floor(z/1.0);sh=(row%2)*.5;cx=np.floor(x/1.9+sh);fx=(x/1.9+sh)%1;fz=z%1
    v+=np.where(t==3,-.3+(hsh(cx,row)-.5)*.12-((fx<.05)|(fz<.09))*.12-np.clip(-z-6,0,12)*.018,0)
    v+=np.where(t==2,(hsh(np.floor(x*1.3),np.floor(y*1.6),3)-.5)*.12,0)
    v+=np.where(t==5,(hsh(prim*1.,prim*0.)-.5)*.26,0)
    u=x*math.cos(math.radians(20))-z*math.sin(math.radians(20));v+=np.where(t==4,np.where((u*3.1)%1<.45,.16,-.03),0)
    return v
img,dep,ob,mat=paint(P,pr,out,bg,tex=tex)
# muzzle flash, tracer, impact
a,b,_=proj(s,mz);e=np.array(mz)+dr*1.0;c,d,_=proj(s,e);ux,uy=(c-a),(d-b);n=math.hypot(ux,uy);ux/=n;uy/=n
glow(img,a+ux*4,b+uy*4,26,(255,190,80),.75)
def star(cx,cy,R,cols,seed):
    rng=np.random.default_rng(seed);ph=rng.random()*6
    for y in range(int(cy-R),int(cy+R)+1):
        for x in range(int(cx-R),int(cx+R)+1):
            if not(0<=x<W and 0<=y<H):continue
            dx,dy=x-cx,y-cy;q=math.hypot(dx,dy);t=math.atan2(dy,dx);rr=R*(.55+.45*abs(math.cos(t*2.5+ph))**2.2)
            k=q/rr
            if k<1: img[y,x]=cols[min(len(cols)-1,int(k*len(cols)))]
F=[(255,250,224),(255,232,150),(250,186,74),(214,106,44)]
for y in range(int(b)-9,int(b)+10):       # flash cone along the barrel
    for x in range(int(a)-4,int(a)+22):
        if not(0<=x<W and 0<=y<H):continue
        l=(x-a)*ux+(y-b)*uy;w=abs(-(x-a)*uy+(y-b)*ux);ww=4.6*math.sin(min(1,max(0,l/15))*math.pi)**.7+(1 if int(l)%3 else 0) if 0<l<15 else 0
        if l>=0 and w<ww: img[y,x]=F[min(3,int(w/ww*2.2+l/15*2))]
star(a+ux*2,b+uy*2,6,F,2)
hx,hy,_=proj(s,(wx-.55,2.0,wz+.4))
line(img,a+ux*15,b+uy*15,hx-4,hy,(255,226,140),.75)
glow(img,hx,hy,24,(255,170,80),.6);star(hx,hy,10,[(255,250,224),(255,232,150),(250,186,74),(222,112,60)],5)
rng=np.random.default_rng(3)
for i in range(26):
    t=rng.uniform(0,6.28);r=rng.uniform(9,22);x,y=int(hx+math.cos(t)*r),int(hy+math.sin(t)*r*.8)
    if 0<=x<W and 0<=y<H: img[y,x]=F[rng.integers(4)]
x,y,_=proj(s,(bx,1.75,bz));glow(img,x,y,17,(130,224,174),.45)
save(img,'tanks')
