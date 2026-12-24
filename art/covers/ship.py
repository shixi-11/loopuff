from px import *
W,H=240,120;s=Scene();MW,MB=M['white'],M['blue']
def V(*a): return np.array(a,float)
def ship(T,R,k):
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
def drone(T,R,k):
    s.frame(T,R,k);o=s.obj();s.sph((0,0,0),(.62,.34,.62),M['coral'],o=o);s.cyl((0,-.02,0),.78,.09,M['steel'],r=.04,o=s.obj())
    s.sph((.42,.12,0),(.22,.16,.22),M['hot'],o=s.obj())
    for q in(-1,1):
        o=s.obj();s.box((.15,0,q*1.0),(.55,.07,.3),M['coral'],R=rot(q*-28),r=.04,o=o);s.box((.62,0,q*1.18),(.28,.05,.09),M['purple'],R=rot(q*-28),r=.03,o=o)
    s.frame()
# yaw turns the nose to the upper right and away from the camera, roll banks it
R=rot(30,0,0)@rot(0,0,16)@rot(0,24,0)
pts,guns,back=ship((-.6,.12,1.0),R,.95)
en=[(4.1,2.35,-7.0),(7.4,1.0,-6.0),(6.9,3.0,-9.4),(10.0,2.0,-8.0)]
for i,e in enumerate(en): drone(e,rot(0,30,0)@rot(212,0,0)@rot(0,0,14)@rot(0,[-10,8,-6,10,4][i],0),1.3)
bg=sky(W,H,seed=21,lo=.2,hi=1.4,stars=120,power=1.)
# drifting nebula dither
yy,xx=np.mgrid[0:H,0:W];neb=np.clip(.55*np.sin(xx/31+yy/17)+.45*np.sin(xx/13-yy/23+2)+.35*np.sin(yy/9+xx/47)-.35,0,1);by=BAY[yy%4,xx%4]
base=(bg.sum(-1)<150);nl=np.floor(neb*1.7+by*.9)
for l,c in((1,(11,33,44)),(2,(17,48,57)),(3,(25,64,70))): bg[(nl==l)&base]=c
def ringst(img,cx,cy,rx,ry,tilt,th):
    # distant ring station: lit deck on the inner far side, shaded hull, window lights
    c,sn=math.cos(tilt),math.sin(tilt);rng=np.random.default_rng(2)
    for y in range(H):
        for x in range(W):
            a=(x-cx)*c+(y-cy)*sn;b=-(x-cx)*sn+(y-cy)*c;q=math.hypot(a/rx,b/ry);w=math.atan2(b/ry,a/rx)
            tt=th*(.45+.55*(math.sin(w)*.5+.5));d=(q-1)*min(rx,ry)*1.
            if abs(d)<tt:
                l=.62-.28*math.sin(w)+(.12 if d<0 else -.16);l+=(hsh(math.floor(w*22),math.floor(d))-.5)*.1
                img[y,x]=RAMPS['stone'][int(np.clip(l*7+BAY[y%4,x%4]*.6,1,7))]
                if d>tt*.35 and math.sin(w)>-.1 and hsh(math.floor(w*40),1)<.3: img[y,x]=(246,189,76)
ringst(bg,52,30,36,11,-.32,2.6)
# planet limb with a lit atmosphere, lower right
PL=hexs('#050f18 #0a1f2a #12343d #1c4c50 #2f6a64 #4f8c78 #86b394')
cx,cy,r=196,206,122
for y in range(H):
    for x in range(W):
        a,b=(x+.5-cx)/r,-(y+.5-cy)/r;q=a*a+b*b
        if q<1:
            n=V(a,b,math.sqrt(1-q));v=max(0,n@(V(-.72,.62,.18)/np.linalg.norm(V(-.72,.62,.18))))
            la=n[1]*8+math.sin(n[0]*7)*.8;v*=1+.16*math.sin(la*2.1)+(.18 if math.sin(n[0]*11+3)*math.sin(n[1]*23+n[0]*5)>.45 else 0)
            bg[y,x]=PL[int(np.clip(v*6.6+(BAY[y%4,x%4]-.5)*.8,0,6))]
            if q>.965 and v>.25: bg[y,x]=(134,196,190) if q>.985 else bg[y,x]*.6+np.array((96,160,158))*.4
        elif q<1.05 and a<.45:
            f=(1.05-q)/.05
            if f>BAY[y%4,x%4]: bg[y,x]=bg[y,x]*.55+np.array((58,122,128))*.45
P,pr,out=shoot(s,W,H,(0,5.2,14.5),(1.0,.55,-1.2),fov=29,L=(-.55,.75,.45),amb=.32)
def tex(o,mat,prim):
    v=np.zeros(prim.shape);return v
img,dep,ob,mat=paint(P,pr,out,bg,tex=tex,contrast=1.0,gamma=.95,dither=.45)
free=pr<0
# engine trails
for p in pts:
    a,b,_=proj(s,p);c,d,_=proj(s,p+back*6.);n=int(math.hypot(c-a,d-b))
    ux,uy=(c-a)/n,(d-b)/n
    for k in range(n):
        f=k/n;wd=2.6*(1-f)**.8
        for w in np.arange(-wd,wd+.01,.5):
            x,y=int(round(a+ux*k-uy*w)),int(round(b+uy*k+ux*w))
            if 0<=x<W and 0<=y<H and (free[y,x] or f<.12) and (1-f)**1.1>BAY[y%4,x%4]*.95:
                e=abs(w)/(wd+.1);img[y,x]=[(244,252,255),(150,222,246),(74,160,206),(38,96,140)][int(min(3,e*1.6+f*3.2))]
    glow(img,a,b,13,(127,212,244),.6)
# paired bolts fired straight ahead from the wing cannons
fw=-back
for i,g in enumerate(guns):
    g=np.array(g)
    for f0,f1 in(((.5,1.9),(3.6,5.0),(7.2,8.6)),((.5,1.9),(3.6,5.0),(7.2,8.6)))[i]:
        x0,y0,_=proj(s,g+fw*f0);x1,y1,_=proj(s,g+fw*f1)
        line(img,x0,y0+1,x1,y1+1,(47,143,192),mask=free);line(img,x0,y0,x1,y1,(222,248,255),mask=free)
F=[(255,250,224),(255,232,150),(250,186,74),(222,102,60)]
hx,hy,_=proj(s,en[0]);hx-=2;hy+=4;glow(img,hx,hy,17,(255,160,90),.6)
rng=np.random.default_rng(3)
for y in range(int(hy)-8,int(hy)+9):
    for x in range(int(hx)-8,int(hx)+9):
        q=math.hypot(x-hx,y-hy);t=math.atan2(y-hy,x-hx);rr=8*(.5+.5*abs(math.cos(t*2+.5))**2.4)
        if q<rr: img[y,x]=F[int(q/rr*4)]
for i in range(18):
    t=rng.uniform(0,6.28);r=rng.uniform(8,17);x,y=int(hx+math.cos(t)*r),int(hy+math.sin(t)*r)
    if 0<=x<W and 0<=y<H: img[y,x]=F[rng.integers(4)]
save(img,'flight')
