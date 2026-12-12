from PIL import Image
import numpy as np, sys
im=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float)
r,g,b=im[...,0],im[...,1],im[...,2]; m=np.minimum(r,b)-g
a=np.clip(1-(m-40)/90,0,1); o=im.copy(); k=m>40
o[...,0][k]=np.minimum(r,g+20)[k]; o[...,2][k]=np.minimum(b,g+20)[k]
R=np.dstack([o,a*255]).astype('uint8'); W=a.shape[1]
for n,(x0,x1) in {'beam_bridge':(0,W*6//10),'pickup_kopru':(W*6//10,W)}.items():
    c=R[:,x0:x1]; ys,xs=np.where(c[...,3]>20)
    Image.fromarray(c[ys.min():ys.max()+1,xs.min():xs.max()+1]).save(f'assets/extra/{n}.webp',lossless=True)
    print(n,xs.max()-xs.min()+1,ys.max()-ys.min()+1)
