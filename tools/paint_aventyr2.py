# tools/paint_aventyr2.py: paints the pictures in css/aventyr2/ (the forest with the mine, rock, wood and parchment). They are ours, made by this script. Needs numpy and opencv; writes to /tmp
import numpy as np, cv2, random, math
rng=np.random.default_rng(4); random.seed(4)
def noise(h,w,beta,lo=0,sx=1,sy=1): # periodic noise, so that it can be tiled
    fy=np.fft.fftfreq(h)[:,None]*h*sy; fx=np.fft.fftfreq(w)[None,:]*w*sx; r=np.sqrt(fx**2+fy**2); r[0,0]=1
    a=r**(-beta/2); a[r<lo]*=.15; a[0,0]=0
    z=np.fft.ifft2(np.fft.fft2(rng.standard_normal((h,w)))*a).real; z-=z.mean(); return (z/z.std()).astype(np.float32)
def light(z,k,ang=-2.2,wrap=True):
    gx=np.roll(z,-1,1)-np.roll(z,1,1); gy=np.roll(z,-1,0)-np.roll(z,1,0); return (gx*math.cos(ang)+gy*math.sin(ang))*k
mix=lambda a,b,t: a*(1-t[...,None])+b*t[...,None]
C=lambda *c: np.array(c,np.float32)
save=lambda f,i,q: (cv2.imwrite(f,np.clip(i,0,255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]))
# ---- rock and parchment, tiles
z=noise(384,384,2.6,3)+.25*noise(384,384,1.4,12); s=light(z,1.0); rock=mix(C(44,37,31),C(66,56,46),np.clip(.5+.28*noise(384,384,2.4,2),0,1))+ (s*26)[...,None]*C(1.05,1,.9)
save('/tmp/rock.webp',rock,58)
p=noise(384,384,2.2,2); par=mix(C(226,204,158),C(205,176,124),np.clip(.42+.22*p,0,1))+(noise(384,384,.7)*3.2)[...,None]+(light(noise(384,384,2.4,6),5))[...,None]
save('/tmp/parch.webp',par,55)
wd=noise(64,512,2.0,1,sx=9,sy=.8); wood=mix(C(74,48,28),C(112,77,46),np.clip(.5+.3*wd,0,1))+(light(wd,9,-1.57))[...,None]; save('/tmp/wood.webp',wood,60)
# ---- the landscape
W,H=1600,760; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
h=noise(H,W,2.9,2); fine=noise(H,W,1.7,10)
g=mix(C(50,56,31),C(88,72,45),np.clip(.42+.3*h,0,1)); g=mix(g,C(38,46,28),np.clip(.25*noise(H,W,2.2,4),0,.6))
g+=((light(h,9)+light(fine,7)))[...,None]*C(1,1,.85)
# a path, from the left to the mine, and a stream
py=lambda x: 470+70*np.sin(x/210+.6)+34*np.sin(x/83)-np.clip((x-820)/430,0,1)**1.5*140
d=np.abs(Y-py(X)+fine*5); t=np.clip(1.25-d/27,0,1); g=mix(g,C(132,107,72)+(fine*7)[...,None],t*.85)
rx=lambda y: 545+60*np.sin(y/120)+26*np.sin(y/47)+y*.12
d=np.abs(X-rx(Y)+fine*3); t=np.clip(1.5-d/19,0,1); wtr=mix(C(26,52,62),C(58,98,106),np.clip(.4+.35*noise(H,W,2.0,14,sx=2.2,sy=.7),0,1)); g=mix(g,C(58,50,36),np.clip(1.4-d/27,0,1)*.6); g=mix(g,wtr,t)
img=g.copy()
def poly(pts,col,a=1.0,blur=0):
    m=np.zeros((H,W),np.float32); cv2.fillPoly(m,[np.array(pts,np.int32)],1.0,cv2.LINE_AA)
    if blur: m=cv2.GaussianBlur(m,(0,0),blur)
    global img; img=mix(img,col if isinstance(col,np.ndarray) and col.ndim==3 else np.broadcast_to(np.asarray(col,np.float32),img.shape),m*a)
