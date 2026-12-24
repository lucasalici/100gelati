"""Compone e registra la musica del libro (ninna, panna, mmm, tocchi) in mp3 nella cartella corrente.

Servono ffmpeg, numpy, scipy e i campioni nella cartella "campioni" (o nel percorso della variabile CAMPIONI):
  git clone --depth 1 https://github.com/sgossner/vsco-2-ce campioni/vsco-2-ce        (CC0)
  npm pack @audio-samples/piano-velocity4 e @audio-samples/piano-velocity6             (CC BY 3.0, Alexander Holm)
  estratti in campioni/piano-velocity4 e campioni/piano-velocity6
Poi: python3 strumenti/musica.py  e copia gli mp3 in sito/suono/.
"""
import numpy as np,subprocess,re,glob,os
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100; rs=np.random.RandomState(4)
CAMPIONI=os.environ.get('CAMPIONI','campioni')
V=CAMPIONI+'/vsco-2-ce/Strings/'; P=CAMPIONI+'/piano-velocity%d/audio/'
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(n):
    m=re.match(r'([A-G])(#|b)?(\d)',n); return 12*(int(m[3])+1)+N[m[1]]+{'#':1,'b':-1,None:0}[m[2]]
def load(f):
    d=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(d,np.float32).reshape(-1,2).astype(float); e=np.abs(x).max(1); i=np.argmax(e>e.max()*.02); return x[max(0,i-200):]
def f0(x,nom):
    s=x[int(.5*SR):int(1.7*SR)].mean(1); s=s*np.hanning(len(s)); S=np.abs(np.fft.rfft(s,1<<19)); fr=np.fft.rfftfreq(1<<19,1/SR)
    best=[];
    for h in (1,2,3):
        b=(fr>nom*h*.96)&(fr<nom*h*1.04); best.append((S[b].max(),fr[b][S[b].argmax()]/h))
    return max(best)[1]
def bank(files,key):
    B={}
    for f in files:
        n=key(f); m=midi(n); x=load(f); nom=440*2**((m-69)/12); r=f0(x,nom)/nom; x=x/np.abs(x).max(); B[m]=(x,r)
    return B
vio=bank(glob.glob(V+'Solo Violin/Arco Vib/*_p.wav'),lambda f:f.split('_')[-2])
sez=bank([f for f in glob.glob(V+'Violin Section/susVib/*.wav') if '_v1' in f] or glob.glob(V+'Violin Section/susVib/*.wav'),lambda f:re.search(r'_([A-G]#?\d)_',f)[1]); print('sezione',{m:round(1200*np.log2(q)) for m,(x,q) in sorted(sez.items())})
cel=bank(glob.glob(V+'Cello Section/susvib/*v1_1.wav'),lambda f:os.path.basename(f).split('_')[1])
sez={k+12:v for k,v in sez.items()}; cel={k+12:v for k,v in cel.items()} # nei file i nomi sono un'ottava sotto
pf={v:bank([f for f in glob.glob(P%v+'*.ogg') if 1<=int(re.search(r'(\d)v',f)[1])<=6],lambda f:os.path.basename(f).split('v')[0]) for v in (4,6)}
print('intonazione violino (cent):',{m:round(1200*np.log2(r)) for m,(x,r) in sorted(vio.items())}); print('violoncelli:',{m:round(1200*np.log2(r)) for m,(x,r) in sorted(cel.items())})
def pitched(B,m,dur):
    k=min(B,key=lambda q:abs(q-m)); x,r=B[k]; rate=2**((m-k)/12)/r; n=min(int(dur*SR),int((len(x)-2)/rate)); t=np.arange(n)*rate; i=t.astype(int); f=(t-i)[:,None]; return x[i]*(1-f)+x[i+1]*f
def add(buf,x,t,g,pan=0):
    i=int(t*SR); x=x[:max(0,len(buf)-i)]; buf[i:i+len(x)]+=x*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.3
def piano(buf,n,t,d,v,pan=0):
    m=midi(n); x=pitched(pf[6 if v>.62 else 4],m,d+2.2); L=len(x); e=np.ones(L); k=int(d*SR)
    if k<L: e[k:]=np.exp(-np.arange(L-k)/SR*3.2)
    e[-400:]*=np.linspace(1,0,min(400,L)); add(buf,x*e[:,None],max(0,t+rs.normal(0,.012)),v,pan+(m-60)/90)
def bow(buf,B,n,t,d,v,pan=0,att=.28,rel=.45,swell=.25):
    x=pitched(B,midi(n),d+rel+.45)[int(.45*SR):]; L=len(x); u=np.arange(L)/SR; e=np.clip(u/att,0,1)**1.3*np.clip((L/SR-u)/rel,0,1)**1.4*(1-swell+swell*np.sin(np.pi*np.clip(u/(d+rel),0,1))); add(buf,x*e[:,None],max(0,t-.05),v,pan)
