/* BEACH. One heightfield that remembers the landing: height, wetness, packing. Owner: beach builder.
   Zones: hard track z<-24 | soft bank -24..-16 | wet flat -16..20 | surf 20..66, deepening to -5 m.
   Sand rules: damp sand stands steep and carries a wheel, dry sand slides and yields, soaked sand flows.
   Everything the simulation reads is in D.ground.field; the picture only copies it. */
D.X0=-48;D.X1=48;D.Z0=-30;D.Z1=66;      // solved area, 96 x 96 m
D.beachProfile=(x,z)=>{const b=.35*Math.sin(x*.11)+.2*Math.sin(x*.23+1.3);let y;const s=z+b*6;
 if(s<-24)y=2.4+.02*(-24-s);else if(s<-16)y=D.mix(.9,2.4,D.sm(-16,-24,s));else if(s<20)y=.9-.05*(s+16);else y=-.9-.0891*(s-20);return Math.max(y,-9)};
/* Land outside the solved area: a low bank to build the yard on (with a road gap near x=4) and dunes at the sides and back.
   Zero everywhere inside the solved area, so the join is level. */
D.duneHeight=(x,z)=>{const ax=Math.abs(x);if(z>-31&&ax<49||z>-10)return 0;
 const n=.5+.25*Math.sin(x*.19+z*.07)+.25*Math.sin(z*.23-x*.11+2),gap=Math.exp(-((x-4)*(x-4))/60);
 return D.sm(-37,-44,z)*.8*(1-gap)+D.sm(50,74,ax)*D.sm(-12,-27,z)*(1.2+2*n)+D.sm(-72,-92,z)*(1.5+3*n)};
{
const Math=window.Math,Float32Array=window.Float32Array;   // local names: global lookups are slow inside Node's vm, and sample() runs thousands of times a step
const N=384,DX=.25,X0=-48,Z0=-30,NN=N*N,BL=16,NB=N/BL;
const y=new Float32Array(NN),y0=new Float32Array(NN),wet=new Float32Array(NN),pack=new Float32Array(NN);
const rut=new Float32Array(NN);         // how far each cell has already been pressed, so one load does not dig for ever
const tone=new Float32Array(NN);        // lasting patchiness: + drains and dries (soft, pale), - stays wet (gullies)
const sub=new Float32Array(NN);         // 0 dry, else how hard the surf is working this cell
const crumb=new Float32Array(NN);{const r=D.makeRng(77);for(let c=0;c<NN;c++)crumb[c]=.35+1.3*r()}  // thrown sand lands in lumps, not in a smooth ring
const cov=new Uint8Array(NN),covers=[null];  // plates and scrap lying on the sand, looked up by cell
const active=new Uint8Array(NB*NB),scar=new Uint8Array(NB*NB),last=new Int32Array(NB*NB);
const dirtyY=new Uint8Array(NB),dirtyW=new Uint8Array(NB);
const field={N,dx:DX,x0:X0,z0:Z0,y,wet,pack,base:y0,version:0,stripVersion:new Uint32Array(NB)}; // strip k = rows 16k..16k+15
const sm=D.sm,clamp=D.clamp;
/* damp sand is held together by water bridges: none when dry, drowned when soaked */
const bridges=w=>sm(.1,.27,w)*(1-sm(.62,.88,w)),drowned=w=>sm(.68,.95,w);
const LUT=128,repA=new Float32Array(LUT+1),repB=new Float32Array(LUT+1),bearA=new Float32Array(LUT+1),bearB=new Float32Array(LUT+1),bearC=new Float32Array(LUT+1);
for(let i=0;i<=LUT;i++){const w=i/LUT,c=bridges(w),d=drowned(w);
 repA[i]=(.62+.55*c)*(1-d)+.32*d;repB[i]=1.7*c;                       // tan of repose: dry 32 deg, damp 50..70, soaked 18
 bearA[i]=.8e6*(1-.35*d)+3e6*c;bearB[i]=6e6*c;bearC[i]=2.2e6*(1-.8*d);} // bearing, Pa per metre of sink
const bearing=(w,p)=>{const i=w*LUT|0;return bearA[i]+bearB[i]*p+bearC[i]*p*p};
/* where wetness settles for a height above the present sea and a drainage tone */
const restWet=(h,t)=>clamp((h<.1?1:h<.55?1-(h-.1)*1.15:h<1.5?.48-(h-.55)*.13:Math.max(.03,.357-(h-1.5)*.55))-t*(h<.1?0:h<.4?(h-.1)*3.3:1),.02,1);
const noise2=(x,z,s)=>{const h=(i,j)=>{let a=Math.imul(i,374761393)+Math.imul(j,668265263)+s|0;a=Math.imul(a^a>>>13,1274126177);return((a^a>>>16)>>>0)/4294967296},i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return D.mix(D.mix(h(i,j),h(i+1,j),u),D.mix(h(i,j+1),h(i+1,j+1),u),v)};
let tick=0,wetRow=0,blk=0,fresh=true;
const W0=6,W1=66;                       // coarse 1 m rows visited by the wetness pass: z -24 .. 36. Below that it is always sea.
const eta=new Float32Array(97*97),dep=new Float32Array(97*97),spd=new Float32Array(97*97);
const build=()=>{const s=D.seed%9973;
 for(let i=0;i<N;i++){const x=X0+(i+.5)*DX;for(let j=0;j<N;j++){const c=j*N+i,z=Z0+(j+.5)*DX;
  if(fresh)y0[c]=D.beachProfile(x,z);
  // patches stretched up the beach: gullies that stay wet, ridges that drain
  const n=.62*noise2(x*.13+40,z*.055+9,s)+.38*noise2(x*.33,z*.16,s+7),t=(n-.5)*.75,flat=sm(-15,-11,z)*(1-sm(8,14,z));
  tone[c]=t*flat;y[c]=y0[c];rut[c]=0;sub[c]=0;
  const hard=sm(-23,-25,z+(y0[c]>2.3?0:9)),h=y0[c];
  pack[c]=h>2.36?1:h>.98?.15:h>.86?D.mix(.7,.15,(h-.86)/.12):clamp(.72-Math.max(0,tone[c])*1.6,.2,.85);
  wet[c]=restWet(h+.6,tone[c]);if(h>2.36)wet[c]=.16}}
 cov.fill(0);covers.length=1;active.fill(0);scar.fill(0);last.fill(0);eta.fill(-99);dep.fill(0);tick=0;wetRow=0;blk=0;fresh=false;
 dirtyY.fill(1);field.version++;for(let k=0;k<NB;k++)field.stripVersion[k]++};
build();
const touch=(i0,i1,j0,j1)=>{field.version++;for(let b=j0>>4;b<=j1>>4;b++){dirtyY[b]=1;field.stripVersion[b]++;for(let a=i0>>4;a<=i1>>4;a++)active[b*NB+a]=scar[b*NB+a]=1}};
/* ---------- sampling: bilinear inside, the bare profile outside ---------- */
const sample=(x,z,o={})=>{const fx=(x-X0)/DX-.5,fz=(z-Z0)/DX-.5;
 if(!(fx>=0&&fz>=0&&fx<N-1&&fz<N-1)){const e=.25,P=D.beachProfile,H=D.duneHeight;const hy=P(x,z)+H(x,z),dx=(P(x+e,z)+H(x+e,z)-hy)/e,dz=(P(x,z+e)+H(x,z+e)-hy)/e,l=1/Math.sqrt(dx*dx+dz*dz+1);
  o.y=hy;o.nx=-dx*l;o.ny=l;o.nz=-dz*l;o.wet=hy<-.5?1:hy<.95?.5:.05;o.pack=z<-24&&z>-37?1:hy>.95?.35:.7;o.friction=1;o.cover=null;return o}
 const i=fx|0,j=fz|0,u=fx-i,v=fz-j,c=j*N+i,a=y[c],b=y[c+1],d=y[c+N],e=y[c+N+1],p=(1-u)*(1-v),q=u*(1-v),r=(1-u)*v,s=u*v;
 const gx=((b-a)*(1-v)+(e-d)*v)/DX,gz=((d-a)*(1-u)+(e-b)*u)/DX,l=1/Math.sqrt(gx*gx+gz*gz+1);
 o.y=a*p+b*q+d*r+e*s;o.nx=-gx*l;o.ny=l;o.nz=-gz*l;
 const w=o.wet=wet[c]*p+wet[c+1]*q+wet[c+N]*r+wet[c+N+1]*s,k=o.pack=pack[c]*p+pack[c+1]*q+pack[c+N]*r+pack[c+N+1]*s;
 o.friction=.82+.3*k-(w>.7?(w-.7)*1.1:0);o.cover=null;
 const cv=cov[(fz+.5|0)*N+(fx+.5|0)];if(cv)onCover(covers[cv],x,z,o);
 return o};
/* lying iron: its top becomes the ground, hard and grippy */
const onCover=(C,x,z,o)=>{if(!C)return false;const dx=x-C.x,dz=z-C.z,lx=dx*C.c-dz*C.s,lz=dx*C.s+dz*C.c,az=Math.abs(lz);if(Math.abs(lx)>C.hx||az>C.hz)return false;
 let h=C.y-(C.nx*dx+C.nz*dz)/C.ny,sl=0;if(C.bevel&&az>C.hz-C.bevel){sl=C.h/C.bevel;h-=(az-C.hz+C.bevel)*sl;sl*=Math.sign(lz)}
 if(h<o.y-.12)return false;if(h>o.y)o.y=h;let nx=C.nx/C.ny+sl*C.s,nz=C.nz/C.ny+sl*C.c;const l=1/Math.sqrt(nx*nx+nz*nz+1);o.nx=nx*l;o.nz=nz*l;o.ny=l;o.pack=1;o.friction=1.25;o.cover=C.body;return true};
const covO={};
/* ---------- moving sand ---------- */
/* Take a dished depth out of a disc and give exactly that volume to a ring around it (or the reverse for dy>0).
   Discs smaller than the grid keep their volume and spread it. */
const move=(x,z,r,dy,ring=true,isRut=false)=>{const R=Math.max(r,.3);dy*=r*r/(R*R);const R2=ring?R*1.75+.08:R,i0=Math.max(1,Math.ceil((x-R2-X0)/DX-.5)),i1=Math.min(N-2,Math.floor((x+R2-X0)/DX-.5)),j0=Math.max(1,Math.ceil((z-R2-Z0)/DX-.5)),j1=Math.min(N-2,Math.floor((z+R2-Z0)/DX-.5));
 if(i0>i1||j0>j1)return 0;let V=0,W=0;const ri=1/(R*R),mid=(R+R2)/2,hw=(R2-R)/2+.12;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=j*N+i,ex=X0+(i+.5)*DX-x,ez=Z0+(j+.5)*DX-z,d2=ex*ex+ez*ez;
  if(d2<R*R){const k=1-d2*ri,q=dy*k*(2-k),a=y[c],b=clamp(a+q,y0[c]-1.6,y0[c]+1.6);y[c]=b;V+=b-a;
   if(isRut)rut[c]=Math.max(0,rut[c]+a-b);else{pack[c]*=1-.5*Math.min(1,Math.abs(q)*8);rut[c]*=.5;
    if(q<0&&wet[c]<.42)wet[c]=Math.min(.42,wet[c]-q*2.5)}}                     // fresh sand from below is damp and dark
  if(ring){const w=1-Math.abs(Math.sqrt(d2)-mid)/hw;if(w>0)W+=isRut?w:w*crumb[j*N+i]}}
 if(ring&&W>0&&V){const g=-V/W;for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const ex=X0+(i+.5)*DX-x,ez=Z0+(j+.5)*DX-z,w=1-Math.abs(Math.sqrt(ex*ex+ez*ez)-mid)/hw;if(w>0){const c=j*N+i;y[c]+=g*(isRut?w:w*crumb[c]);if(!isRut)pack[c]*=1-.3*w}}}
 touch(i0,i1,j0,j1);return V*DX*DX};
