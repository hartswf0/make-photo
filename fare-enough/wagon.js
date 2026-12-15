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
 body.children[2].visible=false
 const glass=[]
 body.traverse(o=>{
  if(!o.isMesh)return
  if(o.material.color?.getHex()===0x8e9597)o.material.color.set(s.zone==='yard'?0xe9b733:0xe9a42a)
  if(o.material.transparent){glass.push(o);o.material.opacity=.135;o.material.depthWrite=false}
  else o.castShadow=o.receiveShadow=true
 })
 for(let i=0;i<roof.length;i++){roof[i].visible=i%2===0;roof[i].scale.setScalar(1.38);roof[i].position.z=.31}
 const jars=roof.filter((_,i)=>i%2===0)
 box(body,trim,0,2.085,.58,1.86,.12,3.29)
 box(body,wood,0,1.115,1.2,1.78,.4,1.95)
 for(let sign of [-1,1]){
  box(body,trim,sign*.86,1.945,.59,.065,.116,2.98)
  for(let z of [.04,1.8])box(body,trim,sign*.835,1.64,z,.06,.66,.075)
  box(body,wood,sign*.844,1.26,.64,.082,.22,3.13)
  box(body,piping,sign*.793,1.35,.64,.012,.017,3.1)
  box(body,velvet,sign*.412,1.39,1.24,.789,.51,.156).rotation.x=-.09
  box(body,velvet,sign*.412,1.67,1.29,.385,.269,.14)
  for(let n=0;n<8;n++)box(body,trim,sign*.412+(n-3.5)*.092,1.4,1.155,.006,.39,.012).rotation.x=-.09
  box(body,trim,sign*.417,1.217,.063,.61,.53,.15).rotation.x=-.1
  box(body,tan,sign*.417,1.543,.12,.36,.249,.137)
  box(body,textile,sign*.417,1.535,.048,.36,.105,.008)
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
 wheel.userData.live=true;combine(body);for(const w of car.wheels)combine(w.spin)
 const driver=window.CAST_2086.make(T,'yared_krar',{coatHex:0x23545c,satchel:false,pose:'idle',beard:false,hair:'croppedCoily',shirtHex:0xe8bb6e})
 const passenger=window.CAST_2086.make(T,s.r.cast,{pose:'idle',satchel:false})
 // Keep the boots in the moving car's frame. A terrain callback would lock
 // each ankle to a fixed world altitude as the car descends a slope.
 passenger.place(.343,.84,Math.PI);passenger.group.position.y=.46
 driver.place(-.407,-.247,Math.PI);driver.group.position.y=.442
 for(let ch of [passenger,driver]){
  ch.label.sprite.visible=false
  body.add(ch.group)
  ch.group.traverse(o=>{if(o.isMesh)o.frustumCulled=false})
 }
 const key=new T.PointLight(0xffcb90,1.5,2.37,1.65),back=new T.PointLight(0x7debfb,1.28,1.72,1.5)
 body.add(key,back);key.position.set(.774,1.785,.243);back.position.set(-.45,1.85,1.084)
 let gaze=0,nod=0,reach=0,tilt=0,driverLook=0
 const tick=(dt,t,parked)=>{
  const c=s.cab,a=s.rider,y=world.Y(c.x,c.z),fX=Math.sin(c.h),fZ=-Math.cos(c.h)
  const h=(dx,dz)=>world.Y(c.x+dx*Math.cos(c.h)+dz*fX,c.z+dx*Math.sin(c.h)+dz*fZ)
  const hill=Math.atan2(h(0,1.62)-h(0,-1.62),3.24),camber=Math.atan2(h(1,0)-h(-1,0),2)
  root.position.set(c.x,y+.025,c.z);root.rotation.set(hill,-c.h,camber,'YXZ')
  const shake=Math.sin(s.t*43)*.002*Math.abs(c.v)*.25
  body.position.y=shake+.006*Math.sin(t*3)+Math.max(0,a.lean)*.061
  body.rotation.set(c.pitch-a.lean*.14,0,c.roll+shake+a.lean*a.side*.16)
  for(const w of car.wheels){w.mount.rotation.y=w.front?-c.steer*.51:0;w.spin.rotation.x-=dt*c.v/.388}
  for(let i=0;i<s.cans.length;i++){
   const o=s.cans[i],j=jars[i]
   if(o.place==='roof'){
    if(j.parent!==body)body.add(j)
    j.position.set(o.sign*.69,2.3,.32)
    j.rotation.set(a.lean*.4,.08*o.sign,-c.roll*3)
   }else{
    if(j.parent!==scene)scene.add(j)
    if(o.place==='road'){
     j.position.set(o.x,world.Y(o.x,o.z)+o.y+.184,o.z)
     j.rotation.set(o.tilt,0,Math.PI/2)
    }else{
     j.position.set(s.animal.x,world.Y(s.animal.x,s.animal.z)+1.26,s.animal.z);j.rotation.set(0,0,0)
    }
   }
  }
  wheel.rotation.z=-c.steer*.91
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
  driver.update(dt,t,{pose:'drive',steerAngle:c.steer,lodDist:2,neckLean:{pitch:reply*.08+a.lean*.35,yaw:driverLook,roll:-c.roll*.5}})
  if(a.state==='aboard'){
   const talk=amp*.4+Math.sin(t*5.36)*amp*.25
   passenger.update(dt,t,{pose:'tableauCustom',pelDrop:-.372,pelSwayX:.014*Math.sin(t*.79)-c.roll*.3,
    pelFwdZ:.007+reach*.064,localFootL:[.139,.08,.33],localFootR:[-.155,.09,.307],
    spinePitch:.045+nod*.57+a.lean*.93+reach*.12,spineRoll:tilt,spineYaw:gaze*.19,chestYaw:gaze*.15,
    localHandL:[.161+.169*reach,.663+reach*.263+.05*Math.sin(t*2.24),.22+.294*reach],
    localHandR:[-.159-.091*reach+.081*talk,.654+.25*reach+talk*.34+.027*Math.sin(t*2.8),.24+reach*.271+talk*.143],
    palmLocalL:[.05,-.7,.31],palmLocalR:[.3,-.83,.09],curlR:.28+.33*reach,curlL:.3+.43*a.fear,
    lodDist:1.1,neckLean:{yaw:gaze*.75,pitch:nod+a.lean*.62+.043*Math.cos(t*1.76)-.063,roll:tilt*.7+.037*Math.sin(t*2.1)}})
  }else{
   if(passenger.group.parent!==scene)scene.add(passenger.group)
   const u=s.t-a.outAt,dist=1.31+Math.max(0,u-.42)*1.06
   const x=c.x+Math.cos(c.h)*dist-.61*fX,z=c.z+Math.sin(c.h)*dist-.61*fZ
   passenger.place(x,z,Math.PI/2-c.h,world.Y)
   passenger.update(dt,t,{pose:'walk',walkRate:4.4,lodDist:4,neckLean:{yaw:Math.max(0,1.75-u)*.53}})
  }
  // Keep the eyes readable under the brim. The eyelid rig still blinks.
  const yaw=clamp((target-gaze)*.68+.038*Math.sin(t*3.74),-.31,.31)
  const raise=.08+Math.sin(t*2.06)*.022
  passenger.scionEyes?.setGaze(yaw,raise)
  passenger.scionLids?.setState({open:1.24-a.fear*.14,wideEyes:.25+a.grip*.64,gazeX:yaw,gazeY:raise,blink:Math.sin(passenger.state.blink*Math.PI)})
 }
 return {root,body,car,passenger,driver,glass,tick}
}
