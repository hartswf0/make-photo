// Ember filaments, dust, spall. Shared fixed pools for every impact in the basin.
function makeBurst(T,scene,height){
  let seed=81763;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,cos,min,max,sqrt}=Math, tau=2*Math.PI;
  function batch(limit,light){
    const g=new T.InstancedBufferGeometry();
    const quad=new T.PlaneGeometry(2,2);
    g.setIndex(quad.index);g.setAttribute('position',quad.attributes.position);
    const buffer=(name,n)=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(limit*n),n);
      a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a
    };
    const loc=buffer('centerSize',4),rgb=buffer('tintLife',4),vel=buffer('stretch',3);
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      blending:light?T.AdditiveBlending:T.NormalBlending,
      vertexShader:`
        attribute vec4 centerSize,tintLife;attribute vec3 stretch;
        varying vec4 colorLife;varying vec2 st;
        void main(){
          vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
          vec2 shaft=mat3(modelViewMatrix)[0].xy*stretch.x+mat3(modelViewMatrix)[1].xy*stretch.y+mat3(modelViewMatrix)[2].xy*stretch.z;
          float d=length(shaft);
          vec2 along=d>.0001?shaft/d:vec2(1.,0.);
          float r=centerSize.w;
          p.xy+=along*((r+d)*position.x-d)+vec2(-along.y,along.x)*position.y*r;
          colorLife=vec4(tintLife.rgb,tintLife.w*smoothstep(.45,2.8,-p.z));
          st=position.xy; gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec4 colorLife;varying vec2 st;
        void main(){
          float q=dot(st,st);
          float edge=max(0.,1.-q);
          `+(light?`
          float a=edge*edge*.23+exp(-q*11.);
          gl_FragColor=vec4(colorLife.rgb,a*colorLife.a);`:`
          float f=.72+.15*sin(8.*st.x+3.*sin(6.*st.y))+.13*sin(19.*st.y-5.*st.x);
          gl_FragColor=vec4(colorLife.rgb,edge*edge*f*colorLife.a);`)+`
        }`
    }));
    mesh.frustumCulled=false;mesh.renderOrder=light?8:7;
    scene.add(mesh);g.instanceCount=0;
    return {limit,n:0,put(x,y,z,w,c,a,u=0,v=0,l=0){
      if(this.n>=limit)return;
      const i=this.n++;loc.setXYZW(i,x,y,z,w);rgb.setXYZW(i,c[0],c[1],c[2],a);vel.setXYZ(i,u,v,l)
    },flush(){
      g.instanceCount=this.n;mesh.visible=!!this.n;
      for(const item of [loc,rgb,vel]){
        item.updateRange.count=this.n*item.itemSize;
        item.needsUpdate=!!this.n
      }
      this.n=0
    }}
  }
  const fire=batch(740,true),mist=batch(510,false);
  const junk=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial(),340);
  const pose=new T.Object3D(),shade=new T.Color();
  junk.count=0;junk.instanceMatrix.setUsage(T.DynamicDrawUsage);junk.frustumCulled=false;scene.add(junk);
  const pool=(n)=>({i:0,p:Array.from({length:n},()=>({life:0}))});
  const sparks=pool(740),smoke=pool(170),bits=pool(340),rings=pool(3);
  const amber=[1.6,.57,.09],core=[2.2,1.71,.99],cyan=[.11,1.3,1.25],blue=[.054,.28,.34],coal=[.119,.08,.083],sand=[.94,.648,.369],dirt=[.39,.183,.11];
  function grab(pool,x,y,z,u,v,w,r,life,c){
    let a=pool.p[pool.i++%pool.p.length];
    a.x=x;a.y=y;a.z=z;a.u=u;a.v=v;a.w=w;a.r=r;a.life=a.total=life;a.c=c;
    return a
  }
  function hit(x,y,z,strength=1,kind='fire'){
    const guard=kind==='shield',s=min(3.4,max(.28,strength)),tint=guard?cyan:amber;
    grab(sparks,x,y,z,0,0,0,2.3*s,.18,tint).flash=true;
    grab(sparks,x,y,z,0,0,0,.85*s,.116,core).flash=true;
    for(let k=0;k<12+s*9;k++){
      let ang=rng()*tau,speed=(3.1+rng()*10)*sqrt(s),dy=guard?(rng()-.5)*.55:rng()*1.76-.7,
          v=dy*speed,r=speed*sqrt(max(0,1-dy*dy));
      grab(sparks,x,y,z,cos(ang)*r,v,sin(ang)*r,(.025+rng()*.052)*sqrt(s),.22+rng()*.71,k%4?tint:core).flash=false
    }
    for(let k=0;k<3+3*s;k++){
      const u=(rng()-.5)*3.2,v=(rng()-.5)*2.1,w=(rng()-.5)*3;
      grab(smoke,x+u*s*.24,y+v*s*.22,z+w*s*.23,u,v+1.2,w,s*(.64+rng()*.87),guard?.52:.82+rng()*.97,guard?blue:k%3?coal:dirt)
    }
    if(!guard)for(let k=0;k<4+4*s;k++){
      const b=grab(bits,x,y,z,(rng()-.5)*12,rng()*7,(rng()-.5)*11,(.068+rng()*.2)*sqrt(s),2+rng()*.6,k%3?0x302029:0xe38936);
      b.roll=16*rng()+4
    }
  }
  function wave(x,z,radius=22){
    const w=grab(rings,x,0,z,0,0,0,max(1,radius),min(2.45,.55+radius*.032),null);
    w.offset=rng()*tau;w.next=0;
    hit(x,height(x,z)+.44,z,1.8)
  }
  function update(dt){
    let n=0;
    for(const w of rings.p){
      if((w.life-=dt)<=0)continue;
      const age=1-w.life/w.total,r=(1-(1-age)**1.38)*w.r,fade=min(1,age*16,4*(1-age));
      for(let j=0;j<104;j++){
        const a=tau*j/104+w.offset,dr=r*(1+.017*sin(a*13)+.011*cos(a*33));
        const x=w.x+dr*cos(a),z=w.z+dr*sin(a),y=height(x,z);
        const sz=(.78+r*.068)*(.82+.23*cos(19*a+age*6));
        mist.put(x,y+.32*sz,z,sz,sand,.82*fade);
        if(j%2===0)mist.put(x-.6*cos(a),y+.18,z-.6*sin(a),sz*.85,dirt,.37*fade);
        if(j%3===0)fire.put(x,y+.17,z,.36+r*.022,amber,.48*fade);
      }
      while(w.next<age*132){
        const a=w.offset+w.next++*2.4,c=cos(a),s=sin(a),x=w.x+c*r,z=w.z+s*r,y=height(x,z);
        const b=grab(bits,x,y+.11,z,c*3,1+rng()*7,s*3,.05+rng()*.16,.63+rng()*.66,0x78412e);
        b.roll=14+rng()*10;
        if(w.next%2===0)grab(smoke,x,y+.23,z,c,1.2+rng()*1.3,s,.97+rng(),1.26,sand)
      }
    }
    for(const q of bits.p){
      if((q.life-=dt)<=0)continue;
      q.x+=dt*q.u;q.z+=dt*q.w;q.v-=17*dt;q.y+=dt*q.v;
      const floor=height(q.x,q.z)+q.r*.25;
      if(q.y<floor){
        q.y=floor;q.v=Math.abs(q.v)*.29;q.w*=.63;q.u*=.63;q.roll*=.82;
        if(q.v<.31){q.roll=0;q.v=0}
      }
      const r=q.r*min(1,q.life*2.6);
      pose.position.set(q.x,q.y,q.z);pose.rotation.set(q.roll*q.life,q.roll,q.roll*q.life*.65);
      pose.scale.set(r,r*.42,1.29*r);pose.updateMatrix();
      junk.setColorAt(n,shade.setHex(q.c));junk.setMatrixAt(n++,pose.matrix)
    }
    junk.count=n;junk.visible=n>0;
    if(n){junk.instanceMatrix.needsUpdate=true;junk.instanceColor.needsUpdate=true}
    for(const p of smoke.p){
      if((p.life-=dt)<=0)continue;
      const f=1-p.life/p.total;
      p.x+=dt*(p.u+f*1.46);p.z+=dt*p.w;p.y+=dt*p.v;
      mist.put(p.x,p.y,p.z,p.r*(.45+f*1.68),p.c,.88*(1-f)**1.4)
    }
    for(const p of sparks.p){
      if((p.life-=dt)<=0)continue;
      let f=p.life/p.total;
      if(p.flash){fire.put(p.x,p.y,p.z,p.r*(1.4-.57*f),p.c,2.3*f*f);continue}
      p.v-=10*dt;p.x+=dt*p.u;p.z+=dt*p.w;p.y+=dt*p.v;
      if(p.y<height(p.x,p.z)){p.life=0;continue}
      fire.put(p.x,p.y,p.z,p.r,p.c,min(2.15,3.1*f),p.u*.018,p.v*.018,p.w*.018)
    }
    mist.flush();fire.flush()
  }
  return {hit,wave,update}
}
