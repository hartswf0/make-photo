/* Does preparation matter? The same crew and cargo land in every case. Only what is done to the beach differs.
   none: Croc is parked for the whole low tide. clear: Croc clears for PREP seconds. Then the horn, with autopilots.
   node tools/bots.cjs [seeds] [prepSeconds] [firstSeed] */
const {load}=require('./sim.cjs');const seeds=+process.argv[2]||2,PREP=+process.argv[3]||110,s0=+process.argv[4]||1;
for(let s=s0;s<s0+seeds;s++)for(const how of['none','clear']){const D=load({query:'?seed='+s,init:false});D.game.auto=true;D.init();const G=D.game;
 const auto=()=>{const c=D.active;if(c?.kind==='craft'){c.order={x:c.site};D.active=null}};
 G.begin();G.launch();auto();while(G.prepT<PREP){D.step();for(const b of D.beasts)if(how==='none'&&b.pos.z<-22&&!b.wait){b.wait=true}else if(how==='none'&&b.type==='croc'&&!b.order&&!b.wait)b.order={x:-18,z:-26}}
 const crushed=G.crushed,obs=D.obstacles.filter(b=>!b.gone).length;for(const b of D.beasts)if(how==='none')b.wait=true;
 G.horn();G.launch();G.launch();auto();let first=null;let rips=0;D.events.listen('holed',()=>rips++);while(G.phase!=='end'){D.step();if(D.active?.kind==='craft')auto()}
 console.log('seed',s,how.padEnd(6),G.result.won?'WON ':'lost',String(G.result.time).padStart(3)+' s',G.result.got.map(g=>g.id+' '+g.have+'/'+g.need).join(' '),'| obstacles left at horn',obs,'crushed in prep',crushed,'holed',rips,'sunk',G.result.sunk)}
