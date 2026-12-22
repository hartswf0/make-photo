/* SEA. Owner: Sea worker. One sea that boats, people, sand, foam and sound all read.

   Near shore (x -48..48, z -30..66) a shallow-water solver on 192 x 192 cells of 0.5 m is the only authority.
     - finite volumes, a sweep in z every tick and one in x every other tick with twice the step (Strang
       splitting: z, x x, z). Foam, friction and side strips run on the ticks in between, so the load is even
     - van Leer limited slopes plus a half-step predictor (MUSCL-Hancock), HLL flux, hydrostatic reconstruction
       (Audusse et al. 2004), so still water over any bed stays still, depth never goes negative and cells wet and dry
   Offshore the swell is a sum of waves with omega^2 = g k tanh(k d), evaluated directly. Rows z 56..66 of the solver are
   pulled to that sum, and sample() crosses from one to the other over the same rows.
   The swell is a pure function of time, so sets and lulls can be predicted: see nextLull(). */
(()=>{
const {sqrt,min,max,abs,cos,sin,exp,hypot,tanh,sinh,floor,ceil}=Math; // local names: looking Math up as a global is slow in the Node test sandbox
const N=192,S=N*N,dx=.5,X0=-48,Z0=-30,G=D.G,DRY=1e-4,DT=D.DT;
/* The hot loops also exist as WebAssembly SIMD (tools/sea.c, embedded by sea-wasm.js). The arrays then live in its memory and
   everything else here is unchanged. Without WebAssembly SIMD, or with ?sea=js in the address, the JS loops below do the work. */
const wasm=(()=>{if(!D.seaWasm||D.q.get('sea')==='js'||typeof WebAssembly==='undefined')return null;
 try{const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',t=D.seaWasm.replace(/=+$/,''),b=new Uint8Array(t.length*3>>2);let v=0,q=0,o=0;
  for(const c of t){v=v<<6|A.indexOf(c);q+=6;if(q>=8){q-=8;b[o++]=v>>q&255}}                 // atob is missing in the Node sandbox
  return new WebAssembly.Instance(new WebAssembly.Module(b)).exports}catch(e){return null}})();
const floats=(i,n=S)=>wasm?new Float32Array(wasm.memory.buffer,wasm.ptr(i),n):new Float32Array(n),bytes=i=>wasm?new Uint8Array(wasm.memory.buffer,wasm.ptr(i),N):new Uint8Array(N);
const h=floats(0),hu=floats(1),hv=floats(2),B=floats(3),foam=floats(4);
const foam0=floats(5);                                                // foam as it was when the current foam pass began
const sb=floats(6),sx=floats(7),sz=floats(8); // solids: blocked share of the water column, wall velocity
const P=new Float32Array(S),Pm=new Float32Array(S),Pon=new Uint8Array(S);   // downward load on the surface (Pa), its slow mean, active flag
const lineX=bytes(9),lineZ=bytes(10),wetRow=bytes(11); // which rows and columns hold a solid, which rows hold water
const par=floats(12,64),binq=floats(13,8),bink=wasm?new Int32Array(wasm.memory.buffer,wasm.ptr(14),8):null;
let Pact=[],covered=[],loWet=0,T=0,n=0,primed=false,level=-.6,tide=-.6,surfNow=1,snap=null;

/* ---------------------------------------------------------------- offshore swell
   Five waves close in frequency beat together. Their envelope repeats every 114 s and holds one big set, two normal sets
   and lulls between them. Two shorter, weaker waves at an angle keep crests from being ruler straight. */
const DW=2*Math.PI/114,W0=2*Math.PI/6.4,LEAD=-31;                  // LEAD places the first lull and the first big set after the start
const waves=[[0,.3,.035],[3,.1,.02],[-3,.1,.05],[1,.065,.01],[-1,.065,.06]].map(([m,a,ang])=>({om:W0+m*DW,a,ang,ph:m*DW*LEAD,main:true}))
 .concat([{om:2*Math.PI/4.7,a:.035,ang:-.2,ph:1,main:false},{om:2*Math.PI/4.1,a:.03,ang:.24,ph:4,main:false}]);
const NW=waves.length,ZT=40,NT=220;                                // tables over z = 40..259 in 1 m steps
for(const w of waves){w.F=new Float64Array(NT+1);w.A=new Float64Array(NT+1);w.C=new Float64Array(NT+1);w.K=new Float64Array(NT+1)}
const meanBed=new Float64Array(NT+1);let tabLevel=1e9,bedKnown=false,delay=8;
const waveNumber=(om,d)=>{const a=om*om/G;let k=a/sqrt(tanh(a*d));for(let i=0;i<5;i++){const t=tanh(k*d),f=G*k*t-om*om;k-=f/(G*(t+k*d*(1-t*t)))}return k};
/* Phase, height gain (energy flux constant), wave speed and wavenumber as functions of z, for the present tide. */
function tables(){
 if(!bedKnown){for(let i=0;i<=NT;i++){let b=0;for(let x=-40;x<=40;x+=10)b+=D.beachProfile(x,ZT+i)/9;meanBed[i]=b}bedKnown=true}
 for(const w of waves){const k9=waveNumber(w.om,9+level);w.kx=k9*sin(w.ang);const cg=(k,d)=>{const q=2*k*d;return .5*w.om/k*(1+q/sinh(q))},ref=cg(waveNumber(w.om,4),4);
  for(let i=0;i<=NT;i++){const d=max(.8,level-meanBed[i]),k=waveNumber(w.om,d);w.K[i]=sqrt(max(1e-6,k*k-w.kx*w.kx));w.C[i]=w.om/k;w.A[i]=w.a*sqrt(ref/cg(k,d))}
  w.F[26]=0;for(let i=27;i<=NT;i++)w.F[i]=w.F[i-1]+.5*(w.K[i]+w.K[i-1]);for(let i=25;i>=0;i--)w.F[i]=w.F[i+1]-.5*(w.K[i]+w.K[i+1])} // phase is anchored at z=66
 delay=0;for(let z=61;z>-16;z-=.5){const d=level-D.beachProfile(0,z);if(d<1.1)break;delay+=.5/sqrt(G*d)}  // travel time from the feed band to the surf line
 tabLevel=level}
const O={e:0,u:0,w:0,dx:0,dz:0};
function offshore(x,z){let e=0,u=0,v=0,ex=0,ez=0;let q=z-ZT;q=q<0?0:q>NT-.001?NT-.001:q;const i=q|0,f=q-i,far=z-ZT-q;
 for(let m=0;m<NW;m++){const w=waves[m],k=w.K[i]+(w.K[i+1]-w.K[i])*f,p=w.om*T+w.ph+w.kx*x+w.F[i]+(w.F[i+1]-w.F[i])*f+far*k,a=surfNow*(w.A[i]+(w.A[i+1]-w.A[i])*f),c=a*cos(p),s=a*sin(p),C=w.C[i];
  e+=c;v-=c*C;u-=c*C*C*w.kx/w.om;ex-=s*w.kx;ez-=s*k}
 const d=level-(meanBed[i]+(meanBed[i+1]-meanBed[i])*f)+.5*e;O.e=e;O.u=u/d;O.w=v/d;O.dx=ex;O.dz=ez}

/* Short chop, too short for a 0.5 m shallow-water grid. sample() adds it, so hulls feel it; sea-view should add the same. */
const chop=[[4.9,.022,.5],[3.3,.014,-.7]].map(([L,a,ang],i)=>{const k=2*Math.PI/L;return{kx:k*sin(ang),kz:k*cos(ang),om:sqrt(G*k),a,ph:i*2}});

/* Height (crest to trough) of the main swell at the surf line, `s` seconds from now. */
function heightIn(s){const t=T+s-delay;let c=0,q=0;for(let m=0;m<5;m++){const w=waves[m],p=(w.om-W0)*t+w.ph+w.F[21];c+=w.A[21]*cos(p-waves[0].F[21]);q+=w.A[21]*sin(p-waves[0].F[21])}return 2*surfNow*hypot(c,q)}

/* ---------------------------------------------------------------- the solver */
/* Half of the van Leer slope. It never exceeds the smaller difference, which is what keeps h >= 0 at faces. */
const half=(a,b)=>a*b>0?a*b/(a+b):0;
/* How far a solid acts as a wall. Water runs freely over a low sill; only a column shut off by more than 0.7 reflects. */
const wall=o=>o>.7?min(1,(o-.7)*4):0;
/* Sweep `lines` lines of N-from cells. s = step along a line, ls = step between lines, Q = momentum along the line, R = across. */
function sweep(Q,R,W,s,ls,from,c,open,flag,rows){
 const H=h,Z=B,K=sb,g2=.5*G,cg=c*G,hc=.5*c;
 for(let l=0;l<N;l++){
  if(rows&&!rows[l])continue;
  const sol=flag[l]===1;let k=l*ls+from*s;
  let hm=-1,em=0,um=0,h0=H[k],e0=Z[k]+h0,u0=0,t0=0;
  if(h0>DRY){const r=1/h0;u0=Q[k]*r;t0=R[k]*r;if(u0>9)u0=9;else if(u0<-9)u0=-9}
  let c0=sqrt(G*h0),cm=c0;                                          // wave speeds of this cell and the one before
  let hl=0,el=0,ul=0,tl=0;                                         // state just left of the face about to be solved
  let p0=0,p1=0,p2=0,live=false;                                   // flux already found at the left face of the cell before
  for(let i=from;i<=N;i++,k+=s){
   let hr=0,er=0,ur=0,tr=0,hR=0,eR=0,uR=0,tR=0,hp=-1,ep=0,up=0,tp=0,src=0,cp=0;
   if(i<N){
    if(i<N-1){const q=k+s;hp=H[q];ep=Z[q]+hp;if(hp>DRY){const r=1/hp;up=Q[q]*r;tp=R[q]*r;cp=sqrt(G*hp);if(up>9)up=9;else if(up<-9)up=-9}}
    if(h0<=DRY&&hp<=DRY&&hm<=DRY&&!live){hm=h0;em=e0;um=u0;cm=c0;h0=hp;e0=ep;u0=up;t0=tp;c0=cp;hl=hm;el=em;ul=tl=0;continue}
    if(hm>.01&&hp>.01&&h0>.01){                                    // wet all round: second order
     const a=half(h0-hm,hp-h0),b=half(e0-em,ep-e0),d=half(u0-um,up-u0);   // the velocity along the face is simply taken from upwind
     hr=h0-a;hR=h0+a;er=e0-b;eR=e0+b;ur=u0-d;uR=u0+d;tr=tR=t0;
     const dh=hc*(hR*uR-hr*ur),du=c*(u0*d+G*b);          // half a step forward inside the cell
     let d1=dh;if(d1>hr)d1=hr;if(d1>hR)d1=hR;hr-=d1;hR-=d1;er-=d1;eR-=d1;ur-=du;uR-=du;
     src=g2*(hr+hR)*((eR-hR)-(er-hr));
    }else{hr=hR=h0;er=eR=e0;ur=uR=u0;tr=tR=t0}
   }else{hr=hl;er=el;ur=open?ul:-ul;tr=tl;c0=cm}                         // beyond the last cell
   if(i===from){hl=hr;el=er;ul=open?ur:-ur;tl=tr;cm=c0}                  // before the first cell
   /* flux through the face between the cell before and this one */
   let f0=0,f1=0,f2=0;const bl=el-hl,br=er-hr,bm=bl>br?bl:br;let a=el-bm,b=er-bm;if(a<0)a=0;if(b<0)b=0;
   if(a>DRY||b>DRY){
    const x1=ul-cm,x2=ur-c0,y1=ul+cm,y2=ur+c0;let sl=x1<x2?x1:x2,sr=y1>y2?y1:y2;if(sl>0)sl=0;if(sr<0)sr=0;
    const qa=a*ul,qb=b*ur,r=1/(sr-sl);
    f0=(sr*qa-sl*qb+sl*sr*(b-a))*r;f1=(sr*(qa*ul+g2*a*a)-sl*(qb*ur+g2*b*b)+sl*sr*(qb-qa))*r;f2=f0>0?f0*tl:f0*tr}
   let fl=f1+g2*(hl*hl-a*a),fr=f1+g2*(hr*hr-b*b);
   /* A bed step that shuts off more than half the water is a wall. Without this reflection the last wet cell swings undamped and slowly blows up. */
   if(a<.5*hl&&hl>.15)fl+=(hl-2*a)*cm*ul;if(b<.5*hr&&hr>.15)fr-=(hr-2*b)*c0*ur;
   if(sol&&i>from&&i<N){const ka=K[k-s],kb=K[k];if(ka>0||kb>0){    // part of this face is a wall, which may be moving
    const o=ka>kb?ka:kb,v=ka>kb?W[k-s]:W[k],q=1-o,w=wall(o);f0*=q;f2*=q;
    fl=fl*q+o*g2*hl*hl+w*hl*cm*(ul-v);fr=fr*q+o*g2*hr*hr-w*hr*c0*(ur-v)}}
   if(i>from){const q=k-s,nh=H[q]-c*(f0-p0);if(nh>DRY){H[q]=nh;Q[q]-=c*(fl-p1);R[q]-=c*(f2-p2)}else{H[q]=nh>0?nh:0;Q[q]=0;R[q]=0}}
   p0=f0;p1=fr-src;p2=f2;live=f0!==0;
   hm=h0;em=e0;um=u0;cm=c0;h0=hp;e0=ep;u0=up;t0=tp;c0=cp;hl=hR;el=eR;ul=uR;tl=tR}
 }}

/* Bed friction, a speed limit in thin water, and note which rows are wet. */
function friction(dt){if(wasm){loWet=wasm.friction(dt);return}
 loWet=N;for(let j=0;j<N;j++){let any=0;const e=(j+1)*N;for(let k=j*N;k<e;k++){const d=h[k];if(d<=0)continue;any=1;if(d>1.6)continue;
   const a=hu[k],b=hv[k],q=a*a+b*b;if(q<1e-12)continue;const f=1/(1+dt*(.006+.0004/(d+.01))*sqrt(q)/(d*d+1e-6));hu[k]=a*f;hv[k]=b*f}
  wetRow[j]=any;if(any&&loWet===N)loWet=j}}

/* Rows z 56..66 are pulled toward the offshore swell and the tide level. Water enters and leaves the solver here. */
const J0=172,pull=new Float64Array(N);for(let j=J0;j<N;j++){const r=(j+.5-J0)/(N-J0);pull[j]=30*r*r*r}
const re=new Float64Array(N),ru=new Float64Array(N),rv=new Float64Array(N);
function feed(dt){
 if(wasm){for(let j=J0;j<N;j++){const q=Z0+(j+.5)*dx-ZT,i=q|0,f=q-i;
   for(let m=0,o=0;m<NW;m++,o+=6){const w=waves[m],p=w.om*T+w.ph+w.kx*(X0+.5*dx)+w.F[i]+(w.F[i+1]-w.F[i])*f,a=surfNow*(w.A[i]+(w.A[i+1]-w.A[i])*f),C=w.C[i];
    par[o]=a*cos(p);par[o+1]=a*sin(p);par[o+2]=C;par[o+3]=C*C*w.kx/w.om;par[o+4]=cos(w.kx*dx);par[o+5]=sin(w.kx*dx)}
   wasm.feedRow(j,1-exp(-dt*pull[j]),level,NW)}return}
 for(let j=J0;j<N;j++){re.fill(0);ru.fill(0);rv.fill(0);const q=Z0+(j+.5)*dx-ZT,i=q|0,f=q-i;
  for(let m=0;m<NW;m++){const w=waves[m],p=w.om*T+w.ph+w.kx*(X0+.5*dx)+w.F[i]+(w.F[i+1]-w.F[i])*f,a=surfNow*(w.A[i]+(w.A[i+1]-w.A[i])*f),C=w.C[i],cx=cos(w.kx*dx),sn=sin(w.kx*dx),kx=C*C*w.kx/w.om;
   let c=a*cos(p),s=a*sin(p);for(let x=0;x<N;x++){re[x]+=c;rv[x]-=c*C;ru[x]-=c*kx;const t=c*cx-s*sn;s=s*cx+c*sn;c=t}} // turn the phase along x instead of calling cos per cell
  const r=1-exp(-dt*pull[j]);for(let x=0,k=j*N;x<N;x++,k++){const t=level+re[x]-B[k];h[k]+=r*((t>0?t:0)-h[k]);hu[k]+=r*(ru[x]-hu[k]);hv[k]+=r*(rv[x]-hv[k])}}}
/* Side strips: the along-shore flow is calmed over 4 m so no current builds up through the open sides. */
function sides(dt){const r=dt*.6;for(let j=loWet;j<N;j++)for(let i=0;i<8;i++){const f=1-r*(1-i/8);hu[j*N+i]*=f;hu[j*N+N-1-i]*=f}}

/* ---------------------------------------------------------------- loads on the surface
   hull code finds buoyancy from the undisturbed surface, so a resting weight must not dent the water (it would count twice
   and the hull would sink). Only the changing part of a load acts: a drop, a slap, or a hull moving onto new water. */
function loads(dt){if(!Pact.length)return;const keep=[],r=dt/.8,c=.5*dt/(D.RHO*dx)*.5;
 for(const k of Pact){const p=P[k],m=Pm[k],d=p-m;Pm[k]=m+d*r;P[k]=0;if(p<1&&Pm[k]<4){Pm[k]=0;Pon[k]=0;continue}keep.push(k);
  const i=k%N;if(i<1||i>N-2||k<N||k>=S-N)continue;const q=c*D.clamp(d,-15000,15000);
  hu[k-1]-=q*h[k-1];hu[k+1]+=q*h[k+1];hv[k-N]-=q*h[k-N];hv[k+N]+=q*h[k+N]}
 Pact=keep}

/* ---------------------------------------------------------------- solids */
function raster(f){const c=cos(f.yaw||0),s=sin(f.yaw||0),hx=max(f.hx,.3),hz=max(f.hz,.3),R=hypot(hx,hz)+.5,L=[];
 const i0=max(0,floor((f.x-R-X0)/dx)),i1=min(N-1,ceil((f.x+R-X0)/dx)),j0=max(0,floor((f.z-R-Z0)/dx)),j1=min(N-1,ceil((f.z+R-Z0)/dx));
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=X0+(i+.5)*dx-f.x,b=Z0+(j+.5)*dx-f.z,lx=abs(a*c-b*s)-hx,lz=abs(a*s+b*c)-hz,d=lx>0&&lz>0?hypot(lx,lz):max(lx,lz);
  const w=1-max(0,d)/.4;if(w>0)L.push(j*N+i,w)}
 return L}
function solids(){for(const k of covered){sb[k]=sx[k]=sz[k]=0;lineX[k/N|0]=0;lineZ[k%N]=0}covered.length=0;
 for(const f of sea.sol.values()){if(f.seen<D.tick-1)f.vx=f.vz=0;const L=f.cells;
  for(let q=0;q<L.length;q+=2){const k=L[q],d=h[k];if(d<.002)continue;const b=B[k],lo=f.bottom>b?f.bottom:b,hi=f.top<b+d?f.top:b+d,o=.97*L[q+1]*max(0,hi-lo)/d;if(o<=.01)continue;
   if(!sb[k])covered.push(k);if(o>sb[k]){sb[k]=o;sx[k]=f.vx;sz[k]=f.vz}lineX[k/N|0]=1;lineZ[k%N]=1;
   const r=.4*wall(o);hu[k]+=r*(d*f.vx-hu[k]);hv[k]+=r*(d*f.vz-hv[k])}}}

/* ---------------------------------------------------------------- foam and breaking
   Half of the rows on every other tick, so each row is renewed 15 times a second. Foam rides the flow (traced back along it), fades, and is made where the front of a wave
   closes faster than about a third of the local wave speed allows (after Kennedy et al. 2000). */
const bins=Array.from({length:8},()=>({q:0,k:0,wait:0}));
function foamPass(dt){const ph=n>>1&1;if(!ph){foam0.set(foam);for(const b of bins){b.wait-=4*dt;if(b.q>0&&b.wait<=0&&!quiet){const k=b.k,i=k%N,j=k/N|0;b.wait=3;D.events.emit('breaker',{pos:{x:X0+(i+.5)*dx,y:B[k]+h[k],z:Z0+(j+.5)*dx},size:b.q})}b.q=0}}
 const st=4*dt,fd=exp(-st/7),fs=exp(-st/2.5),c=st/dx;
 if(wasm){const j=max(1,loWet-1);binq.fill(0);wasm.foamRows((j&1)===ph?j:j+1,st,fd,fs);for(let q=0;q<8;q++)if(binq[q]>bins[q].q){bins[q].q=binq[q];bins[q].k=bink[q]}return}
 for(let j=max(1,loWet-1);j<N-1;j++){if((j&1)!==ph)continue;
  for(let i=1,k=j*N+1;i<N-1;i++,k++){const d=h[k];if(d<.004){foam[k]*=fs;continue}
   const r=1/d,u=hu[k]*r,v=hv[k]*r;let F;
   if(u*u+v*v>.0025||foam0[k]>.004){let x=i-u*c,y=j-v*c;x=x<0?0:x>N-1.01?N-1.01:x;y=y<0?0:y>N-1.01?N-1.01:y;const a=x|0,b=y|0,s=x-a,t=y-b,q=b*N+a;
    F=((foam0[q]*(1-s)+foam0[q+1]*s)*(1-t)+(foam0[q+N]*(1-s)+foam0[q+N+1]*s)*t)*(d<.06?fs:fd)}else F=foam0[k]*fd;
   if(d>.03){const e=h[k+1],w=h[k-1],o=h[k+N],p=h[k-N];
    if(e>.02&&w>.02&&o>.02&&p>.02){const cl=(hu[k-1]/w-hu[k+1]/e+hv[k-N]/p-hv[k+N]/o),lim=.3*sqrt(G*r);        // cl/(2dx) is minus the divergence, and 2dx = 1 m
     if(cl>lim){const x=cl/lim-1;F+=st*5*(x>1.5?1.5:x)*(d<.25?d*4:1);if(d>.25&&x>.35){const b=bins[(i/24)|0],z=cl*sqrt(d/G);if(z>b.q&&z>.22){b.q=z;b.k=k}}}}}
   F/=1+st*.3*F;                                                   // thick foam thins quickly, the last lace lingers
   foam[k]=F>1?1:F<.002?0:F}
  foam[j*N]=foam[j*N+1];foam[j*N+N-1]=foam[j*N+N-2]}}
let quiet=false;

/* ---------------------------------------------------------------- bed */
let bedRow=0,bedVer=-1,bedLeft=0;
function bedRows(a,b){const f=D.ground&&D.ground.field,o={};
 for(let j=a;j<b;j++)for(let i=0,k=j*N;i<N;i++,k++)if(f&&f.y){const q=2*j*f.N+2*i,y=f.y;B[k]=.25*(y[q]+y[q+1]+y[q+f.N]+y[q+f.N+1])}else B[k]=D.ground?D.ground.sample(X0+(i+.5)*dx,Z0+(j+.5)*dx,o).y:D.beachProfile(X0+(i+.5)*dx,Z0+(j+.5)*dx)}
/* Digging moves the bed and leaves the depth of water alone, so no water is made or lost: a new hole dips, then fills. */
function bedRefresh(){const f=D.ground&&D.ground.field;if(!f||!f.y)return;if(f.version===undefined)bedLeft=N;else if(f.version!==bedVer){bedVer=f.version;bedLeft=N}
 if(bedLeft<=0)return;const e=min(N,bedRow+6);bedRows(bedRow,e);bedLeft-=e-bedRow;bedRow=e%N}

/* ---------------------------------------------------------------- one tick */
/* lite: z and x take turns, each at twice the step. About half the cost; the water then moves at 30 Hz. */
function solve(dt,lite){const c=dt/dx,shut=sea.closed,odd=n&1;
 if(!lite||!odd){const from=max(0,loWet-3),q=lite?2*c:c;if(wasm)wasm.sweepZ(from,q);else sweep(hv,hu,sz,N,1,from,q,false,lineZ,null)}
 if(odd){for(let j=max(0,loWet-2);j<loWet;j++)wetRow[j]=1;        // the front may have climbed since the rows were last marked
  if(wasm)wasm.sweepX(2*c,shut?0:1);else sweep(hu,hv,sx,1,N,0,2*c,!shut,lineX,wetRow)}
 else{friction(2*dt);if(!shut)sides(2*dt)}
 if(!shut)feed(dt)}
function tick(dt){T+=dt;
 if(level!==tide){const m=.03*dt;level+=D.clamp(tide-level,-m,m)}   // the tide never moves faster than 3 cm/s
 surfNow+=(sea.surf-surfNow)*(1-exp(-dt/5));if(abs(level-tabLevel)>.002)tables();
 bedRefresh();loads(dt);if(sea.sol.size||covered.length)solids();solve(dt,sea.lite);if(!(n&1))foamPass(dt);n++}

/* Fill the sea and let waves arrive before the first frame. Nine seconds of swell at a coarse step, kept for the next reset. */
function prime(lv=level){primed=true;const time=T;if(lv!==level)level=tide=lv; // a tide already asked for still comes in
 surfNow=sea.surf;hu.fill(0);hv.fill(0);foam.fill(0);P.fill(0);Pm.fill(0);Pon.fill(0);Pact=[];covered.length=0;sb.fill(0);sx.fill(0);sz.fill(0);lineX.fill(0);lineZ.fill(0);
 bedRow=0;bedLeft=0;const gf=D.ground&&D.ground.field;bedVer=gf&&gf.version!==undefined?gf.version:-1;bedRows(0,N);tables();for(const b of bins)b.q=b.wait=0;
 if(snap&&snap.level===level&&snap.surf===surfNow&&snap.time===time&&snap.closed===sea.closed&&snap.B.every((b,k)=>b===B[k])){h.set(snap.h);hu.set(snap.hu);hv.set(snap.hv);foam.set(snap.foam);n=0;friction(0);return}
 const q=1/48,m=sea.closed?0:432;T=time-m*q;n=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;h[k]=max(0,level-B[k]);if(!sea.closed&&h[k]>0){const z=Z0+(j+.5)*dx;offshore(X0+(i+.5)*dx,z);const w=D.sm(26,50,z),e=O.e*w;h[k]=max(0,h[k]+e);hu[k]=h[k]*O.u*w;hv[k]=h[k]*O.w*w}}
 loWet=0;friction(0);quiet=true;for(let i=0;i<m;i++){T+=q;solve(q,true);if(!(n&1))foamPass(q);n++}quiet=false;T=time;n=0;
 snap={level,surf:surfNow,time,closed:sea.closed,B:B.slice(),h:h.slice(),hu:hu.slice(),hv:hv.slice(),foam:foam.slice()}}

