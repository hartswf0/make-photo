// Dust Choir • all sound sources are built here, on the first user gesture.
function makeScore() {
  const Audio = window.AudioContext || window.webkitAudioContext
  const silent = {contact(){},toggle(){},update(){},strike(){}}
  if (!Audio) return silent
  let ac
  try { ac = new Audio() } catch (_) { return silent }
  const {sin,cos,exp,PI,min,max}=Math
  const clamp=x=>min(1,max(0,x))
  let seed=719, rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const set=(p,val,time=.15)=>p.setTargetAtTime(val,ac.currentTime,time)
  function gain(to,value=1){
    const n=ac.createGain();n.gain.value=value;n.connect(to);return n
  }
  function pan(to,value){
    if(!ac.createStereoPanner)return gain(to)
    const n=ac.createStereoPanner();n.pan.value=value;n.connect(to);return n
  }
  function filter(to,hz,q,kind='bandpass'){
    const n=ac.createBiquadFilter()
    n.type=kind;n.frequency.value=hz;n.Q.value=q;n.connect(to);return n
  }
  const limiter=ac.createDynamicsCompressor()
  limiter.threshold.value=-10;limiter.knee.value=7;limiter.ratio.value=6
  limiter.attack.value=.004;limiter.release.value=.3;limiter.connect(ac.destination)
  const out=gain(limiter,0), wet=gain(out,.79), cavern=gain(wet)
  // Asymmetric, darkening reflections, with separate return paths on each side.
  for(const s of [-1,1]){
    const d=ac.createDelay(.8)
    d.delayTime.value=s<0?.413:.571
    const dark=filter(pan(wet,.75*s),1600,.57,'lowpass')
    d.connect(dark);dark.connect(gain(d,.44));cavern.connect(gain(d,.24))
  }
  function table(n,fn){
    const b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0)
    for(let i=0;i<n;i++)a[i]=fn(i/n)
    return b
  }
  const noise=table(Math.floor(ac.sampleRate*3.92),()=>2*rand()-1)
  const tone=table(1024,u=>{
    const w=u*PI*2
    return .6*sin(w)+.21*sin(2*w)+.093*sin(3*w)+.05*sin(4*w)+.028*sin(7*w)
  })
  // Glottal spectra with shifting vowel formants. Each table spans one period.
  function vowel(root,f1,f2){
    return table(1024,u=>{
      let v=0
      for(let k=1;k<=34;k++){
        const d1=(k*root-f1)/116,d2=(k*root-f2)/162
        v+=sin(2*PI*u*k+.45*cos(k))*(.54+1.7*exp(-d1*d1)+1.1*exp(-d2*d2))/(k**1.3)
      }
      return v*.68
    })
  }
  function source(buf,to,hz){
    const n=ac.createBufferSource();n.buffer=buf;n.loop=true
    n.playbackRate.value=hz?hz*buf.duration:1;n.connect(to)
    n.start(0,rand()*buf.duration);return n
  }
  function swell(buf,target,hz,peak,attack,decay,offset=0,endHz=hz){
    const e=gain(target,0),n=source(buf,e,hz)
    const a=ac.currentTime+offset,b=a+attack,c=b+decay
    e.gain.setValueAtTime(0,a);e.gain.linearRampToValueAtTime(peak,b)
    e.gain.exponentialRampToValueAtTime(.0001,c)
    if(hz&&endHz!==hz){
      n.playbackRate.setValueAtTime(hz*buf.duration,a)
      n.playbackRate.exponentialRampToValueAtTime(endHz*buf.duration,b+decay*.43)
    }
    n.stop(c+.01)
  }
  const voices=[65.406,98,130.813,155.563,196,293.665].map((hz,i)=>{
    const e=gain(pan(cavern,[-.11,.21,-.4,.39,-.63,.57][i]),0)
    const n=source(vowel(hz,340+103*(i%3),1030+95*(i%2)),e,hz)
    return {n,e}
  })
  const wind=[140,420,1490].map((hz,i)=>{
    const e=gain(pan(wet,[-.56,.51,-.18][i]),0),f=filter(e,hz,[.88,1.6,1.84][i])
    source(noise,f);return {e,f}
  })
  const step=filter(wet,675,.59),heel=filter(wet,164,.78),feather=filter(pan(wet,.29),1280,1.1)
  const surf=filter(cavern,245,.48),body=gain(cavern,0),deep=source(tone,body,48)
  let enabled=false,last=-1,pace=0,wingAt=0,above=false,boomAt=-2,stage=0,mode=''
  function toggle(on=true){
    enabled=!!on
    if(enabled) ac.resume().catch(()=>{})
    set(out.gain,enabled?.92:0,enabled?.25:.035)
  }
  function strike(level){
    stage=clamp(level/3)*3
    if(!enabled)return
    swell(noise,surf,0,1,.025,1.85)
    swell(tone,cavern,113,.48,.029,2.46,0,43.65)
    const triad=level===1?[196,293.66,392]:level===2?[174.61,261.63,349.23]:[130.81,196,293.66,392,523.25]
    triad.forEach((hz,i)=>swell(tone,pan(cavern,(i%2?.4:-.4)),hz,.15/(1+.16*i),.12,5.8,i*.142))
  }
  function update(dt,t,speed=0,distanceToWhale=80,breach=0,formation='guide'){
    if(!enabled)return
    const now=ac.currentTime, motion=clamp(Math.abs(speed)/9),near=clamp(1-distanceToWhale/72)
    const crest=clamp(breach)*near
    pace+=Math.abs(speed)*min(dt,.14)
    if(pace>=.82+motion*.98){
      pace=0
      swell(noise,step,0,.22+.22*motion,.013,.14+.045*rand())
      swell(noise,heel,0,.47+.45*motion,.009,.19)
    }
    if(now-last<.052)return
    last=now
    const call=formation==='call',veil=formation==='veil'
    if(mode!==formation){
      if(mode)swell(noise,feather,0,.245,.12,1.13)
      mode=formation
    }
    if(now>wingAt){
      const p=veil?.092:call?.065:.038
      wingAt=now+.17+rand()*.24+(veil?0:.26)
      swell(noise,feather,0,p,.036,.13)
      swell(noise,feather,0,p*.72,.027,.103,.084)
    }
    if(!above&&breach>.58&&near>.13&&now>boomAt){
      above=true;boomAt=now+4
      swell(noise,surf,0,near*1.32,.14,2.6)
      swell(tone,cavern,91,.51*near,.087,2.84,0,35)
    }
    if(breach<.27||near<.08)above=false
    set(body.gain,.18*crest,.29)
    set(deep.playbackRate,(40+11*crest+4*sin(.6*t))*tone.duration,.22)
    wind.forEach(({e,f},i)=>{
      const gust=.55+.27*sin(.39*t+i*2)+.18*cos(.77*t+i)
      set(f.frequency,[113,390,1270][i]*(1+.46*gust+.22*motion),.45)
      set(e.gain,[.59,.28,.071][i]*(.27+gust+.55*motion+.31*crest),.33)
    })
    voices.forEach(({n,e},i)=>{
      const breath=.5+.5*cos(.24*t+2.41*i+.46*sin(.39*t))
      const part=[.13,.092,.072,.042,.047,.031][i]
      const power=i===3?(call?1:.1):i===5?(veil?1:stage/4):1
      set(e.gain,part*(.35+breath)*power*(1+.36*crest),.64)
      set(n.detune,3.2*sin(.52*t+1.7*i)+1.8*sin(.91*t+i),.104)
    })
  }
  toggle()
  let lastHit=-1
  function contact(x,dist,kind){
    if(!enabled||ac.currentTime-lastHit<.095&&kind!==2)return
    lastHit=ac.currentTime
    const side=pan(wet,Math.max(-.85,Math.min(.85,x/11)))
    const f=filter(side,kind===1?2210:860+rand()*560,.82)
    const v=.27+.58*clamp(1-dist/30)
    swell(noise,f,0,v,.003,.17+rand()*.18)
    swell(tone,side,kind===1?515:147+74*rand(),.23*v,.004,.24,0,kind===1?803:48)
    if(kind===2)swell(tone,cavern,97,.43,.015,.63,0,33)
  }
  return {toggle,update,strike,contact}
}
