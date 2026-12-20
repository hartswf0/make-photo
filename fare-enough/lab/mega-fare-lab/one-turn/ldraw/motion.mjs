export const clamp=x=>Math.max(0,Math.min(1,x));
export function pose(key,t){
 let p=clamp((t-.22)/2.4),a=2*Math.PI*p;
 let up=clamp((p-(globalThis.gateTiming??.30))/.074)-clamp((p-.77)/.074),low=clamp((p-.23)/.074)-clamp((p-.60)/.074);
 return {crank:a,shuttle:24*(1-Math.cos(a)),rotor:Math.PI*(.5-.5*Math.cos(a*.5)),upper:24*up,lower:24*low,pinupper:2*up,pinlower:2*low};
}
