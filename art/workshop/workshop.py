# Workshop bands (240 x 80) and matching small pictures (96 x 40), one function per game.
import sys
from parts import *
def finish(s,W,H,cam,at,fov,bg,L=(-.45,.75,.65),amb=.3,tx=None,**k):
    P,pr,out=shoot(s,W,H,cam,at,fov=fov,L=L,amb=amb)
    img,dep,ob,mat=paint(P,pr,out,bg,tex=(lambda o,m,p:tx(o,m,p,P)) if tx else None,**k)
    return img,dep,pr
def snake(W,H,small):
    s=Scene();g=s.obj();s.box((0,-.5,-6),(40,.5,16),S,tex=3,o=g)
    T=M['teal'];pts=[(-7.4,-1.3),(-6.4,-1.3),(-5.4,-1.3),(-5.4,-.1),(-5.4,1.1),(-4.35,1.1),(-3.3,1.1),(-2.25,1.1),(-1.2,1.1),(-1.2,-.1),(-1.2,-1.3),(-.15,-1.3),(.9,-1.3),(.9,-.1),(.9,1.0),(1.95,1.0)]
    o=s.obj()
    for i,(x,z) in enumerate(pts):
        r=.3+.17*min(1,i/4)
        s.box((x,.44,z),(r,r*.92,r),T,r=.16,o=s.obj())
        if i: 
            a=pts[i-1];s.box(((x+a[0])/2,.36,(z+a[1])/2),(.24,.26,.24),T,r=.06,o=o)
    hx,hz=3.15,1.0;o=s.obj();s.box((hx,.66,hz),(.7,.6,.62),T,r=.22,o=o);s.box((hx+.6,.46,hz),(.36,.34,.46),T,r=.14,o=o)
    for q in(-1,1):
        s.sph((hx+.2,1.16,hz+q*.38),(.25,.26,.24),M['white'],o=s.obj());s.sph((hx+.3,1.24,hz+q*.38+.16),(.15,.17,.13),M['dark'],o=s.obj())
    s.box((hx+1.12,.36,hz+.05),(.26,.05,.07),M['coral'],o=s.obj())
    fx,fz=5.75,1.0;o=s.obj()
    s.sph((fx-.16,.62,fz),(.46,.52,.5),M['amber'],o=o);s.sph((fx+.16,.62,fz),(.46,.52,.5),M['amber'],o=o)
    s.cap((fx,1.1,fz),(fx+.08,1.42,fz),.06,M['wood'],o=s.obj());s.box((fx+.34,1.36,fz),(.3,.06,.16),M['leaf'],R=rot(0,0,24),r=.05,o=s.obj())
    s.lights.append([fx-.4,1.6,fz+1.6,1.6,.2])
    for i in range(-9,10): # low garden wall
        o=s.obj();s.box((i*1.9,.45,-4.4),(.9,.45,.4),S,r=.06,tex=2,o=o)
        if i%3==0: s.box((i*1.9,.85,-4.4),(.45,.85,.55),S,r=.06,tex=2,o=o);s.box((i*1.9,1.86,-4.4),(.2,.18,.2),M['lamp'],o=s.obj());s.lights.append([i*1.9,1.8,-3.6,.9,.2])
        else:
            rng=np.random.default_rng(i+30)
            for j in range(5): s.sph((i*1.9-.8+j*.4,1.0+rng.random()*.25,-4.5),.4,M['leaf'],o=o if j<0 else s.oid)
    skyline(s,-15,-26,27,2.3,9,(1.,2.8))
    bg=sky(W,H,seed=8,hi=4,stars=50,power=1.1)
    if not small: ball(bg,200,12,9,'stone',L=(-.75,.4,.3),cut=.02,seed=8)
    cam=((2.4,7.4,13.2),(.1,.5,-.55),19.5) if not small else ((4.9,3.8,9.6),(3.75,.72,.5),18)
    img,dep,pr=finish(s,W,H,*cam,bg,tx=tiles(1.5,1.2,-.2),contrast=.95,gamma=.95,dither=.4)
    a,b,_=proj(s,(fx,.7,fz));glow(img,a,b,15 if small else 14,(255,206,110),.35)
    return img
