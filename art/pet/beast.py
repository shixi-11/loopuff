# The lamp beast: one soft dark body, one lit ring on the tail. 18 pixels to a unit, seen side on from slightly above.
from px import *
S=18;PITCH=8;CP,SP=math.cos(math.radians(PITCH)),math.sin(math.radians(PITCH))
RAMPS['dark']=hexs('#08151c #0c1d26 #112833 #193743 #274b56 #386269');D=M['dark'];LA=M['lamp'];ST=M['steel'];SO=M['stone']
def spl(P,n):
    P=[np.array(p,float) for p in P];Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]];o=[]
    for t in np.linspace(0,len(P)-1,n):
        i=min(int(t),len(P)-2);f=t-i;a,b,c,e=Q[i:i+4];o.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-e)*f*f+(-a+3*b-3*c+e)*f**3))
    return o
def mix(a,b,t): return [tuple(np.array(p,float)*(1-t)+np.array(q,float)*t) for p,q in zip(a,b)]
TAIL=dict(
 stand=[(-1.05,1.3,0),(-1.6,1.75,0),(-1.6,2.7,0),(-.7,3.5,0),(.6,3.65,0),(1.75,3.4,0)],
 sit=[(-.95,.5,0),(-1.6,.6,0),(-1.85,1.7,0),(-1.35,3.0,0),(-.1,3.75,0),(1.5,3.6,0)],
 low=[(-1.0,.4,0),(-1.4,.2,0),(-1.75,.14,.1),(-2.0,.14,.3),(-2.2,.16,.4)],
 sleep=[(-1.0,.5,0),(-1.4,.35,.3),(-1.2,.18,.95),(-.3,.15,1.2),(.6,.15,1.2),(1.2,.17,1.0)])
def beast(s,pose,tail=None,breath=0.,step=None,look=0.,eye=True,T=(0,0,0)):
    """breath -1..1; step: walk phase; look: head tilt in degrees. Returns the tail tip."""
    k=dict(tex=9,o=s.obj());s.frame(T);b=breath*.035
    def leg(x,z,y=.9,sw=0,lift=0): s.cap((x,y,z),(x+sw,.2+lift,z),.2,D,**k)
    if pose=='stand':
        bob=.05*abs(math.sin(step)) if step is not None else 0
        s.sph((-.3,1.08+b+bob,0),(.95,.74+b,.74),D,**k);s.sph((.35,1.16+b+bob,0),(.68,.66+b,.66),D,**k);hd=(1.0,1.5+b*1.6+bob,0)
        for x,z,q in((-.75,-.32,0),(-.75,.34,1),(.45,-.32,1),(.45,.34,0)):
            a=(step or 0)+q*math.pi;sw=.34*math.sin(a) if step is not None else 0;leg(x,z,sw=sw,lift=.16*max(0,math.cos(a)) if step is not None else 0)
    elif pose=='sit':
        s.sph((-.35,.72,0),(.86,.7,.82),D,**k);s.sph((.02,1.15+b*.6,0),(.68+b*.6,.84+b,.68),D,**k);hd=(.42,2.0+b*1.8,0)
        for z in(-.3,.34): s.cap((.45,1.,z),(.58,.2,z),.19,D,**k)
    elif pose=='low':
        s.sph((-.45,.62+b*.6,0),(.82,.62+b,.78),D,**k);s.sph((.2,.5,0),(.7,.46+b*.5,.62),D,**k);hd=(1.12,.74+b*.5,.05)
        for z in(-.3,.4): s.cap((.8,.2,z),(1.7,.16,z),.16,D,**k)
    else:
        s.sph((-.4,.68+b*.8,-.1),(.95,.7+b*1.6,.85),D,**k);hd=(.86,.6+b*.4,.3);s.cap((1.0,.16,.75),(1.55,.15,.75),.15,D,**k)
    R=rot(0,0,look);H=lambda x,y,z:tuple(np.array(hd)+R@np.array([x,y,z],float))
    s.sph(hd,(.7,.58,.64),D,R=R,**k);s.sph(H(.38,-.12,0),(.44,.36,.42),D,R=R,**k)
    er={'low':(-.5,.55),'sleep':(-.34,.66)}.get(pose,(-.22,.62))
    for z in(-.34,.34): s.cap(H(-.12,.36,z),H(er[0],er[1],z*1.25),.13,D,**k)
    if pose=='sleep': s.box(H(.36,.02,.6),(.14,.02,.08),ST,R=R,o=s.obj())
    if eye: s.box(H(.5,.1,.5),(.1,.05 if pose!='low' else .035,.08),LA,R=R,o=s.obj())
    P=spl(tail or TAIL[pose],22)
    for i,(p,q) in enumerate(zip(P,P[1:])): s.cap(p,q,.13-.05*i/21,D,**k)
    s.frame();return np.array(T)+P[-1]
