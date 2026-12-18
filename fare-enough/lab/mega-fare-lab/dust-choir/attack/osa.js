// Osa, a walking weather station. All tailoring and hardware are local to this actor.
function makePilot(T,scene){
  const {sin,cos,PI,abs,max,min}=Math;
  const ink=0x1b1927, coat=0x343345,blue=0x514855, sand=0xe0b98a, bone=0xffe3ab,
        black=0x13131d, strap=0x51342c, gold=0xda8539,light=0xffc461, red=0xb72e12, orange=0xf74f16;
  function joint(parent,x=0,y=0,z=0){
    const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j;
  }
  const root=joint(scene), hips=joint(root,0,.93), body=joint(hips), skull=joint(body,0,.67);
  root.name='Wind surveyor';
  const fabric=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const metal=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:41,specular:0xf2be76});
  let pos=[],col=[];
  function tri(a,b,c,tint){
    pos.push(...a,...b,...c);
    const cl=new T.Color(tint);
    for(let i=0;i<3;i++)col.push(cl.r,cl.g,cl.b);
  }
  function seal(parent,mat=fabric){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();const m=new T.Mesh(g,mat);parent.add(m);
    pos=[];col=[];return m;
  }
  // Concentric pattern stations. Colors on each row describe the facing above it.
  function cut(rows,n=9,ex=.83){
    let prev;
    function round(x){return Math.sign(x)*Math.pow(abs(x),ex)}
    for(let r=0;r<rows.length;r++){
      const [y,w,d,t,x=0,z=0]=rows[r],ring=[];
      for(let j=0;j<n;j++){let a=PI*(2*j+1)/n;ring.push([x+w*round(sin(a)),y,z+d*round(cos(a))])}
      for(let j=0;j<n;j++){
        let k=(j+1)%n;
        if(prev){let c=rows[r-1][3];tri(prev[j],prev[k],ring[j],c);tri(ring[j],prev[k],ring[k],c)}
        if(!r)tri([x,y,z],ring[k],ring[j],t);
        if(r===rows.length-1)tri([x,y,z],ring[j],ring[k],t||rows[r-1][3]);
      }
      prev=ring;
    }
  }
  function pipe(a,b,r,c,n=6){
    let u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u).normalize(),
      s=new T.Vector3(abs(d.y)>.9?1:0,abs(d.y)>.9?0:1,0).cross(d).normalize(),q=d.clone().cross(s);
    function point(base,j){
      let angle=2*PI*j/n;
      return base.clone().addScaledVector(s,r*cos(angle)).addScaledVector(q,r*sin(angle)).toArray();
    }
    for(let j=0;j<n;j++){
      let A=point(u,j),B=point(u,j+1),C=point(v,j),D=point(v,j+1);
      tri(A,B,C,c);tri(C,B,D,c);tri(a,B,A,c);tri(b,C,D,c);
    }
  }
  cut([[-.10,.182,.13,ink],[.05,.176,.123,strap],[.12,.156,.11,coat],[.36,.212,.15,blue],[.475,.224,.115,ink],[.563,.089,.082,black],[.65,.085,.082,ink]]);
  cut([[.029,.193,.138,black],[.08,.187,.141,strap],[.106,.167,.123,gold]],10);
  for(let s of [-1,1]){
    pipe([s*.152,.453,-.084],[s*.098,.074,-.125],.023,strap);
    pipe([s*.122,.311,-.149],[s*.118,.285,-.151],.028,sand);
    cut([[.016,.045,.065,strap,s*.177],[.106,.047,.073,sand,s*.172],[.117,.043,.060,strap,s*.17]],6,.52);
  }
  pipe([-.05,.45,-.145],[.117,.308,-.161],.021,sand);
  cut([[.28,.123,.066,strap,0,.152],[.44,.123,.065,ink,0,.152],[.5,.11,.055,strap,0,.152]],8,.45);
  // A leather field recorder clips over the gathered cloth. A brass vane turns in its bezel.
  cut([[.198,.096,.038,black,0,.257],[.252,.118,.054,strap,0,.257],[.412,.118,.059,ink,0,.257],[.445,.09,.052,gold,0,.257]],8,.4);
  for(let s of [-1,1]){
    pipe([s*.085,.229,.312],[s*.085,.41,.312],.014,sand);
    pipe([s*.085,.28,.312],[s*.085,.322,.312],.018,strap);
  }
  pipe([0,.337,.31],[0,.337,.333],.057,gold,11);
  pipe([0,.337,.333],[0,.337,.338],.042,black,11);
  tri([-.032,.319,.34],[.005,.351,.34],[.031,.356,.34],bone);
  tri([-.032,.319,.34],[-.004,.325,.34],[.031,.356,.34],red);
  pipe([-.051,.253,.321],[.051,.253,.321],.007,light);
  // A rod and azimuth wheel on the shoulder harness
  pipe([.177,.31,.156],[.26,1.051,.157],.012,black);
  pipe([.243,.89,.157],[.246,.926,.157],.018,gold);
  pipe([.26,1.04,.157],[.263,1.075,.157],.015,light);
  pipe([.20,.65,.15],[.255,.66,.15],.012,strap);
  for(let i=0;i<12;i++){
    const p=j=>[.228+.064*cos(j*PI/6),.767+.064*sin(j*PI/6),.159];
    pipe(p(i),p(i+1),.008,i%3?gold:light,4);
  }
  // Gathered storm hood, orange bindings
  cut([[.465,.212,.166,red],[.501,.258,.176,orange],[.528,.248,.18,red],[.561,.184,.155,orange],[.596,.167,.153,red]],11);
  seal(body);
  cut([[-.113,.123,.113,ink],[-.07,.152,.136,coat],[.022,.164,.171,blue],[.125,.154,.162,sand],[.182,.118,.127,bone],[.212,.062,.092,sand],[.222,.036,.043,ink]],12,.75);
  cut([[.021,.17,.177,black],[.061,.17,.181,gold],[.072,.166,.18,ink]],12);
  for(let s of [-1,1]){
    pipe([s*.14,.036,.005],[s*.17,.036,.005],.071,strap,9);
    pipe([s*.17,.036,.005],[s*.179,.036,.005],.051,sand,9);
    pipe([s*.179,.036,.005],[s*.183,.036,.005],.024,ink);
    pipe([s*.09,-.039,.138],[s*.091,.024,.148],.009,gold);
  }
  pipe([0,.077,.174],[0,.172,.134],.023,bone);
  seal(skull);
  cut([[-.071,.092,.052,0x3e1918,0,-.105],[-.031,.15,.081,0xac4619,0,-.095],[.021,.152,.099,light,0,-.105],[.045,.15,.099,0xffdf91,0,-.104],[.054,.147,.098,0x8a3717,0,-.104],[.109,.143,.087,black,0,-.096]],12);
  seal(skull,metal);
  const limbs=[];
  for(let s of [-1,1]){
    const thigh=joint(hips,s*.103,0),shin=joint(thigh,0,-.425),foot=joint(shin,0,-.421),
          arm=joint(body,s*.23,.403),fore=joint(arm,0,-.307);
    cut([[-.456,.068,.071,ink],[-.343,.088,.087,coat],[-.292,.086,.10,black],[-.249,.091,.104,coat],[-.116,.105,.121,ink],[.023,.095,.104,ink]],8);
    seal(thigh);
    cut([[-.443,.055,.068,black],[-.356,.066,.083,strap],[-.313,.069,.085,coat],[-.13,.086,.091,strap],[-.102,.086,.084,ink],[.031,.072,.076,ink]],8);
    cut([[-.113,.039,.025,strap,0,-.072],[-.027,.067,.031,blue,0,-.079],[.027,.054,.027,ink,0,-.07]],6);
    seal(shin);
    cut([[-.083,.066,.136,black,0,-.046],[-.051,.071,.138,strap,0,-.045],[-.014,.071,.133,black,0,-.041],[.037,.061,.078,ink]],8,.65);
    seal(foot);
    cut([[-.328,.064,.065,ink],[-.244,.071,.085,coat],[-.124,.083,.09,ink],[-.111,.089,.10,sand],[-.10,.092,.10,blue],[.023,.093,.098,coat],[.062,.06,.067,ink]],8);
    seal(arm);
    cut([[-.388,.037,.038,black],[-.331,.059,.059,ink],[-.279,.045,.049,strap],[-.244,.051,.056,gold],[-.222,.058,.061,coat],[-.086,.073,.079,ink],[.015,.058,.067,black]],8);
    seal(fore);limbs.push({s,thigh,shin,foot,arm,fore});
  }
  // Real-time cloth panels. Separate warp rows for hem and piping hold details at distance.
  function panel(parent,n,rows,color,point){
    let verts=[],idx=[],colors=[];
    for(let i=0;i<rows.length;i++){
      let v=rows[i];
      for(let j=0;j<=n;j++){
        let k=i*(n+1)+j;
        if(i&&j)idx.push(k-1,k-n-2,k,k,k-n-2,k-n-1);
        const c=new T.Color(color(j,v));colors.push(c.r,c.g,c.b);verts.push(0,0,0);
      }
    }
    const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(verts,3);
    p.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);
    const mesh=new T.Mesh(g,fabric);mesh.frustumCulled=false;parent.add(mesh);
    return (t,r,w)=>{
      for(let i=0;i<rows.length;i++)for(let j=0;j<=n;j++)point(p,i*(n+1)+j,j/n,rows[i],t,r,w);
      p.needsUpdate=true;g.computeVertexNormals();
    }
  }
  const cloth=[];
  for(let s of [-1,1]){
    cloth.push(panel(body,12,[0,.045,.07,.16,.27,.38,.48,.58,.68,.77,.81,.84,.868,.90,.94,.96,.99,1],
     (j,v)=>j===0||j===12||v===.045||v===.96?sand:v===.84||v===.9?gold:(v===.868&&j%2===0)?bone:v>=.94?strap:(j%3===0?ink:coat),
     (p,k,u,v,t,r,w)=>{
       let a=6*v+u*2+s*.8-4*t,b=sin(a);
       const x=s*(.012*v+u*(.247+.16*v+.07*r*v)+.042*v*b)+v*v*(.105*w+.07*cos(a*.7));
       const y=.496-v*(1.034+.115*(1-u)-.22*r-.055*w)+v*v*(.042*b+.033*sin(9*u+3*t));
       const z=.223-.141*u*u+.03*cos(15*u+v*3)+v*(.16+.57*r+.11*w)+v*v*(.08*b+.06*sin(12*u+2*t));
       p.setXYZ(k,x,y,z);
     }));
    cloth.push(panel(body,4,Array.from({length:24},(_,j)=>j/23),
     (j,v)=>v>.89&&v<.95?bone:j===0||j===4?gold:j===1?red:orange,
     (p,k,u,v,t,r,w)=>{
       const phase=9*v-5*t+1.8*s,a=(u-.5)*(.124-.04*v),len=s===1?1.52:1.05;
       const x=-.12-v*(.31+w*.53)+.15*v*sin(phase*.51)+a*sin(phase),
          y=.55+v*(s*.1-.18+.21*r+.094*w)+.13*sin(phase)*v+a*cos(phase),
          z=.125+v*len*(.65+.35*r)+.08*sin(phase*1.1)*v+a*.27;
       p.setXYZ(k,x,y,z);
     }));
  }
  let gait=0,run=0;
  function update(dt,t,speed,wind){
    const speedAbs=abs(speed),walk=min(1,speedAbs*.62);
    run+=(walk-run)*(1-Math.exp(-14*dt));
    const r=min(1,speedAbs*.125),w=min(1,max(0,wind));
    gait+=dt*(5.4+1.39*speedAbs)*min(1,speedAbs*1.25);
    let reach=0;
    hips.position.x=.026*sin(gait)*run;
    body.rotation.set(-r*.24-.03,run*.147*sin(gait),-.043*sin(gait)*run);
    skull.rotation.set(.13*r+.035*sin(2.2*t),.23*sin(1.1*t)*(1-r)-body.rotation.y*.57,.03*sin(t));
    for(let l of limbs){
      const swing=l.s*sin(gait)*run,pass=max(0,l.s*cos(gait))*run;
      l.thigh.rotation.x=.083+(.385+.318*r)*swing+pass*.41;
      l.shin.rotation.x=-.162-(.65+.63*r)*pass;
      l.foot.rotation.x=-(l.thigh.rotation.x+l.shin.rotation.x)*.68-.39*pass;
      const a=l.thigh.rotation.x,b=a+l.shin.rotation.x,c=b+l.foot.rotation.x;
      const sole=.083*cos(c)+(.086*(c>0)+.182*(c<0))*abs(sin(c));
      reach=max(reach,.425*cos(a)+.421*cos(b)+sole);
      l.arm.rotation.z=l.s*(.145+run*.067);
      l.arm.rotation.x=-.13-swing*(.34+.39*r)-r*.17;
      l.fore.rotation.x=.315+.81*r+.065*sin(t*1.66+l.s);
    }
    // Legs cross at full extension. At speed the toe pushes into a brief flight.
    hips.position.y=reach+run*r*.165*Math.pow(abs(sin(gait)),3);
    body.position.y=.004*sin(2*t);
    for(const f of cloth)f(t,r,w);
  }
  update(0,0,0,.4);
  let gesture=0
  function command(dt,t,power,brace,point){
    gesture+=(power-gesture)*(1-Math.exp(-dt*8))
    for(let l of limbs){
      const k=gesture*(l.s===1?1:brace?1:.48)
      l.arm.rotation.x+=k*((brace?1.15:1.5)+.19*sin(t*5+l.s))
      l.arm.rotation.z+=l.s*k*(brace?.53:.22)
      l.fore.rotation.x+=k*(brace?.63:-.19)
      l.thigh.rotation.z=l.s*.16*k
    }
    body.rotation.y+=gesture*.19*(point?.x>0?1:-1)
    skull.rotation.x+=gesture*.17
  }
  return {root,update,command};
}
