import math,random,json,base64,struct,collections,sys
from ld import part,title,author
P=.4   # a plate is .4 of a stud
C=dict(nougat=0xA9764B,rust=0x7A4424,spot=0xA9764B,dktan=0x8E7A5C,tan=0xDBC495,white=0xF2F0E8,black=0x1B1A1D,dgray=0x5F6367,lgray=0x9CA1A3,vlg=0xC9CDCB,pink=0xE79A9A,rose=0xC96A70,red=0xA3262C,dbrown=0x3B2A20,bone=0xE8DCC0,gold=0xC08A35,sand=0xB9A98B)
ROT={0:(1,0,0,0,1,0,0,0,1),1:(0,0,1,0,1,0,-1,0,0),2:(-1,0,0,0,1,0,0,0,-1),3:(0,0,-1,0,1,0,1,0,0)}
def mul(a,b):return tuple(sum(a[i*3+k]*b[k*3+j] for k in range(3)) for i in range(3) for j in range(3))
def rx(a):c,s=math.cos(a),math.sin(a);return(1,0,0,0,c,-s,0,s,c)
def ry(a):c,s=math.cos(a),math.sin(a);return(c,0,s,0,1,0,-s,0,c)
def rz(a):c,s=math.cos(a),math.sin(a);return(c,-s,0,s,c,0,0,0,1)
# library frame -> ours: y up, z forward (a half turn about x), studs not LDU
def tri(n):
    return [[(x/20,-y/20,-z/20) for x,y,z in t] for t in part(n)]
_t={}
SOLID={'3005':(1,1,3),'3004':(2,1,3),'3622':(3,1,3),'3010':(4,1,3),'3003':(2,2,3),'3002':(3,2,3),'3001':(4,2,3),'3024':(1,1,1),'3023':(2,1,1),'3623':(3,1,1),'3710':(4,1,1),'3022':(2,2,1),'3021':(3,2,1),'3020':(4,2,1)}
def tris(n):
    if n not in _t:
        _t[n]=tri(n)
        if n in SOLID:   # close the underside: these animals get rolled over
            a,b,h=SOLID[n];a/=2;b/=2;y=-h*P;_t[n]=[t for t in _t[n] if not all(abs(p[1]-y)<.02 for p in t)]+[[(-a,y,-b),(a,y,-b),(a,y,b)],[(-a,y,-b),(a,y,b),(-a,y,b)]]
        if n=='54200':_t[n]=[t for t in _t[n] if not all(abs(p[1])<.02 for p in t)]+[[(-.5,0,-.5),(.5,0,-.5),(.5,0,.5)],[(-.5,0,-.5),(.5,0,.5),(-.5,0,.5)]]
    return _t[n]
