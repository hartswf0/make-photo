# a scene, the weather and the hour on two phones; and one phone cutting while the other plays
ev=lambda g,s:g.evaluate("()=>yard.all.ev(%r)"%s)
def both(t,x):
    a,b=ev(A,x),ev(B,x);print(('ok    ' if a==b else 'look  ')+t,'\n   A',a,'\n   B',b,flush=True)
Z="['Dog','Cat','Raccoon','Baboon'].map(n=>{const q=herd.targets().find(q=>q.name===n);return n+' '+q.root.position.x.toFixed(1)+' '+q.root.position.z.toFixed(1)+' '+(q.root.position.y-ground(q.root.position.x,q.root.position.z)).toFixed(1)+(q.a.clb?'T':'')})"
print('host',ev(A,'[mp.on,mp.host]'),ev(B,'[mp.on,mp.host]'))
print('scene',ev(A,"(PLAY.scene&&PLAY.end(true),PLAY.start('dogcat')||PLAY.start('can'))"))
for i in range(5):
    run(5);both('at %d s'%(i*5+5),Z)
print(ev(A,"JSON.stringify([PLAY.scene?.name,PLAY.last])"),'B runs one:',ev(B,"[PLAY.scene?.name]"))
ev(B,"SKY.to(21)");run(4);both('B makes it night',"[Math.round(SKY.hour),SKY.wx]")
ev(A,"SKY.cycle()");run(2);both('A turns the weather',"[Math.round(SKY.hour),SKY.wx]")
print('B keeps',ev(B,"REEL.keep()"));ev(B,"REEL.open()");x0=ev(A,"driver.x+driver.z");run(3);both('B cuts, the yard goes on',Z);print('B on',ev(B,"[REEL.on,REEL.t.toFixed(1)]"));ev(B,"REEL.close()");run(1);both('and B is back',Z)
