import mailbox as mb,numpy as np
from PIL import Image
from px import *
_,a=mb.go('mb0');_,f=mb.go('mbf',flag=True);_,u=mb.go('mbu',arms='up')
def box(p,q):
    d=np.abs(p-q).sum(2)>0;ys,xs=np.where(d);return xs.min(),ys.min(),xs.max()+1,ys.max()+1
F=box(a,f);U=box(a,u);print('flag',F,'arms',U)
fw,fh=F[2]-F[0],F[3]-F[1];uw,uh=U[2]-U[0],U[3]-U[1]
S=np.zeros((120+max(fh,uh),240,3));S[:120]=a;S[120:120+uh,:uw]=u[U[1]:U[3],U[0]:U[2]];S[120:120+fh,uw:uw+fw]=f[F[1]:F[3],F[0]:F[2]]
im=Image.fromarray(np.clip(S,0,255).astype('uint8'));im.save('mailbox-scene.png')
im.save('mailbox-scene.webp',lossless=True,quality=100,method=6)
print(im.size,'uw',uw,'uh',uh,'fw',fw,'fh',fh)