/* A load in pascals on a disc of radius r. Returns the depth in metres at which this sand would carry it. Call it each step while the load is there. */
const press=(x,z,r,load)=>{const i=(x-X0)/DX|0,j=(z-Z0)/DX|0;if(!(x>X0+.5&&z>Z0+.5&&i<N-2&&j<N-2)||!(load>0))return Math.min(.35,Math.max(0,load/(z<-24?8e6:1.5e6))||0);
 const c=j*N+i;if(cov[c]){covO.y=-99;if(onCover(covers[cov[c]],x,z,covO))return Math.min(.35,load/6e7)}
 const w=wet[c],p=pack[c],zq=Math.min(.35,load/bearing(w,p)),need=zq-rut[c];
 if(need>.003)move(x,z,r,-Math.min(need*.5,.06),true,true);
 const L=Math.min(1,load/9e4),b=bridges(w),d=drowned(w),lim=.45+.55*b,g=(b*.05+.008)*L;       // damp sand packs into a road, soaked sand churns to soup
 const q=Math.max(1,Math.round(r/DX));for(let jj=j-q+1;jj<j+q;jj++)for(let ii=i-q+1;ii<i+q;ii++){if(ii<0||jj<0||ii>=N||jj>=N)continue;const k=jj*N+ii;let a=pack[k];if(a<lim)a=Math.min(lim,a+g);if(d>0)a=Math.max(.12,a-d*.02*L);pack[k]=a}
 return zq};