def astronaut(s,T,yaw,k):
    s.frame(T,rot(yaw),k);o=s.obj()            # faces +x, both hands on the crate
    s.box((0,1.12,0),(.3,.38,.36),MW,r=.14,o=o);s.sph((.06,1.78,0),(.38,.37,.37),MW,o=o)
    s.sph((.24,1.8,0),(.27,.25,.29),M['steel'],o=s.obj());s.sph((.42,1.9,.1),(.1,.07,.09),M['cyan'],o=s.obj())
    s.box((-.42,1.2,0),(.18,.36,.28),MB,r=.07,o=s.obj());s.box((-.6,1.3,0),(.04,.08,.16),M['lamp'],o=s.obj())
    for q in(-1,1):
        s.cap((.05,1.34,q*.36),(.62,1.22,q*.34),.12,MW,o=s.obj());s.sph((.72,1.2,q*.33),.14,M['amber'],o=s.obj())
        f=q*.34;o2=s.obj();s.cap((0,.78,q*.17),(-.08+f*.6,.42,q*.18),.15,MW,o=o2);s.cap((-.08+f*.6,.42,q*.18),(-.22+f*1.1,.16,q*.18),.14,MW,o=o2)
        s.box((-.14+f*1.1,.09,q*.18),(.22,.09,.13),ST,r=.05,o=s.obj())
    s.frame()
def crate(s,c,h=.62,m='wood'):
    x,y,z=c;W_=M[m];s.box((x,y,z),(h*.93,h*.93,h*.93),W_,o=s.obj(),tex=6)
    o=s.obj()
    for a in(-1,1):
        for b in(-1,1):
            e=h*.88;s.box((x+a*e,y,z+b*e),(h*.13,h,h*.13),W_,o=o);s.box((x,y+a*e,z+b*e),(h,h*.13,h*.13),W_,o=o);s.box((x+a*e,y+b*e,z),(h*.13,h*.13,h),W_,o=o)
    s.box((x,y,z+h*.93),(h*1.12,h*.12,h*.06),W_,R=rot(0,0,45),o=s.obj());s.box((x+h*.93,y,z),(h*.06,h*.12,h*1.12),W_,R=rot(0,45,0),o=s.obj())
def pad(s,x,z,on='mint'):
    o=s.obj();s.box((x,.03,z),(.72,.04,.72),ST,r=.02,o=o)
    for a in(-1,1): s.box((x+a*.56,.09,z),(.06,.03,.62),M[on],o=s.obj());s.box((x,.09,z+a*.56),(.62,.03,.06),M[on],o=s.obj())
    s.box((x,.09,z),(.16,.03,.16),M[on],R=rot(45),o=s.obj());s.lights.append([x,1.1,z,.8,.2])