/* ---------------------------------------------------------------- reading the sea */
function bedAt(x,z){const f=D.ground&&D.ground.field;
 if(x<X0+.25||x>47.75||z<Z0+.25||z>65.75)return D.beachProfile(x,z);
 if(f&&f.y){const a=(x-X0)*4-.5,b=(z-Z0)*4-.5,i=a|0,j=b|0,s=a-i,t=b-j,M=f.N,k=j*M+i,y=f.y;return(y[k]*(1-s)+y[k+1]*s)*(1-t)+(y[k+M]*(1-s)+y[k+M+1]*s)*t}
 const a=(x-X0)*2-.5,b=(z-Z0)*2-.5,i=a|0,j=b|0,s=a-i,t=b-j,k=j*N+i;return(B[k]*(1-s)+B[k+1]*s)*(1-t)+(B[k+N]*(1-s)+B[k+N+1]*s)*t}
function sample(x,z,o={}){if(!primed)prime();
 let e=0,u=0,w=0,ex=0,ez=0,fo=0,wet=true;const bed=bedAt(x,z);
 if(z<65){                                                        // beyond the sides the edge column is carried on outward
  let a=(x-X0)*2-.5,b=(z-Z0)*2-.5;a=a<0?0:a>N-1.001?N-1.001:a;b=b<0?0:b>N-1.001?N-1.001:b;
  const i=a|0,j=b|0,s=a-i,t=b-j,k=j*N+i,k1=k+1,k2=k+N,k3=k2+1,h0=h[k],h1=h[k1],h2=h[k2],h3=h[k3],w0=(1-s)*(1-t),w1=s*(1-t),w2=(1-s)*t,w3=s*t,e0=B[k]+h0,e1=B[k1]+h1,e2=B[k2]+h2,e3=B[k3]+h3;
  if(h0>.05&&h1>.05&&h2>.05&&h3>.05){e=e0*w0+e1*w1+e2*w2+e3*w3;
   u=w0*hu[k]/h0+w1*hu[k1]/h1+w2*hu[k2]/h2+w3*hu[k3]/h3;w=w0*hv[k]/h0+w1*hv[k1]/h1+w2*hv[k2]/h2+w3*hv[k3]/h3;
   if(i>0&&j>0&&i<N-2&&j<N-2&&h[k-1]>.05&&h[k2-1]>.05&&h[k-N]>.05&&h[k1-N]>.05){ // central slopes at the four cells, blended: no creases
    const E=q=>B[q]+h[q],l0=E(k-1),l2=E(k2-1),r1=E(k1+1),r3=E(k3+1),d0=E(k-N),d1=E(k1-N),q2=E(k2+N),q3=E(k3+N);
    ex=(e1-l0)*w0+(r1-e0)*w1+(e3-l2)*w2+(r3-e2)*w3;ez=(e2-d0)*w0+(e3-d1)*w1+(q2-e0)*w2+(q3-e1)*w3}
   else{ex=2*((e1-e0)*(1-t)+(e3-e2)*t);ez=2*((e2-e0)*(1-s)+(e3-e1)*s)}
  }else{                                                           // at the edge of the water only wet cells have a say
   const c0=w0*min(1,h0*20),c1=w1*min(1,h1*20),c2=w2*min(1,h2*20),c3=w3*min(1,h3*20),q=c0+c1+c2+c3;
   if(q<.004){wet=false}else{const r=1/q;e=(e0*c0+e1*c1+e2*c2+e3*c3)*r;const V=(d,m)=>d>.004?m/d:0;u=(c0*V(h0,hu[k])+c1*V(h1,hu[k1])+c2*V(h2,hu[k2])+c3*V(h3,hu[k3]))*r;w=(c0*V(h0,hv[k])+c1*V(h1,hv[k1])+c2*V(h2,hv[k2])+c3*V(h3,hv[k3]))*r;
    if(h0>.02&&h1>.02)ex=2*(e1-e0);if(h0>.02&&h2>.02)ez=2*(e2-e0)}}
  fo=foam[k]*w0+foam[k1]*w1+foam[k2]*w2+foam[k3]*w3}
 if(z>57&&!sea.closed){offshore(x,z);const q=z>=65?1:D.sm(57,65,z),p=1-q;e=e*p+(level+O.e)*q;u=u*p+O.u*q;w=w*p+O.w*q;ex=ex*p+O.dx*q;ez=ez*p+O.dz*q;fo*=p;wet=true}
 const deep=level-bed;if(wet&&deep>1&&!sea.closed){const q=(deep>2.5?1:(deep-1)/1.5)*min(1,.4+.6*surfNow);for(let m=0;m<2;m++){const c=chop[m],p=c.kx*x+c.kz*z+c.om*T+c.ph,A=c.a*q,s=A*sin(p),v=A*cos(p);e+=v;ex-=s*c.kx;ez-=s*c.kz;w-=v*c.om}}
 if(!wet||e<=bed){o.eta=o.bed=bed;o.depth=o.u=o.w=o.nx=o.nz=0;o.ny=1;o.foam=fo;return o}
 const l=1/sqrt(1+ex*ex+ez*ez);o.eta=e;o.bed=bed;o.depth=e-bed;o.u=u;o.w=w;o.nx=-ex*l;o.ny=l;o.nz=-ez*l;o.foam=fo;return o}