/* ---------- slumping and surf, block by block ---------- */
const settle=(bi,bj,t)=>{const k=Math.min(.24,t*.55),ks=Math.min(.12,t*.02),i0=bi*BL,j0=bj*BL,i1=Math.min(N-1,i0+BL),j1=Math.min(N-1,j0+BL);let most=0;
 for(let j=j0;j<j1;j++){let c=j*N+i0;for(let i=i0;i<i1;i++,c++){const a=y[c],w=wet[c]*LUT|0,tan=repA[w]+repB[w]*pack[c],s=sub[c],dv=s>0?a-y0[c]:0;
  for(let e=1;e<=N;e+=N-1){const n=c+e,d=y[c]-y[n];let f=0,lim=tan*DX;if(d>lim)f=(d-lim)*k;else if(d<-lim){const wn=wet[n]*LUT|0,ln=(repA[wn]+repB[wn]*pack[n])*DX;if(d<-ln)f=(d+ln)*k}
   if(f>1e-5||f<-1e-5){const g=f>0?n:c;pack[c]*=.97;pack[n]*=.97;rut[g]=Math.max(0,rut[g]-Math.abs(f))}
   if(s>0)f+=(dv-(y[n]-y0[n]))*ks*s;
   if(f>4e-6||f<-4e-6){y[c]-=f;y[n]+=f;if(f>most)most=f;else if(-f>most)most=-f}}
  if(s>0)rut[c]*=1-ks*2}}
 return most};
/* ---------- wetness: one coarse row of the sea per step, compared with every sand cell under it ---------- */
const so={},soak=dt=>{const S=D.sea;if(!S||!S.sample)return;if(++wetRow>=W1||wetRow<W0)wetRow=W0;const R=wetRow,T=(W1-W0)*dt;
 for(const r of wetRow===W0?[R,R+1]:[R+1]){const z=Z0+r;for(let i=0;i<97;i++){S.sample(X0+i,z,so);const c=r*97+i;eta[c]=so.eta;dep[c]=so.depth;spd[c]=Math.abs(so.u)+Math.abs(so.w)}}
 const lv=S.level,drain=1-Math.exp(-T/30),bake=1-Math.exp(-T/260),rise=1-Math.exp(-T/7);let chg=0;
 for(let i=0;i<96;i++){const n=R*97+i,a=dep[n]>.012,b=dep[n+1]>.012,c=dep[n+97]>.012,d=dep[n+98]>.012,any=a||b||c||d,flow=any?.35+Math.min(1.4,(spd[n]+spd[n+98])*.6):0;
  for(let q=0;q<4;q++){const v=(q+.5)/4;let m=(R*4+q)*N+i*4;for(let p=0;p<4;p++,m++){let E=-99;if(any){const u=(p+.5)/4;let s=0,g=0,k;if(a){k=(1-u)*(1-v);s+=k;g+=k*eta[n]}if(b){k=u*(1-v);s+=k;g+=k*eta[n+1]}if(c){k=(1-u)*v;s+=k;g+=k*eta[n+97]}if(d){k=u*v;s+=k;g+=k*eta[n+98]}if(s>.04)E=g/s}
   const h=y[m],w=wet[m];
   if(E>h+.008){wet[m]=w<1?Math.min(1,w+.7):1;sub[m]=flow*Math.max(.25,1-(E-h)*.35);chg+=1-w}
   else{sub[m]=0;const t=h>2.36&&y0[m]>2.36?.16:restWet(h-lv,tone[m]),f=t>w?rise:w>.6?drain:bake,q2=(t-w)*f;wet[m]=w+q2;chg+=q2<0?-q2:q2}}}}
 if(chg>.4)dirtyW[R>>2]=1;
 if((R&3)===3){const bj=R>>2;for(let a=0;a<NB;a++)if(scar[bj*NB+a])active[bj*NB+a]=1}};      // new water: let old diggings slump again
D.ground={field,sample,
 dig(x,z,r,dy){return move(x,z,r,dy)},press,
 /* spade work: scoop takes sand away and returns cubic metres, dump puts cubic metres down. Together they balance. */
 scoop(x,z,r,depth){return-move(x,z,r,-Math.abs(depth),false)},
 dump(x,z,r,volume){let left=volume;for(let i=0;i<8&&Math.abs(left)>1e-6;i++)left-=move(x,z,r,left/(Math.PI*r*r*.667),false);return volume-left},
 /* set wetness or packing in a disc; tone>0 makes a patch that keeps draining to soft dry sand */
 set(x,z,r,v){for(let j=Math.max(0,(z-r-Z0)/DX|0);j<Math.min(N,(z+r-Z0)/DX);j++)for(let i=Math.max(0,(x-r-X0)/DX|0);i<Math.min(N,(x+r-X0)/DX);i++){const d=Math.hypot(X0+(i+.5)*DX-x,Z0+(j+.5)*DX-z)/r;if(d>1)continue;const k=v.soft?1-d*d:1,c=j*N+i;for(const n in v){const A={wet,pack,tone}[n];if(A)A[c]+=(v[n]-A[c])*k}}for(let b=clamp((z-r-Z0)/4|0,0,NB-1);b<=clamp((z+r-Z0)/4|0,0,NB-1);b++)dirtyW[b]=1},
 /* lay a flat body on the sand: {x,z,y (top),nx,ny,nz,yaw,hx,hz,h,bevel,body}, or null to lift it */
 cover(id,o){let k=covers.findIndex(c=>c&&c.id===id);if(k>0){for(let m=0;m<NN;m++)if(cov[m]===k)cov[m]=0;covers[k]=null}if(!o)return;
  k=covers.indexOf(null,1);if(k<0)k=covers.length;if(k>255)return;const C={...o,id,c:Math.cos(o.yaw),s:Math.sin(o.yaw),bevel:o.bevel||0,h:o.h||0};covers[k]=C;const R=Math.hypot(o.hx,o.hz)+.3;
  for(let j=Math.max(0,(o.z-R-Z0)/DX|0);j<Math.min(N,(o.z+R-Z0)/DX);j++)for(let i=Math.max(0,(o.x-R-X0)/DX|0);i<Math.min(N,(o.x+R-X0)/DX);i++){const dx=X0+(i+.5)*DX-o.x,dz=Z0+(j+.5)*DX-o.z;if(Math.abs(dx*C.c-dz*C.s)<o.hx+.18&&Math.abs(dx*C.s+dz*C.c)<o.hz+.18)cov[j*N+i]=k}},
 bearing,bridges,
 mark(){},                                  // drawing only; replaced below when there is a screen
 volume(){let v=0;for(let c=0;c<NN;c++)v+=y[c]-y0[c];return v*DX*DX}};
D.mod({name:'beach',order:8,
 reset(){build();this.clearMarks&&this.clearMarks()},
 step(dt){tick++;soak(dt);
  let done=0;for(let n=0;n<NB*NB&&done<9;n++){blk=(blk+1)%(NB*NB);if(!active[blk]||tick-last[blk]<8)continue;done++;const t=Math.min(.6,(tick-last[blk])*dt);last[blk]=tick;const bi=blk%NB,bj=blk/NB|0,m=settle(bi,bj,t);
   if(m>1.2e-4){dirtyY[bj]=1;if(bi<NB-1)active[blk+1]=scar[blk+1]=1;if(bj<NB-1){active[blk+NB]=scar[blk+NB]=1;dirtyY[bj+1]=1}if(bi)active[blk-1]=1;if(bj)active[blk-NB]=1;field.version++;field.stripVersion[bj]++}
   else if(m<2e-5)active[blk]=0}},
 init(){if(D.scene)drawBeach(this)},
 frame(dt){this.draw&&this.draw(dt)}});

