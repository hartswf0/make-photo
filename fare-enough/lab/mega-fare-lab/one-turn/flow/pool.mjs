import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {screen} from './grains.mjs';
if(!isMainThread){
 parentPort.on('message',async ({action,args})=>parentPort.postMessage(action==='screen'?screen(...args):(await import('./meter.mjs')).meter(...args)))
}
export function pool(n=5){
 const workers=Array.from({length:n},()=>new Worker(new URL(import.meta.url)));
 return {async batch(jobs,action='screen'){
  let i=0,results=[];
  await Promise.all(workers.map(async w=>{
   while(i<jobs.length){
    let j=i++;results[j]=await new Promise((ok,no)=>{
     w.once('message',ok);w.once('error',no);w.postMessage({action,args:jobs[j]});
    });w.removeAllListeners('error')
   }
  }));return results
 },close(){workers.forEach(w=>w.terminate())}}
}
