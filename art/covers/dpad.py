# D-pad sprite sheet: 4 states stacked vertically, each a complete 66x66 pad (22px cells).
import numpy as np, math
from PIL import Image
from px import BAY,hexs
N=66;SH=hexs('#081519 #0e2228 #16323a #1f434b #2b575d #3b6e71 #558d8a #86b5a9')
def cross(a,b,w0,w1,cut=2):  # filled cross with nipped corners
    m=np.zeros((N,N),bool);m[a:b,w0:w1]=1;m[w0:w1,a:b]=1
    for k in range(cut):
        for i in range(cut-k):
            for (y,x) in((a+k,w0+i),(a+k,w1-1-i),(b-1-k,w0+i),(b-1-k,w1-1-i)): m[y,x]=0;m[x,y]=0
    return m
def sh(m,dy,dx):
    r=np.zeros_like(m);H,W=m.shape
    r[max(0,dy):H+min(0,dy),max(0,dx):W+min(0,dx)]=m[max(0,-dy):H-max(0,dy),max(0,-dx):W-max(0,dx)];return r
WELL=cross(0,66,20,46,3);yy,xx=np.mgrid[0:N,0:N];by=BAY[yy%4,xx%4]
ARMS=dict(up=(slice(0,22),slice(22,44)),left=(slice(22,44),slice(0,22)),right=(slice(22,44),slice(44,66)),down=(slice(44,66),slice(22,44)))
def arrow(d,dy=0):
    m=np.zeros((N,N),bool)
    for k in range(6):              # solid stepped triangle, 12 wide x 6 deep
        a,b=33-1-k,33+1+k
        if d=='up': m[9+k,a:b]=1
        if d=='down': m[53-k,a:b]=1
        if d=='left': m[a-1:b-1,8+k]=1
        if d=='right': m[a-1:b-1,57-k]=1
    return sh(m,dy,0) if dy else m
def pad(state):
    img=np.zeros((N,N,4))
    def put(m,c,a=255): img[m,:3]=c;img[m,3]=a
    put(WELL,(24,46,48));put(WELL&~sh(WELL,1,0),(12,28,32));put(WELL&~sh(WELL,2,0)&sh(WELL,1,0),(17,36,40));put(WELL&~sh(WELL,0,1),(16,34,38))
    put(WELL&~sh(WELL,-1,0),(196,210,188));put(WELL&~sh(WELL,0,-1),(150,172,158))
    drop=0 if state!='pressed' else 2
    face=sh(cross(2,61,23,43,2),drop,0)
    side=np.zeros((N,N),bool)
    for k in range(1,4-drop): side|=sh(face,k,0)
    side&=~face
    shd=(sh(face|side,1,1)|sh(face|side,2,1))&WELL&~(face|side);put(shd,(9,21,25))
    put(side,SH[1]);put(side&sh(face,1,0),SH[2])
    v=3.3+(1-(xx+yy)/N)*.75;                      # light from the upper left
    # arms rise gently towards their tips, the hub is a shallow thumb dish
    r=np.maximum(abs(xx-32.5),abs(yy-31.5-drop));v=v+np.clip((r-14)/16,0,1)*.45
    q=np.hypot(xx-32.5,yy-31.5-drop)
    if state=='hover': v=v+.8
    if state=='pressed': v=v-1.2
    if state=='disabled': v=v-.35
    idx=np.clip(np.floor(v+.5+(by-.5)*.35),0,7).astype(int);col=SH[idx]
    base=int(np.clip(np.round(3.1+(.8 if state=='hover' else -1.2 if state=='pressed' else -.35 if state=='disabled' else 0)),1,6))
    ang=(xx-32.5)+(yy-31.5-drop)
    dish=q<7.4;col[dish]=SH[base];ringm=dish&(q>=5.6)          # thumb dish: shaded upper lip, lit lower lip
    col[ringm&(ang<-2)]=SH[base-1];col[ringm&(ang>2)]=SH[base+1];col[dish&(q<5.6)&(ang<-4.5)]=SH[base-1]
    img[face,:3]=col[face];img[face,3]=255
    hi=6 if state!='pressed' else 4
    put(face&~sh(face,1,0),SH[hi+(state=='hover')]);put(face&~sh(face,0,1)&sh(face,1,0),SH[hi-1]);put(face&~sh(face,0,-1),SH[2 if state!='pressed' else 1]);put(face&~sh(face,-1,0),SH[2 if state!='pressed' else 1])
    for d in ARMS:
        a=arrow(d,drop)
        c={'normal':(233,232,205),'hover':(255,216,121),'pressed':(255,236,170),'disabled':SH[1]}[state]
        if state=='disabled': put((sh(a,1,0)|sh(a,0,1))&~a,SH[4]);put(a,c)
        else:
            put(sh(a,1,0)&~a,SH[1])
            if state in('hover','pressed'):
                g=(sh(a,-1,0)|sh(a,0,1)|sh(a,0,-1))&~a&~sh(a,1,0);img[g,:3]=img[g,:3]*.55+np.array((219,147,40))*.45
            put(a,c)
    put(WELL&~sh(WELL,-1,0),(196,210,188));put(WELL&~sh(WELL,0,-1)&sh(WELL,-1,0),(150,172,158))
    return img
if __name__=='__main__':
    st=['normal','hover','pressed','disabled'];sheet=np.concatenate([pad(s) for s in st],0)
    im=Image.fromarray(sheet.astype('uint8'),'RGBA');im.save('dpad.png');im=im.resize((im.width*4,im.height*4),0);im.save('dpad@4.png')
    pv=Image.new('RGB',(66*4*4+100,66*4+40),(138,160,149))
    for i in range(4):
        t=im.crop((0,264*i,264,264*(i+1)));pv.paste(t,(20+i*284,20),t)
    pv.save('dpad_pv.png')
