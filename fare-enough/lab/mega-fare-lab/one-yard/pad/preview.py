from bench import *
with sync_playwright() as p:
 b=start(p)
 pg=open_game(b,'One-Yard.html')
 for shot,w,h in [('portrait',390,844),('landscape',844,390),('forge',390,844)]:
  pg.set_viewport_size(dict(width=w,height=h))
  if shot=='forge':
   pg.keyboard.press('6');pg.keyboard.press('z')
   print(pg.evaluate('yard.run("for(let i=0;i<1200;i++)simulate(1/60);sync();[crush,driver.x,driver.z,api.controls.state()]")'))
  pg.evaluate('yard.resize();yard.draw(1/60);true')
  pg.screenshot(path='/tmp/'+shot+'.png',timeout=90000)
  print(shot)
 b.close()
