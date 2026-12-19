"""Run against the standalone release in a Chromium with WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
game = Path(__file__).resolve().parent.parent / 'bucket-bet.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    errors=[]
    page.on("pageerror", lambda e:errors.append(str(e)))
    page.add_init_script("window.requestAnimationFrame=fn=>42")
    page.goto(game.as_uri()+'?rig=dig',wait_until='domcontentloaded')
    page.wait_for_function('!!window.yard',polling=100)
    page.evaluate("""()=>{
      const y=yard;
      y.renderer.render=()=>{};
      window.step=()=>{y.advance(.05);y.draw(.05);y.dash.sync()};
      window.target=()=>{
        const r=y.renderer.domElement.getBoundingClientRect();
        for(const t of y.api.wall.panels){
          const p=t.root.position.clone().project(y.camera),x=r.left+(1+p.x)*r.width/2,y0=r.top+(1-p.y)*r.height/2;
          if(t.anchored&&y.tether.peek(x,y0)===t&&document.elementFromPoint(x,y0)===y.renderer.domElement)return [x,y0]
        }
        throw Error('Panel not in reach')
      };
      window.ring=()=>{const p=y.api.lane.target;return [p.x,p.y,document.elementFromPoint(p.x,p.y).id]};
      step();
    }""")
    for selector in ['fleet','navMenu','pairBtn']:
        page.evaluate("""id=>{
          const el=document.getElementById(id);
          el.click();step();
          const one=document.querySelectorAll('.shelf:not([hidden])');
          if(one.length!==1||one[0].getBoundingClientRect().bottom>document.querySelector('#stage').getBoundingClientRect().top+.1)throw Error('Covered scene');
          el.click();step();if(document.querySelector('.shelf:not([hidden])'))throw Error('Toggle failed')
        }""",selector)
    page.evaluate("step()")
    page.touchscreen.tap(*page.evaluate("target()"))
    page.evaluate("step()")
    assert page.evaluate("yard.tether.held?.wallIndex!=null")
    x,y,node=page.evaluate("ring()")
    assert node=='view',node
    page.touchscreen.tap(x,y)
    assert page.evaluate("!yard.tether.held&&yard.smasher.count===1")
    print('Touch pickup, marker tap and in-flow controls passed')
    page.set_viewport_size(dict(width=1120,height=700))
    page.mouse.move(10,10)
    page.evaluate("dispatchEvent(new Event('resize'));yard.reset();yard.pick(2);yard.api.bet.enter();for(let i=0;i<15;i++)step()")
    x,y=page.evaluate("target()")
    page.mouse.move(x,y)
    page.mouse.down()
    page.evaluate("step()")
    u,v,node=page.evaluate("ring()")
    assert node=='view',node
    page.mouse.move(u,v,steps=8)
    assert page.evaluate("yard.api.lane.locked")
    page.mouse.move(x,y,steps=8)
    assert not page.evaluate("yard.api.lane.locked")
    page.mouse.move(u,v,steps=8)
    page.mouse.up()
    assert page.evaluate("!yard.tether.held&&yard.smasher.count===1")
    assert not errors,errors
    print('Mouse direct pickup, aim, pullback, re-aim and pass passed')
    browser.close()
