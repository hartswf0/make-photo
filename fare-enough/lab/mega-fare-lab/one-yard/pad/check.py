"""Seed 7. Only real browser pointer, touch and keyboard input changes game state."""
from bench import *
def run(pg):
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 def ev(s):
  return pg.evaluate('s=>yard.run(s)',s)
 def step(n):
  ev('(()=>{for(let i=0;i<%d;i++){simulate(1/60);if(animal())wild(clock,1/60,driver)}sync();return true})()'%n)
 def tap(id):
  target=pg.locator(id)
  box=target.bounding_box()
  assert box,(id,ev('api.controls.state()'))
  pg.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
 def tab(i):tap('#deckNav button:nth-child(%s)'%i)
 def choice(txt):tap('.choices button:text-is("'+txt+'")')
 def action():tap('#action')
 def stick():
  r=pg.locator('#stick').bounding_box()
  pg.mouse.move(r['x']+r['width']/2,r['y']+r['height']*.14)
  pg.mouse.down()
 def note(name,expr):
  print(name,ev(expr),flush=True)
 def dims():
  return pg.evaluate("""()=>{
   const rect=b=>b.getBoundingClientRect();
   let bs=[...document.querySelectorAll('button,#stick')].filter(b=>b.getClientRects().length);
   return {min:Math.min(...bs.flatMap(b=>[rect(b).height,rect(b).width])),
    font:Math.min(...bs.map(b=>parseFloat(getComputedStyle(b).fontSize))),
    view:[view.clientWidth,view.clientHeight],
    clip:bs.filter(b=>rect(b).left<0||rect(b).right>innerWidth+.1||rect(b).bottom>innerHeight+.1||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1).map(b=>b.textContent),
    scroll:document.body.scrollWidth>innerWidth||document.body.scrollHeight>innerHeight}
  }""")
 for w,h in [(390,844),(844,390),(320,568),(568,320),(360,740),(740,360),(1280,720)]:
  pg.set_viewport_size(dict(width=w,height=h))
  d=dims();print(w,h,d,flush=True)
  assert d['min']>=56 and d['font']>=16 and not d['scroll'] and not d['clip']
  tab(5);d=dims()
  assert d['min']>=56 and not d['clip'] and not d['scroll'],d
  tab(2)
  if w in (390,844):
   start=ev("driver.z");stick();step(12);pg.mouse.up();step(18);assert ev('driver.z')<start
   action();assert ev("garage.loaded");step(40);action();assert not ev("garage.loaded");tab(2)
   assert ev('!!foot');note('walk','[clock,driver.z,foot.x,wreck.position.z]')
   tab(1);assert ev('driver===garage&&!foot')
 pg.set_viewport_size(dict(width=390,height=844))
 for k in ['1','2','3','4']:
  pg.keyboard.press(k);note(k,'driver.name')
 action();step(170);note('scoop','earth.audit()');assert ev('earth.volume')>.1
 tap('#subB');assert ev('!digMode')
 tab(3);tap('#subA');assert ev('api.donkey.following')
 action();assert ev('animal()');a=ev('api.donkey.root.position.toArray()')
 stick();step(60);pg.mouse.up();b=ev('api.donkey.root.position.toArray()')
 print('donkey',a,b,flush=True);assert a!=b
 action();assert ev('!!foot')
 tab(5);choice('Hold assist off');choice('Slow steer off');tab(2)
 tap('#stick');step(24);assert ev('api.controls.state().latched');tap('#stick');assert not ev('api.controls.state().latched')
 pg.keyboard.down('a');step(1);note('slow','pedal(driver)');assert ev('pedal(driver)[1]')==.45;pg.keyboard.up('a')
 tab(5);choice('Hold assist on');choice('Slow steer on');tab(2)
 pg.keyboard.down('a');step(1);note('full','pedal(driver)');assert ev('pedal(driver)[1]')==1;pg.keyboard.up('a')
 pg.keyboard.press('2')
 stick();step(6)
 pg.set_viewport_size(dict(width=844,height=390));pg.wait_for_timeout(150);pg.mouse.up();step(12)
 assert ev('pedal(driver)[0]===0&&!garage.loaded')
 # Cancel a real touch on the action and on the stick. Neither can latch.
 cdp=pg.context.new_cdp_session(pg)
 for selector in ['#action','#stick']:
  r=pg.locator(selector).bounding_box()
  cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2,id=1)]))
  cdp.send('Input.dispatchTouchEvent',dict(type='touchCancel',touchPoints=[]))
  step(2);assert ev('!garage.loaded&&pedal(driver)[0]===0')
 print('touch cancellation passed',flush=True)
 tab(4);action();step(32);action();step(960)
 note('tow','[garage.x,garage.z,crush,running,api.controls.state()]')
 assert ev('crush>=5')
 assert ev('moveCam(1/60);camera.position.toArray().every(Number.isFinite)')
 action();step(60);action();hold=ev('crusher.position.y');step(40)
 assert ev('crusher.position.y')==hold
 tap('#subA');step(26);action();reverse=ev('crusher.position.y')
 print('stop / reverse',hold,reverse,flush=True);assert reverse>hold
 action();step(150);note('bottom','[crusher.position.y,tires.filter(t=>t.parent===scene).length]')
 action();step(150);tap('#subA')
 assert ev('crushed&&progress[0]===1&&crush===0')
 # Verify the menu keeps the yard until the explicit restore action.
 tab(5);choice('Reset');choice('Keep playing');assert ev('crushed')
 tab(5);choice('Reset');choice('Restore yard');assert ev('!crushed&&progress[0]===0')
 pg.keyboard.press('3');action();step(375);assert ev('progress[1]===1')
 pg.keyboard.press('1');stick();step(30);pg.mouse.up()
 assert ev('runner.z < -32')
 note('bin and pickup','[progress[1],runner.z]')
 print('errors',errors);assert not errors
if __name__=='__main__':
 with sync_playwright() as p:
  b=start(p)
  pg=open_game(b,'One-Yard.html')
  run(pg);b.close()
