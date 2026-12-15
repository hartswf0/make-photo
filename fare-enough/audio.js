import {cars} from './fleet.js'
import {bank} from './sound/bank.js'
import {clamp} from './encounter.js'
// All speech, radio and contact sound is on one recordable bus. No microphone.
export function mix(route){
 const cache={},files={},slots={}
 let ctx,out,dest,muted=false,words,hum,rolling,air,score,swarm,wheels,swish,last=0,whistle
 const A=window.AudioContext||window.webkitAudioContext
 function sources(r){
  return [...(r.p==='h'?['h','s','r','dog','fleet','t','e','m']:[r.p]),'d','foley','mix'+r.song]
 }
 function load(r){
  for(const id of sources(r))files[id]??=fetch('./sound/'+id+'.mp3').then(response=>{if(!response.ok)throw Error(response.status);return response.arrayBuffer()}).catch(()=>null)
 }
 load(route)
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
   await change(route)
   return !!cache[route.p]&&!!cache.d
  }catch{return false}
 }
 async function change(r){
  if(!ctx||!out)return
  load(r)
  await Promise.all(sources(r).map(async id=>{
   if(cache[id])return
   try{const bytes=await files[id];if(bytes)cache[id]=await ctx.decodeAudioData(bytes)}catch{}
  }))
  for(const item of [words,hum,rolling,score,air,swarm,wheels])item?.stop()
  words=swarm=wheels=null
  hum=play('motor',.105,-.13,.8,true);rolling=play('road',.08,.11,.85,true)
  score=play('tune'+r.song,.0001,.14,1,true)
  air=play(r.p==='e'?'rain':'wind',.058,-.16,.82,true)
  if(r.p==='m'){swarm=play('whine',0,.46,1.31,true);wheels=play('road',.01,.47,1.19,true)}
 }
 function event(key,e={}){
  switch(key){
   case 'silence':words?.stop();break
   case 'say':words?.stop();words=play(e.key,1,e.driver?-.24:.29);break
   case 'bark':play('woof',.56,.24,1.19);break
   case 'bonus':tone(660,660,.17,.069);tone(990,990,.22,.043,.086);break
   case 'paid':play('bell',.53);tone(523,523,.23,.044);tone(784,784,.39,.045,.13);break
   case 'door':play('door',.65,.47);break
   case 'hit':
    if(e.kind==='traffic'){play('horn',.35,-e.side*.53,.71);play('bag',.58,e.side*.26,.66)}
    if(e.kind==='curb'||e.kind==='parked car')play('skid',.5,e.side*.52,.64)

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
  let x=Math.abs(s.cab.v),duck=s.jam?.125:s.voice?.38:.85
  const gear=x<7.7?0:x<14?1:2
  const pitch=cars[s.vehicle].pitch*(.74+.089*x-.274*gear)
  hum?.rate(pitch);hum?.set((.104+Math.min(.155,x*.013))*duck)
  rolling?.set((.055+x*.018)*duck);rolling?.rate(.76+.032*x)
  score?.set(s.music?(s.voice?.136:.45):0,.21)
  air?.set((.064+s.dust*.62+x*.004)*duck)
  if(s.zone==='city'){
   const dx=(s.t*7.8+207)%484-242-s.cab.x,dz=s.cab.z
   const pass=Math.exp(-Math.hypot(dx*.45,dz)*.048)
   rolling?.set((.044+x*.017+.24*pass)*duck)
   if(pass>.51&&s.t-last>.35){last=s.t;play('hoof',.17*pass*duck,Math.sin(s.t)*.4,1.28)}
  }
  if(swarm){swarm.set(s.buzz>0?.16:.018);swarm.rate(1.58+.13*Math.sin(s.t*6))}
  if(wheels){let p=s.train.x;wheels.set((p>-9&&p<165?.38:.06)*duck/(1+Math.abs(s.cab.z)*.06))
   if(p>-9&&p<165&&s.t-last>.235){last=s.t;play('hoof',.14*duck,.46,1.43)}}
 }
 // Portable keys use the same five-note shapes as First Drive.
 function note(i,timbre='Keys',gain=1){
  if(!ctx)return
  const pitch=[0,2,4,7,9,12,14,16][i],t=ctx.currentTime
  const f=196*Math.pow(2,pitch/12)
  const rows=timbre==='Organ'?[[1,.104,1.08],[.5,.058,1.16],[2.008,.054,1.1],[3,.029,.98],[4,.014,.71]]:
    timbre==='Bass'?[[.25,.209,.83],[.5,.085,.42],[1,.044,.34],[2,.02,.16]]:
    [[1,.17,1.61],[2.004,.053,.63],[3.997,.036,.255],[1.005,.048,1.78]]
  for(const [harm,level,life] of rows){
   const voice=ctx.createOscillator(),amp=ctx.createGain()
   voice.connect(amp);amp.connect(out)
   const v=level*gain,attack=timbre==='Organ'?.061:.011
   voice.frequency.setValueAtTime(f*harm,t)
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v,t+attack)
   amp.gain.exponentialRampToValueAtTime(v*.57,t+life*.26)
   amp.gain.exponentialRampToValueAtTime(.00005,t+life)
   voice.start(t);voice.stop(t+life+.02)
  }
  if(timbre==='Keys')tone(f,f,.68,.022*gain,.32,'sine')
 }
 return {event,open,change,tick,play,note,get track(){return dest?.stream.getAudioTracks()[0]},get muted(){return muted},
  toggle(){muted=!muted;if(slots.monitor)slots.monitor.gain.value=muted?0:1;return muted},
  suspend(){ctx?.suspend()},resume(){ctx?.resume()},finish(){out?.gain.setTargetAtTime(.00001,ctx.currentTime,.05)}}
}

