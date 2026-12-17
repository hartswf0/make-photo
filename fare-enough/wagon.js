import {makeLabVehicle,ids} from './lab-models.js'
import {cars,fleet} from './fleet.js'
import {combine} from './batch.js'
import {damp,clamp} from './encounter.js'
import {bank} from './sound/bank.js'
const T=window.THREE
const paint=(color,roughness=.64)=>new T.MeshStandardMaterial({color,roughness})
const solid=(color)=>new T.MeshBasicMaterial({color})
const unit=new T.BoxGeometry()
function box(p,m,x,y,z,a,b,c){
 const o=new T.Mesh(unit,m);o.scale.set(a,b,c);o.position.set(x,y,z);o.receiveShadow=true;p.add(o);return o
}
function weave(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d')
 ctx.fillStyle='#15292a';ctx.fillRect(0,0,256,256)
 for(let i=0;i<32;i++)for(let j=0;j<32;j++){
  const d=Math.abs(i%16-8)+Math.abs(j%16-8)
  if(Math.abs(d-8)>2&&d>3&&d<13)continue
  ctx.fillStyle=['#f4bf55','#bf4d20','#d8be81','#746446'][d%4]
  ctx.fillRect(i*8,j*8,7,7)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1)
 return new T.MeshStandardMaterial({map:t})
}
function perform(ch,s,t,driver,parked){
 const a=s.rider,voice=s.voice,active=!parked&&voice&&voice.driver===driver
 const f=active?bank[voice.key]:null,i=active?Math.floor((s.t-voice.start)*30):0
 const amp=f?Number(f[5]?.[i]||0)/8:0,hiss=f?Number(f[6]?.[i]||0):0
 const hit=s.shock>1.16||a.lean>.18,express=hit?'surprised_awe':a.insists?'determined_focus':
  a.fear>.36?'concerned_pleading':a.attention==='lens'||voice?.id==='joke'||voice?.id==='tune'?'happy_joy':
  a.attention==='animal'?'relief_sigh':active?'speaking_animated':'neutral'
 if(ch.expressionTag!==express){ch.expressionTag=express;ch.setEmotion(express,express==='neutral'?.12:hit?1:.64)}
 const phon=amp<.1?'MM':hiss>6?'FF':amp>.72?'AA':hiss>3?'EE':i%19<6?'OH':'IH'
 const token=active?phon+Math.round(amp*8):'off'
 if(ch.mouthTag!==token){ch.mouthTag=token;ch.setViseme(active?phon:'SIL',active?clamp(amp+.1,0,.95):0)}
 ch.state.voiceJaw=amp*.7
 return amp
}
export function makeWagon(scene,world,sim){
 const {s}=sim,car=window.DWVehicles.wagon(T),body=car.chassis,root=car.group
 car.inner.rotation.y=0;scene.add(root)
 const tan=paint(0xa16440),wood=paint(0x563425),trim=paint(0x232626),velvet=paint(0x174447),piping=paint(0xe6b175)
 const textile=weave(),light=solid(0xffcc58),lamp=solid(0xfb693f)
 const roof=body.children.filter(o=>o.isGroup&&o.position.y>2.25&&o.children.length===9)
 // The stock exterior's dark greenhouse is a filled loft. Open it up and fit the camera car.
 const underbody=body.children[0]
 underbody.userData.live=true
 body.children[2].visible=false
 const glass=[]
 body.traverse(o=>{
  if(!o.isMesh)return
  if(o.material.color?.getHex()===0x8e9597)o.material.color.set(s.zone==='yard'?0xe9b733:0xe9a42a)
  if(o.material.transparent){glass.push(o);o.material.opacity=.135;o.material.depthWrite=false}
  else o.castShadow=o.receiveShadow=true
 })
 for(let i=0;i<roof.length;i++){roof[i].visible=i%2===0;roof[i].scale.setScalar(1.38);roof[i].position.z=.31}
 const frontSeats=new T.Group();body.add(frontSeats)
 const jars=roof.filter((_,i)=>i%2===0)
 box(body,trim,0,2.085,.58,1.86,.12,3.29)
 box(body,wood,0,.829,1.375,1.78,.23,1.45)
 box(body,velvet,0,.977,1.25,1.70,.119,1.23)
 box(body,trim,0,.469,.22,1.76,.075,3.7)
 for(let sign of [-1,1]){
  box(body,trim,sign*.86,1.945,.59,.065,.116,2.98)
  for(let z of [.04,1.8])box(body,trim,sign*.835,1.64,z,.06,.66,.075)
  box(body,wood,sign*.844,1.26,.64,.082,.22,3.13)
  box(body,piping,sign*.793,1.35,.64,.012,.017,3.1)
  box(body,velvet,sign*.412,1.39,1.24,.789,.51,.156).rotation.x=-.09
  box(body,velvet,sign*.412,1.67,1.29,.385,.269,.14)
  for(let n=0;n<8;n++)box(body,trim,sign*.412+(n-3.5)*.092,1.4,1.155,.006,.39,.012).rotation.x=-.09
  box(frontSeats,trim,sign*.417,1.217,.063,.61,.53,.15).rotation.x=-.1
  box(frontSeats,tan,sign*.417,1.543,.12,.36,.249,.137)
  box(frontSeats,textile,sign*.417,1.535,.048,.36,.105,.008)
  box(body,textile,sign*.412,1.672,1.216,.387,.18,.012)
 }
 box(body,trim,0,1.955,2.01,1.82,.17,.08)
 box(body,textile,0,1.935,1.958,1.78,.104,.028)
 const dash=box(body,trim,0,1.34,-.896,1.49,.12,.264)
 box(body,wood,0,1.331,-.752,1.47,.091,.04)
 const wheel=new T.Mesh(new T.TorusGeometry(.176,.018,10,32),trim)
 wheel.position.set(-.406,1.448,-.6);wheel.rotation.x=-.33;body.add(wheel)
 box(wheel,trim,0,0,0,.334,.039,.03)
 box(body,trim,.079,1.459,-.838,.31,.122,.13)
 for(let j=0;j<16;j++)box(body,light,-.05+j*.016,1.48,-.77,.009,.032,.008)
 // Instrument binnacle. The gauge, theatre lights and wheel are part of the
 // car itself, so they move and record with the same suspension as the cabin.
 const readout=document.createElement('canvas');readout.width=640;readout.height=172
 const ink=readout.getContext('2d'),display=new T.CanvasTexture(readout)
 display.colorSpace=T.SRGBColorSpace
 const dials=new T.Mesh(new T.PlaneGeometry(.51,.14),new T.MeshBasicMaterial({map:display}))
 dials.position.set(-.386,1.47,-.752);dials.rotation.x=-.19;body.add(dials)
 box(body,trim,-.386,1.47,-.838,.56,.176,.126)
 const badgeColor=paint(0xfab530)
 box(body,badgeColor,0,1.383,-.737,1.52,.012,.018)
 box(wheel,trim,0,-.076,0,.044,.156,.022)
 box(wheel,badgeColor,0,0,.024,.076,.048,.018)
 // Knobs and slats surround the mechanical fare meter.
 for(let x of [-.045,.21]){
  const knob=new T.Mesh(new T.CylinderGeometry(.028,.028,.042,12),trim)
  knob.position.set(x,1.433,-.757);knob.rotation.x=Math.PI/2;body.add(knob)
 }
 for(let j=0;j<5;j++)box(body,trim,.49,1.301+.016*j,-.725,.217,.007,.008)
 let digits=''
 function instruments(c){
  const km=Math.round(Math.abs(c.v)*3.6),n=km+'/'+s.fare+'/'+s.vehicle+'/'+s.music+'/'+s.rider.state
  if(n===digits)return
  digits=n
  const accent=s.vehicle==='comet'?'#ff784d':s.vehicle==='line'?'#75ebff':'#ffbe35'
  badgeColor.color.set(accent)
  ink.fillStyle='#11171d';ink.fillRect(0,0,640,172)
  ink.fillStyle=accent;ink.font='bold 86px monospace';ink.textAlign='right';ink.fillText((c.v<-.2?'R':'')+km,235,107)
  ink.font='bold 24px monospace';ink.fillText('KM/H',231,137)
  ink.fillStyle='#8ef9bf';ink.textAlign='left'
  ink.font='bold 26px monospace';ink.fillText(cars[s.vehicle].name.toUpperCase()+'   '+cars[s.vehicle].no,369,43)
  ink.font='bold 43px monospace';ink.fillText(s.rider.state==='aboard'?'$'+s.fare+'.00':'FOR HIRE',369,100)
  ink.fillStyle=accent;ink.font='bold 21px monospace';ink.fillText(s.music?'FM   102.1':'TAPE    A',369,139)
  for(let n=0;n<16;n++){ink.fillStyle=km>=n*6?(n>11?'#ff5829':accent):'#374148';ink.fillRect(30+n*5,134-n*7,40-n*2,4)}
  display.needsUpdate=true
 }
 const brass=paint(0xd29535,.3)
 const charm=new T.Group();body.add(charm);charm.position.set(.126,2.032,-.76)
 box(charm,trim,0,-.117,0,.004,.233,.004)
 box(charm,brass,0,-.25,0,.062,.062,.015).rotation.z=.785
 box(charm,velvet,0,-.25,.01,.032,.032,.011).rotation.z=.785
 for(let i=0;i<6;i++)box(charm,i%2?tan:brass,(i-2.5)*.007,-.316,0,.005,.077,.005)
 // Lit checker roof box doubles as the taxi identifier from a distance.
 const badge=document.createElement('canvas');badge.width=384;badge.height=112
 const q=badge.getContext('2d');q.fillStyle='#ffc735';q.fillRect(0,0,384,112);q.fillStyle='#171612'
 for(let n=0;n<24;n++)q.fillRect(n*16,n%2?0:16,16,16)
 q.textAlign='center';q.font='bold 75px sans-serif';q.fillText('T A X I',192,99)
 const tx=new T.CanvasTexture(badge);tx.colorSpace=T.SRGBColorSpace
 box(body,trim,0,2.506,-.81,1.08,.343,.286)
 box(body,new T.MeshBasicMaterial({map:tx}),0,2.51,-.81,1,.303,.296)
 const brakes=[]
 for(const sign of [-1,1])brakes.push(box(body,lamp,sign*.749,.854,2.516,.2,.092,.017))
 // Contact shadow painted through a soft falloff onto the terrain.
 const shade=document.createElement('canvas');shade.width=shade.height=128;const a=shade.getContext('2d'),g=a.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,'#000e');g.addColorStop(.58,'#0009');g.addColorStop(1,'#0000');a.fillStyle=g;a.fillRect(0,0,128,128)
 const shadow=new T.Mesh(new T.PlaneGeometry(3.65,7.1),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shade),depthWrite:false,opacity:.93}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.047;root.add(shadow)
 wheel.userData.live=true;car.hoodMesh.userData.live=true;combine(body);for(const w of car.wheels)combine(w.spin)
 const driver=window.CAST_2086.make(T,'yared_krar',{coatHex:0x23545c,satchel:false,pose:'idle',beard:false,hair:'croppedCoily',shirtHex:0xe8bb6e})
 const city=s.zone==='city',people=new Map()
 const bodies={},lamps={},skins={}
 if(city)for(const id of fleet.slice(0,3)){
  skins[id]=world.skin(root,id);bodies[id]=skins[id].mesh;bodies[id].visible=false
  lamps[id]=world.prop(root,id==='checker'?'brake':'stop',0,0,0,+(id==='line'));lamps[id].visible=false
 }
 const hoodPaint=car.hoodMesh.material.clone()
 car.hoodMesh.material=hoodPaint
 let sedan,stopLight,selected
 function mount(){
  if(selected===s.vehicle)return
  if(sedan){sedan.visible=false;stopLight.visible=false}
  selected=s.vehicle
  if(city&&!bodies[selected]&&ids.includes(selected)){
   const v=world.labSkin(root,selected)
   bodies[selected]=v.root;lamps[selected]=v.lamps;v.root.userData.paint=v.color;skins[selected]=v
  }
  sedan=bodies[selected];stopLight=lamps[selected]
  if(city){
   hoodPaint.color.setHex(({checker:0xe9a42a,line:0x235fcd,comet:0xf2492e})[selected]??sedan.userData.paint)
   sedan.visible=true
  }
 }
 const sir=city?world.terrier(body):null
 const duos={a:{coatHex:0x4e67bf,hair:'cornrowBraids',shirtHex:0xffeeac},l:{coatHex:0xa74331,hair:'croppedCoily',shirtHex:0x267670,beard:true},h:{coatHex:0xec9d39,hair:'shashWrap',wrapHex:0xd55336},s:{hair:'croppedCoily',outer:'duster',hairHex:0x857777,coatHex:0x314250},r:{hair:'cornrowBraids',coatHex:0x147872}}
 let passenger,cast
 function character(){
  if(cast===s.r.p)return
  if(passenger)passenger.group.removeFromParent()
  cast=s.r.p
  if(!people.has(cast)){
   const ch=window.CAST_2086.make(T,s.r.cast,{pose:'idle',satchel:false,...duos[cast]})
   ch.label.sprite.visible=false
   ch.group.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
   people.set(cast,ch)
  }
  passenger=people.get(cast);body.add(passenger.group)
 }
 character()
 driver.place(-.407,-.247,Math.PI);driver.group.position.y=.442;body.add(driver.group)
 driver.label.sprite.visible=false
 driver.group.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
 const piano=keyboard(body)
 const key=new T.PointLight(0xffcb90,1.5,2.37,1.65),back=new T.PointLight(0x7debfb,1.28,1.72,1.5)
 root.add(key,back);key.position.set(.774,1.785,.243);back.position.set(-.45,1.85,1.084)
 // Relative inertia acts on the existing poses. Limit torso travel and settle after a stop.
 let lastSpeed=null,lastHeading=0,brace=0,sway=0,forwardRate=0,sideRate=0
 let gaze=0,nod=0,reach=0,tilt=0,driverLook=0,vent=0
 const tick=(dt,t,parked)=>{
  mount();character();sedan?.userData.roll?.(dt,s.cab)
  const c=s.cab,a=s.rider,y=world.Y(c.x,c.z),fX=Math.sin(c.h),fZ=-Math.cos(c.h)
  if(lastSpeed!==null && dt>0 && dt<.14 && !parked){
   forwardRate+=Math.max(-4,Math.min(6,(lastSpeed-c.v)*.68))
   sideRate+=Math.max(-3,Math.min(3,Math.sin(c.h-lastHeading)*c.v*.54))
   const n=Math.ceil(dt*120),step=dt/n
   for(let k=0;k<n;k++){
    forwardRate-=(brace*97+forwardRate*12)*step
    sideRate-=(sway*94+sideRate*13)*step
    brace=Math.max(-.09,Math.min(.27,brace+forwardRate*step))
    sway=Math.max(-.19,Math.min(.19,sway+sideRate*step))
   }
  }else if(parked||dt>=.14) brace=sway=forwardRate=sideRate=0
  lastSpeed=c.v;lastHeading=c.h
  const h=(dx,dz)=>world.Y(c.x+dx*Math.cos(c.h)+dz*fX,c.z+dx*Math.sin(c.h)+dz*fZ)
  const hill=Math.atan2(h(0,1.62)-h(0,-1.62),3.24),camber=Math.atan2(h(1,0)-h(-1,0),2)
  root.position.set(c.x,y+.025,c.z);root.rotation.set(hill,-c.h,camber,'YXZ')
  const shake=Math.sin(s.t*43)*.002*Math.abs(c.v)*.25
  body.position.y=shake+.006*Math.sin(t*3)+Math.max(0,a.lean)*.061
  body.rotation.set(c.pitch-a.lean*.14,0,c.roll+shake+a.lean*a.side*.16)
  for(const w of car.wheels){w.mount.rotation.y=w.front?-c.steer*.51:0;w.spin.rotation.x-=dt*c.v/.388}
  if(city){
   sedan.position.y=body.position.y;sedan.rotation.copy(body.rotation)
   // The record shows on the outside and from the driver's seat: dents, hinged
   // pieces, a list toward the crushed corner and the hood in the windshield.
   const k=s.wear,cr=k.cr,hood=k.panels[0],lift=hood.state===1?hood.q*.9:0
   skins[selected]?.show(k)
   if(!parked&&dt>1e-4&&cr[0]+cr[1]>.9&&(vent+=dt)>.11){vent=0;world.steam?.(c.x+fX*k.L*.85,c.z+fZ*k.L*.85,fX*c.v,fZ*c.v)}
   sedan.rotation.x+=.026*(cr[2]+cr[3]-cr[0]-cr[1]);sedan.rotation.z+=.04*(cr[0]+cr[2]-cr[1]-cr[3]);sedan.position.y-=.055*Math.max(...cr)
   car.hoodMesh.visible=hood.state<2;car.hoodMesh.rotation.x=lift
   car.hoodMesh.position.set(0,1.24-(1.24*Math.cos(lift)+.8*Math.sin(lift)),-.8-(1.24*Math.sin(lift)-.8*Math.cos(lift)))
   stopLight.position.copy(sedan.position);stopLight.rotation.copy(sedan.rotation)
  }
  piano.tick(s,t);instruments(c)
  sir?.tick(s,t)
  for(let i=0;i<s.cans.length;i++){
   const o=s.cans[i],j=jars[i]
   if(o.place==='roof'){
    if(city){
     if(j.parent!==sedan)sedan.add(j)
     j.visible=a.state==='aboard'
     j.position.set(o.sign*.566,cars[s.vehicle].roof,.385);j.scale.setScalar(.91)
     j.rotation.set(a.lean*.41,.11*o.sign,-c.roll*3)
     continue
    }
    if(j.parent!==body)body.add(j)
    j.position.set(o.sign*.69,2.3,.32)
    j.rotation.set(a.lean*.4,.08*o.sign,-c.roll*3)
   }else{
    j.visible=true;if(j.parent!==scene)scene.add(j)
    if(o.place==='road'){
     j.position.set(o.x,world.Y(o.x,o.z)+o.y+.184,o.z)
     j.rotation.set(o.tilt,0,Math.PI/2)
    }else{
     j.position.set(s.animal.x,world.Y(s.animal.x,s.animal.z)+1.26,s.animal.z);j.rotation.set(0,0,0)
    }
   }
  }
  wheel.rotation.z=-c.steer*1.44
  lamp.color.set(c.pitch<-.026||a.lean>.1?0xff3312:0x74180e)
  charm.rotation.x=-c.pitch*3.1+Math.sin(t*4.2)*.026+a.lean*1.45
  charm.rotation.z=c.roll*3+Math.cos(t*3)*.035+a.side*a.lean*.4
  key.intensity=1.64+.32*Math.sin(.33*s.meters)+s.flash*1.9
  back.intensity=1.26+Math.sin(s.meters*.21)*.27
  const amp=perform(passenger,s,t,false,parked),reply=perform(driver,s,t,true,parked)
  const looking=a.attention
  const target=parked?.38+.24*Math.sin(t*1.02):looking==='driver'?.63:looking==='window'?-.81:looking==='door'?-1.13:
   looking==='animal'?clamp(-.51*(s.animal.x-c.x),-.98,.98):looking==='impact'?-a.side*.61:looking==='lens'?.27:.1*Math.sin(t*1.43)
  gaze=damp(gaze,target,5.3,dt);nod=damp(nod,amp*.17-a.fear*.04,9,dt)
  reach=damp(reach,clamp(a.grip*2.25+Math.min(s.shock*.49,.83)+Math.abs(c.roll)*1.7,0,1),13,dt)
  tilt=damp(tilt,a.side*.044+c.roll*.72+Math.sin(t*1.16)*.046,4.5,dt)
  driverLook=damp(driverLook,s.voice&&!s.voice.driver&&Math.abs(c.v)<3?-.53:reply?-.36:-c.steer*.38,4.1,dt)
  if(s.showDriver||!city||parked)driver.update(dt,t,{pose:'drive',steerAngle:c.steer,lodDist:2,neckLean:{pitch:brace*.82+reply*.08+a.lean*.35,yaw:driverLook,roll:sway-c.roll*.5}})
  if(a.state==='aboard'){
   if(passenger.group.parent!==body)body.add(passenger.group)
   // Lock feet to the moving deck. Cancel any terrain function from walking.
   passenger.place(.343,.84,Math.PI)
   passenger.group.position.y=.46+(s.r.p==='e'?.048:s.r.p==='m'?.024:0)
   body.updateWorldMatrix(true,false)
   const toCab=(x,y,z)=>passenger.group.localToWorld(new T.Vector3(x,y,z))

   const talk=amp*.4+Math.sin(t*5.36)*amp*.25
   passenger.update(dt,t,{pose:'tableauCustom',pelDrop:-.372,pelSwayX:.014*Math.sin(t*.79)-c.roll*.3,
    pelFwdZ:brace*.15+.007+reach*.064,worldFootL:toCab(.139,.08,.33),worldFootR:toCab(-.155,.09,.307),
    spinePitch:brace+.045+nod*.57+a.lean*.93+reach*.12,spineRoll:sway+tilt,spineYaw:gaze*.19,chestYaw:gaze*.15,
    localHandL:[.161+.169*reach,.663+reach*.263+.05*Math.sin(t*2.24),.22+.294*reach],
    localHandR:[-.159-.091*reach+.081*talk,.654+.25*reach+talk*.34+.027*Math.sin(t*2.8),.24+reach*.271+talk*.143],
    palmLocalL:[.05,-.7,.31],palmLocalR:[.3,-.83,.09],curlR:.28+.33*reach,curlL:.3+.43*a.fear,
    lodDist:1.1,neckLean:{yaw:gaze*.75,pitch:brace*.45+nod+a.lean*.62+.043*Math.cos(t*1.76)-.063,roll:tilt*.7+.037*Math.sin(t*2.1)}})
  }else{
   if(passenger.group.parent!==scene)scene.add(passenger.group)
   const wait=a.state==='waiting',u=wait?0:s.t-a.outAt,dist=1.55+Math.max(0,u-.42)*.94
   const hd=wait?0:a.exitH
   const x=wait?s.pick.x:a.exitX+Math.cos(hd)*dist-.61*Math.sin(hd)
   const z=wait?s.pick.z:a.exitZ+Math.sin(hd)*dist+.61*Math.cos(hd)
   passenger.place(x,z,wait?Math.atan2(c.x-x,c.z-z):Math.PI/2-hd)
   passenger.group.position.y=world.Y(x,z)
   passenger.update(dt,t,{pose:wait?'wave':'walk',walkRate:4.4,lodDist:Math.min(28,Math.hypot(c.x-x,c.z-z)),neckLean:{yaw:Math.max(0,1.75-u)*.53}})
  }
  // Keep the eyes readable under the brim. The eyelid rig still blinks.
  const yaw=clamp((target-gaze)*.68+.038*Math.sin(t*3.74),-.31,.31)
  const raise=.08+Math.sin(t*2.06)*.022
  passenger.scionEyes?.setGaze(yaw,raise)
  passenger.scionLids?.setState({open:1.24-a.fear*.14,wideEyes:.25+a.grip*.64,gazeX:yaw,gazeY:raise,blink:Math.sin(passenger.state.blink*Math.PI)})
 }
 return {root,body,car,underbody,people,get passenger(){return passenger},driver,glass,tick,piano,frontSeats,get sedan(){return sedan},get stopLight(){return stopLight},sir}
}

