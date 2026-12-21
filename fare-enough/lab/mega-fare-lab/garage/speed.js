// The shared Three r128 renderer has two passes. Only throttle the world shadow pass.
function driveBudget(yard){
 const {renderer:r,scene}=yard,ratio=r.setPixelRatio.bind(r),draw=r.render.bind(r);
 const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 const sourceSize=key?.shadow.mapSize.clone();
 let fast=false,last=-Infinity,rate=0,frames=0,stamp=0;
 r.setPixelRatio=function(v){ratio(fast?Math.min(.90,v):v)};
 r.render=function(world,camera){
  if(world!==scene)return draw(world,camera);
  const now=performance.now();
  if(!stamp)stamp=now;
  if(now-stamp>650){rate=Math.round(frames*1000/(now-stamp));frames=0;stamp=now}
  frames++;
  const auto=r.shadowMap.autoUpdate;
  if(fast){r.shadowMap.autoUpdate=false;if(now-last>58){r.shadowMap.needsUpdate=true;last=now}}
  try{return draw(world,camera)}finally{r.shadowMap.autoUpdate=auto}
 };
 function set(on){
  if(on===fast)return;
  fast=on;last=-Infinity;
  if(key){
   const s=key.shadow;
   s.map?.dispose();s.map=null;
   if(fast)s.mapSize.set(768,768);else s.mapSize.copy(sourceSize)
  }
  r.shadowMap.needsUpdate=true;yard.resize()
 }
 return {get fast(){return fast},set,get fps(){return rate}}
}
