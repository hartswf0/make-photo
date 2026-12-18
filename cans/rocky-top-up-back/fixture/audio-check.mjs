// Run with: node fixture/audio-check.mjs /path/to/node_modules/web-audio-engine
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const engine=createRequire(import.meta.url)(process.argv[2]?resolve(process.argv[2]):'web-audio-engine');
const source=fs.readFileSync(new URL('../packets/audio.js',import.meta.url));
const {default:sound}=await import('data:text/javascript;base64,'+source.toString('base64'));
const bounds=JSON.parse(fs.readFileSync(new URL('../packets/walland.ybn',import.meta.url),'utf8'));
const rate=48000,ctx=new engine.OfflineAudioContext(2,rate*3,rate);
const host={context:ctx,destination:ctx.destination};
const a=sound(host,bounds);
assert.equal(a.planes.length,7);
a.update(.02,0,{x:18,z:8},true,false);
assert.equal(a.state.room,'pole-barn');
const direct=a.emit('metal',361,8);
assert.equal(direct.cutoff,420);assert.equal(direct.arrival,1);assert(direct.echo>1);
for(const id of ['blade','clay','gravel','water','keg','banjo','tab','dulcimer','train','crow']){
 const {plane}=a.emit(id,19,8);assert(plane>=1&&plane<=5);
}
const out=await ctx.startRendering();
const mono=out.getChannelData(0);let peak=0;
for(const sample of mono){assert(Number.isFinite(sample));peak=Math.max(peak,Math.abs(sample))}
assert(peak>0&&peak<1);
a.update(.02,1,{x:-10,z:-88},true,false);assert.equal(a.state.rt60,3.2);
a.update(.02,1,{x:34,z:-108},true,false);assert.equal(a.state.rt60,.78);
a.update(.02,1,{x:34,z:-108},true,true);assert.equal(a.state.rt60,.12);
a.dispose();a.dispose();assert.equal(a.state.nodes,0);assert.equal(a.state.sources,0);
console.log('Audio pass · '+mono.length+' frames at 48 kHz · peak '+peak.toFixed(4)+' · 343 m direct '+direct.arrival+' s · echo '+direct.echo.toFixed(4)+' s · '+direct.cutoff+' Hz · no retained nodes');
