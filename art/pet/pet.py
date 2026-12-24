# The pet on its own page: 96 x 96 a frame, 16 frames a loop, one row a state.
from beast import *
import sys
from multiprocessing import Pool
W=H=96;OY=80;AX=dict(happy=41,calm=44,low=53,sleep=40);N=16;ROWS=['happy','calm','low','sleep']
def frame(a):
    st,i=a;OX=AX[st];t=2*math.pi*i/N;s=Scene();sw=math.sin(t);s.box((0,-.5,-1),(30,.5,6),SO,tex=3,o=s.obj());gid=s.oid
    if st=='happy':
        tl=[tuple(np.array(p)+np.array([sw*.34*(j/5)**2,abs(sw)*-.08*(j/5),0])) for j,p in enumerate(TAIL['stand'])];tip=beast(s,'stand',tl,math.sin(2*t),look=7+5*sw,eye=i not in(6,));pw=1.1
    if st=='calm':
        tl=[tuple(np.array(p)+np.array([sw*.2*(j/5)**2,0,0])) for j,p in enumerate(TAIL['sit'])];tip=beast(s,'sit',tl,math.sin(t+.8),look=1.5*sw,eye=i not in(11,));pw=.9
    if st=='low':
        tip=beast(s,'low',None,math.sin(t),look=-5,eye=i not in(8,9,10));pw=.42+.05*sw
    if st=='sleep':
        tip=beast(s,'sleep',None,math.sin(t),look=-10,eye=False);pw=.24+.1*math.sin(t)
    if st in('happy','calm'): c=tip+np.array([.1*math.cos(t),-.55,0]);ring(s,c,.5,pw,turn=10*math.cos(t))
    elif st=='low': c=np.array([-2.25,.6,.4]);ring(s,c,.48,pw,turn=12)
    else: c=np.array([2.2,.56,.5]);ring(s,c,.46,pw,turn=-14)
    P,pr,out=look_at(s,W,H,OX,OY);g=lambda o,m,p:np.where(m==SO,-.3+(hsh(np.floor(o[...,8]/1.3+.5*np.floor(o[...,10]/.8)%2),np.floor(o[...,10]/.8))-.5)*.08-((o[...,10]/.8%1<.12)*.07),0)
    img,dep,ob,mat=shade(P,pr,out,tex=g,contrast=.72);hit=pr>=0;a=hit*255.
    body=mat==D;lit=(mat==LA)&(P[np.maximum(pr,0),0]==RING);eye=(mat==LA)&~lit
    rim(img,body,OY-1);fire(img,lit,min(1,pw*1.05));img[mat==ST]=(58,92,99);img[eye]=(255,222,140) if st!='low' else (196,142,72)
    # the ground is only there where light falls on it
    gr=mat==SO;yy,xx=np.mgrid[0:H,0:W];gx,gy=px((.3 if st!='low' else -.35,0,.5),OX,OY);e=np.hypot((xx-gx)/38,(yy-gy)/10.);w=np.clip(out[...,3]*1.6,0,.5);keep=(np.clip(1.35-e,0,1)+w*(e<1.05))>BAY[yy%4,xx%4];a[gr&(~keep|(e>1.25))]=0
    x,y=px(c,OX,OY);halo(img,a,x,y,17+9*min(1,pw),min(1,pw+.1));inner=(np.hypot(xx+.5-x,yy+.5-y)<7.5)&(a<1);
    return st,i,np.dstack([img,a]).clip(0,255).astype('uint8')
if __name__=='__main__':
    J=[(r,i) for r in ROWS for i in(range(N) if len(sys.argv)<2 else (0,4,8,12))]
    with Pool(4) as p: R=p.map(frame,J,chunksize=1)
    n=max(i for _,i in J)+1;sh=np.zeros((H*4,W*N,4),'uint8')
    for st,i,f in R: r=ROWS.index(st);sh[r*H:r*H+H,i*W:i*W+W]=f
    Image.fromarray(sh,'RGBA').save('pet-sheet.png');im=Image.new('RGB',(4*W*4,4*W*4),(18,37,43))
    for r in range(4):
        for j,i in enumerate((0,4,8,12)): f=Image.fromarray(sh[r*H:r*H+H,i*W:i*W+W],'RGBA').resize((384,384),0);im.paste(f,(j*384,r*384),f)
    im.save('pet-look.png')