def sokoban(W,H,small):
    s=Scene();g=s.obj();s.box((0,-.5,-6),(40,.5,16),S,tex=3,o=g)
    crate(s,(.35,.66,.5),.66);astronaut(s,(-1.35,0,.5),0,1.08);pad(s,2.9,.5)
    pad(s,5.4,-1.0);crate(s,(5.4,.72,-1.0),.62)
    for x,y,z in((-7.3,.62,-1.4),(-5.95,.62,-1.6),(-6.6,1.86,-1.5),(-8.7,.62,-1.2),(8.6,.62,-1.8),(9.95,.62,-1.6),(9.2,1.86,-1.7),(-10.1,.62,-1.6)): crate(s,(x,y,z),.62)
    for i in range(-8,9): # warehouse wall with pillars and lit hatches
        o=s.obj();s.box((i*2.,1.7,-4.2),(.98,1.7,.4),S,r=.05,tex=2,o=o)
        if i%2==0: s.box((i*2.,1.9,-3.9),(.3,1.9,.45),S,r=.05,tex=2,o=s.obj());s.box((i*2.,2.75,-3.42),(.11,.34,.05),M['lamp'],o=s.obj());s.lights.append([i*2.,2.7,-2.6,1.2,.2])
        else: s.box((i*2.,1.5,-3.8),(.62,.85,.08),ST,r=.03,o=s.obj())
    s.box((0,3.62,-4.),(18,.18,.75),S,o=s.obj(),tex=2)
    bg=sky(W,H,seed=8,hi=3,stars=40)
    cam=((1.2,5.4,13.6),(.25,1.02,-.5),19) if not small else ((2.0,3.6,9.6),(.45,.92,.3),17.5)
    img,dep,pr=finish(s,W,H,*cam,bg,tx=tiles(1.6,1.6,-.3),L=(-.4,.8,.7))
    for x,z in((2.9,.5),(5.4,-1.)):
        a,b,_=proj(s,(x,.15,z));glow(img,a,b,15,(143,232,196),.4)
    return img
def breakout(W,H,small):
    s=Scene();rng=np.random.default_rng(5);R=[('coral',2),('amber',1),('teal',0),('purple',-1)]
    gone={(0,6),(-1,6),(-1,5),(0,5),(-1,7),(1,6)}
    for m,r in R:
        for c in range(-7,8):
            if (r,c+4) in gone and m!='coral': continue
            s.box((c*1.86+(.0),4.0+r*.92,0),(.86,.38,.42),M[m],r=.09,o=s.obj())
    for i in range(12): # the brick that has just been hit
        s.box((3.9+rng.uniform(-1.4,1.2),3.0+rng.uniform(-.8,.8),rng.uniform(-.2,1.3)),(rng.uniform(.1,.24),)*3,M['purple' if i%2 else 'teal'],R=rot(*rng.uniform(0,180,3)),r=.02,o=s.obj())
    bx,by=3.3,1.75;s.sph((bx,by,.2),.4,M['lamp'],o=s.obj());s.lights.append([bx,by,1.2,2.,.2]);s.lights.append([bx+.3,by+.9,.9,1.4,.1])
    px_,py=-.6,-1.55;o=s.obj();s.box((px_,py,.2),(1.75,.3,.5),MW,r=.24,o=o);s.box((px_,py,.2),(1.0,.33,.53),MB,r=.1,o=s.obj())
    for q in(-1,1): s.box((px_+q*1.45,py,.2),(.12,.34,.54),M['amber'],r=.04,o=s.obj())
    s.box((px_,py-.36,.2),(1.1,.08,.3),M['cyan'],o=s.obj())
    for q in(-1,1):
        x=q*14.6;o=s.obj();s.box((x,1.6,-.2),(.5,5.4,.7),S,r=.06,tex=2,o=o)
        for y in(-1.2,1.2,3.6): s.box((x-q*.1,y,.55),(.14,.5,.06),M['lamp'],o=s.obj())
        s.lights.append([x-q*1.2,1.4,1.4,2.,.3])
    bg=sky(W,H,seed=14,hi=1.6,stars=110,power=1.)
    if not small: ball(bg,34,66,26,hexs('#050f18 #0a1f2a #12343d #1c4c50 #2f6a64 #4f8c78 #86b394'),L=(.5,.7,.3),seed=4,crat=0,bands=.18)
    cam=((-2.2,.2,23),(.0,1.75,0),20) if not small else ((.2,.0,20),(1.1,1.05,0),20.5)
    img,dep,pr=finish(s,W,H,*cam,bg,L=(-.5,.72,.6),amb=.36,contrast=1.02,gamma=.92,dither=.4)
    x0,y0,_=proj(s,(px_+.3,py+.4,.2));x1,y1,_=proj(s,(bx,by,.2));n=int(math.hypot(x1-x0,y1-y0))
    for k in range(n):
        f=k/n
        for w in(-1,0,1):
            x,y=int(round(x0+(x1-x0)*f-w*.8)),int(round(y0+(y1-y0)*f+w*.6))
            if 0<=x<W and 0<=y<H and pr[y,x]<0 and f**1.4*(1 if w==0 else .55)>BAY[y%4,x%4]: img[y,x]=[(176,106,26),(246,189,76),(255,232,150)][int(min(2,f*3))]
    glow(img,x1,y1,13,(255,216,120),.55)
    a,b,_=proj(s,(3.75,2.75,.4));star(img,a,b,5 if not small else 5,seed=4);sparks(img,a,b,6,15,22,seed=6)
    return img
