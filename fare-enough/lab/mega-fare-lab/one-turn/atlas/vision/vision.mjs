import {createReader} from './classify.mjs'

const abort=()=>new DOMException('Vision stopped','AbortError')
function threaded(signal) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./worker.js',import.meta.url))
    let pending
    function close(){
      signal.removeEventListener('abort',close)
      worker.terminate()
      pending?.reject(abort())
      pending=null
      reject(signal.reason||abort())
    }
    signal.addEventListener('abort',close,{once:true})
    function fail(e){
      pending?.reject(e);pending=null;reject(e);close()
    }
    worker.onerror=e=>fail(new Error(e.message||'Worker unavailable'))
    worker.onmessageerror=()=>fail(new Error('Frame delivery failed'))
    worker.onmessage=({data})=>{
      if(data.error) return fail(new Error(data.error))
      if(data.started){
        resolve({
          close,detect:async(video,time,crop)=>{
            const scale=Math.min(1,512/Math.max(video.videoWidth,video.videoHeight))
            const frame=await createImageBitmap(video,scale<1?{
              resizeWidth:Math.max(1,Math.round(video.videoWidth*scale)),
              resizeHeight:Math.max(1,Math.round(video.videoHeight*scale)),resizeQuality:'low'
            }:{})
            if(signal.aborted){frame.close();throw abort()}
            return new Promise((resolve,reject)=>{
              pending={resolve,reject}
              try{worker.postMessage({frame,time,crop},[frame])}
              catch(e){frame.close();fail(e)}
            })
          }
        })
      }else{
        pending?.resolve(data);pending=null
      }
    }
    worker.postMessage({start:true})
  })
}

// The caller controls camera permission, the video element and MediaStream.
// This module never opens a camera or sends a hardware command.
export async function createVision(video,callback,{signal,mainThread=false,estimator}={}){
  if(!video||typeof callback!=='function')throw new TypeError('A video element and callback are required.')
  if(signal?.aborted)throw abort()
  const controller=new AbortController()
  const read=createReader()
  let engine,timer,lastFrame=-1,scheduled=0
  function stop(){
    if(controller.signal.aborted)return
    clearTimeout(timer)
    signal?.removeEventListener('abort',stop)
    removeEventListener('pagehide',stop)
    cancelAnimationFrame(scheduled)
    controller.abort()
    engine?.close()
    engine=null
  }
  signal?.addEventListener('abort',stop,{once:true})
  addEventListener('pagehide',stop,{once:true})
  timer=setTimeout(stop,60000)
  try{
    if(!mainThread&&typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function'){
      try{engine=await threaded(controller.signal)}
      catch(e){
        if(controller.signal.aborted) throw e
      }
    }
    if(!engine){
      const {loadEngine}=await import('./engine.mjs')
      engine=await loadEngine(controller.signal)
    }
    if(controller.signal.aborted){
      engine.close()
      throw abort()
    }
  }catch(e){
    const timedOut=controller.signal.aborted&&!signal?.aborted
    stop()
    if(timedOut)throw new Error('Vision load interrupted. Check the connection or continue by touch.')
    throw e
  }
  clearTimeout(timer)
  let lastSample=-Infinity
  async function frame(){
    if(controller.signal.aborted)return
    const now=performance.now()
    if(!document.hidden&&!video.paused&&video.readyState>=2&&video.videoWidth>0&&
       now-lastSample>=100&&video.currentTime!==lastFrame){
      lastFrame=video.currentTime;lastSample=now
      try{
        const reader=estimator?.()
        const crop=reader?.wants(now)??false
        const shot=await engine.detect(video,now,crop)
        if(controller.signal.aborted)return
        if(!document.hidden&&!video.paused){
          reader?.sample(shot,crop,now)
          callback(read(shot,now))
        }
      }catch(e){
        if(controller.signal.aborted)return
        stop()
        callback({label:'Camera unavailable',confidence:0,action:false,ready:false,
          detected:false,faces:0,status:'error',error:e.message})
        return
      }
    }
    if(!controller.signal.aborted)scheduled=requestAnimationFrame(frame)
  }
  scheduled=requestAnimationFrame(frame)
  return stop
}
