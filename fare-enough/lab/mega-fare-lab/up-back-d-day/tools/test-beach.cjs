/* Beach and props tests. Prints numbers; each effect is also run with its cause removed. node tools/test-beach.cjs */
const{load}=require('./sim.cjs'),P=(n,...a)=>console.log(n.padEnd(34),...a);let bad=0;const ok=(c,m)=>{if(!c)bad++;console.log('   ',c?'ok  ':'FAIL',m)};
const D=load({query:'?seed=1'}),G=D.ground,F=G.field,T=D.THREE,f=(x,n=3)=>+x.toFixed(n);
const now=()=>(c=>(c.user+c.system)/1000)(process.cpuUsage()),beach=D.mods.find(m=>m.name==='beach'),props=D.mods.find(m=>m.name==='props');
const clear=()=>{D.reset();for(const b of [...D.bodies])D.removeBody(b);D.entities.length=0;D.crafts.length=0;D.people&&(D.people.length=0);for(const b of[...D.obstacles,...D.cargo])D.removeProp(b)};
/* 1 volume */
clear();{const cut=()=>{let c=0,r=0;for(let i=0;i<F.y.length;i++){const d=F.y[i]-F.base[i];d<0?c-=d:r+=d}return[c/16,r/16]};
 G.dig(3,2,1.2,-.5);G.dig(-6.1,4.03,.12,-.1);let[c,r]=cut();P('dig: cut / piled m3',f(c,4),f(r,4));ok(Math.abs(c-r)/c<.02,'balance within 2%: '+f(100*Math.abs(c-r)/c,4)+'%');
 for(let i=0;i<300;i++)G.press(10+i*.03,-3,.2,1.1e5);for(let i=0;i<600;i++)beach.step(D.DT);[c,r]=cut();P('after ruts and 10 s of slumping',f(c,4),f(r,4));ok(Math.abs(c-r)/c<.02,'still balanced: '+f(100*Math.abs(c-r)/c,4)+'%');
 const v=G.scoop(-15,-2,.8,.4);const before=G.volume();G.dump(-12,-2,1,v);P('scoop then dump m3',f(v,4),'net',f(G.volume()-before-v,5))}
/* 2 bearing */
clear();{const run=(z,wet,pack=.7,plate)=>{G.set(20,z,3,{wet,pack});const b=plate&&D.makeCargo('plate',{x:20,z,yaw:Math.PI/2});let s=0;const y0=G.sample(20,z).y;for(let i=0;i<40;i++)s=G.press(20,z,.22,1.1e5);const r=[f(s*100,1),f((y0-G.sample(20,z).y)*100,1)];if(b)D.removeProp(b);return r};
 const damp=run(-2,.42),dry=run(-6,.04),soaked=run(2,1);P('110 kPa wheel, sink cm / rut cm','damp',damp,'dry',dry,'soaked',soaked);ok(dry[0]>3*damp[0]&&soaked[0]>3*damp[0],'dry and soaked sink over 3x as deep');
 const s1=run(6,.04),s2=run(10,.42);P('wetness swapped between places','now dry',s1,'now damp',s2);ok(Math.abs(s1[0]-dry[0])<.2&&Math.abs(s2[0]-damp[0])<.2,'the result follows the wetness, not the place');
 const pl=run(-10,.04,.7,true),no=run(-10,.04,.7);P('dry sand with plate / without',pl,no);ok(pl[0]<.5&&no[0]>3,'plate carries it, sand alone does not');
 clear();G.set(0,-4,3,{wet:.42,pack:.3});const a=G.press(0,-4,.22,1.1e5);for(let i=0;i<150;i++)G.press(0,-4,.22,1.1e5);const b=G.press(0,-4,.22,1.1e5);P('damp loose: first pass / worn in cm',f(a*100,1),f(b*100,1));ok(b<a*.7,'a used damp lane becomes a road')}
/* 3 slump angle */
{const ang=w=>{clear();const s=D.sea.sample;D.sea.sample=(x,z,o={})=>(o.eta=-99,o.depth=0,o.u=o.w=0,o);const hold=()=>G.set(0,-6,5,{wet:w});hold();G.dump(0,-6,.9,.9);hold();const steep=()=>{let m=0;for(let x=-3;x<3;x+=.25){const a=G.sample(x+.125,-5.875).y,b=G.sample(x+.375,-5.875).y;m=Math.max(m,Math.abs(a-b)/.25)}return f(Math.atan(m)*57.3,1)};const a=steep();for(let i=0;i<900;i++){beach.step(D.DT);if(i%30==0)hold()}D.sea.sample=s;return[a,steep()]};
 const d=ang(.42),r=ang(.03),k=ang(1);P('steepest slope deg, at 0 s / 15 s','damp',d,'dry',r,'soaked',k);ok(d[1]>r[1]+8&&r[1]>k[1]+6&&r[1]<36,'damp stands, dry slides, soaked flows')}