class Model:
    def __init__(s,name):s.name=name;s.g=collections.OrderedDict();s.parts=[];s.r=random.Random(7)
    def add(s,g,n,col,at,m=ROT[0],cull=None):
        T=[]
        for t in tris(n):T.append([tuple(at[i]+sum(m[i*3+k]*p[k] for k in range(3)) for i in range(3)) for p in t])
        s.g.setdefault(g,[]).append((T,C[col],cull));s.parts.append((g,n,col))
    def fill(s,g,f,col,box,slopes=True,zcut=None,studs=1,hollow=True):
        """lay plates and bricks wherever f(x,y,z)<0"""
        (x0,x1),(y0,y1),(z0,z1)=box;ny=round((y1-y0)/P);X=[x0+.5+i for i in range(round(x1-x0))];Z=[z0+.5+i for i in range(round(z1-z0))]
        cell={}
        for i,x in enumerate(X):
            for k,z in enumerate(Z):
                for j in range(ny):
                    y=y0+(j+.5)*P
                    if f(x,y,z)<0:cell[i,j,k]=col(x,y,z)
        s._lay(g,cell,x0,y0,z0,slopes,hollow)
        return cell
    def _lay(s,g,cell,x0,y0,z0,slopes,hollow):
        full=set(cell);top={}
        for(i,j,k) in cell:top[i,k]=max(top.get((i,k),-1),j)
        used=set();occ=set(full);out=[]
        grp=(lambda k:g(z0+k+.5)) if callable(g) else (lambda k:g)
        if slopes:
            for(i,k),t in sorted(top.items()):
                if (i,t-1,k) not in full:continue
                n={d:top.get(q,-9) for d,q in {'x+':(i+1,k),'x-':(i-1,k),'z+':(i,k+1),'z-':(i,k-1)}.items()}
                best=None
                for d,o in(('z+','z-'),('z-','z+'),('x+','x-'),('x-','x+')):
                    if n[d]<=t-2 and n[o]>=t-1:
                        sc=t-n[d]
                        if best is None or sc<best[0]:best=(sc,d)
                if best:
                    used|={(i,t,k),(i,t-1,k)};occ-={(i,t,k),(i,t-1,k)}
                    out.append((grp(k),'54200',cell[i,t,k],(x0+i+.5,y0+(t-1)*P,z0+k+.5),ROT[{'z+':0,'z-':2,'x+':1,'x-':3}[best[1]]]))
        if hollow:   # no brick where nobody will ever see one
            for c in list(full-used):
                i,j,k=c
                if all(q in full for q in((i+1,j,k),(i-1,j,k),(i,j+1,k),(i,j-1,k),(i,j,k+1),(i,j,k-1),(i,j+2,k),(i,j-2,k))):used.add(c)
        left=set(full-used)
        def rect(j0,h,i,k,w,l):
            c0=cell.get((i,j0,k))
            return all((a,b,c) in left and cell[a,b,c]==c0 and grp(c)==grp(k) for a in range(i,i+w) for b in range(j0,j0+h) for c in range(k,k+l))
        BR={(1,1):'3005',(1,2):'3004',(1,3):'3622',(1,4):'3010',(2,2):'3003',(2,3):'3002',(2,4):'3001'};PL={(1,1):'3024',(1,2):'3023',(1,3):'3623',(1,4):'3710',(2,2):'3022',(2,3):'3021',(2,4):'3020'}
        for h,B in((3,BR),(1,PL)):
            for c in sorted(left,key=lambda c:(c[1],c[2],c[0])):
                if c not in left:continue
                i,j,k=c
                for(a,b) in((2,4),(4,2),(2,3),(3,2),(1,4),(4,1),(2,2),(1,3),(3,1),(1,2),(2,1),(1,1)):
                    if h==3 and (a,b)==(1,1):continue
                    if rect(j,h,i,k,a,b):
                        n=B[min(a,b),max(a,b)];m=ROT[0] if a>=b else ROT[1]
                        out.append((grp(k),n,cell[c],(x0+i+a/2,y0+(j+h)*P,z0+k+b/2),m))
                        left-={(x,y,z) for x in range(i,i+a) for y in range(j,j+h) for z in range(k,k+b)};break
        def inside(p,k0):
            c=(math.floor(p[0]-x0),math.floor((p[1]-y0)/P+1e-6),math.floor(p[2]-z0));return c in occ and grp(c[2])==k0
        for gr,n,co,at,m in out:s.add(gr,n,co,at,m,cull=lambda p,gr=gr:inside(p,gr))
    def rod(s,g,A,B,seq,twist=0):
        """a stack of round pieces from A to B: seq is [(part,height in plates,colour)...], squeezed along to fit"""
        d=[B[i]-A[i] for i in range(3)];L=math.sqrt(sum(x*x for x in d));y=[-x/L for x in d];x=(1,0,0);dot=sum(x[i]*y[i] for i in range(3));x=[x[i]-dot*y[i] for i in range(3)];l=math.sqrt(sum(v*v for v in x));x=[v/l for v in x];z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]
        tot=sum(h for _,h,_ in seq)*P;k=L/tot;p=0
        for n,h,c in seq:
            m=(x[0],y[0]*k,z[0],x[1],y[1]*k,z[1],x[2],y[2]*k,z[2]);s.add(g,n,c,tuple(A[i]+d[i]*p/tot for i in range(3)),m);p+=h*P
    def bake(s):
        """triangles less the hidden ones, as small numbers"""
        pos=[];meta=[];names_=list(s.g);cols=[];lo=0
        for gi,(g,L) in enumerate(s.g.items()):
            for T,c,cull in L:
                if c not in cols:cols.append(c)
                ci=cols.index(c)
                for t in T:
                    a,b,d=t;u=[b[i]-a[i] for i in range(3)];v=[d[i]-a[i] for i in range(3)];n=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);l=math.sqrt(sum(x*x for x in n))
                    if l<1e-6:continue
                    if cull:
                        cx=[sum(p[i] for p in t)/3 for i in range(3)];hid=0
                        for e in(.09,-.09):
                            if all(cull([ (p[i]*.72+cx[i]*.28)+n[i]/l*e for i in range(3)]) for p in t) and cull([cx[i]+n[i]/l*e for i in range(3)]):hid+=1
                        if hid==2:continue
                    for p in t:pos+=[round(v*200) for v in p]
                    meta.append((gi,ci))
        return dict(n=s.name,g=names_,c=cols,tris=len(meta),parts=len(s.parts),pos=pos,meta=meta)
