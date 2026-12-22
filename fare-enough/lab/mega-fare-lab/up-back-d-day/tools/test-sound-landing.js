/* Scripted landing for test-sound.py: real physics where it exists, scripted events where a module is still a stub. 20 s. */
window.landing=()=>{D.reset();const track=window.track=[];const list=window.landlog=[],raw=D.events.emit;let T=0;const real={};
 D.events.listen('*',(e,t)=>{real[t]=(real[t]||0)+1;if(!/hit|foot|breaker|splash/.test(t))list.push([+T.toFixed(2),t+(e.what?':'+e.what:'')])});
 D.advance(4);const c=D.crafts[0]||D.makeCraft({x:0,z:46});const b=c.body;b.pos.z=34;b.pos.y=D.sea.level+.5;c.cut=false;D.select(c);const say=(t,o)=>D.events.emit(t,{pos:{x:b.pos.x,y:0,z:b.pos.z},scripted:true,...o});
 const log0=n=>list.push([+T.toFixed(2),n+' (scripted)']);let ph=0,t0=0,step=0,beast=null;D.beasts=D.beasts||[];
 return render(20,(t,i)=>{T=t;D.look1(b.pos.x,b.pos.z-2,20);const at=s=>t>=s&&t-1/60<s,v=Math.hypot(b.vel.x,b.vel.z);
  D.ctl.throttle=ph?(t<t0+2&&ph<3?.3:0):1;if(!('rpm'in c)||c._s){c._s=1;c.rpm=ph?.1:.85;c.load=ph?0:.75}
  if(!ph&&(c.aground&&t>3||t>8)){ph=1;t0=t;if(!c.aground)say('aground',{speed:Math.max(1,v),mass:8200});}
  if(ph===1&&t>t0+1.4){ph=2;t0=t;D.press('a',true)}
  if(ph===2&&!real.ramp&&t>t0+.1)say('ramp',{what:'release'});
  if(ph===2&&!real.rampdone&&(c.ramp>.93||t>t0+3)){real.rampdone=1;if(!list.some(l=>/land|slap/.test(l[1])))say('ramp',{what:'land'});ph=3;t0=t;if(!D.beasts.length)D.beasts=[beast={kind:'beast',size:'tusk',id:9,pos:{x:b.pos.x,y:0,z:b.pos.z-1},rpm:.3,load:.3,slip:0,fake:1}]}
  if(ph===3&&beast){const q=t-t0;beast.rpm=Math.min(1,.3+q*.25);beast.load=q>1&&q<4?1:.4;beast.slip=q>1.5&&q<3.5?.8:0;beast.pos.z-=q<1?0:.02;if(i%7===0&&q<4&&!real.foot)D.events.emit('foot',{pos:{x:b.pos.x+(i%5)-2,y:0,z:b.pos.z-4},wet:q>2?1:.3,hard:q<1?1:0,load:850})}
  if(i%30===0)track.push([+t.toFixed(1),+b.pos.z.toFixed(1),+v.toFixed(1),+(c.rpm||0).toFixed(2),+(c.load||0).toFixed(2),+c.ramp.toFixed(2),!!c.aground,D.active===c,+g.state.inside.toFixed(2)]);if(at(17.2))say('bray');if(at(18.6))say('bark')})};
