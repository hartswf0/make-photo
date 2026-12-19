"""Run with Python Playwright and Chromium. CHROME_BIN overrides the binary.
Tests real pointer events and synthetic filtered poses, no webcam or Internet."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script('window.requestAnimationFrame=f=>{window.frame=f;return 1}')
    page.goto(Path(__file__).resolve().parents[1].joinpath('breakaway-v2.html').as_uri()+'?cerebro',wait_until='domcontentloaded')
    page.wait_for_function('!!window.yard',polling=100,timeout=60000)
    run=page.evaluate
    run('window.c=yard.cerebro;window.y=yard;y.renderer.render=()=>{};y.advance(.08);y.draw(.04)')
    touch=page.context.new_cdp_session(page)
    def finger(kind,xy=None):
        touch.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=xy[0],y=xy[1])] if xy else []))
    def point(exp):
        return list(run('c.screen('+exp+')').values())
    def trace(a,b):
        x,h=point(a)
        u,v=point(b)
        finger('Start',(x,h))
        for i in range(1,9):
            finger('Move',(x+(u-x)*i/8,h+(v-h)*i/8))
        finger('End')
    def step(seconds):
        run("n=>{y.advance(n);y.draw(.01)}",seconds)
    assert run("c.active&&c.stock===7&&!c.routes.length")
    finger('Start',point('c.input'))
    assert run('c.payload?.name==="Tube TV"')
    finger('Cancel')
    assert run("!c.payload&&!c.routes.length")
    trace('c.input','y.smasher.intake')
    assert run("c.routes.length===1&&c.routes[0].kind==='press'")
    step(1)
    run("c.head(.38,1000);c.head(.38,1200)")
    assert run("c.branch===1")
    trace("c.input","c.stops[1]")
    assert run("c.routes.length===2&&c.routes[1].kind==='lay'")
    step(4)
    assert run("c.carried===2&&y.smasher.available===2")
    run('c.head(-.42,1500);c.head(-.42,1750)')
    assert run("c.branch===0")
    trace("y.recycle.blocks.find(b=>b.pressID).root.position","c.stops[0]")
    assert run("c.routes.length===3")
    step(9)
    assert run("c.carried>5&&y.smasher.made>=5&&y.recycle.blocks.filter(t=>t.locked&&t.root.position.distanceTo(c.stops[0])<2.5).length>2")
    print('Touch, cancellation, both head directions, intact diversion, crushing and brick transfer passed')
    run("document.getElementById('holdRoutes').click()")
    step(5)
    n=run('c.carried')
    step(5)
    assert n==run('c.carried')
    run("document.getElementById('holdRoutes').click();c.leave()")
    step(6)
    assert run('!c.active&&c.carried>'+str(n))
    assert run('y.scene.getObjectByName("Learned routes").count>0')
    step(42)
    assert run("c.stock===0&&c.inMotion===0")
    run("y.api.practice()")
    assert run("c.accepts(y.tether.held)&&c.send(y.tether.held)")
    n=run("y.smasher.made")
    step(8)
    assert run("y.smasher.made>"+str(n))
    print('Pause, continued work while driving, replenishing via truck and finite supply passed')
    run("y.reset();y.pick(1);c.enter();y.draw(.02)")
    assert run("c.stock===7&&c.carried===0&&c.routes.length===0")
    run("""()=>{
      const t={point:{x:0,y:0},closed:0,armed:true};
      const src=c.screen(c.input), w=innerWidth,h=innerHeight;
      const sample=(x,y,ratio,ms)=>{t.point={x:x/w,y:y/h};c.fingersAt(t,ratio,ms)};
      sample(src.x,src.y,.3,10);
      sample(src.x-60,src.y-80,.3,250);
      sample(src.x,src.y-120,.31,500);
      sample(src.x+55,src.y-80,.31,710);
      sample(src.x,src.y,.31,1000);
      sample(src.x,src.y,.8,1050);
      sample(src.x,src.y,.8,1110)
    }""")
    assert run("c.routes[0]?.kind==='loop'&&!c.payload")
    step(8)
    assert run("c.carried>2&&c.stock===6&&y.smasher.made===0")
    run("c.undo()")
    step(4)
    assert run("!c.routes.length&&!c.inMotion")
    print('Synthetic pinch, circulation without duplicate bodies, undo and reset passed')
    page.set_viewport_size(dict(width=1160,height=730))
    run("y.resize();y.draw(.01)")
    page.mouse.move(*point("c.input"))
    page.mouse.down()
    page.mouse.move(*point('y.smasher.intake'),steps=8)
    page.mouse.up()
    assert run("c.routes[0]?.kind==='press'")
    page.keyboard.press('ArrowRight')
    assert run("c.branch===1")
    page.keyboard.press('Escape')
    assert run("!c.active")
    assert not errors, errors
    print("Mouse and keyboard passed. No page errors.")
    browser.close()
