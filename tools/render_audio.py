"""Sfx.js / music.js'deki 8-bit sentezi gerçek WAV dosyalarına çevirir -> assets/audio/"""
import numpy as np, json, subprocess, wave, os
SR=22050
os.makedirs('assets/audio',exist_ok=True)
def osc(t,f,typ):
    ph=np.cumsum(f)/SR
    if typ=='square': return np.sign(np.sin(2*np.pi*ph))
    if typ=='triangle': return 2*np.abs(2*(ph%1)-1)-1
    if typ=='sawtooth': return 2*(ph%1)-1
    return np.sin(2*np.pi*ph)
def tone(buf,start,typ='square',f0=440,f1=None,dur=.08,vol=1):
    f1=f1 or f0; n=int(dur*SR); t=np.arange(n)/SR
    f=f0*(max(30,f1)/f0)**(t/dur)
    g=vol*(0.0001/1)**(t/dur)  # exp decay to .0001
    w=osc(t,f,typ)*g*0.5
    s=int(start*SR); e=min(len(buf),s+n)
    if e>s: buf[s:e]+=w[:e-s]
def noise(buf,start,dur,vol):
    n=int(dur*SR); w=(np.random.rand(n)*2-1)*(1-np.arange(n)/n)*vol*0.5
    s=int(start*SR); e=min(len(buf),s+n); buf[s:e]+=w[:e-s]
def save(name,b,gain=0.8):
    m=np.abs(b).max() or 1; b=b/m*gain
    with wave.open(f'assets/audio/{name}.wav','wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((b*32767).astype('<i2').tobytes())
def mk(d): return np.zeros(int(SR*d))
def S(typ='square',f=440,to=None,dur=.08,vol=1,delay=0): return ('t',typ,f,to,dur,vol,delay)
SFX={
 'shoot':[S(f=880,to=440,dur=.06,vol=.6)],
 'special':[S('sawtooth',300,900,.12,.5)],
 'jump':[S(f=300,to=600,dur=.07,vol=.3)],
 'land':[S('triangle',160,90,.05,.5)],
 'hurt':[S(f=600,to=120,dur=.18)],
 'enemyHit':[S('triangle',500,250,.05,.6)],
 'deflect':[S(f=1200,to=1500,dur=.05,vol=.4)],
 'explode':[('n',.3,.9,0)],
 'bigExplode':[('n',.8,1.2,0),S('sawtooth',200,40,.8)],
 'pickup':[S(f=700,dur=.05),S(f=1100,dur=.06,delay=.05)],
 'oneUp':[S(f=f,dur=.08,delay=i*.08) for i,f in enumerate([523,659,784,1046])],
 'select':[S(f=660,to=990,dur=.06,vol=.5)],
 'move':[S(f=440,dur=.03,vol=.4)],
 'door':[S('triangle',120,240,.4)],
 'error':[S(f=160,to=140,dur=.1,vol=.5)],
 'death':[S(f=f,to=f*.7,dur=.12,delay=i*.1) for i,f in enumerate([600,450,300,150])],
 'bossFill':[S(f=300,to=320,dur=.03,vol=.4)],
 'victory':[S(f=f,dur=.14,delay=i*.13) for i,f in enumerate([392,523,659,784,659,784,1046])],
 'stomp':[('n',.25,1,0),S('triangle',90,40,.3)],
}
for name,evs in SFX.items():
    b=mk(1.2)
    for e in evs:
        if e[0]=='t':
            _,typ,f,to,dur,vol,delay=e; tone(b,delay,typ,f,to,dur,vol)
        else: noise(b,e[3],e[1],e[2])
    save(name,b)
tr=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {TRACKS,NOTE_HZ} from './src/config/music.js';console.log(JSON.stringify({TRACKS,NOTE_HZ}))"]))
H=tr['NOTE_HZ']
for name,t in tr['TRACKS'].items():
    st=60/t['bpm']/2; n=len(t['lead']); b=mk(n*st+.5)
    for i in range(n):
        l=t['lead'][i]; bs=t['bass'][i] if i<len(t['bass']) else '-'
        if l!='-': tone(b,i*st,'square',H[l],None,st*.82,.22*2)
        if bs!='-': tone(b,i*st,'triangle',H[bs],None,st*.88,.22*2.8)
    L=int(n*st*SR); out=b[:L].copy(); tail=b[L:]; out[:len(tail)]+=tail  # kuyruğu başa sar: kusursuz döngü
    save('music_'+name,out,0.6)
print(len(SFX),'sfx',len(tr['TRACKS']),'muzik')
