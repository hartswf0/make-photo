/* RAGDOLL. Points joined by rods of fixed or limited length, stepped at the yard's 90 Hz.
   Order: 0 hipL 1 hipR 2 shoulderL 3 shoulderR 4 back | 5 head 6 nose | 7-10 knees and elbows | 11-14 feet and hands | 15 tail 16 tip */
window.Rag=(()=>{const h=1/90,V=THREE.Vector3,X=new V(),Y=new V(),Z=new V(),C=new V(),w=new V(),a=new V();
 const MASS=[3,3,3,3,3,1.6,1,1,1,1,1,.7,.7,.7,.7,.5,.35];
 class Rag{
  constructor(now,rest,rad){this.p=now;this.q=now.map(v=>v.clone());this.r=rad;this.g=new Float32Array(now.length);this.t=0;this.calm=0;this.up=0;this.bounce=0;this.hits=0;this.pin=null;
   const L=this.L=[],k=(i,j,lo=1,hi=1)=>{if(rest[i]&&rest[j])L.push([i,j,rest[i].distanceTo(rest[j]),lo,hi])};
   for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)k(i,j);
   if(rest[5]){k(5,2,.97,1.03);k(5,3,.97,1.03);k(5,4,.62,1.12);k(5,0,.75,1.15);k(5,1,.75,1.15);k(6,5);k(6,2,.72,1.2);k(6,3,.72,1.2);k(6,4,.6,1.2)}
   for(let n=0;n<4;n++){const A=n,B=7+n,D=11+n,O=n^1;if(rest[B]){k(B,A);k(D,B);k(B,O,.8,1.5);k(B,4,.62,1.12);k(D,A,.42,1.02);k(D,O,.55,1.4)}else if(rest[D]){k(D,A);k(D,O,.7,1.3);k(D,4,.6,1.25)}}
   if(rest[15]){k(15,0,.97,1.03);k(15,1,.97,1.03);k(15,2,.72,1.12);k(16,15);k(16,0,.5,1.25)}
   this.F0=Rag.frame(rest,new THREE.Matrix4()).invert();this.M=new THREE.Matrix4()}
  static frame(p,m){X.copy(p[0]).sub(p[1]).add(p[2]).sub(p[3]).normalize();Z.copy(p[2]).add(p[3]).sub(p[0]).sub(p[1]);Z.addScaledVector(X,-Z.dot(X)).normalize();Y.crossVectors(Z,X);C.copy(p[0]).add(p[1]).add(p[2]).add(p[3]).multiplyScalar(.25);return m.makeBasis(X,Y,Z).setPosition(C)}
  /* how the body has moved from its rest shape */
  body(){return Rag.frame(this.p,this.M).multiply(this.F0)}
  centre(o){return o.copy(this.p[0]).add(this.p[1]).add(this.p[2]).add(this.p[3]).multiplyScalar(.25)}
  speed(){let s=0;for(let i=0;i<5;i++)s+=this.p[i].distanceTo(this.q[i]);return s/5/h}
  vel(o){o.set(0,0,0);for(let i=0;i<4;i++)o.add(this.p[i]).sub(this.q[i]);return o.multiplyScalar(.25/h)}
  /* thrown at velocity v, legs first, with some spin of its own */
  kick(v,spin=1,rnd=Math.random){this.centre(w);const s=v.length()*.27*spin,ax=a.set((rnd()-.5)*2*s+v.z*.26*spin,(rnd()-.5)*2.4*s,(rnd()-.5)*2*s-v.x*.26*spin);let lo=1e9,hi=-1e9;for(const p of this.p)if(p){lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)}
   for(let i=0;i<this.p.length;i++){const p=this.p[i];if(!p)continue;X.copy(p).sub(w);Y.crossVectors(ax,X);const f=1.12-.3*(p.y-lo)/(hi-lo||1)+(rnd()-.5)*.16;this.q[i].copy(p).addScaledVector(v,-h*f).addScaledVector(Y,-h)}this.calm=0}
  add(v){for(let i=0;i<this.p.length;i++)if(this.p[i])this.q[i].addScaledVector(v,-h);this.calm=0;this.up=0}
  step(env){const {p,q,r,g}=this,n=p.length;this.t+=h;let fast=0;
   for(let i=0;i<n;i++){const a=p[i],b=q[i];if(!a)continue;let x=(a.x-b.x)*.9985,y=(a.y-b.y)*.9985,z=(a.z-b.z)*.9985;const l=Math.hypot(x,y,z);if(l>.33){const k=.33/l;x*=k;y*=k;z*=k}if(i<5)fast=Math.max(fast,l/h);b.copy(a);a.x+=x;a.y+=y-9.81*h*h;a.z+=z;const w=env.water?env.water(a.x,a.z):-99;if(a.y<w){const d=Math.min(1,(w-a.y)/.3);a.y+=d*13.5*h*h;b.x+=(a.x-b.x)*.05;b.y+=(a.y-b.y)*.05;b.z+=(a.z-b.z)*.05}g[i]=env.ground(a.x,a.z,a.y+.5)}
   if(this.up>0){this.up-=h;const k=h*h;p[4].y+=46*k;for(let i=0;i<4;i++)p[i].y+=21*k;for(let i=11;i<15;i++)if(p[i])p[i].y-=30*k}
   if(this.pin){const d=w.copy(this.pin).sub(p[4]).multiplyScalar(.6);p[4].add(d);for(let i=0;i<4;i++)p[i].addScaledVector(d,.5)}
   for(let it=0;it<7;it++){
    for(const [i,j,L,lo,hi] of this.L){const a=p[i],b=p[j];let x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;const d=Math.hypot(x,y,z)||1e-6,t=d<L*lo?L*lo:d>L*hi?L*hi:d;if(t===d)continue;const ma=1/MASS[i],mb=1/MASS[j],f=(d-t)/d/(ma+mb);a.x+=x*f*ma;a.y+=y*f*ma;a.z+=z*f*ma;b.x-=x*f*mb;b.y-=y*f*mb;b.z-=z*f*mb}
    for(let i=0;i<n;i++){const a=p[i];if(!a)continue;const b=q[i];if(a.y<g[i]+r[i]){if(it===0){const vy=(a.y-b.y)/h;if(vy<-2.2&&i<5){this.hits=Math.max(this.hits,-vy);}if(this.bounce&&vy<-1.5){a.y=g[i]+r[i];b.y=a.y+vy*h*this.bounce}}a.y=g[i]+r[i];if(it===6||it===2){b.x+=(a.x-b.x)*.2;b.z+=(a.z-b.z)*.2}}
     if((it&1)===0&&env.push)env.push(a,r[i],b,h)}}
   this.calm=fast<.45?this.calm+h:Math.max(0,this.calm-h*2)}
 }
 return Rag})();
