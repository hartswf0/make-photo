/* SIMD kernels for src/sea.js: the same arithmetic as the JS functions of the same names, four lines at a time.
   Build and embed:  node tools/build-sea.cjs
   (python3 -m ziglang cc -target wasm32-freestanding -O2 -msimd128 -nostdlib -Wl,--no-entry -Wl,-s -o sea.wasm tools/sea.c)
   The module owns the memory. src/sea.js puts Float32Array views on it with ptr(). */
#include <wasm_simd128.h>
#define N 192
#define S (N*N)
#define X __attribute__((visibility("default")))
typedef v128_t V;
#define F(x) wasm_f32x4_const_splat(x)
#define add wasm_f32x4_add
#define sub wasm_f32x4_sub
#define mul wasm_f32x4_mul
#define dvd wasm_f32x4_div
#define lo wasm_f32x4_pmin
#define hi wasm_f32x4_pmax
#define gt wasm_f32x4_gt
#define lt wasm_f32x4_lt
#define and wasm_v128_and
#define sel(m,a,b) wasm_v128_bitselect(a,b,m)
#define root wasm_f32x4_sqrt
#define ld wasm_v128_load
#define st wasm_v128_store
#define splat wasm_f32x4_splat
#define any wasm_v128_any_true
#define inl static inline __attribute__((always_inline))
static float a16[9][S] __attribute__((aligned(16)));           /* h hu hv B foam foam0 sb sx sz */
static unsigned char lines[3][N];                               /* lineX lineZ wetRow */
static float par[64],binq[8];static int bink[8];
static float strip[6][(N+1)*4] __attribute__((aligned(16)));
X void*ptr(int i){return i<9?(void*)a16[i]:i<12?(void*)lines[i-9]:i==12?(void*)par:i==13?(void*)binq:(void*)bink;}
#define Gc 9.81f
#define DRY F(1e-4f)
/* half of the van Leer slope */
inl V half(V a,V b){V p=mul(a,b);return and(dvd(p,add(a,b)),gt(p,F(0)));}
inl V cap(V u){return lo(hi(u,F(-9)),F(9));}

