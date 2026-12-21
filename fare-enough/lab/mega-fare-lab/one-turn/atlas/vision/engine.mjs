// Pinned, opt-in runtime. No automatic model fetches on import.
const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21'
const weights = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const hashes = {
  'face-api.esm.js':'14f0e9813f6d9f14a9cdafb6543a74835ebb13085090e2942310a7a737f55d9a',
  'face_expression_model.bin':'9a9840f2cf1f4c7eab95f197512569345c00d2426754d4608b92af30e0300f3d',
  'face_expression_model-weights_manifest.json':'5b349c17c7836da506e03422cd6461c74085d8bb2713ad4114647dc5d28174c8',
  'face_landmarker.task': '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  'vision_bundle.mjs': '40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c',
  'vision_wasm_internal.js': '4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb',
  'vision_wasm_internal.wasm': 'f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7',
  'vision_wasm_nosimd_internal.js': '927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f',
  'vision_wasm_nosimd_internal.wasm': '3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4'
}
export async function asset(url, signal) {
  const name = url.split('/').pop()
  const response = await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if (!response.ok) throw new Error('Download failed for '+name)
  const bytes = await response.arrayBuffer()
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('') !== hashes[name]) {
    throw new Error('Could not verify '+name)
  }
  return new Uint8Array(bytes)
}

export async function loadEngine(signal) {
  if (!globalThis.crypto?.subtle) throw new Error('Camera mode requires a secure page.')
  const urls=[]
  function local(bytes,type='text/javascript'){
    const url=URL.createObjectURL(new Blob([bytes],{type}))
    urls.push(url)
    return url
  }
  try {
    const sdk = await import(local(await asset(cdn+'/vision_bundle.mjs',signal)))
    const set = await sdk.FilesetResolver.forVisionTasks(cdn+'/wasm')
    const [loader,wasm,model] = await Promise.all([
      asset(set.wasmLoaderPath,signal),asset(set.wasmBinaryPath,signal),asset(weights,signal)
    ])
    if(signal?.aborted) throw signal.reason
    const task=await sdk.FaceLandmarker.createFromOptions({
      wasmLoaderPath: local(loader),
      wasmBinaryPath: local(wasm,'application/wasm')
    },{
      baseOptions: {modelAssetBuffer:model,delegate:'CPU'},
      runningMode:'VIDEO', outputFaceBlendshapes:true,
      outputFacialTransformationMatrixes:false,numFaces:2,
      minFaceDetectionConfidence:.55,minFacePresenceConfidence:.55,
      minTrackingConfidence:.55
    })
    return {
      detect(source,time,crop=false){
        const r=task.detectForVideo(source,time)
        const faces=r.faceLandmarks.length
        if(faces!==1) return {faces}
        const categories=r.faceBlendshapes[0]?.categories
        if(!categories?.length) return {faces}
        return {faces,tile:crop?faceTile(source,r.faceLandmarks[0]):null,values:Object.fromEntries(categories.map(c=>[c.categoryName,c.score]))}
      },
      close(){ task.close() }
    }
  }finally{
    for(const u of urls){
      if(typeof document!=='undefined'){
        for(const s of document.scripts) if (s.src===u) s.remove()
      }
      URL.revokeObjectURL(u)
    }
  }
}

// Crop only the exact one-face frame used for this gesture. Release its backing
// store after reading the pixels. The crop never leaves this browser.
function faceTile(source,points){
 try{
  const w=source.videoWidth||source.width,h=source.videoHeight||source.height
  const xs=points.map(p=>p.x*w),ys=points.map(p=>p.y*h)
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys)
  const span=1.12*Math.max(b-a,d-c)
  if(span<56||a<0||b>w||c<0||d>h)return null
  const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(112,112):document.createElement('canvas')
  surface.width=surface.height=112
  const g=surface.getContext('2d')
  g.translate(56,56)
  g.rotate(-Math.atan2(ys[263]-ys[33],xs[263]-xs[33]))
  g.drawImage(source,(a+b-span)/2,(c+d-span)/2,span,span,-56,-56,112,112)
  const tile=g.getImageData(0,0,112,112).data
  surface.width=surface.height=0
  return tile
 }catch{return null}
}