/* ---------------------------------------------------------------- acting on the sea */
function push(x,z,r,fx,fy,fz){if(!primed)prime();if(!(abs(fx)+abs(fy)+abs(fz)<1e9))return;
 r=max(r,.6);const i0=max(1,ceil((x-r-X0)*2-.5)),i1=min(N-2,floor((x+r-X0)*2-.5)),j0=max(1,ceil((z-r-Z0)*2-.5)),j1=min(N-2,floor((z+r-Z0)*2-.5)),ir=1/(r*r);let sum=0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=X0+(i+.5)*dx-x,b=Z0+(j+.5)*dx-z,q=1-(a*a+b*b)*ir;if(q>0&&h[j*N+i]>.05)sum+=q}
 if(sum<=0)return;const dt=D.inSub?DT/D.SUBS:DT,area=dx*dx*sum,mx=fx*dt/(D.RHO*area),mz=fz*dt/(D.RHO*area),pr=-fy/area*(D.inSub?1/D.SUBS:1),wash=min(.05,max(0,hypot(fx,fz)/area-250)*dt*.0012);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*N+i,d=h[k];if(d<=.05)continue;const a=X0+(i+.5)*dx-x,b=Z0+(j+.5)*dx-z,q=1-(a*a+b*b)*ir;if(q<=0)continue;
  const m=7*d;let U=hu[k]+mx*q,V=hv[k]+mz*q;hu[k]=U>m?m:U<-m?-m:U;hv[k]=V>m?m:V<-m?-m:V;P[k]+=pr*q;if(!Pon[k]){Pon[k]=1;Pact.push(k)}if(wash){const f=foam[k]+wash*q;foam[k]=f>1?1:f}}}
