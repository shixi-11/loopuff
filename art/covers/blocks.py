from px import *
W,H=240,120;s=Scene()
C=dict(I='blue',L='green',P='coral',O='coral',J='purple',S='purple',T='green',F='amber')
cells=[('I',[(0,0),(1,0),(2,0),(3,0)]),('L',[(0,1),(1,1),(2,1),(0,2)]),('P',[(1,2),(2,2),(3,2),(3,1)]),
 ('J',[(5,0),(6,0),(7,0),(5,1)]),('O',[(6,1),(7,1),(6,2),(7,2)]),('S',[(0,3),(1,3),(1,4),(2,4)]),('T',[(7,3),(7,4),(7,5),(6,4)])]
def cube(x,y,m,o): s.box((x-3.5,y+.5,0),(.485,.485,.485),M[m],r=.09,tex=1,o=o)
for n,cs in cells:
    o=s.obj()
    for x,y in cs:cube(x,y,C[n],o)
fy=5.35
o=s.obj()
for x,y in[(4,0),(4,1),(4,2),(5,2)]:cube(x,y+fy,C['F'],o)
# station platform and the two lift pylons
st=M['stone'];o=s.obj()
s.box((0,-.28,0),(5.6,.28,1.15),st,r=.05,tex=2)
s.box((0,-.16,.0),(4.6,.17,1.2),M['steel'],r=.03,o=s.obj())
for i in range(-4,5,2): s.box((i,-.16,1.22),(.42,.06,.04),M['lamp'],o=s.obj())
for sx in(-1,1):
    o=s.obj();x=sx*4.95
    s.box((x,2.7,0),(.52,2.9,.6),st,r=.06,tex=2,o=o)
    for y,hh in((.35,.5),(5.55,.42)): s.box((x,y,0),(.72,hh,.82),st,r=.07,tex=2,o=o)
    s.box((x,6.2,0),(.4,.35,.45),st,r=.05,o=o);s.box((x,6.9,0),(.13,.6,.13),st,o=o)
    s.sph((x,7.6,0),.17,M['lamp'],o=s.obj())
    for y in(1.7,3.4): s.box((x,y,.6),(.15,.5,.06),M['lamp'],o=s.obj())
    s.lights.append([x-sx*.2,2.6,1.6,1.4,.3])
# ground around, planters, lamp posts, distant loose crates
g=s.obj();s.box((0,-1.0,0),(40,.45,7),st,tex=3,o=g)
for x,z in((-8.6,.4),(8.4,.2),(-12.8,-1.2),(12.6,-1.0)):
    o=s.obj();s.box((x,-.2,z),(1.05,.38,.55),st,r=.06,tex=2,o=o)
    o=s.obj();rng=np.random.default_rng(int(abs(x)*10))
    for i in range(7): s.sph((x-.85+i*.28,.35+rng.random()*.3,z+rng.uniform(-.2,.25)),.36,M['leaf'],o=o)
for x,z in((-10.6,1.2),(10.5,1.2)):
    o=s.obj();s.cyl((x,-.3,z),.3,.3,st,o=o);s.cyl((x,1.5,z),.09,2.,M['steel'],o=o);s.box((x,3.75,z),(.24,.12,.24),st,o=o)
    s.box((x,3.15,z),(.17,.5,.17),M['lamp'],o=s.obj());s.lights.append([x,3.1,z+.4,2.2,.3])
# low skyline
rng=np.random.default_rng(5)
for i in range(26):
    x=-24+i*1.9+rng.uniform(-.4,.4);h=rng.uniform(.6,2.6)*(1 if abs(x)>7 else .5);o=s.obj();z=-7.5-rng.random()*2
    s.box((x,h/2-.5,z),(rng.uniform(.5,1.),h/2+.5,.8),M['steel'],r=.04,o=o,tex=2)
    if rng.random()<.6: s.box((x,h+.3,z),(.09,.7,.09),M['steel'],o=o)
    if rng.random()<.8: s.box((x+rng.uniform(-.2,.2),h*.55,z+.8),(.1,.2,.06),M['lamp'],o=s.obj())
bg=sky(W,H,seed=11,hi=2.6,stars=70);ball(bg,44,25,15,'stone',L=(-.75,.5,.25),cut=.02)
P,pr,out=shoot(s,W,H,(3.6,6.2,21),(0,3.95,0),fov=29.5,L=(-.62,.62,.62),amb=.3)
def tex(o,mat,prim):
    t=P[np.maximum(prim,0),19];x,y,z=o[...,8],o[...,9],o[...,10];v=np.zeros(prim.shape)
    sl=t==3
    row=np.floor(z/.8);cx=np.floor(x/1.7+(row%2)*.5);fx=(x/1.7+(row%2)*.5)%1;fz=(z/.8)%1
    v+=np.where(sl,-.2+(hsh(cx,row)-.5)*.13-((fx<.07)|(fz<.13))*.13-np.clip(np.abs(x)-7,0,8)*.012,0)
    b=t==2;v+=np.where(b,(hsh(np.floor(x*1.3),np.floor(y*1.6),3)-.5)*.12,0)
    c=t==1   # each cube face: a soft inset highlight
    u,w=(x%1)-.5,(y%1)-.5;front=(o[...,7]>.8)
    v+=np.where(c&front&(np.maximum(abs(u),abs(w))<.27),.05,0)
    return v
img,dep,ob,mat=paint(P,pr,out,bg,tex=tex,contrast=1.08,gamma=.95,dither=.4)
sky_=pr<0
# landing guide: soft light shaft plus the outline of where the piece will fit
am=np.array([246,189,76.])
def pt(x,y): a,b,_=proj(s,(x,y,.0));return int(round(a)),int(round(b))
xl,yt=pt(0,fy);xr,yb=pt(1,0)
far=dep>21.9
for y in range(yt+1,yb):
    for x in range(xl+1,xr-1):
        if far[y,x]:
            a_=.30*(1-(y-yt)/(yb-yt)*.55);a_=np.floor(a_*8+BAY[y%4,x%4])/8;img[y,x]=img[y,x]*(1-a_)+am*a_
ghost=[(0,0),(1,0),(1,2),(2,2),(2,3),(0,3)]
pts=[pt(*g) for g in ghost]
for (ax,ay),(bx,by_) in zip(pts,pts[1:]+pts[:1]): line(img,ax,ay,bx,by_,(255,223,140),.9,mask=far)
# speed lines
for wx,l in((.12,8),(.5,13),(.86,6),(1.3,9),(1.8,5)):
    x,y,_=proj(s,(wx,fy+3.15,0))
    for k in range(l):
        yy=int(y)-1-k
        if 0<=yy<H and sky_[yy,int(x)]: img[yy,int(x)]=img[yy,int(x)]*(k/l)+np.array([255,223,140])*(1-k/l)
for x,y,z in((-4.95,7.6,0),(4.95,7.6,0),(-10.6,3.2,1.2),(10.5,3.2,1.2)):
    a,b,_=proj(s,(x,y,z));glow(img,a,b,13,(246,189,76),.5)
save(img,'blocks')