/* Sweep four lines. s = floats between cells along the line. */
static __attribute__((noinline)) void sweep4(float*H,float*Q,float*R,const float*Z,const float*K,const float*W,int s,int from,float cf,int open,int sol){
 const V c=splat(cf),hc=splat(.5f*cf),g2=F(.5f*Gc),G=F(Gc),O=F(0),one=F(1),flip=open?O:F(-0.f);
 int k=from*s;V hm=F(-1),em=O,um=O,h0=ld(H+k),e0=add(ld(Z+k),h0),q0=ld(Q+k),r0=ld(R+k),w=gt(h0,DRY),r=dvd(one,h0);
 V u0=and(cap(mul(q0,r)),w),t0=and(mul(r0,r),w),c0=root(mul(G,h0)),cm=c0,hl=O,el=O,ul=O,tl=O,p0=O,p1=O,p2=O,qm=O,rm=O;int live=0;
 for(int i=from;i<=N;i++,k+=s){
  V hr,er,ur,tr,hR=O,eR=O,uR=O,tR=O,hp=F(-1),ep=O,up=O,tp=O,cp=O,src=O,qp=O,rp=O;
  if(i<N){
   if(i<N-1){hp=ld(H+k+s);ep=add(ld(Z+k+s),hp);qp=ld(Q+k+s);rp=ld(R+k+s);w=gt(hp,DRY);r=dvd(one,hp);up=and(cap(mul(qp,r)),w);tp=and(mul(rp,r),w);cp=and(root(mul(G,hp)),w);}
   if(!live&&!any(gt(hi(hi(hm,h0),hp),DRY))){hl=h0;el=e0;ul=tl=O;goto next;}
   V m=gt(lo(lo(hm,h0),hp),F(.01f));                             /* wet all round: second order */
   V a=and(half(sub(h0,hm),sub(hp,h0)),m),b=and(half(sub(e0,em),sub(ep,e0)),m),d=and(half(sub(u0,um),sub(up,u0)),m);
   hr=sub(h0,a);hR=add(h0,a);er=sub(e0,b);eR=add(e0,b);ur=sub(u0,d);uR=add(u0,d);tr=tR=t0;
   V dh=and(mul(hc,sub(mul(hR,uR),mul(hr,ur))),m),du=mul(c,add(mul(u0,d),mul(G,b)));
   dh=lo(lo(dh,hr),hR);hr=sub(hr,dh);hR=sub(hR,dh);er=sub(er,dh);eR=sub(eR,dh);ur=sub(ur,du);uR=sub(uR,du);
   src=and(mul(mul(g2,add(hr,hR)),sub(sub(eR,hR),sub(er,hr))),m);
  }else{hr=hl;er=el;ur=wasm_v128_xor(ul,flip);tr=tl;c0=cm;}
  if(i==from){hl=hr;el=er;ul=wasm_v128_xor(ur,flip);tl=tr;cm=c0;}
  V bm=hi(sub(el,hl),sub(er,hr)),a=hi(sub(el,bm),O),b=hi(sub(er,bm),O);
  V sl=lo(lo(sub(ul,cm),sub(ur,c0)),O),sr=hi(hi(add(ul,cm),add(ur,c0)),O),qa=mul(a,ul),qb=mul(b,ur),ss=mul(sl,sr);w=and(gt(hi(a,b),DRY),gt(sr,sl));r=and(dvd(one,sub(sr,sl)),w);
  /* sr>sl as well: rounding of B+h can lift a dry cell just over DRY, and then both speeds are 0 */
  V a2=mul(g2,mul(a,a)),b2=mul(g2,mul(b,b));
  V f0=mul(add(sub(mul(sr,qa),mul(sl,qb)),mul(ss,sub(b,a))),r);
  V f1=mul(add(sub(mul(sr,add(mul(qa,ul),a2)),mul(sl,add(mul(qb,ur),b2))),mul(ss,sub(qb,qa))),r),f2=mul(f0,sel(gt(f0,O),tl,tr));
  V Hl=mul(g2,mul(hl,hl)),Hr=mul(g2,mul(hr,hr)),fl=add(f1,sub(Hl,a2)),fr=add(f1,sub(Hr,b2));
  /* a bed step that shuts off more than half the water is a wall */
  V zl=sub(hl,add(a,a)),zr=sub(hr,add(b,b));
  fl=add(fl,and(mul(mul(hi(zl,O),cm),ul),gt(hl,F(.15f))));fr=sub(fr,and(mul(mul(hi(zr,O),c0),ur),gt(hr,F(.15f))));
  if(sol&&i>from&&i<N){V ka=ld(K+k-s),kb=ld(K+k),m=gt(ka,kb),o=sel(m,ka,kb),v=sel(m,ld(W+k-s),ld(W+k)),q=sub(one,o),z=lo(one,hi(O,mul(F(4),sub(o,F(.7f)))));
   f0=mul(f0,q);f2=mul(f2,q);
   fl=add(add(mul(fl,q),mul(o,Hl)),mul(mul(z,mul(hl,cm)),sub(ul,v)));fr=sub(add(mul(fr,q),mul(o,Hr)),mul(mul(z,mul(hr,c0)),sub(ur,v)));}
  if(i>from){V nh=sub(hm,mul(c,sub(f0,p0)));w=gt(nh,DRY);st(H+k-s,hi(nh,O));st(Q+k-s,and(sub(qm,mul(c,sub(fl,p1))),w));st(R+k-s,and(sub(rm,mul(c,sub(f2,p2))),w));}
  p0=f0;p1=sub(fr,src);p2=f2;live=any(wasm_f32x4_ne(f0,O));hl=hR;el=eR;ul=uR;tl=tR;
 next:
  hm=h0;em=e0;um=u0;cm=c0;qm=q0;rm=r0;h0=hp;e0=ep;u0=up;t0=tp;c0=cp;q0=qp;r0=rp;
 }}