function solid(id,f){const s=sea.sol;if(!f){s.delete(id);return}
 let o=s.get(id);if(!o)s.set(id,o={vx:0,vz:0,seen:D.tick,x:f.x,z:f.z,yaw:1e9});
 const t=D.tick-o.seen,ax=f.x-o.x,az=f.z-o.z;if(t>0){const jump=hypot(ax,az)>1;o.vx=jump?0:D.clamp(ax/(t*DT),-7,7);o.vz=jump?0:D.clamp(az/(t*DT),-7,7);o.seen=D.tick}
 const same=o.cells&&abs(f.x-o.px)<.01&&abs(f.z-o.pz)<.01&&abs((f.yaw||0)-o.yaw)<.003&&f.hx===o.hx&&f.hz===o.hz;
 o.x=f.x;o.z=f.z;o.hx=f.hx;o.hz=f.hz;o.top=f.top;o.bottom=f.bottom??-99;if(!same){o.yaw=f.yaw||0;o.px=f.x;o.pz=f.z;o.cells=raster(o)}}

/* Seconds until a calm gap of at least `len` seconds opens at the surf line; 0 when one is open now with 3 s or more left. */
const CALM=.42;let lullAt=-1,lullT=-1;
function nextLull(len=6){if(!primed)prime();const calm=CALM*max(.05,surfNow);let run=0,first=heightIn(0)<calm;
 for(let s=0;s<240;s+=.5){if(heightIn(s)<calm){run+=.5;if(run>=(first?3:len))return first?0:s-run+.5}else{run=0;first=false}}return 240}

const sea=D.sea={sol:new Map(),surf:1,closed:false,lite:false,engine:wasm?'wasm':'js',sample,push,solid,nextLull,
 heightIn(s=0){if(!primed)prime();return heightIn(s)},chop,waves,
 setTide(y){tide=y},get level(){return level},set level(y){level=tide=y},
 /* Start over at a given tide height with waves already running. For tests and for jumping to a later wave. */
 settle(y=level){tide=y;prime(y)},get time(){return T},
 field:{N,dx,x0:X0,z0:Z0,h,hu,hv,B,foam}};
/* The beach is reset after the sea, so filling waits for the first read or the first tick. */
D.mod({name:'sea',order:10,reset(){sea.sol.clear();sea.surf=1;sea.closed=false;level=tide=-.6;T=0;n=0;primed=false},step(dt){if(!primed)prime();tick(dt)}});
})();
