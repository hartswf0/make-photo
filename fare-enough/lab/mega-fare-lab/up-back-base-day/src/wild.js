  /* ================= DEER, ARMADILLO, POSSUM. Sculpted from LDraw pieces (sculpt.py); moved the way they move on film.
     Deer: Muybridge, Animal Locomotion 1887, plates 681 and 683, Virginia deer walking, startled and galloping.
     Armadillo and possum: open footage and photographs on Wikimedia Commons (list in the README).
     One mesh each. Every piece belongs to one bone; the bones are moved on the graphics card. ================= */
  api.wild=(()=>{
   const DATA=/*WILD*/[];
   const V=T.Vector3,M4=T.Matrix4,TAU=Math.PI*2,S=Math.sin,CO=Math.cos,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>(x=cl(x),x*x*(3-2*x)),S5=(a,b,x)=>sm((x-a)/(b-a)),fr=v=>v-Math.floor(v),wrap=v=>Math.atan2(S(v),CO(v)),R=(a,b)=>a+Math.random()*(b-a),bump=(p,c,w)=>{const d=Math.abs(fr(p-c+.5)-.5);return d<w?.5+.5*CO(Math.PI*d/w):0};
   const u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),NB=28;
   for(const d of DATA){d.P=new Int16Array(u8(d.pos).buffer);d.M=u8(d.meta);d.mid=[];{const n=[];for(let i=0;i<d.M.length/2;i++){const j=d.M[i*2],v=d.mid[j]??=new V();n[j]=(n[j]||0)+200;v.x+=d.P[i*9];v.y+=d.P[i*9+1];v.z+=d.P[i*9+2]}d.mid.forEach((v,j)=>v.multiplyScalar(1/n[j]))}d.pos=d.meta=null;if(d.g.includes('beard')&&!d.g.includes('jaw')){d.g.push('jaw');d.J.jaw=[0,7.75,6.3]}for(const k in d.J){const j=d.J[k];d.J[k]=Array.isArray(j[0])?j.map(p=>new V(...p)):new V(...j)}}
   const geo=(d,skip,paint)=>{let n=0;const F=d.M.length/2;for(let i=0;i<F;i++)if(d.M[i*2]!==skip)n++;const P=new Int16Array(n*9),C=new Uint8Array(n*9),G=new Uint8Array(n*3),c=new T.Color();let o=0;for(let i=0;i<F;i++){const g=d.M[i*2];if(g===skip)continue;P.set(d.P.subarray(i*9,i*9+9),o*9);const q=d.c[d.M[i*2+1]];c.set(paint?.[q]??q);for(let k=0;k<3;k++){C[o*9+k*3]=c.r*255;C[o*9+k*3+1]=c.g*255;C[o*9+k*3+2]=c.b*255;G[o*3+k]=d.g[g]==='antler'?d.g.indexOf('head'):g}o++}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3,true));g.setAttribute('gid',new T.BufferAttribute(G,1));g.computeBoundingBox();g.computeBoundingSphere();g.boundingSphere.radius*=1.3;return g};
   const inject=B=>q=>{q.uniforms.WB={value:B};q.vertexShader='attribute float gid;uniform mat4 WB['+NB+'];\n'+q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(WB[int(gid+.5)]*vec4(position*.005,1.)).xyz*200.;')};
   /* the soft ones: two bones to a point, and the same hair the dog and the cat have */
   const inject2=(B,fur)=>q=>{q.uniforms.WB={value:B};q.vertexShader='attribute vec2 gid;attribute float gw,hy;attribute vec3 skinAt;varying vec3 vSk;varying float vHy;uniform mat4 WB['+NB+'];\n'+q.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mix(mat3(WB[int(gid.x+.5)])*normal,mat3(WB[int(gid.y+.5)])*normal,gw));').replace('#include <begin_vertex>','vec4 p0=vec4(position*.005,1.);vec3 transformed=mix((WB[int(gid.x+.5)]*p0).xyz,(WB[int(gid.y+.5)]*p0).xyz,gw)*200.;vSk=skinAt;vHy=hy;');q.fragmentShader=api.plastic.head(q.fragmentShader,q)};
   /* ================= THE COATS. One skin over the whole animal, as on the dog and the cat: rings strung along the spine and down each leg, pulled smooth between, each point belonging to two bones at once so nothing opens at a joint.
      Measurements are in the same units as the bones.
      THE RULES OF A MOULD, taken from LEGO's own (LDraw 92586 shepherd, 48812 wolf, 13786 cat, 36756 rat, 10509 horse, 64452 cow):
      1. One moulding, and nothing cut to fit is stuck on it.  2. One size of stud in the whole world: the ground's. 20 units to a stud, 6 the radius, 4 the height; one unit is .275/20 m.
      3. Studs stand level, on top, in line. As many as the back is wide and long enough for: a dog has one, a rat none.  4. Hard plastic in a few flat colours, no hair.  5. Black dot eyes with a white glint.
      6. Nothing thinner than would leave a mould: no whiskers, no claws like needles.  7. Clean planes. ================= */
   const COAT=(()=>{const mixc=(a,b,t)=>{const A=[a>>16&255,a>>8&255,a&255],B=[b>>16&255,b>>8&255,b&255];return A.map((v,i)=>v+(B[i]-v)*t)},hexa=c=>[c>>16&255,c>>8&255,c&255],ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},sub=(a,b)=>a.map((v,i)=>v-b[i]),rnd=()=>.5;
    const LDU=.275/20;const crom=(p0,p1,p2,p3,t)=>.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t);
    const sculptor=(D,k,size=1)=>{const u_=LDU/(k*size);const P=[],C=[],G=[],W=[],H=[],FL=[];let hard=0;const gi=n=>{const i=D.g.indexOf(n);return i<0?0:i};
     const vert=(p,c,b,h=1)=>({p,c,b,h}),tri=(a,b,c)=>{for(const v of[a,b,c]){P.push(...v.p);C.push(v.c[0],v.c[1],v.c[2]);G.push(v.b[0],v.b[1]);W.push(v.b[2]);H.push(v.h);FL.push(hard)}},quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
     /* rings: [x,y,z, half width, above, below, bone, bone, how much of the second]. Smooth curve through all of them, n steps between */
     const loft=(R,{seg=14,n=3,side=[1,0,0],col,h=1,cap=true,pow=1,bump,tan,arc}={})=>{if(!arc){seg=Math.max(5,Math.min(12,Math.round(seg*.72)));n=Math.min(n,2)}const N=R.length,at=(i,j)=>R[Math.max(0,Math.min(N-1,i))][j],L=[];
      for(let i=0;i<N-1;i++)for(let q=0;q<(i===N-2?n+1:n);q++){const t=q/n,r=[];for(let j=0;j<6;j++){const v=crom(at(i-1,j),at(i,j),at(i+1,j),at(i+2,j),t);r[j]=j>2?Math.max(.015,v):v}const a=at(i,6),b=at(i,7)??a,w=at(i,8)||0,a2=at(i+1,6),b2=at(i+1,7)??a2,w2=at(i+1,8)||0;
        /* the two bones nearest: between one ring and the next the weights slide */
        const m=new Map();for(const [g,x] of[[a,(1-w)*(1-t)],[b,w*(1-t)],[a2,(1-w2)*t],[b2,w2*t]])m.set(g,(m.get(g)||0)+x);const s=[...m].sort((x,y)=>y[1]-x[1]).slice(0,2);const S_=s[0][1]+(s[1]?.[1]||0);r.b=[gi(s[0][0]),gi((s[1]||s[0])[0]),s[1]?s[1][1]/S_:0];r.s=(i+t)/(N-1);L.push(r)}
      const M=L.length,ring=L.map((r,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(M-1,i+1)];let t=tan||unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);const sd=typeof side==='function'?side(r,t):side,sx=unit(sub(sd,t.map(v=>v*(sd[0]*t[0]+sd[1]*t[1]+sd[2]*t[2])))),up=cross(t,sx),V_=[];const A0=arc?arc[0]:-Math.PI,A1=arc?arc[1]:Math.PI;
       for(let j=0;j<=seg;j++){const a=A0+(A1-A0)*j/seg,sa=Math.sin(a),ca=Math.cos(a);let x=Math.sign(sa)*Math.pow(Math.abs(sa),pow)*r[3],y=Math.sign(ca)*Math.pow(Math.abs(ca),pow)*(ca>0?r[4]:r[5]);if(bump){const q=1+bump(r,a,j,i)/(Math.hypot(x,y)+1e-6);x*=q;y*=q}const p=[r[0]+sx[0]*x+up[0]*y,r[1]+sx[1]*x+up[1]*y,r[2]+sx[2]*x+up[2]*y];V_.push(vert(p,col(p,a,r,i,j),r.b,typeof h==='function'?h(p,a,r):h))}return V_});
      for(let i=0;i<M-1;i++)for(let j=0;j<seg;j++)quad(ring[i][j],ring[i+1][j],ring[i+1][j+1],ring[i][j+1]);
      if(cap)for(const e of[0,M-1]){const r=L[e],c=vert([r[0],r[1],r[2]],ring[e][0].c,r.b,ring[e][0].h);for(let j=0;j<seg;j++)e?tri(c,ring[e][j+1],ring[e][j]):tri(c,ring[e][j],ring[e][j+1])}return ring};
     const ball=(x,y,z,rx,ry,rz,c,b,h=0,n=8)=>{const q=typeof c==='function'?c:()=>hexa(c),V_=(i,j)=>{const a=i/n*Math.PI,e=j/(n+2)*Math.PI*2,p=[x+rx*Math.sin(a)*Math.cos(e),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(e)];return vert(p,q(p),[gi(b),gi(b),0],h)};for(let i=0;i<n;i++)for(let j=0;j<n+2;j++)quad(V_(i,j),V_(i,j+1),V_(i+1,j+1),V_(i+1,j))};
     /* ---- the LEGO half. A brick: top edges eased, studs on whatever side is its top. It rides on one bone and does not bend */
     const brick=(x,y,z,w,h,d,c,b,tilt=0,studs=[1,1],roll=0,sc=c)=>{hard=1;const B=[gi(b),gi(b),0],ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll),pt=(a,e,f)=>{const X=a*cr-e*sr,Y=a*sr+e*cr;return[x+X,y+Y*ct-f*st,z+Y*st+f*ct]},q=(k_,c_=c)=>hexa(c_).map(v=>v*k_),e_=Math.min(.09,h*.3,w*.12,d*.12),V_=([a,e,f],k_)=>vert(pt(a,e,f),q(k_),B,0),F=(k_,...v)=>quad(...v.map(p=>V_(p,k_))),A=w/2,E=h/2,O=d/2,a=A-e_,f=O-e_,m_=E-e_;
      F(1.05,[-a,E,-f],[-a,E,f],[a,E,f],[a,E,-f]);F(1.16,[-A,m_,O],[A,m_,O],[a,E,f],[-a,E,f]);F(1.16,[A,m_,-O],[-A,m_,-O],[-a,E,-f],[a,E,-f]);F(1.16,[A,m_,O],[A,m_,-O],[a,E,-f],[a,E,f]);F(1.16,[-A,m_,-O],[-A,m_,O],[-a,E,f],[-a,E,-f]);
      F(.93,[A,-E,-O],[A,m_,-O],[A,m_,O],[A,-E,O]);F(.93,[-A,-E,O],[-A,m_,O],[-A,m_,-O],[-A,-E,-O]);F(.88,[-A,-E,O],[A,-E,O],[A,m_,O],[-A,m_,O]);F(.88,[A,-E,-O],[-A,-E,-O],[-A,m_,-O],[A,m_,-O]);
      const rs=Math.min(w/studs[0],d/studs[1])*.31;for(let i=0;i<studs[0];i++)for(let j=0;j<studs[1];j++){const X=(i-(studs[0]-1)/2)*w/studs[0],Z=(j-(studs[1]-1)/2)*d/studs[1],n=8,ht=E+rs*.62;for(let e=0;e<n;e++){const u=e/n*6.2832,v=(e+1)/n*6.2832,U=(t,y_,k_)=>vert(pt(X+Math.cos(t)*rs,y_,Z+Math.sin(t)*rs),q(k_,sc),B,0);quad(U(u,E,.86),U(u,ht,.86),U(v,ht,.86),U(v,E,.86));tri(vert(pt(X,ht,Z),q(1.14,sc),B,0),U(v,ht,1.14),U(u,ht,1.14))}}hard=0};
     /* bricks laid round a body: at each place along it, one brick for each angle, sitting square to the skin there */
     const samp=(R,z)=>{let i=0;while(i<R.length-2&&R[i+1][2]<z)i++;const a=R[i],b=R[i+1],t=cl((z-a[2])/(b[2]-a[2])),r=[0,1,2,3,4,5].map(j=>a[j]+(b[j]-a[j])*t),d=t<.5?a:b;return{y:r[1],w:r[3],u:r[4],d:r[5],b:(d[8]||0)>.5?d[7]:d[6],tilt:Math.atan2((b[1]+b[4])-(a[1]+a[4]),b[2]-a[2])}};
     /* the studs a back has room for, each on its own flat, level, at the one size there is */
     const socks=[];const stud=(x,y,z,c,b)=>{hard=1;const n=12,B=[gi(b),gi(b),0],q=v=>hexa(c).map(t=>Math.min(255,t*v)),r=6*u_,h=4*u_,e=.7*u_,at=(t,R_,Y,k_)=>vert([x+Math.sin(t)*R_,Y,z+Math.cos(t)*R_],q(k_),B,0);for(let i=0;i<n;i++){const a=i/n*6.28319,a2=(i+1)/n*6.28319;quad(at(a,r,y,1),at(a2,r,y,1),at(a2,r,y+h-e,1),at(a,r,y+h-e,1));quad(at(a,r,y+h-e,1),at(a2,r,y+h-e,1),at(a2,r-e,y+h,1),at(a,r-e,y+h,1));tri(at(a,r-e,y+h,1),at(a2,r-e,y+h,1),vert([x,y+h,z],q(1),B,0))}hard=0};
     const studs=(R,z,n,c,flat=1,rise=.6)=>{const p=20*u_,At=(i)=>z+(i-(n-1)/2)*p,tops=Array.from({length:n},(_,i)=>{const h=[-.42,-.2,0,.2,.42].map(q=>{const t=samp(R,At(i)+q*p);return t.y+t.u});return flat?Math.max(...h):h[2]}),y=Math.max(...tops)+rise*u_;for(let i=0;i<n;i++){const Z=At(i),r=samp(R,Z),B=[gi(r.b),gi(r.b),0];hard=1;
       if(flat){const w=Math.min(p*.5,r.w*.9),d=8*u_,e=1.4*u_,a0=i?0:e,a1=i<n-1?0:e,L=(o,Y)=>[[-w+o,-p*.5+(i?0:o)],[-w+o,p*.5-(i<n-1?0:o)],[w-o,p*.5-(i<n-1?0:o)],[w-o,-p*.5+(i?0:o)]].map(([a,b])=>vert([a,Y,Z+b],hexa(c),B,0)),T=L(e,y),M=L(0,y-e),K=L(0,y-d);quad(...T);for(let q=0;q<4;q++){if(q===1&&i<n-1||q===3&&i)continue;const q2=(q+1)%4;quad(M[q],M[q2],T[q2],T[q]);quad(K[q],K[q2],M[q2],M[q])}}
       else stud(0,y-3.6*u_,Z,c,r.b);
       hard=0;stud(0,y,Z,c,r.b);socks.push([0,y,Z,gi(r.b)])}};
     /* a tail or a limb through these points, in one piece */
     const beads=(L,{seg=10}={})=>{const n=L.length-1;loft(L.map(([p,r,c,b])=>[...p,r,r,r,b]),{seg,n:1,h:0,col:(p_,a_,r_)=>hexa(L[Math.max(0,Math.min(n,Math.round(r_.s*n)))][2])})};
     const crisp=f=>{hard=1;f();hard=0};
     /* hand on the pieces of the old build that are still wanted */
     const keep=name=>{const g=gi(name),n=D.M.length/2;for(let i=0;i<n;i++)if(D.M[i*2]===g){const c=hexa(D.c[D.M[i*2+1]]);for(let q=0;q<3;q++){P.push(D.P[i*9+q*3]*.005,D.P[i*9+q*3+1]*.005,D.P[i*9+q*3+2]*.005);C.push(...c);G.push(g,g);W.push(0);H.push(0);FL.push(1)}}};
     const done=()=>{const n=P.length/3,NN=new Float32Array(P.length),by=new Map(),KY=i=>Math.round(P[i*3]*80)+','+Math.round(P[i*3+1]*80)+','+Math.round(P[i*3+2]*80);for(let i=0;i<n;i+=3){const o=i*3,a=[P[o+3]-P[o],P[o+4]-P[o+1],P[o+5]-P[o+2]],b=[P[o+6]-P[o],P[o+7]-P[o+1],P[o+8]-P[o+2]],c=cross(a,b);for(let q=0;q<3;q++){if(FL[i]){const u=unit(c);NN.set(u,o+q*3)}else{const y_=KY(i+q);let m=by.get(y_);if(!m)by.set(y_,m=[0,0,0]);m[0]+=c[0];m[1]+=c[1];m[2]+=c[2]}}}for(let i=0;i<n;i++)if(!FL[i])NN.set(unit(by.get(KY(i))),i*3);const nb=new Int8Array(NN.length);for(let i=0;i<nb.length;i++)nb[i]=Math.round(NN[i]*127);p=new Int16Array(P.length),c=new Uint8Array(C.length),sk=new Float32Array(P.length),mid=D.g.map(()=>[0,0,0,0]);const dk=v=>{v=cl(v/255);const l=v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);return(v+(l-v)*.66)*255};for(let i=0;i<P.length;i++){p[i]=Math.round(P[i]*200);c[i]=Math.max(0,Math.min(255,dk(C[i])));sk[i]=P[i]*k}for(let i=0;i<n;i++)for(const [g,w] of[[G[i*2],1-W[i]],[G[i*2+1],W[i]]]){const m=mid[g];if(w<=0||!m)continue;m[0]+=P[i*3]*w;m[1]+=P[i*3+1]*w;m[2]+=P[i*3+2]*w;m[3]+=w}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nb,3,true));g.setAttribute('color',new T.BufferAttribute(c,3,true));g.setAttribute('gid',new T.BufferAttribute(new Uint8Array(G),2));g.setAttribute('gw',new T.BufferAttribute(new Float32Array(W),1));g.setAttribute('skinAt',new T.BufferAttribute(sk,3));g.setAttribute('hy',new T.BufferAttribute(new Float32Array(H),1));g.computeBoundingBox();g.computeBoundingSphere();g.boundingSphere.radius*=1.3;g.userData.mid=mid.map(m=>m[3]?new V(m[0]/m[3],m[1]/m[3],m[2]/m[3]):null);g.userData.tris=n/3;g.userData.socks=socks;return g};
     const warp=f=>{for(let i=0;i<P.length;i+=3){const p=[P[i],P[i+1],P[i+2]];f(p);P[i]=p[0];P[i+1]=p[1];P[i+2]=p[2]}};return{warp,loft,ball,brick,stud,studs,beads,crisp,samp,tri,quad,vert,keep,done,gi}};
    const v3=v=>[v.x,v.y,v.z],lp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
    /* a leg from the rings given as [how far down: 0 hip,1 knee,2 hock,3 foot ; half width, front, back] */
    const legRings=(J,n,body,L,shift=0)=>{const Q=J[n].map(v3),s=n[1]==='R'?1:-1;return L.map(([t,w,f,b,dx=0,dz=0])=>{const i=Math.min(2,Math.floor(Math.max(0,t))),u=t-i;let p;if(t<0)p=[Q[0][0]+(Q[0][0]-Q[1][0])*-t*.0,Q[0][1]+(Q[0][1]-Q[1][1])*-t,Q[0][2]];else p=lp(Q[i],Q[i+1],Math.min(1,u));p=[p[0]+s*dx,p[1],p[2]+dz];const m=n+0,B=[n+'0',n+'1',n+'2'];let a,b_,q;if(t<=0){a=body;b_=B[0];q=.35+.35*(1+Math.max(-1,t))}else if(t<.35){a=body;b_=B[0];q=.7+.3*t/.35}else if(t<1.18){a=B[0];b_=B[1];q=ss(.8,1.18,t)}else if(t<1.8){a=b_=B[1];q=0}else if(t<2.2){a=B[1];b_=B[2];q=ss(1.8,2.2,t)}else{a=b_=B[2];q=0}return[...p,w,f,b,a,b_,q]})};
    const near=(p,x,y,z,r)=>Math.max(0,1-Math.hypot((Math.abs(p[0])-x),(p[1]-y),(p[2]-z))/r);
    const S={};
    /* ---------------- WHITE-TAILED DEER ---------------- */
    S.Deer=(D,J,k,o)=>{if(D.set){J.head.y+=.8;for(const n of['earL','earR'])J[n].y+=.8}if(!D.set){/* a shorter neck than the brick one had */D.set=1;J.head.y=16.5;J.head.z=8.5;for(const n of['earL','earR']){J[n].y=17.75;J[n].x*=1.1;J[n].z=8.6}}const m=sculptor(D,k,o.size),lower=()=>{m.warp(p=>{if(p[2]>4)p[1]-=.8*ss(12.4,16.2,p[1])});J.head.y-=.8;for(const n of['earL','earR'])J[n].y-=.8},fawn=o.fawn,back=fawn?0x9c5f34:o.doe?0x8f6440:0x86603f,mid=fawn?0xb87a48:0xa87a50,pale=0xf0e7d8,dark=0x4a3322;
     const coat=(p,a,r)=>{const u=Math.cos(a),[x,y]=p,z=p[2]>9.7?9.7+(p[2]-9.7)/.86:p[2];let c=mixc(back,mid,ss(.95,.1,u));c=mixc(0,0,0)&&lp(c,hexa(pale),ss(-.62,-.93,u)*(z<4?1:.15));if(z>5.4&&z<8.4)c=lp(c,hexa(pale),0+near(p,0,15.35,9.2,1.35)*1.1);
       if(z<-5.2)c=lp(c,hexa(pale),ss(-5.4,-6.4,z)*ss(.75,.2,u));/* face: white ring round the eye, white behind a black nose */if(z>8.6){c=lp(c,hexa(dark),ss(.55,.95,u)*ss(9,11,z)*.45);c=lp(c,hexa(pale),Math.min(1,near(p,1.05,17.25,9.62,.66)*1.7));c=lp(c,hexa(pale),ss(11.9,12.3,z)*ss(13.05,12.85,z)*.85);c=lp(c,hexa(pale),ss(-.4,-.8,u)*.9);c=lp(c,hexa(0x1b1513),ss(12.98,13.15,z))}
       const n=rnd(Math.round(x*3),Math.round(y*3),Math.round(z*3));c=c.map(v=>v*(.93+.14*n));if(fawn&&z<4.6&&z>-6&&u<.86&&u>-.2){const X=z*.86+(Math.round(y*.9)&1)*.6,q=Math.hypot((X-Math.round(X)),(y*.9-Math.round(y*.9)));c=lp(c,hexa(0xf7f0e2),ss(.36,.2,q))}return c};
     const BR=[[0,12.1,-6.75,.35,.35,.5,'rump'],[0,12.05,-6.35,1.2,1.05,1.3,'rump'],[0,11.85,-5.3,1.85,1.6,2.0,'rump'],[0,11.7,-3.9,2.0,1.62,2.15,'rump','loin',.25],[0,11.55,-2.2,1.84,1.5,1.72,'loin','rump',.35],[0,11.4,-.4,1.9,1.56,2.05,'loin','chest',.35],[0,11.3,1.4,2.0,1.72,2.65,'chest','loin',.25],[0,11.4,2.8,1.95,2.12,2.95,'chest'],[0,11.8,4.3,1.72,1.85,2.8,'chest','neck',.25],[0,12.7,5.5,1.3,1.4,2.0,'neck','chest',.35],[0,13.95,6.5,1.02,1.12,1.42,'neck'],[0,15.1,7.25,.9,.98,1.1,'neck'],[0,16.2,7.85,.99,1.05,1.1,'neck','head',.5],[0,17.08,8.75,1.14,.98,1.18,'head'],[0,17.1,9.7,1.14,.92,1.16,'head'],[0,16.76,10.6,.94,.76,.94,'head'],[0,16.4,11.5,.68,.56,.7,'head'],[0,16.12,12.28,.57,.48,.58,'head'],[0,16.02,12.75,.44,.39,.42,'head'],[0,16.0,12.94,.14,.14,.14,'head']];m.loft(BR,{seg:18,n:3,col:coat});
     for(const s of['L','R']){const e=s==='R'?1:-1,lc=(p,a,r)=>{const t=r.s,u=Math.cos(a),ins=-Math.sin(a)*e;let c=mixc(mid,back,ss(-.2,.8,u)*.6);c=lp(c,hexa(pale),ss(.2,.8,ins)*ss(.02,.3,t)*.6);c=lp(c,hexa(0xb98f68),ss(.5,.8,t)*.5);return c.map(v=>v*(.94+.12*rnd(p[0]*3|0,p[1]*3|0,p[2]*3|0)))};
      m.loft(legRings(J,'f'+s,'chest',[[-.42,.55,1.25,1.3,-.75],[-.1,.82,1.35,1.4,-.35],[.4,.8,1.05,1.15,-.12],[.85,.58,.72,.85],[1.15,.55,.6,.72],[1.55,.47,.5,.54],[1.88,.48,.52,.5],[2.05,.48,.52,.48],[2.3,.42,.44,.46],[2.75,.42,.44,.46],[2.96,.45,.48,.5]]),{seg:10,n:2,col:lc});
      m.loft(legRings(J,'h'+s,'rump',[[-.3,.6,1.5,1.6,-.75],[.05,1.0,1.95,1.75,-.35],[.5,1.02,1.65,1.6,-.1],[.92,.78,1.05,1.25],[1.3,.56,.66,.95],[1.7,.46,.52,.64],[1.96,.48,.52,.7],[2.12,.46,.5,.6],[2.45,.42,.45,.48],[2.8,.42,.45,.48],[2.97,.45,.5,.52]]),{seg:10,n:2,col:lc});
      /* cloven hooves */for(const f of['f','h']){const F=J[f+s][3];for(const q of[-1,1])m.loft([[F.x+q*.2,F.y+.05,F.z-.02,.16,.24,.26,f+s+'2'],[F.x+q*.22,F.y-.45,F.z+.16,.26,.34,.3,f+s+'2'],[F.x+q*.22,F.y-.98,F.z+.36,.27,.46,.34,f+s+'2']],{seg:7,n:1,col:()=>[34,28,26],h:0})}
      /* ears: a leaf, cupped forwards */const E=J['ear'+s],dir=unit([e*.78,.62,-.12]),fc=unit([e*.45,.0,.9]);m.loft([[0,.16,.12],[.4,.46,.14],[1,.78,.15],[1.7,.8,.13],[2.4,.5,.1],[2.9,.06,.04]].map(([t,w,d])=>[E.x+dir[0]*t-e*.1,E.y-.35+dir[1]*t,E.z-.1+dir[2]*t,w,d,d*.5,'ear'+s]),{seg:10,n:2,side:unit(cross(dir,fc)),col:(p,a,r)=>{const nrm=Math.cos(a)*(e>0?1:1);const edge=Math.abs(Math.sin(a));return lp(hexa(back),hexa(0xf2dfd0),(nrm>0?1:0)*ss(.95,.7,edge))},h:.5});
      m.ball(e*.98,17.3,9.6,.2,.31,.33,0x140d0a,'head');m.ball(e*1.15,17.42,9.74,.055,.07,.07,0xffffff,'head',0,4)}
     m.ball(0,16.14,12.85,.38,.27,.22,0x15100f,'head');
     /* the flag: one leaf, brown on top and white under, so it flashes when it goes up */
     m.loft([[0,12.5,-6.3,.5,.3,.3,'tail'],[0,12.0,-6.95,.95,.34,.34,'tail'],[0,11.1,-7.55,1.0,.34,.34,'tail'],[0,10.1,-7.95,.62,.28,.28,'tail'],[0,9.7,-8.05,.15,.12,.12,'tail']],{seg:12,n:1,h:0,col:(p,a)=>Math.cos(a)>.1?hexa(fawn?0xa8683a:0x80573a):hexa(0xfbf7ee)});
     m.studs(BR,-1.3,fawn?1:2,back);
     if(!o.doe&&!fawn)for(const e of[-1,1]){const t=(pts,r0,r1)=>m.loft(pts.map((p,i)=>{const r=r0+(r1-r0)*i/(pts.length-1);return[e*p[0],p[1]-.92,p[2]-.1,r,r,r,'head']}),{seg:7,n:2,side:[.3,.2,.93],col:(p,a,r)=>lp(hexa(0x9b7f5c),hexa(0xf1e6cf),ss(.2,1,r.s)),h:.15});
       t([[.5,18.75,8.9],[.75,19.6,8.5],[1.7,20.9,7.9],[2.75,22.2,8.4],[3.05,23.3,9.8],[2.55,23.9,11.2]],.24,.05);t([[.72,19.5,8.55],[.75,20.3,9.0],[.72,20.9,9.4]],.14,.04);t([[2.1,21.4,7.95],[2.3,22.8,7.7],[2.2,24.0,7.9]],.16,.04);t([[2.95,22.8,9.1],[3.1,24.0,9.2],[2.95,25.0,9.5]],.14,.04)}
     lower();return m.done()};
    /* ---------------- NINE-BANDED ARMADILLO ---------------- */
    S.Armadillo=(D,J,k)=>{const m=sculptor(D,k),SH=0x8b8578,LT=0xb9ad98,DK=0x57524b,SKN=0xc79f8c;const zs=[-6.9,-6.7,-6.4,-6.05,-5.7,-5.3,-4.9,-4.5,-4.1,-3.7,-3.35,-3.0,-2.7,-2.4],zb=[];for(let i=0;i<9;i++)zb.push(-2.3+i*.5);const zf=[2.3,2.65,3.0,3.4,3.75,4.1,4.45,4.8,5.15,5.5,5.8,6.1];
     const bone=z=>{const L=[['rump',-5.6],['b1',-3.6],['b2',-.8],['b3',1.8],['chest',4.4]];for(let i=0;i<4;i++)if(z<L[i+1][1]){const t=cl((z-L[i][1])/(L[i+1][1]-L[i][1]));return[L[i][0],L[i+1][0],ss(.2,.8,t)]}return['chest','chest',0]};
     const prof=z=>{const e=cl((z+7)/13.2),b=Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(.0,.06+e*.9))),.42);return[3.4*b,(3.9-1.0*ss(-2,6,z))*b,2.75*b]};
     const ring=(z,g=0)=>{const [w,u,d]=prof(z),[a,b,q]=bone(z);return[0,4.75-.15*ss(2,6,z),z,w+g,u+g,d,a,b,q]};
     const scute=(p,a,i,j,band)=>{const q=rnd(j*3.1,i*7.7,2),e=Math.abs(a)/2;let c=mixc(SH,LT,.25+.5*ss(1.1,2.0,Math.abs(a)));c=c.map(v=>v*(.92+.12*q));return c};
     const A=[-2.2,2.2],RR=[];/* the two shields are pebbled, the bands overlap like tiles */for(const z of zs)RR.push([z,0]);zb.forEach(z=>{RR.push([z,-.12],[z+.12,.2],[z+.42,.12])});for(const z of zf)RR.push([z,.05]);const PR=[-7,-6.4,-5.4,-4.2,-3,-2,-1,0,1,2,3,4,5,6].map(z=>ring(z));
     /* it draws in round the root of the tail */const END=[[0,4.7,-7.25,1.0,.62,1.0,'rump','rump',0],[0,4.74,-7.12,1.35,1.15,1.35,'rump','rump',0]];m.loft([...END,...RR.map(([z,g])=>ring(z,g))],{seg:18,n:1,arc:A,cap:false,h:0,col:(p,a,r,i,j)=>{let c=scute(p,a,i,j);const z=p[2],b=z>-2.35&&z<2.25;return hexa(b?0x9a917f:SH)}});
     /* nine bands, each lapping over the next; one stud, where a rider would sit */m.studs(PR,.1,1,0x8b8578,0,-1.2);
     /* the lip of the shell turns under */m.loft(RR.map(([z])=>{const r=ring(z);return r}),{seg:4,n:1,arc:[2.16,2.42],cap:false,h:0,col:()=>hexa(DK)});m.loft(RR.map(([z])=>ring(z)),{seg:4,n:1,arc:[-2.42,-2.16],cap:false,h:0,col:()=>hexa(DK)});
     m.loft([[0,3.8,-6.6,.8,.9,.8,'rump'],[0,3.7,-5.2,2.2,1.4,1.2,'rump'],[0,3.6,-2.8,2.55,1.6,1.4,'b1','b2',.2],[0,3.6,0,2.55,1.6,1.45,'b2'],[0,3.6,2.8,2.4,1.6,1.35,'b3','chest',.4],[0,3.8,5.2,1.85,1.8,1.2,'chest'],[0,4.2,6.6,1.2,1.4,1.0,'chest','head',.4]],{seg:12,n:2,col:(p,a)=>mixc(SKN,0x8a6e60,.4*rnd(p[0]*4|0,p[1]*4|0,p[2]*4|0)),h:.35});
     m.loft([[0,4.55,5.9,1.25,1.3,1.2,'chest','head',.5],[0,4.65,7.0,1.3,1.2,1.15,'head'],[0,4.55,7.9,1.26,1.2,1.1,'head'],[0,4.3,8.75,.98,.92,.84,'head'],[0,3.98,9.55,.64,.58,.54,'head'],[0,3.76,10.3,.44,.4,.37,'head'],[0,3.66,10.85,.38,.35,.31,'head'],[0,3.64,11.05,.2,.2,.18,'head']],{seg:12,n:3,h:.1,col:(p,a,r,i,j)=>{const u=Math.cos(a);let c=u>.25?mixc(SH,LT,.35):mixc(SKN,0xb48a78,.5*rnd(p[0]*5|0,p[1]*5|0,p[2]*5|0));if(p[2]>10.65)c=hexa(0xc98a82);return c}});
     for(const s of['L','R']){const e=s==='R'?1:-1,E=J['ear'+s];const dir=unit([e*.22,.96,-.18]),fc=unit([e*.5,.05,.86]);m.loft([[-.2,.2,.14],[.25,.36,.18],[.9,.5,.18],[1.55,.46,.13],[2.0,.26,.08],[2.2,.05,.03]].map(([t,w,d])=>[E.x+dir[0]*t,E.y+dir[1]*t-.1,E.z+dir[2]*t-.3,w,d,d*.4,'ear'+s]),{seg:10,n:2,side:unit(cross(dir,fc)),h:0,col:(p,a)=>Math.cos(a)>.05&&Math.abs(Math.sin(a))<.92?hexa(0xc89487):hexa(0x7d7168)});
      m.ball(e*1.0,4.95,8.4,.14,.2,.2,0x0e0a09,'head',0,6);m.ball(e*1.11,5.03,8.47,.04,.05,.05,0xffffff,'head',0,4);
      const lc=(p,a,r,i,j)=>mixc(0x8e8172,SKN,.35+.4*Math.max(0,-Math.sin(a)*e));
      m.loft(legRings(J,'f'+s,'chest',[[-.5,.7,.9,.9,-.5],[0,.8,.95,.95],[.6,.66,.75,.75],[1.1,.55,.6,.6],[1.7,.5,.5,.5],[2.3,.5,.52,.45],[2.9,.52,.6,.4]]),{seg:9,n:1,col:lc,h:.1});
      m.loft(legRings(J,'h'+s,'rump',[[-.4,.8,1.2,1.1,-.5],[.1,.95,1.25,1.2],[.7,.8,1.0,1.05],[1.15,.6,.7,.8],[1.75,.5,.55,.62],[2.3,.5,.56,.55],[2.9,.55,.75,.5]]),{seg:9,n:1,col:lc,h:.1});
      for(const f of['f','h']){const F=J[f+s][3];m.loft([[F.x,F.y+.35,F.z-.3,.5,.4,.35,f+s+'2'],[F.x,F.y+.02,F.z+.3,.66,.42,.42,f+s+'2'],[F.x,F.y-.12,F.z+1.0,.62,.28,.3,f+s+'2']],{seg:8,n:1,h:0,pow:.6,col:(p,a,r)=>r.s<.7?hexa(0x9a917f):hexa(0xf4f4f4)});}}
     /* the tail wears rings */const TT=['tail0','tail1','tail2','tail3','tail4'].map(n=>J[n]);const tr=[];tr.push([0,4.35,-5.9,1.15,1.15,1.15,'rump'],[0,4.2,-6.9,1.05,1.05,1.05,'rump']);[[0,.9],[.5,.78],[1,.66],[1.5,.56],[2,.46],[2.5,.37],[3,.28],[3.5,.18],[4,.06]].forEach(([t,r])=>{const i=Math.min(3,Math.floor(t)),p=lp(v3(TT[i]),v3(TT[i+1]),t-i),b='tail'+i;tr.push([p[0],p[1]+.1,p[2],r,r,r,t<.3?'rump':b,b,t<.3?.5:0])});
     /* and here the rings are round bricks */const TP=t=>{const i=Math.min(3,Math.floor(t));return lp(v3(TT[i]),v3(TT[i+1]),t-i)},tl=[[[0,4.3,-6.7],1.08,0x8b8578,'rump']];for(let i=0;i<=11;i++){const t=i*4/11;tl.push([TP(t),1.02*Math.pow(1-t/4.35,.85)+.05,i%2?0x9a917f:0x6f675c,'tail'+Math.min(3,Math.floor(t+.01))])}m.beads(tl,{neck:.78});
     for(const s of['L','R']){const e=s==='R'?1:-1;for(const f of['f','h']){const Q=J[f+s];}}
     return m.done()};
    /* ---------------- VIRGINIA OPOSSUM ---------------- */
    S.Possum=(D,J,k)=>{const m=sculptor(D,k),GR=0x8f8b86,LG=0xd6d1c8,WH=0xf6f1e8,DK=0x35302e,PK=0xe0a6a0;
     const body=(p,a,r)=>{const u=Math.cos(a),n=rnd(p[0]*4|0,p[1]*4|0,p[2]*3|0);let c=mixc(0x6d6966,LG,ss(.9,-.6,u)*.55+.5*n*n);if(p[2]>3.6)c=lp(c,hexa(WH),ss(3.6,5.0,p[2]));
       if(p[2]>5){c=lp(c,hexa(0x57504c),Math.min(1,near(p,.62,5.42,7.1,.75)*1.5));c=lp(c,hexa(0x8b827b),ss(.86,.98,u)*ss(8.6,5.6,p[2])*.6);c=lp(c,hexa(PK),ss(9.55,9.85,p[2]))}return c};
     /* long guard hairs: the outline is ragged */const rag=(r,a,j,i)=>{const z=r[2],q=ss(4.2,2.8,z)*ss(-5.6,-4.4,z);return q*.05*rnd(j*1.7,i*2.3,5)};
     const PB=[[0,4.7,-5.75,.45,.5,.5,'rump'],[0,4.75,-5.3,1.35,1.4,1.3,'rump'],[0,4.8,-4.1,2.05,2.25,2.05,'rump'],[0,4.85,-2.7,2.3,2.65,2.7,'rump','loin',.5],[0,4.9,-1.1,2.3,2.7,2.85,'loin','chest',.25],[0,4.75,.6,2.08,2.35,2.6,'chest','loin',.35],[0,4.5,2.2,1.75,1.8,1.9,'chest'],[0,4.45,3.5,1.45,1.55,1.5,'chest','head',.25],[0,4.7,4.6,1.35,1.35,1.2,'head','chest',.35],[0,4.95,5.7,1.35,1.2,1.05,'head'],[0,4.9,6.7,1.1,.95,.8,'head'],[0,4.68,7.7,.76,.66,.5,'head'],[0,4.45,8.7,.5,.45,.36,'head'],[0,4.3,9.5,.36,.34,.3,'head'],[0,4.25,9.95,.27,.26,.24,'head'],[0,4.25,10.12,.1,.1,.1,'head']];m.loft(PB,{seg:18,n:4,col:body,bump:rag});
     m.studs(PB,-1.4,1,0x8f8b86,0,-1.4);
     
     m.ball(0,4.36,9.98,.3,.24,.22,0xe58f8c,'head',0,6);
     /* a jaw that opens, and what is in it */m.loft([[0,3.95,4.9,.8,.35,.5,'jaw'],[0,3.92,5.9,.86,.3,.5,'jaw'],[0,3.92,7.0,.66,.24,.4,'jaw'],[0,3.93,8.1,.42,.18,.28,'jaw'],[0,3.95,9.0,.26,.12,.18,'jaw'],[0,3.96,9.3,.08,.05,.06,'jaw']],{seg:10,n:2,col:(p,a)=>Math.cos(a)>.35?hexa(0xc4646a):hexa(WH)});for(const e of[-1,1])for(let i=0;i<4;i++){const z=6.4+i*.78,w=(.62-.1*i)*.82,L=i===3?.42:.26;m.loft([[e*w,4.02,z,.15,.15,.15,'jaw'],[e*w,4.02+L,z,.06,.06,.06,'jaw']],{seg:4,n:1,col:()=>[250,246,232],h:0});m.loft([[e*(w+.02),4.18,z+.36,.15,.15,.15,'head'],[e*(w+.02),4.18-(i===3?.44:.26),z+.36,.06,.06,.06,'head']],{seg:4,n:1,col:()=>[250,246,232],h:0})}
     for(const s of['L','R']){const e=s==='R'?1:-1,E=J['ear'+s],dir=unit([e*.55,.82,-.15]),fc=unit([e*.42,.05,.9]);m.loft([[-.15,.3,.14],[.25,.55,.18],[.75,.7,.17],[1.2,.6,.12],[1.55,.3,.07],[1.68,.05,.03]].map(([t,w,d])=>[E.x+dir[0]*t-e*.15,E.y+dir[1]*t-.25,E.z+dir[2]*t-.2,w,d,d*.4,'ear'+s]),{seg:12,n:2,side:unit(cross(dir,fc)),h:0,col:(p,a,r)=>lp(hexa(0x201c1c),hexa(0xf0c9c2),ss(.78,.95,r.s))});
      m.ball(e*.72,5.36,7.0,.19,.23,.22,0x0c0808,'head',0,7);m.ball(e*.86,5.46,7.1,.055,.06,.06,0xffffff,'head',0,4);
      
      const lc=(p,a,r)=>r.s>.84?hexa(PK):mixc(0x5a5552,DK,ss(.1,.5,r.s)).map(v=>v*(.85+.35*rnd(p[0]*5|0,p[1]*5|0,p[2]*5|0)));
      m.loft(legRings(J,'f'+s,'chest',[[-.55,.7,.95,.9,-.5],[0,.8,.95,.9,-.15],[.6,.6,.68,.68],[1.1,.44,.48,.5],[1.7,.34,.36,.36],[2.3,.3,.32,.3],[2.9,.32,.36,.3]]),{seg:9,n:2,col:lc});
      m.loft(legRings(J,'h'+s,'rump',[[-.5,.8,1.3,1.15,-.55],[.05,1.0,1.35,1.2,-.2],[.6,.86,1.05,1.0],[1.1,.56,.66,.72],[1.7,.38,.42,.5],[2.3,.34,.38,.38],[2.9,.36,.46,.36]]),{seg:9,n:2,col:lc});
      /* pink hands, thumbs out */for(const f of['f','h']){const F=J[f+s][3];m.loft([[F.x,F.y+.3,F.z-.25,.4,.34,.3,f+s+'2'],[F.x,F.y,F.z+.3,.6,.32,.32,f+s+'2'],[F.x,F.y-.12,F.z+.95,.56,.2,.22,f+s+'2']],{seg:8,n:1,h:0,pow:.6,col:()=>hexa(PK)});}}
     const TT=[0,1,2,3,4,5,6].map(i=>J['tail'+i]),tr=[];[[0,.62],[.4,.5],[1,.42],[2,.35],[3,.28],[4,.22],[5,.16],[5.6,.1],[6,.04]].forEach(([t,r])=>{const i=Math.min(5,Math.floor(t)),p=lp(v3(TT[i]),v3(TT[i+1]),t-i),b='tail'+i;tr.push([p[0],p[1],p[2],r,r,r,t<.3?'rump':b,b,t<.3?.5:0])});const TP=t=>{const i=Math.min(5,Math.floor(t));return lp(v3(TT[i]),v3(TT[i+1]),t-i)},tl=[[[0,4.72,-5.15],.86,0x454143,'rump']];for(let i=0;i<=14;i++){const t=i*6/14;tl.push([TP(t),.56*Math.pow(1-t/6.6,.8)+.04,i<3?0x454143:0xe0a6a0,'tail'+Math.min(5,Math.floor(t+.01))])}m.beads(tl,{neck:.72});return m.done()};
    /* ---------------- THE BABOON FROM THE SHELF: grey, a black mask, a white muzzle, a long cream beard ---------------- */
    S.Baboon=(D,J,k)=>{const m=sculptor(D,k),GR=0x8a8d94,LG=0xb4b7bb,DK=0x666970,MK=0x16151a,WH=0xf1ede4,CR=0xeadfc2;
     const fur=(p,a,r)=>{const u=Math.cos(a),n=rnd(p[0]*3|0,p[1]*3|0,p[2]*3|0);let c=mixc(DK,LG,.35+.4*ss(.9,-.5,u)*.6+.28*n);if(p[2]>4.2)c=lp(c,hexa(LG),.25);return c};
     /* the cape over his shoulders is ragged and long */const cape=(r,a,j,i)=>{const z=r[2],q=ss(-1.5,.6,z)*ss(5.4,4.2,z);return q*.06+.03*rnd(j,i,9)};
     const BB=[[0,8.3,-5.2,.5,.5,.6,'rump'],[0,8.05,-4.7,1.35,1.2,1.4,'rump'],[0,7.75,-3.6,1.75,1.6,1.75,'rump'],[0,7.6,-2.2,1.65,1.55,1.75,'loin','rump',.4],[0,7.5,-.6,1.75,1.7,1.95,'loin','chest',.45],[0,7.45,1.0,2.05,2.05,2.25,'chest'],[0,7.5,2.5,2.1,2.25,2.2,'chest'],[0,7.7,3.6,1.6,1.75,1.65,'chest','head',.35],[0,8.0,4.5,1.4,1.4,1.35,'head','chest',.3]];m.loft(BB,{seg:18,n:3,col:fur,bump:cape});
     m.studs(BB,-.35,2,0x8a8d94);
     for(const e of[-1,1]){const s=e>0?'R':'L',F=J['f'+s],H=J['h'+s];}
     /* head: a heavy brow, eyes set close, a long square muzzle */const face=(p,a,r)=>{const u=Math.cos(a),z=p[2];let c=fur(p,a,r);const mk=ss(.2,.28,Math.max(near(p,.75,8.9,6.8,1.2),near(p,1.45,8.75,6.2,1.0)));c=lp(c,hexa(MK),mk);c=lp(c,hexa(WH),ss(7.02,7.2,z-.35*Math.max(0,u)+.1));if(u<-.35&&z>5.9)c=lp(c,hexa(WH),ss(5.9,6.4,z)*(1-mk));if(z>8.9&&u>-.2)c=lp(c,hexa(0x2f292b),ss(9.0,9.2,z));if(z>7.1&&u<-.9)c=hexa(0x8a3b41);return c};
     m.loft([[0,8.25,4.1,1.3,1.3,1.3,'head','chest',.25],[0,8.6,4.8,2.05,1.7,1.85,'head'],[0,8.75,5.6,2.12,1.62,1.95,'head'],[0,8.7,6.3,1.72,1.34,1.7,'head'],[0,8.3,6.85,1.24,1.02,.86,'head'],[0,7.85,7.4,.98,.8,.48,'head'],[0,7.62,8.1,.88,.68,.3,'head'],[0,7.5,8.8,.82,.62,.2,'head'],[0,7.42,9.2,.58,.46,.18,'head'],[0,7.4,9.34,.16,.16,.12,'head']],{seg:16,n:4,col:face,h:(p)=>p[2]>6.9?.25:1});
     /* brow */m.loft([[-1.5,9.35,6.2,.16,.22,.2,'head'],[-.8,9.62,6.74,.2,.24,.2,'head'],[0,9.4,6.86,.16,.2,.18,'head'],[.8,9.62,6.74,.2,.24,.2,'head'],[1.5,9.35,6.2,.16,.22,.2,'head']],{seg:8,n:2,side:[0,0,1],col:()=>hexa(DK),h:.8});
     for(const e of[-1,1])m.ball(e*.2,7.66,9.26,.11,.09,.08,0x0a0808,'head',0,5);
     /* a jaw of his own, for yawning: the teeth are the point of it */m.loft([[0,7.8,5.7,.7,.1,.7,'jaw'],[0,7.75,6.3,.98,.08,1.0,'jaw'],[0,7.64,6.95,.95,.06,.9,'jaw'],[0,7.46,7.7,.81,.05,.74,'jaw'],[0,7.4,8.4,.74,.05,.62,'jaw'],[0,7.36,8.85,.58,.05,.5,'jaw'],[0,7.3,9.06,.14,.05,.2,'jaw']],{seg:12,n:2,h:.3,col:(p,a,r)=>Math.cos(a)>.15?hexa(0xa94a50):lp(fur(p,a,r),hexa(WH),ss(6.2,6.9,p[2]))});for(const e of[-1,1]){const t=(z,x,y,L,b,r)=>m.loft([[e*x,y,z,r,r,r,b],[e*x,y+L*.6,z+.03,r*.7,r*.7,r*.7,b],[e*x,y+L,z,.02,.02,.02,b]],{seg:6,n:1,h:0,col:()=>[252,244,220]});t(8.5,.52,7.4,-.62,'head',.13);t(8.72,.42,7.36,.42,'jaw',.11);for(let q=0;q<3;q++)t(8.95-q*.02,.1+q*.13,7.4,-.16,'head',.07)}
     for(const s of['L','R']){const e=s==='R'?1:-1,E=J['ear'+s];m.ball(e*.8,8.98,7.12,.5,.5,.25,0xf5a83a,'head',0,12);m.ball(e*.8,8.98,7.31,.28,.3,.11,0x0a0707,'head',0,10);m.ball(e*.88,9.12,7.4,.11,.11,.05,0xffffff,'head',0,6);
      m.loft([[-.1,.3,.12],[.2,.46,.16],[.6,.5,.14],[.95,.34,.1],[1.1,.06,.04]].map(([t,w,d])=>[E.x*.84+e*t*.8,E.y-.35+t*.5,E.z-.3-t*.15,w,d,d*.5,'ear'+s]),{seg:10,n:2,side:[0,-.4*e*0+.3,.95],h:.2,col:()=>hexa(0x4a4348)});
      const lc=(p,a,r)=>{const n=rnd(p[0]*4|0,p[1]*4|0,p[2]*4|0);return r.s>.86?hexa(0x2c282c):mixc(DK,LG,.3+.4*n+.15*Math.cos(a))};
      m.loft(legRings(J,'f'+s,'chest',[[-.4,.75,1.2,1.15,-.55],[-.05,.95,1.25,1.2,-.2],[.4,.8,.95,.95],[.85,.58,.66,.7],[1.1,.54,.6,.66],[1.5,.5,.54,.56],[1.85,.4,.42,.42],[2.2,.36,.38,.36],[2.9,.38,.42,.34]]),{seg:10,n:2,col:lc});
      m.loft(legRings(J,'h'+s,'rump',[[-.35,.8,1.4,1.3,-.5],[.05,1.05,1.5,1.35,-.2],[.5,.92,1.2,1.15],[.95,.68,.82,.86],[1.35,.5,.58,.66],[1.8,.38,.44,.48],[2.2,.36,.42,.4],[2.9,.4,.52,.38]]),{seg:10,n:2,col:lc});
      for(const f of['f','h']){const F=J[f+s][3];m.loft([[F.x,F.y+.75,F.z-.05,.42,.4,.4,f+s+'2'],[F.x,F.y+.25,F.z+.05,.5,.45,.45,f+s+'2'],[F.x,F.y-.04,F.z+.6,.6,.3,.28,f+s+'2'],[F.x,F.y-.12,F.z+1.35,.52,.18,.2,f+s+'2']],{seg:8,n:1,h:0,pow:.6,col:()=>hexa(0x1b1b1d)});}}
     /* the beard: one piece, clipped on under the chin, three locks cut into it */
     m.loft([[0,7.3,7.0,1.15,.85,.75,'beard'],[0,6.6,7.15,1.5,1.05,.8,'beard'],[0,5.7,7.1,1.42,1.0,.75,'beard'],[0,4.8,6.95,1.1,.85,.65,'beard'],[0,4.0,6.8,.7,.62,.5,'beard'],[0,3.45,6.7,.25,.25,.22,'beard']],{seg:16,n:2,h:0,bump:(r,a)=>.11*Math.cos(a*6)*r[3],col:()=>hexa(0xeadfc2)});
     const TT=[0,1,2,3,4].map(i=>J['tail'+i]),tr=[];[[0,.5],[.5,.42],[1,.38],[2,.34],[3,.3],[3.6,.34],[3.85,.4],[4,.1]].forEach(([t,r])=>{const i=Math.min(3,Math.floor(t)),p=lp(v3(TT[i]),v3(TT[i+1]),t-i),b='tail'+i;tr.push([p[0],p[1]-.1,p[2],r,r,r,t<.3?'rump':b,b,t<.3?.5:0])});const TP=t=>{const i=Math.min(3,Math.floor(t));return lp(v3(TT[i]),v3(TT[i+1]),t-i)},tl=[[[0,8.2,-4.75],.62,0x63666e,'rump']];for(let i=0;i<=11;i++){const t=i*4/11;tl.push([TP(t),i>9?.56:i>8?.46:.5-.013*i,i>8?0x2c282c:0x8a8d94,'tail'+Math.min(3,Math.floor(t+.01))])}m.beads(tl,{neck:.72});
     /* what he sits on */for(const e of[-1,1])m.ball(e*.6,7.7,-4.95,.5,.6,.3,0xb9746f,'rump',0,7);
     m.keep('can');return m.done()};
    return S})();

   const KIND={
    /* how each one is timed. walk: which foot when (hind left, front left, hind right, front right), how long it stays down. run: the same at speed */
    Deer:{d:0,mass:1.35,run:7.4,walk:1.15,L:1.55,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.44,.06,.52]},duty:[.64,.5,.24],to:[1.7,2.9,3.6,5.2],stride:[1.35,.44],hi:[.12,.2,.34],spine:['rump','loin','chest'],tail:['tail']},
    Armadillo:{d:1,mass:.55,run:3.9,walk:.42,L:.8,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.5,.1,.6]},duty:[.62,.5,.36],to:[2.2,4,7,11],stride:[1.7,.5],hi:[.16,.22,.3],spine:['rump','b1','b2','b3','chest'],tail:['tail0','tail1','tail2','tail3']},
    Possum:{d:2,mass:.5,run:2.3,walk:.36,L:.7,off:{walk:[0,.3,.5,.8],trot:[0,.5,.5,0],run:[0,.5,.5,0]},duty:[.68,.52,.42],to:[2.4,4.2,20,30],stride:[1.7,.42],hi:[.16,.2,.24],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3','tail4','tail5']},
    /* the two off the shelf: a grey baboon with a beard, and three horns' worth of bones with somebody riding it */
    Baboon:{d:3,mass:.95,run:5.2,walk:1.15,L:1.25,off:{/* as the olive baboon walks on film: the opposite hand follows each foot, one round in 1.1 s */walk:[0,.75,.5,.25],trot:[0,.5,.5,0],run:[0,.5,.08,.58]},duty:[.62,.5,.34],to:[2.4,3.8,4.8,7],stride:[1.3,.42],hi:[.14,.2,.28],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3']},
    Triceratops:{d:4,mass:2.6,run:5.6,walk:.9,L:2.3,off:{walk:[0,.25,.5,.75],trot:[0,.5,.5,0],run:[0,.5,.1,.6]},duty:[.68,.54,.4],to:[2,3.4,5,8],stride:[1.4,.44],hi:[.12,.18,.24],spine:['rump','loin','chest'],tail:['tail0','tail1','tail2','tail3','tail4','tail5']}};
   const t1=new V(),t2=new V(),t3=new V(),t4=new V(),t5=new V(),t6=new V(),b4=new V(),b5=new V(),b6=new V(),A1=new M4(),A2=new M4(),EU=new T.Euler(),q1=new T.Quaternion(),q2=new T.Quaternion();
   const basis=(m,p,q,x)=>{b5.copy(q).sub(p).normalize();b4.copy(x).addScaledVector(b5,-x.dot(b5)).normalize();b6.copy(b4).cross(b5);return m.makeBasis(b4,b5,b6)};
   /* carry a rest bone p>q onto P>Q */
   const bone=(m,p,q,P,Q,x)=>{basis(A1,p,q,t6.set(1,0,0));basis(A2,P,Q,x);A1.transpose();m.multiplyMatrices(A2,A1);const e=m.elements;e[12]=P.x-p.x*e[0]-p.y*e[4]-p.z*e[8];e[13]=P.y-p.x*e[1]-p.y*e[5]-p.z*e[9];e[14]=P.z-p.x*e[2]-p.y*e[6]-p.z*e[10]};
   const about=(m,j,x,y,z)=>{EU.set(x,y,z,'YXZ');m.makeRotationFromEuler(EU);const e=m.elements;e[12]=j.x-j.x*e[0]-j.y*e[4]-j.z*e[8];e[13]=j.y-j.x*e[1]-j.y*e[5]-j.z*e[9];e[14]=j.z-j.x*e[2]-j.y*e[6]-j.z*e[10];return m};
   const all=[];
   const make=(name,X,Z,o={})=>{
    const K=KIND[name],D=DATA[K.d],J=D.J,size=o.size||1,k=D.k*size,deer=K.d===0,dillo=K.d===1,poss=K.d===2,bab=K.d===3,trike=K.d===4,a=specimen(name,X,Z,K.L*size,1),g=a.root,P=g.position;
    const gi=n=>D.g.indexOf(n),WB=Array.from({length:NB},()=>new M4()),mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,shininess:26,specular:0x3a3730});const soft=!!COAT[name],inj=soft?inject2:inject;if(soft){mat.flatShading=true;mat.shininess=70;mat.specular.setHex(0x262626);mat.userData.pal=api.plastic.pal[o.fawn?'Fawn':name]}mat.onBeforeCompile=soft?(q=>{q.pal=mat.userData.pal;inj(WB,1)(q)}):inj(WB,1);mat.customProgramCacheKey=()=>soft?'wildS':'wild';a.mat=mat;
    const key=K.d+(o.doe?'d':'')+(o.fawn?'f':''),G=make.G[key]??=soft?COAT[name](D,J,D.k,o):geo(D,o.doe||o.fawn?gi('antler'):-1,o.fawn?{[0xA9764B]:0xB07A4A,[D.c.spot]:0xF2F0E8}:null);
    const mesh=new T.Mesh(G,mat);mesh.name=soft?name+' • one coat':name+' / '+D.parts+' LDraw pieces';mesh.scale.setScalar(k*.005);mesh.castShadow=mesh.receiveShadow=true;const dep=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});dep.onBeforeCompile=inj(WB);dep.customProgramCacheKey=()=>soft?'wildSD':'wildD';mesh.customDepthMaterial=dep;g.add(mesh);
    const legs=[['hL',0],['fL',1],['hR',2],['fR',3]].map(([n,i])=>{const [A,B,C,E]=J[n];return{n,i,front:n[0]==='f',side:n[1]==='R'?1:-1,A,B,C,D:E,ab:A.distanceTo(B),bc:B.distanceTo(C),m:[gi(n+'0'),gi(n+'1'),gi(n+'2')],w:new V(),from:new V(),down:null,k:1,ready:true,p:new V(),kn:new V(),ho:new V(),hi_:new V()}});
    const legH=J.fL[0].y*k,HIP=J.rump,HL=J.hL[0],SL=J.fL[0],SP=K.spine,nS=SP.length-1,iS=SP.map(gi),iN=gi('neck'),iH=gi('head'),iJ=gi('jaw'),iE=[gi('earL'),gi('earR')],iBd=gi('beard'),iCn=gi('can'),iRd=gi('rider'),iT=K.tail.map(gi),jT=K.tail.map(n=>J[n]);
    /* the pose: each number eases to what the moment asks of it */
    const Q={hip:0,sh:0,neck:0,head:0,yaw:0,tilt:0,arch:0,bend:0,roll:0,tail:0,wag:0,curl:0,ears:0,earY:0,jaw:0,fz:0,paw:0,stamp:0,up:0,limp:0},W={...Q},vQ={...Q},RATE={hip:70,sh:70,neck:42,head:80,yaw:40,tilt:60,arch:60,bend:40,roll:46,tail:120,wag:90,curl:26,ears:160,earY:90,jaw:200,fz:60,paw:120,stamp:300,up:46,limp:60};
    let last=-1,ph=Math.random(),vf=0,act='',actT=0,actD=0,forced=0,init=false,yawW=0,LP=new V(),still=0,look=0,lookT=0,tick=0,wary=0,flee=0,fx=0,fz=0,dead=0,puffT=0,runT=0,fade=0;const lag=[0,0,0,0,0,0,0,0,0,0,0,0,0,0],old=WB.map(()=>new M4());
    Object.assign(a,{quad:true,wild:name,h:0,run:K.run*(o.fawn?.82:1),yaw:R(-3,3),mass:K.mass*size,leap:null,muzzle:null});g.rotation.y=a.yaw;
    const ACT=deer?{graze:6,listen:2.2,groom:1.3,drink_:2,rest:o.fawn?1.6:.7}:dillo?{root:6,dig:3,stand:1.4}:bab?{sit:7,scratch:2,listen:1,yawn:1.6}:trike?{sway:4,toss:1.4,listen:1}:{sniff:5,listen:1.2,wash:2};
    const LONG={graze:[7,16],listen:[2.4,5],groom:[3,5],rest:[14,26],root:[3,7],dig:[2.6,5],stand:[2.4,4],sniff:[3,7],wash:[4,7],threat:[2.6,3.6],dead:[9,15],wake:[3.4,3.4],stamp:[2.4,3.4],hunch:[2.5,4],sit:[6,11],scratch:[3,4.5],yawn:[3.6,3.6],drink_:[7,11],beg:[3.4,3.4],drink:[6.2,6.2],point:[5,5],sway:[4,8],toss:[1.8,1.8]};
    const led=()=>!api.wildFar?.(a),go_=(n,t)=>{act=n;actT=0;actD=t??R(...LONG[n]);a.wait=Math.max(a.wait,actD+.2);if(led())say('act',n,actD)};a.puppet=(n,d)=>{if(!(n in LONG))return;act=n;actT=0;actD=d;dead=n==='dead'||n==='wake'?1:0};
    const choose=()=>{if(!led()){act='';return}let s=0;for(const n in ACT)if(n!==act)s+=ACT[n];let r=Math.random()*s;for(const n in ACT)if(n!==act&&(r-=ACT[n])<=0){go_(n);return}go_(Object.keys(ACT)[0])};
    a.show=n=>{if(n in LONG){go_(n,8);a.speed=vf=0;still=1;a.tx=P.x;a.tz=P.z}};a.acts=Object.keys(LONG).filter(n=>n in ACT||(poss?['threat','dead'].includes(n):deer?n==='stamp':n==='hunch'));
    const say=(n,...r)=>{try{api.wildSay?.(a,n,...r)}catch{}};
    const spread=(x,z)=>{for(const b of all)if(b!==a&&b.wild==='Deer'&&deer&&!b.drive&&b.root.position.distanceTo(P)<16)b.warned?.(x,z)};
    a.warned=(x,z)=>{if(flee<=0&&!dead){fx=x;fz=z;setTimeout(()=>{if(!a.drive&&flee<=0){flee=R(2.6,3.8);say('flee')}},R(60,420))}};
    /* knocked down, or frightened past bearing: the possum does not decide this, it happens to it */
    const faint=()=>{if(!poss||dead)return;dead=1;go_('dead');a.speed=0;say('faint')};a.faint=faint;
    a.isDead=()=>!!dead;
    /* JUMP, when you are the animal, is the thing the animal is known for */
    a.trick=()=>{a.gripped=true;if(a.leap)return true;if(poss){if(dead){if(act==='dead')go_('wake')}else faint();return true}
     if(trike){go_('toss');say('horns');return true}a.leap={y:.01,vy:deer?5.4:bab?5.6:4.7,vx:S(a.yaw)*Math.max(a.speed,deer?2.4:0),vz:CO(a.yaw)*Math.max(a.speed,deer?2.4:0),own:1};say('jump');return true};
    const gnd=(x,z)=>a.flat?a.flat(x,z):a.seat?a.seat.y:(()=>{if(!api.foot||a.gy===undefined)return ground(x,z);const y=api.foot(x,z,a.gy);return y<a.gy-.5?a.gy:y})()+(a.lift||0);
    a.go=(t,dt,alert)=>{
     const dr=a.drive,mine=led();if(dr)dr.alive=true;if(dr||!mine){alert=false;a.fear=0;flee=0;wary=0}if(!mine&&dr&&dr.s>.1&&act!=='wake'&&act!=='drink'&&act!=='graze'&&act!=='root'&&act!=='sniff'){act='';dead=0}
     if(api.foot&&(a.gy===undefined||Math.abs(P.y-(a.leap?.y||0)-a.gy)>.9))a.gy=api.foot(P.x,P.z,P.y);
     /* what is out there: how near, how fast */
     let th=null,near=99,quick=0;if(!dr&&mine&&api.threat&&(tick%4===0||a.th)){th=a.th=tick%4===0?api.threat(P.x,P.z,a):a.th;if(th){near=th.d;quick=th.v}}
     if(!dr&&mine&&!a.leap&&!a.seat&&!a.actor?.rider&&!a.actor?.rag){
      if(deer&&!dead){if(flee<=0){if(near<2.6+quick*.42||alert){flee=R(2.4,3.6);fx=th?th.x:P.x-S(a.yaw);fz=th?th.z:P.z-CO(a.yaw);say('flee');spread(fx,fz)}else if(near<9+quick*.5){if(act!=='stamp'&&act!=='alert'&&wary<=0){go_(Math.random()<.55?'stamp':'listen');wary=R(5,9);fx=th.x;fz=th.z}}}else if(th&&near<11){fx=th.x;fz=th.z;flee=Math.max(flee,.8)}}
      if(dillo&&flee<=0&&(alert||near<1.7+quick*.32)){fx=th?th.x:P.x;fz=th?th.z:P.z;a.leap={y:.01,vy:R(4.1,4.9),vx:0,vz:0};flee=R(2.2,3.4);say('jump')}
      if(poss){if(!dead&&act!=='threat'&&wary<=0&&(near<3.4+quick*.2||alert)){go_('threat');wary=8;fx=th?th.x:P.x+S(a.yaw);fz=th?th.z:P.z+CO(a.yaw);say('hiss')}else if(act==='threat'&&(near<1.7||alert&&quick>1))faint();else if(act==='threat'&&actT>actD-.1){if(near<4)faint();else{flee=2.4}}}
     }
     if(!dr||dr.s<.05)a.gripped=false;if(mine&&dr&&dr.s>.08&&!a.gripped&&dead&&act==='dead')go_('wake');
     if(flee>0)flee-=dt;if(wary>0)wary-=dt;
     /* whatever it was sitting down to do, it gets up from before it goes anywhere */
     if(dr&&dr.s>.08&&act&&act!=='wake'&&act!=='dead'&&act!=='walk'&&act!=='run'){act='';actT=0}
     let dir=a.yaw,want=0;
     if(a.frozen){a.speed=0;act='';g.rotation.set(0,a.yaw,0);P.y=a.gy??P.y;a.pose(t);return}
     if(dr){dir=dr.h;want=act==='wake'||dead?0:dr.s*a.run*(a.skate?1.6:1)*(.3+.7*Math.max(0,CO(wrap(dir-a.yaw))))}
     else if(a.order&&mine){/* somewhere to be */const o_=a.order,D_=Math.hypot(o_.x-P.x,o_.z-P.z),far=D_>(a.speed>.3?o_.r*.8:o_.r);dir=far?Math.atan2(o_.x-P.x,o_.z-P.z):o_.face?Math.atan2(o_.face.x-P.x,o_.face.z-P.z):a.yaw;want=far?Math.min(a.run*(o_.run||.5),.5+D_*.9):0;if(!far&&Math.abs(wrap(dir-a.yaw))<.1)dir=a.yaw;if(far)act='';else if(o_.act&&act!==o_.act&&!(act==='drink'))go_(o_.act)}
     else if(!dead&&!a.seat&&mine){
      if(flee>0){dir=Math.atan2(P.x-fx,P.z-fz)+(deer?.35*S(t*1.7+a.phase):dillo?.7*S(t*4+a.phase):0);const hx=a.homeX-P.x,hz=a.homeZ-P.z,hd=Math.hypot(hx,hz);if(hd>20)dir+=wrap(Math.atan2(hx,hz)-dir)*cl((hd-20)/14);want=a.run*(poss?.9:.96);act='run';if(flee<dt*1.5&&deer){go_('listen',R(2.5,4));wary=2}}
      else if(act==='threat'||act==='stamp'||(act==='listen'&&wary>0)){dir=Math.atan2(fx-P.x,fz-P.z);want=0;const e=wrap(dir-a.yaw);if(Math.abs(e)>.25&&act!=='threat')dir=a.yaw+e*.4}
      else if(!far_()){}
      else{const ax=a.tx-P.x,az=a.tz-P.z,D_=Math.hypot(ax,az);if(a.wait>0){a.wait-=dt;/* grazing and rooting go forward a step at a time */if((act==='graze'||act==='root'||act==='sniff')&&fr(actT*(deer?.13:.3))<(deer?.16:.55)){want=K.walk*(deer?.42:.62);dir=a.yaw+(dillo?.9*S(actT*2.1+a.phase):.25*S(actT*.4+a.phase))*dt*14*.12}}else if(D_>.5){dir=Math.atan2(ax,az);want=Math.min(D_*1.4,K.walk*(deer?1:1.25));act='walk'}else{let x,z,n=0;do{x=a.homeX+R(-9,9);z=a.homeZ+R(-9,9)}while(n++<6&&o.ok&&!o.ok(x,z));if(o.follow&&Math.random()<.75){const f=o.follow.root.position;x=f.x+R(-2.6,2.6);z=f.z+R(-2.6,2.6)}a.tx=x;a.tz=z;choose()}}
     }
     if(!dr&&act==='walk'&&a.wait>0)act='';
     const e=wrap(dir-a.yaw),tr=(dr||flee>0?(deer?6.5:9):poss?2.4:3.4);a.yaw+=cl(e*tr,-7,7)*dt*(a.leap?.3:1);
     if(!dr)want*=Math.max(flee>0?.35:.1,CO(e));a.speed+=(want-a.speed)*Math.min(1,dt*(flee>0||dr?(deer?5.5:8):3.6));if(!want&&a.speed<.03)a.speed=0;
     let vx=S(a.yaw)*a.speed,vz=CO(a.yaw)*a.speed;const U=a.leap;
     if(U?.clm){U.vx=U.vz=0;U.vy=3.3+11*dt}if(U){U.vy=a.wing?Math.max(-2.2,U.vy-(U.vy<0?3.4:6)*dt):U.vy-11*dt;U.y+=U.vy*dt;vx=U.vx||0;vz=U.vz||0;if(U.y<=0&&U.vy<0){a.leap=null;init=false;vQ.hip=vQ.sh=7*(deer?1:.5);say('land')}}
     P.x+=vx*dt;P.z+=vz*dt;
     if(api.clearBody&&!(U&&(U.y>.8||U.clm))&&!(a.gy>ground(P.x,P.z)+1.2)){const q=api.clearBody(P.x,P.z,deer?.3*size:.17);if(flee<=0&&!dr&&Math.hypot(q[0]-P.x,q[1]-P.z)>.02&&a.wait<=0&&a.speed>.1){a.wait=.1;a.tx=P.x;a.tz=P.z}P.x=q[0];P.z=q[1]}
     if(api.foot&&!a.seat){const g0=a.gy??ground(P.x,P.z),L=a.leap,H=g0+(L?Math.max(L.y,0):0),y=api.foot(P.x,P.z,H-(L?.12:0));if(L){L.y+=g0-y;if(L.clm&&H>L.clm+.1){L.clm=0;L.vy=2.6;L.vx=S(a.yaw)*3;L.vz=CO(a.yaw)*3}}else if(y<g0-.45)a.leap={y:g0-y,vy:0,vx,vz};a.gy=y}
     g.rotation.order=U?.clm?'YXZ':'XYZ';g.rotation.set(U?.clm?-1.2:0,a.yaw,0);a.pose(t)};
    const far_=()=>true;
    /* a bone whose far end would be under the ground is turned about its near end until it lies on top */
    const TZ=J['tail'+iT.length]||new V(0,jT[0].y-1.6,jT[0].z-3.6),d0=new V(),d1=new V(),j0=new V(),qq=new T.Quaternion(),M_=new M4();
    const rest_=(m,p,q,r)=>{j0.copy(p).applyMatrix4(m);d0.copy(q).applyMatrix4(m);const Y=a.airborne?0:g.rotation.y,cy=CO(Y),sy=S(Y),f=(gnd(P.x+k*(d0.x*cy+d0.z*sy),P.z+k*(d0.z*cy-d0.x*sy))-P.y)/k+r;if(a.airborne||d0.y>=f)return;d0.sub(j0);const l=d0.length(),y=cl((f-j0.y)/l,-.95,.95),h=Math.hypot(d0.x,d0.z)||1e-3,w=Math.sqrt(1-y*y)*l/h;d1.set(d0.x*w,y*l,d0.z*w).normalize();qq.setFromUnitVectors(d0.normalize(),d1);M_.makeRotationFromQuaternion(qq);const e=M_.elements;e[12]=j0.x-(e[0]*j0.x+e[4]*j0.y+e[8]*j0.z);e[13]=j0.y-(e[1]*j0.x+e[5]*j0.y+e[9]*j0.z);e[14]=j0.z-(e[2]*j0.x+e[6]*j0.y+e[10]*j0.z);if(j0.y<f-r*.5)e[13]+=f-r*.5-j0.y;m.premultiply(M_)};
    a.pose=t=>{
     const dt=last<0?0:Math.min(.05,Math.max(0,t-last));last=t;tick++;actT+=dt;
     const off_=a.airborne||a.actor?.recover>0,leap=a.leap?.y||0,air=off_||leap>.02,Y=off_?0:g.rotation.y,cy=CO(Y),sy=S(Y);
     if(!init||P.distanceToSquared(LP)>4){init=true;for(const l of legs)l.down=null}LP.copy(P);
     vf+=(a.speed/k-vf)*Math.min(1,dt*14);const LH=J.fL[0].y,v=air?0:vf,n=v/LH,mov=!a.skate&&!a.seat&&n>.12;still=mov||air?0:still+dt;
     let yr=dt?wrap(a.yaw-yawW)/dt:0;yawW=a.yaw;yr=cl(yr,-6,6);
     const trot=S5(K.to[0],K.to[1],n),fast=S5(K.to[2],K.to[3],n),walk=1-trot,mv=S5(.1,.7,n),stride=LH*Math.min(deer?3.4:3,K.stride[0]+K.stride[1]*n),Ts=stride/Math.max(.05,v),duty=Math.min(.86,(K.duty[0]*walk+K.duty[1]*trot)*(1-fast)+K.duty[2]*fast);
     if(mov)ph=fr(ph+dt/Ts);const w2=ph*TAU,O=K.off;
     for(const l of legs){const i=l.i;let o1=O.walk[i],o2=O.trot[i],o3=O.run[i];if(o2-o1>.5)o2-=1;if(o1-o2>.5)o2+=1;const m=o1+(o2-o1)*trot;if(o3-m>.5)o3-=1;if(m-o3>.5)o3+=1;l.off=m+(o3-m)*fast}
     /* ---- what it is doing ---- */
     lookT-=dt;if(lookT<0){lookT=R(.6,2.6);look=R(-.8,.8)}
     for(const n_ in W)W[n_]=0;const T_=t+a.phase*3,br=S(T_*(deer?2.1:3.3));let nod=0,quiver=0,dig=0,shiver=0;
     W.neck=deer?.12:0;W.tail=deer?-1.15:dillo?0:0;W.earY=.3*S(T_*.7)*S(T_*1.9);
     if(!mov&&!air&&still>.3&&!a.seat){
      if(act==='run'||act==='walk'||!act)choose();const u=actT,D_=actD,env=S5(0,.6,u)*(1-S5(D_-.5,D_,u));
      if(u>D_&&act!=='dead'&&(led()||act==='wake'||u>D_+3)){if(act==='wake'){dead=0;act='';a.wait=0;flee=a.drive?0:1.2}else if(a.wait<=.1||a.drive)choose();else choose()}
     }
     switch(act){
      /* head down and pulling; before it goes down, and as it comes up, the tail flicks */
      case'graze':{const up=fr(actT*.105)>.84;if(!up){W.neck=1.74;W.head=.3;W.sh=3.2;W.hip=-.35;W.fz=.7;nod=.05*S(actT*7.5)*(S(actT*1.3)>-.3?1:0);W.yaw=.3*S(actT*.5);W.jaw=0}else{W.neck=-.02;W.head=-.02;W.yaw=look*.9;W.ears=.35;quiver=.05*S(actT*15)}const f=fr(actT*.105);if(f>.78&&f<.86||f>.97)W.wag=.75*S(actT*26);break}
      /* as the two in Rock Creek do it: muzzle to the water with the tail held half out, then up, dripping, to look round with it down */
       case'drink_':{const q=fr(actT/5.2),dn=S5(.04,.2,q)*(1-S5(.66,.76,q));W.neck=-.06+1.86*dn;W.head=.3*dn;W.sh=3.2*dn;W.hip=-.4*dn;W.fz=.6*dn;W.tail=-1.05+.62*dn;W.yaw=(1-dn)*look;W.ears=.35-.2*dn;nod=dn*.018*S(actT*13);break}
       case'listen':W.neck=-.14;W.head=-.03;W.yaw=wary>0?0:look;W.ears=.45;W.earY=wary>0?.55:look*.7;W.tail=deer?(wary>0?-.42:-1.0):0;if(poss){W.sh=-.8;W.head=-.25}break;
      /* the head goes right round and works along the flank */case'groom':{const e_=a.phase>3?1:-1,q=S5(0,.9,actT)*(1-S5(actD-.8,actD,actT));W.neck=.3*q;W.head=.34*q;W.yaw=(2.05+.18*S(actT*.9))*e_*q;W.bend=.4*e_*q;W.tilt=.3*e_*q;W.tail=-.95;nod=q*.08*S(actT*9);break}
      case'rest':W.hip=deer?6.9:1;W.sh=deer?6.6:1;W.neck=.05+(fr(actT*.07)>.6?.5:0);W.yaw=look*.5;W.ears=.1;nod=.018*S(actT*8);break;
      /* forefoot up high, held, then down: a warning to whatever is watching */
      case'stamp':{const q=fr(actT*.8);W.neck=-.16;W.head=-.02;W.ears=.55;W.earY=.6;W.tail=-.1;W.stamp=q<.55?S5(0,.3,q):0;W.sh=q>.55&&q<.68?.35:0;if(W.stamp&&!a.stampy)a.stampy=1;else if(!W.stamp&&a.stampy){a.stampy=0;say('stamp')}break}
      case'root':W.head=.62;W.sh=.5;W.yaw=.45*S(actT*2.6);nod=.09*S(actT*14);W.arch=.1;break;
      case'dig':W.head=.3+.05*S(actT*9);W.sh=-.5;W.hip=.2;W.arch=.14;dig=1;W.wag=.2*S(actT*9);puffT-=dt;if(puffT<0&&still>.4){puffT=.17;say('dig')}break;
      case'stand':W.sh=-6.6;W.hip=.9;W.arch=.2;W.head=.1+.14*S(actT*11)*(S(actT*2.4)>0?1:.2);W.yaw=.5*S(actT*1.3);W.paw=1;W.ears=.2;break;
      case'hunch':W.hip=.5;W.sh=.6;W.arch=.85;W.head=1.05;W.tail=-.35;break;
      /* on his backside, hands on his knees */
      case'sit':case'beg':case'drink':case'point':W.hip=5.4;W.sh=-.2;W.arch=.34;W.paw=1;W.head=.4;W.yaw=act==='sit'?look*.9:0;W.tail=-.5;nod=.02*br;if(act==='beg')W.head=.26+.08*S(actT*5);
       if(act==='drink'){const q=S5(.5,1.2,actT)*(1-S5(4.4,5,actT));W.head=.4-.93*q;nod=q*.05*S(actT*9);if(actT>5.1&&!a.burped){a.burped=1;say('burp')}if(actT>5.1&&actT<5.5)W.head=.1}else a.burped=0;break;
      case'scratch':W.hip=5.4;W.sh=-.2;W.arch=.4;W.paw=1;W.head=.8;W.yaw=.5;W.bend=.3;W.tail=-.5;break;
       /* sits back, chin up, and shows every tooth */case'yawn':{const q=S5(.5,1.5,actT)*(1-S5(2.5,3.1,actT));W.hip=5.4;W.sh=-.2-.4*q;W.arch=.34-.14*q;W.paw=1;W.head=.36-.62*q;W.jaw=1.12*q;W.tail=-.5;W.tilt=.16*q;W.ears=-.5*q;shiver=.008*q*S(actT*38);if(q>.5&&!a.yawned){a.yawned=1;say('yawn')}else if(q<.1)a.yawned=0;break}
      /* dry bones, shifting their weight */
      case'sway':W.neck=0;W.head=.14+.1*S(actT*1.1);W.yaw=.35*S(actT*.8);W.roll=.05*S(actT*1.6);W.wag=.3*S(actT*1.3);W.jaw=.12+.1*S(actT*2.3);break;
      case'toss':{const q=S5(0,.5,actT)*(1-S5(.6,.95,actT));W.head=.62*q-.55*S5(.55,.8,actT)*(1-S5(1.2,1.7,actT));W.sh=2*q;W.jaw=.4*S5(.6,.8,actT);W.wag=.5*S(actT*7);shiver=.012*S(actT*60);break}
      case'sniff':/* nose in the leaves, the hump highest; small quick pushes, hardly any side to side */W.head=.62;W.sh=.75;W.hip=-.15;W.arch=.3;W.yaw=.24*S(actT*.9);nod=.06*S(actT*13)*(S(actT*1.7)>-.4?1:.1);break;
      case'wash':W.sh=-3.4;W.hip=.8;W.arch=.35;W.paw=1.2+.0;W.head=.55+.12*S(actT*10);break;
      /* mouth wide open, fifty teeth, swaying, drooling: all of it bluff */
      case'threat':W.jaw=.92;W.head=-.24;W.sh=-.4;W.hip=.35;W.arch=.22;W.yaw=.16*S(actT*2.2);W.bend=.12*S(actT*2.2);shiver=.018*S(actT*47);W.ears=-.4;W.tail=.25;break;
      /* and when that fails: over on its side, feet curled, tongue out */
      case'dead':W.limp=1;W.roll=1.5;W.hip=2.7;W.sh=2.6;W.arch=.5;W.jaw=.42;W.head=.35;W.curl=.34;W.tilt=.1;W.ears=actT>actD-2.4?.35*S(actT*31)*(S(actT*3)>.4?1:0):0;if(actT>actD&&led()&&!a.drive){if(near_()<4.5)actD=actT+1.5;else go_('wake')}break;
      case'wake':{const q=actT;W.limp=q<1.7?1:0;W.roll=q<1.7?1.5:0;W.hip=q<1.7?2.7:.2;W.sh=q<1.7?2.6:0;W.arch=.4*(1-S5(1.6,2.4,q));W.head=q<1.7?-.2:-.1;W.yaw=q<1.7?0:.8*S(q*3.4);W.curl=.2;W.ears=.2;if(q>=actD){dead=0;act='';a.wait=.2;flee=a.drive?0:1.4}break}}
     if(mov){W.yaw=cl(yr*.16,-.5,.5)+(act==='graze'||act==='root'||act==='sniff'?W.yaw*.6:0);W.bend=cl(yr*.09,-.4,.4);if(deer&&act!=='graze'){W.neck=.12+.2*trot-.12*fast;W.head=0;W.sh=0;W.hip=0;W.tail=-1.05;W.ears=fast>.3?-.5:.1}
      if(deer&&(flee>0||a.drive&&fast>.5)){W.tail=.75;W.wag=.34*S(w2)}
      if(dillo&&act!=='root'){W.head=.12;W.ears=-.2;W.tail=.1*fast}if(poss&&act!=='sniff'){W.head=.2;W.arch=.14*(1-fast);W.ears=.05}}
     if(bab&&!Q.paw&&!mov)W.head=Math.max(W.head,.12);if(bab&&mov){W.head=.02;W.tail=.06}if(trike&&mov){W.head=.1;W.jaw=.1;W.wag=.2*S(w2)}
     /* on a trunk: chin up, belly in, tail against the bark */
     if(a.flat){for(const n_ of['hip','sh','roll','limp','paw','stamp','jaw'])W[n_]=0;W.hip=W.sh=bab?1.6:.5;W.head=-.3;W.yaw=mov?0:look*.8;W.arch=bab?.12+.14*S(w2)*mv:.05;W.tail=bab?-.35:poss?.12:.1;W.curl=poss?.2:0;W.ears=.2}
     if(a.noLegs)W.hip=W.sh=W.limp=W.roll=0;
     if(air){W.tail=deer?.85:.3;W.stamp=0;W.limp=0;W.roll=0;const vy=a.leap?.vy||0;W.hip=W.sh=0;if(dillo){W.arch=-.55+.9*S5(2,-2,vy);W.head=-.1}if(deer){W.neck=-.05;W.arch=cl(-vy*.06,-.25,.25);W.up=0}}
     if(a.seat?.bench){for(const n_ in W)W[n_]=0;W.neck=deer?.12:0;W.tail=deer?-1.1:poss?.22:0;W.yaw=look*.4;act='';actT=0}else if(a.seat){W.hip=deer?5:1.2;W.sh=deer?0:.6;W.tail=deer?-1.1:0}
     for(const n_ in W){const c=RATE[n_],w=Math.sqrt(c);vQ[n_]+=((W[n_]-Q[n_])*c-1.8*w*vQ[n_])*dt;Q[n_]+=vQ[n_]*dt}
     const gy=gnd(P.x,P.z);if(!off_)P.y=gy+leap;
     let rise=0;if(!air){const d=.32*a.L;rise=(gnd(P.x+sy*d,P.z+cy*d)-gnd(P.x-sy*d,P.z-cy*d))/(2*d)}
     /* ---- the trunk. At a run the back closes under the gathered feet and opens as the hind feet leave the ground (plate 683) ---- */
     const F=fast*mv,Tr=trot*(1-fast)*mv,Wk=walk*mv,SP_=SL.z-HL.z;
     let up=F*LH*(deer?.23*bump(ph,.33,.26)+.08*bump(ph,.82,.2)-.08:(dillo?.05:.12)*S(w2*2))+Tr*LH*.045*CO(w2*2+.5)+Wk*LH*.014*CO(w2*2)+.02*br*(1-mv);
     const arch=Q.arch+F*(deer?.42:dillo?.1:.16)*CO(w2-TAU*.93),pit=Math.asin(cl((Q.sh-Q.hip)/SP_,-.93,.85))-Math.atan(rise)*.92-F*(deer?.17:dillo?.045:.13)*CO(w2-TAU*.13),roll=(deer?.03:dillo?.05:bab?.05:.12)*Wk*S(w2)+(poss?.09:.03)*Tr*S(w2)-cl(yr*v*.004,-.16,.16)+shiver,lat=Q.bend+(poss?.16:dillo?.06:.02)*(Wk+Tr)*S(w2+.4);
     const side=Q.roll,m0=WB[iS[0]];
     about(A1,HIP,pit-arch*.5,-lat*.5,roll);const e0=A1.elements;e0[13]+=up-Q.hip;m0.copy(A1);
     for(let i=1;i<=nS;i++){const m=WB[iS[i]];m.multiplyMatrices(WB[iS[i-1]],about(A2,J[SP[i]],arch/nS,lat/nS,0))}
     if(side>.01){/* lying down on one side: the spine comes to rest half a body's width off the ground */const wd=deer?2.1:dillo?4:2.75,h=HIP.y+up-Q.hip,s_=S(side);A2.makeRotationZ(side);A2.elements[12]=h*s_;A2.elements[13]=h+(wd-h)*s_-h*CO(side);for(const i of iS)WB[i].premultiply(A2)}
     const ch=WB[iS[nS]],rp=m0;
     /* ---- neck and head: the head stays level while the body works under it ---- */
     const lev=(pit+arch*.5)*(side>.4?0:.86),stepN=Wk*(deer?.07:.03)*S(w2*2+.3)+F*(deer?.13:.05)*S(w2+1.2);
     if(iN>=0){about(A2,J.neck,Q.neck-lev*.7+stepN*.7,Q.yaw*.45,0);WB[iN].multiplyMatrices(ch,A2);about(A2,J.head,Q.head-Q.neck*(Q.neck>.5?.0:1)*1-lev*.3-stepN*.5+nod+(Q.neck>.5?(Q.head>.5?.0:0):0),Q.yaw*.6,Q.tilt);if(Q.neck>.5){about(A2,J.head,Q.head-Q.neck*.62+nod,Q.yaw*.6,Q.tilt)}WB[iH].multiplyMatrices(WB[iN],A2)}
     else{about(A2,J.head,Q.head-lev+stepN+nod+quiver,Q.yaw,Q.tilt+shiver*2);WB[iH].multiplyMatrices(ch,A2)}
     if(iJ>=0){about(A2,J.jaw,Q.jaw,0,0);if(!bab)A2.elements[13]+=.42*(1-cl(Q.jaw*5));WB[iJ].multiplyMatrices(WB[iH],A2)}
     for(let i=0;i<2;i++){if(iE[i]<0)continue;const s=i?1:-1,tw=Math.pow(Math.max(0,CO(T_*2.1+i*2.3)),24)*.5;about(A2,J[i?'earR':'earL'],Q.ears*(deer?.5:.3)+tw*.6,s*(Q.earY*.9+tw)+(deer?s*Q.ears*.6:0),s*(Q.ears<0?-Q.ears*.7:0));WB[iE[i]].multiplyMatrices(WB[iH],A2)}
     /* the beard hangs: it stays plumb while the head goes up and down */
     if(iBd>=0){const e=WB[iH].elements,p_=Math.atan2(e[6],e[5]);lag[12]+=(-p_*.85-lag[12])*Math.min(1,dt*9);lag[13]+=((-yr*.12+.06*S(w2)*mv)-lag[13])*Math.min(1,dt*7);about(A2,J.beard,cl(lag[12]+(a.flat?-1.2:0),-1.5,1.5)+.1*S(w2*2)*mv,0,lag[13]);WB[iBd].multiplyMatrices(WB[bab?iJ:iH],A2)}
     if(iRd>=0){about(A2,J.rider,.1*S(w2*2+1)*mv-.12*F,.25*S(T_*.7),.08*S(w2)*mv);WB[iRd].multiplyMatrices(ch,A2)}
     /* ---- tail: the root leads, the tip comes after ---- */
     const nT=iT.length,sw=Q.wag+(dillo?.12*S(w2)*mv:poss?.1*S(T_*.8)+.12*S(w2)*mv:0)-yr*.05;let pr=rp;
     for(let i=0;i<nT;i++){const tx=i?lag[(i-1)*2]:sw,ty=i?lag[(i-1)*2+1]:Q.tail;lag[i*2]+=(tx-lag[i*2])*Math.min(1,dt*(i?11:30));lag[i*2+1]+=(ty-lag[i*2+1])*Math.min(1,dt*(i?10:30));
      let px=0,py=lag[i*2]*(nT>1?.6:1);if(deer)px=Q.tail+1.02;else{const c=i/nT;px=i?-.02:-lag[1]*.8-pit*.7+arch*.4;if(poss){px-=i?(.05+.05*S(T_*.6+i*.8)):0;py+=Q.curl+.12*S(T_*.5-i*.7);if(i>2)px-=.12*(1+S(T_*.37))}if(act==='stand')px+=i?.12:0;if(Q.limp>.02){const q=cl(Q.limp);px+=(-.2-px)*q;py+=((i===0?.62:i===2?-.6:0)-py)*q}}
      about(A2,jT[i],px,py,0);WB[iT[i]].multiplyMatrices(pr,A2);pr=WB[iT[i]];rest_(pr,jT[i],jT[i+1]||TZ,.16+.3*(1-i/nT)*(trike?1.6:1))}
     /* ---- feet: put down, stay where they were put, and the body goes over them ---- */
     const world=(x,z,o)=>o.set(P.x+k*(x*cy+z*sy),0,P.z+k*(z*cy-x*sy));let st=0;for(const l of legs)if(l.down===false)st++;
     const lie=cl(Math.max(Q.hip/LH-.35,0)*2.4),X_=t5.setFromMatrixColumn(ch,0).normalize();
     for(const l of legs){
      const fnt=l.front,par=fnt?ch:rp,D_=l.D;t1.copy(l.A).applyMatrix4(par);l.hi_.copy(t1);
      let nx=D_.x+(t1.x-l.A.x)*.55,nz=D_.z+(t1.z-l.A.z)*(fnt?1:.8)+(fnt?Q.fz*(l.side<0?1.5:-1.1):0)+(lie?(fnt?-1.6:3.4)*lie*(deer||bab?1:.3):0),tx,ty,tz,ang=0;
      if(l.down===null||a.skate||a.seat){world(nx,nz,l.w);l.from.copy(l.w);l.down=true;l.k=1}
      const u=fr(ph-l.off);if(u<duty)l.ready=true;
      if(!air){world(nx,nz,t2);const miss=Math.hypot(t2.x-l.w.x,t2.z-l.w.z)/k;
       if(l.down){let go=0;if(mov){if(u>=duty&&l.ready||miss>LH*1.1)go=1}else if(miss>(still>.3&&!st?.35:1.1)&&st<2)go=2;if(go){l.down=false;l.k=0;l.from.copy(l.w);l.ready=false;l.dur=go===2?.2:cl((1-duty)*Ts,.05,.5);l.h=LH*(go===2?.1:K.hi[0]*walk+K.hi[1]*trot*(1-fast)+K.hi[2]*fast);st++}}
       if(!l.down){l.k=Math.min(1,l.k+dt/l.dur);const rem=(1-l.k)*l.dur;world(nx,nz+(mov?v*duty*Ts*.5+v*rem:0),t2);const e=l.k*l.k*(3-2*l.k);l.w.x=l.from.x+(t2.x-l.from.x)*e;l.w.z=l.from.z+(t2.z-l.from.z)*e;if(l.k>=1){l.down=true;st--;if(mov)say('foot',F)}}
       const wx=(l.w.x-P.x)/k,wz=(l.w.z-P.z)/k,q=l.down?0:S(Math.PI*l.k);tx=wx*cy-wz*sy;tz=wx*sy+wz*cy;ty=(gnd(l.w.x,l.w.z)-P.y)/k+D_.y+(l.down?0:q*l.h);
       ang=l.down?0:(fnt?-1:1)*S(Math.PI*Math.min(1,l.k*1.2))*(mov?(fnt?.7+.75*fast:.45+.35*fast):.4)
      }else{l.down=null;const vy=a.leap?.vy||0,o_=S5(-1,3,vy),fl=off_?1:0;/* in the air: hind legs trail as it goes up and swing under as it comes down */tx=D_.x*1.02;tz=D_.z+(fnt?(deer?-1.6*o_+2.4*(1-o_):dillo?.9:.3):(deer?-4.2*o_+2.2*(1-o_):dillo?-1.6*o_+.4:0));ty=D_.y+LH*(fnt?.3*o_+.08:.16+.12*(1-o_));ang=fnt?-1.2*o_:.35*o_;if(fl){const w_=t*7+l.i*1.5;tz+=.8*S(w_);ty+=LH*.1*CO(w_)}}
      /* the paws at work */
      if(fnt&&dig&&!mov){const c=actT*13+(l.side>0?Math.PI:0);tz+=1.6+1.7*S(c);ty+=1.1*Math.max(0,CO(c));tx-=l.side*.7;ang=-.3*CO(c)}
      if(!fnt&&dig&&!mov&&fr(actT*.55)>.82&&l.side>0){const q=fr(actT*.55);tz-=2.6*S((q-.82)/.18*Math.PI);ty+=.8*S((q-.82)/.18*Math.PI)}
      if(fnt&&bab&&Q.paw>.02&&!a.flat){const R_=l.side>0,hz=HL.z;t3.set(l.side*1.75,3.9,hz+4.7);if(R_&&act==='beg')t3.set(1.1,5.4+.5*S(actT*5),hz+9.2);if(R_&&act==='point')t3.set(1.4,8.2,hz+9.6);if(R_&&act==='drink'){const q=S5(.3,1.1,actT)*(1-S5(4.5,5.1,actT));t2.set(0,5.9,10.2).applyMatrix4(WB[iH]);t2.y-=1.4;t3.lerp(t2,q)}if(R_&&act==='scratch')t3.set(2.3,6.2+.7*S(actT*16),hz+2.6);const q=cl(Q.paw);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=(R_&&act==='drink'?-.5:-.35)*q}
      else if(fnt&&Q.paw>.02&&!bab){const c=act==='wash'?actT*8.5:0;t3.set(l.side*(poss?.8:1.7),act==='wash'?J.head.y+.2+.5*S(c):SL.y-2.1+.2*S(actT*4+l.side),(act==='wash'?J.head.z+3.1+.5*CO(c):SL.z+1.7)).applyMatrix4(ch);const q=cl(Q.paw);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=(-.9-ang)*q}
      if(fnt&&l.side<0&&Q.stamp>.01){ty+=4.6*Q.stamp;tz+=1.4*Q.stamp;ang-=1.25*Q.stamp}
      if(Q.limp>.02){const q=Q.limp;t3.set(l.D.x*.8,l.A.y-(l.A.y-l.D.y)*.55,l.D.z+(fnt?-.5:1.4)).applyMatrix4(par);tx+=(t3.x-tx)*q;ty+=(t3.y-ty)*q;tz+=(t3.z-tz)*q;ang+=((fnt?-.8:.7)-ang)*q}
      if(lie>0&&deer)ang+=(fnt?-1.35:1.05)*lie;
      /* cannon bone up from the foot, then two bones from there to the hip */
      const hy=l.C.y-D_.y,hz=l.C.z-D_.z,cs=CO(ang),sn=S(ang);t2.set(tx+(l.C.x-D_.x),ty+hy*cs+hz*sn,tz+hz*cs-hy*sn);t3.copy(t2).sub(t1);let d=t3.length();const mx=(l.ab+l.bc)*.998;
      if(d>mx){t3.multiplyScalar(mx/d);d=mx;const cx=t1.x+t3.x,cy_=t1.y+t3.y,cz=t1.z+t3.z;if(!l.down||air){tx+=cx-t2.x;ty+=cy_-t2.y;tz+=cz-t2.z}else ty=Math.max(ty,D_.y*.4);t2.set(cx,cy_,cz)}
      d=Math.max(d,Math.abs(l.ab-l.bc)+.01);const ca=cl((l.ab*l.ab+d*d-l.bc*l.bc)/(2*l.ab*d),-1,1),al=l.ab*ca,sd=l.ab*Math.sqrt(1-ca*ca);t3.normalize();t4.setFromMatrixColumn(par,2).multiplyScalar(fnt?-1:1);if(lie&&!fnt)t4.x+=l.side*(bab?.8:.35);t4.addScaledVector(t3,-t4.dot(t3)).normalize();
      l.kn.copy(t1).addScaledVector(t3,al).addScaledVector(t4,sd);l.ho.copy(t2);l.p.set(tx,ty,tz);
      bone(WB[l.m[0]],l.A,l.B,l.hi_,l.kn,X_);bone(WB[l.m[1]],l.B,l.C,l.kn,l.ho,X_);bone(WB[l.m[2]],l.C,D_,l.ho,l.p,X_)
     }
     if(a.noLegs)for(const l of legs)for(const i of l.m)WB[i].makeScale(0,0,0).setPosition(l.hi_.x,l.hi_.y,l.hi_.z);if(a.actor?.wv?.tail)for(const i of iT){t1.copy(jT[0]).applyMatrix4(WB[iS[0]]);WB[i].makeScale(0,0,0).setPosition(t1.x,t1.y,t1.z)}if(a.noHead)for(const i of[iH,iJ,iBd,...iE])if(i>=0){t1.copy(J.head).applyMatrix4(iN>=0?WB[iN]:ch);WB[i].makeScale(0,0,0).setPosition(t1.x,t1.y,t1.z)}
     if(iCn>=0){if(a.can){WB[iCn].copy(WB[gi('fR2')])}else WB[iCn].makeScale(0,0,0)}
     if(a.have)for(const [n_,L_] of SETS)if(!a.have.has(n_))for(const i of L_)WB[i].makeScale(0,0,0);
     if(fade>0){fade=Math.max(0,fade-dt/.4);const f=fade*fade*(3-2*fade);if(a.keepW){/* where the limp body lay, seen from where the animal now stands */A1.copy(g.matrixWorld.compose(P,g.quaternion,g.scale)).invert().multiply(a.keepW);const e=A1.elements;e[12]/=k;e[13]/=k;e[14]/=k;for(const m of old)m.premultiply(A1);a.keepW=null}
      WB.forEach((m,i)=>{const c=(G.userData.mid||D.mid)[i];if(!c)return;q1.setFromRotationMatrix(m);q2.setFromRotationMatrix(old[i]);t1.copy(c).applyMatrix4(m).lerp(t2.copy(c).applyMatrix4(old[i]),f);m.makeRotationFromQuaternion(q1.slerp(q2,f));t2.copy(c).applyMatrix4(m);m.setPosition(t1.sub(t2))})}
    };
    const SETS=trike?[['skull',['head','jaw']],['ribs',['rump','loin','chest']],['tail',K.tail],['front',['fL0','fL1','fL2','fR0','fR1','fR2']],['hind',['hL0','hL1','hL2','hR0','hR1','hR2']],['rider',['rider']]].map(([n,L])=>[n,L.map(gi)]):[];
    /* one part of it by itself, for carrying about */
    a.piece=n=>{const L=SETS.find(s=>s[0]===n)[1],F=D.M.length/2,P_=[],C_=[],c=new T.Color();for(let i=0;i<F;i++)if(L.includes(D.M[i*2])){c.set(D.c[D.M[i*2+1]]);for(let q=0;q<9;q++)P_.push(D.P[i*9+q]*.005*k);for(let q=0;q<3;q++)C_.push(c.r,c.g,c.b)}const G_=new T.BufferGeometry();G_.setAttribute('position',new T.Float32BufferAttribute(P_,3));G_.setAttribute('color',new T.Float32BufferAttribute(C_,3));G_.computeVertexNormals();const at=new V();G_.computeBoundingBox();G_.boundingBox.getCenter(at);G_.translate(-at.x,-at.y,-at.z);return{geo:G_,at}};
    const near_=()=>a.th?a.th.d:99;
    /* ---- limp: the yard's ragdoll takes the bones, and gives them back when it gets up ---- */
    const sK=new M4().makeScale(k,k,k),order=[legs[2],legs[0],legs[3],legs[1]],TOP=new V(0,J.chest.y+1,(HL.z+SL.z)/2),HB=J.head.clone(),NBs=new V(0,J.head.y,J.head.z+(deer?4.4:poss?4.8:bab?4:trike?6:5.4)),TA=jT[0],TZ_=deer?new V(0,TA.y-.3,TA.z-4.4):J['tail'+iT.length]||new V(0,TA.y-2,TA.z-7);
    a.ragStart=()=>{g.updateWorldMatrix(true,false);const W_=g.matrixWorld,at=(v,m)=>v.clone().applyMatrix4(WB[m]).multiplyScalar(k).applyMatrix4(W_),b=v=>v.clone().multiplyScalar(k),now=[],rest=[];
     order.forEach((l,i)=>{now[i]=at(l.A,l.front?iS[nS]:iS[0]);rest[i]=b(l.A);now[7+i]=at(l.B,l.m[0]);rest[7+i]=b(l.B);now[11+i]=at(l.D,l.m[2]);rest[11+i]=b(l.D)});now[4]=at(TOP,iS[nS>>1]);rest[4]=b(TOP);now[5]=at(HB,iH);rest[5]=b(HB);now[6]=at(NBs,iH);rest[6]=b(NBs);now[15]=at(TA,iT[0]);rest[15]=b(TA);now[16]=at(TZ_,iT[iT.length-1]);rest[16]=b(TZ_);const w=deer?.13:dillo?.17:bab?.2:trike?.24:.12;return new Rag(now,rest,[w,w,w,w,.1,.1,.05,.05,.05,.05,.05,.04,.04,.04,.04,.04,.03])};
    const rI=new M4(),rM=new M4(),pull=(i,p,q,P2,p_,q_)=>{t6.set(1,0,0);bone(WB[i],p,q,p_,q_,t5.setFromMatrixColumn(WB[iS[0]],0).normalize());t1.copy(p).applyMatrix4(WB[i]);const e=WB[i].elements;e[12]+=P2.x-t1.x;e[13]+=P2.y-t1.y;e[14]+=P2.z-t1.z};
    a.ragSkin=G=>{if(!G)return a.pose(last);g.updateWorldMatrix(true,false);rI.copy(g.matrixWorld).invert();const L=G.wl??=G.p.map(v=>v&&new V());G.p.forEach((v,i)=>v&&L[i].copy(v).applyMatrix4(rI).multiplyScalar(1/k));
     rM.copy(G.body()).multiply(sK);rM.premultiply(rI);const e=rM.elements;for(let i=0;i<12;i++)if(i%4!==3)e[i]/=k;e[12]/=k;e[13]/=k;e[14]/=k;for(const i of iS)WB[i].copy(rM);
     if(iN>=0)pull(iN,J.neck,HB,t2.copy(J.neck).applyMatrix4(rM).clone(),t2.clone(),L[5]);pull(iH,HB,NBs,iN>=0?t2.copy(HB).applyMatrix4(WB[iN]).clone():t2.copy(HB).applyMatrix4(rM).clone(),L[5],L[6]);if(iJ>=0)WB[iJ].multiplyMatrices(WB[iH],about(A2,J.jaw,poss?.4:0,0,0));for(const i of iE)if(i>=0)WB[i].copy(WB[iH]);if(iBd>=0)WB[iBd].copy(WB[iH]);if(iRd>=0)WB[iRd].copy(rM);if(iCn>=0&&!a.can)WB[iCn].makeScale(0,0,0);
     order.forEach((l,i)=>{const h=l.A.clone().applyMatrix4(rM);pull(l.m[0],l.A,l.B,h,L[i],L[7+i]);const kn=l.B.clone().applyMatrix4(WB[l.m[0]]);pull(l.m[1],l.B,l.C,kn,L[7+i],t3.copy(L[7+i]).lerp(L[11+i],.55).clone());const ho=l.C.clone().applyMatrix4(WB[l.m[1]]);pull(l.m[2],l.C,l.D,ho,L[7+i],L[11+i])});
     const n=iT.length,b0=TA.clone().applyMatrix4(rM);pull(iT[0],TA,TZ_,b0,L[15],L[16]);for(let i=1;i<n;i++)WB[iT[i]].copy(WB[iT[0]]);init=false};
    a.ragKeep=()=>{a.keepW=g.matrixWorld.clone();WB.forEach((m,i)=>old[i].copy(m))};
    a.ragEnd=()=>{if(a.keepW){fade=1;init=false}act='';actT=actD=0;for(const n of Object.keys(Q))Q[n]=vQ[n]=0;/* a possum that has been thrown does the sensible thing */if(poss){dead=1;go_('dead',R(5,9));Q.roll=1.5;Q.limp=1;Q.hip=2.7;Q.sh=2.6}};
    a.rig={get act(){return act},set act(v){act=v},Q,W,legs,get phase(){return ph},set phase(v){ph=v},WB,limbs:legs.map(l=>({Av:l.A.clone().multiplyScalar(k),Bv:l.B.clone().multiplyScalar(k),Dv:l.D.clone().multiplyScalar(k),side:l.side,front:l.front,l,get w(){return l.w}}))};
    a.hipAt=(J.hL[0].y+J.fL[0].y)/2*k;a.socks=G.userData.socks?.length?G.userData.socks:null;/* where the first stud is, whichever way his back is bent */a.sockM=o_=>{const s=a.socks[0];return o_.copy(g.matrixWorld).multiply(A1.makeScale(k,k,k)).multiply(WB[s[3]]).multiply(A2.makeTranslation(s[0],s[1],s[2]))};a.wingAt=new V((deer?1.5:dillo?3.2:1.9)*k,(J.chest.y+(deer?1:dillo?1.6:1))*k,(J.chest.z-.4)*k);a.tailAt=new V(0,jT[0].y*k,jT[0].z*k);a.neck=(J.neck||J.head).clone().multiplyScalar(k);a.seatAt=new V(0,(J.chest.y+(deer?1.6:dillo?3.9:bab?2.4:trike?1.2:2))*k,(deer?-.5:-1)*k);a.headAt=()=>t1.set(0,J.head.y,J.head.z+2).applyMatrix4(WB[iH]).multiplyScalar(k).applyMatrix4(g.matrixWorld);
    a.k=k;a.pieces=D.parts;all.push(a);a.pose(0);return a};make.G={};
   return{make,all,KIND,DATA}})();
  /* who lives where: a small herd on the open grass by the road in, the diggers in soft ground, the possums near the scrap */
  {const M=api.wild.make,doe=M('Deer',-9,56,{doe:1,size:.92});M('Deer',-5,60.5,{size:1.04});M('Deer',-12,60,{doe:1,size:.88,follow:doe});M('Deer',-10.4,57.6,{fawn:1,size:.56,follow:doe});
   /* he lives by the den. The bones are in the ground, so what stands on the slab is nothing yet */const bones=M('Triceratops',8,50);bones.have=new Set();bones.frozen=true;bones.yaw=2.2;M('Baboon',-5,45);
   M('Armadillo',-19,33);M('Armadillo',21,21,{size:.9});M('Possum',-14,-20);M('Possum',10,30,{size:.92})}