def ring(s,c,R=.5,power=1.,flat=False,turn=0.):
    s.add(RING,c,(R,.1,.08),LA,R=rot(0,0) if flat else rot(turn)@rot(0,90),o=s.obj());i=len(s.p)-1
    s.lights.append([c[0],c[1]+(.25 if flat else 0),c[2]+.05,3.0*power,R+.22]);return i
def px(p,ox,oy): return ox+p[0]*S,oy-p[1]*S*CP+p[2]*S*SP
def look_at(s,W,H,ox,oy,L=(-.6,.7,-.1),amb=.34,ss=3):
    at=np.array([(W/2-ox)/S,(oy-H/2)/(S*CP),0]);f=math.tan(math.radians(20)/2)
    return shoot(s,W,H,at+30*np.array([0,SP,CP]),at,fov=20,L=L,amb=amb,ss=ss,ortho=H/(2*f)/S)
WARM=hexs('#7a4310 #b56e1c #e9a03a #ffcf6c #ffeeb4 #fff8dc')
def shade(P,pr,out,bg=None,tex=None,warmk=1.1,contrast=.8):
    H,W=pr.shape;b=np.zeros((H,W,3)) if bg is None else bg
    return paint(P,pr,out,b,contrast=contrast,gamma=1.,dither=.35,warmk=warmk,tex=tex)
RIM=dict(up=(104,150,148),back=(74,114,118),front=(56,92,98))
def rim(img,body,floor=999,k=1.):
    """a one pixel edge on the body so that it reads on a dark page"""
    body=body.copy();low=body.copy();body[floor:]=False
    sh=lambda m,dx,dy:np.roll(np.roll(m,dx,1),dy,0)
    for n,m in(('front',body&~sh(body,-1,0)),('back',body&~sh(body,1,0)),('up',body&~sh(body,0,1))):
        c=np.array(RIM[n])*k;q=img[m];img[m]=np.where((q.sum(1)<c.sum())[:,None],c,q)
def fire(img,m,p):
    """colour of the lit ring at power p: pale gold down to an ember"""
    hi=np.array((255,240,190.))*min(1,p)+np.array((214,120,44.))*(1-min(1,p));lo=np.array((255,204,104.))*min(1,p)+np.array((150,74,28.))*(1-min(1,p))
    up=np.roll(m,1,0)&np.roll(m,1,1);img[m]=np.where(up[m][:,None],lo,hi)
def halo(rgb,a,x,y,r,power,step=5,only=None):
    """stepped glow into empty pixels"""
    H,W=a.shape;yy,xx=np.mgrid[0:H,0:W];d=np.hypot(xx+.5-x,yy+.5-y);v=np.clip(1-d/r,0,1)**1.7*.62*power;v=np.floor(v*step*2+BAY[yy%4,xx%4])/(step*2)
    m=(a<1)&(v>0)&(d<r) if only is None else only&(v>0);rgb[m]=(238,160,64);a[m]=np.maximum(a[m],255*v[m])