def ell(c,r):return lambda x,y,z:math.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2)-1
def cap(a,b,ra,rb):
    def f(x,y,z):
        d=[b[i]-a[i] for i in range(3)];p=[(x,y,z)[i]-a[i] for i in range(3)];t=max(0,min(1,sum(p[i]*d[i] for i in range(3))/sum(v*v for v in d)));return math.dist(p,[v*t for v in d])/(ra+(rb-ra)*t)-1
    return f
def U(*f):return lambda *p:min(g(*p) for g in f)
def h3(x,y,z):v=math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-math.floor(v)
RB,RP='3062b','6141'
def leg(m,k,side,A,B,C_,D,up,mid,low,foot):
    n=k+('R' if side>0 else 'L');q=lambda p:(p[0]*side,p[1],p[2])
    m.J[n]=[q(A),q(B),q(C_),q(D)];up(m,n+'0',q(A),q(B),side);m.rod(n+'1',q(B),q(C_),mid);m.rod(n+'2',q(C_),q(D),low);foot(m,n+'2',q(D),side)
def deer(buck,fawn=False):
    m=Model('Buck' if buck else 'Fawn' if fawn else 'Doe');m.J={}
    body=U(ell((0,10.7,3.5),(2.2,2.95,3.6)),ell((0,10.8,0),(2.1,2.35,4.4)),ell((0,11.1,-3.6),(2.35,2.8,3.3)))
    def col(x,y,z):
        if y<9.0 and abs(z)<4.6:return'white'
        if z<-5.4 and y<12.2 and abs(x)<1.1:return'white'
        if y>9.6 and abs(x)>.9 and h3(x,y,z)>.78:return'spot'
        if y>13.1 or (y>12.7 and abs(x)<1):return'rust'
        return'nougat'
    spine=lambda z:'rump' if z<-2 else 'loin' if z<1.5 else 'chest'
    m.fill(spine,body,col,((-3,3),(7.2,14.8),(-8,8)))
    nk=cap((0,11.8,5.3),(0,17.1,8.6),1.75,1.02)
    m.fill('neck',lambda x,y,z:nk(x,y,z) if y>11 else 1,lambda x,y,z:'white' if (y>15.4 and z>8.4) else 'rust' if z<5.6+(y-12)*.54-.9 else 'nougat',((-2,2),(10.4,18),(3,11)))
    # the head: long, narrow, white round the eye and the nose
    hd=U(ell((0,18.0,9.3),(1.3,1.2,1.75)),cap((0,17.7,10.2),(0,17.3,12.7),1.0,.86))
    def hc(x,y,z):
        if z>13:return'black' if y>17.1 else'white'
        if z>12 and y<17.9:return'white'
        if y<17.1:return'white'
        if y>18.4 and z<11:return'rust'
        return'nougat'
    m.fill('head',hd,hc,((-1,1),(16.6,19.8),(8,14)))
    for s in(-1,1):
        turn=mul(ROT[0],rz(-s*math.pi/2))
        m.add('head','98138','white',(s*.74,18.05,10.55),turn);m.add('head','stud','black',(s*1.06,18.05,10.62),turn)
        e='ear'+('R' if s>0 else 'L');em=mul(rz(-s*.72),mul(ry(-s*.35),rx(-math.pi/2+.15)))
        o=(s*.85,18.75,8.75);
        def ear(l,c,d,n):
            v=(0,d,l);m.add(e,n,c,tuple(o[i]+sum(em[i*3+k]*v[k] for k in range(3)) for i in range(3)),em)
        ear(.55,'nougat',0,'3024');ear(1.5,'nougat',0,'24246');ear(1.35,'tan',.12,'24246')
        if buck:
            b=(s*.5,19.0,8.9)
            def ant(n,at,r):m.add('antler',n,'bone',(b[0]+s*at[0],b[1]+at[1],b[2]+at[2]),r)
            m.add('antler',RP,'dbrown',(b[0],b[1]+.35,b[2]))
            # one long beam sweeping out, back and then forward, with tines standing on it
            B_=[(0,.3,0),(.55,1.3,-.55),(1.35,2.2,-.6),(2.1,2.9,.05),(2.45,3.35,1.0),(2.35,3.7,1.95)]
            for i in range(5):
                p,q=B_[i],B_[i+1];m.rod('antler',(b[0]+s*q[0],b[1]+q[1],b[2]+q[2]),(b[0]+s*p[0],b[1]+p[1],b[2]+p[2]),[('87994x',7,'bone')])
            for i,l,t in((1,1.0,(.0,1,.35)),(2,1.7,(.12,1,-.05)),(3,1.75,(.1,1,.1)),(4,1.25,(.05,1,.2))):
                p=B_[i];n=math.sqrt(sum(v*v for v in t));q=[p[k]+t[k]/n*l for k in range(3)];m.rod('antler',(b[0]+s*q[0],b[1]+q[1],b[2]+q[2]),(b[0]+s*p[0],b[1]+p[1],b[2]+p[2]),[('tine',7,'white')])
    # the flag
    T=(0,12.6,-6.3)
    for i in range(4):
        m.add('tail','3023' if i<3 else '3023','rust' if i<3 else 'dbrown',(0,T[1],T[2]-.5-i),ROT[0]);m.add('tail','3069b' if i<3 else '3069b','white',(0,T[1]-P*2,T[2]-.5-i),rz(math.pi))
    m.add('tail','3069b','white',(0,T[1]-P,T[2]-4.4),ROT[0])
    m.J.update(neck=(0,12.3,5.4),head=(0,17.5,8.7),earR=(.85,18.75,8.75),earL=(-.85,18.75,8.75),tail=T,loin=(0,11.6,-2),chest=(0,11.6,1.5),rump=(0,11.4,-3.4))
    def up(big):
        def f(m,g,A,B,s):
            L=math.dist(A,B)
            e=cap((A[0],A[1]+.2,A[2]),B,1.75 if big else 1.35,.75);x0=A[0]-.5
            m.fill(g,lambda x,y,z:e(A[0],y,z),lambda x,y,z:'nougat',((x0,x0+1),(6.4,14),(A[2]-3.5,A[2]+4.5)),slopes=True,hollow=False)
        return f
    def hoof(m,g,D,s):
        m.add(g,'3024','black',(D[0],.62,D[2]+.05));m.add(g,'54200','black',(D[0],0,D[2]+.35))
    for s in(-1,1):
        leg(m,'f',s,(1.45,10.6,3.9),(1.45,8.0,3.0),(1.3,4.5,3.5),(1.3,1.0,3.3),up(0),[(RB,3,'nougat'),(RB,3,'nougat'),(RB,3,'nougat')],[(RP,1,'nougat'),(RB,3,'tan'),(RB,3,'tan'),(RP,1,'white')],hoof)
        leg(m,'h',s,(1.55,11.6,-4.0),(1.55,8.3,-2.7),(1.35,5.5,-6.0),(1.35,1.0,-5.1),up(1),[(RB,3,'nougat'),(RB,3,'nougat'),(RB,3,'nougat'),(RP,1,'nougat')],[(RP,1,'rust'),(RB,3,'tan'),(RB,3,'tan'),(RB,3,'tan'),(RP,1,'white')],hoof)
    m.k=1.12/13.6;return m
