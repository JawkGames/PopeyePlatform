from PIL import Image
import numpy as np
im=np.array(Image.open('tools/kaynak/sheet_missing.jpg').convert('RGB')).astype(float)
r,g,b=im[...,0],im[...,1],im[...,2]
m=np.minimum(r,b)-g            # magenta-ness
a=np.clip(1-(m-40)/90,0,1)
o=im.copy()
sp=np.clip((m)/255,0,1)        # despill
o[...,0]=np.minimum(r,g+ (1-sp)*255*0+ (r-g)*0.0) if False else r
mask=m>40
o[...,0][mask]=np.minimum(r,g+20)[mask]; o[...,2][mask]=np.minimum(b,g+20)[mask]
rgba=np.dstack([o,a*255]).astype('uint8')
H,W=a.shape
names=['saw','enemy_bullet','missile','spark','checkpoint','conveyor','electric_beam','fire_pillar','cable_gate','ice_wall','rhythm_block','boss_guardian_iron']
for i,n in enumerate(names):
    rr,cc=divmod(i,4)
    cell=rgba[rr*H//3:(rr+1)*H//3, cc*W//4:(cc+1)*W//4]
    al=cell[...,3]>20
    ys,xs=np.where(al)
    c=Image.fromarray(cell[ys.min():ys.max()+1,xs.min():xs.max()+1])
    c.save(f'assets/extra/{n}.webp',lossless=True); print(n,c.size)
