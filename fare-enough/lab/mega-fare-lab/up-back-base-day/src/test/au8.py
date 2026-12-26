# the wild animals on two phones: the same animal, in the same place, doing the same thing
W="()=>yard.all.ev(\"WILD.all.map(a=>[a.name,+a.root.position.x.toFixed(1),+a.root.position.z.toFixed(1),a.rig.act,a.isDead(),!!a.actor.rag,!!a.leap,a.root.position.y-ground(a.root.position.x,a.root.position.z)])\")"
def eq(t,tol=1.6):
    a,b=A.evaluate(W),B.evaluate(W);bad=[(x,y) for x,y in zip(a,b) if abs(x[1]-y[1])>tol or abs(x[2]-y[2])>tol or x[4]!=y[4] or x[5]!=y[5]]
    print(('ok    ' if not bad else 'WRONG ')+t,'same act on both:',sum(x[3]==y[3] for x,y in zip(a,b)),'of',len(a),flush=True)
    for x,y in bad:print('     A',x,'\n     B',y)
ev=lambda g,s:g.evaluate("()=>yard.all.ev(%r)"%s)
eq('start');run(8);eq('8 s later')
ev(A,"beA(WILD.all[7].actor)");run(1);ev(A,"jump()");run(1.5);eq('A is a possum and plays dead');print('   on B:',B.evaluate(W)[7])
ev(A,"jump()");run(5);eq('A gets up');print('   on B:',B.evaluate(W)[7])
ev(A,"pick(0)");run(1);ev(B,"beA(WILD.all[4].actor)");run(1);ev(B,"jump()");run(.25);print('   B is an armadillo and jumps, on A:',A.evaluate(W)[4]);run(2);eq('after the jump')
ev(B,"pick(1)");run(1)
ev(A,"(()=>{const p=WILD.all[1].root.position,m=driver;Object.assign(m,{x:p.x,z:p.z+17,yaw:Math.PI,v:8});place(m.root,m.x,m.z,m.yaw)})()")
for i in range(5):ev(A,"driver.v=8");run(.5)
print('   the herd on A',[x[:4] for x in A.evaluate(W)[:4]],'\n   the herd on B',[x[:4] for x in B.evaluate(W)[:4]]);run(5);eq('A drives at the herd')
ev(A,"api.hurt.strike(WILD.all[3].actor,new V(5,4,2),.6)");run(.8);print('   A knocks one over, on B:',B.evaluate(W)[3]);run(6);eq('after it gets up')
ev(B,"give(WILD.all[1].actor,'wings',herd.targets().find(q=>q.name==='Bird'),true)");run(2);print('   B gives a deer wings, on A:',ev(A,"Object.keys(WILD.all[1].actor.wv||{}).join()"))
run(10);eq('10 s later')
