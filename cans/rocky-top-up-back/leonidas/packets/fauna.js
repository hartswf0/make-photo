/* Upper Little River. Units in metres, +Z rostral, +Y dorsal.
   Each animal owns a single weighted pelt including face, ears, paws & claws. */
export default function makeRockyTopFauna(T,api){
 const {scene,ground}=api,{sin,cos,abs,PI,exp,max,min,hypot}=Math,V=T.Vector3,M=T.Matrix4,tau=PI*2,ev=api.events||(api.events={});
 const clamp=x=>max(0,min(1,x)),gauss=(u,v)=>exp(-u*u-v*v),sp=x=>Math.sign(x)*Math.pow(abs(x),.83),mix=(a,b,s)=>a+(b-a)*s;
 const targets={},patch=new T.Group();patch.name='Little River natural history';scene.add(patch);
 const group=(parent,x=0,y=0,z=0)=>{let a=new T.Group();parent.add(a);a.position.set(x,y,z);return a};
 const mesh=(p,g,c,x=0,y=0,z=0)=>{let a=new T.Mesh(g,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.59}));p.add(a);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a};
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
 const wire=(p,c,r,pts)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new V(...q))),Math.max(6,4*pts.length),r,6,false),c);
 const root=(name,x,z)=>{let g=targets[name]=group(patch,x,ground(x,z),z);g.name=name;return g};
 const shade=(c,q)=>{let a=new T.Color(c);if(+T.REVISION<152)a.lerp(a.clone().convertSRGBToLinear(),.27);return a.multiplyScalar(q)};
 function refine(R,n){
  let path=new T.CatmullRomCurve3(R.map(([x,y,z])=>new V(x,y,z)),false,'centripetal'),Q=[];
  for(let i=0;i<=(R.length-1)*n;i++){
   let j=Math.min(R.length-2,Math.floor(i/n)),p=path.getPoint(i/(n*(R.length-1))),k=i/n-j;
   let q=[p.x,p.y,p.z];
   for(let l=3;l<=7;l++){
    let val=m=>{let r=R[Math.max(0,Math.min(m,R.length-1))];return r[l]??(l===5?r[4]:0)};
    let a=val(j-1),b=val(j),c=val(j+1),d=val(j+2);
    q.push(Math.max(0,b+.5*k*(c-a+k*(2*a-5*b+4*c-d+k*(3*(b-c)+d-a)))));
   } Q.push(q)
  }return Q
 }
 const ink=0x141217,ivory=0xffedcf;
 function anatomy(parent){
  let pos=[],color=[],idx=[],fur=[],skin=[],weight=[],uv=[];
  // Convention: rings progress toward +Z, or toward -Y for legs.
  function loft(R,paint,joint=0,hair=0,vert=false,N=12,n=2,sculpt){
   let base=pos.length/3,Q=refine(R,n),end=Q.length-1;
   for(let k=0;k<Q.length;k++){
    let [x,y,z,w,h,d,tw,bw]=Q[k],f=k/end;
    let c=k===0||k===end;
    for(let i=0;i<(c?1:N);i++){
     let a=i*tau/N,u=c?0:sp(cos(a)),v=c?0:sp(sin(a)),r=sculpt?sculpt(u,v,f,x,y,z):1;
     let b=(v>0?h:d)*r*v;
     pos.push(x+u*w*r*(1-(v>0?tw:bw)*v*v),y+(vert?0:b),z+(vert?b:0));
     let C=shade(typeof paint==='function'?paint(u,v,f,x,y,z):paint,.87+.1*v+.074*sin(a*13+f*993));
     color.push(C.r,C.g,C.b);uv.push(i/N,f);
     let j=typeof joint==='function'?joint(u,v,f,x,y,z):joint;
     if(typeof j==='number')j=[j,j,0];
     let blend=clamp(j[2]);skin.push(j[0],j[1],0,0);weight.push(1-blend,blend,0,0);
     fur.push(typeof hair==='function'?hair(f,v,z):hair);
    }
    if(k>0)for(let i=0;i<N;i++){
     let p=base+1+(k-2)*N,q=p+N,m=(i+1)%N;
     if(k===1)idx.push(base,q+m,q+i);
     else if(k===end)idx.push(p+i,p+m,q);
     else idx.push(p+i,p+m,q+i,p+m,q+m,q+i)
    }
   }
  }
  function bead(x,y,z,w,h,d,c,b=0,N=10){
   loft([[-1,0],[-.65,.75],[0,1],[.65,.75],[1,0]].map(([a,s])=>[x,y,z+a*d,s*w,s*h]),c,b,0,false,N,1)
  }
  function build(num,shells=0,gloss=.76){
   let geo=new T.BufferGeometry(),F=T.Float32BufferAttribute;
   for(let [k,arr,n] of [['position',pos,3],['color',color,3],['furLength',fur,1],['uv',uv,2],['skinWeight',weight,4]])geo.setAttribute(k,new F(arr,n));
   geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();geo.boundingSphere.radius*=2.4;
   let bones=Array.from({length:num},()=>{let b=new T.Bone();b.matrixAutoUpdate=false;parent.add(b);return b}),rig=new T.Skeleton(bones,bones.map(()=>new M())),layers=[];
   let base=new T.MeshStandardMaterial({vertexColors:true,roughness:gloss});
   if(+T.REVISION<=128)base.skinning=true;
   for(let i=0;i<=shells;i++){
    let mat=i?base.clone():base;
    if(i){
     mat.onBeforeCompile=s=>{
      s.uniforms.coatLayer={value:i/shells};
      s.vertexShader='uniform float coatLayer;attribute float furLength;varying float vHair;varying vec3 vCoat;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       vHair=furLength;vCoat=position;vec3 transformed=position+normal*furLength*coatLayer+vec3(.05,-.58,-.24)*furLength*coatLayer*coatLayer;`);
      s.fragmentShader='uniform float coatLayer;varying float vHair;varying vec3 vCoat;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec3 seed=floor(vCoat*vec3(560.,502.,447.));float hair=fract(sin(dot(mod(seed,317.),vec3(1.17,24.5,6.6)))*1271.1);
       if(vHair<.0004||hair<.42+.55*coatLayer)discard;
       diffuseColor.rgb*=.9+coatLayer*coatLayer*.54;`)
     };
     mat.customProgramCacheKey=()=> 'hollowcoat3';
    }
    let a=new T.SkinnedMesh(geo,mat);parent.add(a);a.bind(rig,new M());a.receiveShadow=true;a.castShadow=!i;layers.push(a)
   }
   function lod(dist){for(let i=1;i<layers.length;i++)layers[i].visible=dist<18||dist<42&&i%2===0}
   return {bones,lod,m:bones.map(b=>b.matrix),base}
  }
  return {loft,bead,build}
 }
 function pose(m,p,q,rx=0,ry=0,rz=0){m.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));let v=new V(...p).applyMatrix4(m);m.setPosition(q[0]-v.x,q[1]-v.y,q[2]-v.z);return m}
 function mammal(name,x,z,S) {
  const node=root(name,x,z),frame=group(node),{bead,loft,build}=anatomy(frame);
  const mink=name==='Mink',bear=name==='Bear',wamp=name==='Wampus',cat=!bear&&!mink;
  const body=mink?0x573327:bear?0x34292b:wamp?0x633929:0xc37c45,black=0x211d21,belly=mink?0x865948:cat?0xe4ae72:0x483634;
  const fur=mink?.012:bear?.046:wamp?.034:.017,sz=mink?.293:bear?1:wamp?1.18:.95;frame.scale.set(sz,S*sz,sz);
  const trunk=mink?.15:bear?.29:wamp?.285:.19,hip=-.45,chest=.38;
  const rings=[
   [-.776,.65,.01,0],[-.70,.662,.65,.19],[-.56,.695,.95,.26],[-.4,.702,1,.29],[-.18,.69,.86,cat?.18:.242],
   [.04,.678,.94,.27],[.246,.698,1,.309],[.39,.74,.96,.314],[.54,.765,.69,.237],[.64,.826,.56,.17],
   [.714,.857,.64,.171],[.82,.842,.586,.155],[.89,.815,.405,.107],[.975,.796,.337,.084],[1.04,.803,0,0]
  ].map(([z,y,w,h],i)=>[0,y,z,w*trunk,h*(mink?.62:cat?.80:1),h*(mink?.68:1.05),.17,i<9?.29:.08]);
  const joints=z=>{let h=6*clamp((z+.48)/1.17);return [Math.floor(h),Math.ceil(h),h%1]};
  const bump=(u,v,f,x,y,z)=>{
   let d=(c,a,r,b)=>gauss((z-c)/r,(v-a)/b);
   return 1+abs(u)*(.19*d(.345,.55,.115,.46)+.12*d(.46,-.22,.106,.51)-.108*d(.213,.23,.072,.68)+.026*d(.076,.08,.27,.53)*cos(76*z)+.08*d(-.21,.62,.21,.31)-.157*d(-.18,-.27,.145,.5)+.14*d(-.452,.45,.101,.37)+.1*d(-.522,-.42,.116,.42)+.108*d(.812,-.25,.06,.32)+.152*d(.803,.36,.071,.25)-.17*d(.892,.22,.05,.39))
  };
  loft(rings,(u,v,f,x,y,z)=>{
   if(bear&&z>.874)return 0xc6996a;
   if(z>.826&&v<-.27||z>.47&&v<-.62&&mink||bear&&z>.379&&z<.545&&v<-.79)return ivory;
   if(wamp&&(z<-.35||sin(26*z+v*4)>.54&&v>-.12))return black;
   return v<-.48?belly:body
  },(u,v,f,x,y,z)=>joints(z),(f,v,z)=>fur*(z>.864?.08:z<.53?1:.56),false,28,3,bump);
  let muzzle=mink?.082:cat?.102:.122;
  bead(0,.822,1.017,muzzle*.57,.038,.04,ink,6);
  bead(0,.838,1.045,muzzle*.31,.009,.008,0x907766,6);
  for(let d of [-1,1]){
   let ex=d*trunk*(mink?.46:.411),ey=.871,ez=.875;
   // Eyelid stripe and facing eye with inset iris, pupil and sky catchlight.
   bead(ex,ey,ez,.041,.034,.029,black,6,14);
   bead(ex+d*.014,ey,ez+.015,.024,.023,.021,wamp?0xffb21a:cat?0xe2d073:0x99541f,6,16);
   bead(ex+d*.023,ey,ez+.029,cat?.009:.014,.02,.011,0x090c13,6);
   bead(ex+d*.028,ey+.011,ez+.037,.0064,.0064,.005,0xffffff,6);
   let earZ=.739,edge=d*trunk*.54,rad=cat?.078:mink?.049:.072;
   loft([[edge+d*(cat?.059:0),cat?1.209:mink?1.015:1.097,earZ,0,0],[edge+d*.03,cat?1.092:mink?.984:1.078,earZ,rad*(cat?.62:.8),.033],[edge,mink?.938:1.018,earZ,rad,.044],[edge,.925,earZ,rad*.82,.021],[edge,.89,earZ,0,0]],(u,v,f)=>v>.633&&f<.68?0xbd7a64:black,6,fur*.4,true);
   if(wamp)for(let i=-2;i<=2;i++)loft([[edge+d*(.09+i*.011),1.288-abs(i)*.039,.66,0,0],[edge+d*.049,1.151,.712,.02,.016],[edge+d*.026,1.115,.723,0,0]],black,6,0,true,6,1);
   if(!bear){
    bead(d*.046,.778,.964,.057,.04,.069,ivory,6);
    for(let k=0;k<6;k++)loft([[d*(.188+.032*k),.752+.015*k,.882,0,0],[d*.14,.792+.006*k,.99,.002,.002],[d*.059,.766+k*.009,1.009,0,0]],ivory,6,0,false,5,2)
   }
  }
  bead(0,.731,.921,.071,.021,.089,black,6);bead(0,.714,.93,.063,.02,.082,cat?ivory:belly,28);bead(0,.729,.988,.038,.011,.054,0xd47770,28);
  let legs=[];
  for(let front of [false,true])for(let side of [-1,1]){
   let flat=bear||wamp&&!front,a=7+legs.length*4,Y=front?.756:.69,Z=front?chest:hip,X=side*trunk*.748;
   let u=front?-.112:.137,v=front?.046:-.099,b=flat?.097:front?.153:.219,r=flat?.113:cat?.086:.074;
   let A=[X,Y,Z],B=[X,Y*.56,Z+u],C=[X,b,Z+v],D=[X,.051,Z+.026];
   legs.push({front,side,a,A,B,C,D,flat});
   let stations=[[X,Y+.102,Z,0,0],[X,Y-.033,Z,r*1.32,r*1.59],[X,Y*.705,Z+u*.64,r*1.13,r*1.32],[...B,r*.82,r*.92],
    [X,(Y*.56+b)/2,Z+.5*(u+v),r*.662,r*.718],[...C,r*.526,r*.592],[...D,r*.63,r*.74],[X,.018,Z+.04,0,0]];
   loft(stations,(u,v,f)=>f>.71?black:body,(u,v,f)=>{
    let l=f*7;return l<1.7?[front?4:0,a,clamp((l-.23)/1.36)]:l<4?[a,a+1,clamp(l-2.5)]:l<5.85?[a+1,a+2,clamp(l-4.54)]:[a+2,a+3,clamp(l-5.53)]
   },fur*.62,true,14,3,(u,v,f)=>1+.115*gauss((f-.204)/.12,(v-.22)/.78)-.114*gauss((f-.615)/.09,(v+.39)/.49));
   bead(X,.048,Z+.052,r*.89,.045,flat?.14:.097,black,a+3);
   let fingers=flat||mink?5:4;
   for(let i=0;i<fingers;i++){let q=i-(fingers-1)/2,xx=X+q*r*.366,zz=Z+(flat?.176:.133)-.012*abs(q);
    bead(xx,.034,zz,.024,.031,.047,body,a+3);
    loft([[xx,.05,zz+.013,0,0],[xx,.045,zz+.042,.009,.012],[xx,.014,zz+.066,0,0]],0x987b61,a+3,0,false,6,1)
   }
  }
  let len=bear?.132:mink?1.056:1.208;
  loft(Array.from({length:12},(_,i)=>{let k=i/11,w=(i===0||i===11)?0:bear?.068:.039+.021*k;return [0,.694-.4*sin((1-k)*1.84)*(bear?.24:1),-.607-len*(1-k),w,w]}),(u,v,f)=>f<.26?black:body,(u,v,f)=>{let k=4*clamp(1-f);return [23+Math.floor(k),23+Math.ceil(k),k%1]},fur,false,12,2);
  let {bones,m,lod,base}=build(29,bear?10:8,mink?.24:.84);
  for(let l of legs)bones[l.a].name=(l.front?'B_SCAPULA':'B_FEMUR')+(l.side>0?'_R':'_L');
  let phase=0;
  function act(dt,t,speed,rear,air,sway,swim,attack){
   let dist=api.camera?.position.distanceTo(node.position)??0;lod(dist);frame.visible=true;
   
   let bound=mink&&speed>1.094&&!swim,F=swim?197/60:bound?3.46:max(.41,speed/(sz*1.38));
   phase=(phase+dt*F)%1;
   let cycle=tau*phase,move=clamp(speed/(sz*.68)),flex=air?-.39:bound?.4*sin(cycle):.05*move*sin(cycle),breath=.009*sin(t*2.85);
   for(let i=0;i<7;i++){
    let s=i/6,z=-.48+1.17*s,p=[0,.7,z],q=[.005*sin(t*2+i),.7+breath+.095*sin(s*PI)*flex/.4,z];
    let rx=flex*(s-.5)*1.39+(i===6?.13*sin(t*3)+rear*.92:0),ry=i===6?.164*sin(t*1.57):0;
    pose(m[i],p,q,rx,ry,0)
   }
   pose(m[28],[0,.754,.86],[0,.754,.86],.2+.18*sin(4*t));m[28].premultiply(m[6]);
   frame.rotation.order='ZXY';frame.rotation.z=sway;frame.rotation.x=-rear*1.29;
   frame.position.z=hip*sz*(1-cos(frame.rotation.x))-.6*sz*S*sin(frame.rotation.x);
   frame.position.y=(.6*S*(1-cos(frame.rotation.x))+hip*sin(frame.rotation.x))*sz+(bound?.031*abs(sin(cycle)):0);
   for(let limb of legs){
    let {front,side,a,A,B,C,D,flat}=limb;
    let u=(phase+(side>0?.5:0)+(front?(bear?.12:.48):0))%1;
    let f=sin(tau*u),lift=max(0,-f),step=move*(.23*cos(u*tau)),delta=front&&cat?.085*max(0,f)*move:0;
    let l1=hypot(B[1]-A[1],B[2]-A[2]),l2=hypot(C[1]-B[1],C[2]-B[2]);
    let P=A.slice(),E=D.slice();P[1]+=delta;P[2]-=.043*move*f;
    E[2]+=step;E[1]+=.145*move*lift;
    if(front&&attack&&side<0){E[1]+=.48*attack;E[2]+=.52*attack}
    if(air){E[2]+=front?.31:-.32;E[1]+=.19}
    if(!air&&!swim&&!rear&&!attack){
     const yaw=node.rotation.y,cy=cos(yaw),sy=sin(yaw),p=node.position;
     let gx=p.x+sz*(E[2]*sy+E[0]*cy),gz=p.z+sz*(E[2]*cy-E[0]*sy);
     if(u<.5&&move>.01){
      if(!limb.lock||hypot(limb.x-gx,limb.z-gz)>.19*sz){limb.lock=1;limb.x=gx;limb.z=gz}
      E[2]+=((limb.x-gx)*sy+(limb.z-gz)*cy)/sz;
      gx=limb.x;gz=limb.z
     }else limb.lock=0;
     E[1]+=min(.32,max(-.055,(ground(gx,gz)-p.y)/(sz*S)))+.015*lift*move
    }
    if(rear){
     if(front){E[2]-=rear*.276;E[1]+=rear*.323}
     else{
      E[2]=hip-.546*sin(rear*1.29)+.026*cos(rear*1.29);
      E[1]=.60-.546*cos(rear*1.29)-.026*sin(rear*1.29)
     }
    }
    if(swim){E[2]+=front?.33*f:-.5;E[1]+=.3}
    let wristA=(air?.5:.21*lift*move)*(front?1:-1);
    let Q=new V(...C).sub(new V(...D)).applyAxisAngle(new V(1,0,0),wristA).add(new V(...E)).toArray();
    let dy=Q[1]-P[1],dz=Q[2]-P[2],R=min(l1+l2-.0001,max(abs(l1-l2)+.0001,hypot(dy,dz)));
    let k=Math.atan2(dz,-dy)+(front?-1:1)*Math.acos(clamp((l1*l1+R*R-l2*l2)/(2*l1*R)));
    let K=[P[0],P[1]-l1*cos(k),P[2]+l1*sin(k)];
    const dir=(A,B)=>Math.atan2(B[2]-A[2],A[1]-B[1]);
    pose(m[a],A,P,dir(A,B)-k);pose(m[a+1],B,K,dir(B,C)-dir(K,Q));pose(m[a+2],C,Q,wristA);pose(m[a+3],D,E,.22*lift*move+(front?0:rear*1.29));
   }
   for(let j=0;j<5;j++){let z=-.607-j*len/5;pose(m[23+j],[0,.68,z],[0,.68,z],.058*sin(t*3-j*.7)+.07*air,.109*sin(t*2-j*.66));if(j)m[23+j].premultiply(m[22+j])}
  }
  return {node,frame,act,bones,clearPhase(){phase=0;for(let limb of legs)limb.lock=0}}
 }
 // Riffle studio. Main hero stays full density. All rings and eye inlays share skin weights.
 const glen=group(patch,16.5,ground(16.5,-15),-15),plates=anatomy(glen);
 function slab(x,y,z,r,h){
  plates.loft([[x,y+h,z,0,0],[x+.03*r,y+h*.83,z,.67*r,.52*r],[x,y+h*.31,z,r,.9*r],[x,y-h,z,r*.93,r*.89],[x,y-h*1.15,z,0,0]],(u,v,f)=>f<.31?0x587632:f<.4?0x4f5632:f<.6?0x54535a:0x726a62,0,0,true,16,3,(u,v,f)=>1+.081*sin(u*9+v*3+z)+.034*sin(u*29+v*12))
 }
 slab(0,.111,0,.542,.145);
 slab(-.92,.018,.21,.475,.054);
 // A narrow bed of running water around the stone. Depth follows live hydraulic head when wet.
 const film=new T.PlaneGeometry(3.14,2.07,32,23);film.rotateX(-PI/2);
 const waterSurface=mesh(glen,film,new T.MeshPhongMaterial({color:0x478982,shininess:130,specular:0xebe4bd,transparent:true,opacity:.71,depthWrite:false}),-.623,0,.15);
 waterSurface.castShadow=false;
 function riffle(t){
  const a=film.attributes.position;
  let depth=api.earth?.water(15.6,-14.79)||0;
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),z=a.getZ(i),b=1-x*x*.402-z*z*.94;
   a.setY(i,min(.104+min(depth,.08),.15*b)+min(.015,max(0,b)*.043)*sin(37*z+4*x-t*8)*cos(15*x+3*t))
  }
  a.needsUpdate=true;film.computeVertexNormals()
 }
 for(let i=0;i<22;i++){let a=i*2.4,s=.75+.19*cos(i);slab(-.45+s*sin(a),-.011,s*cos(a),.054+.112*abs(sin(i)),.074)}
 for(let i=0;i<96;i++){
  let a=i*2.4,r=.204+.102*sin(i*3.19),x=r*cos(a),z=r*sin(a);
  plates.loft([[x+.015*sin(i),.262+.013*sin(i*.71),z,0,0],[x,.229,z,.004,.002],[x,.175,z,0,0]],i%3?0x79942d:0xaaac38,0,0,true,4,1)
 }
 plates.build(1);
 const radio=root('Radio',16.5,-15);radio.position.y=glen.position.y+.256;
 const skin=anatomy(radio),olive=0x758e28,moss=0x3d5d23,gold=0xfbbb39,bel=0xf7d771;
 skin.loft([[-.134,.059,.001,.001],[-.104,.058,.049,.036],[-.068,.055,.063,.044],[-.026,.062,.071,.051],[.016,.077,.066,.054],[.052,.091,.069,.045],[.082,.096,.062,.037],[.11,.091,.047,.025],[.129,.088,.026,.014],[.14,.088,.001,.001]]
 .map(([z,y,w,r])=>[0,y,z,w,r,r,.17,.03]),(u,v,f)=>v<-.44?(f>.7?bel:ivory):v<-.38?0x452c1f:sin(54*u+f*187)*sin(19*v+13*f)>.57?0x4b6226:olive,(u,v,f)=>[0,1,clamp((f-.38)*4)],0,false,36,4,(u,v,f)=>1+.089*gauss((abs(u)-.767)/.14,(f-.79)/.173)+.012*cos(25*f+u*37));
 // Paired tympana, gold-ringed pupils, dorsolateral folds, jointed hands & feet.
 for(let d of [-1,1]){
  const X=.043*d;
  skin.bead(X,.126,.081,.024,.028,.026,moss,1,26);
  skin.bead(.066*d,.09,.036,.006,.019,.019,0x3e3821,1,22);
  skin.bead(.07*d,.09,.036,.003,.015,.015,0xb89950,1,22);
  skin.bead(d*.061,.102,.108,.002,.002,.002,ink,1);
  skin.loft([[-.119,.073,.026],[-.086,.087,.039],[-.019,.106,.043],[.039,.116,.052],[.08,.147,.042]].map(([z,y,x])=>[x*d,y,z,.004,.004]),0xc9bd52,[0,1,.45],0,false,8,3);
  skin.loft([[.04*d,.077,.056,0,0],[.061*d,.056,.035,.017,.017],[.082*d,.037,.018,.013,.013],[.081*d,.014,.058,.011,.008],[.081*d,.008,.082,0,0]],olive,0,0,true);
  skin.loft([[.042*d,.078,-.145,0,0],[.064*d,.071,-.099,.03,.028],[.077*d,.058,-.061,.033,.027],[.085*d,.038,-.022,.026,.019],[.083*d,.029,-.006,0,0]],(u,v,f)=>v>.6?olive:moss,0,0,false,16,3);
  skin.loft([[.066*d,.023,-.149,0,0],[.087*d,.025,-.115,.014,.014],[.098*d,.039,-.059,.018,.016],[.086*d,.034,-.017,.013,.013],[.078*d,.028,-.01,0,0]],0x94a244,0,0,false,12,2);
  for(let leg=0;leg<2;leg++){
   let x=(leg?.078:.081)*d,z=leg?-.127:.055;
   skin.loft([[x,.016,z-.013,0,0],[x,.018,z,.014,.01],[x,.007,z+.023,.017,.005],[x,.003,z+.027,0,0]],bel);
   for(let i=0;i<(leg?5:4);i++){
    let s=i-(leg?2:1.5),x1=x+d*(s*.016+(leg?.024:0)),z1=z+(leg?.082:.067)-abs(s)*.008;
    skin.loft([[x,.012,z,0,0],[x+.3*(x1-x),.009,z+.015,leg?.009:.005,.005],[x+.77*(x1-x),.006,z1-.011,leg?.007:.003,.003],[x1,.004,z1,0,0]],bel,0,0,false,8,2);skin.bead(x1,.004,z1,.005,.003,.006,0xbc9731)
   }
  }
 }
 skin.loft(Array.from({length:12},(_,i)=>{let k=i/11;return [0,.086+.003*sin(k*PI),.139-k*k*.112,.068*sin(k*PI/2),.001,.001]}).reverse(),ink,1,0,false,16,2);
 let frogSkin=skin.build(2,0,.28);
 const lids=[];
 for(let d of [-1,1]){
  let eye=group(radio,d*.052,.132,.096);eye.rotation.y=d*.59;
  let iris=anatomy(eye);
  iris.bead(0,0,0,.019,.019,.013,0x241d0c,0,32);
  iris.bead(0,0,.005,.0168,.0168,.01,gold,0,32);
  for(let i=0;i<50;i++){
   let u=i*tau/50,r=.0133+.0014*sin(i*8.1);
   iris.bead(r*cos(u),r*sin(u),.011,.0011,.0012,.001,i%2?0x8e5614:0xffed92,0,5)
  }
  iris.bead(0,0,.013,.014,.007,.005,0x100f09,0,26);
  iris.bead(-.006,.004,.017,.003,.003,.002,0xfffeee);
  iris.bead(.004,.002,.018,.0016,.0016,.0012,0xfffeee);
  let b=iris.build(1,0,.04);
  b.base.clearcoat=1;
  lids.push(eye)
 }
 const sac=group(radio,0,.06,.081),pouch=anatomy(sac);
 pouch.loft(Array.from({length:11},(_,k)=>[0,.018*cos(k*PI/10),0,.023*sin(k*PI/10),.022*sin(k*PI/10)]),(u,v,f)=>f>.72?0xffdca1:0xffc347,0,0,true,24,2);
 const throat=pouch.build(1);
 const membrane=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.21,clearcoat:1,transparent:true,opacity:.925});
 if(+T.REVISION<=128)membrane.skinning=true;
 // Transmission would force a second full-scene framebuffer on mobile.
 if(api.transmission)membrane.transmission=.45;
 sac.children.find(a=>a.isMesh).material=membrane;
 let tongue=wire(radio,0xc04141,.004,[[0,.087,.13],[.004,.088,.162],[-.001,.106,.224]]);tongue.visible=false;
 // Old field microphone, worn enamel band, brass grille and shielded copper return.
 const mic=group(radio,.125,.008,.128),chrome=new T.MeshStandardMaterial({color:0xebdbc3,metalness:.42,roughness:.24});
 mic.rotation.y=-.77;
 const tin=(p,r,h,y,c)=>mesh(p,new T.CylinderGeometry(r,r*.99,h,26),c,0,y,0);
 tin(mic,.027,.008,.004,ink);tin(mic,.0039,.084,.044,chrome);tin(mic,.007,.022,.071,0x8c3d1a);
 let mike=group(mic,0,.111,0);mike.rotation.z=-.13;
 tin(mike,.018,.055,0,chrome);tin(mike,.0185,.015,-.016,0xa52012);
 for(let i=0;i<7;i++)tin(mike,.0182,.002,.025-i*.005,0x2c2c32);
 for(let k of [-1,1])box(mike,chrome,k*.018,.007,0,.003,.04,.004);
 const battery=group(radio,-.185,-.008,-.104);battery.rotation.y=.32;
 box(battery,0x242632,0,.044,0,.148,.091,.082);box(battery,0x3b3b36,0,.088,0,.157,.013,.086);
 box(battery,0xdf9934,0,.044,.041,.11,.048,.002);
 for(let i=-2;i<=2;i++)box(battery,0x242632,i*.017,.044,.043,.009,.022,.002);
 for(let d of [-1,1]){
  let t=tin(battery,.008,.016,.103,d>0?0xc22f11:ink);t.position.x=d*.054
 }
 wire(radio,0xa84e21,.002,[[.125,.018,.129],[.149,.004,.08],[.147,.001,-.098],[-.081,.009,-.18],[-.13,.112,-.115]]);
 wire(radio,ink,.002,[[-.236,.11,-.087],[-.282,.011,-.102],[-.412,-.071,-.115],[-.672,-.227,.14]]);
 const salam=root('Hellbender',15.6,-14.79),newt=anatomy(salam);salam.position.y=glen.position.y+.076;salam.rotation.y=.43;
 const band=(u,v,f)=>sin(f*94+u*43)*cos(12*u-27*f)>.38?0x493225:0x85634b;
 newt.loft([[-.36,0,0],[-.322,.01,.023],[-.214,.019,.037],[-.13,.045,.033],[-.02,.059,.038],[.094,.052,.034],[.14,.061,.026],[.181,.076,.032],[.23,.067,.027],[.26,0,0]]
 .map(([z,w,h])=>[0,.04,z,w,h]),band,(u,v,f)=>[Math.floor(f*4),Math.ceil(f*4),(f*4)%1],0,false,26,4);
 for(let d of [-1,1]){
  newt.bead(d*.047,.063,.209,.006,.005,.007,ink,4);
  for(let j=0;j<3;j++)newt.loft(Array.from({length:36},(_,k)=>[d*(.051+.009*sin(k*2+j)),.024+.011*j+.006*sin(k),-.155+.008*k,.016,.005]),j===0?0xab875d:0x715742,(u,v,f)=>[1,3,f],0,false,7,1);
  for(let z of [-.124,.121]){
   let b=z<0?1:3;
   newt.loft([[d*.1,.012,z-.07,0,0],[d*.093,.014,z-.051,.011,.012],[d*.094,.025,z,.016,.017],[d*.028,.04,z+.02,0,0]],band,b);
   for(let j=-2;j<=2;j++)newt.loft([[d*(.095+.009*j),.004,z-.083,0,0],[d*(.095+.005*j),.008,z-.067,.004,.004],[d*.092,.011,z-.044,0,0]],0x956e59,b,0,false,6,1)
  }
 }
 let riverSkin=newt.build(5,0,.21);
 const bear=mammal('Bear',32,-109,1),wampus=mammal('Wampus',-26,-162,.98),cougar=mammal('Cougar',-21,-69,.864),mink=mammal('Mink',19,-21,.71);
 // The wandering spanner belongs to the angler until the mink's jaws reach it.
 const wrench=group(patch);wrench.name='10 mm • drop forged';
 box(wrench,chrome,0,0,0,.13,.007,.013);
 mesh(wrench,new T.TorusGeometry(.014,.004,6,20),chrome,-.073,0,0).rotation.x=PI/2;
 mesh(wrench,new T.TorusGeometry(.014,.005,6,20,4.76),chrome,.073,0,0).rotation.set(PI/2,0,.755);
 const bank=group(patch,19,ground(19,-21),-21);
 const pipe=new T.MeshStandardMaterial({color:0x704738,roughness:.47,side:T.DoubleSide});
 const axis=Math.atan2(7.62,-15.84);bank.rotation.y=axis;
 let tube=mesh(bank,new T.CylinderGeometry(.166,.159,.72,28,1,true),pipe,0,.154,0);tube.rotation.x=PI/2;
 for(let d of [-1,1])mesh(bank,new T.TorusGeometry(.166,.014,6,28),0x644232,0,.154,d*.35);
 const wheel=root('CragTire',-18.13,-162);
 let rubber=new T.MeshStandardMaterial({color:0x1d1d24,roughness:.89});
 mesh(wheel,new T.TorusGeometry(.3,.111,9,30),rubber);
 for(let i=0;i<24;i++){let a=i*tau/24;box(wheel,rubber,.399*sin(a),.399*cos(a),0,.075,.034,.168).rotation.z=-a}
 const bubbles=Array.from({length:7},(_,i)=>mesh(patch,new T.IcosahedronGeometry(.024+.019*sin(i),1),new T.MeshPhysicalMaterial({color:0xffda8c,transparent:true,opacity:.53,roughness:.07,clearcoat:1})));
 // Hero movement. The snatch, paw collision and chair break require spatial contact.
 let last=-1,drift=new V(),previousHand=new V(),lastWheel=0,drop=0,go=false;
 function reset(){
  Object.assign(ev,{theftTime:-100,chairStrike:0,wrenchOwner:'Raccoon',pawImpulse:0,boundAt:0,tipsy:0,leap:0});
  for(let a of [bear,wampus,mink,cougar])a.clearPhase();
  wheel.position.set(-18.13,ground(-18.13,-162)+.415,-162);
  wheel.rotation.z=0;drift.set(0,0,0);last=-1;lastWheel=0;drop=0;go=false;salam.position.z=-14.79
 }
 function minkStep(dt,t){
  let p=mink.node.position;
  let hand=api.raccoonHand??previousHand.set(26.7,3.28,-36.95);
  if(!hand.x||!Number.isFinite(hand.y))hand=previousHand.set(26.7,3.28,-36.95);
  // The same run-up length is used if the angler climbs the alder.
  let ang=Math.atan2(hand.x-19,hand.z+21),dist=hypot(hand.x-19,hand.z+21),
   elapsed=max(0,t-28.08),a=elapsed<1?-.88+.55*elapsed+elapsed*elapsed: .67+2.55*(elapsed-1),
   speed=elapsed===0?0:min(2.55,.55+2*elapsed);
  // At 30.48 a creek-bank cut reveals the second half of the pursuit.
  if(t>=29.08){
   // After threading the culvert, sprint toward the angler with a continuous acceleration.
   let r=clamp((t-29.08)/2.588),extra=dist-.236-.67-2.55*2.588;
   a=.67+2.55*2.588*r+extra*r*r*(3-2*r);
   speed=t<31.668?2.55+6*r*(1-r)*extra/2.588:1.73
  }
  if(t>=31.668)a+=Math.min(8.8,(t-31.668)*1.73);
  let x=19+sin(ang)*a,z=-21+cos(ang)*a;
  if(t>=31.668){let ramp=clamp((t-31.668)*2);x+=ramp*min(3.7,t-31.668)*.39;ang+=ramp*.52}
  if(t>35.21){
   let align=clamp((t-35.21)/1.3);
   x=mix(x,30.3+2.68*sin((t-35.21)*.38),align);z=mix(z,-42+1.24*cos((t-35.21)*.38),align);ang=Math.atan2(2.68*cos((t-35.21)*.38),-1.24*sin((t-35.21)*.38));speed=.947
  }
  let g=ground(x,z),wet=(api.earth?.water(x,z)??0)>.092||t>32.65&&hypot((x-35)/11,(z+42)/8)<.97;
  let h=wet?max(g,api.waterY-.122):g;
  h=mix(h,max(hand.y-.156,h),clamp(1-abs(t-31.668)*3));
  p.set(x,h,z);mink.node.rotation.y=ang;
  mink.act(dt,t,speed,0,0,0,wet,0);
  const jaw=new V(.004,.154,.286).applyAxisAngle(new V(0,1,0),ang).add(p);
  if(ev.wrenchOwner==='Raccoon'&&jaw.distanceTo(hand)<.232){
   ev.wrenchOwner='Mink';ev.theftTime=t;api.sound?.('chain',jaw,.2)
  }
  const stole=ev.wrenchOwner==='Mink';
  wrench.position.copy(stole?jaw:hand);wrench.rotation.set(.1,ang,stole?.2*sin(t*18):-.13);
  if(speed>1.094&&!ev.boundAt)ev.boundAt=speed;
  ev.minkGait=wet?'swim':speed>1.094?'half-bound':'walk';ev.swimHz=wet?197/60:0;
 }
 function felids(dt,t){
  let elapsed=clamp((t-36.57)/1.326),time=elapsed*1.326,x=-26+6*elapsed,z=-162;
  let y0=ground(-26,z),y1=ground(-20,z),surface=ground(x,z);
  let up=(y1-y0)/1.326+9.81*1.326/2;
  let arc=max(surface,y0+up*time-.5*9.81*time*time);
  let airborne=arc>surface+.021;
  let play=clamp(1-abs(t-38.675)/.249),loaded=clamp(1-abs(t-36.55)/.289);
  wampus.node.rotation.y=PI/2;wampus.node.position.set(x,arc,z);
  wampus.act(dt,t,airborne?4.52:loaded,0,+airborne,0,false,play+loaded*.34);
  ev.leap=x+26;
  let hand=new V(x+1.012+.653*play,arc+.14+.54*play,z+.179);
  if(hand.distanceTo(wheel.position)<.548&&play>.31&&!ev.pawImpulse){
   let contact=ev.pawImpulse=24.5*6.23*play;drift.set(contact/24.5,2.47,.1);lastWheel=t;api.sound?.('impact',wheel.position,.55)
  }
  if(ev.pawImpulse&&t-lastWheel<8){
   let p=wheel.position;drift.y-=9.81*dt;p.addScaledVector(drift,dt);wheel.rotation.z-=drift.x*dt/.412;
   let y=ground(p.x,p.z)+.415;if(p.y<y){p.y=y;drift.y*=-.43;drift.x*=Math.pow(.82,dt)}
  }
  let s=clamp((t-36.75)/1.28),xx=-21+6*s,u=1.28*s;
  cougar.node.position.set(xx,max(ground(xx,-69),mix(ground(-21,-69),ground(-15,-69),s)+4.905*u*(1.28-u)),-69);
  cougar.node.rotation.y=PI/2;cougar.act(dt,t,s>0&&s<1?4.69:0,0,s>0&&s<1?1:0,0,0)
 }
 function bearStep(dt,t){
  // Scent brings the bear to the open oak vessel. The pressure release starts a downhill flight.
  let p=bear.node.position,raid=clamp((t-32.4)*.66),rear=clamp(1.38-abs(t-34.805)*1.32);
  const snare=Number.isFinite(ev.blastTime)&&ev.blast?ev.blastTime:106;
  let run=clamp((t-snare)/max(1,124.346-snare)),slope=sin(PI*run),yaw=PI/2;
  let x=31.33-1.44*(1-raid),z=-107.4;
  let stolen=clamp((t-35.9)*.38);ev.tipsy=stolen;
  if(t>snare){
   x=mix(31.33,-13.4,run)+.46*stolen*sin(t*2.64)*slope;z=mix(-107.4,44.7,run);yaw=-.285+.09*sin(t*2.64)
  }
  let dist=hypot(x+13.4,z-44.7);
  if(dist<.712&&ev.tipsy>.4&&!ev.chairStrike){ev.chairStrike=145;drop=t;api.sound?.('crack',p,.76)}
  let fallen=ev.chairStrike?clamp((t-drop)*2.42):0;
  p.set(x,ground(x,z)+1.12*fallen,z);
  bear.node.rotation.set(.14*stolen*sin(3*t)*(1-fallen),yaw,fallen*PI,'YXZ');
  bear.act(dt,t,run>0&&run<1?7.32:raid<1&&raid>0?.91:0,rear,0,.162*sin(t*tau*.42)*stolen,0,fallen*.69);
  for(let i=0;i<bubbles.length;i++){
   let b=bubbles[i],s=(t*.864+i/bubbles.length)%1;
   b.visible=stolen>.62&&s<.81&&fallen<.998;
   if(b.visible)b.position.set(x+sin(yaw)*1.06+.161*sin(i*4+s*6),p.y+.85+s*.662,z+cos(yaw)*1.06+.22*cos(i*8+s*6))
  }
 }
 function step(dt,t){
  if(!Number.isFinite(t))return;
  if(t<last)reset();dt=max(0,Math.min(.1,dt||0));last=t;
  if(t===0||!api.camera||api.camera.position.distanceTo(glen.position)<16||t<4.1||t>168)riffle(t);
  let song=Number.isFinite(ev.sub)?clamp(ev.sub):.18+.08*sin(t*13),mid=Number.isFinite(ev.mid)?clamp(ev.mid):.5;
  let chest=ev.sacRadius=1+1.35*song;sac.scale.set(chest,chest,chest);
  sac.position.y=.058-.004*song+.003*mid*sin(9*t);
  for(let eye of lids)eye.scale.y=1-.97*gauss(((t+.21)%3.58-.96)/.068,0);
  pose(frogSkin.m[1],[0,.075,.052],[0,.075+.00086*sin(3*t),.052],.018*sin(t*4),0,0);
  tongue.visible=(t+1.84)%4.68<.018;
  for(let i=0;i<5;i++){
   let z=-.36+i*.147;pose(riverSkin.m[i],[0,.04,z],[0,.04,z],0,.077*sin(5.8*t+i*1.32));
   if(i)riverSkin.m[i].premultiply(riverSkin.m[i-1])
  }
  if((ev.flood||ev.coverLost)&&!go)go=t;
  if(go)salam.position.z=-14.79+.085*clamp((t-go)/.04);
  minkStep(dt,t);felids(dt,t);bearStep(dt,t)
 }
 reset();step(0,0);
 return {step,reset,targets,rigs:{bear,wampus,mink,cougar},patch,dispose(){patch.removeFromParent?.();scene.remove(patch);const d=new Set();patch.traverse(a=>{for(let k of ['material','geometry','skeleton'])if(a[k])d.add(a[k])});d.forEach(x=>x.dispose?.())}}
};
