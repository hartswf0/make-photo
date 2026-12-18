// 30 Hz. Sparse active tiles exchange pheromones across a 320 × 410 m transect.
export default function makeStigmergy(T,api){
 const N=3700,F=1024,W=65536,fields=new Float32Array(5*W),buf=new Float32Array(fields.length),state=new Float32Array(N*5),dots=new Float32Array(N*3),rgb=new Float32Array(N*3),glints=new Float32Array(F*3),phases=new Float32Array(F),home=new Float32Array(F*3),light=new Float32Array(F);
 const {sin,cos,PI}=Math,tau=2*PI;
 let seed=72453,order=0,last=-1;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 function cloud(pos,values,att,mat){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute(att,new T.BufferAttribute(values,values.length/pos.length*3));
   const o=new T.Points(g,mat);o.frustumCulled=false;api.scene.add(o);return o
 }
 const bugs=cloud(dots,rgb,'color',new T.PointsMaterial({vertexColors:true,size:.018,transparent:true,opacity:.85,depthWrite:false}));
 const glow=cloud(glints,light,'pulse',new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:'attribute float pulse; varying float energy;void main(){vec4 v=modelViewMatrix*vec4(position,1.);energy=pulse*smoothstep(0.,1.,-v.z)*(1.-smoothstep(14.,46.,-v.z));gl_Position=projectionMatrix*v;gl_PointSize=clamp(87./max(.1,-v.z),2.,19.);}',
 fragmentShader:'varying float energy;void main(){vec2 uv=gl_PointCoord-.5;float d=dot(uv,uv);gl_FragColor=vec4(vec3(1.,.87,.22)+vec3(.0,.19,.48)*exp(-91.*d),energy*(.54*exp(-17.*d)+2.*exp(-124.*d)));}'}));
 glow.name='Elkmont • 1,024 synchronous fireflies';bugs.name='Five scent fields • 3,700 insects';
 const index=(x,z)=>(Math.min(254,Math.max(1,(x+160)*.8|0))+(Math.min(254,Math.max(1,(z+280)*256/410|0))<<8));
 const groves=[[-15,46],[28,-35],[16,-15],[34,-108],[-22,-64],[22,-25]];
 function reset(){
  order=0;seed=72453;fields.fill(0);buf.fill(0);last=-1;
  for(let i=0;i<N;i++){
   let p=i*5,j=i*3,[x,z]=i<2400?groves[i%6]:i<2700?groves[3]:groves[i%5];
   state[p]=x+(rand()-.5)*5;state[p+1]=z+(rand()-.5)*4;state[p+2]=rand()*tau;state[p+3]=rand();state[p+4]=0;
   rgb.set(i<2400?(i%4?[.08,.039,.024]:[.48,.24,.11]):i<2700?[.28,.14,.02]:i<3300?[.85,.7,.38]:[.72,.33,.06],j);
  }
  for(let i=0;i<F;i++){
   let [x,z]=groves[i%4===0?1:i%4===1?2:0],a=rand()*tau,d=rand()**.63*10;
   x+=cos(a)*d;z+=sin(a)*d;phases[i]=tau*rand();home.set([x,api.ground(x,z)+.45+rand()*2.6,z],3*i);
  }
 }
 function step(dt,t){
   const e=api.events;
   let a=0,b=0;
   for(let i=0;i<F;i++){a+=cos(phases[i]);b+=sin(phases[i])}
   order=Math.hypot(a,b)/F;const avg=Math.atan2(b,a),beat=(t-4.1)*tau/0.487805;
   for(let i=0;i<F;i++){
    const j=3*i,phi=phases[i];phases[i]+=dt*(tau/.487805+.67*sin(i*17)+2.9*order*sin(avg-phi)+2.4*sin(beat-phi));
    glints[j]=home[j]+.61*cos(i+t*.53);glints[j+1]=home[j+1]+.35*sin(i*7+t*.8);glints[j+2]=home[j+2]+.44*sin(.6*t+i);
    light[i]=.27+1.23*Math.pow(.5+.5*cos(phi+sin(i)*.49),7);
   }
   glow.visible=t>106&&t<166;glow.geometry.attributes.position.needsUpdate=glow.geometry.attributes.pulse.needsUpdate=true;
   if(last<0||t>last){
    for(let n=0;n<5;n++)for(const [x,z] of groves){
     const g=index(x,z)+W*n;
     for(let row=-9;row<=9;row++)for(let k=g+row*256-9;k<=g+row*256+9;k++){
      buf[k]=(.78*fields[k]+.05*(fields[k+1]+fields[k-1]+fields[k+256])+.07*fields[k-256])*.94134;
     }
    }
    for(let n=0;n<5;n++)for(const [x,z] of groves){let at=index(x,z)+W*n;for(let j=-9;j<=9;j++)for(let k=at+j*256-9;k<=at+j*256+9;k++)fields[k]=buf[k]}last=t;
   }
   fields[W+index(34,-108)]=+!!e.blast;fields[2*W+index(34,-108)]=1;fields[3*W+index(-20,48)]=.65;fields[4*W+index(-13,45)]=e.chairStrike?1:0;
   const target=api.targets?.Strangers?.position;
   for(let i=0;i<N;i++){
    const p=i*5,j=i*3,ant=i<2400,wasp=i>=2400&&i<2700,fly=i>=2700&&i<3300;
    let x=state[p],z=state[p+1],r=state[p+2],u=state[p+3],k=index(x,z),[gx,gz]=groves[wasp?3:i%(ant?6:5)],speed=ant?.21:1.37;
    if(ant){
     let alarm=fields[k+4*W]+fields[k+W];if(alarm>.1){gx-=3;gz-=2;speed=.68;rgb[j]=.94;rgb[j+1]=.8;rgb[j+2]=.55}
     else {gx+=sin(t*.23+i%11)*1.84;gz+=sin(t*.56+i%7)}
     fields[k]=e.flood&&i%6===4?0:Math.min(1,fields[k]+.004);
     let v=fields[k+1]-fields[k-1];gx+=v*.35;
    }else if(wasp&&e.blast&&target){
      speed=8.5;gx=target.x+1.3*cos(i+t);gz=target.z+.85*sin(i+t);
    }else if(fly){gx+=.76*cos(i);gz+=.45*sin(i);speed+=fields[k+2*W];}
    else if(i>=3300){
      if(state[p+4]<=0&&Math.hypot(x-api.runner.x,z-api.runner.z)<3.5)state[p+4]=.57;
      state[p+4]=Math.max(0,state[p+4]-dt);speed=state[p+4]?3.5:.024
    }
    let diff=Math.atan2(gz-z,gx-x)-r;r+=dt*(Math.atan2(sin(diff),cos(diff))*3+1.14*sin(i+6*t));
    x+=dt*speed*cos(r);z+=dt*speed*sin(r);state[p]=x;state[p+1]=z;state[p+2]=r;
    const jump=state[p+4];dots[j]=x;dots[j+1]=api.ground(x,z)+.021+(ant?0:wasp||fly?.46+1.25*u+.31*sin(6*t+i):4.905*jump*(.57-jump));dots[j+2]=z;
   }
   bugs.geometry.attributes.position.needsUpdate=true;if(e.chairStrike)bugs.geometry.attributes.color.needsUpdate=true;
 }
 reset();return {fields,glow,bugs,step,reset,get R(){return order}}
}
