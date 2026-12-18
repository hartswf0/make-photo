/* Iron, water and wood. Dimensions in metres. Local +Z faces the lane. */
export default function makeHollow(T,api){
 'use strict';
 const {scene,ground}=api,V=T.Vector3,P=Math.PI,TAU=2*P,{sin,cos,hypot,max,min,exp}=Math;
 let seed=104729;const rnd=()=>((seed=seed*16807%2147483647)/2147483647),unit=v=>min(1,max(0,v));
 const world=new T.Group(),targets={};world.name='Springhouse · Rocky Top';scene.add(world);
 const marker=(id,x,y,z)=>{const q=targets[id]=new T.Object3D();q.name=id;q.position.set(x,y,z);world.add(q);return q};
 // The static groups are welded at build time. Only mechanically independent parts have transforms.
 const wood=new T.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x171714,side:T.DoubleSide}),
 metal=new T.MeshPhongMaterial({vertexColors:true,shininess:48,specular:0xeacbae,side:T.DoubleSide}),
 lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
 glass=new T.MeshPhongMaterial({vertexColors:true,shininess:96,specular:0xffffff,transparent:true,opacity:.39,depthWrite:false}),
 iron=0x302b28,rust=0x623323,brass=0xe9a559,copper=0xbb552a,pewter=0x928d78;
 function indexSolid(g){
  const xyz=[],indices=[],lookup=new Map(),a=g.attributes.position;
  for(let j=0;j<a.count;j++){
   const x=a.getX(j),y=a.getY(j),z=a.getZ(j),key=x+'/'+y+'/'+z;
   if(!lookup.has(key)){lookup.set(key,xyz.length/3);xyz.push(x,y,z)}
   indices.push(lookup.get(key))
  }
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(xyz,3));out.setIndex(indices);return out
 }
 const facet=wood.clone();facet.flatShading=true;
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12),stone=indexSolid(new T.DodecahedronGeometry(1)),gem=indexSolid(new T.IcosahedronGeometry(1)),twig=new T.CylinderGeometry(1,1,1,5),up=new V(0,1,0),p=new V(),s=new V(),q=new T.Quaternion(),m=new T.Matrix4(),pt=new V(),col=new T.Color();
 let bins=new Map();
 function emit(g,tint,x,y,z,w=1,h=1,d=1,rot=null,mat=wood,vary=.15){
  let b=bins.get(mat);if(!b){b={a:[],c:[],i:[]};bins.set(mat,b)}
  const a=b.a,c=b.c,i=b.i,j=a.length/3;
  m.compose(p.set(x,y,z),rot||q.identity(),s.set(w,h,d));
  col.setHex(tint);const pos=g.attributes.position;
  for(let k=0;k<pos.count;k++){
   pt.fromBufferAttribute(pos,k).applyMatrix4(m);a.push(pt.x,pt.y,pt.z);
   let f=1-vary*rnd();c.push(col.r*f,col.g*f,col.b*f);
   if(!g.index)i.push(j+k)
  }
  if(g.index)for(let k=0;k<g.index.count;k++)i.push(j+g.index.array[k])
 }
 function done(label,x=0,y=0,z=0){
  const root=new T.Group();root.name=label;world.add(root);root.position.set(x,y,z);
  for(let [mat,b] of bins){
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.a,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeVertexNormals();
   const model=new T.Mesh(g,mat);model.castShadow=model.receiveShadow=mat===wood||mat===metal||mat===facet;root.add(model);
  }
  bins.clear();return root
 }
 const rot=(x,y=0,z=0)=>q.setFromEuler(new T.Euler(x,y,z));
 function plank(c,x,y,z,w,h,d,yaw=0,pitch=0,roll=0,mat=wood){emit(box,c,x,y,z,w,h,d,rot(pitch,yaw,roll),mat)}
 function link(c,a,b,r,mat=wood,w=0,d=0){
  let v=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length();
  emit(w?box:r<.017?twig:cyl,c,a[0]+v.x*.5,a[1]+v.y*.5,a[2]+v.z*.5,w||r,l,d||r,q.setFromUnitVectors(up,v.normalize()),mat)
 }
 function shell(c,x,y,z,profile,mat=metal,N=28){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),N);
  emit(g,c,x,y,z,1,1,1,null,mat,.23)
 }
 function pipe(c,points,r,N,mat=metal){
  const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
  emit(new T.TubeGeometry(path,N,r,6,false),c,0,0,0,1,1,1,null,mat)
 }
 function band(x,y,z,r,h,c=iron,mat=metal){shell(c,x,y,z,[[r-.017,0],[r,0],[r,h],[r-.017,h]],mat,24)}
 function keg(x,z,h,r,lid=true){
  for(let j=0;j<18;j++){
   let a=j*TAU/18;plank([0x905432,0x7d4221,0xb27744,0x945536][j%4],x+r*sin(a),h*.5,z+r*cos(a),r*.33,h,.049,a)
  }
  for(const v of [.05,.27,.71,.92])band(x,h*v,z,r+.031,h*.05,v>.7?0x353731:iron);
  emit(cyl,lid?0x99542c:0x416059,x,h*(lid?.984:.79),z,r,.025,r,null,lid?wood:metal)
 }
 // Porch. Half-barrel brazier with rolled edges, separate oven hood, coal bed and individual kernels.
 const py=ground(-18.5,48)+.34;
 for(let j=0;j<24;j++)plank([0x84512c,0xa3673e,0x97623c][j%3],(j-11.5)*.3048,-.038,0,.30,.076,3.048);
 for(let side of [-1,1]){
  plank(0x663b20,0,-.156,side*1.39,7.32,.17,.15);
  for(let j=-3;j<=3;j+=2)plank(0x726451,j,-.41,side*1.39,.28,.46,.25)
 }
 done('Cook-out • white oak decking',-18.5,py,48);
 for(let x of [-.36,.36]){
  for(let z of [-.2,.2])link(iron,[x,0,z],[x,.85,z*.8],.026);
  link(iron,[x,.24,-.2],[x,.24,.2],.016)
 }
 function half(top,x,r,len,c){
  const N=18;for(let j=0;j<N;j++){
   const a=P*(j+.5)/N,w=r*P/N;
   let y=top?.90+r*sin(a):.90-r*sin(a),z=top?-.29-r*cos(a):r*cos(a);
   plank(j%5===1?0x2f2f2b:c,x,y,z,len,.014,w*1.05,0,a-P*.5,0,metal)
  }
  for(let i of [-1,1]){
   for(let j=0;j<13;j++){
    let z=(j-6)*r/6.5,b=Math.sqrt(r*r-z*z);
    plank(c,x+i*len*.5,.90+(top?1:-1)*b*.5,(top?-.29:0)+z,.02,b,r/6.3);
   }
  }
 }
 half(false,0,.292,.93,0x181916);half(true,0,.29,.93,0x463022);
 for(let i=0;i<68;i++)emit(gem,i%3?0xd55618:0xffc161,rnd()*.83-.42,.81,rnd()*.33-.16,.05,.025,.04,null,lit);
 for(let i=-12;i<=12;i++)link(iron,[i*.036,.895,-.262],[i*.036,.895,.262],.005);
 for(let i=-2;i<=2;i++){
  let x=i*.147;link(0xc68b2a,[x,.945,-.146],[x,.945,.15],.037);
  for(let k=-8;k<=8;k++)for(let j=-3;j<=3;j++){
   let a=j*.52;emit(gem,rnd()<.085?0x8f3812:(i+j)%3?0xffbc29:0xed9616,x+.038*sin(a),.945+.04*cos(a),k*.016,.012,.012,.011,null,wood)
  }
 }
 link(0x211d19,[.36,.82,-.52],[.36,1.47,-.52],.052);band(.36,1.44,-.52,.06,.022);
 plank(0x9a6439,0,.841,.384,.84,.03,.22);
 for(let i=-1;i<=1;i++)emit(cyl,0xb93a15,i*.103,.88,.402,.044,.058,.044);
 done('Hickory • drum smoker',-20,py,48);
 marker('Smoker',-20,py+.95,48);marker('Porch',-18.5,py+.85,48);
 // Creosote poles, chipped porcelain and stranded copper. Two transverse string modes with pinned ends.
 const first=[6,ground(6,54),54],last=[24,ground(24,49),49];
 const A=[],B=[];
 for(const [i,[x,y,z]] of [first,last].entries()){
  let h=i?2.2:5.5,X=x+(i?-1.2:.73);
  link(0x38251b,[x,y-.24,z],[X,y+h,z],.142);
  plank(0x62412c,X,y+h-.48,z,.19,.21,2.55,0,i?.34:.02,0);
  for(let j=-1;j<2;j++){
   let Y=y+h-.26-(i?.34:.02)*j;
   band(X,Y,z+j,.085,.11,0x757e66);band(X,Y+.07,z+j,.106,.028,0xb7c0b0);
   (i?B:A).push(new V(X,Y+.05,z+j))
  }
  for(let j=0;j<9;j++)emit(gem,0x9c6338,X+rnd()*.18-.09,y+h,z+rnd()*.16-.08,.03,.32*rnd(),.03,rot(.1,-.1,.37));
  for(let j=0;j<6;j++)pipe(0xb35d2c,Array.from({length:16},(_,k)=>[x+.44*sin(k*.42)+j*.018,y+.09+j*.018,z+.48*cos(k*.42)]),.015,15)
 }
 done('Dead line • No bills');
 const wire=[],cables=[];
 for(let j=0;j<3;j++){
  const path=Array.from({length:42},(_,k)=>{
   let u=k/41,p=A[j].clone().lerp(B[j],u);p.y-=(j===1?2.55:2.95)*4*u*(1-u);p.y=max(ground(p.x,p.z)+.08,p.y);return p
  });
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(path),48,.022,4,false);
  const cable=new T.Mesh(g,new T.MeshPhongMaterial({color:j===1?0xbd5428:0x44261a,shininess:83,specular:0xeabe86}));
  world.add(cable);cables.push(cable);wire.push([g.attributes.position,g.attributes.position.array.slice()]);
  if(j===1)marker('Wire',...path[9].toArray())
 }
 marker('Pole',...B[1].toArray());
 // Copperwork. All site fittings are laid out relative to the centre of the boiler.
 const Y=ground(34,-108);
 for(let j=0;j<5;j++)for(let k=0;k<15;k++){
  let a=(k+j*.5)*TAU/15;if(cos(a)>.86&&j<3)continue;
  emit(stone,[0x544b3f,0x685f52,0x464440,0x7a6b57][(k+j)%4],.74*sin(a),-.04+j*.159,.74*cos(a),.218,.137,.225,rot(.1,a))
 }
 for(let i=0;i<17;i++)emit(gem,i%2?0xfe8d24:0xffc34f,rnd()*.56-.28,.08,.4+rnd()*.19,.13,.14+rnd()*.28,.13,null,lit);
 shell(copper,0,.52,0,[[.09,0],[.58,.01],[.75,.19],[.795,.51],[.77,.74],[.61,.91],[.45,1.02],[.41,1.06],[.41,1.17],[.37,1.17],[.37,.84]],metal,44);
 for(let [rad,y] of [[.79,.94],[.792,1.058],[.634,1.428]]){
  band(0,y,0,rad+.008,.038,0xa44d24);
  for(let i=0;i<36;i++){let a=i*TAU/36;emit(gem,brass,(rad+.012)*sin(a),y+.022,(rad+.012)*cos(a),.016,.019,.016,null,metal)}
 }
 band(0,1.63,0,.444,.048,0xe2c895,wood);emit(cyl,0x271509,0,1.578,0,.384,.022,.384);
 pipe(0xd87a39,[[.24,1.955,0],[.62,2.09,0],[1.47,1.56,0],[1.48,.92,0]],.043,26);
 pipe(0xdc7835,[[1.8,.948,0],[1.8,1.55,0],[2.85,1.68,0],[3.11,1.42,0],[3.15,1.14,0]],.033,26);
 keg(2.83,0,1.06,.49,false);keg(-1.56,-.53,1.08,.49,false);keg(-1.51,.59,.88,.405,false);
 const coil=Array.from({length:141},(_,i)=>[2.83+.32*cos(i*P/10),1.14-i*.0049,.32*sin(i*P/10)]);
 pipe(0xe48139,coil,.026,153);
 pipe(copper,[coil[140],[3.25,.44,.17],[3.32,.48,.75],[3.32,.41,.85]],.021,18);
 // Box joinery, embossed jar rims and floating menisci.
 const jX=3.32,jZ=.85;
 for(let j=0;j<5;j++)plank(0x96633d,jX,.078,jZ+(j-2)*.175,.78,.136,.17);
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
  let x=jX+.22*i,z=jZ+.21*j;
  shell(0xb0ebe5,x,.149,z,[[0,0],[.067,0],[.072,.016],[.072,.112],[.056,.147],[.05,.154],[.05,.175],[.045,.175],[.045,.146]],glass,18);
  shell(0x83b4ac,x,.149,z,[[.061,.007],[.065,.088],[.061,.081],[0,.081]],glass,18);
  for(let k=0;k<2;k++)band(x,.304+.011*k,z,.053,.006,0xcce4dc,glass);
  emit(gem,0xf8ffff,x+.029,.236,z+.037,.004,.005,.004,null,lit);
  if(i||j)emit(cyl,i?pewter:brass,x,.326,z,.051,.012,.051,null,metal)
 }
 for(let i of [-1,1])plank(0x794a2d,jX+i*.381,.193,jZ,.028,.19,.81);
 done('Springhouse • seven turns',34,Y,-108);
 keg(0,0,.955,.326);const drum=done('Oak doubler',35.65,Y,-108);
 shell(0xe38447,0,0,0,[[.05,0],[.43,0],[.45,.037],[.43,.084],[.23,.198],[.093,.318],[.088,.398],[0,.398]]);
 band(0,.035,0,.456,.036,brass);const cap=done('Crown',34,Y+1.69,-108);
 targets.Cap=cap;
 marker('Keg',35.65,Y+.72,-108);marker('Still',34.62,Y+1.34,-108);marker('Jar',34+jX,Y+.279,-108+jZ);
 emit(gem,0xfffdf2,0,0,0,.009,.015,.009,null,lit);const bead=done('First drop',34+jX,Y+.351,-108+jZ);
 // Split red hemlock flume. A broken trestle carries two V boards with it.
 const channel=[],h0=Y+1.29,h1=max(ground(41,-126)+1.05,h0+1.14),fall=(h1-h0)/9;
 for(let k=0;k<9;k++){
  let x=36.83+(41-36.83)*(k+.5)/9,z=-108-2*(k+.5),y=h0+fall*(k+.5),h=max(.31,y-ground(x,z));
  for(let sign of [-1,1]){
   plank(sign>0?0x704225:0x956039,sign*.087,.066,0,.244,.047,2.08,0,Math.atan(fall*.5),sign*.74);
   plank(0x65452a,sign*.203,-h*.51,.03,.093,h+.19,.097);
   plank(0x885432,sign*.154,-.217,0,.06,.56,.085,0,0,-sign*.53)
  }
  plank(0x9e754a,0,-.036,.01,.65,.09,.13);
  const support=done('V • '+k,x,y,z);
  plank(0x67a39b,0,.09,0,.15,.016,2.08,0,Math.atan(fall*.5),0,metal);
  const stream=done('Spring • '+k,x,y,z);
  stream.rotation.y=support.rotation.y=-Math.atan(4.17/18);
  channel.push({support,stream,x,y,z,h,omega:0,broken:false})
 }
 marker('Flume',40.7,h1-.16,-125);
 // Maize. A folded midrib and two tapering half-blades per phytomer.
 const corn=[],soilHeight=[2.8,.321];
 function maize(x,z,ridge){
  let h=soilHeight[+ridge],trunk=ridge?.008:.024;const rows=ridge?2:4;
  for(let row=0;row<rows;row++){
   for(let k=-2;k<=2;k++){
    let f=k*.56+(rnd()-.5)*.13,l=-row*.73,dy=ground(x+f,z+l)-ground(x,z),L=h*((!row&&!k)?1:(.882+.115*rnd())),yaw=rnd()*TAU;
    const stem=ridge?0xc8a244:0x668224;
    emit(cyl,stem,f,dy+L*.477,l,trunk,L*.961,trunk);
    for(let j=0;j<5;j++){
     let a=j*TAU/5;
     link(0x8a722f,[f,dy+L*.063,l],[f+L*.064*sin(a),dy-.015,l+L*.064*cos(a)],trunk*.4);
     link(0xd6ad56,[f,dy+L*.93,l],[f+L*.043*sin(a),dy+L*(.968+rnd()*.032),l+L*.043*cos(a)],trunk*.24)
    }
    if(!ridge){
     let a=rot(.072,.35,-.31);
     emit(gem,0xf5bb34,f+.092,dy+.569*L,l+.091,.075,.22,.074,a);
     emit(gem,0x749128,f+.054,dy+.528*L,l+.07,.089,.213,.078,a);
     emit(gem,0xa3481b,f+.145,dy+.65*L,l+.105,.033,.086,.032,a)
    }
    const attr=[],idx=[],cc=[];
    for(let j=0;j<14;j++){
     const phi=yaw+j*P+.5*rnd(),u=sin(phi),v=cos(phi),width=(.15+.85*sin((1+j)*P/16)),tone=ridge?[0xd0ab51,0xada04a,0xa6853e]:[0x506719,0x698c20,0x8eac37,0x7e9223];
     col.setHex(tone[j%tone.length]);
     for(let b=0;b<=6;b++){
      let t=b/6,d=L*.283*t**1.49*width,alt=dy+L*(.045+.059*j+.15*sin(t*2.99)+t*(j/14-.48)*.19),w=L*.021*(.01+sin(t*P)**.65)*width;
      for(let a=-1;a<=1;a++){
       attr.push(f+u*d+v*a*w,alt+(a?a*.22:-.23)*w,l+v*d-u*a*w);
       let lum=(.67+t*.43)*(1+a*.095);
       cc.push(col.r*lum,col.g*lum,col.b*lum);
       const n=attr.length/3-1;
       if(b&&a>-1)idx.push(n-4,n-3,n,n-4,n,n-1)
      }
     }
    }
    let b=bins.get(wood),j0=b.a.length/3;b.a.push(...attr);b.c.push(...cc);for(const i of idx)b.i.push(j0+i)
   }
   const bunch=done(ridge?'Slate • sweetcorn':'Silt • Hickory King',x,ground(x,z),z);
   corn.push({bunch,x,z:z-row*.73,row,fold:0})
  }
  marker(ridge?'RidgeCorn':'Corn',x,ground(x,z)+h*.59,z+.031)
 }
 maize(22,-26,false);maize(14,-152,true);
 // Slate bedding and a narrow talus chute, open onto the last spring trestle.
 function slatePatch(x,z,n,w,l){
  for(let j=0;j<n;j++){
   const X=x+(rnd()-.5)*w,Z=z+(rnd()-.5)*l,r=(.05+rnd()**2*(w>8?2.7:.75));
   emit(stone,[0x424147,0x484955,0x786c61,0x5b5353][j%4],X,ground(X,Z)-r*.047,Z,r*1.44,r*(.14+rnd()*.26),r,rot(.21,.21+.35*rnd(),.18),facet)
  }
  done('Anakeesta • talus')
 }
 slatePatch(14,-152,55,6,5);slatePatch(38,-144,43,7,8);
 for(let j=0;j<6;j++)slatePatch(j%2?-24:21,-170-j*16,30,38,18);
 const axis=(41-38)/16;
 for(let i=0;i<22;i++)for(let sign of [-1,1]){
  const x=38+i*.703*axis+sign*1.51,z=-142+i*.703;
  emit(stone,i%3?0x544e50:0x45404c,x,ground(x,z)+.017,z,.69,.67*(1+rnd()),1.03,rot(.19,-.24,.32*sign),facet)
 }
 done('Anakeesta • flanks');
 const ledge=ground(38,-142);
 emit(stone,0x4f4b4a,0,0,0,.725,.712,.76,rot(.31,-.5,.2));
 for(let j=0;j<9;j++)emit(stone,j%4?0x635c56:0x827e7b,0,(j-4)*.108,0,.81-.02*(j-4)**2,.13,.72-.018*(j-4)**2,rot(.035,-.46,.078),facet);
 const rock=done('2 t • foliated slate');targets.Rock=rock;
 // A hydraulic ripper at the lip of the cut. The driver exerts torque through its hinge.
 link(0xc98019,[0,0,0],[0,-1.7,.59],0,wood,.387,.305);
 link(iron,[0,.14,-.32],[0,-.77,-.074],.14,metal);
 link(pewter,[0,-.67,-.13],[0,-1.51,.25],.07,metal);
 link(iron,[-.78,-1.71,.603],[.78,-1.71,.603],.142,metal);
 for(let i=-2;i<=2;i++){
  plank(0xb77214,.29*i,-1.824,.659,.227,.35,.28,0,-.29,0);
  plank(0xa7a095,.29*i,-2.022,.746,.14,.184,.225,0,-.49,0,metal)
 }
 link(0xe49c1f,[0,.02,0],[-.15,1.38,-2.73],0,wood,.45,.35);
 link(iron,[-.36,0,0],[.36,0,0],.176,metal);
 const ripper=done('Ridge • hydraulic ripper',38,ledge+2.65,-143.66);
 // Bedrock-anchored hydraulic plant. Two inclined guides carry the arm journal.
 const by=ground(38,-146.42);
 for(let side of [-1,1]){
  let x=.73*side;
  plank(iron,x,.21,0,.35,.38,2.1);
  for(let j=-5;j<=5;j++)plank(0x45433e,x,.398,j*.188,.395,.033,.134);
  link(0xca8317,[x,.44,-.61],[.225*side,ledge+4.02-by,.16],0,wood,.225,.27);
  link(iron,[x,.44,.65],[.225*side,ledge+3.96-by,.16],.088,metal);
  link(0x433626,[x,.45,-.83],[x,1.32,-.83],.058,metal)
 }
 plank(0xbf7615,0,.816,-.18,1.36,.82,1.39);
 plank(iron,.477,.97,.522,.329,.317,.031);
 for(let i=0;i<7;i++)plank(0x2a261a,-.39+i*.08,.95,.515,.034,.28,.03);
 link(iron,[-.42,ledge+4.012-by,.16],[.42,ledge+4.012-by,.16],.242,metal);
 done('Ridge • power pack',38,by,-146.42);
 marker('Tooth',38,ledge+.78,-142.91);
 // Sparks, fire and translucent hickory in one sorted-by-life particle stream.
 const count=228,pa=new Float32Array(3*count),pc=new Float32Array(3*count),ps=new Float32Array(count),pg=new T.BufferGeometry();
 for(const [key,a,n] of [['position',pa,3],['tint',pc,3],['diameter',ps,1]])pg.setAttribute(key,new T.BufferAttribute(a,n));
 const pm=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float diameter;attribute vec3 tint;varying vec3 ink;
   void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(diameter*625./max(.01,-v.z),1.,128.);ink=tint;}`,
  fragmentShader:`varying vec3 ink;void main(){float d=length(gl_PointCoord-.5)*2.;
    if(d>1.) discard;gl_FragColor=vec4(ink,(1.-d*d)*(1.-d*d));}`
 });
 const haze=new T.Points(pg,pm);haze.frustumCulled=false;haze.renderOrder=6;world.add(haze);
 function dot(i,x,y,z,r,red,green,blue){
  ps[i]=r;pa[3*i]=x;pa[3*i+1]=y;pa[3*i+2]=z;pc[3*i]=red;pc[3*i+1]=green;pc[3*i+2]=blue
 }
 const shards=Array.from({length:76},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0}));
 let flashRate=0,next=0,fxSeed=781;
 function fx(){return (fxSeed=fxSeed*16807%2147483647)/2147483647}
 function spark(x,y,z,f,dt){
  flashRate+=f*dt;
  while(flashRate>=1){
   flashRate--;const a=shards[next++%76];
   a.x=x+(fx()-.5)*1.12;a.y=y;a.z=z;
   a.vx=(fx()-.5)*8;a.vy=1+fx()*4.1;a.vz=fx()*3.3-.5;a.life=.45+fx()*.53
  }
 }
 function particles(dt,t,e){
  for(let i=0;i<shards.length;i++){
   let a=shards[i];if(a.life<=0)continue;
   a.life-=dt;a.vy-=9.81*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;
   const h=ground(a.x,a.z)+.008;
   if(a.y<h){a.y=h;a.vy=Math.abs(a.vy)*.48;a.vx*=.8;a.vz*=.8}
   let l=unit(a.life*5);dot(i,a.x,a.y,a.z,.154*l,2.7*l,.62*l,.18*l)
  }
  for(let i=76;i<104;i++){
   let u=(i*.289+t*.45)%1;
   dot(i,-19.64+.31*u+sin(i*2+t)*u*.134,py+1.46+u*1.17,47.48+.19*cos(i+t)*u,.17+u*.33,.029*(1-u),.039*(1-u),.049*(1-u))
  }
  for(let i=104;i<123;i++){
   let u=(i*.317+t*1.75)%1;
   dot(i,34+.253*sin(i*8),Y+.10+u*.37,-107.39,.51-u*.21,.23*(1-u),.085*(1-u),.024)
  }
  for(let i=123;i<144;i++){
   let u=(i*.331+t*1.412)%1,v=unit((e.flake-32)/49);
   dot(i,36.84+.391*cos(i),Y+.94+u*.78,-108+.391*sin(i)+u*.22,.3+u*.56,.087*v*(1-u),.103*v*(1-u),.13*v*(1-u))
  }
  if(e.blast&&t>=e.blastTime&&t-e.blastTime<2.8){
   for(let i=144;i<count;i++){
    const u=(t-e.blastTime)/(1.45+.91*sin(i*.33)**2);
    const r=(.67+sin(i*7)*.61)*Math.sqrt(u)*3.37;
    const fade=unit(1-u),hot=unit(2-3*u);
    dot(i,34+r*cos(i*2.33),Y+1.84+(2+cos(i)*1.45)*u*3,-108+r*sin(i*2.33),.93+u,fade*(.64+hot*.39),fade*(.21+.19*hot),fade*(.053+1.04*unit(1-7*u)))
   }
  }
  if(e.blast&&t-e.blastTime>=2.8)pc.fill(0,144*3);
  for(let k in pg.attributes)pg.attributes[k].needsUpdate=true
 }
 // Actuators are requests. Force, heat, stored pressure and collisions own the outcomes.
 const vel=new V(),spin=new V(),rv=new V(),state={};
 const strikePt=new V(0,-2.095,.78),mouth=new V(),pivot=ripper.position.clone();
 function shear(part,e){
  if(part.broken||e.braced&&!e.cut)return;
  part.broken=true;part.omega=1.9;e.flumeBroken=true;
  for(const seg of channel)if(seg.z>=part.z)seg.stream.visible=false
 }
 function freeRock(e,impulse){
  if(e.rolling)return;
  rv.set(axis*impulse/2000,0,impulse/2000);e.rolling=true
 }
 function stepRock(dt,t,e){
  let p=rock.position;
  if((e.strike||e.pry)&&!e.rolling){
   // Stroke under the cylinder's down pressure. Contact arrests descent at the slate seam.
   let force=unit((.45-state.stroke)*11)*3.5;
   state.v+=(force-state.v*4)*dt;state.stroke+=dt*state.v;
   ripper.position.y=pivot.y-state.stroke;
   ripper.rotation.x=-.143+.198*cos(2.7*t);
   mouth.copy(strikePt).applyQuaternion(ripper.quaternion).add(ripper.position);
   let contact=max(ground(mouth.x,mouth.z)+.077,ledge+.685);
   if(mouth.y<=contact){
    state.stroke-=contact-mouth.y;ripper.position.y+=contact-mouth.y;
    mouth.y=contact;state.v=max(0,-state.v*.1);e.sparks=true;
    spark(mouth.x,mouth.y,mouth.z,130,dt);
    if(e.pry&&p.distanceTo(mouth)<1.42)freeRock(e,2960)
   }
   targets.Tooth.position.copy(mouth)
  }
  if(!e.rolling||state.wedged&&e.braced)return;
  const gx=ground(p.x+.5,p.z)-ground(p.x-.5,p.z),gz=ground(p.x,p.z+.5)-ground(p.x,p.z-.5);
  const inChute=p.z< -125;
  if(inChute){
   const grade=(gz+axis*gx)/(1+axis*axis);
   rv.z+=(-7.007*grade-rv.z*1.078)*dt;
   rv.x=axis*rv.z;
  }else{
   rv.x+=(-7.007*gx-rv.x*1.7)*dt;
   rv.z+=(-7.007*gz-rv.z*1.7)*dt
  }
  p.x+=dt*rv.x;p.z+=dt*rv.z;
  p.y=ground(p.x,p.z)+.661;
  rock.rotation.x+=dt*rv.z/.708;rock.rotation.z-=dt*rv.x/.708;
  for(let part of channel){
   if(part.broken||Math.abs(part.z-p.z)>1.05||Math.abs(part.x-p.x)>1)continue;
   if(2000*hypot(rv.z,rv.x)>830){
     if(e.braced){rv.set(0,0,0);state.wedged=true;return}
     shear(part,e);rv.multiplyScalar(.43);rv.x+=.35
   }
  }
 }
 function heat(dt,t,e){
  const fuel=unit(e.firebox??1);
  e.boiler+=dt*(fuel*4.2-.061*(e.boiler-17));
  const evaporate=max(0,e.boiler-78.37);
  e.flake+=dt*(e.flumeBroken?(96-e.flake)*.91*fuel:(11-e.flake)*4);
  const cool=unit((e.boiler-e.flake)/(e.boiler-11))*(e.radiator?2:1);
  const flow=e.blast?0:evaporate*.009*cool;
  e.jarYield+=dt*flow;
  state.phase+=dt*TAU*min(3.4,1.8+evaporate*.118);
  e.thump=(e.blast?0:unit(evaporate*.28))*(.74+.26*(e.sub||0))*exp(-5*(1-cos(state.phase)));
  state.drop=(state.drop+flow*dt*26)%1;
  bead.visible=flow>.009;bead.position.y=Y+.392-.154*state.drop**2;
  drum.scale.set(1+.022*e.thump,1-.006*e.thump,1+.022*e.thump);
  if(!e.blast){
   e.pressure=max(101.32,e.pressure+dt*(4.32*evaporate-4.29*evaporate*cool-16*flow));
   if(e.pressure>185){
    e.blast=true;e.blastTime=t;
    vel.set(.758,23.5,.543);spin.set(5.28,2.31,7.75);
    
   }
  }else if(!state.stuck){
   e.pressure+=dt*(101.32-e.pressure)*8;
   vel.y-=9.81*dt;cap.position.addScaledVector(vel,dt);
   cap.rotation.x+=dt*spin.x;cap.rotation.y+=dt*spin.y;cap.rotation.z+=dt*spin.z;
   const p=cap.position,y=ground(p.x,p.z)+.197;
   if(p.y<y){
    p.y=y;vel.y*=-.32;vel.x*=.67;vel.z*=.67;spin.multiplyScalar(.42);
    if(vel.length()<.165){e.pressure=101.32;state.stuck=true}
   }
  }
 }
 function respond(e,dt){
  const tip=api.tip?.();
  if(tip){
   if(tip.z< -138&&tip.y<=ground(tip.x,tip.z)+.09){
    spark(tip.x,tip.y,tip.z,122,dt);e.sparks=true;
    if(tip.distanceTo(rock.position)<1.44)freeRock(e,4610)
   }
   if(tip.x>35&&tip.z< -106)for(let part of channel)if(Math.abs(part.z-tip.z)<1.45&&Math.abs(tip.x-part.x)<.87&&tip.y<part.y+.6)shear(part,e)
  }
  if((e.cut||(e.sever&&!e.pry))&&!e.flumeBroken)shear(channel[8],e);
  if(tip&&!e.salvageWire&&tip.z>47&&tip.z<56){
   for(const [att] of wire)for(let i=0;i<att.count;i+=5){
    const j=i*3,a=att.array;
    if(hypot(tip.x-a[j],tip.y-a[j+1],tip.z-a[j+2])<.39)e.salvageWire=true
   }
  }
  for(const rig of api.rigs||[]){
   if(rig.baled)continue;
   if(Math.abs(rig.v)>1.15&&hypot(rig.x-34,rig.z+108)<1.94&&!e.flumeBroken&&!e.braced){
    shear(channel[0],e);rig.v*=.73
   }
   if(rig.x>35&&rig.z< -106&&rig.z> -128)for(let part of channel){
    if(!part.broken&&Math.abs(part.z-rig.z)<1.4&&Math.abs(rig.x-part.x)<1.13&&Math.abs(rig.v)>.32){shear(part,e);rig.v*=.72}
   }
   if(rig.z< -138&&hypot(rock.position.x-rig.x,rock.position.z-rig.z)<1.9&&Math.abs(rig.v)>.35){freeRock(e,2000*min(6,Math.abs(rig.v)));rig.v*=.8}
   for(let row of corn)if(Math.abs(row.x-rig.x)<2.05&&Math.abs(row.z-rig.z)<1.24)row.fold=1.25
  }
 }
 function visual(t){
  let a=TAU*(t-4.1)*123.05/60,accent=.63+.77*(api.events.mid||0);
  for(let i=0;i<wire.length;i++){
   let [att,rest]=wire[i],x=att.array,f=sin(a+i)*.109,g=.052*cos(2*a-i);
   for(let k=0;k<=48;k++){
    const u=P*k/48,h=accent*(f*sin(u)+g*sin(2*u));
    for(let j=k*15+1;j<k*15+15;j+=3)x[j]=rest[j]+h
   }
   att.needsUpdate=true
  }
  if(api.events.salvageWire)for(let cable of cables)cable.visible=false;
  for(let row of corn)row.bunch.rotation.z=row.fold+.021*sin(1.8*t+.7*row.row)+.01*sin(a+row.row)
 }
 function step(dt,t){
  let e=api.events;
  if(!Number.isFinite(t))t=state.t+dt;
  state.t=t;
  stepRock(dt,t,e);heat(dt,t,e);
  state.lag+=dt;
  if(state.lag>=1/60){
   respond(e,state.lag);particles(state.lag,t,e);visual(t);state.lag=0
  }
  if(e.flumeBroken)for(let part of channel)if(part.broken&&part.support.rotation.z<1.48){
   part.omega+=dt*9.81*sin(part.support.rotation.z+.09)/max(.25,part.h);
   part.support.rotation.z=min(1.48,part.support.rotation.z+dt*part.omega);
   part.support.position.y=part.y-part.h*(1-cos(part.support.rotation.z));
   part.support.position.x=part.x-.54*part.h*sin(part.support.rotation.z)
  }
 }
 function reset(){
  const e=api.events||(api.events={});
  Object.assign(e,{strike:false,pry:false,sever:false,sparks:false,flumeBroken:false,rolling:false,blast:false,blastTime:0,pressure:101.32,boiler:85.8,flake:11,jarYield:0,thump:0,salvageWire:false});
  Object.assign(state,{t:0,drop:0,phase:0,lag:0,stuck:false,wedged:false,v:0,stroke:0});
  for(let cable of cables)cable.visible=true;
  for(let part of channel){
   part.support.position.set(part.x,part.y,part.z);part.support.rotation.z=0;part.omega=0;part.broken=false;part.stream.visible=true
  }
  for(let row of corn)row.fold=0;
  for(let a of shards)a.life=0;
  flashRate=next=0;fxSeed=781;pc.fill(0);ps.fill(0);
  rv.set(0,0,0);rock.position.set(38,ledge+.661,-142);rock.rotation.set(0,0,0);
  cap.position.set(34,Y+1.69,-108);cap.rotation.set(0,0,0);ripper.position.copy(pivot);ripper.rotation.x=0;
  targets.Tooth.position.set(38,ledge+.78,-142.91);
  heat(0,0,e);particles(0,0,e);visual(0)
 }
 reset();
 return {step,reset,targets,world,soilHeight}
};
