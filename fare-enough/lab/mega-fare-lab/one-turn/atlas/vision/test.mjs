import assert from 'node:assert/strict'
import {describe,createReader} from './classify.mjs'
import {createVision} from './vision.mjs'
const smile={mouthSmileLeft:.85,mouthSmileRight:.75}
assert.deepEqual(describe(smile),['Smile',.8])
assert.deepEqual(describe({eyeBlinkLeft:1,eyeBlinkRight:.5}),['Eyes closed',.75])
assert.deepEqual(describe({jawOpen:.4}),['Mouth open',.4])
assert.deepEqual(describe({mouthPucker:.61}),['Pursed lips',.61])
assert.equal(describe({eyeWideLeft:1,eyeWideRight:.7,jawOpen:.46})[0],'Mouth open + brows or eyes raised')
assert.equal(describe({browDownLeft:.8,browDownRight:.8})[0],'Brows lowered')
assert.equal(describe({mouthSmileRight:NaN})[0],'Rest')
assert.equal(describe({browInnerUp:.9,browOuterUpLeft:.52})[0],'Raised brows')
const read=createReader(),pose={faces:1,values:smile}
assert.equal(read({faces:0},0).label,'No face')
assert.equal(read({faces:2,values:smile},50).label,'Multiple faces')
for(const t of [100,200,300,400,500])assert.equal(read(pose,t).action,false)
assert.equal(read(pose,600).action,true)
assert.equal(read(pose,800).action,false)
assert.equal(read({faces:0},900).action,false)
for(const t of [1100,1300,1600])assert.equal(read(pose,t).action,false)
for(const t of [1700,1900,2100])assert.equal(read({faces:1,values:{}},t).action,false)
for(const t of [2200,2300,2700])assert.equal(read(pose,t).action,t===2700)
const cancellation=new AbortController()
cancellation.abort()
await assert.rejects(createVision({},()=>{},{signal:cancellation.signal}),{name:'AbortError'})
console.log('Passed gesture thresholds, invalid inputs, hold, lockout, multiple faces, rearming and pre-cancellation.')
