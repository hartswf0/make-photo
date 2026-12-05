// Contact sounds start locally. The field recordings add texture as they arrive.
const audioFiles = {pour:'./audio/samples/water_pour.mp3',river:'./audio/samples/river_gorge.mp3'};
const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
const floor = .0001;

function preference(key,value) {
  try {
    const name='make-photo.glass.'+key;
    if(value===undefined)return localStorage.getItem(name)==='on';
    localStorage.setItem(name,value?'on':'off');
  } catch {}
  return false;
}

export function mountWaterSound(soundButton,touchButton) {
  const Context=window.AudioContext || window.webkitAudioContext;
  const canBuzz=typeof navigator.vibrate==='function' && navigator.maxTouchPoints>0;
  let sound=Boolean(Context) && preference('sound'), tactile=canBuzz && preference('haptics');
  let ctx,master,bus,noise,river,stroke,railTimer,rail=false,engaged=false;
  let lastPulse=-1000,lastMerge=-1000;
  const buffers={},loading=new Set(),failedAt=new Map();
  const audible=()=>sound && ctx && !document.hidden;

  function buttons() {
    soundButton.setAttribute('aria-pressed',String(sound));
    soundButton.title=sound?'Mute sound':'Turn sound on';
    touchButton.setAttribute('aria-pressed',String(tactile));
    touchButton.querySelector('span').textContent=tactile?'on':'off';
  }

  function filter(type,hz,q) {
    const node=ctx.createBiquadFilter();
    node.type=type;node.frequency.value=hz;node.Q.value=q;
    return node;
  }

  function build() {
    ctx=new Context({latencyHint:'interactive'});
    bus=ctx.createGain();master=ctx.createGain();master.gain.value=0;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;limiter.knee.value=10;limiter.ratio.value=4;
    bus.connect(limiter).connect(master).connect(ctx.destination);
    // A single short, dark reflection gives the pane a surface under the finger.
    const reflection=ctx.createDelay(.1),amount=ctx.createGain();
    reflection.delayTime.value=.031;amount.gain.value=.13;
    bus.connect(reflection).connect(filter('lowpass',2300,.65)).connect(amount).connect(limiter);
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.6),ctx.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    ctx.addEventListener('statechange',scheduleRail);
  }

  function position(env,x) {
    const pan=ctx.createStereoPanner?.();
    if(!pan){env.connect(bus);return null;}
    pan.pan.value=clamp(x*2-1,-.92,.92);
    env.connect(pan).connect(bus);
    return pan;
  }

  function hit(source,t,level,attack,length,x,tone) {
    const env=ctx.createGain(),pan=position(env,x);
    if(tone)source.connect(tone).connect(env);else source.connect(env);
    env.gain.setValueAtTime(floor,t);
    env.gain.exponentialRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(floor,t+length);
    source.onended=()=>{source.disconnect();tone?.disconnect();env.disconnect();pan?.disconnect();};
    source.start(t);source.stop(t+length+.005);
  }

  function bubble(t,hz,level,life,x,rise) {
    const osc=ctx.createOscillator();
    osc.frequency.setValueAtTime(hz,t);
    osc.frequency.exponentialRampToValueAtTime(hz*rise,t+life*.55);
    hit(osc,t,level,.003,life,x);
  }

  function spray(t,hz,level,life,x) {
    const source=ctx.createBufferSource();source.buffer=noise;
    source.playbackRate.value=.88+Math.random()*.28;
    hit(source,t,level,.002,life,x,filter('bandpass',hz,.82));
  }

  function mix() {
    if(!ctx)return;
    master.gain.setTargetAtTime(audible() ? .72 : 0,ctx.currentTime,.022);
    if(river)river.gain.setTargetAtTime(rail ? .031 : .071,ctx.currentTime,.35);
  }

  function scheduleRail() {
    clearTimeout(railTimer);
    if(!audible() || ctx.state!=='running' || !rail)return;
    // Two wheelsets pass the same joint. Keep them beneath foreground contact.
    railTimer=setTimeout(()=>{
      if(!audible() || !rail || ctx.state!=='running')return;
      const t=ctx.currentTime;
      for(const [offset,x] of [[0,.29],[.145,.57]]){
        spray(t+offset,680,.044,.067,x);
        bubble(t+offset,124,.029,.10,x,.96);
      }
      scheduleRail();
    },1120);
  }

  function startRiver(buffer) {
    if(river)return;
    const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
    river=ctx.createGain();river.gain.value=0;
    source.connect(filter('lowpass',1650,.65)).connect(river).connect(bus);
    source.start();mix();
  }

  function loadSounds() {
    for(const [key,url] of Object.entries(audioFiles)) {
      if(buffers[key] || loading.has(key) || Date.now()-(failedAt.get(key)||0)<15000)continue;
      loading.add(key);
      fetch(url).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer();})
        .then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
          buffers[key]=buffer;if(key==='river')startRiver(buffer);
        }).catch(()=>failedAt.set(key,Date.now())).finally(()=>loading.delete(key));
    }
  }

  function wake() {
    if(!sound || document.hidden || !Context)return;
    engaged=true;
    try {
      if(!ctx)build();
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      mix();loadSounds();
    } catch {}
  }

  // One stream follows the finger. It fades between movements and after release.
  function stopStroke() {
    if(!stroke)return;
    const {source,env}=stroke;stroke=null;
    const t=ctx.currentTime;
    env.gain.cancelScheduledValues(t);env.gain.setTargetAtTime(floor,t,.015);
    source.stop(t+.075);
  }
  function drag(x,mass,speed) {
    const t=ctx.currentTime,force=clamp(speed/1050,0,1);
    if(!stroke){
      const source=ctx.createBufferSource(),tone=filter('bandpass',900,.8),env=ctx.createGain();
      source.buffer=buffers.pour || noise;source.loop=true;env.gain.value=floor;
      const pan=position(env,x);source.connect(tone).connect(env);
      source.onended=()=>{source.disconnect();tone.disconnect();env.disconnect();pan?.disconnect();};
      source.start(t,source.buffer.duration*.31);stroke={source,tone,env,pan};
    }
    const {source,tone,env,pan}=stroke;
    source.playbackRate.setTargetAtTime(.62+.69*force,t,.032);
    tone.frequency.setTargetAtTime(570+1900*force,t,.035);
    pan?.pan.setTargetAtTime(clamp(x*2-1,-.92,.92),t,.025);
    env.gain.cancelScheduledValues(t);
    env.gain.setTargetAtTime((source.buffer===noise ? .08 : .36)*(.28+.72*force)*clamp(mass/10,.65,1.4),t,.018);
    env.gain.setTargetAtTime(floor,t+.065,.045);
  }

  function pulse(ms) {
    if(!tactile || document.hidden || performance.now()-lastPulse<100)return;
    lastPulse=performance.now();try{navigator.vibrate(ms);}catch{}
  }
  function note(kind,x=.5,mass=8,speed=0) {
    if(kind==='release' || kind==='tap' || kind==='enter')stopStroke();
    if(kind==='tap' || kind==='enter' || kind==='merge' || (kind==='release' && mass>13))
      pulse(kind==='tap'?5:kind==='enter'?15:9);
    if(!audible())return;
    if(kind==='swish'){drag(x,mass,speed);return;}
    const t=ctx.currentTime;
    if(kind==='enter'){
      spray(t,2800,.21,.034,x);
      bubble(t,385,.34,.19,x,1.20);
      bubble(t+.023,945,.15,.135,x,1.16);
      bubble(t+.086,1490,.07,.105,x,1.09);
      return;
    }
    if(kind==='merge'){
      if(performance.now()-lastMerge<65)return;
      lastMerge=performance.now();
    }
    const release=kind==='release',merge=kind==='merge';
    const hz=clamp(6000/(mass+2),240,1020)*(.96+Math.random()*.09);
    const level=release ? .10 : merge ? .13 : .23;
    const pitch=hz*(release ? 1.37 : merge ? .78 : 1);
    spray(t,release?3100:2400,level*.55,.025,x);
    bubble(t,pitch,level,release ? .085 : .135,x,1.18);
    bubble(t+.009,pitch*2.48,level*.25,.055,x,1.08);
  }

  function quiet() {
    clearTimeout(railTimer);stopStroke();mix();ctx?.suspend().catch(()=>{});
  }
  soundButton.hidden=!Context;touchButton.hidden=!canBuzz;buttons();
  soundButton.addEventListener('click',()=>{
    sound=!sound;preference('sound',sound);buttons();
    if(sound){wake();note('tap',.5,7);}else quiet();
  });
  touchButton.addEventListener('click',()=>{
    tactile=!tactile;preference('haptics',tactile);buttons();
    if(tactile)pulse(9);else {try{navigator.vibrate(0);}catch{}}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)quiet();else if(engaged && sound)wake();
  });
  window.addEventListener('pagehide',quiet);
  window.addEventListener('pageshow',()=>{if(engaged && sound && !document.hidden)wake();});
  return {wake,note,stopStroke,setWorld(family){
    stopStroke();
    const next=family==='rail';if(next===rail)return;
    rail=next;mix();scheduleRail();
  }};
}
