/* Little River. Dimensions in metres. Seeded vegetation, structures and
   free-surface records are independent of frame rate and playback direction. */
export default function makeGorge(T,api){
const {ground:G,scene:S}=api,V=T.Vector3,P=Math.PI,{sin,cos,abs,sqrt,max,min,exp}=Math,
 clamp=x=>min(1,max(0,x)),s=(a,b,t)=>{let x=clamp((t-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,x)=>a+(b-a)*x;
let seed=3471;const R=()=>((seed=seed*16807%2147483647)/2147483647),j=n=>n*(R()*2-1),pick=a=>a[Math.floor(R()*a.length)];
const stone=[0x697173,0x596260,0x655e51,0x867866,0x524c46,0x3f4648],wood=[0x84603b,0x715136,0x704427,0x99704d],moss=[0x667435,0x50632e,0x798740,0x404e25],oak=[0xc59356,0xa97a48,0xac733d],iron=0x32302b,cu=0xc37341,tin=0xc7c8b9;
const matte=new T.MeshPhongMaterial({vertexColors:true,shininess:6,specular:0x161412,side:T.DoubleSide}),metal=new T.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0xd0b99a,side:T.DoubleSide}),glass=new T.MeshPhysicalMaterial({color:0xc4e7d9,transparent:true,opacity:.25,depthWrite:false,roughness:.065,clearcoat:1,ior:1.45,side:T.DoubleSide}),fire=new T.MeshBasicMaterial({vertexColors:true}),wet=new T.MeshPhongMaterial({vertexColors:true,specular:0x829aa8,shininess:64,transparent:true,opacity:.91,side:T.DoubleSide});
const box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(.5),ball=new T.SphereGeometry(.5,12,8),rod=new T.CylinderGeometry(.5,.5,1,16),pin=new T.CylinderGeometry(.5,.5,1,6),Y=new V(0,1,0),pt=(...a)=>new V(...a),q=new T.Quaternion(),col=new T.Color(),up=new V(),nrm=new V();
let group,sets;
function begin(name,x,y,z,parent=S){group=new T.Group();group.name=name;group.position.set(x,y,z);parent.add(group);sets=new Map();return group}
function end(){
 for(let [material,{p,n,c,ix}] of sets){let g=new T.BufferGeometry();for(let [k,v] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));g.setIndex(ix);
 let m=new T.Mesh(g,material);m.castShadow=material===matte||material===metal;m.receiveShadow=m.castShadow;group.add(m)}
 return group
}
function put(shape,C,x,y,z,w=1,h=1,d=1,a=0,b=0,f=0,mat=matte){
 if(!sets.has(mat))sets.set(mat,{p:[],n:[],c:[],ix:[]});let {p,n,c,ix}=sets.get(mat),off=p.length/3,{position:v,normal:u}=shape.attributes;
 if(a!==null)q.setFromEuler(new T.Euler(a,b,f,'YXZ'));
 col.set(Array.isArray(C)?pick(C):C);
 for(let i=0;i<v.count;i++){up.set(v.getX(i)*w,v.getY(i)*h,v.getZ(i)*d).applyQuaternion(q);p.push(up.x+x,up.y+y,up.z+z);
 nrm.set(u.getX(i)/w,u.getY(i)/h,u.getZ(i)/d).normalize().applyQuaternion(q);n.push(nrm.x,nrm.y,nrm.z);c.push(col.r,col.g,col.b)}
 if(shape.index)for(let i of shape.index.array)ix.push(i+off);else for(let i=0;i<v.count;i++)ix.push(i+off)
}
const B=(...a)=>put(box,...a),O=(...a)=>put(ball,...a),D=(...a)=>put(rod,...a),K=(...a)=>put(rock,...a);
function bar(C,r,x,y,z,X,H,Z,shape=pin,mat=matte){
 const axis=pt(X-x,H-y,Z-z),h=axis.length();if(!h)return;
 q.setFromUnitVectors(Y,axis.normalize());put(shape,C,(x+X)/2,(y+H)/2,(z+Z)/2,r,h,r,null,0,0,mat)
}
function ring(c,x,y,z,r,t,mat=metal){put(new T.TorusGeometry(r,t,6,36),c,x,y,z,1,1,1,P/2,0,0,mat)}
function turn(c,x,y,z,profile,mat=metal){put(new T.LatheGeometry(profile.map(([u,v])=>new T.Vector2(u,v)),40),c,x,y,z,1,1,1,0,0,0,mat)}
function pipe(c,pts,r,n=32,mat=metal){put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>pt(...a))),n,r,8),c,0,0,0,1,1,1,0,0,0,mat)}
function particles(name,count,c,size){
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*3),3);g.setAttribute('position',pos);
 let m=new T.Points(g,new T.PointsMaterial({color:c,size,transparent:true,depthWrite:false,opacity:.78}));m.name=name;m.frustumCulled=false;S.add(m);
 return function(show,fn){m.visible=!!show;if(show){for(let i=0;i<count;i++)fn(pos,i);pos.needsUpdate=true}}
}
const porchY=G(20,0)+.83,by=G(-10,-88),bridgeY=by+2.1,deck=x=>bridgeY-.56*max(0,1-((x+10)/6)**2),sy=G(34,-108),penY=3.05;
const firebox=pt(34,sy+.44,-107.27),embers=pt(22,porchY+.68,-.45),jars=[];
// The 24 by 10 foot gallery, a buttoned oxblood chair and a barrel pit.
begin('Back porch • white oak, 24 × 10 ft',20,porchY,0);
for(let i=0;i<19;i++){let z=(i-9)*.1604;B(wood,0,-.04,z,7.315,.08,.155);for(let x of [-3.44,-1.15,1.15,3.44])D(iron,x,.001,z,.016,.004,.016)}
for(let x of [-3.45,-1.15,1.15,3.45]){
 B(wood,x,-.16,0,.16,.23,3.06);
 for(let z of [-1.4,1.4]){
 B(wood,x,-.51,z,.21,1.02,.21);K(stone,x,-.78,z,.45,.48,.44);
 if(z<0&&abs(x)<3)continue;
 B(0xddc8a0,x,1.37,z,.14,2.74,.14);B(wood,x,2.65,z,.21,.23,.21);
 bar(wood,.09,x,2.07,z,x-Math.sign(x)*.54,2.63,z,box)
 }}
