"""Closed grammar search on measured-in-simulation cases. Runs offline, never calls a motor or external model."""
from pathlib import Path
import random,json,re,math,statistics,itertools
from functools import lru_cache
from redteam.tournament import DRIVES,BALANCE,PACES,CORNERS,CAD,ADVERSE,screen
root=Path(__file__).resolve().parent
def read(p):return json.loads((root/p).read_text())
gears=list(DRIVES); mass=list(BALANCE)
operators=['gear','mass','speed','splice','stress']
profiles={
 'gear':'Change only the tooth counts. Look for greater torque reserve without overspeed.',
 'mass':'Rebalance the opposed carriages while keeping all five treads and 32 mm travel.',
 'speed':'Change the pulse frequency by one step. Keep the crank stroke and turn boundary.',
 'splice':'Take the drive from one parent and the balance or pace from the other.',
 'stress':'Inspect the worst stress corner. Trade one variable against its limiting axis.'}
def sentence(g,m,p):
 return f'Build Rise for 300 spheres of 18.5 mm. Drive [{gears[g]}]. Balance [{mass[m]}]. Pace [{PACES[p]:.9f}] Hz. Log a fault before retrying.'
def compile_prompt(s):
 g,m,p=re.findall(r'\[(.*?)\]',s)
 return (gears.index(g),mass.index(m),min(range(len(PACES)),key=lambda k:abs(PACES[k]-float(p))))
# Shared challenge load avoids giving a promising gear the easiest trace.
trial=read('redteam/report.json')
challenge=max(trial['ninePeakN'],trial['peakBankN'])*32
@lru_cache(None)
def evaluate(s):
 g,m,p=compile_prompt(s)
 def run(case):return screen(gears[g],PACES[p],mass[m],challenge,case)
 tests=[run(c) for c in CORNERS];worst=min(tests,key=lambda x:x['spare'])
 nominal=run((.70,1,.5,.25,0.,1.))
 match=(gears[g],mass[m],PACES[p]) in [('8-40',CAD,.50),('8-24 + 8-24',CAD,.20)]
 return dict(passed=sum(x['spare']>=0 for x in tests),worst=round(worst['spare'],6),rpm=nominal['motorRPM'],
     headroom=round(nominal['torqueMarginPctOfBudget'],3),matched=match,
     limiting='speed' if worst['motorRPM']/worst['rpmLimit']>worst['required']/worst['budget'] else 'torque')
def rank(u):
 r=evaluate(u['P'])
 return (r['passed'],r['matched'],r['worst'],r['headroom'])
def unit(d,op,parents):
 return dict(P=sentence(*d),M=profiles[op],parents=parents)
def mutation(parent,other,op,rng):
 a=list(compile_prompt(parent['P']));b=compile_prompt(other['P'])
 if op=='stress':
  k=2 if evaluate(parent['P'])['limiting']=='speed' else 0
  a[k]=max(0,a[2]-1) if k==2 else min(len(gears)-1,a[0]+1)
 elif op=='splice':
  for i in rng.sample(range(3),rng.randint(1,2)):a[i]=b[i]
 else:
  k=['gear','mass','speed'].index(op);n=[len(gears),len(mass),len(PACES)][k]
  a[k]=(a[k]+(rng.choice([-1,1]) if k==2 else rng.randrange(1,n)))%n
 return a
def evolve(seed=21980):
 rng=random.Random(seed);pop=[];lineage=[];track=[]
 def enter(u):
  u['id']=len(lineage);u['result']=evaluate(u['P']);lineage.append(u);return u
 for i in range(32):
  g=rng.randrange(4);m=rng.randrange(len(mass));p=rng.randrange(2,len(PACES))
  pop.append(enter(unit((g,m,p),rng.choice(operators),[])))
 def record():
  best=max(pop,key=rank)
  track.append(dict(best=best['id'],passed=best['result']['passed'],median=statistics.median(u['result']['passed'] for u in pop),diversity=len(set(u['P'] for u in pop))))
 record()
 for gen in range(24):
  for j in range(32):
   win,lose=sorted(rng.sample(range(32),2),key=lambda i:rank(pop[i]),reverse=True)
   a=pop[win];b=max(rng.sample(pop,2),key=rank)
   next_op=a['M']
   if rng.random()<.30:next_op=b['M'] if rng.random()<.4 else profiles[rng.choice(operators)]
   op=next(k for k,v in profiles.items() if v==a['M'])
   child=unit(mutation(a,b,op,rng),next(k for k,v in profiles.items() if v==next_op),[a['id'],b['id']])
   child['replaces']=pop[lose]['id'];pop[lose]=enter(child)
  record()
 best=max(pop,key=rank)
 grid=[sentence(*g) for g in itertools.product(range(len(gears)),range(len(mass)),range(len(PACES)))]
 exhaustive=max(grid,key=lambda s:rank({'P':s}))
 return dict(seed=seed,challenge_mNm=round(challenge,4),testCount=len(CORNERS),unique=len({u['P']for u in lineage}),optimum=exhaustive,found=best['P']==exhaustive,best=best,track=track,lineage=lineage)
if __name__=='__main__':
 out=evolve();(root/'lineage.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
 print(out['best'],out['unique'],out['found'],out['track'][0])