/* 4 surf rubs out marks from the sea upward */
{clear();D.sea.setTide(-.1);G.dig(0,10,.5,-.25);G.dig(0,-8,.5,-.25);const d=z=>f(F.base[((z+30)*4|0)*384+192]-F.y[((z+30)*4|0)*384+192],3),a=[d(10),d(-8)];for(let i=0;i<60*60;i++){D.sea.level=-.1;D.step()}P('pit depth low / high on the beach',a,'-> after 60 s',[d(10),d(-8)]);ok(d(10)<a[0]*.6&&d(-8)>a[1]*.7,'only the one under water fades')}
/* 5 obstacles pushed by a heavy body */
{clear();const L=D.scatterObstacles();P('obstacles',D.obstacles.length,L.lanes.map(l=>l.kind+'@'+f(l.x,1)).join(' '));const N=D.obstacles.length;
 for(const l of L.lanes){const c=D.obstacles.filter(b=>Math.abs(b.pos.x-l.x)<l.half-.2).length;console.log('    lane',l.kind,'obstacles inside',c)}ok(L.lanes.filter(l=>!D.obstacles.some(b=>Math.abs(b.pos.x-l.x)<l.half-.3)).length>=3,'three of four lanes are clear, one hides a snag');
 clear();const A=[],k=['cross','stake','tyres','cross'];for(let i=0;i<20;i++)A.push(D.makeObstacle(k[i%4],{x:-1.5+(i%3)*1.5,z:8-i*.9,yaw:i}));D.advance(2);const awake0=A.filter(b=>!b.sleep).length,p0=A.map(b=>b.pos.clone());
 D.sea.setTide(-1.5);const M=D.addBody(new D.Body({name:'ram',mass:8000,size:{x:3,y:2,z:6},pos:{x:0,y:1.4,z:13},spheres:[-1,0,1].flatMap(x=>[-2,0,2].map(z=>({x,y:-.3,z,r:.8})))}));let top=0,vtop=0;
 for(let i=0;i<60*9;i++){D.sea.level=-1.5;if(M){M.vel.set(0,0,-2.5);M.ang.set(0,0,0);M.pos.y=G.sample(0,M.pos.z).y+.9;M.pos.x=0;M.quat.identity();M.sync()}if(M.pos.z<-11)break;D.step();for(const b of A){if(b.gone)continue;top=Math.max(top,b.pos.y-G.sample(b.pos.x,b.pos.z).y);vtop=Math.max(vtop,b.vel.length())}}
 D.removeBody(M);let t=0;for(;t<60*20&&A.some(b=>!b.gone&&!b.sleep);t++){D.sea.level=-1.5;D.step()}
 const left=A.filter(b=>!b.gone),mv=left.map(b=>b.pos.distanceTo(p0[A.indexOf(b)])),low=Math.min(...left.map(b=>b.pos.y-G.sample(b.pos.x,b.pos.z).y));P('awake before the ram',awake0,'crushed',20-left.length,'moved>0.3 m',mv.filter(d=>d>.3).length,'furthest m',f(Math.max(...mv),1));P('highest m',f(top,2),'fastest m/s',f(vtop,1),'lowest centre',f(low,2),'all asleep after s',f(t/60,1));
 ok(awake0===0&&top<3.5&&vtop<12&&low>-.25&&left.every(b=>b.sleep&&isFinite(b.pos.x)),'asleep, pushed, no launches, no sinking, asleep again');
 const all=[...D.obstacles,...D.cargo];P('kinds now',JSON.stringify(all.reduce((o,b)=>(o[b.prop]=(o[b.prop]||0)+1,o),{})))}