for(let z of [-1.4,1.4])B(wood,0,2.76,z,7.32,.2,.16);
for(let x of [-3.45,3.45]){B(wood,x,.93,0,.13,.088,2.85);B(wood,x,.15,0,.11,.08,2.85);for(let z=-1.2;z<1.3;z+=.2)B(0xf4dfbd,x,.52,z,.044,.75,.044)}
for(let i=0;i<4;i++)B(wood,0,-.18*(1+i),-1.67-.286*i,2.26,.14,.288);
for(let i=-18;i<=18;i++)B(i%4?0xa88e6d:0x8b674a,i*.196,1.26,1.49,.188,2.55,.08);
for(let x of [-2,1.65]){
 B(0x3f4b4a,x,1.51,1.427,1.52,1.3,.055);
 for(let a of [-.76,0,.76])B(0xf6deab,x+a,1.51,1.39,.063,1.39,.065);
 for(let a of [-.66,0,.66])B(0xf6deab,x,1.51+a,1.39,1.59,.067,.067)
}
const wine=0x7f2724;
B(wine,-1.43,.38,.25,1.05,.31,.92);O(0xaa4935,-1.43,.59,.19,1.12,.32,1.03);O(wine,-1.43,1.06,.65,1.18,1.66,.46,-.12);
for(let a of [-1,1]){
 let x=-1.43+a*.49;O(wine,x,1.2,.49,.32,1.05,.67,-.21);O(wine,x,.56,.22,.32,.65,.99);
 D(0xa2372a,x,.83,.17,.26,1.14,.26,P/2);D(0xdaba6f,x,.83,-.407,.057,.014,.057,P/2);
 for(let z of [-.12,.59])D(wood,x,.14,z,.092,.28,.092);
 for(let i=0;i<3;i++)O(0x542225,-1.43+a*.17,.92+i*.24,.426+i*.031,.054,.053,.044)
}
for(let x of [1.53,2.47])for(let z of [-.71,-.19])bar(iron,.046,x,0,z,x,.95,-.45);
D(iron,2,.99,-.45,.72,1.35,.72,0,0,P/2,metal);
for(let x of [1.4,2.6])D(0x695349,x,.99,-.45,.737,.047,.737,0,0,P/2,metal);
D(iron,2.53,1.55,-.45,.122,.74,.122);D(iron,2.53,1.94,-.45,.216,.043,.216);
B(iron,2,1.03,-.855,.53,.05,.05);
for(let i=0;i<18;i++)put(rock,pick([0xff8121,0xcd3c14,0xfec653]),2+j(.41),.67+j(.04),-.62+j(.1),.12,.08,.1,0,0,0,fire);
end();
// Crossarms with green glass insulators, and two independent loose cable ends.
let wy=G(13,-15)+4;
begin('Party line',0,0,0);
for(let [x,z,y] of [[13,-15,wy+.7],[17,0,porchY+3.76],[-11,44,G(-11,44)+4.6]]){
 bar(wood,.19,x,G(x,z)-.14,z,x,y+.29,z,rod);B(wood,x,y,z,1.72,.15,.16);
 for(let a of [-.64,.64]){D(iron,x+a,y+.16,z,.044,.28,.044);D(0x76998d,x+a,y+.24,z,.124,.16,.124,0,0,0,metal);D(0x456c61,x+a,y+.196,z,.163,.046,.163,0,0,0,metal)}
}
pipe(0x2d2620,[[16.36,porchY+4,0],[3,3.4,21],[-10.36,G(-11,44)+4.84,44]],.019);
end();
const wires=[0,1].map(i=>{let g=new T.PlaneGeometry(.041,1,1,38),m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x261e1b,side:T.DoubleSide}));S.add(m);m.frustumCulled=false;return g.attributes.position});
function vibrate(t,mid){
 let dt=max(0,t-4.1),drop=s(0,.68,dt),twang=.37*exp(-1.25*dt)+.025*mid;
 for(let k=0;k<2;k++){let a=wires[k];
 for(let i=0;i<=38;i++){let u=i/38,h=(k?1:-1),f=k?1-u*.5:u*.5;
 let X=13.64+4*f+h*drop*u*u*.38,Y0=mix(wy+.94,porchY+4,f)-.89*sin(P*f)-drop*(k?3.2:2.52)*u**3+twang*sin(39*dt-9*u)*u,Z=-15+15*f+h*drop*u*u*1.42;
 for(let b=0;b<2;b++)a.setXYZ(2*i+b,X+(b-.5)*.043,Y0+(b-.5)*.029,Z)
 }a.needsUpdate=true}
}
// Thin-soil maize, tassels and ears. Leaves arch away from each node.
begin('Hillside corn',25,0,-5);
for(let i=0;i<55;i++){
 let x=(i%5-2)*.6+j(.09),z=(Math.floor(i/5)-5)*.43+j(.12),y=G(25+x,-5+z),h=1.67+j(.43);
 bar(0x81933a,.036,x,y,z,x,y+h,z);
 for(let a=0;a<7;a++){let f=a*2.42+i,dx=.25*sin(f),dz=.25*cos(f),H=y+h*(.22+.091*a);
 let C=pick([0x728422,0x819137,0x637920,0x93a343]);
 bar(C,.075,x,H,z,x+dx,H+.225,z+dz,box);bar(C,.049,x+dx,H+.225,z+dz,x+1.75*dx,H+.13,z+1.75*dz,box)}
 O(0xe7b44f,x+.064,y+h*.6,z,.121,.36,.122,0,0,-.29);
 for(let k=-1;k<=1;k++)bar(0xe3c173,.018,x,y+h-.08,z,x+k*.089,y+h+.14+j(.07),z+j(.08))
}
end();
// Walls of weathered slate, gold seams on the high crown and loose talus.
function bluff(x,z,r,h,title){
 let y=G(x,z);begin(title,x,y,z);
 for(let i=0;i<22;i++){let a=R()*6.283,l=i?R()**.55:0,X=l*r*cos(a),Z=l*r*sin(a)*.61,H=(1-l*.65)*h;
 let k=pick(stone);
 for(let b=0;b<4;b++)K(b===3&&i%4===0?moss:k,X+.077*b,H*(.254*b-.09),Z,r*(.78-.064*b),H*.77,r*(.74-.045*b),j(.121),a,-.117+j(.045))
 }
 for(let i=0;i<60;i++){let a=6.283*R(),X=cos(a)*r*1.2,Z=sin(a)*.85*r;K(i%4?stone:moss,X,G(x+X,z+Z)-y,Z,r*.24,r*.15,r*.29,j(.38),a,j(.23))}
 end()
}
bluff(12,-210,7,7.8,'Rocky Top • high crag');bluff(38.5,-111,2.9,4.6,'Thin soil and flint');
function barrel(x,y,z,r,h,colors=wood,lid=true){
 for(let i=0;i<22;i++){
 let a=2*P*i/22;B(colors,x+sin(a)*r,y+h*.5,z+cos(a)*r,.283*r,h,.087*r,0,a)
 }
 for(let a of [.1,.28,.78,.94])D(iron,x,y+h*a,z,r*2.17,.052,r*2.17,0,0,0,metal);
 D(lid?colors:0x8a4a24,x,y+h*(lid?.985:.859),z,1.98*r,.03,1.98*r)
}
begin('Laurel hollow • river-stone furnace',34,sy,-108);
for(let i=0;i<14;i++){
 let a=i*P/7;
 for(let k=0;k<5;k++){
 let t=a+.21*(k%2);if(k>0&&k<4&&cos(t)>.875)continue;
 K(stone,.797*sin(t),.087+.156*k,.797*cos(t),.488,.252,.41,j(.04),t,j(.061));
 }}
