"""Read LDraw parts at low resolution: round things use the 8-sided primitives, undersides nobody sees are left out."""
import os,re,functools,math
import os
R=os.environ.get('LDRAW','./ldraw')+'/'  # the LDraw.org Parts Library
IDX={}
for d in('parts','parts/s','p','p/8'):
    for f in os.listdir(R+d):
        k=('s/' if d=='parts/s' else '')+f.lower()
        if d=='p/8':IDX['p8:'+f.lower()]=R+d+'/'+f
        else:IDX.setdefault(k,R+d+'/'+f)
SKIP=re.compile(r'^(stud3|stud4|stud16|stud12|stud21|stud20|stud4[a-z]|stud18|stud22).*')
names={}
def find(n):
    n=n.lower().replace('\\','/')
    if n.startswith('8/') or n.startswith('48/'):n=n.split('/')[1]
    return IDX.get('p8:'+n) or IDX.get(n)
@functools.lru_cache(None)
def geom(n):
    b=n.lower().replace('\\','/')
    if SKIP.match(b):return ()
    f=find(n)
    if not f:return ()
    out=[]
    for l in open(f,encoding='utf8',errors='replace'):
        t=l.split()
        if not t:continue
        if t[0]=='1':
            x=list(map(float,t[2:14]));sub=' '.join(t[14:])
            for tri in geom(sub):
                out.append(tuple(tuple(x[i]+x[3+i*3]*p[0]+x[4+i*3]*p[1]+x[5+i*3]*p[2] for i in range(3)) for p in tri))
        elif t[0]=='3':v=list(map(float,t[2:11]));out.append((tuple(v[0:3]),tuple(v[3:6]),tuple(v[6:9])))
        elif t[0]=='4':
            v=list(map(float,t[2:14]));a,b_,c,d=[tuple(v[i:i+3]) for i in(0,3,6,9)];out+=[(a,b_,c),(a,c,d)]
    return tuple(out)
def part(n,studs=True,under=True):
    """triangles, less slivers, less the inside"""
    T=[]
    for t in geom(n+'.dat'):
        a,b,c=t;u=[b[i]-a[i] for i in range(3)];v=[c[i]-a[i] for i in range(3)]
        A=math.dist((0,0,0),(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]))/2
        if A<1.2:continue
        T.append(t)
    ys=[p[1] for t in T for p in t];xs=[p[0] for t in T for p in t];zs=[p[2] for t in T for p in t];bot=max(ys)
    if under:   # walls of the hollow: faces lying strictly inside the outline below the top
        x0,x1,z0,z1=min(xs),max(xs),min(zs),max(zs);K=[]
        for t in T:
            inn=all(x0+2<p[0]<x1-2 and z0+2<p[2]<z1-2 for p in t) and min(p[1] for p in t)>=0.01
            if not inn:K.append(t)
        T=K
    return T
def title(n):return open(find(n+'.dat'),encoding='utf8',errors='replace').readline()[2:].strip()
def author(n):
    for l in open(find(n+'.dat'),encoding='utf8',errors='replace'):
        if l.startswith('0 Author:'):return l[9:].strip()
if __name__=='__main__':
    for n in '3024 3023b 3023 3623 3710 3022 3021 3020 3005 3004 3622 3010 3003 3002 3001 54200 85984 3070b 3069b 63864 2431 3068b 11477 15068 98138 6141 3062b 4589 53451 11437 87747 49668 92410 32828 26604 3665a 3660a 24201 24246 25269 88072 33909 48336 60897 14418 14417 2423 3040b 3039 15573 35480 28192'.split():
        try:g=part(n);ys=[p for t in g for p in t];print(n,title(n)[:44],len(g),[round(min(p[i] for p in ys)) for i in range(3)],[round(max(p[i] for p in ys)) for i in range(3)])
        except Exception as e:print(n,'--',e)
