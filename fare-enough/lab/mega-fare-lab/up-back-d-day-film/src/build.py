# Builds ../index.html from the Breakaway yard, the D-Day sea and the files beside this one.
import os
B=M=os.path.dirname(os.path.abspath(__file__))+'/';LAB=B+'../../'
MOVIE=(open(M+'head.js').read()+open(M+'apart.js').read()+open(M+'who.js').read()+open(M+'weave.js').read()+open(M+'kit.js').read()+open(M+'mount.js').read()+open(M+'roll.js').read()+open(M+'net.js').read()+open(M+'bench.js').read()+open(M+'tail.js').read())
import json,re
s=open(LAB+'up-back-cerebro/breakaway-v2-leonidas.html').read();n0=len(s)
def r(a,b,c=1,must=1):
    global s
    assert s.count(a)>=must,(a[:80],s.count(a));s=s.replace(a,b,c)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);assert s.count(a)==1,(a[:60],s.count(a));s=s[:i]+new+s[j+len(b):]
exec(open(B+'beasts.py').read());apply(r,cut,B)
src=LAB+'up-back-d-day/src/';man=['core.js','sea-wasm.js','sea.js','beach.js','props.js','hull.js','craft.js','bodies.js','rope.js']
parts_={f:open(src+f).read() for f in man}
def rb(a,b):
    t=parts_['bodies.js'];assert t.count(a)==1,(a[:70],t.count(a));parts_['bodies.js']=t.replace(a,b)
