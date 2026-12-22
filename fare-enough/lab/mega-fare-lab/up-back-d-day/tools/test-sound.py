"""Tests for src/sound.js in real Chrome. Nobody listens here: everything is measured from rendered samples.
 python3 tools/test-sound.py [--sound src/sound.js] [--src src] [--out /tmp/sound] [--only unit|real|landing]
 unit    core.js + sound.js + a small moving test sea, so that one cause at a time can be switched off
 real    the whole current src, headless of drawing: the real sea is frozen and the surf must die
 landing 20 s scripted landing on the real physics -> landing.wav and landing.png (spectrogram)"""
import sys,os,json,fcntl,argparse,base64,re
import numpy as np
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A=argparse.ArgumentParser();A.add_argument('--sound',default=R+'/src/sound.js');A.add_argument('--src',default=R+'/src');A.add_argument('--out',default='/tmp/sound');A.add_argument('--only',default='');A=A.parse_args()
os.makedirs(A.out,exist_ok=True);rd=lambda p:open(p,encoding='utf8').read();js=lambda s:'<script>'+re.sub(r'</script','<\\/script',s,flags=re.I)+'</script>'
three=js(rd(R+'/vendor/three.min.js'));fails=[]
def ok(name,cond,info=''):
    print(('PASS ' if cond else 'FAIL ')+name,info,flush=True)
    if not cond:fails.append(name)
db=lambda x:round(float(20*np.log10(max(1e-9,np.sqrt(np.mean(np.square(x)))))),1)