def cube(s,x,y,m,o,z=0): s.box((x,y+.5,z),(.485,.485,.485),M[m],r=.09,tex=1,o=o)
def blocks(W,H,small):
    s=Scene();n=10
    def put(cs,m):
        o=s.obj()
        for x,y in cs: cube(s,x-4.5,y,m,o)
    put([(0,0),(1,0),(0,1),(1,1)],'coral');put([(2,0),(3,0),(4,0),(3,1)],'purple');put([(5,0),(6,0),(7,0),(8,0)],'blue');put([(9,0),(9,1),(8,1)],'green')
    put([(0,3),(0,4),(1,3)],'green');put([(8,3),(9,3),(9,4)],'purple');put([(6,3),(7,3),(6,4),(5,3)],'coral')
    o=s.obj()
    for x in range(n): s.box((x-4.5,2.5,0),(.485,.485,.5),M['lamp'],r=.09,o=s.obj())   # the full row turns to light
    for x in(-4.2,-1.4,1.4,4.2): s.lights.append([x,2.5,2.,1.5,.1])
    for cx in(2,4,5,7,4,2): pass
    put([(2,1),(4,1),(5,1),(6,1),(7,1)],'teal')
    o=s.obj()
    for x,y in((2,5.6),(3,5.6),(4,5.6),(4,6.6)): cube(s,x-4.5,y,'amber',o)
    o=s.obj();s.box((0,-.28,0),(6.4,.28,1.15),S,r=.05,tex=2);s.box((0,-.16,0),(5.6,.17,1.2),ST,o=s.obj())
    for q in(-1,1):
        x=q*5.95;o=s.obj();s.box((x,2.9,0),(.52,3.1,.6),S,r=.06,tex=2,o=o);s.box((x,.35,0),(.75,.5,.85),S,r=.07,tex=2,o=o);s.box((x,6.1,0),(.75,.42,.85),S,r=.07,tex=2,o=o)
        s.box((x,7.0,0),(.14,.6,.14),S,o=o);s.sph((x,7.6,0),.18,M['lamp'],o=s.obj())
        for y in(1.8,4.2): s.box((x,y,.6),(.15,.5,.06),M['lamp'],o=s.obj())
    g=s.obj();s.box((0,-1.05,-6),(50,.5,14),S,tex=3,o=g)
    for x,z in((-9.6,.6),(9.6,.3),(-15.6,-.6),(15.4,-.8)):
        o=s.obj();s.box((x,-.2,z),(1.3,.42,.6),S,r=.06,tex=2,o=o);o=s.obj();rng=np.random.default_rng(int(abs(x)*10))
        for i in range(8): s.sph((x-1.05+i*.3,.4+rng.random()*.35,z+rng.uniform(-.2,.25)),.4,M['leaf'],o=o)
    for x in(-12.4,12.4): lamp(s,x,.8,3.4)
    skyline(s,-11,-34,35,2.4,12,(1.4,4.2))
    bg=sky(W,H,seed=11,hi=3,stars=80)
    if not small: ball(bg,36,16,11,'stone',L=(-.75,.5,.25),cut=.02)
    cam=((4.0,6.2,22),(0,3.45,0),21.5) if not small else ((2.6,4.6,17),(-.9,4.05,0),20.5)
    def tx(o,m,p,P):
        v=tiles(1.7,.8,-.2)(o,m,p,P);t=P[np.maximum(p,0),19];u,w=(o[...,8]%1)-.5,(o[...,9]%1)-.5
        return v+np.where((t==1)&(o[...,7]>.8)&(np.maximum(abs(u),abs(w))<.27),.05,0)
    img,dep,pr=finish(s,W,H,*cam,bg,tx=tx,contrast=1.08,gamma=.95,dither=.4,L=(-.62,.62,.62))
    rng=np.random.default_rng(4)
    x0,y0,_=proj(s,(-5,3.02,.5));x1,y1,_=proj(s,(5,2.0,.5))
    for i in range(46 if not small else 26):
        x=rng.uniform(x0,x1);y=(y0+y1)/2+rng.normal()*7;xi,yi=int(x),int(y)
        if 0<=xi<W and 0<=yi<H: img[yi,xi]=FIRE[rng.integers(3)]
    for q in(-1,1):
        a,b,_=proj(s,(q*5.2,2.5,.5));glow(img,a,b,12,(255,232,150),.8);star(img,a,b,6,seed=5+q,p=2)
    for wx,l in((-2.85,8),(-2.3,11),(-1.6,6),(-.8,9)):
        x,y,_=proj(s,(wx,6.7 if wx<-1 else 7.7,0))
        for k in range(l):
            yy=int(y)-1-k
            if 0<=yy<H and pr[yy,int(x)]<0: img[yy,int(x)]=img[yy,int(x)]*(k/l)+np.array([255,223,140])*(1-k/l)
    return img