D(0x211916,0,.405,0,1.43,.79,1.43);
for(let i=0;i<26;i++)put(rock,pick([0xe65a22,0xff9922,0xe14115,0xffcb59]),j(.282),.342+j(.093),.76+j(.085),.15,.136,.126,0,j(.23),0,fire);
const bowl=[[.35,.68],[.67,.73],[.79,.81],[.87,1.02],[.87,1.2],[.78,1.44],[.64,1.55],[.454,1.67],[.394,1.81],[.39,1.94],[.44,1.957],[.44,1.995],[.365,1.998],[.36,1.86]];
turn(cu,0,0,0,bowl);
for(let [r,h] of [[.795,.824],[.872,1.129],[.641,1.554],[.4,1.907]]){
 ring(0x99532e,0,h,0,r,.017);
 for(let i=0;i<42;i++){let a=i*2*P/42;put(rock,0xd99150,r*sin(a),h,r*cos(a),.048,.048,.048,0,a,0,metal)}
}
ring(0xead9ab,0,2,0,.418,.035,matte);
pipe(cu,[[.63,2.6,0],[1.3,2.49,0],[1.64,2.31,0],[1.64,1.13,0]],.046);
pipe(cu,[[1.93,1.13,0],[1.93,2.15,0],[2.24,2.25,0],[3.24,1.97,0],[3.85,1.71,0]],.039);
barrel(3.45,0,0,.685,1.28,[0x957449,0x774e2e,0x88663b],false);
D(0x405f58,3.45,1.123,0,1.311,.02,1.311,0,0,0,wet);
let worm=[];for(let i=0;i<=7*14;i++){let a=i*P/7;worm.push([3.45+.4*cos(a),1.71-i*.013,.4*sin(a)])}
worm.push([3.875,.39,.4],[3.875,.32,.89]);pipe(0xea9054,worm,.033,210);
for(let x of [-1,-2.23,-3.42]){barrel(x,0,-1.49,.505,.933,oak,false);for(let i=0;i<24;i++){let d=R()*.41;O(0xe1bb7a,x+d*cos(i),.817,-1.49+d*sin(i),.088,.034,.088)}}
for(let x of [-2.261,-.79])for(let z of [.821,1.381])B(wood,x,.43,z,.09,.86,.09);
for(let i=0;i<3;i++)B(wood,-1.51,.867,.84+.26*i,1.83,.085,.251);
for(let i=0;i<5;i++){
 let x=-1.5+(i===0?0:(i%2?-1:1)*.305*Math.ceil(i/2)),z=1.1+j(.082);
 jars.push(pt(34+x,sy+1.04,z-108));
 turn(0xe3faff,x,.91,z,[[0,0],[.095,.002],[.102,.025],[.102,.216],[.083,.241],[.081,.275],[.075,.275],[.074,.24]],glass);
 D(0xabcac1,x,1.016,z,.18,.194,.18,0,0,0,wet);
 ring(0xe4eacb,x,1.117,z,.092,.006);ring(tin,x,.933,z,.098,.004);
 for(let k=0;k<13;k++){let a=k*2.4;put(rock,0xf1f6e2,x+.083*sin(a),1.12+j(.005),z+.083*cos(a),.012,.01,.012,0,0,0,metal)}
 D(tin,x,1.181,z,.175,.039,.175,0,0,0,metal);ring(0xb6ad92,x,1.163,z,.086,.006)
}
// Split-log water supply. A wedge of sod props the run above the receiving tub.
for(let i=1;i<=5;i++){let y=1.22+i*.29;for(let a of [-1,1])B(wood,3.44+a*.16,y/2,-i*1.52,.114,y,.114)}
for(let a of [-1,1])B(wood,3.44+a*.114,2.06,-4.86,.31,.054,6.69,.19,0,a*.71);
B(0x7bafa2,3.44,2.06,-4.86,.186,.04,6.67,.19,0,0,wet);
bar(wood,.55,-4.8,.28,-2.4,-3.29,.47,2.18,rod);
for(let i=0;i<24;i++)K(moss,-4.76+.063*i,.54+.008*i,-2.4+.19*i,.54,.21,.42,j(.14),j(.55));
end();
const flume=begin('Flume heel',37.44,sy+1.59,-109.63);
for(let a of [-1,1])B(wood,a*.114,-.113,.603,.31,.054,1.349,.19,0,a*.71);
B(0x7bafa2,0,-.113,.603,.19,.04,1.33,.19,0,0,wet);end();
const thump=begin('White oak • thump keg',35.81,sy,-108);barrel(0,0,0,.436,1.154,oak);end();
const cap=begin('Boiler cap',34,sy+2,-108);
turn(0xcb7846,0,0,0,[[.442,0],[.448,.043],[.369,.069],[.31,.205],[.163,.37],[.117,.532],[.072,.61],[0,.616]]);
pipe(cu,[[0,.49,0],[.154,.612,0],[.41,.633,0],[.659,.6,0]],.067);ring(0xe59755,0,.06,0,.379,.021);end();
// Pen. Gate pivots on its left hinge, boards submerge under first crest.
begin('Cane Creek duck run',32,penY,-38);
function slats(x,z,X,Z,count){
 for(let i=0;i<=count;i++){let a=mix(x,X,i/count),b=mix(z,Z,i/count);
 B(wood,a,-.299,b,.096,1.814+j(.096),.091,0,0,j(.045))}
 for(let y of [.094,.433])bar(wood,.079,x,y,z,X,y,Z,box)
}
for(let a of [-1,1]){slats(a*2.5,-2,a*2.5,2,15);slats(a*2.5,2,a*1.13,2,6)}
slats(-2.5,-2,2.5,-2,19);end();
let gate=begin('Duck gate',30.87,penY,-36);slats(0,0,2.26,0,9);bar(wood,.085,0,.044,.086,2.26,.55,.086,box);end();
begin('Mossy riffle',35,3.05,-42);
for(let i=0;i<60;i++){
 let a=i*2.4,l=1.48+4.8*R(),x=l*cos(a),z=l*sin(a),r=.228+R()*.72;
 if(x<-.54&&z>1||z>0&&abs(x)<1.6)continue;
 K(stone,x,-.33,z,r,r*1.09,r*1.53,.23,a,.4);if(r>.7)K(moss,x,.039,z,.73*r,.27,.86*r,.16,a,.19)
}
end();
// Sinks and hanging bridge. The uprights stay anchored as the span rolls.
begin('The Sinks • gorge and abutments',-10,by,-88);
for(let side of [-1,1]){
 for(let i=0;i<43;i++){
 let z=-12+i*.55,x=side*(3.88+.48*cos(z*.68)+j(.387)),h=1.34+3*s(-3,-8,z)+j(.47);
 for(let k=0;k<3;k++)K(stone,x+.32*k*side,h*(.31*k-.067),z,3.48-.46*k,h*.75,2.37,j(.12),j(.29),-.127*side);
 if(i%2)K(moss,x+.68*side,h*.81,z,1.72,.57,1.44,j(.17),j(.56))
 }
 for(let z of [-.88,.88]){
 B(wood,side*6,2,z,.249,4.91,.245);bar(iron,.055,side*6,4.3,z,side*8,.13,z);
 for(let y of [2.13,3.78,4.22])D(iron,side*6,y,z,.344,.087,.344)
 }
 for(let i=0;i<11;i++)B(wood,side*(6.18+.296*i),1.93-.18*i,0,.32,.17,1.72)
}
for(let i=0;i<72;i++){let x=j(4.9),z=-9.76+j(1.45);K(stone,x,1.24,z,2+j(.7),3.55+j(.42),1.88+j(.58),j(.24),j(.81),j(.37))}
end();
let span=begin('Swinging Footbridge',-10,by,-88);
for(let i=0;i<42;i++){
 let x=(i+.5)*12/42-6,h=deck(x-10)-by;
 B(wood,x,h-.068,0,.278,.117,1.65+j(.091),j(.031),j(.025),x*.032);
 for(let a of [-1,1])D(iron,x,h,a*.687,.033,.024,.033)
}
for(let a of [-1,1]){
 for(let h of [-.14,.934,1.21]){
 let path=[];for(let i=-12;i<=12;i++){let x=i*.5;path.push([x,deck(x-10)-by+h+(h>0?.68:0)*(x/6)**2,.77*a])}
 pipe(iron,path,h<0?.049:.034)
 }
 for(let i=-9;i<=9;i++){let x=i*.6,h=deck(x-10)-by;bar(iron,.022,x,h-.13,a*.77,x,h+1.21+.68*(x/6)**2,a*.77)}
}
end();
let dam=begin('Log crib and stop planks',-10,by+3.15,-96);
for(let i=0;i<8;i++)D(wood,0,.17+i*.263,0,.275,5.97,.275,0,0,P/2);
for(let x of [-2.28,-.94,.94,2.28])B(wood,x,1.12,.21,.172,2.47,.144);
end();
let logs=[];for(let i=0;i<7;i++){let l=begin('Driftwood',0,0,0);let len=4.3+R()*2.9;D(wood,0,0,0,.385,len,.385,0,0,P/2);
for(let a of [-1,1])D(oak,a*len*.5,0,0,.322,.021,.322,0,0,P/2);
bar(wood,.12,.65,0,0,1.41,.38,.21);end();logs.push(l)}
// Fixed-step local-inertia shallow water. Each intercell discharge is
// debited and credited once. The unrendered reach to the pond stores
// runoff in a delay line. The outlet ledger includes drainage below the pen.
const hydro=(()=>{
 const dt=1/40,n=29,h=new Float64Array(n),velocity=new Float64Array(n+1),dv=h.slice(),width=Array.from(h,(x,i)=>5.72-.91*cos(i*.32)),delay=new Float64Array(180),frames=[];
 let impounded=310,tail=0,pond=0,discharged=0,error=0;
 for(let m=0;m<=80/dt;m++){
 let t=m*dt;dv.fill(0);
 let breach=min(impounded,dt*47*s(0,.5,t)*(impounded/310)**.59);
 impounded-=breach;dv[0]+=breach;
 for(let i=1;i<n;i++){
 let a=i-1,b=i,dh=h[a]-h[b];
 let v=velocity[i]=max(-6.6,min(6.6,(velocity[i]+9.81*dt*dh)/(1+dt*(.12+.049*abs(velocity[i])))));
 if(v<0){a=i;b=i}
 const q=h[a]*min(width[a]*.47,abs(v)*dt*min(width[i],width[i-1]));
 dv[a]-=q;dv[b]+=q
 }
 let out=min(h[n-1]*width[n-1]*.45,dt*8.72*h[n-1]**1.5);
 dv[n-1]-=out;
 let k=m%delay.length;pond+=delay[k];tail+=out-delay[k];delay[k]=out;
 let drain=min(pond,max(0,pond-158)+dt*17*s(42,44,t)*(pond/310)**.68);
 pond-=drain;discharged+=drain;
 let reach=0;for(let i=0;i<n;i++){h[i]+=dv[i]/width[i];reach+=h[i]*width[i]}
 error=impounded+tail+pond+discharged+reach-310;
 if(!(m%2))frames.push({h:h.slice(),pond,reach,impounded,tail,discharged,error})
 }
 return frames
})();
let frame=hydro[0],rise=0,clock=0;
function pressure(z){let u=max(0,min(27.999,z+94)),i=Math.floor(u);return mix(frame.h[i],frame.h[i+1],u-i)}
function level(x,z){return z< -64&&x<4?by+.293+pressure(z):penY+rise}
// Stream strip and graded plunge, ripples and entrained air share the same discharge.
function grid(name,n,m,mat){
 let g=new T.PlaneGeometry(1,1,n,m),pos=g.attributes.position,c=new T.BufferAttribute(new Float32Array(pos.count*3),3);g.setAttribute('color',c);
 let mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=false;S.add(mesh);
 return function(draw,show=true){mesh.visible=show;if(!show)return;for(let b=0;b<=m;b++)for(let a=0;a<=n;a++)draw(pos,c,b*(n+1)+a,a/n,b/m);g.computeVertexNormals();pos.needsUpdate=c.needsUpdate=true}
}
const river=grid('Sinks • standing waves',19,54,wet),pondSheet=grid('Cane Creek • backwater',48,34,wet);
const spray=particles('Spindrift',286,0xc6e1dc,.061),vortex=particles('Vortex lace',382,0xd6fbf3,.037),riffle=particles('Riffle flecks',186,0xe5f0cf,.025),
 mash=particles('Carbon dioxide • mash cap',47,0xffe4b9,.018),steam=particles('Pressure blowoff',196,0xf6f2df,.087),sparks=particles('Flint',66,0xffad2e,.052),
 summit=particles('Flint • summit',76,0xffb335,.093),sever=particles('Copper arc',46,0xffce75,.046),waterfall=particles('Flume outlet',89,0xc6e7e7,.035);