# a bridge over the stream
bx,by=int(rx(float(py(600.)))),int(py(600.)); bx=int(rx(float(by)))
poly([(bx-44,by-20),(bx+44,by-26),(bx+46,by+24),(bx-42,by+30)],C(20,16,12),.55,5)
for i in range(12): x=bx-42+i*7.3; poly([(x,by-19),(x+6,by-20),(x+7,by+20),(x+1,by+21)],C(118,84,50)+random.uniform(-16,14))
# the rock with the mine
cx,cy=1235,300
rk=noise(H,W,2.3,5); r=np.sqrt(((X-cx)/300)**2+((Y-(cy-70))/170)**2)+.11*rk; m=np.clip((1.02-r)*14,0,1)*(Y<cy+62+8*fine)
rk2=mix(C(70,62,53),C(122,109,92),np.clip(.5+.22*rk+(cy-40-Y)/260,0,1))+((light(rk,24)+light(fine,13)))[...,None]
sh=cv2.GaussianBlur(np.roll(m,(26,22),(0,1)),(0,0),16); img*= (1-.6*sh)[...,None]; img=mix(img,rk2,m)
for i in range(7): # ledges
    y0=cy-190+i*34; e=np.clip(1-np.abs(Y-(y0+18*np.sin(X/61+i*2)+rk*9))/4.5,0,1)*m; img*=(1-.5*e)[...,None]
ent=[(cx-46,cy+62),(cx-44,cy+4),(cx-30,cy-14),(cx+30,cy-14),(cx+44,cy+4),(cx+46,cy+62)]
poly(ent,C(12,9,7),1,3); poly(ent,C(8,6,5),1)
gl=np.exp(-(((X-cx)/46)**2+((Y-(cy+34))/40)**2)); img+=(gl*118)[...,None]*C(1,.60,.22)
def beam(x0,y0,x1,y1,w):
    a=math.atan2(y1-y0,x1-x0); nx,ny=-math.sin(a)*w/2,math.cos(a)*w/2
    poly([(x0+nx+4,y0+ny+5),(x1+nx+4,y1+ny+5),(x1-nx+4,y1-ny+5),(x0-nx+4,y0-ny+5)],C(8,6,4),.6,3)
    poly([(x0+nx,y0+ny),(x1+nx,y1+ny),(x1-nx,y1-ny),(x0-nx,y0-ny)],C(104,72,42)); 
    for k in(-.28,.05,.32): poly([(x0+nx*2*k,y0+ny*2*k),(x1+nx*2*k,y1+ny*2*k),(x1+nx*2*k-nx*.12,y1+ny*2*k-ny*.12),(x0+nx*2*k-nx*.12,y0+ny*2*k-ny*.12)],C(66,43,24))
    poly([(x0-nx,y0-ny),(x1-nx,y1-ny),(x1-nx*.76,y1-ny*.76),(x0-nx*.76,y0-ny*.76)],C(150,110,68),.8)
beam(cx-52,cy+66,cx-48,cy-12,15); beam(cx+52,cy+66,cx+48,cy-12,15); beam(cx-66,cy-16,cx+66,cy-20,17); beam(cx-46,cy+12,cx-20,cy-10,8); beam(cx+46,cy+12,cx+20,cy-10,8)
# rails and a cart with ore
for k in range(9):
    q=k/8; x=cx-6-q*78; y=cy+60+q*66; beam(x-19-q*7,y+2,x+19+q*7,y-2,5)
for sd in(-1,1):
    pts=[(cx-6-q*78+sd*(12+q*6),cy+58+q*70) for q in np.linspace(0,1,12)]
    for a,b in zip(pts,pts[1:]): poly([(a[0]-1.6,a[1]),(a[0]+1.6,a[1]),(b[0]+1.6,b[1]),(b[0]-1.6,b[1])],C(150,146,140))
qx,qy=cx-66,cy+104
poly([(qx-30,qy+16),(qx+36,qy+16),(qx+40,qy+30),(qx-26,qy+30)],C(0,0,0),.55,5)
poly([(qx-29,qy-16),(qx+29,qy-16),(qx+23,qy+17),(qx-23,qy+17)],C(72,70,72)); poly([(qx-29,qy-16),(qx+29,qy-16),(qx+28,qy-11),(qx-28,qy-11)],C(128,122,116))
for i in range(11):
    x=qx-22+i*4.4; hh=random.uniform(8,19); c=random.choice([C(74,150,196),C(96,178,214),C(54,112,170)]); poly([(x-5,qy-14),(x+random.uniform(-2,2),qy-14-hh),(x+5,qy-14)],c); poly([(x-1,qy-14),(x,qy-14-hh),(x+5,qy-14)],c*.62)
