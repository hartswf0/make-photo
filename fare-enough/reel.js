import {bank} from './sound/bank.js'
import {cameras} from './capture.js'
const $=id=>document.getElementById(id)
export const tc=s=>[Math.floor(s/60),Math.floor(s%60)].map(x=>String(x).padStart(2,'0')).join(':')
const stamp=t=>[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(Math.floor(t*1000)%1000).padStart(3,'0')
export function reel(canvas,mix,sim,notice,pause,wake){
 let {s}=sim
 const clips=[],rec=cameras(canvas,mix,()=>s.t,notice)
 let span=30,id=0,busy=false,saving=false,selected,keep=[],ready=false
 const start=()=>{
  ready=rec.open()
  if(!ready){$('memory').hidden=$('take').hidden=true;notice('Video unavailable · Your driving log is still here',3600)}
 }
 function add(data,tag,at,until){
  if(!data?.blob.size){notice('No clip yet · Give the camera a moment');return}
  const events=s.log.filter(e=>e.at>=at-.007&&e.at<until+.01)
  const file='Fare-'+s.zone+'-'+s.seed+'-'+(++id)
  const subs=[]
  const lines=s.log.filter(e=>e.at<=until&&e.at>at-16&&['line','interrupted'].includes(e.type))
  for(let i=0;i<lines.length;i++){
   const e=lines[i];if(e.type!=='line')continue
   const d=bank[e.key]?.[2]||2.5
   const end=Math.min(until,e.at+d,lines[i+1]?.at??Infinity)
   if(end<=at||end<=e.at)continue
   subs.push([subs.length+1,stamp(Math.max(0,e.at-at))+' --> '+stamp(end-at),e.by+' · '+e.what,''].join('\n'))
  }
  const trip=[...new Set([...events.filter(e=>e.type==='change').map(e=>e.leaving),s.r.name])]
  const clip={file,world:trip.join(' → '),zone:events[0]?.world||s.zone,tag:tag+' '+id,url:URL.createObjectURL(data.blob),at,duration:data.duration,format:data.format,events,subs:subs.join('\n')}
  clips.push(clip);$('badge').textContent=clips.length
  notice('Saved '+Math.max(1,Math.round(data.duration))+'s · Clips '+clips.length,2200);wake()
 }
 async function save(){
  if(!ready||busy||s.t<.65){if(s.t<.65)notice('The camera is warming up');return}
  busy=true;wake();const until=s.t
  try{
   const data=await rec.recent(span)
   add(data,'Replay',Math.max(0,until-(data?.duration||0)),until)
  }catch{notice('Replay unavailable · Try Rec')}
  finally{busy=false}
 }
 async function take(){
  if(!ready||saving)return
  wake()
  if(!rec.manual){
   if(!rec.start()){notice('Recording unavailable');return}
   $('hud').classList.add('recording');$('take').classList.add('recording');$('take').title='Stop and keep this take (V)'
  }else{
   const at=rec.manual.start,end=s.t
   saving=true
   $('hud').classList.remove('recording');$('take').classList.remove('recording');$('take').title='Start a take (V)'
   try{add(await rec.stop(),'Take',at,end)}finally{saving=false}
  }
  update()
 }
 function update(){
  if(!ready)return
  rec.swap()
  $('windowSize').hidden=!rec.webm
  const take=rec.manual?'Stop '+tc(s.t-rec.manual.start):'Rec'
  if($('take').lastChild.textContent!==take)$('take').lastChild.textContent=take
  const label=busy?'…':rec.webm?span+'s':'Save'
  if($('memory').lastChild.textContent!==label)$('memory').lastChild.textContent=label
 }
 $('windowSize').onclick=()=>{
  span=({15:30,30:60,60:15})[span];$('windowSize').textContent='Replay '+span+'s'
  update()
 }
 function tidy(){keep.forEach(u=>URL.revokeObjectURL(u));keep=[]}
 function attach(id,text,type,file){
  const u=URL.createObjectURL(new Blob([text],{type}));keep.push(u)
  $(id).href=u;$(id).download=file
 }
 function review(clip=clips.at(-1)){
  tidy();selected=clip
  const player=$('screen')
  player.pause()
  $('duration').textContent=tc(s.t)
  $('strip').replaceChildren();$('events').replaceChildren()
  for(const c of clips){
   const b=document.createElement('button');b.textContent=c.tag+' · '+tc(Math.round(c.duration))
   b.setAttribute('aria-pressed',String(c===selected));b.onclick=()=>review(c);$('strip').appendChild(b)
  }
  $('screen').hidden=$('movie').hidden=$('remove').hidden=!clip
  $('srt').hidden=!clip?.subs
  const label=s.trips+' '+(s.trips===1?'fare':'fares')+' · $'+s.total+' · '+Math.round(s.meters)+' m'
  if(clip){
   $('byline').textContent=clip.tag+'   /   '+Math.max(1,Math.round(clip.duration))+' seconds   /   '+clip.world
   player.onloadedmetadata=()=>{
    if(selected===clip&&Number.isFinite(player.duration)&&player.duration>.01){
     clip.duration=player.duration
     $('byline').textContent=clip.tag+'   /   '+Math.max(1,Math.round(player.duration))+' seconds   /   '+clip.world
    }
   }
   player.src=clip.url;$('movie').href=clip.url;$('movie').download=clip.file+'.'+clip.format
   if(clip.subs)attach('srt',clip.subs,'application/x-subrip',clip.file+'.srt')
  }else{
   $('byline').textContent=label+'. Tap ↶ while driving to keep a replay. Rec starts a longer take. Stop saves it here.'
   player.removeAttribute('src')
  }
  const events=clip?.events||s.log
  attach('log',JSON.stringify({world:clip?.zone||s.zone,seed:s.seed,from:clip?.at||0,duration:clip?.duration??s.t,events},null,2),'application/json',(clip?.file||'Fare-shift-'+s.seed)+'.json')
  for(const e of events.filter(e=>!['reaction','cut'].includes(e.type)).slice(-100)){
   const li=document.createElement('li')
   li.textContent=tc(Math.max(0,e.at-(clip?.at||0)))+'  '+(e.by||e.type)+' · '+e.what
   $('events').append(li)
  }
  $('remove').textContent='Discard'
 }
 $('print').addEventListener('close',()=>{$('screen').pause();tidy()})
 $('remove').onclick=()=>{
  if(!selected)return
  if($('remove').textContent==='Discard'){$('remove').textContent='Discard clip?';return}
  URL.revokeObjectURL(selected.url);clips.splice(clips.indexOf(selected),1)
  $('badge').textContent=clips.length;review()
 }
 $('memory').onclick=save;$('take').onclick=take
 $('continue').onclick=()=>$('print').close()
 $('clips').onclick=()=>{pause('print');review()}
 return {reframe(){
  if(busy||saving||rec.manual||!ready)return false
  ready=rec.reframe();if(!ready)$('memory').hidden=$('take').hidden=true
  return ready
 },get working(){return busy||saving||!!rec.manual},connect(next){s=next.s},start,save,take,update,pause:rec.pause,resume:rec.resume,get recording(){return !!rec.manual},get locked(){return ready},get hasClips(){return !!clips.length}}
}