function update({t=0,sub=0,mid=0,hi=0,beat=0}={}){
 clock=t;frame=hydro[Math.round(clamp((t-98.5)/80)*(hydro.length-1))];rise=frame.pond/205;
 let dt=t-98.5,breakup=s(0,.96,dt),blast=s(104,104.21,t),tau=max(0,t-104),jump=min(tau,1.245),
 crest=pressure(-88),pp=pressure(-93.5),surge=clamp(pp*.7),tp=clamp((t-141)/.75);
 vibrate(t,mid);
 gate.rotation.y=-1.79*s(0,1,tp)-.16*sin(tp*P*3)*(1-tp);
 span.rotation.x=(.025+.045*mid+.055*clamp(crest))*sin(4.6*t);
 span.position.z=-88+(.064+.105*clamp(crest))*sin(3.82*t);
 dam.rotation.x=breakup*1.687;dam.position.y=by+3.15-4.92*breakup;dam.position.z=-96+1.82*breakup;
 flume.rotation.x=1.02*breakup+.16*breakup*sin(dt*12)*exp(-max(0,dt)*1.4);
 cap.position.set(34-1.036*jump,sy+max(.35,2+4.77*jump-4.905*jump*jump),-108+1.32*jump);cap.rotation.set(jump*3.72,jump*1.96,-jump*4.85);
 let freq=2.5,phase=2*P*(freq*t-.19*cos(2.7*t));thump.scale.y=1+(.017+.012*sub)*sin(phase)*(1-blast);thump.rotation.z=.009*sin(phase-.33)*(1-blast);
 for(let i=0;i<logs.length;i++){
 let u=dt-.42*i-.65,m=logs[i],z=-94.73+min(6.06-.38*i,max(0,u*3.43)),a=clamp((u-1)/2);m.visible=u>=0;
 m.position.set(-10+.78*sin(i*12.17),level(-10,z)+.053+.065*sin(3.8*t+i)+.083*i*a,z);
 m.rotation.set(.43*sin(t+i),.37*sin(i*9+2.2-u*(1-a)),.07*cos(2.3*t+i))
 }
 const cam=api.camera?.position,near=(x,z,r)=>!cam||((cam.x-x)**2+(cam.z-z)**2<r*r),show=near(-10,-88,86);
 river((p,c,i,u,v)=>{
 let z=-99+32*v,fall=1-s(-96.49,-93.59,z),a=pressure(z),width=2.78+.39*cos(z*.95)+a*.62+1.19*s(-82,-76,z),x=-10+(2*u-1)*width,
 dist=Math.hypot(x+10,z+92),curl=Math.atan2(z+92,x+10),l=clamp(1-dist/2.54),
 phase=sin(8*x+4*z-7*t)*cos(12*z-15*t)+.49*sin(4*x-8*z+13*t),eddy=sin(12*dist+3*curl-7*t),
 foam=clamp(1.18*fall+(l*.46+.18)*max(0,eddy)+.21*phase+.2*a),
 y=by+.293+mix(a,3.18+.45*(1-breakup),fall)+phase*(.035+.077*fall+.042*min(2,a))+l*(.08*eddy-.18*l)-s(-72,-67,z)*1.2;
 p.setXYZ(i,x,y,z);c.setXYZ(i,.044+.54*foam+.074*a,.162+.51*foam,.143+.56*foam)
 },show);
 pondSheet((p,c,i,u,v)=>{
 let x=35+28*(u-.5),z=-42+20*(v-.5),d=Math.hypot((x-35)/11,(z+42)/8),wave=.012*sin(3*z+2*x-t*4)+.009*cos(z*8+t*3+x),
 edge=s(.94,1.22,d),f=.038*sin(6*x+7*z-4*t)*cos(z+7*t);
 p.setXYZ(i,x,level(x,z)+wave+.01-edge*1.06,z);
 c.setXYZ(i,.062+f+rise*.119,.162+f+rise*.042,.154+f+.022*rise)
 },near(35,-42,77));
 spray(show,(p,i)=>{let f=(i*.618+t*(.6+.34*surge))%1;
 p.setXYZ(i,-10+(1.96+.84*f)*cos(i*7.211),by+.29+pp*.86+4*f*(1-f)*(.56+.46*sin(i)+1.43*surge),-94.13+2.71*f+.31*sin(i*13.2))});
 vortex(show,(p,i)=>{let a=t*2.33+i*.835,d=.25+2.05*((i*.722+.17*t)%1),x=-10+cos(a)*d,z=-92+d*sin(a);
 p.setXYZ(i,x,level(x,z)+.066-.12*(1-d/2.25)**2+.034*sin(12*d+3*a-7*t),z)});
 riffle(near(35,-42,51),(p,i)=>{let f=(i*.382+.26*t)%1,x=35+cos(i*1.253)*(1.16+.85*f);
 p.setXYZ(i,x,3.089+rise+.028*sin(t*7+i),-44.2+3*f+.59*sin(i))});
 mash(near(34,-108,41),(p,i)=>{let f=(i*.379+t*(.62+.27*sub))%1;p.setXYZ(i,33-1.212*(i%3)+.318*sin(i),sy+.82+.132*f*(1-f),-109.49+.321*cos(i))});
 steam(tau>0&&tau<4.6,(p,i)=>{let f=clamp((tau-i*.011)/1.79),r=.15+f*f;
 p.setXYZ(i,34+r*sin(31*i)+f*f,sy+2+3.86*f*(1+.135*sin(i)),-108+r*cos(31*i))});
 sparks(t>=82.9&&t<84.26,(p,i)=>{let f=(t-82.9)*.79;
 p.setXYZ(i,37.15+f*1.61*sin(i),G(37,-109)+1.54+(2.72+sin(i*7.1))*f-4.71*f*f,-108.96+1.76*f*cos(i))});
 summit(t>=82.9&&t<84.3,(p,i)=>{let f=(t-82.9)*.85;
 p.setXYZ(i,12+f*3.1*sin(i),G(12,-210)+4.38+(3.82+sin(i*7.1))*f-4.7*f*f,-205.21+2.73*f*cos(i))});
 sever(t>=4.1&&t<4.82,(p,i)=>{let f=t-4.1;p.setXYZ(i,15.64+1.43*f*sin(i),wy+(1.36+sin(i*2.3))*f-4.9*f*f,-7.5+1.6*f*cos(i))});
 waterfall(near(34,-108,61),(p,i)=>{let f=(t*2.64+i*.681)%1;p.setXYZ(i,37.44+.085*sin(i),sy+1.41-(.29+1.1*breakup)*f*f,-108.29+.232*f-breakup*.48)})
}
const result={update,deck,level,porchY,bridgeY,penY,firebox,embers,jars,span,cap,gate,thump,dam,logs,flume,hydro,audit:()=>({time:clock,...frame})};
api.gorge=result;update();return result
};
