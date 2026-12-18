// Higgins & Crum. A light articulated cast for the old mill and porch.
// All measures in metres, axes +Z faces forward. Joint controllers run
// on the yard clock. The shot selector has no write access to these parts.
export default function makeComedy(T,api){
 'use strict';
 const {scene,ground:g}=api,V=T.Vector3,{PI:pi,sin,cos,hypot,min,max,abs}=Math,H=pi/2,lim=(x,a=0,b=1)=>max(a,min(b,x));
 const root=new T.Group();root.name='Two strangers climbed';scene.add(root);
 function group(parent=root,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 const targets={};for(const key of 'Strangers Hats Rake Chair Chip Cans Fizz Barn Sled Shoe Kick'.split(' '))targets[key]=new T.Object3D();
 const black=0x1b1819,gold=0xe5a641,white=0xfff4d7,tin=0xcbd8cd,leather=0x47281b,umber=0x744434,iron=0x39403c,steel=0x919d99;
 const matte=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x25211d});
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,14),peg=new T.CylinderGeometry(.43,.5,1,9),stone=new T.IcosahedronGeometry(.5,0),ring=new T.TorusGeometry(.45,.05,5,16);
 const a=new V(),v=new V(),sz=new V(),color=new T.Color(),q=new T.Quaternion(),eul=new T.Euler(),up=new V(0,1,0);
 // One interleaved color batch per animated rigid link.
 function bake(parent,build){
  const ps=[],ns=[],cs=[],ids=[];
  function part(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   if(rx!==null)q.setFromEuler(eul.set(rx,ry,rz));color.setHex(c);
   let id=ps.length/3,{position:P,normal:N}=shape.attributes;
   for(let i=0;i<P.count;i++){
    a.fromBufferAttribute(P,i).multiply(sz.set(w,h,d)).applyQuaternion(q);ps.push(a.x+x,a.y+y,a.z+z);
    v.fromBufferAttribute(N,i).divide(sz).normalize().applyQuaternion(q);ns.push(v.x,v.y,v.z);cs.push(color.r,color.g,color.b)
   }
   if(shape.index)for(const k of shape.index.array)ids.push(id+k);else for(let i=0;i<P.count;i++)ids.push(id+i)
  }
  function rod(c,r,x,y,z,u,t,w,round=false){
   v.set(u-x,t-y,w-z);const l=v.length();if(l<.000001)return;
   q.setFromUnitVectors(up,v.multiplyScalar(1/l));part(round?cyl:box,c,(u+x)/2,(t+y)/2,(w+z)/2,r,l,r,null)
  }
  // Tailor the suit and face from varying ovoid cross-sections.
  function cut(c,rows,x=0,z=0){
   color.setHex(c);let i0=ps.length/3;
   for(let j=0;j<rows.length;j++){
    const [y,w,d,o=0]=rows[j],next=rows[min(rows.length-1,j+1)],prev=rows[max(0,j-1)];
    for(let k=0;k<12;k++){
     const th=(k+.5)*pi/6,u=sin(th),t=cos(th),dx=Math.sign(u)*abs(u)**.8,dz=Math.sign(t)*abs(t)**.8;
     ps.push(x+w*dx,y,z+o+d*dz);v.set(u,-((next[1]-prev[1])*u*u+(next[2]-prev[2])*t*t)/max(.001,next[0]-prev[0]),t).normalize();
     ns.push(v.x,v.y,v.z);cs.push(color.r,color.g,color.b);
     if(j){const i=i0+j*12+k,n=i0+j*12+(k+1)%12;ids.push(i-12,n-12,i,i,n-12,n)}
    }
   }
  }
  build((...a)=>part(box,...a),(...a)=>part(cyl,...a),rod,cut,part);
  const geom=new T.BufferGeometry();for(const [id,buf] of [['position',ps],['normal',ns],['color',cs]])geom.setAttribute(id,new T.Float32BufferAttribute(buf,3));
  geom.setIndex(ids);const o=new T.Mesh(geom,matte);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 function person(i){
  const chip=i===2,coat=[0x324154,0x816241,0x9c3f2a][i],pants=[0x212938,0x554437,0x314d5c][i],felt=[0x483834,0x6c5030,0xb08445][i],hair=chip?0xe4d2ae:(i?0x803d20:0x392420),skin=[0xc98765,0xd69874,0xbc7453][i];
  const body=group(),hip=group(body,0,.88),chest=group(hip),head=group(chest,0,.67),hat=group(head,0,.195);
  const scale=[1.015,.907,.96][i];body.scale.set(i?1.1:.93,scale,i?1.09:.94);
  body.name=['Higgins','Crum','Uncle Chip'][i];
  bake(chest,(b,c,r,cut,p)=>{
   cut(coat,[[-.088,.01,.01],[-.081,.232,.17],[.058,.21,.157],[.194,i?.234:.179,i?.182:.14],[.39,.216,.155],[.487,.256,.137],[.55,.197,.114],[.57,.092,.09],[.57,.002,.002]]);
   c(skin,0,.598,0,.165,.162,.164);
   b(white,0,.475,.127,.154,.177,.035,-.18);
   for(let s of [-1,1]){
    r(pants,.043,s*.124,.53,.139,0,.283,.171);
    r(white,.031,s*.081,.54,.164,s*.043,.48,.169);
    if(chip){b(0x253746,s*.13,.35,.159,.046,.388,.025,-.045,0,s*.063);c(gold,s*.119,.268,.177,.023,.014,.023,H)}
    else {b(pants,s*.153,.132,.166,.109,.033,.015);b(gold,s*.03,.08,.179,.012,.016,.008)}
   }
   if(chip){for(let k=0;k<5;k++)b(0x4b2920,0,.094+k*.098,.151,.384,.009,.018);b(0x344e62,0,.142,.179,.307,.245,.025);b(gold,0,.235,.195,.085,.022,.009)}
   else {r(0x912c1c,.042,0,.531,.167,0,.33,.187);p(stone,0xda5a21,0,.52,.184,.084,.065,.052);
    c(gold,-.15,.404,.157,.073,.012,.077,H);c(iron,-.15,.404,.164,.042,.008,.042,H);
    if(!i)for(const s of [-1,1]){r(leather,.012,s*.07,.54,.179,s*.051,.347,.215);c(black,s*.05,.315,.206,.092,.149,.092,H);c(steel,s*.05,.315,.286,.094,.017,.094,H);c(0x0f2534,s*.05,.315,.3,.08,.01,.08,H)}
   }
  });
  bake(head,(b,c,r,cut,p)=>{
   cut(skin,[[-.098,.01,.01,.035],[-.091,.084,.107,.031],[-.045,.122,.121,.015],[.031,.146,.138],[.117,.148,.132],[.206,.128,.118],[.234,.05,.057],[.24,.001,.001]]);
   b(hair,0,.096,-.082,.271,.166,.129);
   for(let s of [-1,1]){
    p(stone,skin,.143*s,.019,0,.072,.109,.062);
    b(hair,.13*s,.105,-.019,.035,.146,.134);
    b(white,.062*s,.076,.132,.063,.039,.018);
    b(black,.057*s,.077,.145,.021,.034,.011);b(white,.054*s,.085,.153,.008,.009,.004);
    b(hair,.063*s,.118,.139,.086,.021,.017,0,0,s*(i===0?-.19:.14));
    if(chip||!i){p(ring,chip?gold:black,.062*s,.077,.155,.111,.098,.088);r(black,.008,.115*s,.08,.155,.158*s,.074,-.017)}
    b(hair,.047*s,-.013,.148,.094,.03,.033,0,0,-s*.19)
   }
   r(black,.01,-.02,.074,.156,.02,.074,.156);
   p(peg,skin,0,.049,.154,.054,.089,.078,-.31);
   b(0x692b23,0,-.045,.149,.079,.009,.015);
   if(chip)for(let k=-4;k<=4;k++){
    let l=.263-abs(k)*.041;r(k%2?0xc6b592:hair,.046,k*.028,-.022,.115,k*.023,-l,.192, true)
   }
  });
  bake(hat,(b,c,r,cut,p)=>{
   c(felt,0,0,.015,chip?.549:.439,.033,chip?.502:.465);
   p(peg,felt,0,.073,0,.327,.143,.353);
   b(felt,0,.124,0,.186,.037,.278);
   c(chip?leather:black,0,.044,0,.327,.043,.357);
   r(gold,.014,.137,.041,.085,.202,.184,.05);
   p(stone,chip?0xffd062:0xb34328,.193,.17,.058,.033,.114,.069,0,0,-.36)
  });
  const limbs=[];
  for(let s of [-1,1]){
   const arm=group(chest,.255*s,.477,0),fore=group(arm,0,-.326,0),thigh=group(hip,.107*s,0,0),calf=group(thigh,0,-.409,0),foot=group(calf,0,-.387,0);
   bake(arm,(b,c,r,cut,p)=>{
    cut(coat,[[-.356,.017,.017],[-.331,.069,.072],[-.156,.075,.087],[-.022,.088,.096],[.042,.063,.072],[.06,.001,.001]]);
    if(chip)for(let j=0;j<3;j++)c(0x5d281c,0,-.064-.084*j,0,.159,.013,.176)
   });
   bake(fore,(b,c,r,cut,p)=>{
    p(peg,coat,0,-.121,0,.141,.283,.14,pi);
    c(white,0,-.269,0,.125,.04,.113);
    cut(skin,[[-.392,.003,.003],[-.37,.04,.047],[-.313,.045,.063],[-.28,.039,.044],[-.268,.001,.001]]);
    p(stone,skin,-.041*s,-.325,.036,.054,.065,.056);
    if(chip&&s===1){
     c(tin,0,-.354,.057,.156,.166,.156,H);c(0xa1ced3,0,-.354,.057,.149,.186,.149,H);
     c(0xb56429,0,-.356,.037,.154,.118,.157,H);
     c(gold,0,-.356,.164,.137,.027,.137,H);b(white,.03,-.424,.06,.026,.011,.095)
    }
   });
   bake(thigh,(b,c,r,cut,p)=>p(peg,pants,0,-.184,0,.209,.469,.218,pi));
   bake(calf,(b,c,r,cut,p)=>{
    p(peg,pants,0,-.152,0,.184,.367,.18,pi);c(pants,0,-.314,0,.172,.044,.183);
    c(0x9b241d,0,-.372,0,.104,.097,.102);c(gold,0,-.352,0,.105,.012,.104);
    b(0x9b241d,0,-.405,.045,.109,.064,.183);
   });
   bake(foot,(b,c,r,cut,p)=>{
    b(black,0,-.073,.052,.155,.024,.286);
    cut(chip?leather:0x392524,[[-.063,.07,.134,.05],[-.037,.08,.145,.055],[-.005,.074,.124,.041],[.038,.07,.074,-.015],[.049,.01,.01]]);
    for(let j=0;j<3;j++)b(umber,0,.02-j*.011,.051+j*.022,.085,.012,.011)
   });
   limbs.push({s,arm,fore,thigh,calf,foot})
  }
  return {i,body,hip,chest,head,hat,limbs,p:body.position,v:new V(),hw:new V(),scale}
 }
 const agents=[person(0),person(1)],chip=person(2);
 // Pressed-tin garage door, case of cans, pull tabs and live foam.
 const garage=group(root,18,g(18,8),8);garage.rotation.y=-H;
 const door=group(garage,-2.18,.815,2.832);
 bake(garage,(b,c)=>{b(white,-2.684,1.79,2.84,1,.55,.14);for(let j=0;j<3;j++)b(tin,-2.68,.36+.41*j,2.828,.939,.025,.053)});
 bake(door,(b,c)=>{b(0xd6c998,-.5,0,0,1,1.326,.143);b(iron,-.86,.351,.116,.063,.492,.13);b(tin,-.86,.351,.191,.056,.452,.043)});
 const cans=[];
 for(let i=0;i<8;i++){
  let o=group();
  bake(o,(b,c,r,cut,p)=>{
   c(i%3?0xd84d1a:0xe58323,0,0,0,.104,.172,.104);
   c(white,0,.002,0,.106,.082,.106);c(0x193d54,0,-.041,0,.108,.018,.108);
   for(let s of [-1,1])c(tin,0,s*.089,0,.097,.011,.097);
   p(ring,steel,0,.096,.016,.027,.051,.044,H);b(black,0,.095,-.023,.026,.004,.018);
   for(let j=-2;j<=2;j++)b(0x10344c,j*.013,.006,.052,.008,.032,.006,0,0,-.19)
  });
  cans.push({o,v:new V(),w:new V(),p:o.position})
 }
 const foam=new T.InstancedMesh(stone,new T.MeshLambertMaterial({color:white}),88),sample=new T.Object3D();foam.frustumCulled=false;root.add(foam);
 const bubbles=Array.from({length:88},()=>({p:new V(),v:new V(),life:0}));
 let fizz=-1,lock=0,cursor=0;
 function spray(x,y,z,u,h,w){
  const f=bubbles[cursor++%88];f.p.set(x,y,z);f.v.set(u,h,w);f.life=.38
 }
 function fizzStep(dt,t,E){
  if(fizz<0){
   let bump=E.fizz;
   if(!bump&&api.rigs?.length)for(let m of api.rigs)if(abs(m.v)>.85&&hypot(m.x-15.15,m.z-5.3)<2.21){bump=true;break}
   if(!bump)return;
   fizz=t;api.sound?.('chain',cans[0].p,.27);E.fizz=true;E.canPos=cans.map(o=>o.p);
   for(let i=0;i<cans.length;i++){
    let x=cans[i];x.o.visible=true;x.v.set(-2.5-.35*i,.9+.42*(i%3),(i-3.5)*.56);
    x.w.set(1.7+i*.31,0,(i%2?1:-1)*(5.4+i*.57));x.o.rotation.set(.2*i,0,1.43)
   }
  }
  let t1=t-fizz;
  door.rotation.y=min(1.9,t1*17);
  if(t1<.092)return;
  t1-=.092;
  if(t1>10)return;
  for(let i=0;i<8;i++){
   const {p,o,v:vel,w}=cans[i];a.copy(up).applyQuaternion(o.quaternion);
   if(t1<2.6)vel.addScaledVector(a,4.8/.38*dt);
   vel.y-=9.81*dt;p.addScaledVector(vel,dt);
   let h=g(p.x,p.z)+.053+abs(a.y)*.046+(p.x>14&&p.z>3.1?.1:0);
   if(p.y<h){p.y=h;vel.y*= -.48;let k=Math.exp(-dt*6);vel.x*=k;vel.z*=k;w.x=w.x*.95+vel.z*.43;w.z=w.z*.95-vel.x*.43;w.y*=.99}
   o.rotation.x+=w.x*dt;o.rotation.z+=w.z*dt;o.rotation.y+=w.y*dt;
   if(t1<2.6&&lock<=0)spray(p.x,p.y,p.z,-a.x*1.7,-a.y*1.7+.84,-a.z*1.7);
  }
  lock-=dt;if(lock< -dt)lock=.041;
  let n=0;
  for(let f of bubbles)if(f.life>0){
   f.life-=dt;f.v.y-=dt*7;f.p.addScaledVector(f.v,dt);sample.position.copy(f.p);sample.scale.setScalar(max(.001,.124*f.life));sample.updateMatrix();foam.setMatrixAt(n++,sample.matrix)
  }
  foam.count=n;foam.instanceMatrix.needsUpdate=true;
  targets.Cans.position.copy(cans[0].p);targets.Fizz.position.copy(cans[3].p)
 }
 // Replacement armchair. The failed joints preserve their actual poses.
 const seat=group(root,-13.4,g(-13,44)+.16,44.7),pieces=[];
 seat.rotation.y=.43;
 function panel(x,y,z,build){
  const o=group(seat,x,y,z);bake(o,build);pieces.push({o,at:o.position.clone(),v:new V(),w:new V()})
 }
 const wine=0x86262a;
 panel(0,.96,-.29,(b,c,r,cut,p)=>{
  b(wine,0,0,0,1.04,1.14,.266,-.09);c(0x9c312b,0,.541,-.048,.223,1,.222,0,0,H);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){p(stone,0x501b21,i*.248,j*.263,.135-j*.021,.055,.05,.022)}
  for(let s of [-1,1])b(leather,s*.36,-.268,-.119,.064,.944,.057,-.09)
 });
 panel(0,.38,0,(b,c,r,cut)=>{
  b(0x621b22,0,0,0,1,.293,.947);cut(0x9b3030,[[.1,.397,.381],[.129,.456,.426],[.249,.425,.397],[.269,.01,.002]]);
  for(let j=-8;j<=8;j++)c(gold,j*.055,.051,.476,.017,.013,.017,H)
 });
 for(let s of [-1,1]){
  panel(s*.51,.719,.037,(b,c)=>{
   b(wine,0,-.157,0,.17,.48,.868);
   c(0x98262b,0,0,0,.267,.92,.267,H);c(gold,0,0,.464,.2,.021,.2,H);c(0x642527,0,0,.477,.164,.02,.164,H);
   c(wine,0,.329,-.24,.28,.839,.255,.3)
  });
  for(let j of [-1,1])panel(s*.392,.154,j*.313,(b,c,r,cut,p)=>{
   p(peg,0x663926,0,0,0,.109,.29,.109,0,0,s*.084);c(gold,0,-.096,0,.099,.04,.099)
  })
 }
 targets.Chair.position.copy(seat.position).y+=.86;
 let broken=-1;
 function fracture(dt,t,E){
  if(broken<0){
   let j=E.chairStrike||0;
   if(j<=85&&api.rigs?.length)for(let m of api.rigs)if(abs(m.v)>1.7&&hypot(m.x+13.4,m.z-44.7)<1.65){j=65*abs(m.v);break}
   if(j<85)return;
   broken=t;E.chairBroken=true;
   pieces.forEach(({o,at,v,w},i)=>{
    const f=min(j/145,1.68);
    v.set(at.x*3+sin(17*i)*.6,i===0?2.3:1.52+sin(i),1.53+at.z*3).multiplyScalar(f);
    w.set(-3.4+sin(i),i%2?1.5:-.83,cos(i*17)*3).multiplyScalar(f);
   })
  }
  if(t-broken>5)return;
  pieces.forEach(({o,v,w},i)=>{
   v.y-=9.81*dt;o.position.addScaledVector(v,dt);let p=o.position;
   let floor=(i<2?.21:.085)+(abs(p.x)>2.6||abs(p.z)>2.5?-.16:0);
   if(p.y<floor){p.y=floor;v.y*=-.32;v.multiplyScalar(.92);w.multiplyScalar(.85)}
   o.rotation.x+=w.x*dt;o.rotation.y+=w.y*dt;o.rotation.z+=w.z*dt
  })
 }
 // Pole barn. Thirty-six posts with splayed footings, tied trusses,
 // standing seam galvanized roofs and a few daylight holes.
 const barn=group(root,-24,g(-24,-14),-14);
 bake(barn,(b,c,r,cut,p)=>{
  for(let i=0;i<4;i++){
   let x=(i-1.5)*4.26;
   for(let j=-4;j<=4;j++){
    let z=j*.995,y=g(x-24,z-14)-barn.position.y-.4;
    c(0x534236,x,y+.42,z,.32,.54,.32);p(peg,j%3?0x75533c:0x896143,x,(y+4.03)/2,z,.208,4.03-y,.208);
    c(iron,x,3.39,z,.217,.083,.217);
    if(j===4||j===-4)r(0x654630,.115,x,3.05,z,x,3.945,z-.36*j)
   }
   r(0x653824,.206,x,3.87,-4.3,x,3.87,4.3);
   r(0x674832,.161,x,3.77,0,x,5.81,0);
   for(let s of [-1,1]){
    r(0x543726,.16,x,5.86,0,x,3.78,4.58*s);
    r(0x885b36,.12,x,3.87,0,x,4.83,2.08*s);
    if(i>0)r(0x5a391e,.172,x,3.66,4*s,x-4.32,3.66,4*s)
   }
  }
  for(let s of [-1,1]){
   for(let k=0;k<9;k++)b(0x744734,0,5.836-.252*k,k*.553*s,13.9,.12,.126);
   for(let k=0;k<23;k++){
    let x=(k-11)*.611;
    if(s===-1&&k===7)continue;
    let cl=k%9===5?0x946f58:k%3?0x818b82:0xa59e8f;
    b(cl,x,4.914,s*2.31,.618,.052,5.115,s*.427);
    for(let f=-1;f<=1;f++)b(k%3?0xa8a798:steel,x+f*.202,4.957,s*2.31,.038,.064,5.11,s*.427)
   }
  }
  b(0x81462a,0,6.018,0,14.17,.157,.422)
 });
 targets.Barn.position.copy(barn.position).y+=2.21;
 // Ballast transfer and yaw at the drawbar. No actor is parented to the pickup.
 const sled=group(),ballast=group(sled),chain=group(),wheels=[];
 bake(chain,(b)=>b(iron,0,0,0,.041,1,.041));
 bake(sled,(b,c,r,cut,p)=>{
  b(iron,0,.141,1.635,2.128,.192,1.49,-.024);b(0xcb8d2f,0,.219,2.361,2.13,.169,.168,-.59);
  b(black,0,.493,-.027,1.865,.196,4.671);
  for(let s of [-1,1]){
   b(0xb33721,s*.92,.629,-.072,.2,.308,4.82);
   b(tin,s*.906,.802,-.123,.181,.063,4.504);
   r(0x7f3120,.159,s*.882,.525,1.731,0,.398,2.759);
   for(let j=0;j<13;j++)b(j%2?gold:black,s*1.034,.589,1.78-.32*j,.037,.161,.242,-.201)
  }
  for(let j=0;j<16;j++)b(0x696d63,0,.601,-2.061+.277*j,1.616,.074,.094);
 });
 for(let s of [-1,1]){
  let o=group(sled,s*1.022,.478,-1.649);wheels.push(o);
  bake(o,(b,c)=>{c(black,0,0,0,.93,.428,.93,0,0,H);c(steel,s*.219,0,0,.551,.035,.551,0,0,H);c(0xb13721,s*.245,0,0,.297,.067,.297,0,0,H);
   for(let j=0;j<18;j++)b(0x272521,0,.465*cos(j*pi/9),.465*sin(j*pi/9),.422,.059,.095,j*pi/9)
  })
 }
 bake(ballast,(b,c)=>{b(0xb23b29,0,0,0,2.12,.989,1.312);for(let i=-4;i<=4;i++)b(0x742d20,i*.232,0,.662,.097,.928,.059);
  for(let i=0;i<3;i++)b(0x9e9c91,0,.553+.108*i,0,1.978,.101,1.228);
  for(let s of [-1,1]){b(gold,1.065*s,.043,0,.034,.62,.97);b(iron,s*1.093,.043,0,.039,.31,.53)}
 });
 const sv=new V(),pin=new V(),hook=new V();let travel=0;
 function pull(dt,E){
  const m=api.runner;if(!m)return;
  let p=sled.position,x=sin(m.yaw),z=cos(m.yaw);
  hook.set(m.x-x*2.408,g(m.x,m.z)+.532,m.z-z*2.408);
  pin.set(p.x+2.76*sin(sled.rotation.y),p.y+.396,p.z+2.76*cos(sled.rotation.y));
  a.copy(hook).sub(pin);let d=a.length();
  if(E.sled&&d<10.5)E.sledHitched=true;
  if(!E.sled){E.sledHitched=false;chain.visible=false;E.sledForce=0}
  if(!E.sledHitched){
   // The released sled coasts to rest under friction at its pan.
   let vel=hypot(sv.x,sv.z);
   if(vel>.001){
    sv.multiplyScalar(max(0,1-dt*(2.8+3.8*lim(travel/85.3))/vel));p.addScaledVector(sv,dt);p.y=g(p.x,p.z);
    for(let o of wheels)o.rotation.x+=vel*dt/.465;
    targets.Sled.position.copy(p).y+=1.01
   }
   return
  }
  if(d>16){chain.visible=false;E.sledHitched=false;return}
  let speed=hypot(sv.x,sv.z),load=lim(travel/85.3),drag=.44+load*3.5;
  let f=lim(88*(d-1.28)+7*(((m.vx||0)-sv.x)*a.x+((m.vz||0)-sv.z)*a.z)/max(.01,d),0,48);
  if(d<1.28)f=0;
  chain.visible=d>.01;chain.scale.y=d;chain.position.copy(pin).addScaledVector(a,.5);
  a.multiplyScalar(1/max(d,.001));chain.quaternion.setFromUnitVectors(up,a);
  sv.addScaledVector(a,f*dt);sv.y=0;sv.multiplyScalar(max(0,1-dt*drag/max(.01,speed)));
  let diff=f?Math.atan2(a.x,a.z)-sled.rotation.y:0;
  sled.rotation.y+=lim(Math.atan2(sin(diff),cos(diff))*2.8,-1.6,1.6)*dt;
  p.addScaledVector(sv,dt);p.y=g(p.x,p.z);travel+=speed*dt;ballast.position.z=-1.69+load*3.4;
  m.v-=dt*f*.34*(x*a.x+z*a.z);m.side-=dt*f*.22*(z*a.x-x*a.z);
  E.sledLoad=load;E.sledTravel=travel;E.sledForce=f*880;
  wheels.forEach(o=>o.rotation.x+=speed*dt/.465);
  targets.Sled.position.copy(p).y+=1.01
 }
 const rake=group(root,17.57,g(17.57,-39.58)+.038,-39.58),shaft=group(rake);
 bake(rake,(b)=>{b(iron,0,0,0,.092,.043,.721);for(let j=-6;j<=6;j++)b(steel,.061,.055,j*.054,.029,.136,.019,-.057,0,-.39)});
 bake(shaft,(b,c,r)=>{r(umber,.046,0,0,0,1.677,0,0,true);r(iron,.065,0,0,0,.211,0,0,true);r(0xb74225,.052,1.42,0,0,1.69,0,0,true)});
 let rakeSpeed=0;
 targets.Rake.position.copy(rake.position).y+=.76;
 const mud=group(root,19.71,g(19.71,-38.01)+.016,-38.01);
 bake(mud,(b,c,r,cut,p)=>{
  c(0x9d5533,0,0,0,2.272,.043,1.238);
  c(0x6b412f,-.11,.018,0,1.724,.048,.831);
  for(let i=0;i<37;i++){
   let t=i*2.4,u=.754+sin(i*5)*.2;
   p(stone,i%3?0xa05334:0x743825,cos(t)*u,.02,sin(t)*u*.604,.22,.115,.18,0,i,.11)
  }
 });
 const clay=new T.Mesh(new T.CylinderGeometry(.5,.5,.011,16),new T.MeshPhongMaterial({color:0x806245,specular:0xffffe2,shininess:50}));
 clay.position.set(.061,.047,.052);clay.scale.set(1.242,1,.609);mud.add(clay);
 const oxford=agents[0].limbs[0].foot;
 function pd(j,k,target,dt,K=112,D=18){
  const id='rate'+k;
  let w=(j.userData[id]||0);w+=dt*((target-j.rotation[k])*K-w*D);j.rotation[k]+=dt*w;j.userData[id]=w
 }
 function pose(o,dt,t){
  const {i,hip,chest,head,body}=o,step=o.phase,run=lim(hypot(o.v.x,o.v.z)/1.8);
  const chip=i===2,toast=chip?lim((t-123.19)*1.9)*lim((126-t)*1.2):0,
    slide=o.loss>=0?lim(1.58-(t-o.loss)*.75):0,fall=o.air||o.swamped,
    angry=o.adrift?1:0;
  let support=0;
  pd(hip,'x',fall?-.84:slide*1.403+.047*run,dt,72,11);
  pd(chest,'z',.05*sin(step)*run+(fall?.43*sin(t*11):0),dt);
  head.rotation.y=chip?.38*sin(t*2):.27*sin(2*t+i)+.11*sin(step);
  head.rotation.x=chip?-.223*toast:fall?.41:-.06+.083*sin(t*3);
  for(const {s,arm,fore,thigh,calf,foot} of o.limbs){
   const power=sin(step)*s, flex=lim(-cos(step)*s);
   pd(thigh,'x',fall?-1.34+.5*power:slide*.5-.569*run*power-.33*flex*run,dt,390,29);
   pd(calf,'x',fall?.57+.42*power:.71*run*flex+.047,dt,398,32);
   const femur=hip.rotation.x+thigh.rotation.x,shin=femur+calf.rotation.x;
   if(foot.parent===calf)foot.rotation.x=-shin;
   // Plant the loaded shoe on the local terrain. Lost shoes continue to
   // support only the stocking foot. A prone actor lands on his belly.
   let dz=(-.409*sin(femur)-.387*sin(shin))*o.scale;
   const lift=(cos(femur)*.409+cos(shin)*.387)+(foot.parent===calf?.086:.052);
   const sx=sin(body.rotation.y),cz=cos(body.rotation.y),dx=.107*s*o.body.scale.x;
   const dy=chip||fall||o.adrift?0:lim((g(o.p.x+dz*sx+dx*cz,o.p.z+dz*cz-dx*sx)-o.p.y)/o.scale,-.17,.17);
   support=max(support,lift+dy);
   if(!chip&&(fall||slide>.48)){
    arm.rotation.x+=dt*9*s;arm.rotation.z=s*.48;arm.userData.ratex=0
   }else{
    if(abs(arm.rotation.x)>pi)arm.rotation.x=Math.atan2(sin(arm.rotation.x),cos(arm.rotation.x));
    const lift=chip&&s===1?toast:0;
    pd(arm,'x',chip?-.28-1.66*lift:angry?-1.98+.42*sin(11*t+s):.635*run*power,dt);
    pd(arm,'z',s*(.185+.31*lift+angry*.27),dt)
   }
   pd(fore,'x',chip&&s===1?-1.31+.78*toast:angry?-.91:-.175-run*.39,dt)
  }
  hip.position.y=fall?(o.air?.49:.402):max(.216,support);
 }
 function loseHat(o,fx,fy,fz){
  if(o.bare)return;
  root.attach(o.hat);o.bare=true;o.hw.set(fx,fy,fz)
 }
 function hatStep(o,dt){
  if(!o.bare)return;
  let h=o.hat,p=h.position,w=o.hw;
  w.y-=9.81*dt;p.addScaledVector(w,dt);h.rotation.z+=w.x*dt;h.rotation.x+=w.z*dt;
  let y=g(p.x,p.z)+.112;
  if(p.y<y){p.y=y;w.y*=-.42;w.multiplyScalar(.92)}
 }
 function start(o,x,z){
  Object.assign(o,{bare:false,loss:-1,air:false,swamped:false,adrift:false,route:0,phase:0,soaked:false});
  o.p.set(x,g(x,z),z);o.v.set(0,0,0);o.hw.set(0,0,0);o.head.add(o.hat);o.hat.position.set(0,.195,0);
  o.body.traverse(j=>{if(!j.isMesh){j.rotation.set(0,0,0);j.userData.ratex=j.userData.ratez=0}});
  o.hat.rotation.z=o.i===1?.122:-.068;
  o.body.rotation.y=o.i===2?.42:H;
  o.hip.position.y=.88;
 }
 const paths=[[24,-50],[6,-53],[-7.84,-63.93],[-16,-64]];
 function walk(o,dt,t,E){
  const {i,p,v,body}=o;
  const island=(-16)+(i?.68:-.68);
  const speed=hypot(v.x,v.z);
  if(E.blast)loseHat(o,i?2.26:-2,6.5,3.1);
  hatStep(o,dt);
  if(o.adrift){
   let h=(E.islandY??g(island,-67.5));
   // Current toward the boulder, damped by the shallows.
   v.x+=dt*(13*(island-p.x)-5*v.x);v.z+=dt*(14*(-67.5-p.z)-5*v.z);
   v.y-=9.81*dt;p.addScaledVector(v,dt);
   if(p.y<h){p.y=h;v.y=max(0,-.19*v.y)}
   o.swamped=abs(p.z+67.5)>.48;body.rotation.y+=dt*(.37*sin(t)-body.rotation.y)*4
  }else if(o.air){
   v.y-=9.81*dt;p.addScaledVector(v,dt);
   const surface=max(api.waterY??3.05,g(p.x,p.z));
   if(p.y<=surface&&v.y<0){
    o.air=false;o.soaked=true;o.swamped=true;o.dunk=t;E.splashAt=t;v.multiplyScalar(.16);v.y=0;p.y=surface-.19;
    api.sound?.('splash',p,.72)
   }
  }else{
   let tx=25.69,tz=i?-39.56:-38.04, pace=t>=67.16?(i?1.68:1.76):0;
   if(o.swamped){
    pace=0;
    if(t-o.dunk>1.22)o.swamped=false
   }
   if(t>=79.15){
    let r=paths[o.route];tx=o.route===3?island:r[0];tz=r[1]+(o.route===3?0:(i?-.42:.42));
    if(o.route<3&&hypot(tx-p.x,tz-p.z)<.241)o.route++;
    pace=(!o.swamped&&(o.route<3||t>=108.31))?2.26:0
   }
   let dx=tx-p.x,dz=tz-p.z,d=hypot(dx,dz);
   if(o.loss>=0&&t-o.loss<1.82)pace=0;
   let ramp=lim(dt*(o.loss>=0&&t-o.loss<1.82?1.72:7));
   pace=min(d*4,pace);
   if(d>.001){v.x+=(dx/d*pace-v.x)*ramp;v.z+=(dz/d*pace-v.z)*ramp}
   if(d<.025){v.x*=1-ramp;v.z*=1-ramp}
   o.phase+=dt*speed*4.95;
   if(speed>.1){
    const da=Math.atan2(v.x,v.z)-body.rotation.y;
    body.rotation.y+=dt*min(13,1/dt)*Math.atan2(sin(da),cos(da))
   }
   p.x+=v.x*dt;p.z+=v.z*dt;
   let h=g(p.x,p.z);
   if(o.route===3&&p.x<=-9&&p.x>=-23&&E.bridgeY!==undefined){
    h=E.bridgeY+.35*((p.x+16)/7)**2;
    if(E.bridgeBroken||E.bridgeDown){o.adrift=true;v.z=-2.4;v.y=-.561;E.marooned=(E.marooned||0)+1}
   }
   if(o.soaked&&p.x>25&&p.z>-49)h=max(h,(api.waterY??3.05)-.28);
   p.y+=lim(dt*25)*(h-p.y);
   if(!i&&o.loss<0&&abs(p.x-mud.position.x)<.371&&abs(p.z-mud.position.z)<.56){
    const depth=max(clay.position.y+.5*clay.scale.y*.011+mud.position.y-g(p.x,p.z),api.earth?.water?.(p.x,p.z)||0);
    const cohesion=E.clayCohesion??.81,suction=120,leverage=speed*65/.7;
    if(depth>.04&&cohesion>.6&&leverage>suction){
     o.loss=t;E.shoeAt=t;
     root.attach(oxford);oxford.position.set(p.x,mud.position.y+.113,p.z);oxford.rotation.set(.08,H,-.13);
     api.sound?.('splash',oxford.position,.42)
    }
   }
   if(i&&abs(p.x-rake.position.x)<.177&&abs(p.z-rake.position.z)<.44&&!E.rakeAt){
    rakeSpeed=14;E.rakeAt=t;api.sound?.('chain',rake.position,.36)
   }
   if(i&&E.rakeAt&&shaft.rotation.z>1.29&&abs(p.x-rake.position.x)<.385)loseHat(o,-1.28,4.32,1.35);
   if(i&&!o.soaked&&t<79&&p.x>25.359){
    const j=api.jenny?.position||api.jenny;
    if(j&&hypot(j.x-p.x,j.z-p.z)<2.16){
     // 680 N m over the contact arc, effective hoof lever .45 m.
     const launch=680*.273/(.45*69);v.set(launch*1.075,7.24,-1.91);
     E.kick=true;E.kickTime=t;o.air=true;loseHat(o,-.063,5,2);
    }
   }
  }
  pose(o,dt,t)
 }
 function reset(){
  const E=api.events;
  Object.assign(E,{chairStrike:0,chairBroken:false,kick:false,kickTime:null,shoeAt:null,rakeAt:null,splashAt:null,fizz:false,canPos:[],marooned:0,sled:false,sledHitched:false,sledForce:0,sledLoad:0,sledTravel:0});
  rakeSpeed=0;shaft.rotation.z=0;door.rotation.y=0;
  let left=agents[0].limbs[0];left.calf.add(oxford);oxford.position.set(0,-.387,0);oxford.scale.set(1,1,1);
  start(agents[0],11.61,-38.01);start(agents[1],10.86,-39.61);start(chip,-16.5,48);chip.p.y=g(-18.5,48)+.34;
  for(let o of [...agents,chip]){o.hat.scale.set(1,1,1);pose(o,.004,0)}
  fizz=broken=-1;lock=0;cursor=0;
  for(let f of bubbles)f.life=0;foam.count=0;
  for(const [i,{o,p}] of cans.entries()){o.visible=false;p.set(15.045,g(18,8)+.786+.392*(i%2),5.115+.144*(i>>1))}
  for(const {o,at} of pieces){o.position.copy(at);o.rotation.set(0,0,0)}
  travel=0;sv.set(0,0,0);chain.visible=false;
  sled.position.set(0,g(0,-25.74),-25.74);sled.rotation.y=pi;
  ballast.position.set(0,1.261,-1.69);
  wheels.forEach(o=>o.rotation.x=0);
  targets.Chip.position.copy(chip.p).y+=1.42;
  targets.Cans.position.copy(cans[0].p);targets.Fizz.position.copy(cans[3].p);
  targets.Sled.position.copy(sled.position).y+=1;
  center(0)
 }
 function center(t){
  let one=agents[0],two=agents[1];
  targets.Strangers.position.copy(one.p).add(two.p).multiplyScalar(.5).y+=1.03;
  targets.Kick.position.copy(two.p).y+=two.air?.54:1;
  targets.Shoe.position.copy(one.p).y+=one.loss<0?.591:.34;
  if(one.loss>=0&&t-one.loss<3.1)targets.Shoe.position.addScaledVector(a.copy(oxford.position).sub(targets.Shoe.position),.34);
  targets.Hats.position.copy(one.bare?one.hat.position:targets.Strangers.position)
 }
 function step(dt,t){
  if(dt>.0084){let n=Math.ceil(dt*240);for(let j=1;j<=n;j++)step(dt/n,t-dt+j*dt/n);return}
  const E=api.events;
  fizzStep(dt,t,E);fracture(dt,t,E);pull(dt,E);
  if(rakeSpeed||shaft.rotation.z>0){
   rakeSpeed-=dt*16*cos(shaft.rotation.z);shaft.rotation.z+=rakeSpeed*dt;
   if(shaft.rotation.z>1.69){shaft.rotation.z=1.69;rakeSpeed=-2.79}
   if(shaft.rotation.z<0){shaft.rotation.z=0;rakeSpeed=0}
  }
  if(t>66.94)for(const agent of agents)walk(agent,dt,t,E);
  pose(chip,dt,t);center(t)
 }
 reset();
 return {step,reset,targets,root,agents,chip,cans,ballast,sled,dispose(){root.removeFromParent?.();scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}
};
