# One phone: does all six steps with real touches, then starts a game. python3 alone.py 390x780 ; look at out/lnall.png
# needs: pip install playwright pillow; playwright install chromium
import os,sys,glob
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE);PAGE=os.path.abspath(HERE+'/../..');OUT=HERE+'/out/';os.makedirs(OUT,exist_ok=True)
from pump import INIT
from playwright.sync_api import sync_playwright
from PIL import Image
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '390x780').split('x'))
for f in glob.glob(OUT+'ln*.png'):os.remove(f)
n=[0]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True);g=c.new_page();g.set_default_timeout(200000);g.add_init_script(INIT);cd=c.new_cdp_session(g)
    g.on('pageerror',lambda e:print('ERR',(e.stack or str(e))[:500]));g.on('console',lambda m:m.type in('error','warning') and 'GPU stall' not in m.text and print('CON',m.text[:300]));g.goto('file://'+PAGE+'/index.html');g.wait_for_timeout(9000);E=g.evaluate;E("__man()");g.wait_for_timeout(300)
    E("()=>{const P=yard.peek('renderer');window.RR=P.render.bind(P);window.ND=true;P.render=(...a)=>ND?0:RR(...a)}")
    def pump(s):E("n=>__pump(n)",max(1,round(s/.022)))
    def sn(t):
        E("()=>{ND=false}");E("__pump(1)");g.screenshot(path=OUT+f'ln{n[0]:02d}.png');E("()=>{ND=true}");print(n[0],t,E("()=>[yard.all.LEARN.at,yard.all.told,yard.peek('driver').z.toFixed(1)]"),flush=True);n[0]+=1
    P={}
    def T(k,x=0,y=0):cd.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','move':'touchMove','up':'touchEnd'}[k],'touchPoints':[] if k=='up' else [{'x':x,'y':y,'id':1}]})
    def tap(x,y):T('down',x,y);pump(.05);T('up')
    pump(1);tap(W/2,H/2);pump(.6);sn('start');pump(1.2);sn('step 1 finger')
    bx=E("()=>yard.all.EASE.box()");T('down',bx['x'],bx['y']-bx['R']*.7)
    for i in range(14):
        pump(.8)
        if E("yard.all.LEARN.at")>0:break
    T('up');pump(.5);sn('step 2');pump(.8);sn('step 2 b')
    def at(js):return E(js)
    PXR="()=>{const L=yard.all.LEARN,s=L.spot();return s}"
    for k in range(3):
        q=E(PXR);print('ring',q)
        if q:tap(q['x'],q['y'])
        pump(2.5)
        if E("yard.all.LEARN.at")>1:break
    pump(.6);sn('step 3')
    for k in range(26):
        d=E("()=>{const s=yard.all.LEARN.S,m=yard.peek('driver'),c=yard.all.camYaw();if(!s?.q)return null;const x=s.q.root.position.x-m.x,z=s.q.root.position.z-m.z,l=Math.hypot(x,z);return [-Math.cos(c)*x/l+Math.sin(c)*z/l,Math.sin(c)*x/l+Math.cos(c)*z/l,l]}")
        if not d or 'button' in E("yard.all.told"):break
        bx=E("()=>yard.all.EASE.box()");T('down',bx['x']+d[0]*bx['R']*.65,bx['y']-d[1]*bx['R']*.65);pump(.4);T('up');pump(.1)
    print('left to go',d);pump(.6)
    sn('step 3 there');k=E("()=>yard.all.keys.filter(k=>k.big).map(k=>[k.x,k.y])");print(k)
    if k:tap(*k[0])
    pump(1.5);sn('step 4');pump(1);sn('step 4 finger');print(E('()=>JSON.stringify(yard.all.LEARN.dbg)'))
    if len(sys.argv)>3:b.close();sys.exit()
    for i in range(3):
        s=[W-34,172] if W>H else [W-38,242];m=E("()=>{const d=yard.peek('driver'),v=d.root.position.clone();v.y+=2.3;v.project(yard.peek('camera'));return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight+44]}");print(s,m)
        if not s:break
        T('down',*s);pump(.05)
        for q in range(1,9):T('move',s[0]+(m[0]-s[0])*q/8,s[1]+(m[1]-s[1])*q/8);pump(.05)
        pump(.4);T('up');pump(1)
        if E("yard.all.LEARN.at")>3:break
    pump(1);sn('step 5');w=E("()=>yard.all.whos.map(w=>[w.n,w.x,w.y])");print(w)
    w=next((q for q in w if q[0] in('Dog','Cat','Fox','Donkey','Goat','Rabbit')),w[0] if w else None)
    if w:tap(w[1],w[2])
    pump(.35);sn('hat in the air');pump(.5);sn('hat lands');pump(.8);sn('step 6')
    tap(W-118,30);pump(.7);sn('games');k=E("()=>yard.all.keys.filter(k=>k.all).map(k=>[k.x,k.y])")
    tap(*k[-3]);pump(.06);sn('doors');pump(.2);sn('doors shut');pump(.4);sn('doors open');pump(2);sn('hill')
    b.close()
fs=sorted(glob.glob(OUT+'ln*.png'));m=int(sys.argv[2]) if len(sys.argv)>2 else 4;r=(len(fs)+m-1)//m;o=Image.new('RGB',(W*m,H*r))
for i,f in enumerate(fs):o.paste(Image.open(f).convert('RGB'),(i%m*W,i//m*H))
o.save(OUT+'lnall.png')
