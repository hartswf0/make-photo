/* Five-cell adversarial loads. Standalone browser script or CommonJS. */
(function(root){
  'use strict';
  function life(n=0,variant=0){
    if(!Number.isSafeInteger(n)||n<0) throw new RangeError('Generation must be a nonnegative integer');
    let cells=[[1,0],[2,0],[0,1],variant?[2,2]:[1,1],[1,2]];
    for(let t=0;t<n && cells.length;t++){
      const counts=new Map(),alive=new Set(cells.map(String));
      for(const [x,y] of cells)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        if(!dx&&!dy)continue;
        const key=[x+dx,y+dy].join(',');
        counts.set(key,(counts.get(key)||0)+1);
      }
      cells=[];
      for(const [key,c] of counts)if(c===3||(c===2&&alive.has(key)))cells.push(key.split(',').map(Number));
    }
    return cells;
  }
  function pair(d=16){
    if(!(d>0&&Number.isFinite(d)))throw new RangeError('Invalid diameter');
    return [0,1].map(k=>life(0,k).map(([x,y])=>[(x-1)*1.02*d,(2.5-y)*1.02*d,0]));
  }
  // Coulomb-limited sliding position projection in diameter units, positive y up.
  function drop({variant=0,mouth=1.6,angle=45,d=16,offset=0,friction=.25,steps=480,iterations=10}={}){
    if(!(mouth>=1&&mouth<=4 && angle>=15&&angle<=75 && Math.abs(offset)<=.5))throw new RangeError('Check hopper parameters');
    if(![0,1].includes(variant) || !Number.isFinite(friction) || friction<0 ||
       !Number.isSafeInteger(steps) || steps<1 || !Number.isSafeInteger(iterations) || iterations<1)
      throw new RangeError('Check solver parameters');
    const dt=1/240,h=mouth/2,s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180);
    const lift=Math.max(1,.51/c-.51)+Math.max(0,(1.52-h)*s/c);
    let balls=pair(d)[variant].map(([x,y],i)=>({i,x:x/d+offset,y:y/d+lift,vx:0,vy:0}));
    const exits=[];
    function wall(b,side,correct){
      const x=side*b.x-h,along=Math.max(0,x*c+b.y*s),dx=x-along*c,dy=b.y-along*s;
      const gap=Math.hypot(dx,dy);
      if(correct&&gap<.5&&gap>0){
        const tx=-dy/gap,ty=side*dx/gap,cap=friction*(.5-gap);
        const slip=Math.max(-cap,Math.min(cap,tx*(b.x-b.ox)+ty*(b.y-b.oy)));
        b.x+=side*dx*(.5/gap-1)-tx*slip; b.y+=dy*(.5/gap-1)-ty*slip;
      }
      return gap;
    }
    let quiet=0;
    for(let f=0;f<steps&&balls.length;f++){
      for(const b of balls){
        b.ox=b.x; b.oy=b.y;
        b.x+=b.vx*dt;b.y+=(b.vy-9810/d*dt)*dt;
      }
      for(let it=0;it<iterations;it++){
        for(let j=0;j<balls.length;j++){
          const a=balls[j];
          for(let k=0;k<j;k++){
            const b=balls[k],dx=b.x-a.x,dy=b.y-a.y,r=Math.hypot(dx,dy);
            if(r>=1||!r)continue;
            const w=(1/r-1)*.5;
            const tx=-dy/r,ty=dx/r,cap=friction*(1-r);
            const slip=.5*Math.max(-cap,Math.min(cap,tx*(dx-b.ox+a.ox)+ty*(dy-b.oy+a.oy)));
            a.x-=dx*w-tx*slip;a.y-=dy*w-ty*slip;b.x+=dx*w-tx*slip;b.y+=dy*w-ty*slip;
          }
          wall(a,-1,true);wall(a,1,true);
        }
      }
      let speed=0;
      balls=balls.filter(b=>{
        b.vx=(b.x-b.ox)/dt*.997;b.vy=(b.y-b.oy)/dt*.997;
        speed=Math.max(speed,Math.hypot(b.vx,b.vy));
        if(b.y<-.5){exits.push({id:b.i,ms:Math.round(1000*(f+1)*dt)});return false}
        return true;
      });
      quiet=speed<.01?quiet+1:0;
    }
    // Contacts must span both lips. Report a candidate arch only after a quiet half second.
    const reached=new Set(balls.filter(b=>wall(b,-1,false)<.505));
    for(const a of reached)for(const b of balls)if(Math.hypot(b.x-a.x,b.y-a.y)<1.005)reached.add(b);
    const arch=quiet>=120&&[...reached].some(b=>wall(b,1,false)<.505);
    return {variant,mouth,angle,d,offset,friction,exits,held:balls.length,arch,centers:balls.map(b=>[b.i,b.x*d,b.y*d])};
  }
  function scout(){
    const results=[];
    for(const mouth of [1.1,1.25,1.4,1.55,1.7,1.85,2,2.25])for(const angle of [30,45,60]){
      results.push({mouth,angle,runs:[0,1].map(variant=>drop({variant,mouth,angle}))});
    }
    return results;
  }
  const api={life,pair,drop,scout};
  root.PatternScout=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
