# Original soundtrack for "JUST FIVE MORE MINUTES." -- pure numpy synthesis, no samples, no vocals.
# Key: D-flat major / B-flat minor colour, ~96 bpm feel with accelerating ticks. All sounds generated here.
import json, numpy as np, soundfile as sf, subprocess, os
from scipy.signal import butter, sosfilt
SR=48000; DUR=15.0; N=int(SR*DUR); rng=np.random.default_rng(7)
d=json.load(open('out/events.json')); EV=d['events']; RS=np.array(d['rates']['suck']); RF=np.array(d['rates']['fall']); TL=d['rates']['lock']
L=np.zeros(N); R=np.zeros(N)
def tt(n): return np.arange(n)/SR
def add(sig,t0,pan=0.0,g=1.0):
    i=int(t0*SR)
    if i>=N: return
    s=sig[:N-i]; 
    if i<0: return
    L[i:i+len(s)]+=s*g*(1-max(pan,0)); R[i:i+len(s)]+=s*g*(1+min(pan,0))
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def mid(n): return 440*2**((n-69)/12)
def pluck(f,dur=1.4):          # kalimba-ish: inharmonic partials, fast decay
    t=tt(int(SR*dur)); s=0
    for k,(r,a,dc) in enumerate([(1,1,3.2),(2.76,.35,7),(5.4,.15,12),(0.5,.2,2.4)]): s=s+a*np.sin(2*np.pi*f*r*t)*np.exp(-dc*t)
    s=s*(1-np.exp(-t*900)); return s*0.5
def pad(f,dur,att=0.6,rel=1.0):
    t=tt(int(SR*dur)); s=0
    for dt in (-4,0,5): s=s+np.sin(2*np.pi*f*(1+dt/1000)*t)+0.3*np.sin(2*np.pi*f*2*(1+dt/1000)*t)
    env=np.minimum(1,t/att)*np.minimum(1,(dur-t)/rel).clip(0); return lp(s,2400)*env*0.12
def click(f=3200,dur=0.03,q=1.0):
    t=tt(int(SR*dur)); n=rng.standard_normal(len(t)); return bp(n,f*0.6,f*1.5)*np.exp(-t*160)*q
def thunk(f=70,dur=0.35):
    t=tt(int(SR*dur)); return np.sin(2*np.pi*(f+60*np.exp(-t*40))*t)*np.exp(-t*14)
# --- notes (D-flat major pentatonic: Db Eb F Ab Bb)
Db,Eb,F,Ab,Bb=1,3,5,8,10
def N_(pc,octv): return 12*(octv+1)+pc
# --- soft plucked opening motif (first second), then pulse-synced pluck arpeggio
motif=[(0.05,N_(Ab,5)),(0.30,N_(F,5)),(0.55,N_(Db,6)),(0.82,N_(Bb,5))]
for t0,n in motif: add(pluck(mid(n)),t0,pan=-0.2,g=0.55)
# --- warm midrange pulse: soft pad chords under it
chords=[(0,2.2,[Bb-12+60,Db+60,F+60]),(2.2,4.6,[Gb:=6+60,Bb+60,Db+72-12]),(4.6,8.38,[Bb+48,Db+60,F+60])]
for a,b,nts in chords:
    for n in nts: add(pad(mid(n),b-a+0.6),a,g=0.8)
# pulse: gentle low-mid thump on beats whose spacing shrinks (accelerating tick)
ticks=[]; t=0.45; gap=0.62
while t<6.3:
    ticks.append(t); t+=gap; gap=max(0.30,gap*0.965)
ticks+=[8.0]  # single tension tick before press
for i,t0 in enumerate(ticks):
    v=0.5+0.4*min(1,t0/6); add(click(2200+300*i%800,0.05)*0.9*v,t0,pan=0.1)
    add(np.sin(2*np.pi*196*tt(int(SR*0.12)))*np.exp(-tt(int(SR*0.12))*30)*0.35*v,t0)
# pluck arpeggio quickens
t=1.1; arp=[Db,F,Ab,Bb,Ab,F]; k=0; step=0.5
while t<6.2:
    add(pluck(mid(N_(arp[k%6],5)),0.9),t,pan=0.25,g=0.28+0.12*min(1,t/6)); t+=step; step=max(0.2,step*0.94); k+=1
