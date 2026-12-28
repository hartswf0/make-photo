"""Put the wild animals into an edition that exists only as a finished page:  python3 fit.py ../../../boxing-day/index.html"""
import sys,os
H=os.path.dirname(os.path.abspath(__file__))+'/../';F=sys.argv[1];s=open(F).read();assert 'api.wild=(' not in s,'already in'
rd=lambda f:open(H+f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b)
r('if(h.a.quad)return o.multiply','if(h.a.wild)return o;if(h.a.quad)return o.multiply')
r('if(h.a.quad){const B=h.root.userData.bind()','if(h.a.wild)return K;if(h.a.quad){const B=h.root.userData.bind()')
r('h.a.quad?n1.copy(h.root.userData.bind().neck)','h.a.wild?n1.copy(h.a.neck):h.a.quad?n1.copy(h.root.userData.bind().neck)')
r('h.a.quad?h.a.h+.046*h.root.scale.x','h.a.wild?h.a.hipAt:h.a.quad?h.a.h+.046*h.root.scale.x')
r('else if(h.a.quad)o.set(0,.17,-.04)','else if(h.a.wild)o.copy(h.a.seatAt);else if(h.a.quad)o.set(0,.17,-.04)')
r('h.a.quad?n1.set(0,.05,-.4)','h.a.wild?n1.copy(h.a.tailAt):h.a.quad?n1.set(0,.05,-.4)')
r('h.a.quad?n1.set(s.s*.1,.13,.1)','h.a.wild?n1.copy(h.a.wingAt).setX(s.s*h.a.wingAt.x):h.a.quad?n1.set(s.s*.1,.13,.1)')
r('const jump=()=>{if(CRANE.free())return;const s=soul;if(!s||ragOf())return;','const jump=()=>{if(CRANE.free())return;const s=soul;if(!s||ragOf())return;if(s.q?.a?.wild&&!s.q.on&&!aboard&&!roll_y){s.q.a.trick();return}')
r('if(q.a.quad&&!q.a.grove)','if(q.a.quad&&!q.a.grove&&!q.a.wild)')
r(' const HEAR={',' const HEAR={wa:(...e)=>WILD?.heard(...e),')
r('if(!G.up0||G.t<G.upAt+.8)return true;','if(!G.up0||G.t<G.upAt+.8&&!(a.wild&&(a.wild==="Possum"||p.y-ground(p.x,p.z)>a.seatAt.y*.72)))return true;')
r('Turtle:.58};','Turtle:.58,Deer:1.35,Armadillo:.55,Possum:.5};')
a=' forest.add(animals);animals.traverse(o=>';r(a,rd('wild.js').replace('/*WILD*/[]',rd('wild.json'))+'\n'+a)
a='return{step,heard,sums,walls,track,things,limbs,graves,get asks(){return asks},get fixes(){return fixes}}})();';r(a,a+'\n'+rd('wildlife.js'))
b=rd('build.py');i=b.index('<meta name="ldraw-wild"');s=s.replace('</head>',b[i:b.index('</head>',i)]+'</head>',1)
exec(rd('legal.py'));s=legal(s);exec(rd('late.py'));s=late(s,rd)
for a_,b_ in __import__('json').loads(rd('wild/frames.json')):r(a_,b_)
r('if(o.count>=100&&/Meadow|Mill|Lost railway|Windfall|crown-|The edge/.test(n)){',"if((o.count>=100||n==='The edge')&&/Meadow|Mill|Lost railway|Windfall|crown-|The edge/.test(n)){/* a hill goes out of the picture with its stones and its trunks, or they hang in the sky */")
r('sand.visible=false;api.hurt','sand.visible=camera.matrixWorld.elements[10]<.2;api.hurt')
exec(rd('line.py'));s=line(s,rd)
open(F,'w').write(s);print(len(s))