COUNT='''<script>/* independent count of live audio nodes: made minus disconnected */
window.alive=new Set();for(const k of Object.getOwnPropertyNames(BaseAudioContext.prototype))if(/^create/.test(k)&&!/Buffer$|PeriodicWave/.test(k)){const f=BaseAudioContext.prototype[k];BaseAudioContext.prototype[k]=function(...a){const n=f.apply(this,a);alive.add(n);return n}}
const dis=AudioNode.prototype.disconnect;AudioNode.prototype.disconnect=function(...a){alive.delete(this);return dis.apply(this,a)};
window.made=0;for(const K of['AudioContext','webkitAudioContext'])if(window[K]){const O=window[K];window[K]=class extends O{constructor(...a){super(...a);made++;window.live=this}}}</script>'''
MOCK='''
D.gfx=true;D.crafts=[];D.beasts=[];D.ropes=[];D.people=[];
{const N=192;D.sea={level:-.3,field:{N,dx:.5,x0:-48,z0:-30,h:new Float32Array(N*N),hu:new Float32Array(N*N),hv:new Float32Array(N*N),B:new Float32Array(N*N),foam:new Float32Array(N*N)},sample(x,z,o={}){o.depth=0;o.eta=0;o.foam=0;o.w=0;return o}};const F=D.sea.field;
 D.beachY=z=>z<-16?1:z<20?.9-.05*(z+16):-.9-.09*(z-20);window.waveH=.9;window.frozen=false;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)F.B[j*N+i]=D.beachY(-30+(j+.5)*.5);
 D.mod({name:'mocksea',order:10,step(dt){if(frozen)return;const T=D.time;for(let j=0;j<N;j++){const z=-30+(j+.5)*.5;for(let i=0;i<N;i++){const q=j*N+i,ph=((z+3.2*T+i*.02)%22+22)%22,cr=Math.exp(-ph*.35)*(ph<.5?ph*2:1)*waveH*D.sm(60,24,z)*D.sm(-8,12,z),h=Math.max(0,D.sea.level+cr-F.B[q]);F.h[q]=h;F.hv[q]=h*(ph<4?-2.2*cr:.7*D.sm(20,0,z));F.foam[q]=Math.max(F.foam[q]*(1-dt/2),cr>.3&&ph<2&&z<30?1:0)}}}})}
D.camera=new THREE.PerspectiveCamera(30,.5,.1,400);D.look0=(x,z)=>{D.camera.position.set(x,20,z+30);D.camera.lookAt(x,0,z);D.camera.updateMatrixWorld()};D.look0(0,20);
'''
RENDER='''
window.render=async(secs,fn,{fps=60,tap='',each=null}={})=>{const ac=new OfflineAudioContext(2,Math.round(secs*44100),44100);let dest=ac.destination;const g=D.soundGraph(ac,dest);window.g=g;D.sound.on=true;D.sound.use(g);window.heard=0;let evt=0;const ev=g.event;D.sound.use({...g,event:(...a)=>{heard++;const q=performance.now();ev(...a);evt+=performance.now()-q}});
 if(tap){g.taps.master.gain.value=0;const t=ac.createGain();g.taps[tap].connect(t);t.connect(dest)}
 const n=Math.floor(secs*fps);const cs=[];for(let i=1;i<n;i++)ac.suspend(i/fps).then(()=>{try{if(fn)fn(i/fps,i);D.step();const a=performance.now();g.update(1/fps);cs.push(performance.now()-a+evt);evt=0}catch(e){window.err=String(e.stack)}ac.resume()});
 const b=await ac.startRendering();D.sound.use(null);cs.sort((a,b)=>a-b);window.cost={median:cs[cs.length>>1],p95:cs[cs.length*.95|0],worst:cs[cs.length-1]};window.err&&console.error(window.err);const f=new Float32Array(b.length*2);for(let i=0;i<b.length;i++){f[i*2]=b.getChannelData(0)[i];f[i*2+1]=b.getChannelData(1)[i]}
 const u=new Uint8Array(f.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
'''
PRE='''/* must run inside the page: Playwright's evaluate counts as a user gesture */
D.sound.unlock();D.sound.set(true);D.sound.music('loading');for(let i=0;i<30;i++){D.events.emit('hit',{pos:{x:0,y:0,z:20},impulse:5e3});D.frame(1/60)}window.pre=made+'/'+(D.sound.graph===null);'''
def audio(b):return np.frombuffer(base64.b64decode(b),np.float32).reshape(-1,2)
def page(p,name,html,query='?seed=1'):
    f=f'{A.out}/{name}.html';open(f,'w').write(html);b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    g=b.new_context(viewport={'width':390,'height':700}).new_page();g.set_default_timeout(280000);g.on('pageerror',lambda e:(print('PAGE ERROR',e),fails.append('page error')));g.on('console',lambda m:(print('console',m.type,m.text[:500]),fails.append('console')) if m.type in('error','warning') and 'deprecated with r150' not in m.text and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None);g.goto('file://'+f+query);return b,g
S=44100
def spec(x):
    x=x.mean(1);n=int(.25*S);x=np.pad(x,(0,n))[:n];P=np.abs(np.fft.rfft(x*np.hanning(2*n)[n:]))**2;f=np.fft.rfftfreq(n,1/S);P/=P.sum()+1e-20
    e=np.geomspace(40,14000,25);return np.array([P[(f>=a)&(f<b)].sum() for a,b in zip(e,e[1:])]),float((P*f).sum())