def tanks(W,H,small):
    s=Scene();g=s.obj();s.box((0,-.5,-8),(60,.5,20),S,tex=3,o=g)
    mz,dr=tank(s,(-.6,0,1.0),-30,'amber',1.3,tur=12,el=3)
    s.lights.append([mz[0]+.4,mz[1]+.1,mz[2]+.5,2.6,.1])
    bx,bz=-6.4,-2.2;o=s.obj()
    s.box((bx,.25,bz),(1.7,.25,1.7),S,r=.06,o=o,tex=2);s.box((bx,.7,bz),(1.15,.25,1.15),S,r=.06,o=o,tex=2)
    for a in(-1,1):
        for b in(-1,1): s.box((bx+a*.85,1.5,bz+b*.85),(.17,.75,.17),S,r=.03,o=s.obj());s.box((bx+a*.85,2.3,bz+b*.85),(.12,.1,.12),M['lamp'],o=s.obj())
    s.box((bx,1.75,bz),(.42,.42,.42),M['green'],R=rot(30,35.3,45),r=.03,o=s.obj());s.lights.append([bx,1.6,bz+1.1,.9,.2])
    rng=np.random.default_rng(4)
    def wall(wx,wz,ang,cols,top,seed):
        Rw=rot(ang);rg=np.random.default_rng(seed);o=s.obj()
        for r in range(5):
            for c in range(cols):
                if r>=top(c): continue
                u=(c-cols/2+(r%2)*.5)*.86;v=Rw@np.array([u,0,0]);s.box((wx+v[0],.21+r*.42,wz+v[2]),(.41,.2,.26),M['brick'],R=Rw,r=.045,tex=5,o=o)
    wall(-11.4,.4,8,7,lambda c:4,1);wall(5.2,-3.6,6,7,lambda c:[5,5,4,4,2,1,1][c],2);wall(11.6,-1.2,-14,8,lambda c:[1,2,4,5,5,5,5,5][c],3)
    for i in range(9): s.box((8.+rng.uniform(-1.3,1.6),.2,-2.4+rng.uniform(-.6,1.8)),(.41,.2,.26),M['brick'],R=rot(rng.uniform(0,180),0,rng.uniform(-9,9)),r=.045,tex=5,o=s.obj())
    tank(s,(8.6,0,-7.6),238,'coral',1.05,tur=0,el=3,glowc='hot');tank(s,(13.6,0,-9.8),225,'coral',1.0,tur=-6,el=2,glowc='hot')
    skyline(s,-19,-34,36,2.2,9)
    lamp(s,-3.6,-6.4,3.6)
    bg=sky(W,H,seed=4,hi=4.5,stars=60,power=1.1)
    if not small: ball(bg,96,11,8,'stone',L=(-.75,.4,.3),cut=.02,seed=8)
    cam=((1.4,4.6,19),(1.0,1.35,-1),18.5) if not small else ((1.4,3.2,14),(.35,1.25,.5),17)
    img,dep,pr=finish(s,W,H,*cam,bg,tx=tiles())
    a,b,_=proj(s,mz);glow(img,a,b,20,(255,190,80),.6);star(img,a+1,b,7,seed=2);sparks(img,a,b,8,16,16)
    x,y,_=proj(s,(bx,1.75,bz));glow(img,x,y,15,(130,224,174),.45)
    if not small:
        x,y,_=proj(s,(-10.8,1.9,.7));glow(img,x,y,16,(255,170,80),.6);star(img,x,y,8,seed=9);sparks(img,x,y,9,20,24,seed=8)
    return img