#define A(i) (a16[i])
static int four(const unsigned char*p){return *(const int*)p;}
X void sweepZ(int from,float c){for(int i=0;i<N;i+=4)sweep4(A(0)+i,A(2)+i,A(1)+i,A(3)+i,A(6)+i,A(8)+i,N,from,c,0,four(lines[1]+i));}
/* 4 rows of 192 <-> 192 groups of 4 */
inl void turn(const float*a,int sa,float*b,int sb){V p=ld(a),q=ld(a+sa),r=ld(a+2*sa),s=ld(a+3*sa),
 x=wasm_i32x4_shuffle(p,q,0,4,1,5),y=wasm_i32x4_shuffle(p,q,2,6,3,7),z=wasm_i32x4_shuffle(r,s,0,4,1,5),w=wasm_i32x4_shuffle(r,s,2,6,3,7);
 st(b,wasm_i64x2_shuffle(x,z,0,2));st(b+sb,wasm_i64x2_shuffle(x,z,1,3));st(b+2*sb,wasm_i64x2_shuffle(y,w,0,2));st(b+3*sb,wasm_i64x2_shuffle(y,w,1,3));}
static const unsigned char use[6]={0,1,2,3,6,7};
X void sweepX(float c,int open){for(int j=0;j<N;j+=4){if(!four(lines[2]+j))continue;int sol=four(lines[0]+j);
  for(int q=0;q<(sol?6:4);q++)for(int i=0;i<N;i+=4)turn(A(use[q])+j*N+i,N,strip[q]+i*4,4);
  sweep4(strip[0],strip[1],strip[2],strip[3],strip[4],strip[5],4,0,c,open,sol);
  for(int q=0;q<3;q++)for(int i=0;i<N;i+=4)turn(strip[q]+i*4,4,A(q)+j*N+i,N);}}

/* bed friction; marks wet rows and returns the first */
X int friction(float dt){int low=N;for(int j=0;j<N;j++){V wet=F(0);float*H=A(0)+j*N,*U=A(1)+j*N,*W=A(2)+j*N;
  for(int i=0;i<N;i+=4){V d=ld(H+i),w=gt(d,F(0));wet=wasm_v128_or(wet,w);w=and(w,wasm_f32x4_le(d,F(1.6f)));if(!any(w))continue;
   V a=ld(U+i),b=ld(W+i),q=root(add(mul(a,a),mul(b,b))),k=add(F(.006f),dvd(F(.0004f),add(d,F(.01f)))),
     f=dvd(F(1),add(F(1),and(dvd(mul(mul(splat(dt),k),q),add(mul(d,d),F(1e-6f))),w)));st(U+i,mul(a,f));st(W+i,mul(b,f));}
  int y=any(wet);lines[2][j]=y;if(y&&low==N)low=j;}return low;}

/* one row pulled toward the swell. par holds, per wave: cos, sin, speed, x share of the flow, cos and sin of the turn per cell */
X void feedRow(int j,float r,float level,int nw){V c[8],s[8];
 for(int m=0;m<nw;m++){float*p=par+m*6,a[4],b[4],x=p[0],y=p[1];for(int i=0;i<4;i++){a[i]=x;b[i]=y;float t=x*p[4]-y*p[5];y=y*p[4]+x*p[5];x=t;}c[m]=ld(a);s[m]=ld(b);
  float cc=p[4],q=p[5];for(int i=0;i<2;i++){float t=cc*cc-q*q;q=2*cc*q;cc=t;}p[4]=cc;p[5]=q;}
 float*H=A(0)+j*N,*U=A(1)+j*N,*W=A(2)+j*N,*B=A(3)+j*N;V R=splat(r);
 for(int i=0;i<N;i+=4){V e=splat(level),u=F(0),v=F(0);
  for(int m=0;m<nw;m++){float*p=par+m*6;V C=c[m],D=s[m],x=splat(p[4]),y=splat(p[5]);e=add(e,C);v=sub(v,mul(C,splat(p[2])));u=sub(u,mul(C,splat(p[3])));c[m]=sub(mul(C,x),mul(D,y));s[m]=add(mul(D,x),mul(C,y));}
  V h=ld(H+i),a=ld(U+i),b=ld(W+i);st(H+i,add(h,mul(R,sub(hi(sub(e,ld(B+i)),F(0)),h))));st(U+i,add(a,mul(R,sub(u,a))));st(W+i,add(b,mul(R,sub(v,b))));}}

