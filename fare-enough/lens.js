import {headView,eye} from './head-view.js'
// Shoot on one canvas. The conversation mirror is another lens on the same skeleton.
import {clamp,damp} from './encounter.js'
const T=window.THREE,V=(...v)=>new T.Vector3(...v)
export function shoot(renderer,scene,rig,world,sim,fixed=false){
 const {s}=sim,city=s.zone==='city',mobile=matchMedia('(pointer:coarse)').matches
 const cam=new T.PerspectiveCamera(53,1,.026,6800),mirror=new T.PerspectiveCamera(25,2.76,.025,7)
 const take=new T.WebGLRenderTarget(4,4,{depthBuffer:true}),inset=new T.WebGLRenderTarget(434,158,{depthBuffer:true})
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={plate:{value:take.texture},reverse:{value:inset.texture},size:{value:new T.Vector2()},clock:{value:0},slip:{value:0},blink:{value:0},dust:{value:0},glass:{value:0},warm:{value:city?-.028:s.zone==='yard'?-.05:.04},wet:{value:s.zone==='yard'?1:0},lightLeak:{value:0}}
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 st;
  uniform sampler2D plate, reverse;uniform vec2 size;
  uniform float clock,slip,blink,dust,glass,warm,wet,lightLeak;
  float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float box(vec2 p,vec2 b,float r){vec2 x=abs(p)-b+r;return length(max(x,0.))+min(max(x.x,x.y),0.)-r;}
  void main(){
   vec2 p=st-.5;float rr=dot(p,p);
   vec2 q=clamp(st+p*rr*.013,0.,1.);
   vec2 spread=(.38+17.*slip)*(p+.19)/size;
   vec3 col=texture2D(plate,q).rgb;
   col.r=texture2D(plate,q+spread).r;col.b=texture2D(plate,q-spread).b;
   vec3 halo=vec3(0.);
   for(int i=0;i<4;i++){
    float a=float(i)*1.5707963;vec2 m=vec2(sin(a),cos(a));
    halo+=max(texture2D(plate,q+m*6./size).rgb-.56,vec3(0.));
   }
   col+=halo*vec3(.051,.034,.028);
   if(glass>.5){
    float w=min(size.x*.47,min(404.,max(size.x*.235,217.)));vec2 span=vec2(w,w/2.76);
    vec2 pp=(st-vec2(.5,1.))*size+vec2(0.,span.y*.5+max(size.y*(size.x<size.y?.104:.038),15.));
    float d=box(pp,span*.5,span.y*.185);
    col*=.49+.51*smoothstep(-4.,12.,d);
    if(d<5.)col=vec3(.018,.022,.021)+vec3(.03)*smoothstep(1.,5.,d);
    if(d<=.3){
     vec2 mc=pp/span+.5;
     col=mix(col,texture2D(reverse,mc).rgb,1.-smoothstep(-1.,.3,d));
     col+=vec3(.07,.068,.052)*pow(max(0.,mc.y),8.);
    }
   }
   float l=dot(col,vec3(.27,.64,.09));col=mix(vec3(l),col,1.092);
   col=max(col,vec3(0.));col=pow(col,vec3(.48));
   col=(col-.41)*1.075+.417;
   col+=vec3(warm+.024,.008,-warm*.65)*col.r+vec3(-.022,.012,.037)*(1.-col.g);
   col*=1.-.62*rr;col+=vec3(1.,.42,.105)*blink*.165;
   col+=vec3(.081,.047,.013)*lightLeak*smoothstep(.53,1.,st.x);
   float salt=hash(floor(gl_FragCoord.xy)+floor(clock*18.));
   col+=(salt-.5)*(.033+.09*dust);
   if(wet>.5){
    vec2 a=st*size/vec2(18.,54.);
    float h=hash(floor(a.x)*vec2(7.1,9.9));a.y+=clock*(5.+10.*h)+h*22.;
    col+=.076*step(.67,h)*(1.-smoothstep(0.,.089,abs(fract(a.x)-.45)))*(1.-smoothstep(0.,.33,abs(fract(a.y)-.5)));
   }
   gl_FragColor=vec4(col,1.);
  }` })))
 const portrait=()=>H>W*1.14
 let W=1,H=1,mode=0,current='',orbit=0,pitch=0,focus=0,quality=1,last=-1
 const modes=['Chase','Windshield','Back seat','Two-shot','Auto','Table']
 let returnTo=0,lean=0,prevTime=0
 const setMode=i=>{mode=i;orbit=pitch=0;s.showDriver=i===3||i===4;return modes[i]}
 const backSeat=()=>{if(mode===2)return setMode(returnTo);returnTo=mode;return setMode(2)}
 const cabinFov=(h,base)=>Math.max(base,Math.atan(h*H/W)*360/Math.PI)
 function resize(){
  let area=innerWidth*innerHeight,scale=Math.min(devicePixelRatio||1,1.6,Math.sqrt((mobile?1040000:1620000)/area))*quality
  W=2*Math.round(innerWidth*scale*.5);H=2*Math.round(innerHeight*scale*.5)
  if(fixed){W=renderer.domElement.width;H=renderer.domElement.height}
  else renderer.setSize(W,H,false)
  take.setSize(W,H)
  u.size.value.set(W,H)
 }
 resize();fixed=false
 function compose(camera,from,at,fov,inside=true,frame=0){
  const jol=Math.pow(clamp(s.shock/1.9,0,1),2)*s.jolt
  const time=u.clock.value
  const anchor=inside?rig.body:rig.root
  const pos=anchor.localToWorld(V(...from)),target=anchor.localToWorld(V(...at))
  if(!inside){
   pos.y=Math.max(world.Y(pos.x,pos.z)+1.08,pos.y)
   const hc=Math.min(1,s.shock)
   pos.y-=hc*.08
  }
  const a=inside?.027:.22
  pos.x+=Math.sin(time*80)*jol*a;pos.y+=Math.cos(time*65)*jol*a*.74
  camera.position.copy(pos);camera.up.set(0,1,0);camera.lookAt(target)
  camera.rotateZ((-s.cab.roll*.25+jol*.048*Math.sin(time*29))+(inside?.009*Math.sin(time*1.4):0))
  camera.clearViewOffset();camera.aspect=camera===mirror?2.76:W/H
  camera.fov=fov+2*jol
  if(frame)camera.setViewOffset(W,H,-W*frame,0,W,H)
  camera.updateProjectionMatrix()
 }
 // Table is a window, not a camera on a boom. The picture plane stands in the world
 // above the street and the frustum is sheared to the viewer's eye, so the model
 // keeps still behind the glass while the head, the phone or a drag moves around it.
 let heading=null,stamp=0
 const R=V(),U=V(),N=V(),F=V(),basis=new T.Matrix4()
 function table(t){
  const c=s.cab,e=eye(),aspect=W/H,dt=clamp(t-stamp,0,.1);stamp=t
  heading=heading===null?c.h:heading+Math.atan2(Math.sin(c.h-heading),Math.cos(c.h-heading))*(1-Math.exp(-3*dt))
  const a=heading+orbit,rest=1.6,deep=.8,ahead=1.5+Math.abs(c.v)*.12
  const fx=Math.sin(a),fz=-Math.cos(a),unit=(portrait()?22:48)/(2*aspect*(1+deep/rest))
  // The viaduct deck runs along z=0 between 4.6 and 6.1 m, with the train above it.
  // When the sight line would cross it, the eye drops to 4.1 m and looks under.
  // The drop starts 8 m early, so no tilt on the way down looks through the deck.
  const reach=(deep+rest)*unit,low=Math.asin(Math.min(.9,3.5/reach)),z0=c.z+fz*ahead,z1=z0-fz*reach*Math.cos(low)
  const under=city?clamp(1-Math.max(0,Math.min(z0,z1)-3,-Math.max(z0,z1)-3)/8,0,1):0
  const tilt=clamp(1-pitch*.12,.45,1.45)*(1-under)+low*under
  N.set(-fx*Math.cos(tilt),Math.sin(tilt),-fz*Math.cos(tilt));R.set(Math.cos(a),0,Math.sin(a));U.crossVectors(N,R)
  F.set(c.x+fx*ahead,world.Y(c.x,c.z)+.6,c.z+fz*ahead)
  // In Totaled Recall the table centres on the contact while the cab is near it.
  if(s.focus){const w=clamp(1-Math.hypot(s.focus.x-c.x,s.focus.z-c.z)/26,0,1);F.x+=(s.focus.x-F.x)*w;F.z+=(s.focus.z-F.z)*w}
  const ex=e?e[0]*1.2:0,ey=e?e[1]*.8:0,ez=rest*(e?1+e[2]*.4:1),near=.8,k=near/ez
  cam.position.copy(F).addScaledVector(N,(deep+ez)*unit).addScaledVector(R,ex*unit).addScaledVector(U,ey*unit)
  cam.quaternion.setFromRotationMatrix(basis.makeBasis(R,U,N));cam.updateMatrixWorld(true)
  cam.projectionMatrix.makePerspective((-aspect-ex)*k,(aspect-ex)*k,(1-ey)*k,(-1-ey)*k,near,cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
 }
 function draw(t,parked=false){
  const c=s.cab,a=s.rider,tall=portrait(),speed=Math.abs(c.v),tt=s.t
  const exit=a.state!=='aboard',hit=s.shock>1.19&&s.jolt>.32
  let view=modes[mode],live=s.voice
  if(parked)view='Cover'
  else if(s.jam)view='Piano'
  else if(view==='Auto'){
   if(exit)view=a.state==='waiting'?'Chase':'Exit'
   else if(hit&&s.shock<1.66)view='Impact'
   else if(s.shock>0&&s.jolt>.4)view='Back seat'
   else if((s.animal.given||s.walker.aid)&&tt-focus<2.25)view='Witness'
   else view=speed>1.3||s.stationary<.72?'Chase':live?.driver?'Two-shot':live||a.attention==='lens'?'Back seat':'Chase'
  }
  if(!parked&&view!==current){sim.note('cut',view);current=view}
  u.clock.value=t;u.slip.value=s.flash**1.6;u.blink.value=s.flash;u.dust.value=s.dust
  u.lightLeak.value=.55+.38*Math.sin(t*.44+c.z*.32)
  const outside=['Chase','Witness','Exit','Impact','Cover','Table'].includes(view)
  const show=(view==='Chase'||view==='Windshield'||view==='Impact')&&!exit
  u.glass.value=show?1:0
  rig.underbody.visible=outside
  rig.piano.deck.visible=view==='Piano'||(view==='Back seat'&&!exit)
  rig.frontSeats.visible=view!=='Piano'&&view!=='Two-shot'&&view!=='Windshield'&&view!=='Back seat'
  const ex=s.rider.outAt?tt-s.rider.outAt:0
  const drift=Math.sin(t*.6)*.032,tip=a.lean*.32
  const fy=1.65
  rig.driver.group.visible=view==='Two-shot'||(!city&&(view==='Witness'||view==='Impact'))
  rig.body.visible=!city||!outside
  if(city){rig.sedan.visible=outside;rig.stopLight.visible=outside&&!!c.braking}
  rig.passenger.group.visible=exit||!outside||!city
  if((a.state==='waiting'&&Math.hypot(s.pick.x-c.x,s.pick.z-c.z)>50))rig.passenger.group.visible=false
  if(view==='Cover'){
   const sway=Math.sin(t*.238)
   compose(cam,[tall?-3.2+.39*sway:-4.51+.5*sway,tall?2.44:2.12,tall?8.65:6.31],
    [tall?.37:-1.97,tall?1.15:1.14,-2.45],tall?62:39,false)
   if(tall)cam.setViewOffset(W,H,0,H*.18,W,H)
  }else if(view==='Piano'){
   const h=Math.min(2.01,1.911+.01*Math.sin(t*2))
   compose(cam,[0,h,.097],[0,1.326,.512],tall?Math.min(146,2*Math.atan(1.11*H/W)*180/Math.PI):Math.max(49,2*Math.atan(1.21*H/W)*180/Math.PI))
  }else if(view==='Back seat'){
   const brace=clamp(s.shock*.77+a.grip,0,1)
   const duo=s.r.p==='h'&&!tall
   const center=exit?0:duo?.024:.294
   const x=exit?0:duo?-.008:a.attention==='lens'?.218:.028+.048*Math.sin(t*.45)
   // The rear lens clears both front headrests and backs away on a lurch.
   compose(cam,[x,fy+.06+drift+.052*brace,-.177-.14*brace],
    [center,fy-.067-tip*.33,.856-tip],cabinFov(tall?.34:duo?.715:.42,exit?56:duo?46:38)+tip*19+4*brace,true)
   if(tall)cam.setViewOffset(W,H,0,.054*H,W,H)
  }else if(view==='Two-shot'){
   compose(cam,[-.103,1.735,-.879],[-.224,1.614,.177],cabinFov(.67,46),true)
  }else if(view==='Windshield'){
   rig.driver.group.visible=false
   compose(cam,[-.359,1.737,-.034],[-.337,.87,-7.1],tall?72:61,true)
  }else if(view==='Exit'){
   compose(cam,[5.7+ex*.29,1.35,-4.15],[1.2+ex*.62,1.22,.55],tall?59:38,false)
  }else if(view==='Witness'||view==='Impact'){
   const side=s.rider.side<0?-1:1
   compose(cam,[side*(tall?9:6.8),2.3+s.shock*.54,view==='Impact'?-5.8:5.8],[0,1.44,-1.15],tall?63:41,false)
  }else{
   lean=damp(lean,-c.steer*.156+c.lateral*.019,7,clamp(t-prevTime,0,.14))
   const ang=orbit+lean,dist=(tall?8.48:7.81)+Math.min(speed,20)*.049
   let arm=dist
   if(city){
    // Shorten the boom when reversing around a corner. A parked camera
    // on the far side of a building makes a crash impossible to read.
    const x=Math.sin(ang-c.h),z=Math.cos(ang-c.h)
    for(let i=2.75;i<dist;i+=.33){
     const bx=c.x+i*x,bz=c.z+i*z,dx=Math.abs(bx-64*Math.round(bx/64)),dz=Math.abs(bz-64*Math.round(bz/64))
     if((dx>7.45&&dz>7.45)||(Math.abs(bz)<1.42&&Math.abs(bx-8-16*Math.round((bx-8)/16))<1.12)){arm=Math.max(2.75,i-.43);break}
    }
   }
   const height=(city?(s.vehicle==='lounge'?5.7:s.vehicle==='line'||s.vehicle==='loop'?4.55:3.86):4.48)+pitch+speed*.041+(dist-arm)*.15
   compose(cam,[Math.sin(ang)*arm,city?Math.min(s.vehicle==='lounge'?6.5:5.02,height):height,Math.cos(ang)*arm],[0,1.11,-3.6*Math.cos(ang)*arm/dist],(tall?63:50)+speed*.48,false)
  }
  // The slate runs on wall time, while each ride starts at simulation time zero.
  prevTime=parked?0:t
  for(const g of rig.glass)g.visible=outside
  const isClose=view==='Portrait'||view==='Back seat'
  if(isClose&&quality<1&&!parked)cam.far=38
  else cam.far=6800
  cam.updateProjectionMatrix()
  if(view==='Table'){headView(cam,false,false);cam.clearViewOffset();table(t)}
  else if(view!=='Piano')headView(cam,!outside)
  if(view==='Windshield'&&!exit)rig.passenger.group.visible=false
  if(view==='Piano'){
   world.root.visible=false
   if(exit)rig.passenger.group.visible=false
  }
  renderer.setRenderTarget(take);renderer.render(scene,cam)
  rig.passenger.group.visible=true
  world.root.visible=true
  if(show&&(tt-last>=(quality<1?1/10:1/19)||last<0)){
   last=tt;world.root.visible=false;rig.driver.group.visible=false;rig.body.visible=true; if(city){rig.sedan.visible=false;rig.stopLight.visible=false}
   for(const g of rig.glass)g.visible=false
   rig.frontSeats.visible=false;rig.underbody.visible=false
   compose(mirror,[.008,fy+.094,-.124],[s.r.p==='h'?.035:.34,fy-.022,.812-tip],(s.r.p==='h'?31:24)+tip*28)
   renderer.setRenderTarget(inset);renderer.render(scene,mirror);world.root.visible=true
   rig.driver.group.visible=true
  }
  rig.body.visible=true
  renderer.setRenderTarget(null);renderer.render(screen,flat)
 }
 return {dispose(){take.dispose();inset.dispose();for(const o of screen.children){o.geometry.dispose();o.material.dispose()}},draw,resize,get mode(){return modes[mode]},get current(){return current},
  cycle:()=>{if(mode===1)returnTo=1;return setMode((mode+1)%modes.length)},
  backSeat,cab:()=>setMode(mode===1?0:1),
  inMirror:(x,y)=>{
   if(!u.glass.value)return false
   const width=Math.min(W*.47,Math.min(404,Math.max(W*.235,217)))
   const fromTop=Math.max(H*(W<H?.104:.038),15)
   return Math.abs(x/innerWidth-.5)*W<width*.5&&y/innerHeight*H>fromTop-6&&y/innerHeight*H<fromTop+width/2.76+6
  },
  angle:(x,y)=>{if(mode!==0&&mode!==5)setMode(0);orbit+=x*.008;pitch=clamp(pitch+y*.014,-2.4,5)},
  center:()=>setMode(mode===5?5:0),
  view:name=>{const i=modes.indexOf(name);return i<0?modes[mode]:setMode(i)},
  playKey:(x,y)=>{
   const ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),cam)
   return ray.intersectObjects(rig.piano.keys,false)[0]?.object.userData.note
  },
  witness:()=>{focus=s.t},low:fixed=>{if(quality===1){
   quality=.72;inset.setSize(304,110)
   if(fixed)take.setSize(Math.round(W*.72),Math.round(H*.72))
   else resize()
  }}}
}

