/* Atlas ground@1. The host registers this script at scent distance. Art and
   the edited surface load at pour. No renderer, input loop, audio context or cast is created. */
(()=>{
 const base=new URL('.',document.currentScript.src);
 const packet=name=>import(new URL('./packets/'+name+'.js',base).href).then(m=>m.default);
 let records;
 function readDistrict(){
   return records ||= Promise.all(['ytyp','ymap','ybn','ynd','ipl'].map(async role=>{
     const response=await fetch(new URL('./packets/walland.'+role,base).href);
     if(!response.ok)throw Error('Missing packet '+role);
     const body=await response.json();
     if(body.type!==role||body.version!==1)throw Error('Incompatible '+role+' data');
     return body;
   })).catch(e=>{records=null;throw e});
 }
 function release(root){
   const disposed=new Set();
   const free=obj=>{if(obj?.dispose&&!disposed.has(obj)){disposed.add(obj);obj.dispose()}};
   root.traverse(o=>{
     free(o.geometry);free(o.customDepthMaterial);free(o.customDistanceMaterial);free(o.skeleton);
     if(o.isInstancedMesh)free(o);
     for(const mat of [].concat(o.material||[])){
       for(const prop of Object.values(mat))if(prop?.isTexture)free(prop);
       free(mat);
     }
   });
   root.parent?.remove(root);root.clear();
 }
 async function create(T,options){
   const [yard,makeGorge,makeFauna,district,sound,makeDarkIsland,makeComedy,makeStigmergy,data]=await Promise.all([...['yard','gorge','fauna','district','audio','island','comedy','stigmergy'].map(packet),readDistrict()]);
   const {rect,H}=options,say=options.say||(()=>{}),coarse=options.coarse||H;
   if(!rect||rect[2]-rect[0]<320||rect[3]-rect[1]<410)throw Error('Walland requires a 320 × 410 m rectangle of dry ground.');
   const ox=(rect[0]+rect[2])/2,oz=(rect[1]+rect[3])/2+75,dy=coarse(ox,oz-75)-3.05;
   const root=new T.Group(),site=new T.Group(),detail=new T.Group();
   root.name='Walland';root.add(site);site.position.set(ox,dy,oz);site.add(detail);detail.name='Little River • 120 m';
   let store,audio;try{store=window.localStorage}catch{}
   try{
    const soil=yard(T,site,ox,oz,dy,coarse,store),G=soil.ground;
    const place=(x,z,h=0)=>({x:x+ox,z:z+oz,y:G(x,z)+dy+h});
    const {landmarks,lamps,blockers,nodes,route,radius,bounds}=district(T,detail,G,place,data);
    audio=sound(options.audio||options.host?.audio,bounds);
    const events={},targets={},origin=new T.Vector3(ox,dy,oz);
    const runner={x:4,z:-32,v:0,yaw:0};
    const soundKeys={wood:'blade',crack:'clay',splash:'water',impact:'metal',chain:'metal'};
    const api={scene:detail,ground:G,events,targets,waterY:3.05,camera:{position:new T.Vector3()},
      runner,rigs:[runner],sound:(id,p)=>audio.emit(soundKeys[id]||id,p.x,p.z)};
    const build=f=>{const a=f(T,api);Object.assign(targets,a.targets);return a};
    const hollow=build(makeGorge),island=build(makeDarkIsland),company=build(makeComedy),
      fauna=build(makeFauna),insects=makeStigmergy(T,api);
    root.userData.walland={nodes,route,origin};
    // Above 120 m only the host terrain and backwater remain.
    const pond=new T.PlaneGeometry(22,16,18,16);pond.rotateX(-Math.PI/2);
    const pos=pond.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x/11,z/8);
      pos.setY(i,-2*Math.max(0,r-.9)+.021*Math.sin(x*2+z));
    }
    pond.computeVertexNormals();
    const macro=new T.Mesh(pond,new T.MeshPhongMaterial({color:0x385956,shininess:60}));
    macro.position.set(35,3.05,-42);site.add(macro);
    // Keep real walkable surfaces aligned with the two halves of the deck.
    const access=new T.Group();detail.add(access);
    const stairMaterial=new T.MeshStandardMaterial({color:0x624729,roughness:.84});
    const boards=new T.InstancedMesh(new T.BoxGeometry(.362,.135,1.54),stairMaterial,32);
    boards.receiveShadow=boards.castShadow=true;access.add(boards);
    const ends=[G(-28.76,-64),G(-3.24,-64)];
    const stairY=(side,i)=>ends[side]+(island.floor(side?-9:-23)-ends[side])*(16-i)/16;
    function stairs(){
      const m=new T.Matrix4();
      for(let side=0;side<2;side++)for(let i=0;i<16;i++){
        const x=-16+(2*side-1)*(7+(i+.5)*.36);
        boards.setMatrixAt(side*16+i,m.makeTranslation(x,stairY(side,i)-.0675,-64));
      }
      boards.instanceMatrix.needsUpdate=true;
      boards.frustumCulled=false;
    }
    stairs();
    const heights={rect:soil.rect,at(x,z){
      const X=x-ox,Z=z-oz,a=Math.abs(X+16);
      if(Math.abs(Z+64)<.779){
        if(a<=7)return dy+island.floor(X);
        if(a<12.76)return dy+stairY(+(X>-16),Math.floor((a-7)/.36));
      }
      if(Math.abs(X+18.5)<3.66&&Math.abs(Z-48)<1.524)return dy+G(-18.5,48)+.34;
      if(Math.hypot(X+16,Z+67.5)<1.12)return dy+events.islandY;
      return soil.at(x,z);
    }};
    let closed=false,phase=0,balance=0,stage='ordinary',near=false;
    const offer=(mark,label,run,when=()=>true)=>({...mark,r:4.7,label,run:()=>{if(!closed)run()},when:()=>!closed&&when()});
    const verbs=[
      offer(landmarks.salvage,()=>soil.hasRuts()?'Level the wheel ruts':'Cut wheel ruts',()=>{audio.emit('gravel',0,-32);say(soil.grade()?'Two tracks run twelve centimetres deep.':'The lane is level again.')}),
      offer(landmarks.gate,()=>'Release the ducks',()=>{events.release=true;audio.emit('water',31,-36)},()=>!events.penOpen&&!events.release),
      offer(landmarks.garage,()=>'Pull the tab',()=>{events.fizz=true;audio.emit('tab',18,8)},()=>!events.fizz),
      offer(landmarks.den,()=>'Pick the banjo',()=>audio.emit('banjo',-13,44)),
      offer(landmarks.crest,()=>'Play the dulcimer',()=>audio.emit('dulcimer',12,-210)),
      offer(landmarks.riffle,()=>'Tune the creek radio',()=>{audio.emit('banjo',16.5,-15);events.tuned=phase}),
      offer(landmarks.porch,()=>'Listen from the porch',()=>say(stage==='low'?'The intake is dry.':events.flood?'The riffle is rising.':'You can hear the birds below the bend.')),
      offer(place(-23,-64),()=>'Inspect the footbridge',()=>say(events.bridgeBroken?'The span gave way under the timber.':'The oak planks sag over the chute.')),
      offer(landmarks.still,()=>'Inspect the still',()=>{audio.emit('keg',35.8,-108);say(events.blast?'The copper cap is missing.':events.flumeBroken?'The cooling tub is running hot.':'Follow the water from the flume to the cooling tub.')}),
      offer(landmarks.flume,()=>'Dislodge the flume',()=>{events.cut=true;audio.emit('clay',41,-126)},()=>!events.flumeBroken),
      offer(landmarks.pond,()=>'Open the spillway',()=>{stage='high';audio.emit('water',35,-42)},()=>stage!=='high'),
      offer(landmarks.ledge,()=>'Pry loose the slate',()=>{events.strike=events.pry=true;audio.emit('metal',38,-142)},()=>!events.pry),
      offer(landmarks.pond,()=>'Close the spillway',()=>{stage='ordinary';audio.emit('water',35,-42)},()=>stage==='high')
    ];
    function update(dt,t,player){
      if(closed)return;
      const pos=api.camera.position;
      if(player)pos.set(player.x-ox,(player.y??G(player.x-ox,player.z-oz)+dy)-dy,player.z-oz);
      near=!!player&&Object.values(landmarks).some(m=>Math.hypot(m.x-player.x,m.z-player.z)<radius);
      const weather=options.host?.stormPour;
      const pour=stage==='high'||!!(typeof weather==='function'?weather.call(options.host):weather);
      audio.update(dt,t,pos,near,pour);
      detail.visible=near;macro.visible=!near;
      if(!near)return;
      // The host alone moves time. A suspended tab cannot inject a large physics step.
      balance+=Math.max(0,Math.min(.25,dt||0));events.flood=pour;events.barrel=pour;
      while(balance>=1/30-1e-8){
        balance-=1/30;phase++;
        const time=phase/30;
        const pulse=Math.pow(.5+.5*Math.cos(2*Math.PI*(time-4.1)*123.05/60),5);
        events.sub=(phase-(events.tuned??-500)<120?.98:.36)*pulse;
        events.mid=.52+.43*Math.sin(time*4.32);
        for(let k=7;k>=0;k--){
          const u=time-k/240;
          hollow.step(1/240,u);island.step(1/240,u);company.step(1/240,u);
        }
        fauna.step(1/30,time);insects.step(1/30,time);
        if(events.blast&&!events.rang){events.rang=true;audio.emit('metal',34,-108)}
      }
      stairs();landmarks.sinks.y=heights.at(landmarks.sinks.x,landmarks.sinks.z);
    }
    update(0,0,null);
    return {root,landmarks,lamps,verbs,heights,blockers,nodes,route,audio,farRect:soil.rect,floraHole:soil.rect,update,
      state(){return {near,stage,time:phase/30,rolling:events.rolling,escaped:events.escaped,pressure:events.pressure,flumeBroken:events.flumeBroken,
        bridgeBroken:events.bridgeBroken,blast:events.blast,fizz:events.fizz,penOpen:events.penOpen,order:insects.R}},
      setState(v){if(closed||!v)return;if(['low','ordinary','high'].includes(v.stage))stage=v.stage;
        if(v.release)events.release=true;if(v.cut)events.cut=true;if(v.fizz)events.fizz=true;if(v.pry)events.pry=events.strike=true},
      dispose(){if(closed)return;closed=true;audio.dispose();release(root)}
    };
   }catch(err){audio?.dispose();release(root);throw err}
 }
 window.RockyTopLeonidas={create};
})();
