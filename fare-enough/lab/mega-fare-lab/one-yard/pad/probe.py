"""Hold the same drive input with and without a tow. Compare two stroke times."""
from bench import *
with sync_playwright() as p:
 b=start(p)
 pg=open_game(b,'One-Yard.html')
 def ev(s):return pg.evaluate("s=>yard.run(s)",s)
 def start_over():
  # Re-run just the harness PRNG initializer before resetting tire strengths.
  pg.evaluate((INIT%7).split('window.__freeze')[0]+'})()')
  ev('yard.reset();yard.pick(0);true')
  assert ev('garage.z===15.65')
 def step(n):
  ev('for(let i=0;i<%d;i++)simulate(1/60);sync();true'%n)
 press=pg.keyboard.press
 speeds=[]
 for loaded in (False,True):
  start_over()
  if loaded:press('e')
  step(30)
  assert ev('garage.loaded')==loaded
  pg.keyboard.down('w');step(150);pg.keyboard.up('w')
  speeds.append(ev('driver.v'))
  print('tow',loaded,'speed m/s',speeds[-1],'position',ev('[driver.x,driver.z]'))
 assert speeds[0]>speeds[1]
 shots=[]
 for duration in (30,132):
  start_over()
  press('6');press('z');step(1100)
  assert ev('crush>=5')
  press('Enter');step(duration)
  if ev('api.controls.state().direction'):press('Enter')
  s=ev('[crusher.position.y,tires.filter(o=>o.parent===scene).length,api.controls.state().peak]')
  print('ticks',duration,'height m, loose wheels, peak',s)
  shots.append(s)
 assert shots[0][0]>shots[1][0]
 b.close()
