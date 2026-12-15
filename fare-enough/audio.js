import {bank} from './sound/bank.js'
import {clamp} from './encounter.js'
// All speech, radio and contact sound is on one recordable bus. No microphone.
export function mix(route){
 const cache={},files={},slots={}
 let ctx,out,dest,muted=false,words,hum,rolling,air,score,swarm,wheels,swish,last=0,whistle
 const A=window.AudioContext||window.webkitAudioContext
 for(let id of [route.p,'d','foley','mix'+route.song]){
  files[id]=fetch('./sound/'+id+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(()=>null)
 }
 function play(id,gain=1,pan=0,rate=1,repeat=false){
  if(!ctx)return
  const [name,start,d]=bank[id]
  if(!cache[name])return
  const src=ctx.createBufferSource(),amp=ctx.createGain(),stereo=ctx.createStereoPanner?.()
  src.buffer=cache[name];src.playbackRate.value=rate
  if(stereo){stereo.pan.value=pan;src.connect(stereo);stereo.connect(amp)}else src.connect(amp)
  amp.connect(out);amp.gain.value=gain
  src.loop=repeat;src.loopStart=start+.003;src.loopEnd=start+d-.007
  if(repeat)src.start(0,start+.003);else src.start(0,start,d)
  return {amp,set:(v,time=.11)=>amp.gain.setTargetAtTime(v,ctx.currentTime,time),
   rate:x=>src.playbackRate.setTargetAtTime(x,ctx.currentTime,.09),
   stop:()=>{try{amp.gain.setTargetAtTime(.00001,ctx.currentTime,.004);src.stop(ctx.currentTime+.016)}catch{}}}
 }
 function tone(from,to,len,gain,delay=0,type='sine'){
  if(!ctx)return
  const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime+delay
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len)
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(gain,t+.025);a.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(a);a.connect(out);o.start(t);o.stop(t+len+.01)
 }
 async function open(){
  if(!A)return false
  try{
   ctx=new A();ctx.resume().catch(()=>{})
   out=ctx.createGain()
   const limit=ctx.createDynamicsCompressor();limit.threshold.value=-9;limit.knee.value=8;limit.ratio.value=6;limit.attack.value=.004;limit.release.value=.15
   out.connect(limit);const listen=ctx.createGain();listen.gain.value=muted?0:1;limit.connect(listen);listen.connect(ctx.destination);slots.monitor=listen
   if(ctx.createMediaStreamDestination){dest=ctx.createMediaStreamDestination();limit.connect(dest)}
   await Promise.all(Object.entries(files).map(async([id,b])=>{try{const bytes=await b;if(bytes)cache[id]=await ctx.decodeAudioData(bytes)}catch{}}))
   hum=play('motor',.105,-.13,.8,true);rolling=play('road',.08,.11,.85,true)
   score=play('tune'+route.song,.0001,.14,1,true)
   air=play(route.p==='e'?'rain':'wind',.058,-.16,.82,true)
   if(route.p==='m'){swarm=play('whine',0,.46,1.31,true);wheels=play('road',.01,.47,1.19,true)}
   return !!cache[route.p]&&!!cache.d
  }catch{return false}
 }
 function event(key,e={}){
  switch(key){
   case 'silence':words?.stop();break
   case 'say':words?.stop();words=play(e.key,1,e.driver?-.24:.29);break
   case 'door':play('door',.65,.47);break
   case 'hit':
    play('bump',1,e.side*.3,.84+Math.random()*.28);tone(108,31,.48,.48)
    if(e.hard){play('crash',.79,e.side*.52,.78+Math.random()*.26);tone(2690,2510,.71,.029,.084);tone(53,40,.34,.4,.18)}
    if(e.kind==='walker'||e.kind==='freight')play('boing',.53,.38,1.28)
    break
   case 'radio':play('bag',.16,-.4,1.7);break
   case 'bray':play('hee',.34,.35,1);break
   case 'horn':play('horn',.69,-.22);break
   case 'skid':play('skid',.52,.24,.91);break
   case 'tap':play('bump',.29,-.2,1.12);break
   case 'water':play('bag',.47,.52);tone(562,408,.38,.08);break
   case 'latch':play('bell',.38);play('bag',.3,.2);break
   case 'bounce':play('bag',.38,e.pan,1.54);break
   case 'whistle':for(let p of [217,280,327])tone(p,p*.94,2,.052,0,'triangle');break
   case 'storm':tone(56,32,3,.12);break
  }
 }
 function tick(s){
  if(!ctx)return
  let x=Math.abs(s.cab.v),duck=s.voice?.46:1
  hum?.rate(.76+x*.047);hum?.set((.078+x*.012)*duck)
  rolling?.set((.055+x*.018)*duck);rolling?.rate(.76+.032*x)
  score?.set(s.music?(s.voice?.136:.45):0,.21)
  air?.set((.064+s.dust*.62+x*.004)*duck)
  if(swarm){swarm.set(s.buzz>0?.16:.018);swarm.rate(1.58+.13*Math.sin(s.t*6))}
  if(wheels){let p=s.train.x;wheels.set((p>-9&&p<165?.38:.06)*duck/(1+Math.abs(s.cab.z)*.06))
   if(p>-9&&p<165&&s.t-last>.235){last=s.t;play('hoof',.14*duck,.46,1.43)}}
 }
 return {event,open,tick,play,get track(){return dest?.stream.getAudioTracks()[0]},get muted(){return muted},
  toggle(){muted=!muted;if(slots.monitor)slots.monitor.gain.value=muted?0:1;return muted},
  suspend(){ctx?.suspend()},resume(){ctx?.resume()},finish(){out?.gain.setTargetAtTime(.00001,ctx.currentTime,.05)}}
}

export function cameraRoll(canvas,mix){
 let recorder,chunks=[],format='webm',stream,finished,resolve
 function start(){
  if(!canvas.captureStream||!window.MediaRecorder)return false
  try{
   stream=canvas.captureStream(30)
   if(mix.track)stream.addTrack(mix.track)
   const mime=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
   if(!mime)return false
   format=mime.includes('mp4')?'mp4':'webm'
   recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4600000})
   finished=new Promise(r=>resolve=r)
   recorder.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data)}
   recorder.onstop=()=>{
    let video=chunks.length?new Blob(chunks,{type:recorder.mimeType}):null
    stream.getVideoTracks().forEach(t=>t.stop())
    resolve(video?{url:URL.createObjectURL(video),format}:null)
   }
   recorder.onerror=()=>resolve(null)
   recorder.start(1000);return true
  }catch{return false}
 }
 return {start,pause:()=>{if(recorder?.state==='recording')recorder.pause()},resume:()=>{if(recorder?.state==='paused')recorder.resume()},
  stop:async()=>{if(!recorder||!finished)return null;if(recorder.state!=='inactive')recorder.stop()
   return Promise.race([finished,new Promise(r=>setTimeout(()=>r(null),7000))])}}
}
