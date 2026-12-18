// Rift scorpions. One rigid-body transform, two folding wing joints in the vertex stage.
// Flight axis +Z. Packed per-instance RGB carries wing phase, flash and caste.
function makeRaiders(T,scene,capacity=180){
  const ink=0x0e0d19,blue=0x272337,gun=0x474255,
        rust=0x731321,scarlet=0xd3151b,fire=0xff3024,hot=0xffd096;
  const pos=[],colors=[],parts=[];
  function tri(p,q,r,c,joint=0){
    const k=new T.Color(c)
    pos.push(...p,...q,...r);
    for(let i=0;i<3;i++){colors.push(k.r,k.g,k.b);parts.push(joint)}
  }
  function quad(a,b,c,d,tint,rim=tint,j=0){
    tri(a,b,c,tint,j);tri(c,d,a,rim,j)
  }
  const chin=[0,-.079,.032],snout=[0,-.02,.234],peak=[0,.096,.042],aft=[0,.012,-.209]
  for(const s of [-1,1]){
    const v=(x,y,z)=>[x*s,y,z]
    const cheek=v(.105,-.013,.095),haunch=v(.073,.03,-.142),visor=v(.063,.025,.179),edge=v(.118,.063,.024)
    // Armored thorax and recessed red frontal aperture
    tri(chin,cheek,snout,ink);tri(cheek,visor,snout,rust)
    tri(visor,v(0,.024,.228),snout,fire);tri(visor,v(0,.024,.228),v(0,.053,.198),hot)
    tri(visor,v(0,.053,.198),peak,ink);tri(peak,visor,edge,gun)
    tri(visor,edge,cheek,blue);quad(peak,edge,haunch,aft,blue,ink)
    quad(cheek,edge,haunch,chin,ink,blue);tri(chin,haunch,aft,ink)
    // Forked mandibles under the armored brow
    const base=v(.08,-.028,.062),elbow=v(.157,-.065,.214),jaw=v(.08,-.048,.332),lower=v(.126,-.103,.195)
    quad(base,elbow,lower,v(.058,-.064,.066),blue,ink)
    tri(lower,elbow,jaw,ink);tri(elbow,jaw,v(.112,-.046,.218),fire)
    tri(v(.104,-.049,.321),v(.081,-.045,.333),v(.125,-.064,.248),hot)
    // Wing spar, crimson leading edge, split vanes and trailing lancet
    const a=v(.062,.029,.113),b=v(.297,.083,.073),c=v(.287,.093,.031),
      d=v(.279,.044,-.071),e=v(.151,.036,-.137),f=v(.064,.009,-.101),
      g=v(.138,.077,.039),w=v(.443,.102,.001),tip=v(.627,.132,-.182),
      fang=v(.475,.041,-.246),tip2=v(.347,.024,-.319)
    tri(a,b,c,scarlet,1);tri(a,c,g,blue,1);tri(a,g,f,ink,1)
    tri(g,d,f,blue,1);tri(g,c,d,ink,1);tri(f,d,e,rust,1)
    tri(e,d,v(.208,-.015,-.275),ink,1)
    tri(b,c,w,scarlet,2);tri(w,tip,b,fire,2)
    tri(c,w,tip,ink,2);tri(c,tip,v(.466,.061,-.119),blue,2)
    tri(c,v(.466,.061,-.119),d,ink,2)
    tri(d,fang,v(.466,.061,-.119),rust,2);tri(d,fang,v(.384,.039,-.183),ink,2)
    tri(d,tip2,v(.359,.046,-.116),blue,2)
    tri(d,v(.31,.019,-.263),tip2,scarlet,2)
    // Paired incandescent thrusters
    const nozzle=v(.069,.012,-.18),tip3=v(.085,.034,-.33)
    tri(nozzle,v(.138,.015,-.053),v(.064,.069,-.075),scarlet)
    tri(nozzle,v(.108,.044,-.12),tip3,fire)
    tri(nozzle,v(.07,.021,-.092),tip3,hot)
    // Curved segmented tail, capped by a forward pointing barb
    const joints=[[-.009,-.164,.061],[.052,-.307,.042],[.168,-.34,.037],[.258,-.257,.028],[.266,-.135,.016],[.21,-.056,.001]]
    for(let i=1;i<joints.length;i++){
      const [y,z,r]=joints[i-1],[Y,Z,R]=joints[i];
      const p=v(r,y,z),q=v(R,Y,Z)
      quad(p,v(0,y+r,z-r*.7),v(0,Y+R,Z-R*.7),q,i===5?fire:i%2?ink:gun,i===4?scarlet:blue)
      quad(q,v(0,Y-R,Z+R*.7),v(0,y-r,z+r*.7),p,i===5?hot:ink,i===5?fire:rust)
    }
    // Crown spines are expanded only on the queen
    const spike=v(.24,.34,-.183)
    tri(edge,spike,haunch,ink,3);tri(peak,edge,spike,scarlet,3);tri(peak,spike,haunch,blue,3)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geom.setAttribute('joint',new T.Float32BufferAttribute(parts,1))
  const common=`
    varying vec3 rgb;
    varying float depth;
    uniform float sec;
    float beat(){return instanceColor.x+sec*mix(17.,7.,instanceColor.z);}
  `
  const skin=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,uniforms:{sec:{value:0}},
    vertexShader:common+`
    attribute float joint;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      vec3 p=position;
      float k=beat(),s=sign(p.x);
      if(joint>2.5){p*=instanceColor.z;}
      else if(joint>.5){
        if(joint>1.5){
          vec2 wrist=vec2(s*.283,.084);
          p.xy=wrist+turn(s*(-.16+.43*sin(k-.92)))*(p.xy-wrist);
        }
        vec2 shoulder=vec2(.072*s,.032);
        p.xy=shoulder+turn(s*(.14+.46*sin(k)))*(p.xy-shoulder);
        p.z-=.06*cos(k)*abs(p.x);
      }
      vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);
      depth=-v.z;
      rgb=mix(color,vec3(1.,.98,.73),instanceColor.y);
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`
      varying vec3 rgb;
      varying float depth;
      void main(){
        float f=1.-exp(-.000061*depth*depth);
        gl_FragColor=vec4(mix(rgb,vec3(.951,.675,.452),f),1.);
      }`
  })
  const lights=new T.BufferGeometry()
  const pivots=[],corners=[]
  for(const p of [[0,.016,.229],[-.078,.032,-.236],[.078,.032,-.236],[0,.246,-.096]]){
    for(let k of [-1,-1, 1,-1, 1,1,-1,-1,1,1,-1,1])corners.push(k)
    for(let i=0;i<6;i++)pivots.push(...p)
  }
  lights.setAttribute('position',new T.Float32BufferAttribute(pivots,3))
  lights.setAttribute('corner',new T.Float32BufferAttribute(corners,2))
  const glow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:skin.uniforms,
    vertexShader:common+`
      attribute vec2 corner;varying vec2 uv0;
      void main(){
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        depth=-v.z;
        float radius=length(instanceMatrix[0].xyz)*(.166+.019*sin(beat()*2.));
        v.xy+=radius*corner;v.z+=radius*.31;
        uv0=corner;rgb=mix(vec3(1.,.053,.022),vec3(1.,.9,.62),instanceColor.y);
        gl_Position=projectionMatrix*v;
      }
    `,
    fragmentShader:`
      varying vec2 uv0;varying vec3 rgb;varying float depth;
      void main(){
        float r=dot(uv0,uv0);
        float gain=.82*exp(-4.8*r)+exp(-74.*r);
        gl_FragColor=vec4(rgb,gain*exp(-.00012*depth*depth));
      }
    `
  })
  const body=new T.InstancedMesh(geom,skin,capacity),fireflies=new T.InstancedMesh(lights,glow,capacity)
  body.instanceMatrix.setUsage(T.DynamicDrawUsage)
  body.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  fireflies.instanceColor=body.instanceColor;fireflies.instanceMatrix=body.instanceMatrix
  body.name='Rift scorpions';fireflies.name='Solar lances'
  body.frustumCulled=fireflies.frustumCulled=false;body.count=fireflies.count=0
  scene.add(body,fireflies)
  const rot=new T.Euler(0,0,0,'YXZ'),matrix=new T.Matrix4()
  function draw(enemies,t){
    let n=0;skin.uniforms.sec.value=t
    for(let i=0;i<enemies.length&&n<capacity;i++){
      const a=enemies[i]
      if(!a||a.alive===false)continue
      const scale=a.size||1
      rot.set(.075+.07*Math.sin(t*5+i*5.6),a.h||0,a.bank||0)
      matrix.makeRotationFromEuler(rot).multiplyScalar(scale)
      matrix.elements[15]=1;matrix.setPosition(a.x,a.y,a.z)
      body.setMatrixAt(n,matrix)
      body.instanceColor.setXYZ(n,i*2.399963,Math.min(1,Math.max(0,a.hit||0)),+!!a.boss)
      n++
    }
    fireflies.count=body.count=n
    if(n){body.instanceColor.needsUpdate=true;body.instanceMatrix.needsUpdate=true}
  }
  return {draw}
}