/* =====================================================================================================
   PICTURE
   ===================================================================================================== */
/* small helper to build one merged, vertex-coloured, flat-shaded mesh out of boxes, tubes and studs (props.js uses it too) */
D.Kit=class{constructor(seed=1){this.p=[];this.n=[];this.c=[];this.r=D.makeRng(seed);this.m=new THREE.Matrix4()}
 add(g,x,y,z,rx,ry,rz,col,vary=.12,shade){const e=new THREE.Euler(rx||0,ry||0,rz||0,'YXZ'),M=new THREE.Matrix4().makeRotationFromEuler(e).setPosition(x,y,z);M.premultiply(this.m);g=g.index?g.toNonIndexed():g;g.applyMatrix4(M);const P=g.attributes.position,Q=g.attributes.normal,C=new THREE.Color(col),k=1+(this.r()-.5)*2*vary;
  for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(Q.getX(i),Q.getY(i),Q.getZ(i));let s=k;if(shade)s*=shade(P.getX(i),P.getY(i),P.getZ(i));this.c.push(C.r*s,C.g*s,C.b*s)}return this}
 box(w,h,d,x,y,z,col,rx,ry,rz,vary,shade){return this.add(new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz,col,vary,shade)}
 tube(r0,r1,h,x,y,z,col,rx,ry,rz,seg=8,vary,shade){return this.add(new THREE.CylinderGeometry(r0,r1,h,seg),x,y,z,rx,ry,rz,col,vary,shade)}
 studs(nx,nz,step,x,y,z,col,r=.07,h=.05){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.tube(r,r,h,x+(i-(nx-1)/2)*step,y+h/2,z+(j-(nz-1)/2)*step,col,0,0,0,6);return this}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}};

