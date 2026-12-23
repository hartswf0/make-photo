/* SOLID. Rigid bodies for bricks. A body is one or more boxes that move as one; a wheel is a box that rolls on its rim.
   Contacts are solved together with friction, so things stack, slide, tip, roll and come to rest. No drawing here, so node can test it. */
window.Solid=(()=>{
 const abs=Math.abs,EMPTY=[];let ids=1;
 const rot=(q,R)=>{const {x,y,z,w}=q,a=x+x,b=y+y,c=z+z,xx=x*a,xy=x*b,xz=x*c,yy=y*b,yz=y*c,zz=z*c,wx=w*a,wy=w*b,wz=w*c;R[0]=1-yy-zz;R[1]=xy-wz;R[2]=xz+wy;R[3]=xy+wz;R[4]=1-xx-zz;R[5]=yz-wx;R[6]=xz-wy;R[7]=yz+wx;R[8]=1-xx-yy;return R};
 class Body{
  /* boxes: {x,y,z,hx,hy,hz,m,disc} about any origin; the origin moves to the centre of mass and `shift` says by how much */
  constructor(p,q,boxes,o={}){this.id=ids++;this.q={x:q.x,y:q.y,z:q.z,w:q.w};this.R=new Float64Array(9);this.I=new Float64Array(9);this.v=[0,0,0];this.w=[0,0,0];this.kin=!!o.kin;this.asleep=false;this.rest=0;this.hit=0;this.at=[0,0,0];this.mu=o.mu??.62;this.e=o.e??.18;this.J=[0,0,0];this.Jy=0;this.user=o.user;this.still=!!o.still;rot(this.q,this.R);
   let m=0,x=0,y=0,z=0;for(const b of boxes){m+=b.m;x+=b.x*b.m;y+=b.y*b.m;z+=b.z*b.m}x/=m;y/=m;z/=m;this.shift=[x,y,z];this.m=m;const R=this.R;this.p=[p.x+R[0]*x+R[1]*y+R[2]*z,p.y+R[3]*x+R[4]*y+R[5]*z,p.z+R[6]*x+R[7]*y+R[8]*z];
   let ix=0,iy=0,iz=0,r=0;this.boxes=boxes.map(b=>{const c={x:b.x-x,y:b.y-y,z:b.z-z,h:[b.hx,b.hy,b.hz],disc:b.disc,c:[0,0,0],it:b.it};const a=b.hx*b.hx,d=b.hy*b.hy,e=b.hz*b.hz;ix+=b.m*((d+e)/3+c.y*c.y+c.z*c.z);iy+=b.m*((a+e)/3+c.x*c.x+c.z*c.z);iz+=b.m*((a+d)/3+c.x*c.x+c.y*c.y);r=Math.max(r,Math.hypot(c.x,c.y,c.z)+Math.hypot(b.hx,b.hy,b.hz));return c});this.r=r;this.roll=boxes.length===1&&!!boxes[0].disc;
   this.im=this.kin?0:1/m;const f=1/(m*.0035);this.ii=this.kin?[0,0,0]:[Math.min(f,1/ix),Math.min(f,1/iy),Math.min(f,1/iz)];this.fresh()}
  fresh(){const R=rot(this.q,this.R),I=this.I,[a,b,c]=this.ii;for(let i=0;i<3;i++)for(let j=0;j<3;j++)I[i*3+j]=R[i*3]*a*R[j*3]+R[i*3+1]*b*R[j*3+1]+R[i*3+2]*c*R[j*3+2];for(const k of this.boxes){k.c[0]=this.p[0]+R[0]*k.x+R[1]*k.y+R[2]*k.z;k.c[1]=this.p[1]+R[3]*k.x+R[4]*k.y+R[5]*k.z;k.c[2]=this.p[2]+R[6]*k.x+R[7]*k.y+R[8]*k.z}}
  wake(){if(this.kin)return;this.asleep=false;this.rest=0}
  kick(vx,vy,vz,px,py,pz){this.wake();this.v[0]+=vx;this.v[1]+=vy;this.v[2]+=vz;if(px!==undefined){const x=px-this.p[0],y=py-this.p[1],z=pz-this.p[2],a=y*vz-z*vy,b=z*vx-x*vz,c=x*vy-y*vx,I=this.I,m=this.m;this.w[0]+=m*(I[0]*a+I[1]*b+I[2]*c);this.w[1]+=m*(I[3]*a+I[4]*b+I[5]*c);this.w[2]+=m*(I[6]*a+I[7]*b+I[8]*c)}}
  origin(o){const R=this.R,[x,y,z]=this.shift;o.x=this.p[0]-R[0]*x-R[1]*y-R[2]*z;o.y=this.p[1]-R[3]*x-R[4]*y-R[5]*z;o.z=this.p[2]-R[6]*x-R[7]*y-R[8]*z;return o}
  speed(){return Math.hypot(...this.v)}
 }
 class World{
  constructor(ground){this.ground=ground;this.L=[];this.posts=()=>EMPTY;this.balls=()=>EMPTY;this.old=new Map();this.C=[];this.n=0;this.onHit=null;this.g=9.81}
  add(b){this.L.push(b);return b}
  del(b){const i=this.L.indexOf(b);if(i>=0)this.L.splice(i,1);this.stir(b.p[0],b.p[1],b.p[2],b.r+.7)}
  stir(x,y,z,r){for(const b of this.L)if(!b.kin&&b.asleep&&Math.hypot(b.p[0]-x,b.p[1]-y,b.p[2]-z)<b.r+r)b.wake()}
  put(a,b,x,y,z,nx,ny,nz,d,key){let c=this.C[this.n];if(!c)c=this.C[this.n]={};this.n++;c.a=a;c.b=b;c.x=x;c.y=y;c.z=z;c.nx=nx;c.ny=ny;c.nz=nz;c.d=d;c.key=key;c.vx=c.vy=c.vz=0;c.ball=null;const o=this.old.get(key);c.jn=o?o[0]*.9:0;c.j1=o?o[1]*.9:0;c.j2=o?o[2]*.9:0;return c}
  step(dt){
   this.n=0;const L=this.L;for(const b of L)if(b.kin)b.go=Math.hypot(...b.v)>.05||abs(b.w[1])>.05;
   for(const b of L){if(b.kin||b.asleep)continue;b.v[1]-=this.g*dt;b.hit=b.big=0}
   for(const b of L){if(b.kin||b.asleep)continue;this.floor(b);for(const o of this.posts(b))this.post(b,o);for(const s of this.balls(b))this.ball(b,s)}
   for(let i=0;i<L.length;i++){const a=L[i];for(let j=i+1;j<L.length;j++){const b=L[j];const ai=a.kin?!a.go:a.asleep,bi=b.kin?!b.go:b.asleep;if(ai&&bi||a.kin&&b.kin)continue;const dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2],r=a.r+b.r;if(dx*dx+dy*dy+dz*dz>r*r)continue;
     for(let m=0;m<a.boxes.length;m++)for(let n=0;n<b.boxes.length;n++)this.pair(a,b,a.boxes[m],b.boxes[n],((a.id*8191+b.id)*31+m)*31+n)}}
   const C=this.C,N=this.n;
   for(let i=0;i<N;i++){const c=C[i],a=c.a,b=c.b;if(b&&b.asleep&&a.im&&(Math.hypot(...a.v)>.32||a.kin)){b.wake()}if(b&&a.asleep&&(Math.hypot(...b.v)>.32||b.kin&&Math.hypot(...b.v)>.05))a.wake();if(b&&b.asleep&&a.kin&&Math.hypot(...a.v)>.05)b.wake()}
   for(let i=0;i<N;i++)this.prep(C[i],dt);for(let i=0;i<N;i++)this.warm(C[i]);
   for(let k=0;k<12;k++)if(k&1)for(let i=N-1;i>=0;i--)this.solve(C[i]);else for(let i=0;i<N;i++)this.solve(C[i]);
   this.old.clear();for(let i=0;i<N;i++){const c=C[i];this.old.set(c.key,[c.jn,c.j1,c.j2]);const a=c.a,b=c.b;if(!c.first){const j=c.jn;const tell=(B,o)=>{const h=j*B.im;B.hit+=h;if(h>(B.big||0)){B.big=h;B.at[0]=c.x;B.at[1]=c.y;B.at[2]=c.z;B.by=o}};if(!a.asleep&&a.im)tell(a,b);if(b&&!b.asleep&&b.im)tell(b,a)}if(b&&b.kin){b.J[0]-=c.jn*c.nx;b.J[1]-=c.jn*c.ny;b.J[2]-=c.jn*c.nz}if(a.kin){a.J[0]+=c.jn*c.nx;a.J[1]+=c.jn*c.ny;a.J[2]+=c.jn*c.nz}if(c.ball)c.ball.touch?.(a,c.vn,c)}
   for(const b of L){if(b.kin||b.asleep)continue;const v=b.v,w=b.w,q=b.q;let s=Math.hypot(...v);if(s>34)for(let i=0;i<3;i++)v[i]*=34/s;let k=Math.hypot(...w);if(k>22){for(let i=0;i<3;i++)w[i]*=22/k;k=22}
    b.p[0]+=v[0]*dt;b.p[1]+=v[1]*dt;b.p[2]+=v[2]*dt;const h=dt*.5,x=w[0]*h,y=w[1]*h,z=w[2]*h,qx=q.x,qy=q.y,qz=q.z,qw=q.w;q.x+=x*qw+y*qz-z*qy;q.y+=y*qw+z*qx-x*qz;q.z+=z*qw+x*qy-y*qx;q.w-=x*qx+y*qy+z*qz;const l=1/Math.hypot(q.x,q.y,q.z,q.w);q.x*=l;q.y*=l;q.z*=l;q.w*=l;
    const dl=1-.08*dt,da=1-(b.on?b.roll?.3:2.2:.12)*dt;for(let i=0;i<3;i++){v[i]*=dl;w[i]*=da}b.fresh();
    if(s<.09+(b.boxes.length>3?.05:0)&&k*Math.min(b.r,.8)<.12){b.rest+=dt;if(b.rest>.35&&b.on){b.asleep=true;v[0]=v[1]=v[2]=w[0]=w[1]=w[2]=0}}else b.rest=0;b.on=false}
   for(let i=0;i<N;i++){C[i].a.on=true;if(C[i].b)C[i].b.on=true}
   if(this.onHit)for(const b of L.slice())if(!b.kin&&b.hit>1.6)this.onHit(b,b.hit,b.at,b.by)
  }
  floor(b){const G=this.ground,R=b.R,p=b.p;const top=G(p[0],p[2]);if(p[1]-b.r>top+2.5&&b.r<4)return;const e=Math.max(.14,Math.min(.5,b.r*.7)),sx=(G(p[0]-e,p[2])-G(p[0]+e,p[2]))/(2*e),sz=(G(p[0],p[2]-e)-G(p[0],p[2]+e))/(2*e),steep=Math.hypot(sx,sz)>2.2,l=steep?1:1/Math.hypot(sx,1,sz),nx=steep?0:sx*l,ny=steep?1:l,nz=steep?0:sz*l;let k=0;
   const at=(x,y,z,i)=>{const h=G(x,z);const d=(h-y)*ny;if(d>-.012)this.put(b,null,x,y,z,nx,ny,nz,Math.min(d,.4),-(b.id*4096+i))};
   for(const o of b.boxes){const c=o.c,h=o.h;if(o.disc){const dy=-R[4],dz=-R[5],s=Math.hypot(dy,dz),r=h[1];if(s>.3){const t=Math.atan2(dz,dy);for(let q=-2;q<=2;q++){const u=t+q*.3,y=Math.cos(u)*r,z=Math.sin(u)*r;for(const x of[-h[0],h[0]])at(c[0]+R[0]*x+R[1]*y+R[2]*z,c[1]+R[3]*x+R[4]*y+R[5]*z,c[2]+R[6]*x+R[7]*y+R[8]*z,k++)}}else{const x=R[3]>0?-h[0]:h[0];for(let q=0;q<6;q++){const y=Math.cos(q*pi3)*r,z=Math.sin(q*pi3)*r;at(c[0]+R[0]*x+R[1]*y+R[2]*z,c[1]+R[3]*x+R[4]*y+R[5]*z,c[2]+R[6]*x+R[7]*y+R[8]*z,40+k++)}}continue}
    for(let i=0;i<8;i++){const x=i&1?h[0]:-h[0],y=i&2?h[1]:-h[1],z=i&4?h[2]:-h[2];at(c[0]+R[0]*x+R[1]*y+R[2]*z,c[1]+R[3]*x+R[4]*y+R[5]*z,c[2]+R[6]*x+R[7]*y+R[8]*z,k++)}}}
  near(b,o,x,y,z,out){const R=b.R,c=o.c,h=o.h,dx=x-c[0],dy=y-c[1],dz=z-c[2],l=[R[0]*dx+R[3]*dy+R[6]*dz,R[1]*dx+R[4]*dy+R[7]*dz,R[2]*dx+R[5]*dy+R[8]*dz];let inside=true;const q=[0,0,0];for(let i=0;i<3;i++){q[i]=Math.max(-h[i],Math.min(h[i],l[i]));if(q[i]!==l[i])inside=false}if(inside){let k=0,m=1e9;for(let i=0;i<3;i++){const d=h[i]-abs(l[i]);if(d<m){m=d;k=i}}q[k]=Math.sign(l[k]||1)*h[k];out.in=true}else out.in=false;out.x=c[0]+R[0]*q[0]+R[1]*q[1]+R[2]*q[2];out.y=c[1]+R[3]*q[0]+R[4]*q[1]+R[5]*q[2];out.z=c[2]+R[6]*q[0]+R[7]*q[1]+R[8]*q[2];return out}
  post(b,o){for(let i=0;i<b.boxes.length;i++){const k=b.boxes[i],y=k.c[1];if(o.top!==undefined&&y-k.h[1]>o.top)continue;const n=this.near(b,k,o.x,y,o.z,T1);let dx=n.x-o.x,dz=n.z-o.z,d=Math.hypot(dx,dz);if(n.in){dx=k.c[0]-o.x;dz=k.c[2]-o.z;const l=Math.hypot(dx,dz)||1;this.put(b,null,n.x,n.y,n.z,dx/l,0,dz/l,.2,-(b.id*4096+900+i));continue}if(d>=o.r||d<1e-5)continue;this.put(b,null,n.x,n.y,n.z,dx/d,0,dz/d,o.r-d,-(b.id*4096+900+i))}}
  ball(b,s){for(let i=0;i<b.boxes.length;i++){const n=this.near(b,b.boxes[i],s.x,s.y,s.z,T1);let dx=n.x-s.x,dy=n.y-s.y,dz=n.z-s.z,d=Math.hypot(dx,dy,dz);if(d>=s.r||d<1e-5||n.in)continue;const c=this.put(b,null,n.x,n.y,n.z,dx/d,dy/d,dz/d,s.r-d,-(b.id*4096+1500+i));c.vx=s.vx||0;c.vy=s.vy||0;c.vz=s.vz||0;c.ball=s}}
  pair(a,b,A,B,key){
   const Ra=a.R,Rb=b.R,ha=A.h,hb=B.h,dx=B.c[0]-A.c[0],dy=B.c[1]-A.c[1],dz=B.c[2]-A.c[2];
   for(let i=0;i<3;i++){M[i*3]=Ra[i]*Rb[0]+Ra[i+3]*Rb[3]+Ra[i+6]*Rb[6];M[i*3+1]=Ra[i]*Rb[1]+Ra[i+3]*Rb[4]+Ra[i+6]*Rb[7];M[i*3+2]=Ra[i]*Rb[2]+Ra[i+3]*Rb[5]+Ra[i+6]*Rb[8]}
   for(let i=0;i<9;i++)Q[i]=abs(M[i])+1e-6;const ta=[Ra[0]*dx+Ra[3]*dy+Ra[6]*dz,Ra[1]*dx+Ra[4]*dy+Ra[7]*dz,Ra[2]*dx+Ra[5]*dy+Ra[8]*dz];
   let best=1e9,kind=-1,sg=1;
   for(let i=0;i<3;i++){const s=ha[i]+hb[0]*Q[i*3]+hb[1]*Q[i*3+1]+hb[2]*Q[i*3+2]-abs(ta[i]);if(s<0)return;if(s<best){best=s;kind=i;sg=ta[i]<0?-1:1}}
   for(let j=0;j<3;j++){const t=ta[0]*M[j]+ta[1]*M[3+j]+ta[2]*M[6+j],s=hb[j]+ha[0]*Q[j]+ha[1]*Q[3+j]+ha[2]*Q[6+j]-abs(t);if(s<0)return;if(s<best*.96-.001){best=s;kind=3+j;sg=t<0?-1:1}}
   let ex=0,ey=0,ez=0;for(let i=0;i<3;i++)for(let j=0;j<3;j++){const i1=(i+1)%3,i2=(i+2)%3,j1=(j+1)%3,j2=(j+2)%3,l=Math.sqrt(Math.max(0,1-M[i*3+j]*M[i*3+j]));if(l<.08)continue;const t=(ta[i2]*M[i1*3+j]-ta[i1]*M[i2*3+j])/l,s=(ha[i1]*Q[i2*3+j]+ha[i2]*Q[i1*3+j]+hb[j1]*Q[i*3+j2]+hb[j2]*Q[i*3+j1])/l-abs(t);if(s<0)return;if(s<best*.85-.004){best=s;kind=6+i*3+j;const ax=Ra[i],ay=Ra[i+3],az=Ra[i+6],bx=Rb[j],by=Rb[j+3],bz=Rb[j+6];ex=(ay*bz-az*by)/l;ey=(az*bx-ax*bz)/l;ez=(ax*by-ay*bx)/l;if(ex*dx+ey*dy+ez*dz<0){ex=-ex;ey=-ey;ez=-ez}}}
   if(kind<0)return;
   if(kind>=6){const i=(kind-6)/3|0,j=(kind-6)%3;const pa=[...A.c],pb=[...B.c];for(let k=0;k<3;k++){if(k!==i){const s=(Ra[k]*ex+Ra[k+3]*ey+Ra[k+6]*ez>0?1:-1)*ha[k];pa[0]+=Ra[k]*s;pa[1]+=Ra[k+3]*s;pa[2]+=Ra[k+6]*s}if(k!==j){const s=(Rb[k]*ex+Rb[k+3]*ey+Rb[k+6]*ez>0?-1:1)*hb[k];pb[0]+=Rb[k]*s;pb[1]+=Rb[k+3]*s;pb[2]+=Rb[k+6]*s}}
    const ux=Ra[i],uy=Ra[i+3],uz=Ra[i+6],wx=Rb[j],wy=Rb[j+3],wz=Rb[j+6],rx=pa[0]-pb[0],ry=pa[1]-pb[1],rz=pa[2]-pb[2],B_=ux*wx+uy*wy+uz*wz,D=ux*rx+uy*ry+uz*rz,E=wx*rx+wy*ry+wz*rz,dn=1-B_*B_,s=dn>1e-6?(B_*E-D)/dn:0,t=dn>1e-6?(E-B_*D)/dn:0;
    this.put(a,b,(pa[0]+ux*s+pb[0]+wx*t)/2,(pa[1]+uy*s+pb[1]+wy*t)/2,(pa[2]+uz*s+pb[2]+wz*t)/2,-ex,-ey,-ez,best,key*16+15);return}
   /* one face against another: clip */
   const af=kind<3,Rr=af?Ra:Rb,Ri=af?Rb:Ra,hr=af?ha:hb,hi=af?hb:ha,cr=af?A.c:B.c,ci=af?B.c:A.c,f=af?kind:kind-3,s=af?sg:-sg,nx=Rr[f]*s,ny=Rr[f+3]*s,nz=Rr[f+6]*s;
   let g=0,gm=1e9,gs=1;for(let k=0;k<3;k++){const d=Ri[k]*nx+Ri[k+3]*ny+Ri[k+6]*nz;if(-abs(d)<gm){gm=-abs(d);g=k;gs=d>0?-1:1}}
   const g1=(g+1)%3,g2=(g+2)%3,f1=(f+1)%3,f2=(f+2)%3;let P=[];for(const [u,v]of QD){const x=ci[0]+Ri[g]*gs*hi[g]+Ri[g1]*u*hi[g1]+Ri[g2]*v*hi[g2]-cr[0],y=ci[1]+Ri[g+3]*gs*hi[g]+Ri[g1+3]*u*hi[g1]+Ri[g2+3]*v*hi[g2]-cr[1],z=ci[2]+Ri[g+6]*gs*hi[g]+Ri[g1+6]*u*hi[g1]+Ri[g2+6]*v*hi[g2]-cr[2];P.push([Rr[f1]*x+Rr[f1+3]*y+Rr[f1+6]*z,Rr[f2]*x+Rr[f2+3]*y+Rr[f2+6]*z,nx*x+ny*y+nz*z])}
   for(const [ax,lim,sn]of[[0,hr[f1],1],[0,hr[f1],-1],[1,hr[f2],1],[1,hr[f2],-1]]){const O=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=lim-sn*p[ax],dq=lim-sn*q[ax];if(dp>=0)O.push(p);if(dp*dq<0){const t=dp/(dp-dq);O.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t])}}P=O;if(!P.length)return}
   let S=[];for(const p of P){const d=hr[f]-p[2];if(d>-.012)S.push([p[0],p[1],p[2],d])}if(S.length>4){let cu=0,cv=0;for(const p of S){cu+=p[0];cv+=p[1]}cu/=S.length;cv/=S.length;const pick=(a,b)=>{let m=-1e9,k=null;for(const p of S){const t=(p[0]-cu)*a+(p[1]-cv)*b;if(t>m){m=t;k=p}}return k};S=[...new Set([pick(1,.3),pick(-.3,1),pick(-1,-.3),pick(.3,-1)])]}
   const sn=af?-1:1;S.forEach((p,i)=>{const z=p[2]+p[3]*.5;this.put(a,b,cr[0]+Rr[f1]*p[0]+Rr[f2]*p[1]+nx*z,cr[1]+Rr[f1+3]*p[0]+Rr[f2+3]*p[1]+ny*z,cr[2]+Rr[f1+6]*p[0]+Rr[f2+6]*p[1]+nz*z,nx*sn,ny*sn,nz*sn,p[3],key*16+i)})}
  /* effective masses. n points from b to a */
  prep(c,dt){const a=c.a,b=c.b;c.ax=c.x-a.p[0];c.ay=c.y-a.p[1];c.az=c.z-a.p[2];if(b){c.bx=c.x-b.p[0];c.by=c.y-b.p[1];c.bz=c.z-b.p[2]}
   if(abs(c.ny)>.8){c.tx=1-c.nx*c.nx;c.ty=-c.nx*c.ny;c.tz=-c.nx*c.nz}else{c.tx=-c.ny*c.nx;c.ty=1-c.ny*c.ny;c.tz=-c.ny*c.nz}const l=1/Math.hypot(c.tx,c.ty,c.tz);c.tx*=l;c.ty*=l;c.tz*=l;c.sx=c.ny*c.tz-c.nz*c.ty;c.sy=c.nz*c.tx-c.nx*c.tz;c.sz=c.nx*c.ty-c.ny*c.tx;
   const am=a.asleep?0:a.im,bm=b&&!b.asleep?b.im:0,k=(x,y,z)=>{let s=am+bm;const e=(B,rx,ry,rz)=>{const I=B.I,u=ry*z-rz*y,v=rz*x-rx*z,w=rx*y-ry*x;return u*(I[0]*u+I[1]*v+I[2]*w)+v*(I[3]*u+I[4]*v+I[5]*w)+w*(I[6]*u+I[7]*v+I[8]*w)};if(am)s+=e(a,c.ax,c.ay,c.az);if(bm)s+=e(b,c.bx,c.by,c.bz);return s>0?1/s:0};
   c.am=am;c.bm=bm;c.mn=k(c.nx,c.ny,c.nz);c.m1=k(c.tx,c.ty,c.tz);c.m2=k(c.sx,c.sy,c.sz);const vn=this.rel(c,c.nx,c.ny,c.nz);c.vn=vn;const e=b?Math.min(a.e,b.e):a.e;c.goal=(vn<-1.1?-e*vn:0)+Math.min(2.2,Math.max(0,c.d-.006)*.11/dt);if(c.d<0)c.goal=c.d/dt;c.mu=b?Math.sqrt(a.mu*b.mu):a.mu;c.first=false;}
  warm(c){const n=c.jn,u=c.j1,w=c.j2;if(n)this.push(c,c.nx*n+c.tx*u+c.sx*w,c.ny*n+c.ty*u+c.sy*w,c.nz*n+c.tz*u+c.sz*w)}
  rel(c,x,y,z){const a=c.a,b=c.b,v=a.v,w=a.w;let s=(v[0]+w[1]*c.az-w[2]*c.ay-c.vx)*x+(v[1]+w[2]*c.ax-w[0]*c.az-c.vy)*y+(v[2]+w[0]*c.ay-w[1]*c.ax-c.vz)*z;if(b){const p=b.v,q=b.w;s-=(p[0]+q[1]*c.bz-q[2]*c.by)*x+(p[1]+q[2]*c.bx-q[0]*c.bz)*y+(p[2]+q[0]*c.by-q[1]*c.bx)*z}return s}
  push(c,x,y,z){const go=(B,m,rx,ry,rz,s)=>{const I=B.I,u=(ry*z-rz*y)*s,v=(rz*x-rx*z)*s,w=(rx*y-ry*x)*s;B.v[0]+=x*m*s;B.v[1]+=y*m*s;B.v[2]+=z*m*s;B.w[0]+=I[0]*u+I[1]*v+I[2]*w;B.w[1]+=I[3]*u+I[4]*v+I[5]*w;B.w[2]+=I[6]*u+I[7]*v+I[8]*w};if(c.am)go(c.a,c.am,c.ax,c.ay,c.az,1);if(c.bm)go(c.b,c.bm,c.bx,c.by,c.bz,-1)}
  solve(c){if(!c.mn)return;let j=(c.goal-this.rel(c,c.nx,c.ny,c.nz))*c.mn,o=c.jn;c.jn=Math.max(0,o+j);j=c.jn-o;if(j)this.push(c,c.nx*j,c.ny*j,c.nz*j);const F=c.jn*c.mu;
   j=-this.rel(c,c.tx,c.ty,c.tz)*c.m1;o=c.j1;c.j1=Math.max(-F,Math.min(F,o+j));j=c.j1-o;if(j)this.push(c,c.tx*j,c.ty*j,c.tz*j);j=-this.rel(c,c.sx,c.sy,c.sz)*c.m2;o=c.j2;c.j2=Math.max(-F,Math.min(F,o+j));j=c.j2-o;if(j)this.push(c,c.sx*j,c.sy*j,c.sz*j)}
 }
 const pi3=Math.PI/3,M=new Float64Array(9),Q=new Float64Array(9),T1={},QD=[[-1,-1],[1,-1],[1,1],[-1,1]];
 return {World,Body,rot}})();
