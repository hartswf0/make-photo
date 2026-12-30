// Head assemblies share a fixed stop and the same contour records as the optical calculation.
// Local +Z is the optical axis. Exploded offsets apply only to the inspection view.
import {specs,TAU,circle,rect} from './optics.js?ten=2';
export function instrument(T,i,plates){
 const root=new T.Group(),actuators=[],updates=[],moves=[];
 const alloy=(color,metalness=.7,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
 const amber=alloy(0xd99440),brass=alloy(0xffcc7e),coal=alloy(0x282723,.49,.5),dark=alloy(0x16171b,.21,.6),blued=alloy(0x314355),nickel=alloy(0xc3c4b8),trim=alloy(specs[i][6],.46,.31);
 const jewel=(color,a)=>new T.MeshStandardMaterial({color,metalness:.1,roughness:.32,transparent:true,depthWrite:false,opacity:a,side:T.DoubleSide});
 const glass=jewel(specs[i][6],.32);
 function group(g,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);g.add(o);return o}
 function put(g,geo,mat,x,y,z){let o=new T.Mesh(geo,mat);g.add(o);o.position.set(x,y,z);return o}
 function box(g,m,x,y,z,a,b,c){return put(g,new T.BoxGeometry(a,b,c),m,x,y,z)}
 function tube(g,m,x,y,z,r,len,k=40){let a=put(g,new T.CylinderGeometry(r,r,len,k),m,x,y,z);a.rotation.x=Math.PI/2;return a}
 function link(g,m,a,b,r){
  let start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),o=put(g,new T.CylinderGeometry(r,r,v.length(),10),m,0,0,0);
  o.position.copy(start.lerp(end,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 function solid(g,m,loops,z,d=.76,edge=true){
  const pts=loop=>loop.map(([u,v])=>new T.Vector2(u,v));
  let sh=new T.Shape(pts(loops[0]));for(let q of loops.slice(1))sh.holes.push(new T.Path(pts(q)));
  let o=put(g,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),m,0,0,z-d/2);
  if(edge)o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry,35),new T.LineBasicMaterial({color:0xffcc85,transparent:true,opacity:.52})));
  return o
 }
 function rim(g,m,z,r,h,d,k=56){return solid(g,m,[circle(r,0,0,k),circle(h,0,0,k)],z,d,false)}
 function rib(g,m,r,z,count,w,len,depth){
  let b=new T.InstancedMesh(new T.BoxGeometry(w,len,depth),m,count),q=new T.Object3D();
  for(let j=0;j<count;j++){const a=TAU*j/count;q.position.set(r*Math.cos(a),r*Math.sin(a),z);q.rotation.z=a;q.updateMatrix();b.setMatrixAt(j,q.matrix)}
  g.add(b);return b
 }
 function spiral(g,r,a,b,offset,turns,m,d=.5){
  let path=Array.from({length:49},(_,k)=>{let t=k/48,u=offset+t*TAU*turns;return new T.Vector3(r*Math.cos(u),r*Math.sin(u),a+(b-a)*t)});
  return put(g,new T.TubeGeometry(new T.CatmullRomCurve3(path),50,d,6,false),m,0,0,0)
 }
 function screw(g,x,y,z){tube(g,nickel,x,y,z,1.2,1,12);box(g,coal,x,y,z+.53,1.6,.27,.1)}
 function grip(g,x,y,z,w=10,h=4){
  const o=box(g,trim,x,y,z,w,h,3);actuators.push(o);
  for(let j=-2;j<=2;j++)box(g,brass,x+j*w/6,y,z+1.61,.44,h*.78,.35);
 }
 function guide(g,x,h,z,th=2.4){box(g,coal,x,0,z,th,h,3.3);box(g,amber,x,0,z+1.8,th*.46,h,.5);for(let k of [-1,1])screw(g,x,k*(h*.5-2),z+2.3)}
 const body=group(root);
 tube(body,coal,0,0,-16,14,36);tube(body,dark,0,0,-24,15,14);
 rib(body,coal,15,-24,36,1.1,1.25,12);
 for(let [z,r,d,m] of [[-34,16,3,amber],[-31,16,1,brass],[-16,15.8,2,trim],[-13,15,1,brass],[-9,16,6,coal],[-5,17,1,amber],[0,17.8,8,trim],[5,18,2,coal],[6.7,18.1,1,brass]]){
  tube(body,m,0,0,z,r,d,i===3?8:48)
 }
 rib(body,coal,17.85,0,20,1.1,1,7);
 rim(body,blued,8.5,18,9,3);rim(body,brass,10.15,10.3,9,.4);rim(body,amber,10,17.8,16.6,.55);
 tube(body,new T.MeshBasicMaterial({color:0xffe6b0,toneMapped:false}),0,0,9.87,9,.15);
 for(let a=0;a<6;a++)screw(body,14.7*Math.cos(a*TAU/6),14.7*Math.sin(a*TAU/6),10.3);
 const frame=group(root);moves.push([body,-17],[frame,2]);
 let tintCount=0;
 const stages=plates.map((p,j)=>{
  let g=group(root);let surface=p.finish==='glass'?jewel(parseInt(p.shade.slice(1),16),.72):({blue:blued,gold:brass,bronze:alloy(0x884520),purple:alloy(0x654675)})[p.finish]||dark;
  const mask=solid(g,surface,p.loops,0,p.finish==='glass'?.22:.7);
  if(p.x>14)actuators.push(mask);else {tintCount++;rim(g,trim,0,16.7,13,.9)}
  updates.push((t,e)=>{let [x,y,a,dx]=p.pose(t);g.position.set(x,y,p.x+dx+e*(10+j*9));g.rotation.z=a});
  return g
 });
 let g=stages[tintCount],h=stages[tintCount+1];
 const signs=[-1,1],axis=(z,r,k=4,phase=Math.PI/4)=>{
  for(let j=0;j<k;j++){let a=phase+j*TAU/k,x=Math.cos(a)*r,y=Math.sin(a)*r;
   link(frame,amber,[x,y,10],[x,y,z],.95);screw(frame,x,y,z)}
 };
 switch(i){
 case 1:{
  // Pleated turquoise housing. An opaque disc rides in a clear sled.
  for(let j=0;j<=10;j++){let r=18+5*Math.sin(j*Math.PI/10);rim(frame,j%2?glass:trim,11+j*1.55,r,14,1.25,16)}
  for(let j=0;j<4;j++)spiral(frame,22,11,26,j*TAU/4,.2,amber,.68);
  rim(frame,amber,28,20,13,2);
  for(let k of signs){guide(frame,k*13,61,32);box(frame,amber,0,k*29,32,27,2,2)}
  solid(g,jewel(0x94fff0,.18),[rect(-12,-9,24,18)],-.56,.25);
  rim(g,brass,.45,7.8,7.2,.3);tube(g,coal,0,0,.5,2,.3);grip(g,12,0,3,6,6);
  break}
 case 2:{
  for(let k of signs){guide(frame,k*15.5,78,29);box(frame,amber,0,k*38,29,33,2.2,3)}
  for(let j=0;j<6;j++)rim(frame,j%2?trim:coal,13+2*j,18-j*.44,13,1.95);
  rim(frame,amber,25,16,13,1.5);
  box(g,trim,0,-25,0,30,1.2,1);for(let k of signs)box(g,trim,14*k,-12.4,0,1.1,25,1.6);
  grip(g,14,-2,3,7,5);break}
 case 3:{
  for(let j=0;j<5;j++)rim(frame,j%2?amber:trim,15+1.6*j,18+j,13,1.5,8);
  for(let k of signs){
   box(frame,coal,0,k*17.5,24,43,4,5);box(frame,brass,0,k*17,27,42,1,1);
   for(let j of signs)screw(frame,20*j,17*k,28);
   let rack=k<0?g:h;
   box(rack,amber,0,15*k,0,34,1,1);for(let j=-7;j<=7;j++)box(rack,brass,j*2,16*k,0,1,1.6,1);
   grip(rack,k*17,0,1,5,10);
  }
  for(let a=0;a<8;a++)spiral(frame,20,15,21,a*TAU/8,.03,brass);
  break}
 case 4:{
  for(let k of signs){guide(frame,k*15.4,65,25);box(frame,trim,0,31*k,25,32,2,2);
   let jaw=k>0?g:h;
   for(let j of signs){
    link(jaw,brass,[j*13,2*k,.54],[0,15*k,.54],.44);
    for(let n=0;n<3;n++)link(jaw,trim,[j*13,(5+n*4)*k,.55],[0,(18+n*4)*k,.55],.54)
   }grip(jaw,0,27*k,1,13,4);
  }
  axis(24,17);rim(frame,blued,19,18,13,4,8);
  for(let n=0;n<8;n++)spiral(frame,17.5,11,21,TAU*n/8,(n%2?.17:-.17),trim,.54);
  break}
 case 6:{
  axis(29,17);
  let twist=group(g);rim(twist,glass,-9,17.3,16.2,15);
  for(let j=0;j<5;j++)spiral(twist,17.7,-17,0,j*TAU/5,.38,j?trim:brass,.85);
  rim(g,amber,0,19,14.3,3);rib(g,trim,19,0,42,1.5,1.4,2.5);
  grip(g,0,19,2);rim(frame,coal,13,18,12,2);break}
 case 7:{
  for(let k of signs){
   guide(frame,k*15.8,79,28);box(frame,coal,0,38*k,28,33,2.5,3);
   tube(frame,amber,k*20,0,21,2,10);
   link(frame,trim,[k*20,-18,28],[k*20,18,28],2.75);
   for(let j=0;j<8;j++)link(frame,coal,[k*20,-18+j*4.8,28],[k*20,-17.1+j*4.8,28],3);
   let ram=group(root);link(ram,nickel,[k*20,-14,0],[k*20,14,0],1.3);
   box(ram,amber,k*17.5,0,2.8,7,2,2.2);
   updates.push((t,e)=>ram.position.set(0,-12+24*t,28+e*10))
  }
  for(let k of signs)box(g,trim,k*14,-12.5,0,1,27,1);
  grip(g,15,0,4,7,4);rim(frame,trim,14,17,12,5,12);
  for(let j=0;j<15;j++)box(frame,brass,-15.7,(j-7)*2.5,31,j%5?1.5:3,.32,1);break}
 case 8:{
  for(let n=0;n<6;n++){
   let a=n*TAU/6,x=17*Math.cos(a),y=17*Math.sin(a);
   link(frame,amber,[x,y,10],[x,y,23],1.22);
   spiral(frame,16.7,11,22,a,.075,trim,.42)
  }
  for(let ring of [g,h]){
   rim(ring,amber,0,18.2,14.7,1.6,48);rib(ring,brass,18.2,0,42,1.1,1.1,1.2);
   for(let n=0;n<6;n++){
    const a=n*TAU/6;
    const bead=group(ring,6.7*Math.cos(a),6.7*Math.sin(a),.46);
    rim(bead,brass,0,3.36,3.03,.22,32)
   }
   tube(ring,trim,0,0,.35,2.6,.5,6)
  }
  grip(h,0,-18,2);grip(g,0,18,1);break}
 case 9:{
  for(let k of signs){
   box(frame,trim,0,19*k,10,6,8,3);link(frame,brass,[0,22*k,10],[0,22*k,152],1.35);
   tube(g,trim,0,22*k,0,3,14);tube(g,brass,0,22*k,7,3.25,1);
   tube(frame,coal,0,22*k,150,3.2,3);
   tube(body,new T.MeshBasicMaterial({color:k>0?0xf0b4ff:0x8875ff}),k*6.5,0,10.2,1.45,.2);
  }
  rim(g,trim,0,22,18.5,7,12);rim(g,brass,3.6,21.6,18.7,1,12);
  for(let j=0;j<5;j++)rim(g,j%2?trim:glass,5+j*2,21+j,18,1.7,12);
  grip(g,0,25,0);rim(frame,trim,149,24,20,2,16);break}
 case 10:{
  for(let k of signs){
   guide(frame,k*15.7,92,27);
   let roll=group(frame,0,14.5*k,22.65);
   link(roll,amber,[-18,0,0],[18,0,0],4);
   for(let j of signs){link(roll,coal,[j*14,0,0],[j*16,0,0],6.4);link(roll,brass,[j*16,0,0],[j*17,0,0],5.8)}
   box(roll,coal,0,0,3.9,28,1.4,.18);updates.push(t=>roll.rotation.x=t*12.5);
   box(frame,amber,0,k*45,24,32,2,3)
  }
  for(let k of signs)box(g,brass,k*13.2,0,.46,.8,79,.28);
  grip(g,14,0,3,6,7);break}
 }
 const size=[0,105,110,94,104,0,98,115,94,182,160][i];
 return {root,actuators,size,update(t,e){
  for(let fn of updates)fn(t,e);for(let [m,d] of moves)m.position.z=e*d;
  root.position.set(0,i===10?-(25-50*t)*.43:0,-(i===9?57:0)-11*e)
 }}
}