def armadillo():
    m=Model('Armadillo');m.J={}
    sh=ell((0,3.4,-.5),(4.3,5.9,8.4));f=lambda x,y,z:sh(x,y,z) if y>1.6 else 1
    def col(x,y,z):
        k=math.floor(z+4.0)
        edge=y<3.6-.05*abs(z)
        if y<2.0 and abs(x)<2.6:return'sand'
        if 0<=k<9:return('tan' if edge else'dgray') if k%2==0 else('sand' if edge else 'lgray')
        r=h3(x,y*1.7,z);return('sand' if r<.6 else'tan') if edge else('dgray' if r<.62 else'dktan' if r<.84 else'lgray')
    def grp(z):return'rump' if z<-4 else'b1' if z<-1 else'b2' if z<2 else'b3' if z<5 else'chest'
    m.fill(grp,f,col,((-5,5),(1.6,9.6),(-9,9)))
    hd=U(cap((0,4.5,7.2),(0,3.6,9.4),1.55,1.15),cap((0,3.6,9.4),(0,2.5,12.6),1.12,.74))
    m.fill('head',hd,lambda x,y,z:'pink' if z>12 else'sand' if y<3.0 or z>11 else('dgray' if h3(x,y,z)<.6 else'dktan'),((-2,2),(1.6,6.6),(6,14)))
    for s in(-1,1):
        turn=rz(-s*math.pi/2);m.add('head','stud','black',(s*1.02,3.75,10.1),turn)
        e='ear'+('R' if s>0 else 'L');em=mul(rz(-s*.22),mul(ry(-s*.5),rx(-math.pi/2-.25)));o=(s*.62,5.3,8.0)
        for l,c,d,n in((.5,'dbrown',0,'3024'),(1.5,'dbrown',0,'3024'),(2.4,'dbrown',0,'24246'),(1.6,'rose',.1,'3070b')):
            v=(0,d,l);m.add(e,n,c,tuple(o[i]+sum(em[i*3+k]*v[k] for k in range(3)) for i in range(3)),em)
    p=[(0,3.9,-8.2),(0,3.2,-10.2),(0,2.4,-12.4),(0,1.6,-14.6),(0,1.0,-16.8)]
    S=[[('3941x',2,'dgray'),('3941x',2,'sand')],[('4032x',1,'dgray'),('4032x',1,'sand'),('4032x',1,'dgray'),('4032x',1,'sand')],[(RP,1,'dgray'),(RP,1,'sand'),(RP,1,'dgray'),(RP,1,'sand')],[(RP,1,'dgray'),('4589',3,'sand')]]
    for i in range(4):m.rod('tail%d'%i,p[i],p[i+1],S[i]);m.J['tail%d'%i]=p[i]
    m.J['tail4']=p[4]
    m.J.update(rump=(0,4.2,-5.6),b1=(0,5,-4),b2=(0,5,-1),b3=(0,5,2),chest=(0,4.6,5),head=(0,4.6,6.9),earR=(.62,5.3,8.0),earL=(-.62,5.3,8.0))
    def up(m,g,A,B,s):m.rod(g,A,B,[('3941x',2,'dktan')])
    def claw(fr):
        def f(m,g,D,s):
            m.add(g,'3023','sand',(D[0],.42,D[2]+.35))
            for q in((-.5,0,.5) if fr else(-.5,.5)):m.add(g,'claw','bone',(D[0]+q*.8,.16,D[2]+.8))
        return f
    for s in(-1,1):
        leg(m,'f',s,(2.3,3.5,4.6),(2.45,2.4,4.0),(2.4,1.4,4.6),(2.4,.45,4.7),up,[(RB,3,'dktan')],[(RP,1,'dktan'),(RP,1,'sand')],claw(1))
        leg(m,'h',s,(2.6,3.8,-4.8),(2.75,2.5,-3.7),(2.6,1.5,-5.3),(2.6,.45,-4.9),up,[(RB,3,'dktan')],[(RP,1,'dktan'),(RP,1,'sand')],claw(0))
    m.k=.66/14;return m
