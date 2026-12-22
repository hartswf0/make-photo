/* HULL. Water forces on a boat, from the wet part of its low-poly mesh. Owner: craft builder.
   Method after Jacques Kerner, "Water interaction model for boats in video games": clip each triangle at the water
   surface, press on the wet piece, then add drag by the way each plate faces.
   Differences from Kerner: pressure is integrated exactly over the wet piece (so a box floats at the textbook draft),
   its sideways part is kept (so the slope of a wave shoves the boat), and slamming is an added-mass impulse that
   can only take energy out.

   D.hull.define(data) -> hull       build once per size; everything else is data
   D.hull.forces(body,hull)          call once per 1/60 step, from step(). Adds to body.F and body.T. Returns hull-independent result `out`.
   Hull frame: +Z bow, +X port, +Y up, origin at the centre of mass once define() has shifted it. */
D.hull=(({abs,sqrt,min,max,hypot},THREE,D)=>{
const RG=D.RHO*D.G,S={};
/* data: {parts:[{x,top,rim,st:[[z,[y0..yk],[w0..wk]],...]}], grid:[nx,nz], waterline, cg:{y}, drag:{x:[lin,quad],y:[],z:[]}, cf, slam}
   st lists cross-sections from stern to bow; y,w run from the keel out to the gunwale and are mirrored. */
const define=def=>{
 const P=[],T=[],rim=[],h={def,rim};
 for(const part of def.parts){const base=P.length/3,k=part.st[0][1].length,n=2*k,ns=part.st.length;let cy=0,cz=0;
  for(const [z,y,w] of part.st){for(let i=k-1;i>=0;i--){P.push((part.x||0)-w[i],y[i],z);cy+=y[i];cz+=z}for(let i=0;i<k;i++){P.push((part.x||0)+w[i],y[i],z);cy+=y[i];cz+=z}}
  const c=[part.x||0,cy/(n*ns),cz/(n*ns)],tri=(a,b,d,tag)=>{ // wind every plate so its normal points out
   const g=i=>[P[3*i],P[3*i+1],P[3*i+2]],A=g(a),B=g(b),C=g(d),u=B.map((v,i)=>v-A[i]),v=C.map((q,i)=>q-A[i]),nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   if(hypot(...nn)<1e-9)return;const m=A.map((q,i)=>(q+B[i]+C[i])/3-c[i]);if(tag==='bow'?nn[2]<0:tag==='stern'?nn[2]>0:nn[0]*m[0]+nn[1]*m[1]<0)[b,d]=[d,b];T.push([a,b,d,tag])};
  for(let s=0;s<ns-1;s++)for(let i=0;i<n;i++){const a=base+s*n+i,b=base+s*n+(i+1)%n,tag=i===n-1?'top':'skin';if((s+i)&1){tri(a,b,a+n,tag);tri(b,b+n,a+n,tag)}else{tri(a,b,b+n,tag);tri(a,b+n,a+n,tag)}}
  for(let i=1;i<n-1;i++){tri(base,base+i,base+i+1,'stern');const e=base+(ns-1)*n;tri(e,e+i,e+i+1,'bow')}
  if(part.rim){for(let s=0;s<ns-1;s++)for(const i of[0,n-1])rim.push([base+s*n+i,base+(s+1)*n+i,abs(part.st[s+1][0]-part.st[s][0])]);rim.push([base,base+n-1,2*part.st[0][2][k-1]]);h.bow=[base+(ns-1)*n,base+ns*n-1]}}
 const nv=h.nv=P.length/3,nt=h.nt=T.length;h.v=new Float64Array(P);h.tri=new Uint16Array(nt*3);h.tag=T.map(t=>t[3]);T.forEach((t,i)=>h.tri.set(t.slice(0,3),i*3));
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<nv;i++)for(let a=0;a<3;a++){lo[a]=min(lo[a],h.v[3*i+a]);hi[a]=max(hi[a],h.v[3*i+a])}
 /* a few water samples in plan, shared by all corners: sea.sample is the dear part */
 const [nx,nz]=def.grid;h.ns=nx*nz;h.s=new Float64Array(h.ns*2);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=(j*nx+i)*2;h.s[q]=D.mix(lo[0],hi[0],i/(nx-1));h.s[q+1]=D.mix(lo[2],hi[2],j/(nz-1))}
 h.wi=new Uint16Array(nv*4);h.ww=new Float64Array(nv*4);for(let v=0;v<nv;v++){const fx=(h.v[3*v]-lo[0])/(hi[0]-lo[0])*(nx-1),fz=(h.v[3*v+2]-lo[2])/(hi[2]-lo[2])*(nz-1),i=min(nx-2,fx|0),j=min(nz-2,fz|0),a=fx-i,b=fz-j;h.wi.set([j*nx+i,j*nx+i+1,(j+1)*nx+i,(j+1)*nx+i+1],v*4);h.ww.set([(1-a)*(1-b),a*(1-b),(1-a)*b,a*b],v*4)}
 /* plate drag coefficients, blended by the way the plate faces */
 h.c1=new Float64Array(nt);h.c2=new Float64Array(nt);h.bin=new Uint8Array(nt);const d=def.drag;
 for(let t=0;t<nt;t++){const [a,b,c]=T[t],g=i=>new THREE.Vector3(P[3*i],P[3*i+1],P[3*i+2]),A=g(a),n=g(b).sub(A).cross(g(c).sub(A)).normalize(),x=n.x*n.x,y=n.y*n.y,z=n.z*n.z;h.c1[t]=x*d.x[0]+y*d.y[0]+z*d.z[0];h.c2[t]=.5*D.RHO*(x*d.x[1]+y*d.y[1]+z*d.z[1]);const m=(P[3*a+2]+P[3*b+2]+P[3*c+2])/3;h.bin[t]=min(2,max(0,3*(m-lo[2])/(hi[2]-lo[2])|0))}
 h.lo=lo;h.hi=hi;h.cf=.5*D.RHO*(def.cf??.006);h.slam=def.slam??.3;h.L=hi[2]-lo[2];h.W=hi[0]-lo[0];
 /* put the centre of mass over the centre of buoyancy at the design waterline, so the drawn keel rake is the trim it floats at */
 h.cg={x:0,y:0,z:0};if(def.waterline!=null){const s=statics(h,def.waterline);h.volume=s.volume;h.cg={x:0,y:def.cg?.y??def.waterline,z:def.cg?.z??s.z}}
 const all=statics(h,hi[1]+5);h.total=all.volume;
 for(let i=0;i<nv;i++){h.v[3*i+1]-=h.cg.y;h.v[3*i+2]-=h.cg.z}for(let i=0;i<h.ns;i++)h.s[2*i+1]-=h.cg.z;for(const q of[lo,hi]){q[1]-=h.cg.y;q[2]-=h.cg.z}
 return h};