def flight(W,H,small):
    s=Scene();R=rot(14)@rot(0,0,7)@rot(0,38,0)
    pts,guns,back=ship(s,(-3.6,.75 if not small else .2,1.),R,1.22)
    en=[(5.4,1.9,-2.5),(8.2,.2,-1.6),(8.6,3.0,-4.0),(11.6,1.5,-3.0),(12.2,-1.0,-1.8)]
    for i,e in enumerate(en): drone(s,e,rot(188)@rot(0,[-26,-16,-24,-14,-20][i],8),1.25)
    rng=np.random.default_rng(12)
    for i in range(11):
        c=(rng.uniform(-14,15),rng.choice([-3.9,-3.4,4.2,4.6])+rng.uniform(-.4,.4),rng.uniform(-9,-3));r=rng.uniform(.35,.95);o=s.obj()
        for j in range(3): s.sph(np.array(c)+rng.uniform(-.35,.35,3)*r,(r*rng.uniform(.6,1),r*rng.uniform(.5,.9),r*rng.uniform(.6,1)),S,o=o)
    bg=sky(W,H,seed=23,lo=.2,hi=1.2,stars=120,power=1.)
    yy,xx=np.mgrid[0:H,0:W];neb=np.clip(.55*np.sin(xx/29+yy/15+1)+.45*np.sin(xx/12-yy/21+4)-.25,0,1);base=(bg.sum(-1)<150);nl=np.floor(neb*1.9+BAY[yy%4,xx%4]*.9)
    for l,c in((1,(11,33,44)),(2,(17,48,57))): bg[(nl==l)&base]=c
    if not small: ball(bg,150,98,46,hexs('#050f18 #0a1f2a #12343d #1c4c50 #2f6a64 #4f8c78 #86b394'),L=(-.6,.75,.2),seed=4,crat=0,bands=.16)
    cam=((0,4.2,20),(1.2,.35,-1),20) if not small else ((-3.0,4.2,14),(-2.7,.1,.6),20.5)
    img,dep,pr=finish(s,W,H,*cam,bg,L=(-.35,.8,.55),amb=.32,contrast=1.0,gamma=.95,dither=.45);free=pr<0
    for p in pts:
        a,b,_=proj(s,p);c,d,_=proj(s,p+back*7.);n=int(math.hypot(c-a,d-b));ux,uy=(c-a)/n,(d-b)/n
        for k in range(n):
            f=k/n;wd=2.2*(1-f)**.8
            for w in np.arange(-wd,wd+.01,.5):
                x,y=int(round(a+ux*k-uy*w)),int(round(b+uy*k+ux*w))
                if 0<=x<W and 0<=y<H and (free[y,x] or f<.12) and (1-f)**1.1>BAY[y%4,x%4]*.95: img[y,x]=[(244,252,255),(150,222,246),(74,160,206),(38,96,140)][int(min(3,abs(w)/(wd+.1)*1.6+f*3.2))]
        glow(img,a,b,10,(127,212,244),.6)
    for i,g in enumerate(guns):
        g=np.array(g);fw=np.array(en[i])-g
        for f0,f1 in(((.1,.24),(.45,.59)),((.16,.29),(.52,.64),(.82,.9)))[i]:
            x0,y0,_=proj(s,g+fw*f0);x1,y1,_=proj(s,g+fw*f1);line(img,x0,y0+1,x1,y1+1,(47,143,192),mask=free);line(img,x0,y0,x1,y1,(222,248,255),mask=free)
    if not small:
        a,b,_=proj(s,en[0]);glow(img,a-3,b,15,(255,160,90),.6);star(img,a-4,b+1,8,seed=3,p=2);sparks(img,a-3,b,8,18,20)
    return img
