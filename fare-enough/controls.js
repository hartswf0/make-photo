import {pullIn} from './fleet.js'
// Keep the fixed-step clock independent of the GPU. Beyond a third of a
// second without a new input, keep the throttle but stop adding steering.
// A contact cancels latched cruise immediately, even partway through a frame.
export function stepControls(sim,seconds,keys,cruise=false){
 const s=sim.s,contacts=s.contacts,dt=1/90
 keys={...keys,cruising:cruise}
 const straight={...keys,turn:0}
 const coast={}
 while(seconds+1e-10>=dt){
  const stale=seconds>.35
  const cancelled=(cruise||keys.pulling)&&s.contacts!==contacts
  const input=cancelled||seconds>3&&!cruise?coast:stale?straight:keys
  if(input.pulling){
   const brake=pullIn(s,true)?.brake
   sim.tick(dt,{turn:input.turn,brake,hold:s.cab.v<.17})
  }else sim.tick(dt,input)
  seconds-=dt
 }
 return Math.max(0,seconds)
}
