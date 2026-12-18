export default function makeFauna(T,api){
 const {scene,ground}=api,V=T.Vector3,{sin,cos,abs,PI:pi,max,min}=Math,tau=pi*2;
 let seed=194321;const R=()=>((seed=seed*16807%2147483647)-1)/2147483646,cl=x=>min(1,max(0,x)),s=(a,b,t)=>{let k=cl((t-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,t)=>a+(b-a)*t;
 function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 const root=group(scene),F={root,ducks:[]};root.name='Riffle, pen and forest';
 const tones={},mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:17,specular:0x10100c}),wet=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:48,specular:0x373328}),black=0x110f14,ivory=0xffecbb,gold=0xeeba56,green=0x87aa39,olive=0x416823,sym=[-1,1];
 const sp=(v,p)=>Math.sign(v)*abs(v)**p;
 function kit(){
  let pos=[],col=[],ix=[];
  function v(x,y,z,c,k=1){let a=tones[c]||(tones[c]=new T.Color(c).lerp(new T.Color(c).convertSRGBToLinear(),.84));pos.push(x,y,z);col.push(a.r*k,a.g*k,a.b*k)}
  function ring(n,h,fn){
   let b=pos.length/3;
   for(let i=0;i<=h;i++)for(let j=0;j<n;j++){
    let a=tau*j/n;
    fn(i/h,cos(a),sin(a),j,i);
    if(i<h){let u=b+i*n+j,w=b+i*n+(j+1)%n;ix.push(u,w,u+n,w,w+n,u+n)}
   }
  }
  function loft(c,A,n=18,m=3,p=1,X=0){
   let paths=A[0].map((_,j)=>new T.SplineCurve(A.map((a,i)=>new T.Vector2(i,a[j]))));
   let z,y,w,h;
   ring(n,(A.length-1)*m,(t,x,u,j)=>{
    if(!j)[z,y,w,h]=paths.map(a=>a.getPoint(t).y);
    let a=X+sp(x,p)*max(.00001,w),b=y+sp(u,p)*max(.00001,h);
    v(a,b,z,typeof c=='function'?c(a,b,z,u,t):c,.91+.09*u)
   })
  }
  function oval(c,x,y,z,w,h,d,p=1,n=12){ring(n,Math.ceil(n*.57),(t,a,b)=>{let u=sp(sin(t*pi),p);v(x+w*u*sp(a,p),y+h*u*sp(b,p),z-d*sp(cos(t*pi),p),c,.92+.08*b)})}
  function tube(c,A,n=9,m=3){
   let path=new T.CatmullRomCurve3(A.map(a=>new V(...a))),a,b,q,r;
   ring(n,(A.length-1)*m,(t,x,y,j,i)=>{
    if(!j){
     q=path.getPoint(t);let d=path.getTangent(t);
     a=(a||new V(abs(d.x)<.86?1:0,abs(d.x)<.86?0:1,0));b=new V().crossVectors(d,a).normalize();a=new V().crossVectors(b,d);
     let k=min(A.length-2,Math.floor(i/m));r=mix(A[k][3],A[k+1][3],i/m-k)
    }
    const P=q.clone().addScaledVector(a,x*r).addScaledVector(b,y*r);
    v(P.x,P.y,P.z,typeof c=='function'?c(t,x,y):c)
   })
  }
  function finish(parent,material=mat){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();let o=new T.Mesh(g,material);o.castShadow=o.receiveShadow=true;parent.add(o);return o
  }
  return {oval,loft,tube,finish,v,ring}
 }
 function build(g,fn,m){let k=kit();fn(k);return k.finish(g,m)}
 let frog=F.frog=group(root),radio=F.radio=group(root),rock=group(root),head=group(frog,0,.165,.023);
 frog.name='Cool Radio Frog';radio.name='Valve portable';
 build(rock,k=>{
  k.ring(96,53,(t,x,y,j,i)=>{
   let r=(1+.033*sin(j*.44)+.022*sin(j*.23)+.01*R())*(1-t**4);
   k.v(.16+.64*r*x,-.52+.525*(1-(1-t)**3)-.006*R(),.42*r*y,t>.65?[0x566a23,0x81842d,0x314517,0x334613][Math.floor(4*R())]:t>.4?0x484535:0x3c3940,.7+.32*R())
  });
  for(let i=0;i<1360;i++){
   let a=R()*tau,r=Math.sqrt(R())*.89,x=.16+.63*r*cos(a),z=.4*r*sin(a);
   let h=.011*R()-.006-.013*r**6;
   k.tube([olive,0x617120,0x455114,0x8b9329][i%4],[[x,-.022,z,.009],[x,h,z,.006],[x+.003,h+.013*R(),z-.003,.0001]],4,1)
  }
  for(let i=0;i<520;i++){
   let a=R()*tau,r=.65+.33*R(),x=.16+.63*r*cos(a),z=.4*r*sin(a);
   if(z>.21&&abs(x-.16)<.38)continue;
   let h=.024*R()+(z<0?.08:0)*R();
   k.tube([olive,green,0x9d933d,0x9fbc47][i%4],[[x,-.039,z,.008],[x,h*.4-.01,z,.006],[x+.015*sin(i),h,z+.012*cos(i),.0002]],4,1)
  }
 });
 const hide=(x,y,z,u)=>u<-.25?0xe6d994:u<-.08?0xb9ca56:sin(81*x+sin(z*33))*cos(51*z+y*29)>.52?olive:sin(x*53+z*28)>.6?0x769832:green;
 build(frog,k=>{
  k.loft(hide,[[-.218,.07,.003,.001],[-.16,.085,.101,.068],[-.065,.103,.128,.103],[.032,.115,.116,.102],[.112,.119,.066,.057],[.129,.131,.001,.001]],36,5);
  for(let d of sym){
   k.tube((t,x,y)=>sin(t*27)>0?olive:0x568024,[[d*.06,.055,-.141,.032],[d*.146,.085,-.084,.065],[d*.193,.086,-.023,.052],[d*.207,.058,-.04,.033],[d*.183,.022,-.172,.023],[d*.156,.015,-.218,.016],[d*.207,.012,-.133,.008]],15,6);
   k.tube((t,x,y)=>y<-.5?0xede29a:green,[[d*.073,.15,.011,.037],[d*.145,.087,-.019,.027],[d*.149,.06,.025,.025],[d*.129,.018,.122,.015],[d*.135,.011,.134,.013]],16,5);
   for(let i=-1;i<=2;i++){
    let x=d*(.127+.029*i),z=.212-.013*abs(i);
    k.tube(0xaac245,[[d*.13,.013,.126,.012],[d*(.13+.013*i),.012,.155,.007],[x,.007,z,.004]],8);
    k.oval(0xdac95e,x,.008,z,.009,.005,.012)
   }
  }
 },wet);
 const throat=build(frog,k=>k.oval(0xffda6f,0,0,0,.09,.068,.076,1,32),wet);throat.position.set(0,.11,.089);
 build(head,k=>{
  k.loft(hide,[[-.125,.002,.001,.001],[-.066,.031,.111,.073],[.012,.049,.152,.083],[.088,.042,.141,.072],[.145,.033,.093,.038],[.167,.032,.035,.023],[.171,.032,.001,.003]],50,6);
  for(let d of sym){
   k.oval(olive,d*.087,.098,.053,.062,.066,.068,1,24);
   k.oval(0x3c3114,d*.039,.072,.144,.009,.005,.007);
   k.tube(0x34201b,[[0,.021,.172,.002],[d*.044,.021,.166,.003],[d*.092,.022,.147,.003],[d*.134,.027,.108,.004],[d*.147,.04,.071,.002]],8,5);
   k.tube(0xffe598,[[0,.015,.17,.003],[d*.044,.015,.164,.004],[d*.092,.016,.144,.004],[d*.134,.021,.105,.004],[d*.147,.033,.071,.001]],8,5);
   for(let j=0;j<3;j++)k.oval(olive,d*(.078+j*.014),.047+.006*sin(j*4),.156-j*.009,.005,.004,.004);
   k.oval(black,d*.083,.106,.12,.078,.056,.019,.68,32);
   k.oval(0x132536,d*.083,.106,.124,.07,.048,.018,.68,32);
   k.tube(0x678b9c,[[d*.083-.041,.118,.141,.001],[d*.083-.022,.141,.139,.006],[d*.083-.011,.145,.135,.001]],7,4);
   k.tube(0x486572,[[d*.083-.02,.114,.142,.001],[d*.083+.004,.143,.139,.003]],6);
   k.tube(black,[[d*.149,.131,.12,.009],[d*.159,.134,.04,.008],[d*.119,.097,-.06,.005]],9);
   k.oval(gold,d*.15,.131,.135,.006,.003,.002)
  }
  k.tube(black,[[-.032,.119,.126,.007],[0,.127,.132,.009],[.032,.119,.126,.007]]);
 },wet);
 build(radio,k=>{
  k.oval(0xb34124,0,.112,0,.166,.11,.063,.18,40);
  k.oval(ivory,0,.112,.053,.157,.101,.018,.2,36);
  k.oval(0x452626,-.052,.11,.07,.081,.081,.006,1,32);
  for(let i=-8;i<=8;i++){let y=.11+i*.009,w=Math.sqrt(.0065-(.009*i)**2);k.tube(0xc79957,[[-.052-w,y,.077,.002],[-.052+w,y,.077,.002]],6,1)}
  k.oval(0x512b23,.088,.154,.074,.049,.03,.005,.23,20);
  k.oval(0xffb238,.088,.154,.078,.044,.023,.003,.23,20);
  for(let j=-7;j<=7;j++)k.oval(black,.088+.0055*j,.164,.082,.0008,j%3?.004:.008,.001);
  k.oval(0xd52710,.078,.15,.083,.0018,.016,.0015);
  for(let d of sym){
   let x=.088+d*.026;
   k.oval(black,x,.069,.078,.022,.022,.012,1,20);k.oval(gold,x,.069,.087,.017,.017,.007,1,20);
   k.oval(black,x,.078,.095,.0015,.006,.0008)
  }
  k.tube(0x552b1c,[[-.107,.207,0,.009],[-.103,.257,0,.009],[-.082,.265,0,.01],[.082,.265,0,.01],[.103,.257,0,.009],[.107,.207,0,.009]]);
  k.tube(0xaaa49c,[[.126,.204,-.032,.004],[.17,.3,-.032,.003],[.234,.434,-.032,.001]]);
  k.oval(black,.234,.434,-.032,.004,.004,.004)
 });
 radio.rotation.y=-.14;
 const pilot=new T.Mesh(new T.CircleGeometry(.008,16),new T.MeshBasicMaterial({color:0xff4308}));radio.add(pilot);pilot.position.set(.088,.111,.081);
 function pond(song){
  let {t,mid=0,beat=0,sub=0}=song;
  let level=api.gorge?.level(35,-42)??3.05;
  frog.position.set(35,level+.2,-42);rock.position.copy(frog.position);radio.position.set(35.438,level+.2,-42.03);
  head.rotation.set(.07*sin(t*4)+.14*beat,-.15+.42*sin(t*1.7),.045*sin(t*3));
  throat.scale.set(1+.14*mid,1+.16*sub,1+.39*mid);
  pilot.material.color.setRGB(1,.09+.7*beat,.02);
 }
 const flock=[];
 function mallard(drake){
  const g=group(root),neck=group(g,0,.11,.127),wings=[],head=drake?0x135441:0x906034,wing=drake?0x716854:0x62432a;
  build(g,k=>{
   k.loft((x,y,z,u)=>z<-.19?0x25252a:z>.072?(drake?0x933b1f:0xa77443):u>.1?wing:drake?0xddd2ba:0xbd9763,[[-.34,.112,.006,.001],[-.26,.088,.069,.033],[-.184,.062,.115,.077],[-.055,.06,.149,.121],[.083,.072,.145,.138],[.172,.092,.103,.113],[.215,.107,.066,.07],[.233,.12,.001,.001]],18,3);
   for(let d of sym){
    for(let j=0;j<4;j++)k.oval(j%2?0x41352a:wing,d*(.123-.004*j),.133,-.023-j*.042,.023,.044,.092,1,8);
    k.tube(0xdd681b,[[d*.055,.016,-.06,.014],[d*.066,-.056,-.106,.014],[d*.069,-.075,-.202,.006]]);
    k.oval(0xeb8133,d*.069,-.075,-.19,.047,.01,.075,1,8)
   }
  });
  build(neck,k=>{
   k.tube(t=>t<.3?drake?0x913b20:0x9e6a37:t<.4?ivory:head,[[0,.001,0,.085],[0,.068,.023,.067],[0,.135,.018,.056],[0,.197,.027,.067],[0,.216,.034,.048]],18,5);
   });
  let pivot=group(neck,0,.2,.035);
  let bill=build(pivot,k=>{
   k.loft((x,y,z,u)=>!drake&&u<-.31?0xebc689:head,[[-.042,.205,.001,.002],[-.013,.223,.062,.063],[.05,.226,.074,.081],[.107,.221,.054,.062],[.13,.209,.03,.036],[.136,.201,.002,.002]],18);
   k.loft((x,y,z,u)=>z>.226?0x392512:u<-.36?0xbe7022:drake?0xffc832:0xf08b34,[[.089,.209,.034,.033],[.134,.199,.047,.022],[.174,.188,.043,.013],[.214,.184,.043,.014],[.236,.18,.022,.011],[.241,.175,.002,.001]],14);
   for(let d of sym){
    k.oval(black,d*.062,.242,.086,.012,.012,.013);
    k.oval(ivory,d*.071,.248,.09,.003,.003,.003,1,7);
    k.oval(0x4b2816,d*.021,.213,.149,.004,.002,.009,1,8);
    if(!drake)k.tube(0x3d2415,[[d*.057,.235,-.005,.005],[d*.073,.24,.052,.009],[d*.061,.242,.093,.004]])
   }
  });
  bill.position.set(0,-.2,-.035);
  for(let d of sym){
   const hum=group(g,d*.089,.127,.072),ulna=group(hum,d*.142,0,-.097),wrist=group(ulna,d*.163,0,.083);
   wings.push({hum,ulna,wrist,d});
   function feather(p,L,n,start,end,rise,base){
    build(p,k=>{
     k.tube(wing,[[0,0,0,.028],[d*L*.5,.005,rise*.5,.023],[d*L,.001,rise,.011]],8);
     for(let i=0;i<n;i++){
      let u=i/(n-1),z=rise*u,x=L*u,w=mix(start,end,u),sweep=base*u*u;
      let c=base>0?0x413c36:0x52443a;
      k.loft((a,y,b)=>base===0&&b<z-.117?(b<z-.173||b>z-.128?ivory:0x304fb4):c,[[-w,-.009,.001,.001],[-w*.87,-.008,.028,.006],[-w*.52,-.006,.039,.007],[z-.008,.002,.034,.012],[z+.015,.002,.001,.001]],8,1,1,d*(x+sweep));
      if(base>0&&u>.1)k.tube(c,[[d*x,0,z,.01],[d*(x+sweep),-.006,-w*.58,.021],[d*(x+sweep),-.008,-w,.001]],6,2)
     }
    })
   }
   feather(hum,.142,5,.241,.208,-.097,0);feather(ulna,.163,6,.194,.211,.083,0);feather(wrist,.085,8,.213,.106,.018,.147)
  }
  g.name=drake?'Mallard • drake':'Mallard • hen';
  return {g,wings,neck};
 }
 const prototypes=[mallard(false),mallard(true)];
 for(let i=0;i<14;i++){
  const g=prototypes[i%2].g.clone();root.add(g);F.ducks.push(g);
  const wings=sym.map((d,j)=>{let hum=g.children[2+j],ulna=hum.children[0],wrist=ulna.children[0];return {d,hum,ulna,wrist}});
  flock.push({g,wings,neck:g.children[0],u:([0,1,-1,2,-2][i%5])*.86+(R()-.5)*.2,v:1.06-Math.floor(i/5)*1.02+(R()-.5)*.24});
 }
 for(let q of prototypes)root.remove(q.g);
 function flight(song){
  const {t,beat=0}=song;
  for(let i=0;i<flock.length;i++){
   let {g,wings,neck,u,v}=flock[i],dt=max(0,t-141-i*.071),k=s(0,.69,dt),air=s(.23,1.52,dt),f=s(.34,5.1,dt),a=min(1.71,.068*dt),r=70,
   x=32+mix(u+.1*sin(t+i),Math.ceil(i/2)*1.13*(i%2?1:-1)*cos(a)-i*.33*sin(a),f)-r*(1-cos(a)),
   z=-38+mix(v+.16*cos(.6*t+i),Math.ceil(i/2)*1.13*(i%2?1:-1)*sin(a)-i*.33*cos(a),f)+r*sin(a)-.48*k,
   y=(api.gorge?.level(32,-38)??3.05)+.036+.017*sin(4*t+i)+(2.5*air+min(18,max(0,dt-1)*1.04)+.44*sin(dt+i)*f);
   g.position.set(x,y,z);
   g.rotation.set(-.31*k+.27*f+.03*sin(3*t+i),-a+(1-k)*.79*sin(.71*t+2*i),.09*f+.033*sin(5*t+i),'YXZ');
   neck.rotation.set(mix(.19*sin(i+3*t)+.17*beat,1.06,k),.43*sin(t*2+i)*(1-air),0);
   neck.children[1].rotation.x=-1.07*k;
   let phase=dt*27+i*.82,up=cl(cos(phase)*2);
   for(let {hum,ulna,wrist,d} of wings){
    hum.rotation.set(0,d*.95*(1-k),d*mix(.05,1.02*sin(phase)+.21,k),'ZYX');
    ulna.rotation.set(0,d*mix(.5,.38*up,k),d*mix(.26,-.37*up+.15*sin(phase-.49),k),'ZYX');
    wrist.rotation.set(0,d*mix(.14,.79*up,k),d*(-.48*up+.51*sin(phase-.96))*k,'ZYX');
    hum.scale.setScalar(.18+.82*k)
   }
  }
 }
 // Two swarms share one draw call. A wavefront travels from the centre
 // of each aggregation before the individuals break rank.
 const bugs=(()=>{
  let k=kit(),n=3700;
  k.oval(0x302317,0,0,-.009,.006,.005,.013,1,5);
  k.oval(0xe1b944,0,0,-.017,.006,.005,.005,1,4);
  for(let d of sym)k.oval(0xffedc0,.017*d,.005,0,.016,.001,.007,1,4);
  const geo=k.finish(new T.Group()).geometry,m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  let mesh=new T.InstancedMesh(geo,m,n),o=new T.Object3D();
  let clock={value:0},alarm={value:0},bass={value:0};
  m.onBeforeCompile=p=>{
   Object.assign(p.uniforms,{bugTime:clock,alarm,bass});
   p.vertexShader='uniform float bugTime,alarm,bass;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    vec3 home=instanceMatrix[3].xyz;
    float phase=dot(home,vec3(17.7,53.1,39.2));
    float distanceFromNest=length(home.xz-(home.z<0.?vec2(34.,-108.):vec2(18.,8.)));
    float family=mod(floor(phase),6.);
    float scatter=smoothstep(distanceFromNest*.065,distanceFromNest*.065+1.8,alarm);
    float t=bugTime+phase;
    vec3 transformed=position;
    transformed.y+=abs(position.x)*sin(54.*bugTime+phase);
    transformed*=mix(.34,1.,max(smoothstep(92.,104.,bugTime),step(0.,home.z)));
    vec3 orbit=vec3(sin(phase+bugTime*.8),sin(t*1.9)*.29,cos(phase+bugTime*.91));
    transformed+=orbit*(.21+.14*bass+.16*sin(t*2.7)+scatter*(3.+1.4*sin(.13*phase)));
    transformed.y+=scatter*(2.+.64*family+.63*sin(phase+bugTime));
    transformed+=.047*vec3(sin(t*11.),cos(t*7.),sin(4.*t));
   `);
  };
  for(let i=0;i<n;i++){
   let x=i<1850?18:34,z=i<1850?8:-108;
   let j=i%1850,ix=j%25-12,iz=Math.floor(j/25)%10-4.5,iy=Math.floor(j/250);
   let u=x+.51*(ix+.43*R()),v=z+.78*(iz+.48*R());
   o.position.set(u,max(ground(x,z),ground(u,v))+.48+.34*(iy+R())+.27*sin(.74*ix+iz*.25),v);
   o.scale.setScalar(.74+.59*R());o.rotation.y=R()*tau;o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  }
  mesh.frustumCulled=false;mesh.name='3,700 • orchard lattice';root.add(mesh);F.bugs=mesh;
  return ({t,beat=0})=>{clock.value=t;alarm.value=max(0,t-104);bass.value=beat}
 })();
 function mammal(kind){
  const bear=kind==='bear',cat=kind==='wampus',mink=kind==='mink',g=F[kind]=group(root),size=bear?1.12:cat?.85:.235;
  const coat=bear?0x463736:cat?0xc28449:0x663822,dark=bear?0x181617:cat?0x845330:0x391b16,pale=bear?0xb08059:cat?0xf2d5ad:0xeccea2;
  const H=mink?.54:.784,L=mink?.76:.47,W=bear?.37:mink?.207:.23,B=bear?.424:mink?.223:.285;
  g.name=bear?'Black bear':cat?'Wampus':'American mink';g.scale.setScalar(size);
  const trunk=group(g,0,H,-L),spine=group(trunk,0,0,L),skull=group(spine,0,bear?.115:mink?.053:.132,L+.217),legs=[];
  const body=build(spine,k=>{
   k.loft((x,y,z,u,t)=>u<-.68&&cat?pale:u<-.51&&mink&&z>.83?pale:u<-.65?dark:coat,
    [[-L-.25,0,.001,.001],[-L-.19,0,W*.72,B*.71],[-L,.015,W,B],[-L*.43,0,W*.91,B*.94],[.02,-.037,W*.94,B*.94],[L*.68,.006,W*1.04,B*1.1],[L,.039,W*.96,B],[L+.18,.063,W*.79,B*.78],[L+.34,.1,W*.61,B*.51],[L+.39,.117,.001,.001]],27,5);
  });
  const shape=body.geometry.attributes.position,base=shape.array.slice();
  const hw=bear?.235:cat?.191:.191,sl=bear?.48:cat?.295:.357;
  build(skull,k=>{
   k.loft((x,y,z,u)=>z>sl*.65&&bear?pale:u<-.37&&z>.109?pale:coat,[[-.156,.014,.001,.001],[-.091,.049,hw*.77,hw*.74],[.033,.054,hw,hw],[sl*.42,.045,hw*.89,hw*.81],[sl*.61,.018,hw*.706,hw*.59],[sl*.86,-.006,hw*.54,hw*.39],[sl,-.008,hw*.33,hw*.3],[sl+.03,-.008,.001,.001]],27,4);
   k.oval(black,0,.013,sl,hw*.34,hw*.187,.038,.77,16);
   for(let d of sym){
    let x=hw*d;
    k.oval(dark,x*.77,.193,-.019,hw*.377,cat?.098:(bear?.075:.06),.05,cat?.83:1,16);
    k.oval(pale,x*.783,.193,.021,hw*.215,.051,.017,1,12);
    let z=sl*.459,y=.084;
    k.oval(black,x*.79,y,z,.043,.035,.043,1,16);
    k.oval(cat?0xd7c849:0xaa6933,x*.869,y,z+.02,.028,.027,.029);
    k.oval(black,x*.937,y+.001,z+.034,.017,.023,.018);
    k.oval(0xfff4cf,x*.97,y+.012,z+.046,.007,.007,.007);
    k.tube(dark,[[x*.946,.113,z-.048,.014],[x*.819,.113,z+.009,.019],[x*.54,.098,z+.044,.002]]);
    k.tube(black,[[0,-.008,sl+.012,.006],[0,-.035,sl+.012,.005],[x*.34,-.052,sl-.022,.008],[x*.552,-.042,sl*.852,.004]]);
    if(!bear){
     k.oval(pale,x*.36,-.022,sl-.043,.063,.052,.056);
     for(let j=0;j<5;j++)k.tube(ivory,[[x*.56,-.035+j*.011,sl-.009,.002],[x*.96,-.052+j*.015,sl+.02,.0015],[x*(1.51+.1*sin(j)),-.067+j*.017,sl+.023*cos(j),.0003]],4)
    }
   }

  });
  const tail=group(trunk,0,.061,-.166);
  build(tail,k=>k.tube(t=>t>.8?dark:coat,bear?[[0,0,0,.062],[0,-.119,-.149,.054],[0,-.17,-.138,.001]]:
   [[0,0,0,.087],[.013,-.082,-.188,.069],[.046,-.212,-.419,.059],[.049,-.248,-.706,.053],[.106,-.227,-.935,.047],[.169,-.123,-1.115,.041],[.167,-.087,-1.165,.004]],13,6));
  for(let d of sym)for(let f of sym){
   const front=f>0,hip=group(front?spine:g,d*W*.65,front?0:H,f*L),knee=group(hip,0,-H*.465,-f*.094),foot=group(knee,0,-H*.425,f*.094),r=bear?.115:cat?.078:.071;
   legs.push({d,f,hip,knee,foot,front});
   build(hip,k=>k.tube((t,x,y)=>t>.7?dark:coat,[[0,.144,0,.025],[0,.01,0,r*1.49],[0,-H*.21,-f*.032,r*1.36],[0,-H*.422,-f*.09,r*.93],[0,-H*.54,-f*.09,r*.38]],13,4));
   build(knee,k=>k.tube(dark,[[0,.072,0,r*.46],[0,0,0,r*.92],[0,-H*.234,f*.073,r*.71],[0,-H*.39,f*.092,r*.65],[0,-H*.46,f*.094,r*.28]],11,4));
   build(foot,k=>{
    k.oval(dark,0,-.05,.037,r,.055,r*1.43,.86,14);
    for(let j=-1;j<=1;j++)k.oval(bear?black:dark,j*r*.55,-.066,r*1.35,r*.38,.036,r*.61)
   })
  }
  return ({t})=>{
   let u=cl((t-37.15)/1.2),air=sin(pi*u),rear=s(33.15,34.28,t)*(1-s(35.19,36.12,t))+s(107.5,108.27,t)*(1-s(109.5,110.4,t)),load=s(36.35,37,t)*(1-s(37,37.35,t));
   let x=mink?-12+1.094*min(5,max(-1,t-28.1)):bear?31:34+cl(t-36)+6*u+cl(t-38.35),z=mink?-81:bear?-105:-106;
   let phase=min(33.1,max(27.1,t))*14.8,arch=mink?.112*sin(phase):0,y=ground(x,z);
   if(mink)y=max(y,api.gorge?.level(x,z)??y);
   if(cat)y=mix(ground(35,z),ground(41,z),u)+7.056*u*(1-u)+(1-air)*(ground(x,z)-mix(ground(35,z),ground(41,z),u))*.22;
   g.position.set(x,y+(mink?.025*max(0,cos(phase)):0),z);
   g.rotation.y=pi*.5-(bear?.76:.045);
   trunk.rotation.x=bear?-rear*1.24:mink?.066*cos(phase):-.51*sin(2*pi*u);
   trunk.position.y=H+(cat?-.23*load:bear?.08*rear:0);
   if(mink){
    for(let i=0;i<shape.count;i++){let q=base[i*3+2];shape.setY(i,base[i*3+1]+arch*max(0,1-(q/L)**2))}
    shape.needsUpdate=true
   }
   skull.rotation.set(bear?.49+.113*sin(t*7)+.85*rear:mink?.17*sin(phase-.61):.19+.23*sin(2*pi*u),bear?-.09+.22*sin(4*t):-.09+.046*sin(4*t),.057*sin(3*t));
   tail.rotation.set(mink?.24*sin(phase-1):cat?.24*sin(t*3)+.34*air:0,.27*sin(t*5),0);
   for(let {d,f,hip,knee,foot,front} of legs){
    let step=mink?.84*cos(phase+d*.26+(front?0:pi)):bear?0:(.28*sin(t*9+d*pi*.5+f*pi*.5)*(1-air)-1.48*f*air),bend=mink?.52*max(0,sin(phase+d*.26+(front?0:pi))):bear?.55*rear:load*.92;
    hip.rotation.x=step+(bear&&front?.99*rear:0)+f*bend*.5;
    knee.rotation.x=-f*bend;
    foot.rotation.x=-.6*step+.5*f*bend
   }
  }
 }
 const mammals=['mink','bear','wampus'].map(mammal);
 const hell=F.hellbender=group(root);
 hell.name='Hellbender';
 build(hell,k=>{
  k.loft((x,y,z,u)=>sin(x*156+z*159+sin(y*55))>.31?0x573831:0x865635,[[-.44,.062,.001,.001],[-.35,.049,.011,.044],[-.18,.05,.041,.047],[0,.052,.077,.053],[.119,.052,.076,.047],[.185,.051,.067,.035],[.239,.045,.092,.047],[.296,.041,.065,.032],[.318,.04,.002,.001]],22,5);
  for(let d of sym){
   for(let j=0;j<3;j++){
    let A=[];
    for(let i=0;i<20;i++)A.push([d*(.062+.022*sin(i*.152)+.012*cos(i*2+j)),.035+.016*j+.008*sin(i*1.86),.164-.014*i,.012]);
    k.tube(j===2?0x96643a:0x663826,A,6,2)
   }
   k.oval(black,d*.061,.073,.263,.008,.008,.008);
   for(let f of sym){
    k.tube(0x835138,[[d*.044,.053,.127*f,.024],[d*.12,.041,.113*f,.018],[d*.138,.017,.17*f,.011]]);
    for(let j=-2;j<=2;j++)k.tube(0x996944,[[d*.138,.017,.17*f,.006],[d*(.14+.011*j),.013,.207*f,.002]],6)
   }
  }
 });
 F.step=song=>{
  pond(song);flight(song);bugs(song);for(let m of mammals)m(song);
  const x=36.08,z=-42.73;hell.position.set(x,(api.gorge?.level(x,z)??3.05)-.042,z);hell.rotation.y=-.82+.14*sin(song.t*2);
 };
 F.step({t:0});return F
};
