// Incremental EBML reader for MediaRecorder WebM. Events can split any element.
// A playable slice needs codec headers, a decodable first frame and a fresh timebase.
const join=(...arrays)=>{
 const out=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0))
 let at=0;for(const a of arrays){out.set(a,at);at+=a.length}return out
}
function vint(bytes,i,strip){
 const n=bytes[i];if(n==null)return
 if(!n)throw Error('Bad vint')
 const len=Math.clz32(n)-23
 if(i+len>bytes.length)return
 let value=strip?n&((128>>(len-1))-1):n
 for(let j=1;j<len;j++)value=value*256+bytes[i+j]
 return {value,len}
}
function tag(b,i){
 const id=vint(b,i,false);if(!id)return
 const size=vint(b,i+id.len,true);if(!size)return
 const start=i+id.len+size.len
 return {id:id.value,start,end:start+size.value}
}
function each(b,fn){
 for(let i=0;i<b.length;){
  const t=tag(b,i)
  if(!t||t.end>b.length)return
  fn(t.id,b.subarray(t.start,t.end),b.subarray(i,t.end))
  i=t.end
 }
}
const number=b=>b.reduce((a,x)=>a*256+x,0)
const size=n=>[0x10|(n>>>24),(n>>>16)&255,(n>>>8)&255,n&255]
function packet(id,body){return join(id,size(body.length),body)}
function uint(n){let q=new Uint8Array(4);new DataView(q.buffer).setUint32(0,n);return q}
const segment=[24,83,128,103,1,255,255,255,255,255,255,255],cluster=[31,67,182,117]
export class RollingWebM{
 constructor(seconds=60){
  this.seconds=seconds;this.pending=new Uint8Array();this.frames=[];this.scale=1;this.base=0;this.bytes=0
 }
 feed(bytes){
  const b=join(this.pending,bytes)
  let i=0
  while(i<b.length){
   const t=tag(b,i);if(!t)break
   const {id,start,end}=t
   if(id===0x18538067||id===0x1f43b675){i=start;continue}
   if(end>b.length)break
   const body=b.subarray(start,end)
   if(id===0x1a45dfa3)this.ebml=b.slice(i,end)
   if(id===0x1549a966){
    this.info=[]
    each(body,(k,d,all)=>{
     if(k===0x2ad7b1)this.scale=number(d)/1e6
     if(k!==0x4489)this.info.push(all.slice())
    })
   }
   if(id===0x1654ae6b){
    this.tracks=b.slice(i,end)
    each(body,(k,d)=>{
     if(k!==0xae)return
     let track,type
     each(d,(key,x)=>{if(key===0xd7)track=number(x);if(key===0x83)type=number(x)})
     if(type===1)this.videoTrack=track
    })
   }
   if(id===0xe7)this.base=number(body)
   if(id===0xa3)this.add(body)
   if(id===0xa0){
    let block,ref=false
    each(body,(k,d)=>{if(k===0xa1)block=d;if(k===0xfb)ref=true})
    if(block)this.add(block,!ref)
   }
   i=end
  }
  this.pending=b.slice(i)
  if(this.pending.length>8e6)throw Error('Missing cluster boundary')
  const f=this.frames
  if(!f.length)return
  const cutoff=f.at(-1).time-this.seconds*1000/this.scale
  let drop=0
  for(let j=1;j<f.length&&f[j].time<=cutoff;j++)if(f[j].key)drop=j
  if(drop){for(let j=0;j<drop;j++)this.bytes-=f[j].data.length;f.splice(0,drop)}
  if(this.bytes>56e6)throw Error('No usable keyframe within the memory budget')
 }
 add(b,key){
  const track=vint(b,0,true),offset=track.len
  const data=b.slice(),time=this.base+new DataView(data.buffer).getInt16(offset)
  if(key!=null)data[offset+2]=(data[offset+2]&127)|(key?128:0)
  const video=track.value===this.videoTrack
  this.frames.push({time,data,offset,video,key:video&&!!(data[offset+2]&128)})
  this.bytes+=data.length
 }
 save(seconds){
  const f=this.frames
  if(!this.info||!this.ebml||!this.tracks||!f.length)return
  const end=f.at(-1).time,target=end-seconds*1000/this.scale
  let index=-1
  for(let i=0;i<f.length;i++){
   if(!f[i].key)continue
   if(index<0||Math.abs(f[i].time-target)<Math.abs(f[index].time-target))index=i
   if(f[i].time>=target)break
  }
  if(index<0)return
  const start=f[index].time,duration=end-start+34/this.scale
  const dur=new Uint8Array(8);new DataView(dur.buffer).setFloat64(0,duration)
  const info=packet([21,73,169,102],join(...this.info,[68,137,136],dur))
  const parts=[this.ebml,new Uint8Array(segment),info,this.tracks]
  let base=-Infinity,body=[]
  function flush(){if(body.length)parts.push(packet(cluster,join(...body)));body=[]}
  for(let i=index;i<f.length;i++){
   const {data,time,key,offset}=f[i]
   if(time<start)continue
   if(key||time-base>25000){flush();base=time;body.push(join([231,132],uint(base-start)))}
   const copy=data.slice()
   new DataView(copy.buffer).setInt16(offset,time-base)
   body.push(packet([163],copy))
  }
  flush()
  return {blob:new Blob(parts,{type:'video/webm'}),format:'webm',duration:duration*this.scale/1000}
 }
}
