/* Atlas ground@1. The host registers this script at scent distance. Art and
   the edited surface load at pour. No renderer, input loop, audio or cast is created. */
(()=>{
 const base=new URL('.',document.currentScript.src);
 const packet=name=>import(new URL('./packets/'+name+'.js',base).href).then(m=>m.default);
 function release(root){
   const disposed=new Set();
   const free=obj=>{if(obj?.dispose&&!disposed.has(obj)){disposed.add(obj);obj.dispose()}};
   root.traverse(o=>{
     free(o.geometry);
     if(o.isInstancedMesh)free(o);
     for(const mat of [].concat(o.material||[])){
       for(const prop of Object.values(mat))if(prop?.isTexture)free(prop);
       free(mat);
     }
   });
   root.parent?.remove(root);root.clear();
 }
 async function create(T,options){
   const [yard,makeGorge,makeFauna]=await Promise.all(['yard','gorge','fauna'].map(packet));
   const {rect,H}=options,say=options.say||(()=>{}),coarse=options.coarse||H;
   if(!rect||rect[2]-rect[0]<320||rect[3]-rect[1]<320)throw Error('Walland requires a 320 m square of dry ground.');
   const ox=(rect[0]+rect[2])/2,oz=(rect[1]+rect[3])/2+30,dy=coarse(ox,oz-30)-3.05;
   const root=new T.Group(),site=new T.Group(),detail=new T.Group();
   root.name='Walland';root.add(site);site.position.set(ox,dy,oz);site.add(detail);detail.name='Little River • 120 m';
   let store;try{store=window.localStorage}catch{}
   try{
    const soil=yard(T,site,ox,oz,dy,coarse,store),G=soil.ground;
    const api={scene:detail,ground:G,camera:{position:new T.Vector3()}};
    const gorge=makeGorge(T,api),fauna=makeFauna(T,api);
    const place=(x,z,h=0)=>({x:x+ox,z:z+oz,y:G(x,z)+dy+h});
    const landmarks={porch:place(20,0),pond:place(35,-42),salvage:place(0,-32),sinks:place(-10,-88),still:place(34,-108)};
    const lamps=[{...place(22,-.45,1.64),color:'#ffc787',r:10,i:1.9},{...place(34,-107.27,.62),color:'#ff822d',r:9,i:2.5}];
    const blockers=[[[33.18,-108.74],[34.82,-108.74],[34.82,-107.37],[33.18,-107.37]].map(([x,z])=>[x+ox,z+oz])];
    // Keep a low-poly water surface visible outside the animated patch.
    const macro=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshPhongMaterial({color:0x385956,shininess:60}));
    macro.scale.set(11,8,1);macro.rotation.x=-Math.PI/2;macro.position.set(35,3.05,-42);site.add(macro);
    let closed=false,flight=-1,phase=0,stage='ordinary';
    const heights={rect:soil.rect,at(x,z){
      const X=x-ox,Z=z-oz;
      if(Math.abs(Z+88)<.81&&Math.abs(X+10)<6)return dy+gorge.deck(X);
      if(Math.abs(Z+88)<.81&&Math.abs(X+10)<9.3)return dy+gorge.bridgeY-.18*Math.floor((Math.abs(X+10)-6)/.296);
      if(Math.abs(Z)<1.53&&Math.abs(X-20)<3.66)return dy+gorge.porchY;
      if(Math.abs(X-20)<1.13&&Z<-1.53&&Z>-2.674)return dy+gorge.porchY-.11-.18*Math.floor((-Z-1.53)/.286);
      return soil.at(x,z);
    }};
    const offer=(mark,label,run,when=()=>true)=>({...mark,r:4.7,label,run:()=>{if(!closed)run()},when:()=>!closed&&when()});
    const verbs=[
      offer(landmarks.salvage,()=>soil.hasRuts()?'Level the wheel ruts':'Cut wheel ruts',()=>say?.(soil.grade()?'Two tracks run twelve centimetres deep.':'The lane is level again.')),
      offer(place(31,-36),()=>'Release the ducks',()=>{flight=0},()=>flight<0),
      offer(landmarks.porch,()=>'Listen from the porch',()=>say?.(stage==='low'?'The intake is dry.':stage==='high'?'The riffle is rising.':'You can hear the waterwheel below the bend.')),
      offer(place(-16,-88),()=>'Inspect the footbridge',()=>say?.('The oak planks dip half a metre at midspan.')),
      offer(place(34,-106),()=>'Inspect the still',()=>say?.('Follow the water from the flume to the cooling tub.'))
    ];
    function update(dt,t,player){
      if(closed)return;
      const pos=api.camera.position;
      if(player)pos.set(player.x-ox,player.y-dy,player.z-oz);
      const near=!!player&&Object.values(landmarks).some(m=>Math.hypot(m.x-player.x,m.z-player.z)<120);
      detail.visible=near;macro.visible=!near||Math.hypot(pos.x-35,pos.z+42)>=77;
      if(!near)return;
      phase=(phase+Math.max(0,dt))%64;
      if(flight>=0)flight=Math.min(33,flight+Math.max(0,dt));
      const sample={t:6+phase,sub:0,mid:0,beat:0,hi:0};
      gorge.update(sample);
      if(flight>=0){gorge.gate.rotation.y=-1.79*Math.min(1,flight/.75);sample.t=141+flight}
      fauna.step(sample);
    }
    update(0,0,null);
    return {root,landmarks,lamps,verbs,heights,blockers,farRect:soil.rect,floraHole:soil.rect,update,
      setState(v){stage=v.stage||stage},
      dispose(){if(closed)return;closed=true;release(root)}
    };
   }catch(err){release(root);throw err}
 }
 window.RockyTopCan={create};
})();
