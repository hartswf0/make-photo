"""Play together: one touch, choose, play. Same for every edition that can play together."""
def line(s,rd):
    def r(a,b,n=1,opt=False):
        nonlocal s
        c=s.count(a)
        if opt and c==0:return
        assert c==n,(a[:100],c);s=s.replace(a,b)
    r(" const MORE={sun0:",(rd('line.js').replace('C={x:3,z:83}','C={x:10,z:72}') if '<title>Up Back · P-Day' in s or '<title>Up Back · Boxing Day' in s else rd('line.js'))+" const MORE={sun0:")
    r("SPACE.glide(WATCH.on?","SPACE.glide(LINE.on?'line':WATCH.on?");r("const cam_=dt=>{if(WATCH.on)","const cam_=dt=>{if(LINE.on)return LINE.cam(dt);if(WATCH.on)")
    r("  paintParts(w,h,dt);word_();","  if(LINE.on&&!film&&LINE.paint(w,h))return;\n  paintParts(w,h,dt);word_();")
    r("XMAS.light(dt);MORE.step(dt);","XMAS.light(dt);LINE.step(dt);MORE.step(dt);")
    r("const avatar=()=>soul?","const avatar=()=>LINE.on?null:soul?")
    r("&&!mp.ways&&!mp.keypad&&!lostGL","&&!mp.ways&&!mp.keypad&&!LINE.on&&!lostGL",opt=True)
    # the button: straight to the line
    r("else ways=ways?null:{t:0}}})},known,lob,tag","else if(on&&!peers.size&&link)showCard();else if(on||busy)ways=ways?null:{t:0};else LINE.start()}})},known,lob,tag")
    # no boat and no doors when somebody comes
    r(";setTimeout(()=>{if(on&&hostId===uid&&peers.has(u))RIDE.start(u)},700)","",opt=True)
    i=s.index("let k=0;const go_=setInterval(()=>{if(!on||again||RIDE.coming") if "RIDE.coming||++k>40" in s else -1
    if i>=0:
        j=s.index("goTo(P)}},200)}",i)+len("goTo(P)}},200)}");s=s[:i]+"seen_.has(hostId)||LINE.welcome(false);seen_.add(hostId)}"+s[j:]
        r("again=RIDE.met(hostId);","again=seen_.has(hostId);");r("  const welcomed=()=>{","  const seen_=new Set();const welcomed=()=>{")
        r("if(mp.peers.size)run=null","if(mp.peers.size)run=null",opt=True)
    r("  HEAR.full=()=>{","  HEAR.line=(u,k)=>LINE.hear(u,k);HEAR.full=()=>{")
    r("if(j){coach=9;pick(mp.firstFree());mp.join(j)}","if(j){LINE.start(true);mp.join(j)}")
    r("if(wi){coach=9;pick(mp.firstFree());mp.meetAt(wi)}","if(wi){LINE.start(true);mp.meetAt(wi)}")
    r("'On the other phone, point the camera at this. Or touch Play together, Join, '+code+'.',14)","'On the other phone, point the camera at the code.',9)")
    # your own Chip is only shown to the other phone once you have been him
    r("if(!e||p.on||far(p)||p.peer)continue","if(!e||p.on||far(p)||p.peer||p.you&&!(p.been=p.been||soul?.p===p))continue")
    r("const want=!soul&&!helm","const want=!LINE.on&&!soul&&!helm",opt=True);r("if(b===h&&!cans.some(","if(b===h&&!LINE.fresh&&!cans.some(",opt=True)
    r("body.bench #aSay{bottom:auto!important","body.aLine.aLine.aLine.aLine:not(.aFilm) #aSay{top:auto!important;bottom:5%!important;left:8%!important;right:8%!important;text-align:center!important}body.bench #aSay{bottom:auto!important")
    # one line at the start, how to go, until you have gone. After that nothing explains itself at you
    r("if(ED.learn){if(coach<.8)coach=.8;if(coach===1)coach=2}","if(coach>0)return;",opt=True)
    if "if(coach>0)return;" not in s:r("startAt=null;const coaching=()=>{","startAt=null;const coaching=()=>{if(coach>0)return;")
    r("if(!cut.said&&dist(me(),p)<45){cut.said=1;tell('The line is out. Stand by it to MEND it, or watch what the train does.',5)}","",opt=True)
    # closing, or typing a friend's number, while our own yard is still being opened: drop ours
    r("let n=null;for(let i=0;i<3;i++){code=letters(5);","let n=null;const k_=++retry;for(let i=0;i<3;i++){code=letters(5);")
    r("if(n!=='taken')break}busy=false;","if(k_!==retry){if(n&&n!=='taken')n.close();return}if(n!=='taken')break}busy=false;")
    r("if(busy)return;busy=true;code=c;lob.st='joining';","if(busy){if(lob.st!=='opening')return;retry++}busy=true;code=c;lob.st='joining';")
    return s
