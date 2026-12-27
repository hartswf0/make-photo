"""The rules of a LEGO mould, for the animals that were in the yard first: the dog, the cat, the raccoon, the rat, the squirrel.
   Measured from LEGO's own moulds in the LDraw library. The newer animals follow the same rules in skin.js."""
import re
PLASTIC=r"""
  /* ---------- PLASTIC. A mould comes in a few flat colours with a clean line between them. These are LEGO's own (LDraw colour table). Whatever shade the sculpt asks for, it gets the nearest one that the animal is moulded in. ---------- */
  /* ---------- SHADOWS OUT TO EIGHTY METRES. The sharp map covers what is round you; past its edge the wide one takes over, so nothing grows a shadow as you walk up to it (shade.js fills it) ---------- */
  api.far=(()=>{const blank=new T.Texture(),map={isWebGLRenderTarget:true,texture:blank},M={elements:new Float32Array(16)},K=T.ShaderChunk,k='shadowmap_pars_fragment',a='float getShadow(';if(K[k].split(a).length!==2)return null;
   for(const n of['phong','standard','physical','lambert','toon'])if(T.ShaderLib[n])Object.assign(T.ShaderLib[n].uniforms,{farMap:{value:map},farM:{value:M}});
   K[k]=K[k].replace('#ifdef USE_SHADOWMAP','#ifdef USE_SHADOWMAP\nuniform sampler2D farMap;uniform mat4 farM;').replace(a,'float getShadow0(').replace(/#endif\s*$/,`float getShadow(sampler2D sm,vec2 sz,float bi,float ra,vec4 sc){float s=getShadow0(sm,sz,bi,ra,sc);if(farM[3][3]<.5)return s;vec3 c=sc.xyz/sc.w;vec2 q=abs(c.xy-.5)*2.;float e=smoothstep(.86,.97,max(q.x,q.y));if(e<=0.)return s;vec3 f=(farM*vec4(c,1.)).xyz;float t=1.;if(all(lessThan(abs(f.xy-.5),vec2(.496)))&&f.z<1.){vec2 o=vec2(.75/1024.);f.z-=.0011;t=.25*(texture2DCompare(farMap,f.xy+o,f.z)+texture2DCompare(farMap,f.xy-o,f.z)+texture2DCompare(farMap,f.xy+vec2(o.x,-o.y),f.z)+texture2DCompare(farMap,f.xy+vec2(-o.x,o.y),f.z));}return mix(s,t,e);}
#endif`);return{map,M,blank}})();
  api.plastic=(()=>{const C={black:0x1b1b1d,white:0xf4f4f4,tan:0xe4cd9e,dktan:0x958a73,rbrown:0x5f3109,dkbrown:0x352100,nougat:0xd09168,mnougat:0xaa7d55,dkorange:0xa95500,orange:0xe37a1c,lgrey:0xa0a5a9,dgrey:0x6c6e68,pink:0xe4adc8,dkred:0x720e0f,gold:0xf8bb3d,teal:0x008f9b,sblue:0x5a93db,olive:0x737a3a,green:0x4b9f4a,red:0xc91a09};
   const S={Dog:'dkorange black rbrown tan white orange',Cat:'orange dkorange white black',Shade:'dgrey black white lgrey',Raccoon:'dgrey black white lgrey',Rat:'dgrey black white pink dkbrown',Squirrel:'dkorange rbrown tan black white',
    Deer:'mnougat rbrown white black tan',Fawn:'mnougat white black rbrown',Armadillo:'dktan dgrey nougat black white',Possum:'lgrey dgrey white black pink',Baboon:'dgrey black white tan gold lgrey dkred',
    Donkey:'dgrey black lgrey white',Turtle:'olive black rbrown white',Frog:'green olive black white',Bird:'red black orange dkred','Blue jay':'sblue white black lgrey',Chickadee:'lgrey black white tan'};
   const pal={},lin=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),make=(n,wild)=>{const L=S[n].split(' ').map(k=>{const h=C[k];return[h>>16&255,h>>8&255,h&255].map(v=>{v/=255;return wild?v+(lin(v)-v)*.66:v})});while(L.length<7)L.push(L[0]);return L.flat()};
   for(const n in S)pal[n]=make(n,/Deer|Fawn|Arma|Poss|Bab/.test(n));
   const head=(f,q,k='1.')=>{q.uniforms.pal={value:q.pal};return'uniform vec3 pal[7];\n'+f.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 c=diffuseColor.rgb*'+k+',b=c;float m=9.;for(int i=0;i<7;i++){vec3 d=c-pal[i];float e=dot(d*d,vec3(.35,.5,.15));if(e<m){m=e;b=pal[i];}}diffuseColor.rgb=b;}')};
   /* the donkey, the turtle, the frog and the birds came with photographs for skin. They keep their shapes and are moulded in the same plastic */
   const U=.275/20,cell=(w,h,d,c,top=1)=>{const P=[],N=[],put=(g,x,y,z)=>{g=g.toNonIndexed();const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(n.getX(i),n.getY(i),n.getZ(i))}};if(h)put(new T.BoxGeometry(w*20*U-.004,h*8*U,d*20*U-.004),0,h*4*U,0);const rows=[];if(top)for(let i=0;i<w;i++)for(let j=0;j<d;j++){const x=(i-(w-1)/2)*20*U,z=(j-(d-1)/2)*20*U;put(new T.CylinderGeometry(6*U,6*U,4*U,14),x,(h*8+2)*U,z);rows.push([x,h*8*U,z,20*U])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));const m=new T.Mesh(g,new T.MeshPhongMaterial({color:c,shininess:70,specular:0x262626}));m.castShadow=m.receiveShadow=true;m.name='Brick '+w+' x '+d;if(top)m.userData.socketRows=rows;return m};
   const done=new WeakSet(),dress=a=>{const n=a.name,P_=pal[n];if(!P_||!/^(Donkey|Turtle|Frog|Bird|Blue jay|Chickadee)$/.test(n))return;const odd=[];a.root.traverse(o=>{if(!o.isMesh)return;if(/^ABS/.test(o.name)){odd.push(o);return}const m=o.material,skin=n!=='Donkey'&&(m.vertexColors||m.map);if(!skin||m.isMeshBasicMaterial||m.transparent&&m.opacity<.9)return;if(!done.has(m)){done.add(m);const was=m.onBeforeCompile;m.bumpMap=m.normalMap=null;if('roughness'in m){m.roughness=.34;m.roughnessMap=null;if('clearcoat'in m)m.clearcoat=0;if('sheen'in m)m.sheen=null}else{m.shininess=70;m.specular?.setHex(0x262626)}m.onBeforeCompile=(s,r)=>{was?.call(m,s,r);s.pal=P_;s.fragmentShader=head(s.fragmentShader,s,n==='Turtle'?'1.7':n==='Frog'?'2.6':'1.').replace('#include <map_fragment>','#ifdef USE_MAP\n diffuseColor*=mapTexelToLinear(texture2D(map,vUv,4.));\n#endif')};const k='mould '+(was||'').toString().length+n;m.customProgramCacheKey=()=>k;m.needsUpdate=true}});
    if(!odd.length)return;/* packs made of bricks a third of the size of any other brick: off, and something that fits the ground's studs in their place */
    a.root.updateMatrixWorld(true);const inv=a.root.matrixWorld.clone().invert(),B=new T.Box3(),b=new T.Box3(),t=new T.Matrix4();for(const o of odd){o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox).applyMatrix4(t.multiplyMatrices(inv,o.matrixWorld));B.union(b)}const host=odd[0].parent,H=host.matrixWorld.clone().invert(),W=new T.Vector3().setFromMatrixScale(host.matrixWorld),c=B.getCenter(new T.Vector3());for(const o of odd){o.parent.remove(o)}
    const add=(m,x,y,z)=>{const p=new T.Vector3(x,y,z).applyMatrix4(a.root.matrixWorld).applyMatrix4(H);m.position.copy(p);m.scale.set(1/W.x,1/W.y,1/W.z);host.add(m);return m};
    if(n==='Donkey'){add(cell(2,1,2,C.rbrown),c.x,B.max.y-.26,c.z).userData.socketRows=null;add(cell(2,2,2,C.dkred),c.x,B.max.y-.26+8*U,c.z)}
    else if(n==='Turtle')add(cell(1,0,1,C.olive),c.x,B.max.y-.085,c.z)};
   return{C,pal,head,dress,cell}})();
  const PELT={},pelt=n=>PELT[n]??=(()=>{const m=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:70,specular:0x262626});m.onBeforeCompile=q=>{q.pal=api.plastic.pal[n];q.fragmentShader=api.plastic.head(q.fragmentShader,q)};m.customProgramCacheKey=()=>'mould';return m})();
"""
def legal(s):
    def r(a,b,n=1):
        nonlocal s
        c=s.count(a);assert c==n,(a[:90],c);s=s.replace(a,b)
    def cut(a,b,new):
        nonlocal s
        assert s.count(a)==1,(a[:80],s.count(a));i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
    cut("  const pelts=new T.MeshPhongMaterial({","  const ink=0x101010,",PLASTIC)
    s=s.replace("mat:pelts,","mat:skin_,")
    r("const dynamic=new T.Mesh(geo,pelts);","const dynamic=new T.Mesh(geo,skin_);")
    r("const legH=dog?.514","const skin_=pelt(cat&&X<0?'Shade':name),lu=.275/20/s;const legH=dog?.514")
    r('for(let side of sym)pad(side*.151,.078,.315,.009,.018,.014,0xc89a45,0);','')
    # the donkey: his own shape, and his own markings from the reference sheet, but no hair on him: three plastics
    r("const SHELLS=(opt&&opt.shells)||14,","const SHELLS=0,")
    r("map:furMap,bumpMap:furMap,bumpScale:.022,roughness:.48,metalness:0,\n    sheen:mono(.135,.12,.115)})","map:furMap,roughness:.36,metalness:0})")
    a=s.index('"float vy=1.-(349.-241.*vProj.y)/354.;');b=s.index('"pc=pow(pc,1.28);',a);q=s[a:b];import re as _r
    q=_r.sub(r"texture2D\((tSide|tTop|tFront|tRear|tHead),((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)\.r",r"BL(\1,\2)",q);s=s[:a]+q+s[b:]
    r('uniform sampler2D strand,tSide,tTop,tFront,tRear,tHead;varying float vFur;varying vec4 vProj;varying vec4 vAux;varying vec3 vHA;varying vec3 vHB;\\n"+\n        sh.fragmentShader.replace','uniform sampler2D strand,tSide,tTop,tFront,tRear,tHead;varying float vFur;varying vec4 vProj;varying vec4 vAux;varying vec3 vHA;varying vec3 vHB;\\nfloat BL(sampler2D t,vec2 p){float s=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=.0022*sqrt(float(i)+.5)*1.6;s+=texture2D(t,p+vec2(cos(a),sin(a)*2.2)*r).r;}return s/12.;}\\n"+\n        sh.fragmentShader.replace')
    r('diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.055,.968,.89)*pc*(.79+.36*texture2D(map,vUv).r),vProj.z);','if(vProj.z>.5)diffuseColor.rgb=pc>.6?vec3(.52,.55,.57):pc<.075?vec3(.02):vec3(.19,.195,.185);else diffuseColor.rgb=dot(diffuseColor.rgb,vec3(.33))<.1?vec3(.02):vec3(.19,.195,.185);')
    r('const hairMat=new T.MeshLambertMaterial({','const hairMat=new T.MeshLambertMaterial({visible:false,')
    # eyes: a black dot and a glint, as printed on every one of them
    cut("      eye(.002,-.006,.039,.026,.012,","      if(coon){","      {const R_=Math.max(pupil*1.15,2.1*lu*(mouse?.62:1));if(dog||coon)eye(0,-.004,R_*1.42,R_*1.42,.012,dog?0xc98a4a:0xb4b7ba);eye(0,-.001,R_,R_,.0125,0x0b0b0c);eye(R_*.36,.0125,R_*.27,R_*.27,.004,0xffffff,-R_*.3);}\n")
    r('(.89+fleck()*.17)*(h<0?1+h*.19:1)','1')
    r('return z>.15?0xa4967f:0x544c42;','return 0x8a877e;');r('if(t>.57&&m<.108&&z<.17)return 0x574f46;','if(t>.57&&m<.108&&z<.17)return 0x282423;');r('return t<.5?0x857c6f:grey','return 0x8a877e')
    r('coon?0x554e47:0x983718;','coon?0x8a877e:0x983718;')
    r(' forest.add(animals);animals.traverse(o=>',' for(const a of api.animals)api.plastic.dress(a);\n forest.add(animals);animals.traverse(o=>')
    # no whiskers: nothing that thin leaves a mould
    cut("      if(cat||coon||rat||nut){\n        for(let j=0;j<5;j++)thread(","      let crease=[];","")
    r("        if(!cat)pad(px+dx+u*len*.31,-legH+.011,D[2]+p+len,.0045,.006,.014,coon?0x937961:coffee,id+3,u*.26,0,4)\n","")
    r('let count=coon?5:4;','let count=0;')
    r('let w=coon?.042:dog?.046:cat?.036:.032,p=coon?.092:.066;\n      pad(px,-legH+.033,D[2]+.018,w,.036,p,foot,id+3,0,0,6);','let w=coon?.056:dog?.058:cat?.05:.042,p=coon?.108:dog?.1:.082;\n      pad(px,-legH+.036,D[2]+.034,w,.04,p,foot,id+3,0,0,8);')
    # the bricks that were cut to fit come off; one stud goes on, the size of the studs on the ground
    i=s.index("    const pitch=dog?.114:cat?.113:.133;");j=s.index("    for(let j=0;j<joint.length;j+=3){",i)
    s=s[:i]+"""    if(!mouse){const z=dog?-.06:-.08,p=20*lu;let top=-9,w=0;for(let j=0;j<rings.length-1;j++)for(const q of[-.4,0,.4]){const Z=z+q*p,[a,b]=[rings[j],rings[j+1]];if(Z<a[0]||Z>b[0])continue;const t=(Z-a[0])/(b[0]-a[0]);if(dog||q===0)top=Math.max(top,a[1]+a[3]+(b[1]+b[3]-a[1]-a[3])*t);w=a[2]+(b[2]-a[2])*t}
      const y=top+(dog?.4:-1.6)*lu,B0=dog?0:-6,studC=cat?coat:coat2,W_=Math.min(p*.5,w*.97),L_=p*.5,tri3=(...P)=>{for(const q of P)idx.push(v(q[0],q[1],q[2],studC,0))},quad4=(a,b,c,d)=>{tri3(a,b,c);tri3(a,c,d)},R1=[[-1,-1],[-1,1],[1,1],[1,-1]],lv=(e,Y)=>R1.map(([a,b])=>[a*(W_-e),Y,z+b*(L_-e)]),T0=lv(1.2*lu,y),M0=lv(0,y-1.2*lu),K0=lv(0,y-8*lu);
      if(dog){quad4(...T0);for(let q=0;q<4;q++){const n=(q+1)%4;quad4(M0[q],M0[n],T0[n],T0[q]);quad4(K0[q],K0[n],M0[n],M0[q])}}
      const N=12,at=(i,R_,Y)=>[R_*lu*sin(i/N*tau),Y,z+R_*lu*cos(i/N*tau)];for(let i=0;i<N;i++){quad4(at(i,6,y+B0*lu),at(i+1,6,y+B0*lu),at(i+1,6,y+3.3*lu),at(i,6,y+3.3*lu));quad4(at(i,6,y+3.3*lu),at(i+1,6,y+3.3*lu),at(i+1,5.3,y+4*lu),at(i,5.3,y+4*lu));tri3(at(i,5.3,y+4*lu),at(i+1,5.3,y+4*lu),[0,y+4*lu,z])}
      (a.root.userData.socketRows??=[]).push([0,y,z,p,new T.Quaternion(),0])}
"""+s[j:]
    r("const p=.105,M=","const p=.275,M=");r("makeTranslation(-1.5*p,TOYS.topOf(h)-.8,-.5*p)","makeTranslation(-.5*p,TOYS.topOf(h)-.8,0)");r("makeTranslation(-1.5*p,.55,-.33)","makeTranslation(-.5*p,.5,-.3)");r("for(let i=0;i<4;i++)for(let j=0;j<2;j++)M.cells.push([i,j])","for(let i=0;i<2;i++)M.cells.push([i,0])")
    r("const mountOf=h=>{if(h.mount)return h.mount;if(h.fixed_)return null;","const mountOf=h=>{if(h.mount)return h.mount;if(h.fixed_)return null;if(h.a?.wild){const S=h.a.socks;return S?h.mount=fin_({p:.275,k:.275/PI_,wild:true,quad:true,local:new T.Matrix4(),cells:S.map((_,i)=>[0,i]),f:0}):null}")
    r("const M=mountOf(h);if(!M)return bodyM(h,out,0);if(M.person","const M=mountOf(h);if(!M)return bodyM(h,out,0);if(M.wild){h.root.updateMatrixWorld();return h.a.sockM(out)}if(M.person")
    r("box(1.5,-.2,.5,3.96,.4,1.96);box(1.5,-1.3,1.35,1.96,2.4,.34);","box(.5,-.2,0,1.96,.4,.96);box(.5,-.75,.4,.96,1.1,.2);");r("for(let i=0;i<4;i++)for(let j=0;j<2;j++){const m=new T.Mesh(s,brM)","for(let i=0;i<2;i++)for(let j=0;j<1;j++){const m=new T.Mesh(s,brM)")
    r("/it.s.length()):M.k,yaw_=","/it.s.length()):it.P?Math.min(M.k,((isP(h)?1.3:h.donkey?1.7:h.a.L)*.9+.15)/it.s.length()):M.k,yaw_=")
    return s
