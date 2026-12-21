// Separate, disposable worker. A slow download cannot stall the gesture path.
export function startEstimator(report){
 const worker=new Worker(new URL('./expression-worker.mjs',import.meta.url),{type:'module'})
 let ready=false,stopped=false,busy=false,last=-Infinity,epoch=0,previous=''
 let timer=setTimeout(fail,45000)
 function stop(){
  clearTimeout(timer)
  stopped=true
  worker.terminate()
 }
 function fail(){
  if(stopped)return
  stop()
  report('Unavailable')
 }
 worker.onerror=worker.onmessageerror=fail
 worker.onmessage=({data})=>{
  if(stopped)return
  if(data.error)return fail()
  clearTimeout(timer)
  if(data.ready){
   ready=true
   report('Face camera')
   return
  }
  busy=false
  if(data.epoch!==epoch)return
  const [[label,top],[,second]]=Object.entries(data.scores).sort((a,b)=>b[1]-a[1])
  // Abstain on uncertain results or a category change.
  const choice=top>=.60&&top-second>=.25?label:''
  report(choice&&choice===previous?choice[0].toUpperCase()+choice.slice(1):'Unclear')
  previous=choice
 }
 worker.postMessage({start:true})
 return {
  stop,
  wants:time=>!stopped&&ready&&!busy&&time-last>=400,
  sample({tile,faces},crop,time){
   if(stopped||!ready)return
   if(faces!==1||crop&&!tile){
    epoch++
    previous=''
    report(faces>1?'Multiple faces':faces===1?'Adjust view':'No face')
   }else if(crop){
    busy=true
    last=time
    timer=setTimeout(fail,8000)
    try{worker.postMessage({tile,epoch},[tile.buffer])}catch{fail()}
   }
  }
 }
}