def room(buf,sec=2.8,wet=.3,lp=5200):
    n=int(sec*SR); ir=rs.randn(n,2)*np.exp(-np.arange(n)/SR*(6.9/sec))[:,None]; ir[:int(.018*SR)]=0; ir=sosfilt(butter(2,[180,lp],'band',fs=SR,output='sos'),ir,axis=0); ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(buf[:,c],ir[:,c])[:len(buf)] for c in (0,1)],1); return buf+w*wet
def save(x,name,rms=-21,br='112k'):
    act=np.sqrt((x**2).mean()); x=x*10**(rms/20)/act; pk=np.abs(x).max()
    if pk>.8: x=np.tanh(x/pk*1.1)*.8/np.tanh(1.1)
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a',br,name],input=x.astype(np.float32).tobytes()); print(name,round(len(x)/SR,1),'s picco',round(np.abs(x).max(),2),os.path.getsize(name)//1024,'KB')
Q=.88; B3=Q*3
CH=[('F2','A3 C4 E4'),('Bb2','A3 D4'),('F2','A3 C4 E4'),('Bb2','A3 D4 F4'),('D2','F3 A3 C4'),('G2','Bb3 D4 F4'),('C3','Bb3 D4 F4'),('C3','Bb3 C4 E4'),
('F2','A3 C4 E4'),('Bb2','A3 D4'),('A2','G3 C4 E4'),('D3','F3 A3 C4'),('G2','Bb3 D4'),('C3','G3 Bb3 E4'),('F2','A3 C4 E4'),('F2','A3 C4'),
('D3','F3 A3 D4'),('A2','G3 C4 E4'),('Bb2','F3 A3 D4'),('A2','F3 A3 C4'),('G2','Bb3 D4'),('Bb2','F3 G3 Db4'),('C3','F3 A3'),('C3','E3 G3 Bb3'),
('F2','A3 C4 E4'),('Bb2','A3 D4'),('F2','A3 C4'),('F2','C3 A3')]
RH={0:[(1,'E5',1),(2,'C5',1)],1:[(0,'D5',3)],2:[(1,'E5',1),(2,'G5',1)],3:[(0,'F5',3)],4:[(1,'F5',1),(2,'E5',1)],5:[(0,'D5',2),(2,'Bb4',1)],6:[(0,'C5',2),(2,'D5',1)],7:[(0,'E5',3)],
11:[(1,'C5',1),(2,'E5',1)],15:[(1,'C5',1),(2,'E5',1)],19:[(1,'F5',1),(2,'A5',1)],24:[(1,'C5',1),(2,'A5',1)],25:[(0,'F5',3)],26:[(1,'C5',1),(2,'A4',1)],27:[(0,'F4',3)]}
VL=[(8,0,'A4',3),(9,0,'D5',2),(9,2,'C5',1),(10,0,'E5',2),(10,2,'C5',1),(11,0,'F5',3),(12,0,'D5',2),(12,2,'Bb4',1),(13,0,'C5',1.5),(13,1.5,'G4',1.5),(14,0,'A4',5),
(16,0,'F5',3),(17,0,'E5',2),(17,2,'C5',1),(18,0,'D5',3),(19,0,'C5',2),(19,2,'A4',1),(20,0,'Bb4',2),(20,2,'D5',1),(21,0,'Db5',3),(22,0,'C5',3),(23,0,'G4',2),(23,2,'E4',1),(24,0,'F4',6)]
T=28*B3+7; a=np.zeros((int(T*SR),2)); t0=.4
for i,(b,c) in enumerate(CH):
    t=t0+i*B3; soft=.8 if 7<i<24 else 1; rit=(i==27)*.12
    piano(a,b,t,B3*.98,.5*soft)
    for j,n in enumerate(c.split()):
        piano(a,n,t+Q+j*.018+rit,Q*1.9,.30*soft)
        if i%4!=3 and i<26: piano(a,n,t+2*Q+j*.014,Q*1.0,.2*soft)
    for q,n,d in RH.get(i,[]): piano(a,n,t+q*Q+rit*q,d*Q*1.05,.62 if i<8 else .42)
def archi(VL,t0,Q,nb,like):
    v=np.zeros_like(like)
    for k,(b,q,n,d) in enumerate(VL):
        f=k==len(VL)-1
        bow(v,sez,n,t0+(b*nb+q)*Q-.12,d*Q+.12,.42,-.1,att=.75,rel=1.9 if f else .75,swell=.35)
        bow(v,vio,n,t0+(b*nb+q)*Q-.05,d*Q+.05,.10,.05,att=.85,rel=1.6 if f else .7,swell=.4)
    v=sosfilt(butter(2,2300,fs=SR,output='sos'),v,axis=0); return sosfilt(butter(1,170,'high',fs=SR,output='sos'),v,axis=0)
def pareggia(v,a,i,j,db):
    r=lambda x:20*np.log10(np.sqrt((x[int(i*SR):int(j*SR)]**2).mean())); return v*10**((db-(r(v)-r(a)))/20)