/* foam: ride the flow, fade, and form where a wave front closes too fast. Every second row, starting at j0. */
X void foamRows(int j0,float dt,float fade,float thin){V c=splat(dt*2),fd=splat(fade),fs=splat(thin),one=F(1),O=F(0);
 for(int j=j0;j<N-1;j+=2){float*fo=A(4)+j*N,*f0=A(5);
  for(int i=0;i<N;i+=4){int k=j*N+i;V d=ld(A(0)+k),old=ld(f0+k),dry=lt(d,F(.004f)),U=ld(A(1)+k),W=ld(A(2)+k),r=dvd(one,d),u=mul(U,r),v=mul(W,r),f=old;
   V go=wasm_v128_andnot(wasm_v128_or(gt(add(mul(u,u),mul(v,v)),F(.0025f)),gt(old,F(.004f))),dry);
   if(any(go)){V x=sub(wasm_f32x4_make(i,i+1,i+2,i+3),mul(u,c)),y=sub(splat(j),mul(v,c)),top=F(N-1.01f);x=and(lo(hi(x,O),top),go);y=and(lo(hi(y,O),top),go);
    V a=wasm_i32x4_trunc_sat_f32x4(x),b=wasm_i32x4_trunc_sat_f32x4(y),s=sub(x,wasm_f32x4_convert_i32x4(a)),t=sub(y,wasm_f32x4_convert_i32x4(b)),q=wasm_i32x4_add(a,wasm_i32x4_mul(b,wasm_i32x4_const_splat(N)));
    float*p0=f0+wasm_i32x4_extract_lane(q,0),*p1=f0+wasm_i32x4_extract_lane(q,1),*p2=f0+wasm_i32x4_extract_lane(q,2),*p3=f0+wasm_i32x4_extract_lane(q,3);
#define PAIR(o,L,R) {V m=wasm_v128_load64_lane(p1+o,wasm_v128_load64_zero(p0+o),1),n=wasm_v128_load64_lane(p3+o,wasm_v128_load64_zero(p2+o),1);L=wasm_i32x4_shuffle(m,n,0,2,4,6);R=wasm_i32x4_shuffle(m,n,1,3,5,7);}
    V A0,A1,B0,B1;PAIR(0,A0,A1)PAIR(N,B0,B1)A0=add(A0,mul(s,sub(A1,A0)));B0=add(B0,mul(s,sub(B1,B0)));f=sel(go,add(A0,mul(t,sub(B0,A0))),old);}
   f=mul(f,sel(lt(d,F(.06f)),fs,fd));
   V e=ld(A(0)+k+1),w=ld(A(0)+k-1),o=ld(A(0)+k+N),p=ld(A(0)+k-N),ok=and(gt(d,F(.03f)),gt(lo(lo(e,w),lo(o,p)),F(.02f)));
   if(any(ok)){V cl=sub(add(dvd(ld(A(1)+k-1),w),dvd(ld(A(2)+k-N),p)),add(dvd(ld(A(1)+k+1),e),dvd(ld(A(2)+k+N),o))),z=sub(dvd(cl,mul(F(.3f),root(mul(F(Gc),r)))),one);
    ok=and(ok,gt(z,O));
    if(any(ok)){f=add(f,and(mul(mul(splat(dt*5),lo(z,F(1.5f))),lo(one,mul(d,F(4)))),ok));
     V size=and(mul(cl,root(mul(d,F(1/Gc)))),and(ok,and(gt(d,F(.25f)),gt(z,F(.35f)))));if(any(gt(size,F(.22f)))){float zz[4];st(zz,size);int b=i/24;for(int q=0;q<4;q++)if(zz[q]>binq[b]&&zz[q]>.22f&&i+q>0&&i+q<N-1){binq[b]=zz[q];bink[b]=k+q;}}}}
   f=dvd(f,add(one,mul(splat(dt*.3f),f)));f=sel(dry,mul(ld(fo+i),fs),lo(f,one));st(fo+i,and(f,wasm_f32x4_ge(f,F(.002f))));}
  fo[0]=fo[1];fo[N-1]=fo[N-2];}}