/* per-body memory: last water heights and wet fractions */
const memo=h=>({eta:new Float64Array(h.ns).fill(NaN),rate:new Float64Array(h.ns),wet:new Float64Array(h.nt).fill(NaN),d:new Float64Array(h.nv),keep:1,area:0,depth:0,volume:0,energy:0,slam:0,slamPos:{x:0,y:0,z:0},drag:{x:0,y:0,z:0}});
/* scratch, sized for the largest hull */
const M=256,wx=new Float64Array(M),wy=new Float64Array(M),wz=new Float64Array(M),ru=new Float64Array(M),rv=new Float64Array(M),rw=new Float64Array(M),
 sE=new Float64Array(64),sU=new Float64Array(64),sV=new Float64Array(64),sW=new Float64Array(64),bin=new Float64Array(3*7);
const seaSample=(x,z,o)=>D.sea.sample(x,z,o);
const forces=(b,h,sample=seaSample)=>{
 const m=b.wet??=memo(h),dt=D.DT,hd=dt/2,e=b.rot.elements,bx=b.pos.x,by=b.pos.y,bz=b.pos.z,V=b.vel,A=b.ang,tri=h.tri,d=m.d;
 let any=false,dep=0;
 for(let i=0;i<h.ns;i++){const x=h.s[2*i],z=h.s[2*i+1],rx=e[0]*x+e[6]*z,ry=e[1]*x+e[7]*z,rz=e[2]*x+e[8]*z,s=sample(bx+rx,bz+rz,S),wet=s.depth>.02;
  sE[i]=wet?s.eta:s.bed-.04;if(!wet){sU[i]=V.x;sW[i]=V.z;sV[i]=0;m.eta[i]=NaN;m.rate[i]=0;continue}
  any=true;dep+=s.depth/h.ns;sU[i]=s.u;sW[i]=s.w;
  /* vertical speed of the water under this point: what it rose, less what we gained by moving along the slope */
  let r=0;if(m.eta[i]===m.eta[i]){const vx=V.x+A.y*rz-A.z*ry-s.u,vz=V.z+A.x*ry-A.y*rx-s.w,ny=max(.3,s.ny);r=D.clamp((s.eta-m.eta[i])/dt+(vx*s.nx+vz*s.nz)/ny,-3,3)}
  m.rate[i]+=(r-m.rate[i])*.25;m.eta[i]=s.eta;sV[i]=m.rate[i]}
 m.any=any;m.depth=dep;
 for(let i=0;i<h.nv;i++){const x=h.v[3*i],y=h.v[3*i+1],z=h.v[3*i+2],X=e[0]*x+e[3]*y+e[6]*z,Y=e[1]*x+e[4]*y+e[7]*z,Z=e[2]*x+e[5]*y+e[8]*z;
  const vx=V.x+A.y*Z-A.z*Y,vy=V.y+A.z*X-A.x*Z,vz=V.z+A.x*Y-A.y*X,q=4*i,i0=h.wi[q],i1=h.wi[q+1],i2=h.wi[q+2],i3=h.wi[q+3],a0=h.ww[q],a1=h.ww[q+1],a2=h.ww[q+2],a3=h.ww[q+3];
  /* half a step ahead: a force held for the whole step then neither adds nor steals energy from the bobbing */
  wx[i]=X+vx*hd;wy[i]=Y+vy*hd;wz[i]=Z+vz*hd;d[i]=a0*sE[i0]+a1*sE[i1]+a2*sE[i2]+a3*sE[i3]-by-wy[i];
  ru[i]=vx-(a0*sU[i0]+a1*sU[i1]+a2*sU[i2]+a3*sU[i3]);rv[i]=vy-(a0*sV[i0]+a1*sV[i1]+a2*sV[i2]+a3*sV[i3]);rw[i]=vz-(a0*sW[i0]+a1*sW[i1]+a2*sW[i2]+a3*sW[i3])}
 let Fx=0,Fy=0,Fz=0,Tx=0,Ty=0,Tz=0,gx=0,gy=0,gz=0,hx=0,hy=0,hz=0,Q=0,area=0,ma=0,sx=0,sy=0,sz=0,ux=0,uy=0,uz=0;bin.fill(0);
 if(any)for(let t=0;t<h.nt;t++){let a=tri[3*t],b1=tri[3*t+1],c=tri[3*t+2],da=d[a],db=d[b1],dc=d[c];const n=(da>0)+(db>0)+(dc>0);if(!n){m.wet[t]=0;continue}
  const ex=wx[b1]-wx[a],ey=wy[b1]-wy[a],ez=wz[b1]-wz[a],fx=wx[c]-wx[a],fy=wy[c]-wy[a],fz=wz[c]-wz[a],ax=.5*(ey*fz-ez*fy),ay=.5*(ez*fx-ex*fz),az=.5*(ex*fy-ey*fx),ar=hypot(ax,ay,az);
  let frac=0,mx=0,my=0,mz=0; // wet share of the plate and its centroid
  const piece=(x0,y0,z0,d0,x1,y1,z1,d1,x2,y2,z2,d2,f)=>{ // pressure varies linearly over the piece, so this is exact
   const s=d0+d1+d2;frac+=f;mx+=f*(x0+x1+x2)/3;my+=f*(y0+y1+y2)/3;mz+=f*(z0+z1+z2)/3;if(s<=0)return;const p=-RG*f*s/3,w0=(s+d0)/(4*s),w1=(s+d1)/(4*s),w2=(s+d2)/(4*s),px=x0*w0+x1*w1+x2*w2,py=y0*w0+y1*w1+y2*w2,pz=z0*w0+z1*w1+z2*w2,qx=p*ax,qy=p*ay,qz=p*az;
   Fx+=qx;Fy+=qy;Fz+=qz;Tx+=py*qz-pz*qy;Ty+=pz*qx-px*qz;Tz+=px*qy-py*qx;Q-=f*ay*(d0*d0+d1*d1+d2*d2+d0*d1+d1*d2+d2*d0)};
  if(n===3)piece(wx[a],wy[a],wz[a],da,wx[b1],wy[b1],wz[b1],db,wx[c],wy[c],wz[c],dc,1);
  else{ // turn the corners so the odd one out is first
   while((n===1)!==(da>0)||(n===1)===(db>0)||(n===1)===(dc>0)){const q=a,dq=da;a=b1;da=db;b1=c;db=dc;c=q;dc=dq}
   const s=da/(da-db),r=da/(da-dc),X1=wx[a]+(wx[b1]-wx[a])*s,Y1=wy[a]+(wy[b1]-wy[a])*s,Z1=wz[a]+(wz[b1]-wz[a])*s,X2=wx[a]+(wx[c]-wx[a])*r,Y2=wy[a]+(wy[c]-wy[a])*r,Z2=wz[a]+(wz[c]-wz[a])*r;
   if(n===1)piece(wx[a],wy[a],wz[a],da,X1,Y1,Z1,0,X2,Y2,Z2,0,s*r);
   else{piece(wx[b1],wy[b1],wz[b1],db,wx[c],wy[c],wz[c],dc,X1,Y1,Z1,0,1-s);piece(wx[c],wy[c],wz[c],dc,X2,Y2,Z2,0,X1,Y1,Z1,0,s*(1-r))}}
  if(frac<1e-6)continue;mx/=frac;my/=frac;mz/=frac;const wa=ar*frac;area+=wa;
  const u=(ru[a]+ru[b1]+ru[c])/3,v=(rv[a]+rv[b1]+rv[c])/3,w=(rw[a]+rw[b1]+rw[c])/3,nx=ax/ar,ny=ay/ar,nz=az/ar,vn=u*nx+v*ny+w*nz;
  const tx=u-vn*nx,ty=v-vn*ny,tz=w-vn*nz,vt=h.cf*sqrt(tx*tx+ty*ty+tz*tz)*wa,p=wa*(h.c1[t]*vn+h.c2[t]*vn*abs(vn)*(vn>0?1:.5));
  const qx=-p*nx-vt*tx,qy=-p*ny-vt*ty,qz=-p*nz-vt*tz;gx+=qx;gy+=qy;gz+=qz;hx+=my*qz-mz*qy;hy+=mz*qx-mx*qz;hz+=mx*qy-my*qx;
  const k=h.bin[t]*7;bin[k]+=qx;bin[k+1]+=qy;bin[k+2]+=qz;bin[k+3]+=wa;bin[k+4]+=mx*wa;bin[k+5]+=mz*wa;
  /* slamming: plate newly gone under while moving into the water has to throw that water aside */
  const f0=m.wet[t],gain=frac-(f0===f0?f0:frac);m.wet[t]=frac;if(gain>0&&vn>.25){const am=D.RHO*h.slam*ar*gain,j=am*vn;ma+=am;const kx=-j*nx,ky=-j*ny,kz=-j*nz;sx+=kx;sy+=ky;sz+=kz;ux+=my*kz-mz*ky;uy+=mz*kx-mx*kz;uz+=mx*ky-my*kx}}
 /* added mass shares momentum with the hull: divide so it can slow it but never throw it back */
 const g=1/(1+3*ma/b.mass)/dt;sx*=g;sy*=g;sz*=g;m.slam=hypot(sx,sy,sz);if(m.slam>1){const q=m.slamPos,l=m.slam*m.slam;q.x=bx+(sy*uz*g-sz*uy*g)/l;q.y=by;q.z=bz+(sx*uy*g-sy*ux*g)/l}
 /* never let one step of drag do more than stop the boat */
 const gs=hypot(gx,gy,gz)*dt/b.mass,vs=V.length()+.6,lim=gs>.8*vs?.8*vs/gs:1;
 /* a holed wreck lets the sea through: only the iron itself is still lifted */
 const keep=m.keep;m.volume=Fy/RG;Fx*=keep;Fy*=keep;Fz*=keep;Tx*=keep;Ty*=keep;Tz*=keep;
 const F=b.F,To=b.T;F.x+=Fx+gx*lim+sx;F.y+=Fy+gy*lim+sy;F.z+=Fz+gz*lim+sz;To.x+=Tx+hx*lim+ux*g;To.y+=Ty+hy*lim+uy*g;To.z+=Tz+hz*lim+uz*g;
 m.area=area;m.energy=RG*Q/12;m.drag.x=gx*lim;m.drag.y=gy*lim;m.drag.z=gz*lim;m.buoyT=Tx;
 if(sample===seaSample&&any)for(let k=0;k<3;k++){const q=k*7,wa=bin[q+3];if(wa<.05)continue;D.sea.push(bx+bin[q+4]/wa,bz+bin[q+5]/wa,max(.8,h.W*.35),-bin[q]*lim-sx/3,-bin[q+1]*lim-sy/3,-bin[q+2]*lim-sz/3)}
 return m};
/* still-water numbers for a level hull whose own y=0 sits `w` below the surface */
const statics=(h,w)=>{const b=new D.Body({mass:1});const m=forces(b,h,(x,z,o)=>{o.eta=w;o.bed=-99;o.depth=w+99;o.u=o.w=o.nx=o.nz=0;o.ny=1;return o});return{volume:m.volume,z:-m.buoyT/(RG*m.volume)}};
return{define,forces,statics}})(Math,THREE,D);