/* 6 crush keeps mass and makes a ramp */
{clear();const b=D.makeObstacle('cross',{x:0,z:-4}),y=G.sample(0,-4).y;ok(b.crush(5e3)===null&&!b.gone,'a light press does nothing');const p=b.crush(4e4);for(let i=0;i<200;i++)D.step();const m=p.reduce((a,c)=>a+c.mass,0);P('cross 640 kg crushed at 40 kN ->',p.map(c=>c.cargo+' '+c.mass).join(', '),'top now +',f(G.sample(p[0].pos.x,p[0].pos.z).y-y,2),'pack',G.sample(p[0].pos.x,p[0].pos.z).pack);ok(m===640&&p[0].laid,'mass kept, slab is drivable ground')}
{const r=[2,4].map(v=>{clear();const b=D.makeObstacle('cross',{x:0,z:-4,yaw:.3}),M=D.addBody(new D.Body({mass:8000,size:{x:3,y:2,z:6},pos:{x:0,y:1.1,z:2},spheres:[-1,0,1].flatMap(x=>[-2,0,2].map(z=>({x,y:-.3,z,r:.8})))}));for(let i=0;i<150;i++){M.vel.set(0,0,-v);M.ang.set(0,0,0);M.pos.y=1.1;M.sync();D.step()}return!!b.gone});P('8 t ram flattens a cross','at 2 m/s',r[0],'at 4 m/s',r[1]);ok(!r[0]&&r[1],'speed decides')}
/* 7 floating */
{clear();const r={};for(const k of['pail','crate','drum','plate','generator'])r[k]=D.makeCargo(k,{x:({pail:-8,crate:-4,drum:0,plate:4,generator:8})[k],y:.3,z:40});for(const b of[D.makeObstacle('tyres',{x:12,z:40})])r.tyres=b;D.advance(12);let o='';for(const k in r)o+=k+' '+f(D.sea.sample(r[k].pos.x,r[k].pos.z).eta-r[k].pos.y,2)+'  ';P('depth of centre under surface m',o);const fl=k=>D.sea.sample(r[k].pos.x,r[k].pos.z).eta-r[k].pos.y<.6;ok(fl('pail')&&fl('crate')&&fl('drum')&&fl('tyres')&&!fl('plate')&&!fl('generator'),'tyres, drum, crate, pail float; plate and generator sink')}
/* 8 cost */
{const cost=(m,k,n=600)=>{let t=0;for(let i=0;i<n;i++){D.tick++;const a=now();for(let s=0;s<(k==='sub'?4:1);s++)m[k]&&m[k](D.DT);t+=now()-a}return t/n};
 clear();D.scatterObstacles();for(let i=0;i<12;i++)D.makeCargo(['pail','crate','plate','drum'][i%4],{x:-30+i*5,z:-20});D.advance(3);const aw=[...D.obstacles,...D.cargo].filter(b=>!b.sleep).length;
 const pr=()=>cost(props,'step')+cost(props,'sub')+cost(props,'post');P('props ms/step, awake',aw,'of',D.obstacles.length+D.cargo.length,f(pr(),4));for(let i=0;i<3;i++)D.advance(.5);
 let g=0;const smp=D.sea.sample;D.sea.sample=(x,z,o={})=>{o.eta=Math.max(D.beachProfile(x,z),-.2);o.depth=o.eta-D.beachProfile(x,z);o.u=.5;o.w=.5;o.nx=o.nz=0;o.ny=1;return o};P('beach ms/step quiet (plain sea)',f(cost(beach,'step'),4));
 for(let i=0;i<500;i++)G.dig(Math.sin(i*7)*30,Math.cos(i*3)*14-2,.6,-.3);P('beach ms/step, 500 fresh pits',f(cost(beach,'step'),4));D.sea.sample=smp;P('beach ms/step with the real sea',f(cost(beach,'step'),4));
 const o={};let a=now();for(let i=0;i<1e6;i++)G.sample(i%90-45+.3,i%31-9.7,o);P('ground.sample, reused result',f((now()-a),0)+' ns');a=now();for(let i=0;i<1e5;i++)G.press(i%60-30+.1,-6+(i%7),.2,1e5);P('ground.press',f((now()-a)/100,2)+' us')}
/* 9 determinism */
{const go=()=>{clear();D.scatterObstacles();D.advance(6);G.dig(2,2,1,-.3);D.advance(2);let h=0;for(let i=0;i<F.y.length;i+=13)h=(h*31+Math.round(F.y[i]*1e6)+Math.round(F.wet[i]*1e6))|0;return h+' '+D.hash()};const a=go(),b=go();P('same seed twice',a,b);ok(a===b,'repeatable')}
console.log(bad?bad+' FAILED':'ALL PASSED');process.exit(bad?1:0);