def unit(p):
    b,g=page(p,'unit','<body>'+COUNT+three+js(rd(R+'/src/core.js'))+js(MOCK)+js(rd(A.sound))+js('D.init();'+RENDER+PRE)+'</body>')
    # --- silence before a gesture
    r=g.evaluate("pre+'/'+made+'/'+(D.sound.graph===null)");ok('no audio context before a gesture, though unlock, set, music, events and frames all ran',r=='0/true/0/true',r)
    t=g.evaluate("(()=>{const o=[];for(const n of D.sound.names){const a=performance.now();const b=D.sound.bake(n);const m=performance.now()-a;let k=0;for(const x of b)k=Math.max(k,Math.abs(x));if(!(k>.5&&k<1.01))o.push(n+' peak '+k);o.t=(o.t||0)+m;(o.l=o.l||[]).push([n,+m.toFixed(1)])}o.l.sort((a,b)=>b[1]-a[1]);return{bad:o,total_ms:o.t,slowest:o.l.slice(0,8)}})()")
    ok('all baked sounds are finite and scaled',not t['bad'],t)
    g.mouse.click(100,100);g.wait_for_timeout(700)
    ok('running after a click',g.evaluate("made===1&&live.state==='running'"),g.evaluate("D.sound.graph.tune"))
    g.evaluate("D.sound.music(null)")
    # --- node count comes back, live context
    g.evaluate("window.iv=setInterval(()=>{D.frame(1/60)},16)");g.wait_for_timeout(1500);base=g.evaluate('alive.size')
    g.evaluate("""(()=>{let i=0;const T=['hit','splash','foot','breaker','aground','snap','bite','crush','bail','dig','bray','bark','steal','drop','grab','say','sunk','capsize'];window.pk=0;const h=setInterval(()=>{for(let k=0;k<2;k++)D.events.emit(T[i%T.length],{pos:{x:(i%7)*3-9,y:0,z:20},impulse:4000,size:1,speed:2,wet:1,load:900,text:'hey!'});pk=Math.max(pk,alive.size);if(++i>=80)clearInterval(h)},25)})()""")
    g.wait_for_timeout(2300);pk=g.evaluate('pk');g.wait_for_timeout(10000);end=g.evaluate('alive.size');ok('live nodes return to baseline 10 s after a burst',pk>base+20 and end==base,dict(base=base,peak=pk,end=end))
    g.evaluate("clearInterval(iv);D.sound.set(false)");g.wait_for_timeout(600);ok('set(false) suspends',g.evaluate("live.state")=='suspended')
    # --- surf follows the sea
    R1=lambda js,**k:audio(g.evaluate(js))
    x=R1("(async()=>{frozen=false;return render(14,t=>{if(t>7)frozen=true},{tap:'surf'})})()");a,z=db(x[3*S:7*S]),db(x[11*S:]);ok('surf dies when the sea is frozen',a-z>40,f'moving {a} dB, frozen {z} dB')
    r=[]
    for h in(.4,.8,1.3):
        x=R1("(async()=>{frozen=false;waveH=%f;D.sea.field.foam.fill(0);return render(9,null,{tap:'surf'})})()"%h)[3*S:];m=x.mean(1);P=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/S);r.append((h,db(x),round(float(P[f<200].sum()/P.sum()),3)))
    ok('bigger waves are louder',r[0][1]<r[1][1]<r[2][1],r)
    x=R1("(async()=>{waveH=.9;const f=D.sea.field;D.mods.find(m=>m.name==='mocksea').post=()=>{for(let j=0;j<192;j++)for(let i=0;i<96;i++){f.h[j*192+i]=f.hv[j*192+i]=f.foam[j*192+i]=0}};const r=await render(8,null,{tap:'surf'});delete D.mods.find(m=>m.name==='mocksea').post;return r})()")[3*S:];hp=lambda v:np.fft.irfft(np.where(np.fft.rfftfreq(len(v),1/S)>300,np.fft.rfft(v),0),len(v));l,rr=db(hp(x[:,0])),db(hp(x[:,1]));ok('surf above 300 Hz comes from the right when only the right half has sea',rr-l>4,f'L {l} R {rr}')
    # --- no clipping
    x=R1("(async()=>{D.crafts=[{kind:'craft',size:'wide',id:3,pos:{x:0,y:0,z:20},ramp:1,rpm:1,load:1}];return render(4,(t,i)=>{if(t>1&&t<2)for(let k=0;k<(i%3?1:0);k++)D.events.emit(['hit','splash','ramp','crush','breaker'][(i/3|0)%5],{pos:{x:i%5-2,y:0,z:20},impulse:16000,what:'land',size:2,materialA:['iron','brick','pail'][i%3],materialB:'iron',a:{id:i,mass:900},b:{id:1,mass:8000}})})})()");n=g.evaluate('heard');k=float(np.abs(x).max());ok('40 loud events in one second stay under 1.0',k<.97 and n>=38,dict(events=n,peak=round(k,3),burst_rms=db(x[S:2*S]),samples_over_0_9=int((np.abs(x)>.9).sum()),cost_ms=g.evaluate('cost')))
    # --- impacts differ
    names=['iron','wood','pail','rubber','sand','brick'];sp={}
    for n in names:
        x=R1("(async()=>{D.crafts=[{kind:'craft',id:1,pos:{x:0,y:0,z:20},ramp:0,rpm:0}];D.active=null;frozen=true;D.sea.field.h.fill(0);return render(1.6,(t,i)=>{if(i===12)D.events.emit('hit',{pos:{x:0,y:0,z:20},impulse:400,materialA:'%s',materialB:'%s'})},{tap:'near'})})()"%(n,n));y=x
        i0=int(np.argmax(np.abs(y).max(1)>1e-4));sp[n],c=spec(y[i0:]);en=np.cumsum((y[i0:]**2).sum(1));sp[n+'_c']=(round(c),round(float(np.argmax(en>.95*en[-1]))/S*1000))
    d=min((round(float(np.abs(sp[a]-sp[b]).sum()/2),2),a,b) for i,a in enumerate(names) for b in names[i+1:]);ok('impact spectra differ, smallest distance of any pair (0 same, 1 disjoint)',d[0]>.25,d);print('   centroid Hz, ms to 95% energy',{n:sp[n+'_c'] for n in names})
    # --- the ramp: muffled, quiet, open
    x=R1("""(async()=>{D.sea.level=-.3;frozen=false;waveH=.9;const c={kind:'craft',size:'small',id:4,pos:{x:0,y:0,z:16},ramp:0,rpm:.3,load:.2};D.crafts=[c];D.active=c;D.look0(0,16);
      return render(12,(t,i)=>{if(Math.abs(t-6)<.005)D.events.emit('ramp',{what:'release',pos:{x:0,y:0,z:11}});if(t>6)c.ramp=Math.min(1,(t-6)/.9);if(Math.abs(t-6.9)<.005)D.events.emit('ramp',{what:'land',pos:{x:0,y:0,z:11}})})})()""")
    def hi(v):
        m=v.mean(1);P=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/S);return round(10*np.log10(P[f>1500].sum()/len(m)**2*2+1e-12),1)
    q=dict(inside=db(x[4*S:6*S]),quiet=db(x[int(6.3*S):int(6.88*S)]),opened=db(x[int(7.3*S):int(8.8*S)]),later=db(x[10*S:]));hf=dict(inside=hi(x[4*S:6*S]),opened=hi(x[int(7.3*S):int(8.8*S)]));ok('quiet before the ramp lands, then wide open',q['quiet']<q['inside']-5 and q['opened']>q['quiet']+12 and hf['opened']>hf['inside']+15,dict(rms=q,above_1500Hz=hf))
    # --- load is audible
    r={}
    for ld in(0,1):
        x=R1("(async()=>{frozen=true;D.sea.field.h.fill(0);D.crafts=[{kind:'craft',id:2,size:'small',pos:{x:0,y:0,z:20},ramp:1,rpm:.6,load:%d}];return render(3,null,{tap:'engine'})})()"%ld)[S:];m=x.mean(1);P=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/S);r[ld]=(db(x),round(float((P*f).sum()/P.sum())))
    ok('engine under load is louder and rougher at the same revs',r[1][0]>r[0][0]+1.5 and r[1][1]>r[0][1]*1.5,r)
    # --- the winch runs while the drum turns, from one event
    x=R1("(async()=>{D.crafts=[];D.sea.field.h.fill(0);const m={kind:'beast',pos:{x:0,y:0,z:20},rpm:0,winch:true,rope:{rate:.5}};return render(5,(t,i)=>{if(i===6)D.events.emit('winch',{pos:m.pos,entity:m});if(t>3)m.winch=false},{tap:'near'})})()");ok('winch holds while turning and stops with it',db(x[S:3*S])>-50 and db(x[int(3.6*S):])<-75,(db(x[S:3*S]),db(x[int(3.6*S):])))
    # --- music
    x=R1("(async()=>{D.crafts=[];D.sea.field.h.fill(0);return render(8,(t,i)=>{if(i===6)g.music('loading');if(t>6&&g.tune)g.music(null)},{tap:'music'})})()");y=x.mean(1)[int(.35*S):int(.85*S)];P=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<18));f=np.fft.rfftfreq(1<<18,1/S);b0=(f>250)&(f<340);f0=float(f[b0][np.argmax(P[b0])]);ok('loading tune plays in D and stops when told',abs(f0-293.7)<4 and db(x[S:5*S])>-45 and db(x[7*S:])<-70,dict(first_note_hz=round(f0,1),playing=db(x[S:5*S]),after_stop=db(x[7*S:])))
    # --- missing modules
    e=g.evaluate("""(async()=>{const s=D.sea,c=D.camera;D.sea=null;D.camera=null;D.crafts=undefined;D.beasts=undefined;D.ropes=undefined;D.active=null;window.err=null;D.mods.splice(D.mods.findIndex(m=>m.name==='mocksea'),1);
      await render(1,(t,i)=>{for(const T of['hit','splash','breaker','foot','aground','ramp','topple','swim','stand','grab','drop','bail','dig','snap','winch','bite','crush','steal','fed','bray','bark','sunk','capsize','landed','lose','select','say','nonsense'])g.event(T,i%2?{}:{pos:{}})});return window.err||String(D.sound._err||'')})()""");ok('survives missing sea, camera, craft and empty events',e in('',None),e)
    b.close()