viol=pareggia(archi(VL,t0,Q,3,a),a,25,60,-4.5); sub=np.zeros_like(a)
for b,n,l in [(16,'D3',1),(17,'A2',1),(18,'Bb2',1),(19,'A2',1),(20,'G2',1),(21,'Bb2',1),(22,'C3',2),(24,'F2',2)]: bow(sub,cel,n,t0+b*B3,l*B3,.12,.2,att=.9,rel=1.1)
save(room(a+viol*1.0+sub,3.4,.4),'ninna.mp3')
# Panna Montata: valzer lento e un po' solenne, re minore
q=.72; m=q*3; CP=[('D2','A3 D4 F4'),('D2','A3 D4 F4'),('G2','Bb3 D4 G4'),('A2','G3 C#4 E4'),('Bb1','F3 Bb3 D4'),('E2','G3 Bb3 E4'),('A2','A3 D4 F4'),('A2','G3 C#4 E4'),
('D2','A3 D4 F4'),('C2','G3 C4 E4'),('Bb1','F3 Bb3 D4'),('F2','A3 C4 F4'),('G2','Bb3 D4'),('D2','A3 D4 F4'),('A2','G3 C#4 E4'),('D2','A3 D4'),
('F2','A3 C4 F4'),('C2','G3 C4 E4'),('Bb1','F3 Bb3 D4'),('F2','A3 C4'),('G2','Bb3 D4 G4'),('D2','A3 D4 F4'),('A2','G3 C#4 E4'),('D2','A3 D4 F4')]
RP={0:[(0,'D5',2),(2,'E5',1)],1:[(0,'F5',3)],2:[(0,'G5',1),(1,'F5',1),(2,'D5',1)],3:[(0,'E5',3)],4:[(0,'F5',2),(2,'D5',1)],5:[(0,'G5',1),(1,'E5',1),(2,'Bb4',1)],6:[(0,'A4',2),(2,'D5',1)],7:[(0,'C#5',3)],16:[(0,'A5',2),(2,'G5',1)],17:[(0,'G5',1),(1,'E5',1),(2,'C5',1)],18:[(0,'F5',2),(2,'D5',1)],19:[(0,'C5',3)],20:[(0,'D5',1),(1,'G5',1),(2,'Bb5',1)],21:[(0,'A5',3)],22:[(0,'G5',1),(1,'E5',1),(2,'C#5',1)],23:[(0,'D5',3)]}
VP=[(8,0,'D4',2),(8,2,'F4',1),(9,0,'G4',2),(9,2,'E4',1),(10,0,'F4',3),(11,0,'A4',3),(12,0,'Bb4',2),(12,2,'G4',1),(13,0,'A4',3),(14,0,'E4',2),(14,2,'C#4',1),(15,0,'D4',3),(20,0,'D4',3),(21,0,'F4',3),(22,0,'E4',3),(23,0,'D4',3)]
b2=np.zeros((int((24*m+6)*SR),2))
for i,(b,c) in enumerate(CP):
    t=.4+i*m; k=.8 if 8<=i<16 else 1; piano(b2,b,t,m*.9,.52*k)
    for j,n in enumerate(c.split()): piano(b2,n,t+q+j*.01,q*.55,.26*k); piano(b2,n,t+2*q+j*.01,q*.55,.2*k)
    for z,n,d in RP.get(i,[]): piano(b2,n,t+z*q,d*q*1.02,.6)
v2=pareggia(archi(VP,.4,q,3,b2),b2,19,33,-4)
save(room(b2+v2,3,.34),'panna.mp3')
# il mmm dei freezer: violoncelli tenuti, ciclo senza stacco
L=12.0; h=np.zeros((int((L+3)*SR),2))
for n,g,p in (('F2',.5,-.3),('C3',.34,.3),('F3',.14,0)):
    for t,d in ((0,5.2),(4.6,5.2),(9.2,5.2)): bow(h,cel,n,t,d,g,p,att=1.1,rel=1.1,swell=.1)
h=sosfilt(butter(2,900,fs=SR,output='sos'),h,axis=0); n=int(L*SR); x=int(2.5*SR); w=np.linspace(0,1,x)[:,None]; y=h[x:n+x].copy() if False else h[:n+x].copy(); z=y[:n].copy(); z[:x]=y[:x]*np.sqrt(w)+y[n:n+x]*np.sqrt(1-w); save(z,'mmm.mp3',-25,'80k')
# tocchi: pizzicato di violino e una nota di piano
piz=bank(glob.glob(V+'Solo Violin/Pizz/*_p_RR1.wav'),lambda f:f.split('_')[-3])
for i,nn in enumerate(['F4','A4','C5','D5','F5']):
    q=np.zeros((int(1.8*SR),2)); x=pitched(piz,midi(nn),.9); add(q,x*np.linspace(1,0,len(x))[:,None]**1.2,0,.6); piano(q,nn,.0,.5,.25); q=room(q,1.6,.25); q*=np.linspace(1,0,len(q))[:,None]**.6; save(q,f'tocco{i+1}.mp3',-27,'64k')
