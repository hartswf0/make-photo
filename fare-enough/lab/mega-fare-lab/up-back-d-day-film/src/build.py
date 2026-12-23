# Builds ../index.html from the Breakaway yard, the D-Day sea and the files beside this one.
import os
B=os.path.dirname(os.path.abspath(__file__))+'/';LAB=B+'../../'
s=open(LAB+'up-back-cerebro/breakaway-v2-leonidas.html').read();n0=len(s)
def r(a,b,c=1,must=1):
    global s
    assert s.count(a)>=must,(a[:80],s.count(a));s=s.replace(a,b,c)
def cut(a,b,new):
    global s
    i=s.index(a);j=s.index(b,i);assert s.count(a)==1,(a[:60],s.count(a));s=s[:i]+new+s[j+len(b):]
exec(open(B+'beasts.py').read());apply(r,cut,B)
src=LAB+'up-back-d-day/src/';man=['core.js','sea-wasm.js','sea.js','beach.js','props.js','hull.js','craft.js','bodies.js','rope.js']
dd='\n'.join('/* D-Day: '+f+' */\n'+open(src+f).read() for f in man).replace('</script','<\\/script')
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
r("window.yard={scans,cerebro",open(B+'shore.js').read()+"\n"+open(B+'head.js').read()+open(B+'tail.js').read()+"\nwindow.yard={all,shore,peek:x=>eval(x),scans,cerebro")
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
r("<title>Up Back · Breakaway v2</title>","<title>Up Back · D-Day</title>")
r("UP BACK   /   BREAKAWAY  02","UP BACK")
r("distanceToPoint(camera.position)<132","distanceToPoint(camera.position)<(api.all?.whole?999:132)")
r("(api.studs?.active?0:aperture)","(api.studs?.active||api.all?.whole?0:aperture)")
r(" return {tap,undo,reset,update,stacks:occupied,"," return {props:{geometry,wings,wingMat,coilShape,springMat},get spots(){return eligible||[]},fits:g=>tool==='brick'||animalHosts.has(g.host),tap,undo,reset,update,stacks:occupied,")
open(B+'../index.html','w').write(s);print(n0,len(s))