def build(p,name,extra=''):
    m=[n for n in json.load(open(A.src+'/manifest.json')) if n!='main.js'];b=''.join(js(rd(A.sound if n=='sound.js' else A.src+'/'+n)) for n in m)
    # no #view element, so nothing draws: the physics and the sound only
    return page(p,name,'<body>'+COUNT+three+b+js("D.look1=(x,z,h=22)=>{const c=D.camera=D.camera||new THREE.PerspectiveCamera(30,.5,.1,400);c.position.set(x+6,h,z+h*1.3);c.lookAt(x,0,z);c.updateMatrixWorld()};D.init();"+RENDER)+'</body>')
def real(p):
    b,g=build(p,'real');h=g.evaluate("(async()=>{D.reset();D.advance(6);const a=D.hash();D.reset();await render(6+1/60);return[a,D.hash(),D.tick]})()");ok('sound does not change the simulation hash',h[0]==h[1] and h[2]==360,h);g.evaluate("D.look1(0,14);D.advance(12)")
    x=audio(g.evaluate("""(async()=>{let f=null,pf=null;window.ind=[];return render(36,(t,i)=>{
      const F=D.sea.field;if(F&&i%6===0){/* an independent reading: new foam over the whole beach, weighted by distance from the middle of the picture */let s=0;for(let j=0;j<192;j++)for(let q=0;q<192;q++){const k=j*192+q,d=pf?F.foam[k]-pf[k]:0;if(d>.004){const X=-48+q*.5,Z=-30+j*.5-14;s+=d/(1+(X*X+Z*Z)/900)}}pf=F.foam.slice();ind.push(s)}
      if(t>26&&!f){f=1;const m=D.mods.find(m=>m.name==='sea');for(const k of['step','sub','post'])m[k]=undefined;const s=D.sea.sample,o=D.sea;if(!o.field){const T=D.time;o.sample=(x,z,q)=>{const t=D.time;D.time=T;const v=s.call(o,x,z,q);D.time=t;return v}}}},{tap:'surf'})})()"""));a,z=db(x[2*S:26*S]),db(x[30*S:])
    print('   surf by second',[db(x[i*S:(i+1)*S]) for i in range(36)]);ok('REAL sea ('+('field' if g.evaluate('!!D.sea.field') else 'stub')+'): surf dies when it is frozen',a>-60 and a-z>25,f'moving {a}, frozen {z}')
    if g.evaluate('ind.length'):
        m=np.array(g.evaluate('ind'))[10:250];e=np.array([db(x[int(k*S/10):int((k+1)*S/10)]) for k in range(260)]);m=np.convolve(m,np.ones(5)/5,'same');best=max((float(np.corrcoef(m,e[10+l:250+l])[0,1]),l/10) for l in range(0,10));off=[round(float(np.corrcoef(np.roll(m,s),e[13:253])[0,1]),2) for s in(60,100,140,180)]
        ok('surf loudness follows new foam measured separately',best[0]>.5 and best[0]>max(off)+.15,dict(r=round(best[0],2),lag_s=best[1],shifted_in_time=off))
    b.close()

