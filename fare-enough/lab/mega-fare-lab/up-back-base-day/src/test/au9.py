# climbing, digging and the baboon on two phones
ev=lambda g,s:g.evaluate("()=>yard.all.ev(%r)"%s)
S="[EGG.got.size,EGG.beers,EGG.bones.apart,EGG.cans.map(c=>c.by||(c.m.visible?0:'-')).join('/')]"
C="WILD.who('Baboon').concat(herd.targets().filter(q=>q.name==='Squirrel').slice(0,1).map(q=>q.a)).map(a=>[a.name,a.clb?[a.clb.tree?.i,+a.clb.s.toFixed(1),+a.clb.psi.toFixed(1)]:0,a.root.position.toArray().map(v=>+v.toFixed(1))])"
def both(t,x):
    a,b=ev(A,x),ev(B,x);print(('ok    ' if a==b else 'look  ')+t,'\n   A',a,'\n   B',b,flush=True)
def put(g,x,z):ev(g,f"(()=>{{const a=soul.q.a;if(a.clb)CLIMB.off(a);a.leap=null;a.root.position.set({x},ground({x},{z})+(soul.q.offset||0),{z});a.gy=undefined}})()")
ev(A,"beA(herd.targets().find(q=>q.name==='Squirrel'))");run(1);ev(A,"(()=>{const a=soul.q.a,t=CLIMB.near(-2,64,60,t=>t.S>4);a.goalT=null;CLIMB.on(a,{tree:t});a.clb.s=2.5})()");run(1.2);both('A is a squirrel on a tree',C)
ev(A,"a_=0") if 0 else None;ev(A,"soul.q.a.drive={h:0,s:0}");run(1.5);both('and stays there',C);ev(A,"jump()");run(1.6);both('and jumps off',C)
ev(B,"beA(herd.targets().find(q=>q.name==='Dog'))");run(1);p=ev(B,"[EGG.at[0].x,EGG.at[0].z]");put(B,p[0]+1,p[1]);run(1);ev(B,"jump()");run(.5);ev(B,"jump()");run(4);both('B digs one up',S)
c=ev(A,"[EGG.cans[0].x,EGG.cans[0].z]");put(A,c[0],c[1]);run(1);both('A picks up a can',S);b=ev(A,"EGG.bab.root.position.toArray()");put(A,b[0]+1.4,b[2]);run(2.5);both('A gives it to him',S);both('him','[EGG.bab.can,EGG.bab.rig.act]')
for i in(1,2,3,4):ev(A,f"EGG.at.length");p=ev(A,f"[EGG.at[{i}].x,EGG.at[{i}].z]");put(A,p[0]+.8,p[1]);run(.6);[(ev(A,"jump()"),run(.4)) for _ in range(4)];run(3)
run(8);both('A digs up the rest',S);both('the skeleton walks','[EGG.bones.apart,EGG.bones.frozen,EGG.bones.root.visible,EGG.night>.9]')
