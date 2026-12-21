// Classic worker so the verified MediaPipe runtime can use importScripts().
let task
self.onmessage=async ({data})=>{
  try{
    if(data.start){
      const { loadEngine } = await import('./engine.mjs')
      task=await loadEngine()
      self.postMessage({started:true})
    }else if(data.frame){
      const result=task.detect(data.frame,data.time,data.crop)
      self.postMessage(result,result.tile?[result.tile.buffer]:[])
    }
  }catch(e){
    self.postMessage({error:e?.message||'Unable to read this camera.'})
  }finally{
    data.frame?.close()
  }
}
