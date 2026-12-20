// 180 degrees/s, 720 degrees/s², ideal trapezoid, 0.75 s dwell.
export const cycle=3,settle=1;
export function crank(t){
 const q=Math.max(0,t-settle)%cycle;
 const a=q<.25?2*q*q:q<2?q-.125:q<2.25?2-2*(2.25-q)**2:2;
 const omega=Math.PI*Math.min(1,q*4,Math.max(0,(2.25-q)*4)),alpha=Math.PI*(q<.25?4:q<2?0:q<2.25?-4:0);
 let angle=a*Math.PI;
 return {angle,x:24*(1-Math.cos(angle)),acc:t<settle?0:.024*(Math.cos(angle)*omega**2+Math.sin(angle)*alpha)}
}
export function loads(x,y,angle,acc,{grams=75,rail=.25,slot=.10,eta=.8}={}){
 const s=Math.abs(Math.sin(angle)),c=Math.abs(Math.cos(angle)),mass=grams/1000;
 const F=(x+rail*(mass*9.81+y)+mass*Math.abs(acc))/(1-rail*slot);
 const transverse=F*Math.hypot(1,slot),torque=24*F*(s+slot*c)/eta;
 return {F,torque,bend:32*transverse,side:transverse,front:1.75*transverse,rear:.75*transverse,lift:(torque+16*F)/16}
}
