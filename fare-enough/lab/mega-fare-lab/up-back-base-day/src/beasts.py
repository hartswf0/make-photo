def apply(r,cut,B):
    r("    let oldTime=-1,phase=a.phase/tau;\n    a.pose=(t,m,pace)=>{","    /*QUAD*/\n    a.pose=(t,m,pace)=>{")
    cut("    /*QUAD*/\n","\n    };\n  }\n  mammal('Dog'",open(B+'beast_quad.js').read()+"  }\n  mammal('Dog'")
    r("Array.from({length:21},()=>new T.Matrix4()),E=","Array.from({length:24},()=>new T.Matrix4()),E=")
    r("color,0,2,cl(v0*1.81),taper)","color,...(v0<.3?[23,2,v0/.3]:v0<.62?[2,21,(v0-.3)/.32]:[21,22,cl((v0-.62)/.3)]),taper)")
    # torso behind the ribs follows the pelvis; limb skin bends at the joint, not along the bone
    r("    const geo=new T.BufferGeometry(),position=new T.Float32BufferAttribute(data,3);\n    geo.setAttribute('position',position);geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();\n    position.setUsage",
"""    for(let j=0;j<joint.length;j+=3){const A=joint[j],B=joint[j+1],w=joint[j+2],z=data[j+2],e=x=>{x=cl(x);return x*x*(3-2*x)};
      if(A===0&&w===0&&z<-.15){joint[j+1]=23;joint[j+2]=e((-.15-z)/.2)}
      else if(A>=5&&A<21&&B===A+1){const n=(A-5)%4;joint[j+2]=n===0?e((w-.6)/.5):n===1?e((w-.55)/.6):e((w-.5)/.55);if(n===0&&w<=.03){joint[j]=(A-5)/4>=2?23:0;joint[j+1]=A;joint[j+2]=.55}}}
    const geo=new T.BufferGeometry(),position=new T.Float32BufferAttribute(data,3);
    geo.setAttribute('position',position);geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();
    position.setUsage""")
    cut("    a.pose=(t,m,p)=>{\n      const x=g.position.x,z=g.position.z,swim=","\n    }\n  }\n  for(let i=0;i<9;i++)wet(",open(B+'beast_wet.js').read()+"  }\n  for(let i=0;i<9;i++)wet(")
    r("creekStudy.buildPond(turtle,o,far),turtle?11:6)","creekStudy.buildPond(turtle,o,far),turtle?16:12)")
    r("        a.fear=2;\n      }else if(a.actor?.recover>0){\n","        a.fear=2;if(a.actor?.rag)a.ragSkin(a.actor.rag);else if(a.quad||a.wet)a.pose(t)\n      }else if(a.actor?.recover>0){\n        if(a.quad||a.wet)a.pose(t);\n")
    r("        let ax=a.tx-p.x,az=a.tz-p.z,dist=Math.hypot(ax,az),run=a.fear>0;","        a.lod=Math.hypot(dx,dz);if(a.go){a.go(t,dt,alert);a.shadow.position.set(p.x,ground(p.x,p.z)+.014,p.z);a.shadow.rotation.y=g.rotation.y;a.shadow.scale.setScalar(1/(1+max(0,p.y-a.h-a.shadow.position.y)*1.2));continue}\n        let ax=a.tx-p.x,az=a.tz-p.z,dist=Math.hypot(ax,az),run=a.fear>0;")

    fur=open(B+'fur.b64').read()
    r("  const pelts=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:34,specular:0x1a191a});","""  const pelts=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:22,specular:0x141314});
  {/* the hair is the donkey's: a patch of flank from its reference photograph, laid along each body */
   const im=new Image(),hair=new T.Texture(im);hair.wrapS=hair.wrapT=T.MirroredRepeatWrapping;hair.anisotropy=4;im.onload=()=>{hair.needsUpdate=true};im.src='data:image/jpeg;base64,"""+fur+"""';
   pelts.onBeforeCompile=q=>{q.uniforms.hair={value:hair};q.vertexShader='attribute vec3 skinAt;varying vec3 vSk;\\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nvSk=skinAt;');
    q.fragmentShader='uniform sampler2D hair;varying vec3 vSk;\\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\\nvec3 hn=abs(normalize(cross(dFdx(vSk),dFdy(vSk))+1e-9));hn=pow(hn,vec3(3.));hn/=hn.x+hn.y+hn.z;float hr=texture2D(hair,vSk.zy*2.6).r*hn.x+texture2D(hair,vSk.zx*2.6).r*hn.y+texture2D(hair,vSk.xy*2.6).r*hn.z;diffuseColor.rgb*=mix(1.,.42+1.16*hr,smoothstep(.012,.05,dot(diffuseColor.rgb,vec3(.34))));')}}""".replace('\\\\n','\\n'))
    r("geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();\n    position.setUsage","geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setAttribute('skinAt',new T.Float32BufferAttribute(data.slice(),3));geo.setIndex(idx);geo.computeVertexNormals();\n    position.setUsage")

    r("    a.pose=(t,open,drive,flare,bend,pitch)=>{",open(B+'beast_bird.js').read()+"    a.pose=(t,open,drive,flare,bend,pitch)=>{")
    r("        const resting=a.sites[a.depart];","        if(a.drive){a.fly(t,dt);a.shadow&&a.shadow.position.set(p.x,ground(p.x,p.z)+.014,p.z);continue}\n        const resting=a.sites[a.depart];")
    r("  a.pose=(t)=>{\n    const dt=last===null",open(B+'beast_donkey.js').read()+"  a.pose=(t)=>{\n    const dt=last===null")

r("const command=mounted?{throttle:drive,steer:turn,pace}:autopilot(dt/n);\n      horse.update(dt/n,command,ground);","const command=a.seat?{throttle:0,steer:0,pace:0}:mounted?{throttle:drive,steer:turn,pace}:a.auto?a.auto:autopilot(dt/n);\n      horse.update(dt/n,command,(x,z)=>ground(x,z)+(a.lift||0));")
r("    a.yaw=S.heading;a.tx=S.x;","    for(const l of horse.legDefs)horse.bones[l.b0].scale.setScalar(a.noLegs?.001:1);horse.bones.find(b=>b.name==='head').scale.setScalar(a.noHead?.001:1);if(a.skate&&!a.seat){const v=S.speed*1.1*dt;S.x+=sin(S.heading)*v;S.z+=cos(S.heading)*v}\n    a.yaw=S.heading;a.tx=S.x;")
r("      horse.place(x,z,h,ground);targetX=x;","      horse.place(x,z,h,(x,z)=>ground(x,z)+(a.lift||0));targetX=x;")
r("horse.update(0,{throttle:0,steer:0,pace:0},ground)","horse.update(0,{throttle:0,steer:0,pace:0},(x,z)=>ground(x,z)+(a.lift||0))")
