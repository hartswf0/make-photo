// Footfall stamps follow the local sand normal. A moving ring keeps the last crossing.
const trace=new T.InstancedMesh(new T.PlaneGeometry(.16,.34),new T.ShaderMaterial({
 transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
 vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;
 void main(){vec2 p=abs(v-.5);float a=1.-smoothstep(.28,.5,length(vec2(p.x,p.y*.78)));a*=smoothstep(.0,.1,.5-p.y);gl_FragColor=vec4(.2,.076,.04,a*(.32+.08*sin(v.y*37.)));}`
}),230)
trace.count=0;trace.frustumCulled=false;scene.add(trace)
const foot=new T.Object3D()
let stride=0,stepIndex=0
function trackStep(dt){
 stride+=speed*dt
 if(stride<.71+.072*speed)return
 stride=0
 let s=stepIndex%2?.113:-.113,fx=x+s*cos(h)-.1*sin(h),fz=z+s*sin(h)+.1*cos(h)
 let nx=height(fx-.5,fz)-height(fx+.5,fz),nz=height(fx,fz-.5)-height(fx,fz+.5)
 foot.position.set(fx,height(fx,fz)+.043,fz)
 foot.quaternion.setFromUnitVectors(new V(0,0,1),new V(nx,1,nz).normalize());foot.rotateZ(-h);foot.updateMatrix()
 trace.setMatrixAt(stepIndex++%230,foot.matrix);trace.count=min(230,stepIndex);trace.instanceMatrix.needsUpdate=true
}
// Grains over a hot boundary layer.
const air=new T.BufferGeometry(), grains=new Float32Array(900*3)
for(let i=0;i<grains.length;i++)grains[i]=rand()
air.setAttribute('position',new T.BufferAttribute(grains,3))
const dust=new T.Points(air,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:uni,
 vertexShader:`uniform vec3 eye;uniform float t;varying float a;
 void main(){vec3 p=fract(position+vec3(t*.057,0.,-t*.008)-eye/vec3(34.,13.,34.))-.5;
 float f=length(p);p*=vec3(34.,13.,34.);p.y+=sin(p.x*.55+t*1.2+position.z*23.)*.54;
 vec4 v=modelViewMatrix*vec4(eye+p,1.);gl_Position=projectionMatrix*v;
 a=.64*(1.-smoothstep(.29,.5,f))*smoothstep(.4,2.,-v.z);gl_PointSize=clamp(11./max(1.,-v.z),1.,4.);}`,
 fragmentShader:`varying float a;void main(){gl_FragColor=vec4(1.,.85,.52,a*(1.-smoothstep(.18,.49,length(gl_PointCoord-.5))));}`
}));dust.frustumCulled=false;scene.add(dust)