# riser 4.5-7: filtered noise + rising tone (tension), quiet by 6.4, silent 7.0-7.8
tr=tt(int(SR*2.2)); env=np.clip(tr/2.2,0,1)**2*np.clip((2.2-tr)/0.3,0,1)
nz_=rng.standard_normal(len(tr)); ris=(lp(hp(nz_,600),1400)*(1-(tr/2.2))+hp(nz_,2500)*(tr/2.2)**2*0.6)*env*0.25+np.sin(2*np.pi*(300+500*(tr/2.2)**2)*tr)*env*0.05
add(ris,4.5)
# --- scroll clicks + sand rush shaped by real animation rates
for e in EV:
    if e['kind']=='scroll':
        g=0.55 if e.get('soft') else 0.9
        add(click(3600,0.025,1.0)*g,e['t'],pan=0.15); add(click(1800,0.05)*0.4*g,e['t']+0.012,pan=0.15)
    if e['kind']=='swish':
        sw=hp(rng.standard_normal(int(SR*0.5)),1500)*np.hanning(int(SR*0.5))*0.25*e.get('gain',1); add(sw,e['t']-0.1,g=0.7)
def rush(rate,fmax,gain,start=0):
    r=np.interp(tt(N),np.arange(len(rate))/100,rate); r=np.clip(r/ max(rate.max(),1e-6),0,1)**0.6
    nz=rng.standard_normal(N); out=bp(nz,2500,6500)*r + bp(rng.standard_normal(N),900,2200)*r*0.5
    return out*gain
sr=rush(RS,6500,0.55); sr=sr*(1+0.35*np.sin(2*np.pi*55*tt(N)))
L+=sr*0.9; R+=sr*0.9
fr=rush(RF,5000,0.28); fr=fr*np.where(tt(N)>8.55,1,0); L+=fr*0.8; R+=fr*0.8
# --- press click and lock
add(click(2500,0.02)*0.9,8.28,pan=0.3); add(thunk(120,0.12)*0.35,8.28)
add(click(4200,0.012)*1.3,TL,pan=0.2); add(click(1500,0.04)*0.6,TL+0.006); add(thunk(62,0.5)*0.7,TL)
# mask: musical pause 8.0-9.3 -> duck everything else except lock sounds, sand fall continues quietly
duck=np.ones(N); t_=tt(N)
duck*=1-0.95*np.clip((t_-7.0)/0.5,0,1)*np.clip((9.3-t_)/0.25,0,1)*(t_<9.3)
duck=np.maximum(duck,0.0)
L*=duck; R*=duck
# re-add lock sounds and quiet sand after duck
add(click(4200,0.012)*1.3,TL,pan=0.2); add(click(1500,0.04)*0.6,TL+0.006); add(thunk(62,0.5)*0.7,TL)
add(click(2500,0.02)*0.9,8.28,pan=0.3); add(thunk(120,0.12)*0.35,8.28)
L+=fr*0.4*(t_>8.5)*(t_<9.4); R+=fr*0.4*(t_>8.5)*(t_<9.4)
# --- resolution: warm Db major add9 swell from 9.35, bloom at 10.9, held to 14.3, fade
res=[(9.35,[N_(Db,3)]),(9.9,[N_(Db,3),N_(Ab,3)])]
for n in [N_(Db,3),N_(Ab,3),N_(F,4),N_(Db,5),N_(Eb,5)]: add(pad(mid(n),5.6,att=1.2,rel=1.6),10.8,g=1.1)
for n in [N_(Db,3),N_(Ab,3)]: add(pad(mid(n),1.8,att=0.4,rel=0.8),9.4,g=0.8)
for t0,n in [(10.95,N_(Ab,5)),(11.45,N_(Db,6)),(12.1,N_(F,6)),(12.9,N_(Ab,5)),(13.7,N_(Db,6))]: add(pluck(mid(n),1.8),t0,pan=-0.15,g=0.5)
add(thunk(55,1.2)*0.35,10.85)
# --- master: phone-speaker friendly (cut deep bass), normalise, fades
for ch in (L,R): ch[:]=hp(ch,90)
M=np.stack([L,R],1); M*=np.minimum(1,tt(N)/0.04)[:,None]*np.minimum(1,np.clip((DUR-tt(N))/1.0,0,1))[:,None]
M/= np.abs(M).max()+1e-9; M*=0.9
os.makedirs('../output',exist_ok=True); sf.write('../output/audio_raw.wav',M,SR)
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','../output/audio_raw.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=7,apad=whole_dur=15','-t','15','-ar','48000','../output/audio.wav'],check=True)
os.remove('../output/audio_raw.wav'); print('audio ok')