LAND=rd(R+'/tools/test-sound-landing.js') if os.path.exists(R+'/tools/test-sound-landing.js') else ''
def landing(p):
    b,g=build(p,'landing');g.evaluate(LAND);x=audio(g.evaluate("window.landing()"));log=g.evaluate("window.landlog");print('   cost ms',g.evaluate('cost'))
    import scipy.io.wavfile as W,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
    W.write(A.out+'/landing.wav',S,(np.clip(x,-1,1)*32767).astype(np.int16));fig,ax=plt.subplots(3,1,figsize=(15,11),sharex=True,gridspec_kw={'height_ratios':[1,3,2]});t=np.arange(len(x))/S;ax[0].plot(t[::20],x[::20,0],lw=.4);ax[0].plot(t[::20],x[::20,1]-1,lw=.4)
    ax[1].specgram(x.mean(1)+1e-9,NFFT=2048,Fs=S,noverlap=1024,vmin=-140,vmax=-40,cmap='magma');ax[1].set_yscale('symlog',linthresh=300);ax[1].set_ylim(30,16000);w=S//10;r=[db(x[i:i+w]) for i in range(0,len(x)-w,w)];ax[2].plot(np.arange(len(r))/10+.05,r);ax[2].set_ylabel('dB RMS')
    for T,n in log[:60]:ax[2].axvline(T,c='r',lw=.4);ax[2].text(T,-12-(hash(n)%5)*5,n,rotation=90,fontsize=7)
    sg=lambda a,b:db(x[int(a*S):int(b*S)]);T=dict((n,t) for t,n in log);rl,ld=T['ramp:release'],next(t for t,n in log if n in('ramp:land','ramp:slap'));print('   inside, quiet, opened, 3 s later',sg(rl-1.2,rl-.05),sg(rl+.3,ld-.03),sg(ld+.1,ld+1.2),sg(ld+3,ld+4))
    fig.tight_layout();fig.savefig(A.out+'/landing.png',dpi=70);print('   events',log[:40]);print('   t z v rpm load ramp aground active inside');[print('  ',*r) for r in g.evaluate('window.track')];j=np.abs(np.diff(x,axis=0)).max();ok('landing.wav peak under 1',np.abs(x).max()<.97,dict(peak=round(float(np.abs(x).max()),3),rms=db(x),largest_sample_step=round(float(j),3),dc=round(float(x.mean()),5)));b.close()
lock=open('/tmp/dday-browser.lock','w');fcntl.flock(lock,fcntl.LOCK_EX)
with sync_playwright() as p:
    for n,f in(('unit',unit),('real',real),('landing',landing)):
        if not A.only or A.only==n:print('==',n);f(p)
print('FAILED '+', '.join(fails) if fails else 'ALL PASS');sys.exit(bool(fails))
