// There are no spheres in the machine after the final receipt. Suppress any further
// starts and continue the last scheduled revolution to bottom dead center.
export function park(r,buffer){
 const {whole,hz,n}=r.settings
 if(!whole||r.receipts.length!==n||r.loads.length!==n||r.fault||r.park)return buffer
 const last=r.receipts.at(-1).t
 const turns=r.restarts.filter(s=>s<=last)
 const home=+(turns.at(-1)+1-1/hz).toFixed(4)
 r.park={home,last,closed:+(r.starts.at(-1)+2).toFixed(4),turns:turns.length}
 r.restarts=turns;r.clock=turns.length
 if(r.poses){
  for(const s of r.poses)s[0]=Math.min(s[0],r.clock)
  let need=Math.ceil((Math.max(home,r.park.closed)+.6)*20-1e-6)-r.poses.length
  if(need>0){
   const more=new Int16Array(buffer.length+3*n*need)
   more.set(buffer)
   while(need-->0){
    const t=(r.poses.length+1)/20-.6
    r.poses.push([+(r.clock-Math.max(0,home-t)).toFixed(4),-1])
   }
   return more
  }
 }
 return buffer
}
