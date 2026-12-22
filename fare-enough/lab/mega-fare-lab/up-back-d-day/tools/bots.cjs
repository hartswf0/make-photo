/* Plays whole five-minute landings in Node. Player craft use the autopilot; strategies differ in loads and landing sites.
   node tools/bots.cjs [seeds] [strategy] */
const {load}=require('./sim.cjs');const seeds=+process.argv[2]||2,only=process.argv[3];
const S={steady:{},light:{0:['hands','hands','crates','plates'],1:['croc','generator','hands','crates','hands'],2:['griddle','crates','crates']},heavy:{0:['duck','hands','plates'],1:['croc','tusk','generator','hands'],2:['griddle','hands','crates']}};
for(const [name,plan] of Object.entries(S)){if(only&&only!==name)continue;for(let s=1;s<=seeds;s++){
 const D=load({query:'?seed='+s,init:false});D.game.auto=true;D.init();const G=D.game,t0=process.hrtime.bigint();let worst=0,log=[];
 D.events.listen('*',(e,t)=>{if(['sunk','capsize','landed','steal','snap','crush'].includes(t))log.push(Math.round(G.t)+' '+t+(e.name||''))});
 G.begin();let n=0;while(G.phase!=='end'&&n<60*420){if(G.phase==='load'&&(G.wave===0||G.loadT>8)){if(plan[G.wave])G.lead.load=plan[G.wave];const lx=G.WAVES[G.wave].lead.x;G.launch();const c=D.active;c.order={x:c.site};D.active=null}
  const a=process.hrtime.bigint();D.step();worst=Math.max(worst,Number(process.hrtime.bigint()-a)/1e6);n++;
  for(const b of D.bodies)if(!Number.isFinite(b.pos.x+b.pos.y+b.pos.z)){console.log('NaN',b.name,b.kind,G.t);process.exit(1)}}
 const ms=Number(process.hrtime.bigint()-t0)/1e6/n;console.log(name,'seed',s,G.result?.won?'WON':'lost',G.result?.why,JSON.stringify(G.result?.got.map(g=>g.id+' '+g.have+'/'+g.need)),'sunk',G.result?.sunk,'crushed',G.result?.crushed,'ms/step',ms.toFixed(2),'worst',worst.toFixed(1),'hash',D.hash(),'\n   ',log.slice(0,14).join(' | '))}}