for x in(qx-15,qx+15): cv2.circle(img,(int(x),int(qy+18)),7,(34,32,32),-1,cv2.LINE_AA); cv2.circle(img,(int(x),int(qy+18)),3,(110,104,98),-1,cv2.LINE_AA)
# a camp fire by the path
fx,fy=880,int(py(880.))-46
# trees, from the back to the front: a shadow, then leaves lit from the upper left
def tree(x,y,R,pal):
    global img
    m=np.zeros((H,W),np.float32); cv2.ellipse(m,(int(x+R*.55),int(y+R*.62)),(int(R*1.05),int(R*.62)),0,0,360,1,-1); b=int(R*2.6); y0,y1,x0,x1=max(0,int(y-b)),min(H,int(y+b)),max(0,int(x-b)),min(W,int(x+b))
    if y1<=y0 or x1<=x0: return
    img[y0:y1,x0:x1]*=(1-.62*cv2.GaussianBlur(m[y0:y1,x0:x1],(0,0),R*.16))[...,None]
    cv2.line(img,(int(x),int(y+R*.7)),(int(x+2),int(y)),(46,32,20),max(2,int(R*.18)),cv2.LINE_AA)
    n=int(80+R*2.2)
    L=[]
    for _ in range(n):
        a=random.uniform(0,2*math.pi); q=math.sqrt(random.random()); L.append((x+math.cos(a)*q*R,y-R*.45+math.sin(a)*q*R*.82,q,a))
    L.sort(key=lambda v:-v[2]-(v[0]-x+v[1]-y)/R*.55)
    for lx,ly,q,a in L:
        k=.5-((lx-x)+(ly-(y-R*.45)))/R*.42+random.uniform(-.13,.13); k=min(1,max(0,k)); c=pal[0]*(1-k)+pal[1]*k; rr=max(2,int(R*random.uniform(.10,.19)))
        cv2.circle(img,(int(lx),int(ly)),rr,tuple(float(v) for v in c),-1,cv2.LINE_AA)
P=[(C(14,24,15),C(74,92,42)),(C(16,28,19),C(62,86,48)),(C(20,26,12),C(96,98,42)),(C(34,24,12),C(142,92,38)),(C(16,24,18),C(58,78,50))]
T=[]
tries=0
while len(T)<225 and tries<9000:
    tries+=1; x,y=random.uniform(-20,W+20),random.uniform(0,H+30); R=random.uniform(24,47)
    if abs(y+R*.3-float(py(np.float32(x))))<R*.9+20 or abs(x-float(rx(np.float32(y))))<R*.8+14: continue
    if abs(x-cx)<175+R*.5 and cy-215<y<cy+175: continue
    if math.hypot(x-fx,y-fy)<92: continue
    if noise and random.random()<.18: continue
    if any((x-a)**2+((y-b)*1.25)**2<((R+c)*.66)**2 for a,b,c in T): continue
    T.append((x,y,R))
for x,y,R in sorted(T,key=lambda v:v[1]): tree(x,y,R,random.choices(P,[4,4,2,1.1,3])[0])
for i in range(9): a=i/9*2*math.pi; cv2.circle(img,(int(fx+15*math.cos(a)),int(fy+10*math.sin(a))),5,(98,90,80),-1,cv2.LINE_AA)
gl=np.exp(-(((X-fx)/74)**2+((Y-fy)/54)**2)); img+=(gl*105)[...,None]*C(1,.55,.18)
cv2.ellipse(img,(fx,fy-4),(7,11),0,0,360,(255,150,50),-1,cv2.LINE_AA); cv2.ellipse(img,(fx,fy-2),(4,7),0,0,360,(255,226,140),-1,cv2.LINE_AA)
# two bedrolls and a tent
poly([(fx+44,fy+14),(fx+66,fy-34),(fx+98,fy+10)],C(142,120,84)); poly([(fx+66,fy-34),(fx+98,fy+10),(fx+112,fy-6),(fx+80,fy-44)],C(96,78,52)); poly([(fx+64,fy+13),(fx+67,fy-20),(fx+78,fy+11)],C(26,19,13))
# evening: a little blue in the shadows, warm in the light, darker at the edges
img=cv2.GaussianBlur(img,(0,0),.7); lum=img.mean(2)/255
img=img*(np.array([.92,.93,1.0],np.float32)*(1-lum[...,None])+np.array([1.05,1.0,.88],np.float32)*lum[...,None]); img+=(noise(H,W,.3)*2.6)[...,None]
img*=(1.02-.34*np.clip(((X-W/2)/(W/2))**2*.7+((Y-H/2)/(H/2))**2*.5,0,1))[...,None]
save('/tmp/forest.webp',img,56); cv2.imwrite('/tmp/forest.png',np.clip(img,0,255).astype(np.uint8)[...,::-1])
