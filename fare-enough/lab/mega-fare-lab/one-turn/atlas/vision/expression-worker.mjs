// No detector or identity network is loaded. MediaPipe already located the face.
import {asset} from './engine.mjs'
const root='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/'
let tf,net,NetInput
async function load(){
 const [lib,manifest,weights]=await Promise.all([
  'dist/face-api.esm.js','model/face_expression_model-weights_manifest.json',
  'model/face_expression_model.bin'
 ].map(path=>asset(root+path)))
 const url=URL.createObjectURL(new Blob([lib],{type:'text/javascript'}))
 try{
  const api=await import(url)
  tf=api.tf;NetInput=api.NetInput
  await tf.setBackend('cpu')
  await tf.ready()
  net=api.nets.faceExpressionNet
  const spec=JSON.parse(new TextDecoder().decode(manifest))
  net.loadFromWeightMap(tf.io.decodeWeights(weights.buffer,spec[0].weights))
 }finally{URL.revokeObjectURL(url)}
}
self.onmessage=async({data})=>{
 try{
  if(data.start){
   await load()
   self.postMessage({ready:true})
   return
  }
  const pixels=data.tile,rgb=new Int32Array(112*112*3)
  for(let i=0,j=0;i<pixels.length;i+=4){
   rgb[j++]=pixels[i];rgb[j++]=pixels[i+1];rgb[j++]=pixels[i+2]
  }
  const image=tf.tensor3d(rgb,[112,112,3],'int32')
  try{
   const scores=await net.predictExpressions(new NetInput([image]))
   self.postMessage({scores,epoch:data.epoch})
  }finally{image.dispose()}
 }catch(e){self.postMessage({error:e.message||'Unavailable'})}
}
