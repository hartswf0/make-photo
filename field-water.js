const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const tau = Math.PI * 2;

// Volume is proportional to bead area. A heavier bead breaks free sooner on a vertical pane.
export function makeSurfaceWater(collect, signal) {
  const drops=[], waves=[];
  let held=null, width=1, height=1, lastContact=0;
  function ring(x,y,strength) {
    if (waves.length>=12) waves.shift();
    waves.push({x,y,age:0,strength});
  }
  function press(x,y,pressure=.5) {
    release(false);
    lastContact=performance.now();
    if (drops.length>=22) drops.shift();
    const area=27+clamp(pressure,0,1)*16+collect(x,y,20);
    held={x,y,tx:x,ty:y,vx:0,vy:0,area,trail:[],age:0,held:true,feed:0,phase:Math.random()*tau};
    drops.push(held);ring(x,y,.85);signal('tap',x/width,Math.sqrt(area),0);
  }
  function move(x,y) {
    if (!held) return;
    const dx=x-held.tx,dy=y-held.ty,distance=Math.hypot(dx,dy);
    if (distance<.6) return;
    const dt=clamp((performance.now()-lastContact)/1000,1/120,.16);
    const speed=distance/dt;
    lastContact=performance.now();held.tx=x;held.ty=y;
    held.vx=clamp(dx/dt,-600,600);held.vy=clamp(dy/dt,-600,600);
    held.feed+=distance;
    if (held.feed>9 && held.area<300) {
      held.area=Math.min(300,held.area+collect(x,y,Math.sqrt(held.area)+12)+Math.min(held.feed*.055,3));
      held.feed=0;
    }
    if (speed>42) signal('swish',x/width,Math.sqrt(held.area),speed);
  }
  function release(sound=true) {
    if (!held) return;
    const d=held,lag=performance.now()-lastContact;
    d.held=false;d.vx*=lag>100?0:.24;d.vy=Math.max(2,d.vy*(lag>100?0:.21));
    d.age=0;held=null;
    if(sound){ring(d.tx,d.ty,.52);signal('release',d.tx/width,Math.sqrt(d.area),0);}
  }
  function tick(dt) {
    if (!drops.length && !waves.length) return false;
    for (let i=drops.length-1;i>=0;i--) {
      const d=drops[i],r=Math.sqrt(d.area);
      d.age+=dt;
      if(d.held) {
        const k=1-Math.exp(-dt*35);
        d.x+=(d.tx-d.x)*k;d.y+=(d.ty-d.y)*k;
      } else {
        d.vy=Math.min(270,d.vy+dt*(83+d.area*.9));d.vx*=Math.exp(-dt*3.6);
        d.x+=dt*(d.vx+Math.sin(d.y*.042+d.phase)*Math.min(15,d.vy*.08));d.y+=d.vy*dt;
      }
      const tip=d.trail[d.trail.length-1];
      if(!tip || Math.hypot(d.x-tip.x,d.y-tip.y)>3) {
        d.trail.push({x:d.x,y:d.y});if(d.trail.length>16)d.trail.shift();
      }
      if(d.y-r>height+5 || d.x<-35 || d.x>width+35 || (!d.held && d.age>7)){drops.splice(i,1);continue;}
    }
    for(let i=drops.length-1;i>0;i--) {
      const a=drops[i];
      for(let j=i-1;j>=0;j--){
        const b=drops[j];
        const near=(Math.sqrt(a.area)+Math.sqrt(b.area))*.72;
        if(Math.abs(a.x-b.x)>near || Math.hypot(a.x-b.x,a.y-b.y)>near) continue;
        const keep=a.held?a:b, other=keep===a?b:a, area=keep.area+other.area;
        keep.vy=(keep.vy*keep.area+other.vy*other.area)/area;
        keep.area=Math.min(360,area);drops.splice(keep===a?j:i,1);
        ring(keep.x,keep.y,.72);
        if(performance.now()-lastContact<1900)signal('merge',keep.x/width,Math.sqrt(keep.area),0);
        break;
      }
    }
    for(let i=waves.length-1;i>=0;i--){waves[i].age+=dt;if(waves[i].age>.80)waves.splice(i,1);}
    return true;
  }
  function draw(ctx,bead) {
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const d of drops) {
      const r=Math.sqrt(d.area);
      if(d.trail.length>1) {
        ctx.beginPath();ctx.moveTo(d.trail[0].x,d.trail[0].y);
        for(const p of d.trail.slice(1))ctx.lineTo(p.x,p.y);
        ctx.lineWidth=Math.max(1,r*.34);ctx.strokeStyle='rgba(99,176,177,.25)';ctx.stroke();
        ctx.lineWidth=.85;ctx.strokeStyle='rgba(223,247,236,.65)';ctx.stroke();
      }
      const pull=d.held?Math.min(.35,Math.abs(d.ty-d.y)*.014):Math.min(.46,d.vy/420);
      bead(ctx,d.x,d.y,r*.92,r*(1.04+pull),Math.sin(d.phase)*.16,true);
    }
    for (const w of waves) {
      const u=w.age/.8, r=4+42*(1-Math.exp(-3.1*u))*w.strength;
      for (let i=0;i<2;i++){
        ctx.beginPath();ctx.ellipse(w.x,w.y,r*(1-i*.18),r*(.92-i*.17),-.18,0,tau);
        ctx.lineWidth=i?.7:1.35;ctx.strokeStyle='rgba('+(i?'63,108,111':'218,247,239')+','+(1-u)*(i?.40:.52)+')';ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {press,move,release,tick,draw,resize(w,h){width=w;height=h;},clear(){held=null;drops.length=0;waves.length=0;}};
}

// Observe gestures passively. The index keeps native scrolling and the world keeps its own controls.
export function listenToGlass(surface,{point,accept,stamp,hold,wake,water,wipe}) {
  const stop=new AbortController(), listen={capture:true,passive:true,signal:stop.signal};
  const view=surface.ownerDocument?.defaultView || surface.defaultView;
  let contact=null, timer=0;
  function end(cancel=false) {
    clearTimeout(timer);timer=0;
    if(!contact)return;
    water.release(!cancel);contact=null;
  }
  function start(e,key,pressure) {
    end(true);
    if(!accept(e.target))return;
    const p=point(e);if(!p)return;
    wake();contact={key,x:p.x,y:p.y,startX:p.x,startY:p.y};
    water.press(p.x,p.y,pressure||.5);
    if(hold && !e.target.closest?.('a,button,input,summary,select,textarea')) {
      timer=setTimeout(()=>{if(!contact)return;end(true);hold();},610);
    }
  }
  function move(e,key) {
    if(!contact || key!==contact.key)return;
    const p=point(e);if(!p)return;
    if(Math.hypot(p.x-contact.startX,p.y-contact.startY)>9)clearTimeout(timer);
    if(stamp && Math.hypot(p.x-contact.x,p.y-contact.y)>2)wipe(contact.x,contact.y,p.x,p.y,.75);
    water.move(p.x,p.y);contact.x=p.x;contact.y=p.y;
  }
  surface.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch' && e.isPrimary && e.button===0)start(e,e.pointerId,e.pressure);},listen);
  view.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')move(e,e.pointerId);},listen);
  view.addEventListener('pointerup',e=>{if(contact?.key===e.pointerId&&e.pointerType!=='touch')end();},listen);
  view.addEventListener('pointercancel',e=>{if(contact?.key===e.pointerId&&e.pointerType!=='touch')end(true);},listen);
  surface.addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length===1)start(t,'t'+t.identifier,t.force);else end(true);},listen);
  view.addEventListener('touchmove',e=>{const t=e.touches[0];if(e.touches.length===1)move(t,'t'+t.identifier);else end(true);},listen);
  view.addEventListener('touchend',e=>{if([...e.changedTouches].some(t=>'t'+t.identifier===contact?.key))end();},listen);
  view.addEventListener('touchcancel',()=>end(true),listen);
  view.addEventListener('blur',()=>end(true),listen);
  return ()=>{stop.abort();end(true);};
}
