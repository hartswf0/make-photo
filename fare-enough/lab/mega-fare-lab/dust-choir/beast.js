// The kiln whale. Local -Z is the rostrum. The ridge is a train of independently
// banking scutes. Each scute owns a fold of the great copper sail.
function makeBeast(T,scene,height){
 const {sin,cos,PI,pow,sqrt,abs,min,max}=Math, N=17, gap=2.19;
 const head=new T.Vector3(),body=[],mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,metalness:.18,roughness:.66});
 let seed=21631;
 const rnd=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
 for(let i=0;i<N;i++){
  const pos=[],cols=[],c=new T.Color();
  function tri(a,b,d,col,shade=1){
   pos.push(...a,...b,...d);c.setHex(col).multiplyScalar(shade*(.8+rnd()*.28));
   for(let j=0;j<3;j++)cols.push(c.r,c.g,c.b)
  }
  function strip(A,B,col,shade){
   for(let j=1;j<A.length;j++){
    const m=typeof col==='function'?col(j):col;
    tri(A[j-1],A[j],B[j],m,shade);tri(B[j-1],A[j-1],B[j],m,shade)
   }
  }
  // Elliptical spines, whisker barbs, horn keels and sail ribs
  function spar(a,b,r,rb,col,n=5){
   const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
   const u=dir.clone().cross(new T.Vector3(abs(dir.y)>.8?1:0,abs(dir.y)>.8?0:1,0)).normalize(),v=dir.clone().cross(u);
   const edge=(p,w)=>Array.from({length:n+1},(_,j)=>new T.Vector3().fromArray(p).addScaledVector(u,w*sin(j*2*PI/n)).addScaledVector(v,w*cos(j*2*PI/n)).toArray());
   strip(edge(a,r),edge(b,rb),col)
  }
  const f=i/(N-1),w=2.85*pow(1-f*.972,.61)*(1+.21*sin(f*PI*2)),h=.76*w;
  function hull(rows,n=22){
   let prev;
   for(const [z,rx,ry,y0,color] of rows){
    const row=[];
    for(let j=0;j<=n;j++){
     const a=2*PI*j/n, ridge=(j%2?.988:1.03), cy=cos(a);
     row.push([w*rx*sin(a)*ridge,y0+h*ry*cy*ridge,z-.27*cy+.24*abs(sin(a*2))])
    }
    if(prev)strip(prev,row,j=>j>n*.31&&j<n*.69?0x322620:color);
    prev=row
   }
  }
  if(i===0){
   hull([[-3.52,.01,.03,-.24],[-3.29,.53,.2,-.13,0xb88349],[-2.95,.77,.26,-.04,0x412d26],[-2.55,.85,.32,-.03,0xeab361],[-2.19,.9,.51,.07,0x8c5031],[-1.21,1.18,.83,.09,0x43302d],[-.83,1.24,.89,.08,0xd08442],[-.36,1.22,.97,.21,0x744332],[.79,1.16,1.01,.16,0x392725],[1.08,1.14,1,.2,0xa9774c],[1.86,.86,.85,.11,0x241c1b],[2.03,.1,.1,.1,0x362520]],32);
   hull([[-3.34,.02,.02,-.59],[-2.98,.58,.079,-.69,0xb47b49],[-2.4,.86,.13,-.83,0x4b2e24],[-1.2,1.09,.27,-.91,0x916243],[.65,1,.47,-1,0x442f29]]);
   for(let s of [-1,1]){
    // lateral line, horn-eyes and forward sensing spurs
    spar([s*1.1,.42,-2.28],[s*3.76,.66,-.4],.25,.52,0x392827,8);
    spar([s*3.76,.66,-.4],[s*5.4,1.1,2.4],.54,.05,0x81462b,8);
    spar([s*5.06,1,1.72],[s*5.48,1.12,2.47],.18,.012,0xedbc67);
    spar([s*3.69,.64,-.88],[s*3.89,.73,-.45],.21,.23,0x160f09,8);
    spar([s*3.71,.65,-.97],[s*3.82,.68,-.8],.018,.18,0xffce6c,9);
    spar([s*1.52,-.14,-2.85],[s*2.84,-.29,-4.42],.23,.013,0xe6bc7a);
    for(let k=0;k<9;k++){
     let a=.18+.119*k;
     spar([s*2.34*sin(a),-.25,-3.32+.75*a],[s*2.62*sin(a),-.78,-3.1+.74*a],.047,.086,0xc59967,4)
    }
    for(let k=0;k<4;k++)spar([s*(.14+k*.44),.87-k*.09,-2.17],[s*(.3+k*.53),2.65-k*.25,.37],.21,.13,0x9d673d);
   }
  }else{
   hull([[-2.17,.76,.7,0],[-1.23,.92,.88,0,0x271d1d],[-.95,1.03,1.02,0,0xb5814a],[-.61,1.05,1.05,0,0x724630],[.5,1.02,1.04,0,0x4a3530],[1.17,1.06,1.05,0,0x382925],[1.34,1.05,1.04,0,0xdba361],[1.58,.81,.85,0,0x241d1b]]);
   // armor hinge, ventral and pectoral foil
   for(let s of [-1,1]){
    for(let k=0;k<3;k++){
     let a=.49+k*.34;
     spar([s*w*sin(a),h*cos(a),-.81],[s*w*1.2*sin(a),h*1.16*cos(a),1.79],.095*w,.01,0x764c36,4)
    }
    const wing=i<5?5.8-i*.92:i>13?(i-13)*1.53:w*.48;
    const rows=[];
    for(let j=0;j<6;j++){
     let m=j/5, X=(w*.86+wing*m)*s,Y=-.16+sin(m*PI)*.52+m*.5,Z=m*(wing*.52+1.04);
     rows.push([[X,Y,Z-.79],[X,Y+.09,Z+.16],[X,Y-.25*(1-m),Z+1.44+sin(m*PI)*.61-m*2.1+(j%2?.21:0)]]);
     if(j)strip(rows[j-1],rows[j],j===1?0x332423:0x824227)
     if(j)spar(rows[j-1][0],rows[j][0],.13-.019*j,.1-.015*j,0xd09754,4)
     spar(rows[j][0],rows[j][2],.072,.012,0x4b2d22,4)
    }
   }
  }
  // translucent-looking inset panels inside each basalt sail
  const H=.2+3.74*pow(1-f,.67)*sin(.5+min(1,i/3)*1.51), tip=[0,h+H,1.54+.33*H];
  for(let s of [-1,1]){
   let prev;
   for(let j=0;j<6;j++){
    const u=j/5;
    const row=Array.from({length:4},(_,k)=>{
     let v=k/3;
     return [s*(.17*(1-v)+.012),h*.88+v*(H+h*.12)*(1-.55*u),-.78+2.21*u+v*(2.32+.33*H-u*.63)]
    });
    if(j)strip(prev,row,k=>k===3?0xb44e20:0x70321e,1.3-.26*u);
    spar(row[0],row[3],.052,.014,0xffb34e,3);prev=row;
   }
  }
  spar([0,h*.79,-.81],tip,.21,.045,0x362621);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,mat);scene.add(mesh);body.push(mesh)
 }
 const count=244,g=new T.BufferGeometry(),xyz=new Float32Array(count*3),size=new Float32Array(count);
 for(let j=0;j<count;j++)size[j]=.52+1.91*rnd();
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('radius',new T.BufferAttribute(size,1));
 const dust=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{gain:{value:0}},
 vertexShader:'attribute float radius;varying float a;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q; gl_PointSize=clamp(635.*radius/max(.2,-q.z),1.,106.);a=smoothstep(0.,6.,-q.z)*(1.-smoothstep(60.,140.,-q.z));}',
 fragmentShader:'uniform float gain;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.73,.44,gain*a*(1.-smoothstep(.0,.50,d)));}'}));
 dust.frustumCulled=false;scene.add(dust);
 // An anchored penumbra follows the local dune surface, so it survives a
 // phone renderer without a dynamic sunlight shadow pass.
 const ribbon=new T.BufferGeometry(),run=N+3,patch=new Float32Array(run*7*3),alpha=[],indices=[];
 for(let i=0;i<run;i++)for(let j=0;j<7;j++){
  const k=i*7+j;
  alpha.push(sin(j*PI/6)**2*min(1,i*.59,(run-1-i)*.55));
  if(i&&j)indices.push(k-8,k-1,k,k-8,k,k-7);
 }
 ribbon.setAttribute('position',new T.BufferAttribute(patch,3));ribbon.setAttribute('fade',new T.Float32BufferAttribute(alpha,1));ribbon.setIndex(indices);
 const contact=new T.Mesh(ribbon,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1,uniforms:{gain:{value:0}},
 vertexShader:'attribute float fade;varying float a;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;a=fade*(1.-smoothstep(50.,180.,-q.z));}',
 fragmentShader:'uniform float gain;varying float a;void main(){gl_FragColor=vec4(.145,.059,.038,a*gain);}'}));
 contact.frustumCulled=false;scene.add(contact);
 const trail=[],v=new T.Vector2()
 function update(dt,t,x,z,heading,breach,actor,riding){
  if(!trail.length||Math.hypot(x-trail[0].x,z-trail[0].y)>7){
    trail.length=0;for(let i=0;i<126;i++)trail.push(new T.Vector2(x-i*.35*sin(heading),z+i*.35*cos(heading)))
  }
  if(Math.hypot(x-trail[0].x,z-trail[0].y)>=.34)trail.unshift(trail.pop().set(x,z))
  let cursor=0,length=0
  
  let angle=heading;
  for(let i=0;i<N;i++){
   const m=body[i],f=i/(N-1),u=sin(t*2.9-i*.64);
   if(i){
    while(cursor<trail.length-2&&length+trail[cursor].distanceTo(trail[cursor+1])<gap*i){
     length+=trail[cursor].distanceTo(trail[cursor+1]);cursor++
    }
    v.copy(trail[cursor]).lerp(trail[cursor+1],min(1,(gap*i-length)/max(.001,trail[cursor].distanceTo(trail[cursor+1]))))
    angle=Math.atan2(x-v.x,v.y-z);x=v.x;z=v.y
   }
   x+=.4*f*cos(angle)*u;z+=.4*f*sin(angle)*u;
   angle+=.072*u;
   let conceal=riding?1:min(1,max(0,(Math.hypot(x-actor.x,z-actor.z)-6)/5))
   if(!riding||i>2)for(const gate of sites)conceal=min(conceal,max(0,(Math.hypot(x-gate.x,z-gate.z)-6)/5))
   let y=height(x,z),surf=breach*(1-.26*f)*conceal;
   m.position.set(x,y-6.7+surf*7.98+u*.44*breach,z);
   m.rotation.set(.16*cos(t*2.9-i*.64)*breach,-angle,.13*sin(t*1.93-i*.42),'YXZ');
   m.visible=surf>.08;
   if(!i)head.copy(m.position);
  }
  contact.visible=breach>.21;
  if(contact.visible){
   for(let i=0;i<run;i++){
    const n=min(N-1,max(0,i-2)),m=body[n],a=-m.rotation.y,dx=cos(a),dz=sin(a),offset=(i-2-n)*gap;
    for(let j=0;j<7;j++){
     const w=(j/3-1)*(6.2-4.9*n/(N-1)),k=3*(i*7+j);
     let x=m.position.x+dx*w-offset*dz+1.1,z=m.position.z+dz*w+offset*dx+1.24;
     patch[k]=x;patch[k+1]=height(x,z)+(m.position.y<height(x,z)-3? -1:.044);patch[k+2]=z;
    }
   }
   ribbon.attributes.position.needsUpdate=true;
   contact.material.uniforms.gain.value=.58*max(0,breach-.21);
  }
  for(let j=0;j<count;j++){
   const f=(t*(.53+(j%13)*.028)+j*.38197)%1, i=(j*17%29)%13, m=body[i],s=(j%2?1:-1)*(2.6+f*(2+j%7));
   xyz[3*j]=m.position.x+s*cos(m.rotation.y)+f*3;
   xyz[3*j+1]=m.position.y-.82+(1.5+j%5)*f*(1-f)*3;
   xyz[3*j+2]=m.position.z-s*sin(m.rotation.y)+f*3;
  }
  dust.visible=breach>.14;dust.material.uniforms.gain.value=breach*.42;g.attributes.position.needsUpdate=true;
 }
 return {update,head,crest:body[0]}
}
