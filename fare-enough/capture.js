import {RollingWebM} from './rolling.js'

// The circular replay cache and a deliberately started take are independent.
// Native MP4-only encoders use overlapping, self-contained recordings.
export function cameras(canvas,mix,clock,notice){
 let generation=0,stream,mime,manual,started=false,live,roll,failed=false,chain=Promise.resolve(),paused=false
 const backups=[],recorders=new Set()
 const recorder=(rolling=false)=>{
  const opts={mimeType:mime,videoBitsPerSecond:rolling?2350000:4450000}
  if(rolling&&mime.startsWith('video/webm'))opts.videoKeyFrameIntervalDuration=1700
  let m
  try{m=new MediaRecorder(stream,opts)}catch{delete opts.videoKeyFrameIntervalDuration;m=new MediaRecorder(stream,opts)}
  recorders.add(m)
  m.addEventListener('stop',()=>recorders.delete(m))
  return m
 }
 const native=(buffer=false)=>{
  const m=recorder(buffer),chunks=[]
  const item={m,start:clock()}
  item.promise=new Promise(resolve=>{
   m.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   m.onstop=()=>resolve(chunks.length?{blob:new Blob(chunks,{type:m.mimeType}),format:m.mimeType.includes('mp4')?'mp4':'webm',duration:(item.end??clock())-item.start}:null)
   m.onerror=()=>resolve(null)
  })
  m.start(1000)
  item.stop=()=>{item.end=clock();if(m.state!=='inactive')m.stop();return item.promise}
  return item
 }
 function swap(){
  if(!started||paused||roll||failed)return
  while(backups.length&&clock()-backups[0].start>=60)backups.shift().stop()
  if(!backups.length||clock()-backups.at(-1).start>=30){
   try{backups.push(native(true))}catch{failed=true;notice('Replay unavailable · Rec starts a new take')}
  }
 }
 function fallback(){
  if(!roll)return
  roll=null
  if(live?.state!=='inactive')live?.stop()
  swap()
 }
 function open(){
  if(!window.MediaRecorder||!canvas.captureStream)return false
  try{
   mime=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   if(!mime)return false
   stream=canvas.captureStream(30)
   if(mix.track)stream.addTrack(mix.track)
   started=true
   if(mime.startsWith('video/webm')){
    const run=++generation
    roll=new RollingWebM()
    live=recorder(true)
    live.ondataavailable=({data})=>{
     if(run!==generation||!data.size||!roll)return
     chain=chain.then(async()=>{
      const bytes=await data.arrayBuffer()
      if(run===generation)roll?.feed(new Uint8Array(bytes))
     }).catch(()=>{if(run===generation)fallback()})
    }
    live.onerror=()=>{if(run===generation)fallback()}
    live.start(500)
   }else swap()
   return true
  }catch{started=false;return false}
 }
 async function recent(seconds){
  if(!started)return
  if(roll){
   if(live.state==='recording'){
    const flushed=new Promise(resolve=>live.addEventListener('dataavailable',()=>resolve(),{once:true}))
    try{live.requestData()}catch{}
    await Promise.race([flushed,new Promise(r=>setTimeout(r,900))])
   }
   await chain
   const clip=roll?.save(seconds)
   if(clip)return clip
   if(clock()>6){fallback();notice('Switching to native replay · Try again in a few seconds')}
   return
  }
  if(!backups.length)return
  const chosen=backups.slice().sort((a,b)=>Math.abs(clock()-a.start-seconds)-Math.abs(clock()-b.start-seconds))[0]
  backups.splice(backups.indexOf(chosen),1)
  const saved=chosen.stop();swap()
  return await saved
 }
 function start(){
  if(!started||manual)return false
  try{manual=native();return true}catch{return false}
 }
 async function stop(){
  if(!manual)return
  const item=manual
  manual=null
  return item.stop()
 }
 function reframe(){
  if(manual)return false
  generation++
  if(live&&live.state!=='inactive')live.stop()
  for(const b of backups)b.stop()
  stream?.getVideoTracks().forEach(t=>t.stop())
  backups.length=0;roll=live=null;failed=started=false
  const ready=open()
  if(paused)pause()
  return ready
 }
 function pause(){paused=true;for(const m of recorders)if(m.state==='recording')m.pause()}
 function resume(){paused=false;for(const m of recorders)if(m.state==='paused')m.resume()}
 return {open,start,stop,swap,reframe,pause,resume,recent,get manual(){return manual},get replay(){return !!roll||backups.length>0},get webm(){return !!roll}}
}
