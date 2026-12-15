// Keep the fixed-step clock independent of the GPU. Beyond a third of a
// second without a new input, keep the throttle but stop adding steering.
// A contact cancels latched cruise immediately, even partway through a frame.
export function stepControls(sim,seconds,keys,cruise=false){
 const s=sim.s,contacts=s.contacts,dt=1/90
 const straight={forward:keys.forward,hold:keys.hold,brake:keys.brake,turn:0}
 const coast={}
 while(seconds+1e-10>=dt){
  const stale=seconds>.35
  const cancelled=cruise&&s.contacts!==contacts
  const input=cancelled||seconds>3&&!cruise?coast:stale?straight:keys
  sim.tick(dt,input)
  seconds-=dt
 }
 return Math.max(0,seconds)
}
