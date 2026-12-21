// Check the directed plane result against a fresh Rapier cuboid at the recorded position.
import R from '@dimforge/rapier3d-compat'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
await R.init()
const load=file=>JSON.parse(readFileSync(file))
const inputs=load('deck.json')
for(const key of ['A','S','L','E','B'])if(existsSync('deck'+key+'.json')){const data=load('deck'+key+'.json');const i=inputs.findIndex(x=>x.trial===key);if(i>=0)inputs[i]=data;else inputs.push(data)}
const checks=[]
for(const row of inputs){
 const {bin,depth,tilt,d,T,cycles}=row.settings
 const {p,mm,t,id}=row.probeDeck
 const world=new R.World({x:0,y:0,z:0})
 const phi=-tilt*Math.PI/180
 const plane=world.createCollider(R.ColliderDesc.cuboid(bin/2,4.8,depth/2).setTranslation(-1.1-bin/2*Math.cos(phi)+4.8*Math.sin(phi),-.116-bin/2*Math.sin(phi)-4.8*Math.cos(phi),0).setRotation({x:0,y:0,z:Math.sin(phi/2),w:Math.cos(phi/2)}))
 const q=plane.projectPoint(p,false).point
 const distance=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)
 const projected=d/2-distance
 assert.ok(Math.abs(mm-projected)<.0001)
 world.free()
 const original='flat'+row.trial+'.json'
 const result=existsSync(original)?load(original):null
 const manifold=row.contact.depth
 checks.push({trial:row.trial,checkedThrough_s:cycles*T,ball:id,t_s:t,position_mm:p,
  originalWholeRunMaxReported_mm:result?.maxDepth??null,
  originalWholeRunReceipts:result?.receipts.length??null,
  deckManifoldDuringProbe_mm:manifold,analyticMaxDuringProbe_mm:mm,pointProjectionAtPeak_mm:projected,
  exceeds1mmInProbe:mm>1})
}
writeFileSync('geometry.json',JSON.stringify({
 note:'The post-step geometry audit covers the stated intervals only. It supplements the original solver test and never replaces its outcome.',checks},null,2)+'\n')
for(const c of checks)console.log(c.trial,c.deckManifoldDuringProbe_mm,c.analyticMaxDuringProbe_mm,c.pointProjectionAtPeak_mm)
