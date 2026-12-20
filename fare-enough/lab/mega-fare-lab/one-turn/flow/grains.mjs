// Millimetres, kilograms, seconds. Free discharge isolates the funnel from the meter.
import R from '@dimforge/rapier3d-compat';
await R.init();
export function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
export function parse(P){
 const a=P.match(/\brise=\S+/g);
 if(a?.length!==1||!/^rise=[0-6]{7}$/.test(a[0]))throw Error(P);
 const gene=a[0].slice(5);if(cost(gene)>15)throw Error(P);return gene
}
export const cost=g=>[...g].reduce((a,v)=>a+Number(v),0);
export function rig(gene,{seed,d,mu,n=24,hz=240,mass=3,width=24,transfer=false},meter=false){
 parse('rise='+gene);
 const w=new R.World({x:0,y:-9810,z:0});w.lengthUnit=100;w.timestep=1/hz;
 w.numSolverIterations=hz>=360?7:4;w.integrationParameters.contact_natural_frequency=600;
 w.integrationParameters.normalizedAllowedLinearError=.0001;w.integrationParameters.numInternalPgsIterations=2;
 const fixed=w.createRigidBody(R.RigidBodyDesc.fixed());
 const add=(a,body=fixed)=>w.createCollider(a.setFriction(mu).setRestitution(.08),body);
 const rect=(x,y,z,a,b,c,body=fixed)=>add(R.ColliderDesc.cuboid(a/2,b/2,c/2).setTranslation(x,y,z),body);
 function ring(x,y,z,r,h,outer){
  for(let i of [-1,1]){
   rect(x+i*(r+outer)*.5,y,z,outer-r,h,outer*2);
   rect(x,y,z+i*(r+outer)*.5,2*r,h,outer-r);
  }
 }
 const skip=(width-24)/16;
 if(!Number.isInteger(skip)||skip<0||skip>5||skip&&((meter&&!transfer)||cost(gene)))throw Error('Invalid outlet study');
 if(transfer&&(!meter||width!==72))throw Error('transfer');
 const dx=transfer?-24:0;
 const h=28.8+skip*9.6;
 ring(dx,28.8+h/2,0,width/2,h,width/2+8);
 let y=57.6;
 for(let i=0;i<7;i++){
  if(i<skip){y+=9.6;continue}
  const r=12+8*i,dy=Number(gene[i])*3.2;
  // Extend each inner vertical lip down to the preceding slope.
  for(let k=0;k<4;k++){
   const pts=[];
   for(const side of [-1,1])for(let [x,h] of [[r,y],[r,y+dy+1.6],[r+8,y+dy+9.6],[r+16,y+dy+9.6],[r+16,y]]){
    let z=side*(r+16);
    for(let j=0;j<k;j++) [x,z]=[-z,x];
    pts.push(x+dx,h,z)
   }
   add(R.ColliderDesc.convexHull(new Float32Array(pts)))
  }
  y+=dy+9.6
 }
 ring(dx,y+55.2,0,68,110.4,76);
 const walls=new Set();let drawer;
 if(meter){
  drawer=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  ring(48,-4.8,0,12,9.6,100);ring(dx,25.6,0,width/2,6.4,100);
  const deck=19.2;
  if(transfer){
   // Extend the slide left to x = -116 and span both sides to z = ±44.
   walls.add(rect(-104,deck/2,0,24,deck,40,drawer));
   for(const side of [-1,1])walls.add(rect(-48,deck/2,32*side,136,deck,24,drawer));
  }
  walls.add(rect(-56,deck/2,0,72,deck,40,drawer));walls.add(rect(16,deck/2,0,8,deck,40,drawer));
  for(let a of [-1,1])walls.add(rect(-4,deck/2,a*16,32,deck,8,drawer));
  walls.add(add(R.ColliderDesc.convexHull(new Float32Array([-12,12].flatMap(z=>[-20,0,z,-12,0,z,-12,deck-4.8,z,-20,deck,z]))),drawer));
 }
 // Random permutation of separated cells. The upper layers pour in from above the rim.
 let balls=[],rand=random(seed),layout=[],pitch=d===19?19.30:d+.65,jitter=d===19?.24:.55;
 for(let i=0;i<n;i++){
  if(!layout.length)layout=Array.from({length:49},(_,i)=>i);
  let p=layout.splice(Math.floor(rand()*layout.length),1)[0];
  let a=(p%7-3)*pitch+(rand()-.5)*jitter,b=(Math.floor(p/7)-3)*pitch+(rand()-.5)*jitter;
  let yy=y+d/2+3+Math.floor(i/49)*pitch+rand()*Math.min(.45,pitch-d-.05);
  if(Math.max(Math.abs(a),Math.abs(b))+d/2>68) throw Error("initial wall overlap")
  const rb=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(a+dx,yy,b).setLinearDamping(.1).setAngularDamping(.3).setCcdEnabled(true));
  const c=w.createCollider(R.ColliderDesc.ball(d/2).setMass(mass/1000).setFriction(mu).setRestitution(.14),rb);
  balls.push({id:i,rb,c})
 }
 return {w,balls,drawer,walls,y}
}
export function screen(gene,scenario){
 let {w,balls}=rig(gene,scenario),hz=scenario.hz||240;
 const exits=[];let idle=0,closest=999;
 for(let i=1;i<=hz*(scenario.seconds??1.5);i++){
  w.step();idle++;
  for(let b of balls)if(!b.out){
   const p=b.rb.translation();closest=Math.min(closest,p.y);
   if(p.y<15){
    b.out=true;w.removeRigidBody(b.rb);exits.push(i);idle=0;
   }
  }
  if(exits.length===balls.length||idle>=hz*.65)break
 }
 w.free();
 return {out:exits.length,first:exits[0]??null,last:exits.at(-1)??null,closest:+closest.toFixed(2),clear:exits.length===balls.length}
}