def controller(W,H,small=False):
    s=Scene();SG=M['sage'];g=s.obj();s.box((0,-.5,-2),(40,.5,9),M['wood'],tex=7,o=g)
    # opened handheld: front shell on the left, circuit half on the right, both propped towards the viewer
    def panel(x,yaw):
        R=rot(yaw)@rot(0,-38,0);s.frame((x,1.95,0),R,1.);return R
    panel(-2.5,9)
    o=s.obj();s.box((0,0,0),(1.62,2.2,.24),SG,r=.2,o=o);s.box((0,.78,.22),(1.32,1.05,.07),ST,r=.05,o=s.obj());s.box((0,.8,.3),(1.08,.8,.03),M['dark'],o=s.obj())
    for a,b in((-.6,.3),(-.3,.3),(-.3,.6),(.0,.3),(.3,.3),(.6,.3),(.6,.6),(.3,1.2),(.3,1.45)): s.box((a,b,.34),(.13,.11,.02),M['mint'],o=s.obj())
    o=s.obj();s.box((-.75,-1.05,.3),(.5,.17,.12),ST,r=.04,o=o);s.box((-.75,-1.05,.3),(.17,.5,.12),ST,r=.04,o=o)
    for a,b in((.5,-1.25),(1.05,-.88)): s.cyl((a,b,.32),.27,.12,M['amber'],R=rot(0,90),r=.05,o=s.obj())
    for a in(-.4,.0): s.box((a,-1.85,.27),(.15,.05,.05),ST,o=s.obj())
    btn=s.T+s.M@np.array([1.05,-.88,.46])
    panel(1.5,-7)
    o=s.obj();s.box((0,0,0),(1.62,2.2,.2),SG,r=.2,o=o);s.box((0,0,.16),(1.42,1.98,.08),M['pcb'],r=.03,o=s.obj())
    s.box((-.2,.75,.32),(.56,.5,.09),M['dark'],r=.03,o=s.obj());s.box((.85,1.1,.3),(.26,.5,.07),M['dark'],r=.03,o=s.obj());s.box((.75,-.05,.3),(.36,.2,.07),M['dark'],r=.03,o=s.obj())
    for i in range(6): s.box((-.68+i*.19,.18,.28),(.05,.07,.03),M['lamp'],o=s.obj());s.box((-.68+i*.19,1.33,.28),(.05,.07,.03),M['amber'],o=s.obj())
    for y in(-.35,-.6,-.85): s.box((-.55,y,.26),(.7,.03,.02),M['mint'],o=s.obj())
    s.cyl((-.35,-1.4,.42),.24,.82,M['coral'],R=rot(0,0,90),r=.06,o=s.obj());s.cyl((.52,-1.4,.42),.13,.08,M['amber'],R=rot(0,0,90),o=s.obj())
    s.cyl((1.05,-1.0,.36),.13,.12,M['steel'],R=rot(0,90),o=s.obj());out=s.T+s.M@np.array([1.05,-1.0,.5])
    s.frame()
    def wire(pts,m,r=.085):
        p=[np.array(q,float) for q in pts];p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]];o=s.obj();last=None
        for i in range(1,len(p)-2):
            for t in np.linspace(0,1,7):
                q=.5*((2*p[i])+(-p[i-1]+p[i+1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(-p[i-1]+3*p[i]-3*p[i+1]+p[i+2])*t**3)
                if last is not None and np.linalg.norm(q-last)>.02: s.cap(last,q,r,M[m],o=o)
                last=q
    lx,lz=6.2,.4
    wire([btn,btn+[.12,-.25,.75],(-.75,.12,2.35),(.6,.1,2.6),(2.6,.1,2.55),(4.4,.1,1.9),(lx-.55,.3,lz+.45)],'coral')
    wire([out,out+[.5,.1,.5],(4.1,.1,1.2),(4.9,.1,.2),(lx-.6,.3,lz-.1)],'blue',.07)
    o=s.obj();s.cyl((lx,.28,lz),.82,.28,ST,r=.08,o=o);s.cyl((lx,.7,lz),.42,.2,M['amber'],r=.04,o=s.obj());s.cyl((lx,.98,lz),.34,.12,ST,o=s.obj())
    s.sph((lx,1.85,lz),(.8,.86,.8),M['lamp'],o=s.obj());s.lights+= [[lx-.9,2.4,lz+1.6,3.4,.2],[lx+.9,2.2,lz+1.4,2.4,.2]]
    # tools and shelf
    o=s.obj();s.cap((-7.9,.2,2.0),(-6.6,.2,1.2),.2,M['coral'],o=o);s.cap((-6.6,.2,1.2),(-5.3,.18,.4),.07,M['white'],o=s.obj())
    for x,z in((-5.2,2.2),(-4.6,2.6),(8.6,2.),(9.1,1.4)): s.cyl((x,.08,z),.16,.08,M['amber'],r=.03,o=s.obj())
    s.box((0,2.4,-6.2),(26,3.4,.3),S,tex=2,o=s.obj())
    s.box((0,3.0,-5.6),(26,.12,.7),M['wood'],o=s.obj())
    rng=np.random.default_rng(3);x=-15.
    while x<16:
        w=rng.uniform(.4,.9);h=rng.uniform(.4,1.1);s.box((x,3.12+h,-5.6),(w,h,.45),M[['steel','sage','blue','wood','purple'][rng.integers(5)]],r=.05,o=s.obj())
        if rng.random()<.35: s.box((x,3.1+h,-5.12),(.1,.1,.03),M['lamp'],o=s.obj())
        x+=w*2+rng.uniform(.3,.9)
    for x in(-9.,10.4):
        o=s.obj();s.box((x,.75,-2.6),(1.1,.75,.7),M['wood'],r=.05,o=o);s.box((x,.75,-1.88),(.35,.09,.05),M['amber'],o=s.obj())
    def tx(o,m,p,P):
        t=P[np.maximum(p,0),19];x,z=o[...,8],o[...,10];row=np.floor(z/1.3);f=(z/1.3)%1
        return np.where(t==7,-.34+(hsh(row,np.floor(x/5+row*.37))-.5)*.12-(f<.1)*.14,0)+np.where(t==2,-.12,0)
    cam=((.9,5.2,15.5),(.75,1.55,-.2),19.2)
    img,dep,pr=finish(s,W,H,*cam,sky(W,H,seed=3),tx=tx,L=(-.45,.7,.75),amb=.26,contrast=.8,gamma=.95,dither=.4)
    a,b,_=proj(s,(lx,1.85,lz));glow(img,a,b,26,(255,216,121),.55)
    return img
if __name__=='__main__':
    n=sys.argv[1];small=len(sys.argv)>2
    W,H=(96,40) if small else (240,80)
    save(globals()[n](W,H,small),('mini-' if small else 'band-')+n)