rb("function physics(p,dt){","function physics(p,dt){if(p.rag||p.seat)return;")
rb(" put('torso',O[0],O[1],O[2],X,U,Z,k*bw,k,k*(.45+.55*bw),K.coat);\n"," const GP=p.rag&&p.ragPts;if(GP){const [a,b,c,d,e]=GP;for(let i=0;i<3;i++){O[i]=(a[i]+b[i])/2;U[i]=(c[i]+d[i])/2-O[i];X[i]=a[i]-b[i]+c[i]-d[i]}unit(U);unit(X);cross(X,U,Z);unit(Z);cross(U,Z,X);pole[0]=Z[0];pole[1]=Z[1];pole[2]=Z[2]}\n put('torso',O[0],O[1],O[2],X,U,Z,k*bw,k,k*(.45+.55*bw),K.coat);\n")
rb("for(const F of p.feet){boot(F,k);const w=.9*k*(.55+.45*bw);","for(const F of p.feet){const w=.9*k*(.55+.45*bw);if(GP){const i=F.i,kn=GP[7+i],ft=GP[11+i];at(O,X,U,Z,side(i)*.105*k*(.6+.4*bw),0,0,A1);pole[0]=Z[0];pole[1]=Z[1];pole[2]=Z[2];bone('thigh',A1,kn,w,K.legs);bone('shin',kn,ft,w,K.legs);const by=[lY[0],lY[1],lY[2]],bx=[lX[0],lX[1],lX[2]],bz=[lZ[0],lZ[1],lZ[2]];put('boot',ft[0]-by[0]*.1*k,ft[1]-by[1]*.1*k,ft[2]-by[2]*.1*k,bx,by,bz,w,k,k,0xffffff);continue}boot(F,k);")
rb("const sd=side(i);at(O,X,U,Z,sd*.315*k*bw,.41*k,0,S);","const sd=side(i);at(O,X,U,Z,sd*.315*k*bw,.41*k,0,S);if(GP){pole[0]=Z[0];pole[1]=Z[1];pole[2]=Z[2];const w=.95*k*(.5+.5*bw);bone('upper',S,GP[9+i],w,K.coat);bone('fore',GP[9+i],GP[13+i],w,K.coat);continue}")
rb("if(fall>.3){hZ[0]=Z[0];hZ[1]=Z[1];hZ[2]=Z[2]}cross(hU,hZ,hX);","if(fall>.3){hZ[0]=Z[0];hZ[1]=Z[1];hZ[2]=Z[2]}if(GP){at(O,X,U,Z,0,.515*k,.01*k,N1);for(let i=0;i<3;i++){hU[i]=GP[5][i]-N1[i];hZ[i]=GP[6][i]-GP[5][i]}unit(hU);unit(hZ)}cross(hU,hZ,hX);")
rb("a[j+13]=oy;","a[j+13]=oy+yo;")
rb("let sink=null;","let sink=null,yo=0;")
rb("function pose(p,dt){","function pose(p,dt){yo=sink?0:p.lift||0;")
rb(" put('torso',O[0],O[1],O[2],X,U,Z,k*bw"," {const f=p.fr||(p.fr=new Float32Array(12));for(let i=0;i<3;i++){f[i]=O[i];f[3+i]=X[i];f[6+i]=U[i];f[9+i]=Z[i]}f[1]+=yo}\n put('torso',O[0],O[1],O[2],X,U,Z,k*bw")
rb("for(const F of p.feet){const w=.9*k*(.55+.45*bw);","for(const F of p.feet){if(p.noLegs)break;const w=.9*k*(.55+.45*bw);")
rb("put('head',N1[0],N1[1],N1[2],hX,hU,hZ,hs,hs,hs,K.mask);","if(!p.noHead)put('head',N1[0],N1[1],N1[2],hX,hU,hZ,hs,hs,hs,K.mask);")
rb("hat=(kind,y,z,sc,col)=>{","hat=(kind,y,z,sc,col)=>{if(p.noHead)return;")
dd=open(B+'solid.js').read()+'\n'+open(B+'rag.js').read()+'\n'+'\n'.join('/* D-Day: '+f+' */\n'+parts_[f] for f in man).replace('</script','<\\/script')
r("<script>\n(async()=>{\n'use strict';","<script>\n"+dd+"\nwindow.SHORE={oz:140,y0:-2.95};\n</script>\n<script>\n(async()=>{\n'use strict';")
# ground: the hill at the far end opens, and the road runs down to the beach
r("+sm(58,100,z)*(6+5*cos(x*.08))","+sm(58,100,z)*sm(44,84,abs(x))*(6+5*cos(x*.08))")
r("function relief(x,z){\n","function relief(x,z){\n if(z>84){const D_=window.D,a=abs(x),b=SHORE.y0+D_.beachProfile(x,z-SHORE.oz)+D_.duneHeight(x,z-SHORE.oz)*(1-sm(90,100,z)*0),cliff=sm(58,86,a)*(9+6*sin(x*.07+z*.05)+3*sin(z*.17))*(1-sm(176,226,z)),c=b+cliff;return z>=98?c:mix(relief0(x,z),c,sm(84,98,z))}return relief0(x,z)}\nfunction relief0(x,z){\n")
r("function ground(x,z){\n","function ground(x,z,top){\n if(z>112){const S=api.shore;let y=z<SHORE.oz+60&&abs(x)<47&&S?D.ground.sample(x,z-SHORE.oz,SHORE).y+SHORE.y0:relief(x,z);if(S&&abs(x)<49)y=Math.max(y,S.height(x,z,top));return y}\n")
r(" const height=(x,z)=>{\n"," const height=(x,z)=>{\n   if(z>112)return ground(x,z);\n")
s=s.replace(",-148,92)",",-148,196)").replace("||b>92)return false","||b>196)return false").replace("||z>91||","||z>195||").replace("wet=pond(m.x,m.z)<1","wet=(m.z>112?(api.shore?.depth(m.x,m.z)>.1?0:9):pond(m.x,m.z))<1")
r(" if(abs(x)<6.8+p||pond"," if(z>90+3*sin(x*.3)&&abs(x)<70||abs(x)<6.8+p||pond")
# the yard's soil turns to sand
r("data[i]=mix(78+bare*50,144+13*a,m)*shade;","if(z>78&&abs(x)<76+w*8){const q2=sm(84,99,z+w*5)*(1-sm(56,72,abs(x)+w*8)),h=215+18*a;data[i]=mix(mix(78+bare*50,144+13*a,m)*shade,h*.98,q2);data[i+1]=mix(mix(89+bare*9,111+8*a,m)*shade,h*.82,q2);data[i+2]=mix(mix(50+bare*11,79+7*a,m)*shade,h*.6,q2);data[i+3]=255;continue}\n  data[i]=mix(78+bare*50,144+13*a,m)*shade;")
r("function scar(x,z,r,color='#39221495'){","function scar(x,z,r,color='#39221495'){if(z>127)return api.shore?.mark(x,z,r,'#4a35205c');")
r("window.yard={scans,cerebro",open(B+'shore.js').read()+"\n"+open(B+'hurt.js').read()+"\n"+MOVIE+"\nwindow.yard={all,shore,peek:x=>eval(x),scans,cerebro")
r("api.cerebro?.head(eye.x,now);dirtyFrame++","api.cerebro?.head(eye.x,now);api.all?.head(eye.x);dirtyFrame++")
r("else if(!studio.follow(dt||.04)){loadView.update(dt);moveCam(dt||.04);api.fingers?.pose()}","else if(!studio.follow(dt||.04)){api.all?.fit();if(!api.all?.cam(dt)){loadView.update(dt);moveCam(dt||.04);api.all?.breathe(dt)}api.fingers?.pose()}")
r("clock>noteEnd)$('note').style.opacity=0;\n}","clock>noteEnd)$('note').style.opacity=0;\n}")
r("api.mouseArm?.draw();api.burnBay","api.shore?.frame(dt);api.all?.frame(dt);api.mouseArm?.draw();api.burnBay")
r("if(m.i===1){target.add(vector(m.yaw,-2));radius=11.4;high=3.85;theta=m.yaw+pi+1.12}","if(m.i===1){const k=api.all?.lead??0;target.add(vector(m.yaw,mix(-2,2.4,k)));radius=mix(11.4,13.2,k);high=mix(3.85,4.5,k);theta=m.yaw+pi+mix(1.12,.5,k)}")
r("if(!m.i){target.add(vector(m.yaw,-2.42));radius=14.3;high=5.44;theta=m.yaw+pi-1.08}","if(!m.i){const k=api.all?.lead??0;target.add(vector(m.yaw,mix(-2.42,2,k)));radius=14.3;high=5.44;theta=m.yaw+pi-mix(1.08,.5,k)}")
r("let orbitOnly=api.smasher?.operator||","let orbitOnly=!!api.all||api.smasher?.operator||")
r("stepPlay(dt){cerebro.step(dt);","stepPlay(dt){api.shore?.step(dt);cerebro.step(dt);api.all?.step(dt);")
r("resetPlay(){leonidas.clear();","resetPlay(){api.shore?.reset();api.all?.reset();leonidas.clear();")
r("else if(k==='m')panel();","else if(k==='m')api.all.setWhole(!api.all.whole);")
r("<title>Up Back · Breakaway v2</title>","<title>Up Back · D-Day</title>\n<meta name=\"claude:search\" content=\"A 3D brick salvage-yard game for a phone browser. Trucks land from boats, crash into real parts and go back together by pulling each part to its green outline. Build with bricks, trade parts with animals, ride and drive anything. Also a LEGO-like physics sandbox, demolition and building game.\">")
r("UP BACK   /   BREAKAWAY  02","UP BACK")
r("distanceToPoint(camera.position)<132","distanceToPoint(camera.position)<(api.all?.whole?999:132)")
r("(api.studs?.active?0:aperture)","(api.studs?.active||api.all?.whole?0:aperture)")
r(" return {tap,undo,reset,update,stacks:occupied,"," return {props:{geometry,wings,wingMat,coilShape,springMat},get spots(){return eligible||[]},fits:g=>tool==='brick'||animalHosts.has(g.host),tap,undo,reset,update,stacks:occupied,")
# any piece can be a brick
r(" const cap=512, height=1.18;"," const cap=2048, height=1.18,topOf=s=>{let y=0;if(s)for(const it of s.items)y+=it.kind?it.h:height;return y},kinds=new Set();let kind=null;\n const putKind=(it,m)=>{const K=it.kind;let M=K.mesh;if(!M||K.n>=K.cap){const c=(K.cap||16)*2,N=new T.InstancedMesh(K.geo,K.mat,c);N.setColorAt(0,new T.Color(1,1,1));N.frustumCulled=false;N.castShadow=N.receiveShadow=true;N.name='Placed pieces';if(M){for(let i=0;i<K.n;i++){M.getMatrixAt(i,kt);N.setMatrixAt(i,kt);M.getColorAt(i,kc);N.setColorAt(i,kc)}scene.remove(M);M.dispose()}K.cap=c;K.mesh=M=N;scene.add(M);kinds.add(K)}kt.copy(m).scale(ks.setScalar(it.s));M.setMatrixAt(K.n,kt);M.setColorAt(K.n++,K.white?kw:it)},kt=new T.Matrix4(),ks=new V(),kc=new T.Color(),kw=new T.Color(1,1,1),endKinds=()=>{for(const K of kinds){K.mesh.count=K.n;K.mesh.visible=K.n>0;if(K.n)K.mesh.instanceMatrix.needsUpdate=K.mesh.instanceColor.needsUpdate=true}};")
r("   for(const k of gear)k.group.visible=false;\n   if(!history.length&&!hover){bricks.visible","   for(const k of gear)k.group.visible=false;for(const K of kinds)K.n=0;\n   if(!history.length&&!hover){endKinds();bricks.visible")
r("     for(let j=0;j<items.length;j++){\n       work.makeTranslation(0,(j+.5)*height,0).premultiply(world);\n       indexed(work,items[j].turn);bricks.setMatrixAt(n,work);bricks.setColorAt(n++,items[j]);","     let yy=0;for(let j=0;j<items.length;j++){const it=items[j];\n       work.makeTranslation(0,yy+(it.kind?0:.5*height),0).premultiply(world);yy+=it.kind?it.h:height;\n       indexed(work,items[j].turn);if(it.kind)putKind(it,work);else if(n<cap){bricks.setMatrixAt(n,work);bricks.setColorAt(n++,items[j])}")
r("   bricks.count=n;bricks.visible=n>0;\n","   bricks.count=n;bricks.visible=n>0;endKinds();\n")
r("ghost.matrix.makeTranslation(0,((g.filled.get(i)?.items.length||0)+.5)*height,0).premultiply(world);","{const K=heldTile?.kind||(tool==='brick'?kind:null);ghost.geometry=K?K.geo:geometry;ghost.matrix.makeTranslation(0,topOf(g.filled.get(i))+(K?0:.5*height),0).premultiply(world);if(K)ghost.matrix.scale(ks.setScalar(K.real?1/Math.max(1e-4,ks.set(world.elements[4],world.elements[5],world.elements[6]).length()):1))}")
r("center.set(e[12],e[13],e[14]).addScaledVector(axis,height*count+.17);","center.set(e[12],e[13],e[14]).addScaledVector(axis,(count?topOf(g.filled.get(i)):0)+.17);")
r("   const item=new T.Color(color);item.turn=turn;\n","   const item=new T.Color(color);item.turn=turn;const K=heldTile?heldTile.kind:tool==='brick'?kind:null;if(K){if(!frame(g,i,world))return false;const e=world.elements;item.kind=K;item.s=K.real?1/Math.max(1e-4,Math.hypot(e[4],e[5],e[6])):1;item.h=K.H*item.s}\n")
r("   heldTile={color:item.getHex(),type:item.gear?.type||'brick'};","   heldTile={color:item.getHex(),type:item.gear?.type||'brick',kind:item.kind};")
r("   bricks.count=0;bricks.visible=ghost.visible=false;pair(false);","   for(const K of kinds){K.n=0;K.mesh.count=0}kind=null;bricks.count=0;bricks.visible=ghost.visible=false;pair(false);")
r(" return {props:{geometry,"," return {top:topOf,get kind(){return kind},set kind(k){kind=k},props:{geometry,plastic,")
r("      const g=a.root,p=g.position,off=a.phase;","      const g=a.root,p=g.position,off=a.phase;if(a.hush&&!a.bird)continue;if(a.apart){g.visible=false;continue}if(a.seat&&a.name!=='Donkey'){a.fear=a.speed=0;if(a.shadow)a.shadow.position.y=-50;if(a.bird){a.trip=0;a.wait=3;a.pose(t,0,0,0,0,0)}else a.pose(t);continue}")
r("for(const a of api.animals)a.root.visible=cone","for(const a of api.animals)a.root.visible=!a.root.userData.apart&&cone")
r("function collisions(m,dt){\n","function collisions(m,dt){\n if((m.hop?.y||0)>1.1)return;\n")
# bricks do not bend: a crash takes parts off, and loose things are solid bodies
r(" function dent(t,speed,pt,clasp=false){\n"," function dent(t,speed,pt,clasp=false){\n  if(api.kit&&(t.car||t.root===wreck)){if(!clasp&&t.car&&pt)api.kit.knock(t.car,speed,pt.clone());return}\n")
r(" const part=m.hit(x,.55,z,v);"," const part=api.kit?void api.kit.knock(m,v,m.root.localToWorld(new V(x,.55,z))):m.hit(x,.55,z,v);")
r("m.root.scale.z=1-.08*m.wear;","")
r("   if(!t||t.kind!=='cargo'||blocked(t)||t===held&&!release)return false;\n","   if(!t||t.kind!=='cargo'||blocked(t)||t===held&&!release)return false;\n   if(api.kit?.launch(t,v)){if(t===held)t.held=false;return true}\n")
r(" return {step,reset,down,up,cancel,\n"," return {step,reset,down,up,cancel,damage,\n")
r("   t.cooldown=Math.max(0,(t.cooldown||0)-dt);\n   if(t.wasHeld){","   if(api.kit?.ruin(t,dt))return;\n   t.cooldown=Math.max(0,(t.cooldown||0)-dt);\n   if(t.wasHeld){")
r(" function parked(t){\n"," function parked(t){\n   if(api.kit)return;\n")
# together: the libraries the yard already carries, and scenery that breaks the same way for everyone
r("  ondata:null,onchange:null};","  ondata:null,onchange:null,peer:()=>peerLibrary(),code:()=>qrLibrary()};")
r("   impact=Math.max(impact,.2);reclaim(t);return true\n","   all.slice(-binsUsed.length).forEach((o,j)=>o.nid=t.nid+'.'+j);impact=Math.max(impact,.2);reclaim(t);api.all?.together?.netSplit(t,speed,contactPoint);return true\n")
r(" return {targets:()=>all,ram,"," return {releasePart,split,targets:()=>all,ram,")
r(" api.hands?.leave();unride();release();still=false;foot=null;driver=machines[i];"," {const o=api.all?.together?.taken(machines[i]);if(o){api.all.busy(o);return}}\n api.hands?.leave();unride();release();still=false;foot=null;driver=machines[i];")
# animals: the ragdoll takes over from the old wobble, and every machine and thing is solid to them
r("     if(q.held)continue;\n     if(a.airborne){","     if(a.apart||a.seat)continue;if(q.held){api.hurt?.dangle(q);continue}\n     if(a.airborne){")
r("   q.age+=dt;\n   const s=q.mutant,glide=","   q.age+=dt;\n   if(api.hurt?.fly(q,dt)&&q.rag)return;\n   const s=q.mutant,glide=")
r("if(q.age<clamp(4.1","if(q.age<clamp(4.1",1,0)
cut("     if(q.cool>0){q.cool-=dt;continue}\n","toss(p,9,2.25,0xcfab79);beep(159,.09)\n","     if(q.cool>0)q.cool-=dt;\n     api.hurt?.touch(q,dt)\n")
r(" return {targets:()=>bodies,step,reset,bindSaddles}"," return {targets:()=>bodies,suspend,resume,step,reset,bindSaddles}")
r("     q.held=false;q.foe=null;\n     const a=q.a;","     q.held=false;q.foe=null;q.rag=null;q.dangling=false;\n     const a=q.a;a.drive=a.leap=null;a.limp=a.apart=false;")
r("stepPlay(dt){api.shore?.step(dt);","stepPlay(dt){api.shore?.step(dt);api.all?.pre(dt);api.hurt?.step(dt);")
open(B+'../index.html','w').write(s);print(n0,len(s))
