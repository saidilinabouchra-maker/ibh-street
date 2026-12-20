import cv2,glob,sys
fs=sorted(glob.glob(sys.argv[1]+'/*.jpg'))
sel=[fs[int(i)] for i in sys.argv[2].split(',')]
imgs=[cv2.resize(cv2.imread(p),(960,1280)) for p in sel]
st=cv2.Stitcher.create(cv2.Stitcher_PANORAMA); st.setPanoConfidenceThresh(0.5)
s,pano=st.stitch(imgs); print('status',s, None if pano is None else pano.shape, len(st.component()))
if s==0:
    cv2.imwrite(sys.argv[3],pano)
    for c in st.cameras(): print(round(c.focal,1),end=' ')
