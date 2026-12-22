const {load}=require('./sim.cjs');const D=load({query:'?seed='+(process.argv[2]||1),init:false});const G=D.game;G.auto=true;D.init();const end=+process.argv[3]||300,every=+process.argv[4]||10;
// module timing
const cost={};for(const m of D.mods)for(const k of['step','sub','post'])if(m[k]){const f=m[k].bind(m);m[k]=(...a)=>{const t=process.hrtime.bigint();f(...a);cost[m.name+'.'+k]=(cost[m.name+'.'+k]||0)+Number(process.hrtime.bigint()-t)/1e6}}
let ent=0;for(const p of [1]){}
G.begin();let next=0;const f=x=>x.toFixed(0);
while(G.phase!=='end'&&G.t<end){if(G.phase==='load'&&(G.wave===0||G.loadT>5)){const lx=G.WAVES[G.wave].lead.x;G.launch();D.active.order={x:D.active.site};D.active=null}D.step();
 if(G.t>=next){next+=every;console.log('t',f(G.t),'w',G.wave,'|',D.crafts.map(c=>`${c.size[0]}${f(c.pos.x)},${f(c.pos.z)} ${c.phase||''} r${c.ramp.toFixed(1)}${c.aground?'A':''}${c.sunk?'SUNK':''} f${c.flood.toFixed(1)} n${c.aboard().length}`).join(' ; '),'| P',D.people.map(p=>`${p.look}:${f(p.pos.x)},${f(p.pos.z)} ${p.state}${p.task?'/'+p.task.type:''}${p.carry?'*':''}`).join(' '),'| B',D.beasts.map(b=>`${b.name}:${f(b.pos.x)},${f(b.pos.z)}${b.stuck?'STUCK':''}${b.drowned?'DROWN':''}${b.toppled?'TOP':''}`).join(' '),'| C',D.cargo.filter(b=>!b.gone).map(b=>`${b.cargo}:${f(b.pos.x)},${f(b.pos.z)}`).join(' '))}}
console.log(Object.entries(cost).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+(v/D.tick).toFixed(2)).join('  '));