// Portable eight-note keyboard on a folding shelf between the two benches.
function keyboard(parent){
 const deck=new T.Group();parent.add(deck)
 deck.position.set(0,1.31,.518);deck.rotation.x=-.11
 const b=(x,y,z,w,h,d,m)=>box(deck,m,x,y,z,w,h,d)
 const slate=paint(0x201e2a),wood=paint(0x893e2c),brass=paint(0xeeb24c),alloy=paint(0x74626c)
 const hot=solid(0xff573b),lime=solid(0x90fbd2),amber=solid(0xffbd52)
 b(0,0,0,1.47,.104,.506,slate);b(0,.048,.121,1.404,.032,.233,alloy)
 b(0,.053,.015,1.405,.025,.023,brass)
 for(const x of [-.729,.729]){
  b(x,.014,0,.046,.16,.52,wood)
  for(const z of [-.212,.227])b(x,.098,z,.017,.004,.017,brass)
 }
 const keys=[],leds=[]
 for(let i=0;i<8;i++){
  const x=(3.5-i)*.145
  const k=b(x,.071,-.118,.14,.058,.261,paint(0xfff1cd))
  keys.push(k);k.userData.note=i
  leds.push(b(x,.077,.052,.076,.009,.016,slate))
  if([1,2,4,5,6].includes(i))b(x+.0725,.111,-.058,.071,.048,.136,slate)
 }
 for(let sign of [-1,1]){
  for(let i=0;i<17;i++)b(sign*.652,.065,-.232+i*.0202,.091,.013,.008,alloy)
  b(sign*.652,.08,.176,.087,.031,.078,sign<0?hot:amber)
 }
 const tex=document.createElement('canvas');tex.width=768;tex.height=110
 const a=tex.getContext('2d')
 a.fillStyle='#191625';a.fillRect(0,0,768,110)
 a.fillStyle='#f5c36b';a.font='900 61px sans-serif';a.fillText('TEZETA    /    08',36,77)
 a.fillStyle='#62e7c2';a.fillRect(556,34,166,42)
 const label=new T.CanvasTexture(tex);label.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.PlaneGeometry(.65,.102),new T.MeshBasicMaterial({map:label}))
 face.rotation.set(-Math.PI/2,0,Math.PI);face.position.set(.165,.074,.155);deck.add(face)
 for(let i=0;i<4;i++)b(-.248-i*.086,.079,.151,.065,.022,.074,[slate,slate,amber,hot][i])
 return {deck,keys,tick(s,t){
  deck.visible=s.jam
  if(!s.jam)return
  for(let i=0;i<8;i++){
   const active=(s.lit?.[i]||0)>s.t
   keys[i].position.y=active?.051:.071;keys[i].material.color.set(active?0xffb42c:0xfff1cd)
   leds[i].material=active?lime:slate
  }
 }}
}

