'use strict'
const q=s=>document.querySelector(s)
const video=q('video'),screening=q('#cinema'),save=q('#save'),statusText=q('#status')
q('details').ontoggle=e=>{q('article').hidden=!e.target.open}
let player,loading,download,mode='',timer,ended=false,restore=0,attempt=0
async function file(){
 if(loading)return loading
 loading=(async()=>{
   const names=['init.mp4',...Array.from({length:21},(_,i)=>'p'+String(i).padStart(2,'0')+'.m4s')]
   let index=0,count=0,parts=[]
   async function run(){
     while(index<names.length){
       const i=index++
       for(let pass=0;pass<3;pass++){
         try{
           const r=await fetch(names[i])
           if(!r.ok)throw Error('Loading failed')
           parts[i]=await r.blob()
           if(!parts[i].size)throw Error('Empty segment')
           break
         }catch(e){if(pass===2)throw e}
       }
       save.textContent='Loading '+(++count)+'/22'
     }
   }
   await Promise.all([run(),run(),run()])
   download=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}))
   save.href=download;save.download='The-Second-Race.mp4';save.textContent='Save MP4 ↓'
   return download
 })().catch(e=>{loading=null;save.textContent='Retry MP4 ↓';throw e})
 return loading
}
save.onclick=e=>{
 if(download)return
 e.preventDefault()
 if(!loading)file().then(()=>save.click()).catch(()=>{statusText.textContent='Download interrupted. Please retry.'})
}
function showControls(){
 clearTimeout(timer);screening.classList.remove('quiet')
 if(!video.paused)timer=setTimeout(()=>screening.classList.add('quiet'),2600)
}
function closeFilm(){
 ++attempt;video.pause()
 screening.hidden=true;q('main').hidden=false
 q('#play span').textContent=ended?'Replay film':video.currentTime?'Resume film':'Play film'
 q('#play').focus({preventScroll:true})
}
function fail(){
 closeFilm()
 statusText.textContent='Playback interrupted. Retry or save the MP4.'
 mode='';if(player){player.destroy();player=null}
 video.removeAttribute('src');video.load()
}
async function fallback(){
 if(mode==='loading'||!mode)return
 if(mode==='file'){fail();return}
 const id=++attempt
 mode='loading';restore=video.currentTime||0
 if(player){player.destroy();player=null}
 q('#wait').hidden=false
 try{
   const url=await file()
   mode='file';video.src=url
   if(id===attempt&&!screening.hidden)play()
 }catch(e){fail()}
}
function play(){
 const id=++attempt
 video.play().catch(e=>{
   if(id!==attempt||e.name==='AbortError')return
   if(e.name==='NotAllowedError'){q('#wait').hidden=true;showControls();return}
   fallback()
 })
}
function openFilm(){
 statusText.textContent='';q('main').hidden=true;screening.hidden=false;q('#wait').hidden=true
 showControls()
 if(!mode){
   if(download){mode='file';video.src=download}
   else if(video.canPlayType('application/vnd.apple.mpegurl')&&!(window.Hls&&Hls.isSupported()&&/Chrome/.test(navigator.userAgent))){
     mode='native';video.src='film.m3u8'
   }else if(window.Hls&&Hls.isSupported()){
     mode='stream'
     player=new Hls({maxBufferLength:32,maxMaxBufferLength:60,backBufferLength:30,startLevel:0})
     player.on(Hls.Events.ERROR,(_,e)=>{if(e.fatal&&mode==='stream')fallback()})
     player.loadSource('film.m3u8');player.attachMedia(video)
   }else{mode='none';fallback();return}
 }
 if(mode==='loading'){q('#wait').hidden=false;file().then(()=>{if(!screening.hidden)play()}).catch(()=>{});return}
 if(ended){video.currentTime=0;ended=false}
 play()
}
q('#cover').onclick=q('#play').onclick=openFilm
q('#back').onclick=closeFilm
screening.onpointermove=screening.onpointerdown=showControls
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!screening.hidden&&!document.fullscreenElement)closeFilm()})
video.onloadedmetadata=()=>{if(restore){video.currentTime=restore;restore=0}}
video.onplaying=()=>{q('#wait').hidden=true;showControls()}
video.onwaiting=()=>{if(!video.paused)q('#wait').hidden=false}
video.onpause=()=>{q('#wait').hidden=true;showControls()}
video.onended=()=>{ended=true;closeFilm()}
video.onerror=()=>{if(mode!=='stream')fallback()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()})

// Optional on-screen playback check. Normal screenings use the native audio path.
if(new URLSearchParams(location.search).has('soundcheck')){
 const out=q('output')
 document.addEventListener('click',()=>{
  const ctx=new AudioContext(),an=ctx.createAnalyser()
  ctx.createMediaElementSource(video).connect(an).connect(ctx.destination)
  ctx.resume()
  const data=new Float32Array(an.fftSize)
  let peak=0,heard=0,last=-1
  setInterval(()=>{
   an.getFloatTimeDomainData(data)
   let rms=Math.sqrt(data.reduce((a,x)=>a+x*x,0)/data.length)
   const time=video.currentTime|0
   if(rms>.0005&&last!==time&&!video.paused&&!video.muted&&video.volume>0){heard++;last=time}
   peak=Math.max(peak,rms)
   const db=v=>v?Math.round(20*Math.log10(v)):'–'
   const s=time+'s · '+ctx.state+' · '+db(rms)+' dB · max '+db(peak)+' · '+heard+'s sound · '+(video.muted?'muted':video.volume)
   out.hidden=false;out.textContent=s
   if(ended)statusText.textContent=s
  },100)
 },{capture:true,once:true})
}
