# Cargo-yard backdrop, 320 x 180. One picture pixel is one unit of the live SVG, so crane, platform and bay line up with it.
from parts import *
W,H=320,180;PITCH=9;c,sn=math.cos(math.radians(PITCH)),math.sin(math.radians(PITCH))
s=Scene();A=M['amber'];X=lambda x:(x-160)/10;Yf=lambda y,z=0:((90-y)/10+z*sn)/c
def bx(x0,x1,y0,y1,m,z=0,d=.4,r=.03,o=None,tex=0): s.box(((X(x0)+X(x1))/2,(Yf(y0,z+d)+Yf(y1,z+d))/2,z),((x1-x0)/20,abs(y1-y0)/20/c,d),M[m],r=r,o=o or s.obj(),tex=tex)
gy=Yf(160,.6)
g=s.obj();s.box((0,gy-3,-5),(40,3,8.2),S,tex=3,o=g)                       # quay
bx(-5,325,163,190,'steel',z=2.2,d=.6,tex=2)                              # quay edge the labels sit on
# crane: tower, boom and cab
o=s.obj()
for a in(16.5,25.5):
    for z in(-.38,.38): s.box((X(a),(gy+Yf(20))/2,z),(.1,(Yf(20)-gy)/2,.1),A,o=o)
for i in range(11):
    y=40+i*11.5
    for z in(-.38,.38):
        s.box((X(21),Yf(y,z),z),(.5,.06,.05),A,o=o)
        if i<10: s.cap((X(16.5),Yf(y,z),z),(X(25.5),Yf(y+11.5,z),z),.05,A,o=o)
o=s.obj()
for y in(18.5,29): 
    for z in(-.38,.38): s.box((X(157),Yf(y,z),z),(15.,.1,.1),A,o=o)
for i in range(23):
    a=13+i*12.8
    for z in(-.38,.38): s.cap((X(a),Yf(29,z),z),(X(a+6.4),Yf(18.5,z),z),.05,A,o=o);s.cap((X(a+6.4),Yf(18.5,z),z),(X(a+12.8),Yf(29,z),z),.05,A,o=o)
bx(4,14,30,44,'stone',d=.55,tex=2);bx(5,48,155,161,'stone',d=.9,tex=2)
bx(29,48,33,48,'amber',z=.2,d=.6,r=.08);bx(31,46,36,43,'blue',z=.62,d=.22);bx(33,37,37,40,'cyan',z=.66,d=.2)
s.box((X(21),Yf(12),0),(.12,.45,.12),ST,o=s.obj());s.sph((X(21),Yf(7.5),0),.16,M['hot'],o=s.obj())
bx(303,308,12,17,'lamp',d=.2)
# loading platform and warning bay
bx(41,72,154,161,'stone',z=.5,d=.8,tex=2)
for a in(44,53,62): bx(a,a+6,156,157.6,'lamp',z=.7,d=.65)
bx(288,319,154,161,'steel',z=.5,d=.8)
for i in range(4): s.box((X(293+i*7.2),Yf(157.2,1.32),1.32),(.2,.27,.03),M['amber'],R=rot(0,0,-28),o=s.obj())
# containers, stacked behind
rng=np.random.default_rng(6);cols=['coral','teal','purple','blue','green','amber']
def cont(x,lv,z,m,w=3.1):
    y=gy+.72+lv*1.42;o=s.obj();s.box((x,y,z),(w/2,.7,.7),M[m],r=.04,o=o)
    for i in range(int(w/.34)): s.box((x-w/2+.25+i*.34,y,z+.71),(.06,.56,.03),M[m],o=o)
    for a in(-1,1):s.box((x+a*w/2,y,z+.66),(.07,.71,.07),ST,o=s.obj())
for x,ls in((-9.6,2),(-6.3,1),(5.8,2),(9.1,3),(12.4,2),(2.5,1),(15.7,1)):
    for l in range(ls): cont(x+rng.uniform(-.12,.12),l,-2.6-rng.random()*.6,cols[rng.integers(6)])
for x,ls in((-3.2,2),(-.1,2),(7.4,3),(-12.8,3),(11,4)):
    for l in range(ls): cont(x,l,-5.2,['steel','stone'][l%2])
for x in(-8.0,.9,14.1):
    o=s.obj();s.cyl((x,gy+3.6,-1.5),.09,3.6,ST,o=o);s.box((x,gy+7.2,-1.4),(.55,.09,.3),S,o=o);s.box((x,gy+7.0,-1.4),(.42,.1,.24),M['lamp'],o=s.obj());s.lights.append([x,gy+6.6,-.9,5.,.2])
rng=np.random.default_rng(9);x=-17.
while x<17:
    h=rng.uniform(3.,6.8);o=s.obj();s.box((x,gy+h/2,-9.5),(rng.uniform(.7,1.3),h/2,.6),ST,o=o,tex=2)
    if rng.random()<.5:s.box((x,gy+h+.6,-9.5),(.07,.7,.07),ST,o=o)
    for q in range(3):
        if rng.random()<.7:s.box((x+rng.uniform(-.5,.5),gy+h*rng.uniform(.45,.92),-8.88),(.09,.16,.04),M['lamp'],o=s.obj())
    x+=rng.uniform(1.8,3.)
bg=sky(W,H,seed=17,lo=.2,hi=3.6,stars=90,power=1.2);ball(bg,214,58,13,'stone',L=(-.75,.5,.25),cut=.02)
f=math.tan(math.radians(20)/2);D=30
P,pr,out=shoot(s,W,H,(0,D*sn,D*c),(0,0,0),fov=20,L=(-.45,.75,.7),amb=.3,ortho=H/(2*f)/10)
tl=tiles(1.6,.8,-.24)
img,dep,ob,mat=paint(P,pr,out,bg,tex=lambda o,m,p:tl(o,m,p,P)-np.where(o[...,10]<-1.8,.16,0),contrast=1.,gamma=.95,dither=.4)
# calm the picture behind the moving cargo so it always reads first
back=(out[...,10]<-1.2)&(pr>=0);img[back]=img[back]*.42+np.array((9,26,36))*.58
x,y,_=proj(s,(X(21),Yf(7.5),0));glow(img,x,y,9,(255,138,92),.5)
save(img,'yard')
