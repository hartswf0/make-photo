const N=192,dx=.5,g=9.81,S=N*N;let h=new Float32Array(S),hu=new Float32Array(S),hv=new Float32Array(S),h2=new Float32Array(S),u2=new Float32Array(S),v2=new Float32Array(S),B=new Float32Array(S);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;B[k]=-5+Math.max(0,(i-60)*dx*.09)+(Math.hypot(i-90,j-90)<8?1.5:0);h[k]=Math.max(0,-B[k])}
const still=process.argv[2]!=='wave';if(!still)for(let j=0;j<N;j++)for(let i=5;i<25;i++)h[j*N+i]+=.6;
const V0=h.reduce((a,b)=>a+b,0);
function step(dt){const c=dt/dx;h2.set(h);u2.set(hu);v2.set(hv);
 for(let d=0;d<2;d++){const o=d?N:1;for(let j=0;j<N-d;j++)for(let i=0;i<N-1+d;i++){const a=j*N+i,b=a+o,Bm=Math.max(B[a],B[b]),hl=Math.max(0,B[a]+h[a]-Bm),hr=Math.max(0,B[b]+h[b]-Bm);
 const n=d?hv:hu,t=d?hu:hv,ul=h[a]>1e-3?n[a]/h[a]:0,ur=h[b]>1e-3?n[b]/h[b]:0,tl=h[a]>1e-3?t[a]/h[a]:0,tr=h[b]>1e-3?t[b]/h[b]:0;
 if(hl+hr<1e-6&&h[a]<1e-6&&h[b]<1e-6)continue;
 const s=Math.max(Math.abs(ul)+Math.sqrt(g*hl),Math.abs(ur)+Math.sqrt(g*hr)),f0=.5*(hl*ul+hr*ur-s*(hr-hl)),f1=.5*(hl*ul*ul+hr*ur*ur+.5*g*(hl*hl+hr*hr)-s*(hr*ur-hl*ul)),f2=.5*(hl*ul*tl+hr*ur*tr-s*(hr*tr-hl*tl));
 const N1=d?v2:u2,T1=d?u2:v2;h2[a]-=c*f0;h2[b]+=c*f0;N1[a]-=c*(f1-.5*g*hl*hl);N1[b]+=c*(f1-.5*g*hr*hr);T1[a]-=c*f2;T1[b]+=c*f2}}
 // reflecting outer walls contribute only the balanced pressure, omitted for both sides
 for(let k=0;k<S;k++)if(h2[k]<1e-4){if(h2[k]<0)h2[k]=0;u2[k]=v2[k]=0}
 [h,h2]=[h2,h];[hu,u2]=[u2,hu];[hv,v2]=[v2,hv]}
const n=3600,t0=process.hrtime.bigint();let mx=0;for(let i=0;i<n;i++)step(1/60);const ms=Number(process.hrtime.bigint()-t0)/1e6/n;
for(let k=0;k<S;k++)if(h[k]>.05)mx=Math.max(mx,Math.hypot(hu[k],hv[k])/h[k]);
console.log(still?'still':'wave','ms/step',ms.toFixed(2),'max speed after 60 s',mx.toExponential(2),'volume change',((h.reduce((a,b)=>a+b,0)/V0-1)*100).toFixed(4)+'%','finite',h.every(Number.isFinite));