def possum():
    m=Model('Possum');m.J={}
    b=U(ell((0,5.0,-2.3),(2.85,3.15,3.9)),ell((0,4.4,2.0),(2.35,2.6,3.7)))
    def col(x,y,z):
        r=h3(x*1.3,y*2.1,z*.9)
        if y<2.8:return'dgray' if r<.5 else'lgray'
        if z>4.4:return'white' if r<.55 else'vlg'
        return'dgray' if r<.42 else'lgray' if r<.78 else'vlg' if r<.95 else'dbrown'
    m.fill(lambda z:'rump' if z<-2 else'loin' if z<1 else'chest',b,col,((-3,3),(1.6,8.8),(-7,6)))
    hd=U(ell((0,4.9,6.0),(1.9,1.65,1.9)),cap((0,4.6,7.0),(0,4.1,8.6),1.25,.8));cut=lambda z:3.55+.06*(9-z)
    m.fill('head',lambda x,y,z:hd(x,y,z) if y>cut(z) else 1,lambda x,y,z:'lgray' if y>5.9 and abs(x)<1 and z<6.6 else'white',((-2,2),(2.8,7),(4,11)))
    m.add('head','3005','white',(0,4.75,9.35));m.add('head','54200','white',(0,4.35,9.5));m.add('head','6141','pink',(0,4.25,9.8),rx(math.pi/2));m.add('head','stud','pink',(0,4.25,10.15),rx(math.pi/2))
    m.fill('jaw',lambda x,y,z:max(hd(x,y,z)-.12,0) if False else(hd(x,y+.5,z) if 2.95<y<cut(z) and z<9 else 1),lambda x,y,z:'rose' if y>3.35 and abs(x)<1.1 else'white',((-2,2),(2.8,4),(5,11)),slopes=False)
    for s in(-1,1):
        turn=rz(-s*math.pi/2)
        m.add('head','98138','dbrown',(s*1.0,4.9,8.0),mul(ry(s*.35),turn));m.add('head','stud','black',(s*1.36,4.95,8.12),mul(ry(s*.35),turn))
        for i in range(3):m.add('jaw','claw','bone',(s*.6,3.55,8.3-i*.7),mul(rx(-math.pi/2),ROT[0]));m.add('head','claw','bone',(s*.62,3.75,8.6-i*.7),rx(math.pi/2))
        e='ear'+('R' if s>0 else 'L');em=mul(rz(-s*.5),mul(ry(-s*.3),rx(-math.pi/2-.1)));o=(s*1.15,6.0,5.7)
        for l,c,d,n in((.75,'black',0,'4150x'),(.95,'rose',.14,'98138'),(1.72,'white',.05,'3024t')):
            v=(0,d,l);m.add(e,n,c,tuple(o[i]+sum(em[i*3+k]*v[k] for k in range(3)) for i in range(3)),em)
    m.add('jaw','3069b','red',(0,3.62,7.6),ROT[1])
    p=[(0,4.6,-5.7),(0,3.7,-7.5),(0,2.9,-9.4),(0,2.3,-11.3),(0,1.9,-13.2),(0,1.6,-15.0),(0,1.5,-16.7)]
    S=[[('4032x',1,'lgray'),(RP,1,'dgray'),(RP,1,'pink')],[(RP,1,'pink'),(RP,1,'rose'),(RP,1,'pink')],[(RP,1,'pink')]*3,[(RP,1,'pink'),(RP,1,'rose'),(RP,1,'pink')],[(RP,1,'pink')]*3,[('4589',3,'pink')]]
    for i in range(6):m.rod('tail%d'%i,p[i],p[i+1],S[i]);m.J['tail%d'%i]=p[i]
    m.J['tail6']=p[6]
    m.J.update(rump=(0,5,-3.4),loin=(0,5.2,-2),chest=(0,4.8,1),head=(0,4.9,4.7),jaw=(0,3.7,5.6),earR=(1.15,6.0,5.7),earL=(-1.15,6.0,5.7))
    def up(m,g,A,B,s):m.rod(g,A,B,[('3941x',3,'dgray')])
    def hand(m,g,D,s):
        m.add(g,'3024','pink',(D[0],.42,D[2]+.2))
        for q in(-.36,0,.36):m.add(g,'claw','pink',(D[0]+q,.2,D[2]+.55))
        if g[0]=='h':m.add(g,'claw','pink',(D[0]-s*.3,.2,D[2]+.2),ry(-s*1.4))
    for s in(-1,1):
        leg(m,'f',s,(1.55,3.9,3.2),(1.7,2.6,2.6),(1.6,1.5,3.1),(1.6,.45,3.1),up,[(RB,3,'dbrown')],[(RP,1,'dbrown'),(RP,1,'black')],hand)
        leg(m,'h',s,(1.75,4.2,-3.2),(1.95,2.8,-2.1),(1.8,1.7,-3.8),(1.8,.45,-3.4),up,[(RB,3,'dbrown')],[(RP,1,'dbrown'),(RP,1,'black')],hand)
    m.k=.52/11;return m
