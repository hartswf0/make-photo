// Optional codec check. Requires FFmpeg with libvpx and libopus.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {RollingWebM} from '../rolling.js'

const ff=(args,input)=>execFileSync('ffmpeg',['-v','error','-xerror',...args],{input,maxBuffer:32*1024*1024})
const source=ff(['-f','lavfi','-i','testsrc2=size=160x90:rate=10','-f','lavfi','-i','sine=frequency=392',
 '-t','92','-c:v','libvpx','-deadline','realtime','-g','20','-b:v','140k','-c:a','libopus','-f','webm','pipe:1'])
const ring=new RollingWebM()
assert(!ring.save(30))
for(let i=0;i<source.length;i+=9187)ring.feed(source.subarray(i,i+9187))
assert(ring.bytes<.82*source.length)
assert(ring.frames[0].key)
assert(ring.frames[0].time*ring.scale>29000)
for(const seconds of [15,30,60]){
 const clip=ring.save(seconds)
 assert(Math.abs(clip.duration-seconds)<1.1)
 ff(['-i','pipe:0','-map','0:v:0','-map','0:a:0','-f','null','-'],new Uint8Array(await clip.blob.arrayBuffer()))
 console.log('decoded',seconds,clip.duration.toFixed(2))
}
