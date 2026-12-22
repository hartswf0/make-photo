/* Is the contact that matters on screen and not under a tag? node tools/test-camera.cjs [root] . 20 seeded run-ins at 390x480 and 6 at two other shapes, ramp drop, walk off.
   Control: the same runs with the camera frozen at the start must score much worse. */
const root=process.argv[2]||__dirname+'/..',{load}=require(root+'/tools/sim.cjs');
const run=(seed,frozen,W,H)=>{const D=load({query:'?seed='+seed}),r=D.makeRng(seed*7919);D.game.auto=true;
 D.camera=new D.THREE.PerspectiveCamera(26,W/H,.5,600);D.helm.view={w:W,h:H};D.reset();D.game.auto=true;for(const e of [...D.entities])if(e.kind==='craft')e.pos.z+=0;
 const c=D.crafts[0]||D.makeCraft({size:'small',x:-14+28*r(),z:62,yaw:Math.PI});D.crafts.forEach(o=>{if(o!==c)o.auto=()=>{}});c.body.pos.x=-14+28*r();c.body.pos.z=60+10*r();
 const ps=[];for(let i=0;i<5;i++){const p=D.makePerson({name:'p'+i,look:'hand',x:0,y:0,z:0});c.place?.(p,-.8+.4*i,3-i);if(!c.place){p.pos.x=c.body.pos.x-.8+.4*i;p.pos.z=c.body.pos.z-3+i;p.pos.y=.5}ps.push(p)}
 D.select(c);let n=0,seen=0,cov=0,cuts=new Set(),level=1,phase=0,t=0,hold=0;const wob=r()*6;
 for(let i=0;i<60*70;i++){t+=1/60;if(phase===0){D.ctl.throttle=1;D.ctl.steer=.25*Math.sin(t*.5+wob);if(c.aground&&c.pos.z<30||t>45){phase=1;hold=0}}
  else if(phase===1){hold+=1/60;D.ctl.throttle=.3;D.ctl.steer=0;if(hold>1&&!c.rampGoal){D.press('a',true);D.press('a',false)}if(hold>5){phase=2;hold=0;D.select(ps[0])}}
  else{hold+=1/60;D.ctl.throttle=1;D.ctl.steer=0;if(hold>14)break}
  D.step();if(i%2)continue;if(!frozen||i<4)D.cam&&D.mods.find(m=>m.name==='camera').frame(1/30);else D.cam.findContact(D.active);
  cuts.add(D.cam.mode);const a=D.cam.contact,q=D.cam.project(a.x,a.y,a.z,{});n++;const e=D.camera.matrixWorld.elements;level=Math.min(level,1-Math.abs(e[1]));
  if(q&&q.x>8&&q.x<W-8&&q.y>8&&q.y<H-8){seen++;if(D.cam.layoutTags().some(t=>q.x>t.x-17&&q.x<t.x-17+t.w&&Math.abs(q.y-t.y)<17))cov++}}
 return{n,seen,cov,cuts:[...cuts],level,z:c.pos.z}};
let bad=0;for(const[W,H]of[[390,480],[360,326],[456,390]]){const S={n:0,seen:0,cov:0},F={n:0,seen:0};let lv=1;const cuts={};const N=W===390?20:6;for(let s=1;s<=N;s++){const a=run(s,false,W,H);S.n+=a.n;S.seen+=a.seen;S.cov+=a.cov;lv=Math.min(lv,a.level);for(const c of a.cuts)cuts[c]=(cuts[c]||0)+1;if(s<=3){const f=run(s,true,W,H);F.n+=f.n;F.seen+=f.seen}}
 const good=(S.seen-S.cov)/S.n;if(good<.95||lv<.9999)bad++;console.log(`${W}x${H} (${N} seeds): contact visible and uncovered ${(100*good).toFixed(1)}% (covered by a tag ${(100*S.cov/S.n).toFixed(1)}%), frozen camera ${(100*F.seen/F.n).toFixed(1)}%, level ${lv.toFixed(5)}, runs that used each camera ${JSON.stringify(cuts)}`)}
process.exit(bad?1:0);
