const T=window.THREE,V=(...v)=>new T.Vector3(...v)
const {sin,cos,abs,hypot,atan2,min,max,PI,sign}=Math,clip=(x,a=-1,b=1)=>min(b,max(a,x)),mix=(x,y,t)=>x+(y-x)*t
const black=0x171b23,white=0xfff9e7,yellow=0xffc410,red=0xff481f,blue=0x116be3,cement=0xbebfba
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
const mats=new Map(),cube=new T.BoxGeometry()
function material(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}));return mats.get(c)}
function mesh(p,g,c,x=0,y=0,z=0){let a=new T.Mesh(g,material(c));a.position.set(x,y,z);p.add(a);return a}
function box(p,c,x,y,z,w,h,d){let a=mesh(p,cube,c,x,y,z);a.scale.set(w,h,d);return a}
function batch(parent){
 parent.updateWorldMatrix(true,true);let inv=parent.matrixWorld.clone().invert(),groups=new Map(),drop=[]
 parent.traverse(o=>{if(!o.isMesh||o.material.transparent)return
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
 if(!groups.has(o.material))groups.set(o.material,[])
 groups.get(o.material).push(g);drop.push(o)})
 drop.forEach(o=>o.removeFromParent())
 for(let [mat,gs] of groups){let g=new T.BufferGeometry();for(let attr of ['position','normal','uv'])g.setAttribute(attr,new T.Float32BufferAttribute(gs.flatMap(x=>Array.from(x.attributes[attr].array)),attr==='uv'?2:3));mesh(parent,g,mat)}
}
// Dimensions in metres, half-extents for collision. Fictional game tuning.
const rigs=[
 ['Taxi','Checker cab',1280,.95,2.08,1.35,1.32,.35,1,1,0xffb70d],
 ['Obsidian','Wedge panel van',1980,1.02,2.46,1.82,1.57,.41,.86,.84,0x222631],
 ['Night Train','High-roof estate',1540,.93,2.4,1.75,1.56,.35,.97,.94,0x254575],
 ['Ochre','Trail wagon',1130,.92,2.12,1.94,1.35,.43,.91,1.15,0xff9514],
 ['Enough','Electric step-through',205,.35,.98,1.21,.68,.295,.84,1.21,0x667778],
 ['Living Room','Six-wheel lounge truck',7540,1.27,4,3.32,2.54,.51,.46,.65,0x9aabb4],
 ['Hot Seat','Suspension chair',168,.58,.72,1.64,.47,.235,.72,1.37,0xb3c2c8],
 ['Loop','Park shuttle',2380,1.04,1.98,2.59,1.36,.37,.59,1.06,0xeeeae1],
 ['Feed','Social minivan',1700,.99,2.33,1.92,1.48,.37,.83,.98,0x2864c4]
].map(([name,kind,m,W,L,h,ax,r,drive,turn,col],id)=>({name,kind,m,W,L,h,ax,r,drive,turn,col,id,I:id?m*(W*W+L*L)*.32:2150}))
const fit=k=>rigs[k.id||0]
function equip(k,id){
 k.id=id
 let {L,W}=fit(k)
 if(id)for(let p of k.panels){p.x*=W/.95;p.z*=L/2.08}
 return k
}
function custom(id,base,body,carRoot,dentMat,shell){
 const {col,W,L,h,ax,r}=rigs[id],metal=0x98a6b2,glass=0x152c40,trim=0x0e1319,orange=0xff6509,tyre=0x17181d
 const parts=group(body),pieces=[],tires=[],sides=[-1,1],lamp=new T.MeshBasicMaterial({color:0xfff3c9})
 const B=(...a)=>box(parts,...a)
 function rod(p,c,x,y,z,X,Y,Z,w=.045,d=w){
 let v=V(X-x,Y-y,Z-z),a=box(p,c,(X+x)/2,(Y+y)/2,(Z+z)/2,w,v.length(),d)
 a.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return a
 }
 function disc(p,c,x,y,z,r,d,front=false){
 let a=mesh(p,new T.CylinderGeometry(r,r,d,24),c,x,y,z)
 if(front)a.rotation.x=PI/2;else a.rotation.z=PI/2
 }
 function loft(c,y,Y,w,W,z1,z2,Z1,Z2){
 let g=new T.BoxGeometry(2,1,2,10,5,14),p=g.attributes.position
 for(let i=0;i<p.count;i++){
 let t=p.getY(i)+.5
 p.setXYZ(i,p.getX(i)*mix(w,W,t),mix(y,Y,t),mix(mix(z1,Z1,t),mix(z2,Z2,t),p.getZ(i)*.5+.5))}
 g.computeVertexNormals();mesh(parts,g,c)
 }
 function part(c,x,y,z,w,H,d,off=0){
 let g=group(body,x,y,z);shell(g,c,0,0,off,w,H,d,[x,y,z])
 let loose=box(base,c,0,0,0,w,H,d);pieces.push({g,loose});return g
 }
 function rim(p,R,w){
 for(let [q,l,c] of [[1,1,tyre],[.91,1.04,0x222329],[.66,1.06,metal],[.61,1.08,trim],[.42,1.1,0x373e47],[.22,1.16,metal]])disc(p,c,0,0,0,q*R,l*w)
 for(let j=0;j<6;j++)disc(p,trim,0,.32*R*sin(j*PI/3),.32*R*cos(j*PI/3),R*.059,w*1.13)
 batch(p)
 }
 for(let z of (id===5?[-ax,1.72,2.86]:[-ax,ax]))for(let s of id===4?[0]:sides){
 let width=id===4?.143:r*.69,x=s*(W-width*.45),g=group(carRoot,x,r,z),wheel=group(g)
 rim(wheel,r,width);g.userData.corner=(z<0?0:2)+(s>0?1:0);tires.push(g)
 if(id!==4&&id!==6){
 B(trim,x*.93,r*1.46,z,.32,r*.99,r*2.31)
 for(let j=-2;j<=2;j++)B(id===3?col:trim,x+s*.023,r+1.13*r*cos(j*.55),z+1.13*r*sin(j*.55),width*.99,.092,r*.7).rotation.x=j*.55
 }}
 if([1,2,3,8].includes(id)){
 let high=id===3,van=id===1,feed=id===8,y=high?1.07:.94,front=high?-1.03:feed?-1.62:-1.68,roof=high?-.58:van?-.37:-.67,back=van?1.74:L-.24
 loft(col,.36,y,W*.88,W,-L+.17,L-.13,-L,L)
 loft(glass,y,h-.085,W*.99,W*.87,front,L,roof,back)
 loft(col,h-.085,h,W*.895,W*.85,roof-.025,back+.025,roof+.06,back-.05)
 loft(col,y-.12,y+.017,W,W*.97,-L,front+.12,-L+.015,front+.12)
 for(let s of sides){
 let pillar=(a,b,w,c=col)=>rod(parts,c,s*W,y,a,s*W*.88,h-.07,b,.065,w)
 pillar(front,roof,.084);pillar(L,back,.108);pillar(.17,.14,.071,trim)
 if(!van)pillar(1.13,1.04,.068)
 if(van&&s===1)loft(col,y,h-.08,W,W*.89,.18,L,.13,back)
 B(high?col:metal,s*W,y,.04,.023,.033,2*L-.13)
 B(trim,s*(W+.064),y+.11,front+.33,.19,.13,.23)
 B(trim,s*(W+.014),y-.11,-.045,.05,.049,.19)
 if(feed){for(let j=0;j<5;j++)B(j%2?white:0x65d7ff,s*W*.965,y+.29,-.53+j*.45,.047,.27,.38).rotation.z=s*.13}
 }
 B(trim,0,y-.19,-L,1.88*W,.33,.058)
 for(let j=0;j<6;j++)B(high?trim:metal,0,y-.32+.051*j,-L-.033,W*1.83,.012,.018)
 for(let s of sides){
 if(high)for(let a of [.5,.835]){disc(parts,trim,s*a,y-.18,-L-.035,.145,.072,true);disc(parts,lamp,s*a,y-.18,-L-.079,.107,.025,true)}
 else B(lamp,s*.73,y-.115,-L-.049,.32,.047,.035)
 B(red,s*W*.81,y-.16,L,.19,.245,.055)}
 if(high){let spare=group(parts,0,1.02,L+.12);spare.rotation.y=PI/2;rim(spare,.418,.27)}
 part(col,0,y+.024,front,W*1.68,.044,L+front-.03,-(L+front)/2)
 part(trim,0,.473,-L,W*2,.18,.156)
 part(col,0,y-.053,L-.018,W*1.36,.443,.058)
 for(let s of sides)part(col,s*W*.982,y-.262,-.96,.054,.475,1.12,.56)
 }else if(id===5){
 B(trim,0,.729,0,2.21,.5,7.8)
 B(col,0,1.16,-2.96,2.48,.6,2.03);B(glass,0,2.04,-2.96,2.4,1.31,2.02);B(col,0,2.754,-2.96,2.52,.16,2.08)
 B(trim,0,1.14,-3.99,1.53,.64,.045)
 for(let i=0;i<6;i++)B(metal,0,.87+i*.102,-4.025,1.53,.032,.045)
 for(let s of sides){
 for(let z of [-3.94,-2.13])B(col,s*1.19,2,z,.1,1.38,.1)
 B(lamp,s*.993,1.13,-4,.34,.26,.034)
 B(orange,s*.82,2.86,-3.77,.14,.081,.123)
 B(0x464f5a,s*1.17,1.9,2.78,.16,2.62,2.32)
 for(let j=0;j<3;j++)B(metal,s*1.25,2.06,1.95+j*.63,.12,2.54,.16).rotation.x=-.25
 B(red,s*.98,1,3.97,.4,.14,.065)}
 B(col,0,2.03,2.67,2.4,2.44,2.49)
 B(0x39424b,0,3.23,.99,2.54,.17,5.99)
 for(let z of [-1.81,1.49]){
 B(0x403128,0,2,z,2.42,2.21,.12)
 for(let j=0;j<6;j++)B(0x906442,-1.15+j*.46,2,z-sign(z)*.09,.048,2.25,.15)
 for(let j=0;j<5;j++)B(0x906442,0,1.1+.45*j,z-sign(z)*.09,2.41,.052,.18)}
 for(let j=0;j<4;j++){
 B(0xffce93,0,1.21,-1.26+j*.73,1.16,.34,.694)
 B(0xffdfae,0,1.64,-1.26+j*.73,.32,.76,.693).rotation.z=.14}
 for(let s of sides)B(lamp,s*.87,3.125,-.14,.113,.048,2.61)
 part(col,0,1.499,-3.98,2.32,.24,.066);part(trim,0,.603,-4,2.55,.24,.18)
 part(0x434c57,0,2.2,3.966,2.22,1.84,.13)
 for(let s of sides)part(col,s*1.23,1.28,-3.78,.06,.52,1.46,.73)
 }else if(id===6){
 B(trim,0,.74,0,.93,.145,1.01);B(col,0,.613,0,.87,.11,1.05)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)B(0x242d39,-.331+i*.22,.929+j*.19,.367+j*.036,.213,.183,.16).rotation.x=.18
 for(let s of sides){
 rod(parts,metal,s*.46,.59,.37,s*.46,1.65,.56,.064)
 for(let z of [-ax,ax]){
 rod(parts,metal,s*.43,r,z,s*.29,.6,-z*.63,.085)
 rod(parts,trim,s*.39,r,z,s*.39,.622,z,.064)
 for(let j=0;j<8;j++)mesh(parts,new T.CylinderGeometry(.068,.068,.017,10),j<6?metal:orange,s*.39,.31+j*.036,z)
 }}
 part(col,0,.665,-.52,.93,.08,.067);part(trim,0,.287,-.64,.88,.062,.152);part(metal,0,1.622,.57,.94,.076,.071)
 for(let s of sides)part(trim,s*.468,.72,-.43,.069,.158,.85,.425)
 }else if(id===4){
 B(trim,0,.226,0,.36,.09,.85)
 rod(parts,col,0,.233,-.312,0,.89,-.648,.355,.19)
 rod(parts,col,0,.89,-.648,0,1.136,-.53,.24,.15)
 rod(parts,trim,0,.294,-.68,0,.87,-.603,.085)
 rod(parts,trim,0,.294,.68,0,.231,.15,.11)
 loft(col,.27,.69,.174,.194,.11,.27,.22,.891)
 B(trim,0,1.129,-.53,.7,.046,.056);B(red,0,.681,.89,.29,.064,.05)
 B(lamp,0,.874,-.744,.266,.06,.04)
 part(trim,0,1.168,-.525,.18,.064,.118);part(col,0,.49,-.702,.164,.049,.29)
 part(trim,0,.744,.56,.402,.114,.712)
 for(let s of sides)part(col,s*.176,.247,-.386,.044,.104,.741,.37)
 }else{
 B(trim,0,.63,0,W*1.95,.66,3.88)
 loft(glass,.88,2.26,W,W,-L,L,-L+.06,L-.06)
 loft(col,2.26,2.48,W,W*.918,-1.93,1.93,-1.72,1.72)
 B(trim,0,2.53,0,1.55,.15,1.86)
 for(let s of sides){
 for(let a of sides)B(col,s*1.008,1.54,a*1.85,.105,1.52,.103)
 B(0xb69895,s*1.026,.846,0,.042,.425,3.71)
 for(let z of [-.81,0,.81])B(trim,s*W,1.46,z,.063,1.85,.067)
 B(lamp,s*.72,.91,-L,.43,.082,.033);B(red,s*.72,.91,L,.43,.082,.033)}
 part(col,0,.61,-L,2.02,.248,.07);part(trim,0,.378,-L,2,.165,.089);part(col,0,.56,L,2,.33,.079)
 for(let s of sides)part(0x294254,s*1.056,1.023,-.75,.038,1.11,1.497,.748)
 }
 batch(parts)
 parts.traverse(a=>{if(a.isMesh&&!a.material.isMeshBasicMaterial)a.material=dentMat(a.material.color)})
 let stripe=box(body,red,0,.59,0,.019,.082,min(L,1.12))
 return {tires,pieces,stripe}
}
export const ids=['','obsidian','night','ochre','enough','lounge','seat','loop','feed']
// The city passes a kit: a dent material, subdivided shells and a group for loose pieces.
export function makeLabVehicle(parent,name,kit){
 const id=ids.indexOf(name),spec=rigs[id],root=group(parent),body=group(root),offstage=kit?.yard||new T.Group(),lamps=group(parent)
 const {tires,stripe,pieces}=custom(id,offstage,body,root,kit?.dentMat||material,kit?.shell||box)
 stripe.visible=false
 for(const p of pieces)p.loose.visible=false
 const bulb=new T.MeshBasicMaterial({color:0xff4d26})
 for(let s of [-1,1])box(lamps,bulb,s*spec.W*.69,id===5?1.18:id===6?.66:id===4?.68:.78,spec.L+.062,spec.W*.43,.074,.055)
 root.userData.roll=(dt,c)=>{
  body.rotation.set(c.pitch||0,0,id===4?-.35*c.steer*Math.min(1,Math.abs(c.v)/5):c.roll||0)
  for(let g of tires){g.rotation.y=g.position.z<0?-c.steer*.51:0;g.children[0].rotation.x-=dt*c.v/spec.r}
 }
 return {root,lamps,color:spec.col,pieces,stripe}
}
