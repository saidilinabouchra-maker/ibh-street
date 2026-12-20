import cv2,numpy as np,glob,json,os
from PIL import Image,ImageOps
out='site/img'; meta={}
HF=85.7; VF=102.0
for p in sorted(glob.glob('raw/*.JPG')):
    n=os.path.basename(p)[4:8]
    im=np.array(ImageOps.exif_transpose(Image.open(p)).convert('RGB'))[:,:,::-1]
    h,w=im.shape[:2]; f=(w/2)/np.tan(np.radians(HF/2))
    W=1800; s=W/np.radians(HF); H=int(round(s*np.radians(VF)))
    th=(np.arange(W)-W/2+.5)/s; ph=(H/2-np.arange(H)-.5)/s
    T,P=np.meshgrid(th,ph)
    x=f*np.tan(T)+w/2; y=-f*np.tan(P)/np.cos(T)+h/2
    r=cv2.remap(im,x.astype(np.float32),y.astype(np.float32),cv2.INTER_AREA if False else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(12,12,12))
    Image.fromarray(r[:,:,::-1]).save(f'{out}/p{n}.webp',quality=78,method=6)

    meta['p'+n]=dict(haov=HF,vaov=VF)
for n,src,fc in [('A','work/t_0_1_2_3_4_5_6_7.jpg',405.9/0.6847),('B','work/b_0_2_4_6_8.jpg',None)]:
    im=cv2.imread(src); h,w=im.shape[:2]
    meta['pano'+n]=dict(haov=round(np.degrees(w/fc),1) if fc else None,vaov=None,w=w,h=h)
    Image.fromarray(im[:,:,::-1]).save(f'{out}/pano{n}.webp',quality=80,method=6)

print(json.dumps(meta))