# a few round pieces brought to size: sheathed from the library's own primitives
def prism(r0,r1,h,n=8,cap_=True,y0=0):
    T=[];a=[2*math.pi*(i+.5)/n for i in range(n)]
    for i in range(n):
        p=lambda r,y,j:(r*math.cos(a[j%n]),y,r*math.sin(a[j%n]))
        T+=[[p(r0,y0,i),p(r0,y0,i+1),p(r1,y0-h,i+1)],[p(r0,y0,i),p(r1,y0-h,i+1),p(r1,y0-h,i)]]
        if cap_:T+=[[(0,y0,0),p(r0,y0,i+1),p(r0,y0,i)],[(0,y0-h,0),p(r1,y0-h,i),p(r1,y0-h,i+1)]]
    return T
def ringed(r,h,n=8):   # a round brick as it looks in a stack: a drum over a narrower collar
    a=prism(r,r,h*.86,n);b=prism(r*.82,r*.82,h*.14,n,False,-h*.86);return a+b
_t['3062b']=ringed(.5,1.2);_t['6141']=prism(.5,.5,.4,8)
_t['3941x']=prism(1.0,1.0,.8)            # 3941 round brick 2 x 2, cut to two plates
_t['4032x']=prism(.78,.78,.4)            # 4032 round plate
_t['87994x']=prism(.2,.2,2.8,6)          # bar
_t['tine']=prism(.04,.17,2.8,5)          # horn tip
_t['claw']=[[(x/20,y/20,z/20) for x,y,z in t] for t in [[(-3,3,0),(3,3,0),(0,-1,14)],[(-3,-3,0),(0,-1,14),(3,-3,0)],[(-3,3,0),(0,-1,14),(-3,-3,0)],[(3,3,0),(3,-3,0),(0,-1,14)]]]
_t['4150x']=prism(.86,.86,.2,10)
_t['3024t']=prism(.4,.4,.2,8)
if __name__=='__main__':
    B=[];cred=set()
    for m in(deer(1),armadillo(),possum()):
        b=m.bake();b['J']={k:[[round(v,3) for v in p] for p in q] if isinstance(q,list) else [round(v,3) for v in q] for k,q in m.J.items()};b['k']=m.k
        raw=struct.pack('<%dh'%len(b['pos']),*b['pos']);mt=bytes(v for t in b['meta'] for v in t);print(b['n'],b['parts'],'pieces',b['tris'],'triangles',len(raw)+len(mt),'bytes',b['g'])
        b['pos']=base64.b64encode(raw).decode();b['meta']=base64.b64encode(mt).decode();B.append(b)
        for _,n,_c in m.parts:
            try:cred.add(author(n.rstrip('x')))
            except Exception:pass
    json.dump(B,open('wild.json','w'),separators=(',',':'));print(sorted(cred));import os;print(os.path.getsize('wild.json'))
