"""M-Day: the last changes to the finished page. Animals that see each other, a score, a tape that can be cut, an hour and a weather."""
def mday(s,rd):
    def r(a,b,n=1):
        nonlocal s
        c=s.count(a);assert c==n,(a[:110],c);s=s.replace(a,b)
    k=s.index('<script>');s=s[:k]+"<script>for(const n of['pointerdown','pointermove','pointerup','pointercancel'])addEventListener(n,e=>{const R=window.__REEL;if(R&&R.ev(n,e)){e.preventDefault();e.stopImmediatePropagation()}},true)</script>\n"+s[k:]
    # the picture: put things where the tape says, draw, put them back
    r("function photo(){\n","function photo(){const R=api.reel;if(!R)return photo1();try{R.before();photo1()}finally{R.after()}}\nfunction photo1(){\n")
    # eyes
    r("      for(const k in Wn){const w=Math.sqrt(K[k]);","      if(a.eyeOn&&act!=='shake'){const e=a.eyeOn,b=act==='sniff'||act==='forage'?.45:.8;Wn.hy=Wn.hy*(1-e)+a.eyeY*e;Wn.hp=Wn.hp*(1-b*e)+a.eyeP*b*e;Wn.hr*=1-.8*e}\n      for(const k in Wn){const w=Math.sqrt(K[k]);")
    r("     for(const n_ in W){const c=RATE[n_],w=Math.sqrt(c);","     if(a.eyeOn&&!Q.limp){const e=a.eyeOn;if((act==='graze'||act==='groom'||act==='root'||act==='sniff')&&e>.3){W.neck=deer?.0:0;W.sh=act==='graze'?0:W.sh*.4;W.fz=0;W.bend=0;W.tilt=0;W.head=0;nod=0}W.yaw=W.yaw*(1-e)+a.eyeY*e;W.head+=(a.eyeP*(deer?.7:.9)-(bab?-.0:0))*e;if(deer)W.ears=.45*e+W.ears*(1-e)}\n     for(const n_ in W){const c=RATE[n_],w=Math.sqrt(c);")
    r("    const skin=()=>{\n      let out=position.array;","    const skin=a.reskin=()=>{\n      let out=position.array;")
    r("a.mat=mat;\n","a.mat=mat;a.WB=WB;\n")
    # who is in a scene does nothing else
    r("const mind=a=>{const q=a.actor;if(!q||","const mind=a=>{const q=a.actor;if(!q||a.cast||")
    r("const p=a.root.position;if(!q||mp.far(q)||a.goalT)return;" if s.count("const p=a.root.position;if(!q||mp.far(q)||a.goalT)return;") else "p=a.root.position;if(!q||mp.far(q)||a.goalT)return;","p=a.root.position;if(!q||a.cast||mp.far(q)||a.goalT)return;")
    r("     if(!dr||dr.s<.05)a.gripped=false;","     if(a.cast)a.gripped=false;if(!dr||dr.s<.05)a.gripped=false;")
    # sounds: heard by the others, kept with the picture, silent in the cutting room
    r("const animal=(h,how='hi')=>{","const animal=(h,how='hi')=>{if(api.reel?.quiet)return;if(!api.reel?.own){api.onVox?.(h,how);if(how!=='idle')api.onCry?.(h,how)}")
    r("return{step,animal,toon,V_,slop,go,","return{step,animal,toon,V_,slop,go,say,")
    r("  const noise=(a,{f=1800","  const noise=(a,o_={})=>{if(api.reel?.quiet)return;if(!api.reel?.own)api.onNoise?.(a,o_);return noise_(a,o_)},noise_=(a,{f=1800")
    r(" if(!sound||!audio)return;\n let {ctx,mix}=audio,n=ctx.currentTime;while(beepQ"," if(!sound||!audio||api.reel?.on)return;\n let {ctx,mix}=audio,n=ctx.currentTime;while(beepQ")
    r("const HEAR={","const HEAR={skyw:(...e)=>SKY.heard(...e),")
    # the watching camera stays with a scene and cuts with it
    r("idle+dt:0;if(shot){shot.t+=dt;","idle+dt:0;if(PLAY.scene&&PLAY.scene.note&&ok&&!shot?.force&&!shot?.play&&(shot||idle>WATCH.wait))shot={play:1,t:0,d:1e9};if(shot?.play){if(!ok||!PLAY.scene&&(shot.end=(shot.end||0)+dt)>.9){shot=null;fo=null;idle=Math.max(idle,WATCH.wait-5)}}else if(shot){shot.t+=dt;")
    r("const cam=dt=>{const s=shot,p=s.at();","const cam=dt=>{const s=shot;if(s.play){if(DIRECT.live(dt)||DIRECT.S.P)return true;shot=null;return false}const p=s.at();")
    r("const free=()=>!film&&!whole&&!bench&&","const free=()=>!REEL.on&&!film&&!whole&&!bench&&")
    r("return{step,cam,follow,begin,pick:pick_,get on(){return !!shot}","return{wait:9,step,cam,follow,begin,pick:pick_,get on(){return !!shot}")
    r("WATCH.shot?.q?.a.clb)","WATCH.shot?.q?.a.clb||(WATCH.shot?.play||REEL.on)&&PLAY.trunk?.())")
    r(" const MORE={sun0:"," api.sceneRef=scene;\n"+rd('play.js')+rd('score.js')+rd('sky.js')+rd('reel.js')+" window.__REEL=REEL;\n const MORE={sun0:")
    r("EGG.step(dt);WATCH.step(dt);const k=EGG.night;if(!WILD)return;","EGG.step(dt);for(const f of[PLAY.step,WATCH.step,SKY.step,SCORE.frame,SKY.light])try{f(dt)}catch(e){if((MORE.bad=(MORE.bad||0)+1)<9)console.warn('m-day aside',e)}const k=EGG.night;if(!WILD)return;")
    r("if(studio.on||film)return;\n","if(studio.on||film)return;if(REEL.paint(w,h,dt))return;\n")
    r("FOG*Math.min(1,15/dio.R)*(1+deepA*2.7):FOG}","SKY.thick*(FOG*Math.min(1,15/dio.R)*(1+deepA*2.7)):FOG*SKY.thick}")
    r("if(!quietStart)opening();else{hurt.crew();company();","if(!quietStart&&/[?&]land/.test(location.search))opening();else if(!quietStart){hurt.crew();PLAY.open()}else{hurt.crew();company();PLAY.block();")
    r("get soul(){return soul},gearOf,","get soul(){return soul},PLAY,SCORE,SKY,TAPE,REEL,DIRECT,gearOf,")
    return s
