// The glass uses the same water and river recordings as the Highland soundscape.
const audioFiles = { pour:'./audio/samples/water_pour.mp3', river:'./audio/samples/river_gorge.mp3' };
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
function preference(key,value) {
  try {
    if (value === undefined) return localStorage.getItem('make-photo.glass.'+key) === 'on';
    localStorage.setItem('make-photo.glass.'+key,value ? 'on' : 'off');
  } catch {}
  return false;
}
export function mountWaterSound(soundButton,touchButton) {
  const Context = window.AudioContext || window.webkitAudioContext;
  const canBuzz = typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0;
  let sound = Boolean(Context) && preference('sound'), tactile = canBuzz && preference('haptics');
  const buffers = {}, loading = new Set(), failedAt = new Map();
  let ctx, out, bed, lastPulse = -1000, lastSweep = -1000;
  let engaged = false, inWorld = false;
  function buttons() {
    for (const [button,on] of [[soundButton,sound],[touchButton,tactile]]) {
      button.setAttribute('aria-pressed',String(on)); button.querySelector('span').textContent=on?'on':'off';
    }
  }
  function mix() {
    if (!ctx) return;
    const target = sound && !document.hidden ? 1 : 0;
    out.gain.setTargetAtTime(target*.5,ctx.currentTime,.04);
    if (bed) bed.gain.setTargetAtTime(inWorld ? .018 : .045,ctx.currentTime,.23);
  }
  function startRiver(buffer) {
    if (bed || !ctx) return;
    const loop=ctx.createBufferSource(), tone=ctx.createBiquadFilter();
    bed=ctx.createGain(); loop.buffer=buffer; loop.loop=true;
    tone.type='lowpass'; tone.frequency.value=1450; bed.gain.value=0;
    loop.connect(tone).connect(bed).connect(out);loop.start();mix();
  }
  function loadSounds() {
    for (const [name,path] of Object.entries(audioFiles)) {
      if(buffers[name] || loading.has(name) || Date.now()-(failedAt.get(name)||0)<15000)continue;
      loading.add(name);
      fetch(path).then(r=>{if(!r.ok) throw Error();return r.arrayBuffer();})
        .then(data=>ctx.decodeAudioData(data)).then(buffer=>{
          buffers[name]=buffer;if(name==='river') startRiver(buffer);
        }).catch(()=>failedAt.set(name,Date.now())).finally(()=>loading.delete(name));
    }
  }
  function wake() {
    if (!sound || document.hidden || !Context) return;
    engaged = true;
    try {
      if (!ctx) { ctx=new Context();out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);mix(); }
      if (ctx.state !== 'running') ctx.resume().catch(()=>{});
      loadSounds();
    } catch {}
  }
  function pulse(ms) {
    if (!tactile || document.hidden || performance.now()-lastPulse<100) return;
    lastPulse=performance.now();
    try { navigator.vibrate(ms); } catch {}
  }
  function note(kind,x,mass,speed) {
    const sweep=kind==='swish', now=performance.now();
    if (sweep && now-lastSweep<115) return;
    if (sweep) lastSweep=now;
    if (kind==='tap' || kind==='merge' || kind==='release' && mass>13) pulse(kind==='merge'?12:kind==='tap'?5:8);
    if (!sound || !ctx || ctx.state!=='running' || document.hidden) return;
    if(sweep && !buffers.pour)return;
    const t=ctx.currentTime;
    const env=ctx.createGain();
    const pan=ctx.createStereoPanner?.();
    if (pan) {pan.pan.value=clamp(2*x-1,-.9,.9);env.connect(pan).connect(out);} else env.connect(out);
    let src,len;
    if (sweep && buffers.pour) {
      src=ctx.createBufferSource();src.buffer=buffers.pour;
      src.playbackRate.value=clamp(.65+speed*.0009,.65,1.65);
      len=.16;env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(clamp(.10+speed*.00028,.10,.37),t+.027);
      const offset=Math.min(buffers.pour.duration*.82, .06+Math.random()*Math.max(0,buffers.pour.duration-.32));
      src.connect(env);src.start(t,offset);src.stop(t+len);
    } else {
      src=ctx.createOscillator();src.type='sine';
      len=kind==='merge'?.16:.105;
      const hz=clamp(1450/(1+mass*.075),360,1200)*(kind==='release'?.82:1);
      src.frequency.setValueAtTime(hz*.7,t);src.frequency.exponentialRampToValueAtTime(hz*1.23,t+.019);
      src.frequency.exponentialRampToValueAtTime(hz*.96,t+len);
      env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(kind==='release'?.07:.14,t+.006);
      src.connect(env);src.start(t);src.stop(t+len);
    }
    env.gain.exponentialRampToValueAtTime(.0001,t+len);
    src.onended=()=>{src.disconnect();env.disconnect();pan?.disconnect();};
  }
  soundButton.hidden=!Context;touchButton.hidden=!canBuzz;buttons();
  soundButton.addEventListener('click',()=>{
    sound=!sound;preference('sound',sound);buttons();
    if (sound) {wake();mix();note('sample',.5,6,0);}
    else {mix();ctx?.suspend().catch(()=>{});}
  });
  touchButton.addEventListener('click',()=>{
    tactile=!tactile;preference('haptics',tactile);buttons();
    if(tactile) pulse(9);else {try{navigator.vibrate(0);}catch{}}
  });
  document.addEventListener('visibilitychange',()=>{
    mix();
    if(document.hidden) ctx?.suspend().catch(()=>{});
    else if (engaged && sound) wake();
  });
  return {wake,note,setWorld(on){inWorld=on;mix();}};
}