const drawBeach=mod=>{
 const R=D.renderer,rng=D.makeRng(4711);
 /* ----- tiling noise: r fine grain, g broad, b broad 2, a rare grit and shell specks ----- */
 const S=256,nd=new Uint8Array(S*S*4),lat=(P,seed)=>{const r=D.makeRng(seed),a=new Float32Array(P*P).map(()=>r());return(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),I=(i%P+P)%P,J=(j%P+P)%P,I1=(I+1)%P,J1=(J+1)%P;return D.mix(D.mix(a[J*P+I],a[J*P+I1],u),D.mix(a[J1*P+I],a[J1*P+I1],u),v)}};
 const oct=[4,8,16,32,64].map((P,i)=>[P,lat(P,10+i),lat(P,60+i)]);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){let g=0,b=0,w=0,a=1;for(const[P,f,h]of oct){g+=f(i/S*P,j/S*P)*a;b+=h(i/S*P,j/S*P)*a;w+=a;a*=.55}const c=(j*S+i)*4;nd[c]=clamp(128+(rng()+rng()+rng()-1.5)*120,0,255);nd[c+1]=clamp((g/w-.5)*2+.5)*255;nd[c+2]=clamp((b/w-.5)*2+.5)*255;nd[c+3]=rng()<.006?150+rng()*105:0}
 const tn=new THREE.DataTexture(nd,S,S,THREE.RGBAFormat);tn.wrapS=tn.wrapT=THREE.RepeatWrapping;tn.minFilter=THREE.LinearMipmapLinearFilter;tn.magFilter=THREE.LinearFilter;tn.generateMipmaps=true;tn.anisotropy=4;tn.needsUpdate=true;
 /* ----- the field as a half-float texture: height change, wetness, slope x, slope z. Uploaded in 16-row strips. ----- */
 const hf=new Uint16Array(NN*4),f32=new Float32Array(1),u32=new Uint32Array(f32.buffer);
 const half=v=>{f32[0]=v;const u=u32[0],s=u>>>16&0x8000,e=(u>>>23&255)-112;return e<=0?s:s|e<<10|u>>>13&0x3ff};
 const tf=new THREE.DataTexture(hf,N,N,THREE.RGBAFormat,THREE.HalfFloatType);tf.minFilter=tf.magFilter=THREE.LinearFilter;tf.generateMipmaps=false;
 const pd=new Uint16Array(N*BL*4),tp=new THREE.DataTexture(pd,N,BL,THREE.RGBAFormat,THREE.HalfFloatType),at=new THREE.Vector2();
 const pack16=(b,out)=>{let o=0;for(let j=b*BL;j<b*BL+BL;j++){const u=j>0?N:0,d=j<N-1?N:0;for(let i=0;i<N;i++){const c=j*N+i,l=i>0?1:0,r=i<N-1?1:0;out[o++]=half(y[c]-y0[c]);out[o++]=half(wet[c]);
   out[o++]=half((y[c+r]-y0[c+r]-y[c-l]+y0[c-l])*2);out[o++]=half((y[c+d]-y0[c+d]-y[c-u]+y0[c-u])*2)}}};
 for(let b=0;b<NB;b++)pack16(b,hf.subarray(b*BL*N*4));tf.needsUpdate=true;dirtyY.fill(0);
 let sy=0,sw=0;const upload=()=>{const go=b=>{pack16(b,pd);at.set(0,b*BL);R.state.activeTexture(33984);/* r160 skips this when unit 0 already holds tf */R.copyTextureToTexture(at,tp,tf);dirtyY[b]=dirtyW[b]=0};
  for(let n=0,k=0;n<NB&&k<3;n++){sy=(sy+1)%NB;if(dirtyY[sy]){go(sy);k++}}for(let n=0;n<NB;n++){sw=(sw+1)%NB;if(dirtyW[sw]){go(sw);break}}};
 /* ----- marks: footprints and tread stamped on the GPU into a slope map that stays for the whole landing ----- */
 const MX0=-36,MZ0=-30,MW=72,MH=64,rt=new THREE.WebGLRenderTarget(2048,2048,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
 const MAX=400,qa=new Float32Array(MAX*4),qb=new Float32Array(MAX*4),ig=new THREE.InstancedBufferGeometry();ig.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0],3));
 const aA=new THREE.InstancedBufferAttribute(qa,4),aB=new THREE.InstancedBufferAttribute(qb,4);aA.usage=aB.usage=THREE.DynamicDrawUsage;ig.setAttribute('qa',aA);ig.setAttribute('qb',aB);ig.instanceCount=0;
 const KIND={boot:[0,.24,.13],tread:[1,.27,.2],drag:[2,.24,.2],paw:[3,.13,.12],hoof:[4,.12,.11],pad:[5,.4,.36],claw:[6,.34,.3],web:[7,.34,.32]};   // [shader id, half length, half width]
 const stamp=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
  vertexShader:`attribute vec4 qa,qb;varying vec2 p;varying vec4 k;varying vec2 hs,cs;void main(){hs=qb.xy;p=position.xy*(hs+.07);cs=vec2(cos(qa.z),sin(qa.z));k=vec4(qa.w,qb.z,qb.w,0.);
   vec2 w=qa.xy+vec2(p.y*cs.x+p.x*cs.y,-p.y*cs.y+p.x*cs.x);gl_Position=vec4((w-vec2(${MX0}.,${MZ0}.))/vec2(${MW}.,${MH}.)*2.-1.,0.,1.);}`,   // p.x runs forward, p.y to the left
  fragmentShader:`varying vec2 p;varying vec4 k;varying vec2 hs,cs;
   float el(vec2 q,vec2 r){return 1.-length(q/r);}
   float shape(vec2 q){float K=k.x,d;vec2 u=q/hs;
    if(K<.5){float s=max(el(u-vec2(.32,0.),vec2(.66,.95)),el(u+vec2(.62,0.),vec2(.36,.75)));d=s*2.6;d-=.35*step(.0,sin(u.x*17.))*smoothstep(.0,.3,s);}
    else if(K<1.5){float e=1.-smoothstep(.72,1.,abs(u.y));float bar=smoothstep(-.35,.35,sin((u.x*2.+abs(u.y)*1.1)*9.42));d=e*(.45+.75*bar);}
    else if(K<2.5){d=(1.-smoothstep(.55,1.,abs(u.y)))*(.7+.4*sin(u.y*13.+k.z));}
    else if(K<3.5){d=2.2*max(el(u+vec2(.3,0.),vec2(.55,.7)),max(max(el(u-vec2(.55,.42),vec2(.3,.27)),el(u-vec2(.55,-.42),vec2(.3,.27))),max(el(u-vec2(.25,.8),vec2(.3,.2)),el(u-vec2(.25,-.8),vec2(.3,.2)))));}
    else if(K<4.5){float s=el(u,vec2(1.,.95));d=s*2.5-1.4*max(0.,el(u+vec2(.4,0.),vec2(.6,.3)));}
    else if(K<5.5){float s=el(u,vec2(.9,.9));d=s*3.;d-=.4*step(0.,sin(u.x*12.))*step(0.,s);d=max(d,2.*max(el(u-vec2(.85,.4),vec2(.2,.17)),el(u-vec2(.85,-.4),vec2(.2,.17))));}
    else if(K<6.5){float a=2.*el(u+vec2(.45,0.),vec2(.45,.6));for(int i=-1;i<2;i++){vec2 v=u-vec2(.3,float(i)*.5);a=max(a,2.*el(v,vec2(.65,.15)));}d=a;}
    else{float a=atan(u.y,u.x+.8),r=length(u+vec2(.8,0.));d=step(abs(a),.62)*(1.-smoothstep(1.25+.35*cos(a*15.),1.5+.35*cos(a*15.),r))*(.6+.6*cos(a*15.));}
    return clamp(d,0.,1.);}
   float hgt(vec2 q){return -shape(q);}
   void main(){float e=.022,h=hgt(p),a=hgt(p+vec2(e,0.)),b=hgt(p+vec2(0.,e)),c=hgt(p-vec2(e,0.)),d=hgt(p-vec2(0.,e));vec2 g=vec2(a-c,b-d)*.5;
    vec2 w=vec2(g.y*cs.x+g.x*cs.y,-g.y*cs.y+g.x*cs.x);float cov=max(max(max(-h,-a),max(-b,-c)),-d);
    gl_FragColor=vec4(.50196+.5*clamp(w*k.y,-1.,1.),-h*k.y,smoothstep(0.,.25,cov));}`});
 const ms=new THREE.Scene(),mq=new THREE.Mesh(ig,stamp),cam=new THREE.Camera();mq.frustumCulled=false;ms.add(mq);
 /* the sea rubs marks out: blend the stamp map toward flat wherever the sand is soaked */
 const fs=new THREE.Scene(),fm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:{f:{value:tf},n:{value:tn},k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D f,n;uniform float k;varying vec2 v;void main(){vec2 w=vec2(${MX0}.,${MZ0}.)+v*vec2(${MW}.,${MH}.);float s=smoothstep(.9,1.,texture2D(f,(w+vec2(48.,30.))/96.).y);if(s<.01)discard;gl_FragColor=vec4(.50196,.50196,0.,s*(.05+.09*texture2D(n,v*9.+k).r));}`}),fq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),fm);fq.frustumCulled=false;fs.add(fq);
 const cc=new THREE.Color(),into=fn=>{const o=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;R.setRenderTarget(rt);fn();R.setRenderTarget(o);R.autoClear=ac};
 const wipe=()=>into(()=>{const a=R.getClearAlpha();R.getClearColor(cc);const keep=cc.clone(),cs=THREE.ColorManagement.enabled;THREE.ColorManagement.enabled=false;R.setClearColor(new THREE.Color().setRGB(.50196,.50196,0),1);R.clear(true,false,false);THREE.ColorManagement.enabled=cs;R.setClearColor(keep,a)});
 let q=0;const recent=new Float32Array(48).fill(1e9);let rc=0;
 D.ground.mark=(x,z,yaw,kind='boot',scale=1)=>{const K=KIND[kind]||KIND.boot;if(q>=MAX||x<MX0||z<MZ0||x>MX0+MW||z>MZ0+MH)return;
  const g=sample(x,z,covO);if(g.cover||D.sea.sample(x,z,so).depth>.12)return;
  for(let i=0;i<48;i+=2)if(Math.abs(recent[i]-x)+Math.abs(recent[i+1]-z)<.06)return;recent[rc]=x;recent[rc+1]=z;rc=(rc+2)%48;
  const s=(.42+.6*bridges(g.wet))*(1-.55*drowned(g.wet))*(g.pack>.95&&z<-23?.3:1);            // crisp in damp sand, vague in dry, faint on the track
  qa.set([x,z,yaw||0,K[0]],q*4);qb.set([K[1]*scale,K[2]*scale,s,x*7+z*3],q*4);q++};
 D.events.listen('foot',e=>{if(e.pos&&!e.marked&&e.yaw!=null)D.ground.mark(e.pos.x,e.pos.z,e.yaw,e.print||'boot',e.scale||1)});
 mod.clearMarks=()=>{q=0;recent.fill(1e9);wipe()};wipe();
 /* ----- ground mesh: about 0.4 m squares where the landing happens, coarse far away ----- */
 const axis=segs=>{const a=[segs[0][0]];for(const[f,t,s]of segs){const n=Math.max(1,Math.round((t-f)/s));for(let i=1;i<=n;i++)a.push(f+(t-f)*i/n)}return a};
 const xs=axis([[-210,-100,22],[-100,-60,8],[-60,-48,3],[-48,-28,1],[-28,-13,.6],[-13,13,.4],[13,28,.6],[28,48,1],[48,60,3],[60,100,8],[100,210,22]]),zs=axis([[-190,-100,15],[-100,-60,4],[-60,-30,1.8],[-30,-19,.6],[-19,9,.38],[9,18,.5],[18,34,1],[34,66,3],[66,170,18]]);
 const nx=xs.length,nz=zs.length,pos=new Float32Array(nx*nz*3),nor=new Float32Array(nx*nz*3),idx=new Uint32Array((nx-1)*(nz-1)*6),so2={};let o=0;const H=(x,z)=>D.beachProfile(x,z)+D.duneHeight(x,z);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=xs[i],z=zs[j],e=.4,dx=(H(x+e,z)-H(x-e,z))/(2*e),dz=(H(x,z+e)-H(x,z-e))/(2*e),l=1/Math.hypot(dx,dz,1),c=(j*nx+i)*3;pos[c]=x;pos[c+1]=H(x,z);pos[c+2]=z;nor[c]=-dx*l;nor[c+1]=l;nor[c+2]=-dz*l;
  if(i<nx-1&&j<nz-1){const a=j*nx+i;idx.set([a,a+nx,a+1,a+1,a+nx,a+nx+1],o);o+=6}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setIndex(new THREE.BufferAttribute(idx,1));
 const U={uField:{value:tf},uMarks:{value:rt.texture},uNoise:{value:tn},uSky:{value:new THREE.Color(0xc9ced0)},uGloss:{value:1}};
 const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0});mat.envMapIntensity=0;    // it carries its own sky reflection
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D uField;varying vec3 vW,vN0;')
   .replace('#include <begin_vertex>',`vec3 transformed=position;vec2 fu=(position.xz+vec2(48.,30.))/96.;if(fu.x>.003&&fu.y>.003&&fu.x<.997&&fu.y<.997)transformed.y+=texture2D(uField,fu).x;vW=transformed;vN0=normal;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uField,uMarks,uNoise;uniform vec3 uSky;uniform float uGloss;varying vec3 vW,vN0;float sFilm,sWet;vec2 sG;`)
   .replace('#include <map_fragment>',`{
 vec2 P=vW.xz,fu=(P+vec2(48.,30.))/96.;float s=P.y+6.*(.35*sin(P.x*.11)+.2*sin(P.x*.23+1.3));
 float inF=step(.003,fu.x)*step(.003,fu.y)*step(fu.x,.997)*step(fu.y,.997);
 vec4 F=texture2D(uField,clamp(fu,.003,.997));vec3 V0=cameraPosition-vW;float dist=length(V0);
 float wet=inF>.5?F.y:(vW.y<-.5?1.:vW.y<.95?.5:.05);
 vec4 n1=texture2D(uNoise,P*mat2(.045,.013,-.013,.045)),n2=texture2D(uNoise,P*mat2(.31,-.12,.12,.31)),n3=texture2D(uNoise,P*1.93),n4=texture2D(uNoise,P.yx*.77+.3);
 float broad=n1.g*.6+n2.g*.4;
 // marks: slope and pressed-in darkness from the stamp map
 vec2 mu=(P-vec2(${MX0}.,${MZ0}.))/vec2(${MW}.,${MH}.);vec3 M=vec3(0.);if(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.){M=texture2D(uMarks,mu).rgb;M.rg=(M.rg-.50196)*2.;}
 float flatz=smoothstep(-15.5,-11.,s)*inF,worked=clamp(length(F.zw)*3.+M.b*1.5+abs(F.x)*9.,0.,1.);
 // wave ripples: long crests along the shore, forking where the noise bends them, missing in patches
 float ph=s*21.+n1.b*26.+n2.g*3.2,fw=fwidth(ph),rip=flatz*smoothstep(.36,.62,n1.r*.0+n1.g*.55+texture2D(uNoise,P*.021+.4).b*.5)*(1.-worked)*(1.-smoothstep(1.1,2.6,fw));
 float rs=cos(ph)+.35*cos(2.*ph+.6),rh=sin(ph);
 // small runnels that drain down the flat
 vec2 ru=vec2(P.x*.5+n1.g*1.5+n2.g*.25,s*.03);float rn=texture2D(uNoise,ru*.35).g,run=flatz*smoothstep(.05,.0,abs(rn-.5))*smoothstep(.4,.6,n1.b)*(1.-worked*.7);
 wet=clamp(wet+flatz*((n1.b-.5)*.22+(n2.b-.5)*.10)*(1.-smoothstep(.85,1.,wet))-rh*rip*.07+run*.16,0.,1.);
 float soaked=smoothstep(.58,.93,wet),damp=smoothstep(.06,.34,wet);
 float film=soaked*smoothstep(-.35,.5,-rh*rip+(n2.b-.5)*1.7+(wet-.86)*3.4+run*.5-(F.x>.0?F.x*8.:0.));
 // colour: pale buff when dry, brown-grey when damp, near black-brown when soaked
 vec3 col=mix(vec3(.43,.365,.275),vec3(.205,.163,.118),damp);col=mix(col,vec3(.092,.076,.060),soaked);
 col*=.74+.52*broad;col=mix(col,col*vec3(.86,.93,1.02),smoothstep(.45,.75,n1.b)*.6);
 float far1=clamp(dist/60.,0.,1.);col*=1.+(n3.r-.5)*.75*(1.-.4*soaked)+(n4.r-.5)*.5+(n2.r-.5)*.34;                  // grain at three sizes, so it is still sand from high up
 col*=1.-.16*rip*rh*(1.-soaked*.6);
 float dark=step(.55,n4.a)*(1.-damp*.3);col=mix(col,vec3(.62,.57,.48),dark*.55*step(.5,fract(n4.r*7.)));col*=1.-dark*.55*step(fract(n4.r*7.),.5);   // shell grit and dark grit
 col*=1.-smoothstep(.50,.62,n1.g*.5+n2.b*.5)*.13*flatz;   // iron-stained patches
 // black mud line and litter just under last night's high water
 float tl=vW.y-(1.0+.10*(n1.g-.5)+.05*(n2.g-.5));float wr=inF*(smoothstep(.09,.0,abs(tl))*smoothstep(.42,.62,n2.g*.6+n4.g*.4)+.6*smoothstep(.05,.0,abs(tl+.13))*smoothstep(.5,.66,n4.b));col=mix(col,vec3(.055,.048,.034),clamp(wr,0.,1.)*.75);
 // hard track: grey gravel with two worn lanes; then rough turf on the bank
 float trk=smoothstep(-23.4,-25.2,s)*smoothstep(-37.5,-34.,P.y),lane=trk*(smoothstep(.75,.35,abs(abs(P.y+29.)-1.05+(n1.g-.5)*.8)));
 vec3 grav=vec3(.235,.215,.19)*(.62+.5*n3.r+.35*n4.r)*(.8+.4*broad);col=mix(col,grav,trk*.85);col=mix(col,vec3(.17,.145,.115)*(.7+.6*n3.r),lane*.65);
 float turf=smoothstep(-36.5,-42.,P.y+(n1.g-.5)*9.)+smoothstep(52.,66.,abs(P.x)+(n1.b-.5)*12.)*smoothstep(-14.,-24.,s);turf*=smoothstep(.33,.52,n2.g*.55+n1.b*.55)*(1.-trk);turf*=1.-exp(-pow(P.x-4.,2.)/18.)*.9;
 col=mix(col,mix(vec3(.105,.112,.058),vec3(.20,.185,.095),n4.g)*(.55+.9*n3.r*.6+.3*n2.r),clamp(turf,0.,1.)*.9);
 // hollows gather shade, pressed marks are darker
 col*=1.-clamp(-F.x*1.6,0.,.34);col*=1.-M.b*.30;
 sG=F.zw*1.15+M.rg*1.25*(1.-.65*film)+vec2((n2.g-n2.b)*.05,rs*rip*.24*(1.-.55*film))+vec2(n3.r-.5,n4.r-.5)*.34*(1.-.8*film)+vec2(n2.r-.5,n4.b-.5)*.16*(1.-.7*film);
 float clod=smoothstep(.02,.12,abs(F.x))*(1.-film);sG+=(vec2(n4.g-n4.b,n3.g-n3.b)*.95+vec2(n2.r-.5,n4.r-.5)*.4)*clod;col*=1.+(n3.g-.5)*.35*clod;
 sFilm=film;sWet=wet;diffuseColor.rgb*=col;
}`).replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(mix(.97,.78,smoothstep(.1,.5,sWet)),mix(.42,.13,sFilm),smoothstep(.55,.85,sWet));`)
   .replace('#include <normal_fragment_maps>',`{vec3 bn=normalize(vN0);vec3 wn=normalize(vec3(bn.x/bn.y-sG.x,1.,bn.z/bn.y-sG.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
   .replace('#include <emissivemap_fragment>',`{vec3 vv=normalize(vViewPosition);float c=clamp(dot(normal,vv),0.,1.),fr=mix(.03,.10,sFilm)+.9*pow(1.-c,4.);vec3 rf=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
 float up=clamp(rf.y,0.,1.);vec3 sky=uSky*mix(1.12,.72,up);totalEmissiveRadiance+=sky*fr*uGloss*smoothstep(.55,.9,sWet)*mix(.35,1.5,sFilm);}`)};
 const mesh=new THREE.Mesh(g,mat);mesh.name='beach';mesh.receiveShadow=true;mesh.frustumCulled=false;D.scene.add(mesh);Object.assign(D.ground,{mesh,material:mat,uniforms:U});
 /* ----- weed, shells and scrub: three instanced meshes ----- */
 const inst=(geo,m,list,shadow)=>{const I=new THREE.InstancedMesh(geo,m,list.length),t=new THREE.Object3D(),c=new THREE.Color();t.rotation.order='YXZ';list.forEach((e,i)=>{t.position.set(e.x,e.y,e.z);t.rotation.set(e.rx||0,e.r,0);t.scale.set(e.s,e.sy||e.s,e.s);t.updateMatrix();I.setMatrixAt(i,t.matrix);I.setColorAt(i,c.setRGB(e.c[0],e.c[1],e.c[2]))});I.castShadow=!!shadow;I.receiveShadow=true;I.frustumCulled=false;D.scene.add(I);return I};
 const solid=new THREE.MeshStandardMaterial({roughness:.85,side:THREE.DoubleSide});
 const lineZ=(x,h)=>{let a=-24,b=0;for(let i=0;i<18;i++){const m=(a+b)/2;D.beachProfile(x,m)>h?a=m:b=m}return a};
 const weed=new D.Kit(3);for(let i=0;i<4;i++){const a=i*1.5,l=.2+rng()*.22;weed.box(l,.025,.035,Math.cos(a)*l*.4,.015+i*.004,Math.sin(a)*l*.4*.6,0xffffff,0,-a+rng(),(rng()-.5)*.25,.3)}
 const wl=[],sl=[];for(let i=0;i<480;i++){const x=(rng()-.5)*112,cl=Math.sin(x*.7)+Math.sin(x*1.9+1)+Math.sin(x*4.1);if(cl<-.5&&rng()<.85)continue;const old=rng()<.18,z=lineZ(x,old?1.22:1.0)+(rng()+rng()-1)*(old?.35:.55),d=rng();wl.push({x,y:D.beachProfile(x,z),z,r:rng()*6.3,s:.55+rng()*rng()*1.6,c:d<.6?[.032,.028,.014]:d<.88?[.06,.05,.02]:[.075,.026,.014]})}
 for(let i=0;i<420;i++){const x=(rng()-.5)*90,z=rng()<.6?lineZ(x,1)+(rng()-.5)*1.4:lineZ(x,1)+rng()*24;const k=.35+rng()*.35;sl.push({x,y:D.beachProfile(x,z)+.008,z,r:rng()*6.3,rx:(rng()-.5)*.8,s:.028+rng()*.045,c:[k,k*.93,k*.82]})}
 const wm=solid.clone();wm.vertexColors=true;wm.roughness=.45;inst(weed.build(),wm,wl);inst(new THREE.TetrahedronGeometry(1),solid,sl);
 const bl=[],bn=[],bc=[];for(let i=0;i<15;i++){const a=rng()*6.3,r=rng()*.16,h=.35+rng()*.5,l=.12+rng()*.34,w=.028,cx=Math.cos(a),sz=Math.sin(a),x=cx*r,z=sz*r,k=.6+rng()*.5;const P=[[x-sz*w,0,z+cx*w],[x+sz*w,0,z-cx*w],[x+cx*l,h,z+sz*l]];P.forEach((v,j)=>{bl.push(...v);bn.push(cx*.3,.9,sz*.3);const q2=j===2?1.5*k:.45*k;bc.push(q2,q2,q2)})}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(bl,3));tg.setAttribute('normal',new THREE.Float32BufferAttribute(bn,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(bc,3));
 const tl=[];for(let i=0;i<4200&&tl.length<950;i++){const x=(rng()-.5)*190,z=-19-rng()*rng()*95,n=noise2(x*.16,z*.16,5);if(n<.5||z>-23&&(rng()<.8||Math.abs(x)<9)||z<-23.5&&z>-36&&Math.abs(x)<60||Math.abs(x-4)<4.5)continue;if(Math.abs(x)<48&&z>-18)continue;const d=rng();tl.push({x,y:H(x,z)-.03,z,r:rng()*6.3,s:.7+rng()*.9,c:d<.5?[.17,.18,.085]:d<.8?[.27,.24,.12]:[.115,.135,.075]})}
 const tm=solid.clone();tm.vertexColors=true;inst(tg,tm,tl);
 /* ----- the place behind the beach: sheds, leaning crane, poles, tower stump. One mesh. ----- */
 const K=new D.Kit(9),gy=(x,z)=>H(x,z),iron=0x4a3b33,dk=0x2f3133,tin=0x6f7472,rust=0x7a4a30,wood=0x5b4a38,brick=0x7d4638,org=0xf26a1b;
 const shed=(x,z,w,h,d,ry,wall,roof,op)=>{K.m.makeRotationY(ry).setPosition(x,gy(x,z)-.15,z);for(let i=0,n=Math.round(w/.55);i<n;i++){const X=(i+.5)/n*w-w/2;if(!(op&&Math.abs(X)<w*.22))K.box(w/n*.94,h,.12,X,h/2,d/2,wall,0,0,0,.16);K.box(w/n*.94,h,.12,X,h/2,-d/2,wall,0,0,0,.16)}for(let i=0,n=Math.round(d/.55);i<n;i++)for(const s of[-1,1])K.box(.12,h,d/n*.94,s*w/2,h/2,(i+.5)/n*d-d/2,wall,0,0,0,.16);
  if(op)K.box(w*.44,h*.95,.05,0,h*.48,d/2-.3,0x15140f,0,0,0,0);const a=.42,rl=(d/2+.35)/Math.cos(a);for(let i=0,n=Math.round(w/.6);i<n;i++)for(const s of[-1,1])K.box(w/n*1.0,.07+(i&1)*.05,rl,(i+.5)/n*(w+.4)-(w+.4)/2,h+Math.tan(a)*d/4+.02,s*(d/4+.08),roof,s*a,0,0,.2);
  for(const s of[-1,1])for(let i=0;i<5;i++)K.box(.12,Math.tan(a)*d/2*(1-Math.abs(i-2)/2.6),d/5.2,s*w/2,h+Math.tan(a)*d/4*(1-Math.abs(i-2)/2.6),(i-2)*d/5,wall,0,0,0,.12);K.studs(Math.floor(w/.9),1,.9,0,h+Math.tan(a)*d/2+.04,0,roof,.1,.1);K.m.identity()};
 shed(-15,-51,9,3,5.5,.12,tin,rust,1);shed(-27,-56,6,2.6,5,-.2,wood,tin,1);shed(17,-53,7.5,3.4,6,-.1,rust,tin,1);shed(29,-60,10,3,6,.25,wood,rust,0);shed(-42,-49,4.5,2.3,4,.4,tin,iron,1);
 {const x=-3.5,z=-60;K.m.makeRotationFromEuler(new THREE.Euler(.03,.35,-.1,'YXZ')).setPosition(x,gy(x,z),z);K.box(3.6,.7,3.6,0,.3,0,dk);K.studs(4,4,.8,0,.65,0,dk,.13,.1);const T=11.5;for(const a of[-.8,.8])for(const b of[-.8,.8])K.box(.2,T,.2,a,T/2,b,iron);for(let i=0;i<8;i++){const Y=.9+i*1.36;for(const s of[-.8,.8]){K.box(1.6,.1,.1,0,Y,s,iron);K.box(.1,.1,1.6,s,Y,0,iron);K.box(.08,2.05,.08,0,Y+.65,s,rust,0,0,i&1?.86:-.86);K.box(.08,2.05,.08,s,Y+.65,0,rust,i&1?.86:-.86,0,0)}}
  K.box(1.9,1.7,2,.1,T+.6,0,0x5d5a50);K.box(1.95,.3,2.05,.1,T+.7,0,org,0,0,0,.05);K.studs(2,2,.8,.1,T+1.45,0,dk,.14,.1);const J=.42,c=Math.cos(J),s=Math.sin(J);for(const b of[-.45,.45]){K.box(12,.16,.16,6.4*c,T+.6+6.4*s,b,iron,0,0,J);K.box(12,.14,.14,6.4*c-s*.8,T+.6+6.4*s+c*.8,b*.7,iron,0,0,J-.03)}for(let i=0;i<11;i++)K.box(.08,1.15,.08,(1+i*1.08)*c-s*.4,T+.6+(1+i*1.08)*s+c*.4,0,rust,0,0,J+(i&1?.6:-.6));K.box(3.4,.3,.9,-2,T+.7,0,iron);K.box(1.2,1.2,1.4,-3.4,T+.3,0,dk);const hx=12.1*c,hy=T+.6+12.1*s;K.box(.05,7,.05,hx,hy-3.5,0,dk);K.box(.5,.6,.4,hx,hy-7.2,0,org,0,0,0,.05);K.m.identity()}
 {const x=36,z=-50,Y=gy(x,z);const n=16;for(let r=0;r<15;r++)for(let i=0;i<n;i++){const a=(i+(r&1)*.5)/n*6.2832,top=9.5+3.2*Math.sin(a*1+.8)+1.5*Math.sin(a*3);if(r>top)continue;const R0=2.5-r*.03;K.box(.94,.4,.5,x+Math.cos(a)*R0,Y+r*.42+.2,z+Math.sin(a)*R0,brick,0,-a+Math.PI/2,0,.24)}for(let i=0;i<22;i++){const a=rng()*6.3,r=2.6+rng()*2.6,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;K.box(.8,.36,.45,X,gy(X,Z)+.1,Z,brick,rng(),rng()*6,rng()*.6,.25)}}
 {let pv=null;for(let i=0;i<8;i++){const x=-70+i*20,z=-39.5+Math.sin(i*2.1)*.8,h=7+(i%3)*.3,l=(rng()-.5)*.14,Y=gy(x,z),tx=x-Math.sin(l)*h,ty=Y+h;K.tube(.09,.14,h,x-Math.sin(l)*h/2,Y+h/2,z,wood,0,0,l,6);K.box(.12,.12,1.9,tx,ty-.5,z,wood);for(const s of[-.8,-.3,.3,.8])K.tube(.05,.05,.16,tx,ty-.37,z+s,0x8c9490,0,0,0,5);if(pv)for(const s of[-.8,.8]){let q0=null;for(let k=0;k<=6;k++){const t=k/6,q1=new THREE.Vector3(D.mix(pv[0],tx,t),D.mix(pv[1],ty,t)-.35-4*.9*t*(1-t),D.mix(pv[2],z,t)+s);if(q0){const d=q1.clone().sub(q0);K.box(d.length(),.03,.03,(q0.x+q1.x)/2,(q0.y+q1.y)/2,(q0.z+q1.z)/2,dk,0,-Math.atan2(d.z,d.x),Math.atan2(d.y,Math.hypot(d.x,d.z)))}q0=q1}}pv=[tx,ty,z]}}
 for(const[x,z,s]of[[-6,-47,1],[-8,-48.5,.8],[10,-49,1.1],[22,-47,.9],[-20,-46.5,.8],[27,-51,1.2]])for(let i=0;i<9;i++)K.box(.3+rng()*1.1*s,.15+rng()*.4,.3+rng()*.8*s,x+(rng()-.5)*2.2*s,gy(x,z)+rng()*.7*s,z+(rng()-.5)*1.6*s,[iron,rust,tin,dk][i&3],rng()*.8,rng()*6,rng()*.8);  // scrap heaps
 const back=new THREE.Mesh(K.build(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.05}));back.name='backdrop';back.castShadow=back.receiveShadow=true;D.scene.add(back);D.ground.backdrop=back;
 /* ----- per frame ----- */
 let fadeT=0;mod.draw=dt=>{upload();const L=D.look&&D.look.sky;if(L&&L.isColor)U.uSky.value.copy(L);else if(D.scene.fog)U.uSky.value.copy(D.scene.fog.color);
  if(q){aA.needsUpdate=aB.needsUpdate=true;ig.instanceCount=q;into(()=>R.render(ms,cam));q=0}
  fadeT+=D.paused?0:dt;if(fadeT>.8){fadeT=0;fm.uniforms.k.value=(fm.uniforms.k.value+.37)%1;into(()=>R.render(fs,cam))}};
};
}
