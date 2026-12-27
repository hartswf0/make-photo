"""The last changes to the finished page: floors, shadows, climbing, things to find, the watching camera. Same for every edition."""
def late(s,rd):
    def r(a,b,n=1,opt=False):
        nonlocal s
        c=s.count(a)
        if opt and c==0:return
        assert c==n,(a[:90],c);s=s.replace(a,b)
    # shadows
    pre=''
    own='lightPatch' in s   # Boxing Day keeps its shadows its own way
    a=s.index(" const reuse=handheld&&!studio.on") if " const reuse=handheld&&!studio.on" in s else -1
    if own:pass
    elif a>=0:
        b=s.index(" if(handheld)for(const o of landTiles){",a) if " if(handheld)for(const o of landTiles){" in s[a:a+3000] else s.index(" camera.updateMatrixWorld();let pt=",a)
        s=s[:a]+" const shaded=api.shade?.run(focus);if(!shaded){\n"+s[a:b]+" }\n"+s[b:]
        r("  scene.updateMatrixWorld(true);\n  for(const {o,b,group} of cutList){","  if(!api.shade)scene.updateMatrixWorld(true);\n  for(const {o,b,group} of cutList){",opt=True)
    else:
        q="sun.target.position.copy(focus);sun.position.copy(focus).add(new V(-41,46,-37));sun.target.updateMatrixWorld();"
        r(q,"if(!api.shade?.run(focus)){"+q+"}")
    if 'const landTiles=[],sunDirection=' not in s:pre+='const sunDirection=new V(-41,46,-37);'
    if 'lostGL=' not in s:pre+='let lostGL=false;'
    if 'const handheld=' not in s:pre+="const handheld=matchMedia('(pointer:coarse)').matches;"
    if 'const LEARN=' not in s:pre+='const LEARN={on:false};'
    # floors
    r("function ground(x,z,top){\n","function ground(x,z,top){\n const F=api.slab;if(F){const d=F(x,z);if(d>0)return Math.max(ground1(x,z,top),ground0(x,z,top)+d)}return ground1(x,z,top)}\nfunction ground1(x,z,top){\n")
    r("b.lift=b.low?1.06:0;plinth.visible=b.low;","b.lift=b.low?1.105:0;plinth.visible=b.low;{const w_=b.low?Math.max(1,L*.36):1;plinth.scale.set(w_,1,w_)}")
    r("     P.set(x,a.gy+(a.leap?.y||0)+(a.lift||0),z);g.rotation.set(0,a.yaw,0);a.pose(t)","     if(a.seat){a.leap=null;a.speed=0;P.set(a.seat.x??x,a.seat.y,a.seat.z??z);if(a.seat.bench)a.gy=a.seat.y}else P.set(x,a.gy+(a.leap?.y||0)+(a.lift||0),z);g.rotation.set(0,a.yaw,0);a.pose(t)",opt=True)
    # climbing
    r("const putUp=h=>{const b=bench;","const putUp=h=>{if(h.a?.clb){CLIMB.off(h.a);h.a.leap=null}const b=bench;")
    r("const gnd=(x,z)=>a.seat?a.seat.y:(()=>{if(!api.foot","const gnd=(x,z)=>a.flat?a.flat(x,z):a.seat?a.seat.y:(()=>{if(!api.foot")
    r("if(!s||ragOf())return;if(s.q?.a?.wild&&","if(!s||ragOf())return;if(EGG.press())return;if(s.q&&!aboard&&!roll_y&&CLIMB.jump(s.q))return;if(s.q?.a?.wild&&")
    r("if(/Cat|Raccoon|Squirrel|Rat/.test(q.name)){const p=q.root.position,g0=","if(0){const p=q.root.position,g0=")
    r("n=soul.q?.donkey?'HEE-HAW'","n=EGG.word()?EGG.word():soul.q?.donkey?'HEE-HAW'")
    r('if(m>.05)a.drive.h=h;a.drive.s=m;','if(m>.05)a.drive.h=h;a.drive.s=m;a.drive.X=X;a.drive.Y=Y;')
    # camera
    r("const cam=dt=>SPACE.glide(film?'film':","const cam=dt=>SPACE.glide(WATCH.on?WATCH.key:film?'film':")
    r("const cam_=dt=>{if(film){","const cam_=dt=>{if(WATCH.on)return WATCH.cam(dt);if(film){")
    r("passStep(dt);XMAS.light(dt);","passStep(dt);XMAS.light(dt);MORE.step(dt);")
    r('api.cutaway.value=api.all?.soul?.p?.you?','if(api.cutTrunk)api.cutTrunk.value=api.onTree?.()?.06:6.1;api.cutaway.value=api.all?.soul?.p?.you?',opt=True)
    k=s.find("if(bin===trunks||bin===crown||bin===under||bin===back){")
    q='shader.uniforms.cutaway=api.cutaway;'
    if k>=0 and s.find(q,k)-k<900 and s.find(q,k)>0:
        k=s.find(q,k);s=s[:k]+'shader.uniforms.cutaway=bin===trunks?(api.cutTrunk??={value:6.1}):api.cutaway;'+s[k+len(q):]
    # two phones
    r("const HEAR={wa:(...e)=>WILD?.heard(...e),","const HEAR={wa:(...e)=>WILD?.heard(...e),cb:(...e)=>CLIMB.heard(...e),bo:(...e)=>EGG.heard('bo',...e),ca:(...e)=>EGG.heard('ca',...e),be:(...e)=>EGG.heard('be',...e),eg:(...e)=>EGG.heard('eg',...e),")
    r("Armadillo:.55,Possum:.5};","Armadillo:.55,Possum:.5,Baboon:.95,Triceratops:2.6};")
    a="who:n=>A.filter(a=>a.name===n)}})():null;";r(a,a+"\n"+pre+('' if own else rd('shade.js'))+"\n"+rd('more.js'))
    return s
