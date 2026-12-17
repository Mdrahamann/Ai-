import sys,glob
from PIL import Image
d=sys.argv[1]; cols=int(sys.argv[2]) if len(sys.argv)>2 else 6; w=int(sys.argv[3]) if len(sys.argv)>3 else 300
fs=sorted(glob.glob(d+'/t_*.png'),key=lambda s:float(s.split('t_')[1][:-4]))
h=int(w*16/9); rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(w*cols,h*rows))
for i,f in enumerate(fs):S.paste(Image.open(f).convert('RGB').resize((w,h)),((i%cols)*w,(i//cols)*h))
S.save(d+'/sheet.png')
