// Six-blade survey locusts. The two vanes on each shoulder fold as a unit.
function makeFlock(T,scene,height){
  const N=144, tau=2*Math.PI, {sin,cos,sqrt,min,max}=Math, center=new T.Vector3();
  const bronze=0x8a4522, black=0x211a19, gold=0xf7ad43, foil=0xffdfa0, soot=0x443036;
  function mesh(name,build,shadow=false){
    const p=[],c=[];
    function tri(a,b,d,tint){
      const col=new T.Color(tint);
      p.push(...a,...b,...d);
      for(let i=0;i<3;i++)c.push(col.r,col.g,col.b);
    }
    build(tri);
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geom.computeVertexNormals();
    const mat=shadow ? new T.MeshBasicMaterial({color:0x4a2310,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
                     : new T.MeshPhongMaterial({vertexColors:true,specular:0xffdd99,shininess:24,side:T.DoubleSide});
    const group=new T.InstancedMesh(geom,mat,N);
    group.name='Survey locusts / '+name;
    group.frustumCulled=false;
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(group);
    return group;
  }
  const body=mesh('carapace',tri=>{
    // Triangular keel, raised head and ventral copper survey needle
    const nose=[0,.016,.132],tail=[0,-.01,-.194],ridge=[0,.042,.044],belly=[0,-.037,.006],spine=[0,.018,-.064];
    for(const s of [-1,1]){
      const cheek=[s*.038,.002,.051],joint=[s*.026,.003,-.065],temple=[s*.020,.023,.094];
      tri(nose,cheek,temple,foil);tri(temple,cheek,ridge,black);tri(temple,ridge,nose,gold);
      tri(cheek,nose,belly,black); tri(cheek,belly,joint,soot); tri(cheek,joint,ridge,bronze);
      tri(ridge,joint,spine,black);tri(spine,joint,tail,gold);tri(tail,joint,belly,black);
      tri(spine,tail,[s*.048,.021,-.202],black);
      tri([s*.01,-.022,.065],[s*.011,-.018,.097],[s*.037,-.046,.15],bronze);
    }
  });
  function pinion(s){
    return mesh(s<0?'port':'starboard',tri=>{
      const v=(x,y,z)=>[s*x,y,z];
      const a=v(.016,.016,.058),b=v(.162,.032,.106),c=v(.315,.019,.077),d=v(.271,.007,.019),e=v(.127,.009,.009),f=v(.012,.003,-.022);
      const r=v(.165,.049,.058),t=v(.238,.034,.080);
      tri(a,b,r,black);tri(r,b,t,foil);tri(t,b,c,black);tri(d,t,c,soot);
      tri(t,d,r,bronze);tri(a,r,e,gold);tri(d,e,r,0xc46a18);tri(a,e,f,black);
      const g=v(.269,-.012,-.012),h=v(.212,-.029,-.059),i=v(.111,-.012,-.046);
      tri(f,e,g,bronze);tri(g,h,f,black);tri(f,h,i,0xe88d22);
      tri(f,i,v(.19,-.037,-.126),soot);tri(f,v(.19,-.037,-.126),v(.052,-.014,-.083),gold);
    })
  }
  const left=pinion(-1),right=pinion(1);
  const shadows=mesh('shadows',tri=>{
    tri([-.305,0,.043],[.305,0,.043],[0,0,-.092],black);
    tri([-.07,0,-.016],[.07,0,-.016],[0,0,-.18],black);
  },true);
  const matrix=new T.Matrix4(),flap=new T.Matrix4(),attitude=new T.Euler(0,0,0,'YXZ');
  const birds=Array.from({length:N},(_,j)=>{
    const u=j/N,n=sin(j*337.29+17)*435.236;
    return {a:u*tau, b:tau*(n-Math.floor(n)), s:.77+.36*(.5+.5*cos(j*2.412)), band:j%3, x:0,y:0,z:0,vx:0,vy:0,vz:0,heading:0,bank:0};
  });
  let ready=false;
  function update(dt,t,x,z,tx,tz,mode){
    dt=min(.075,max(0,dt));
    const dx=tx-x,dz=tz-z,dist=Math.hypot(dx,dz);
    const ux=dist>.01?dx/dist:0,uz=dist>.01?dz/dist:-1;
    const length=min(34,max(3,dist)), chop=1-Math.exp(-dt*5.5);
    center.set(0,0,0);
    for(let j=0;j<N;j++){
      const p=birds[j],a=p.a,b=p.b,lane=p.band*tau/3;
      let X,Y,Z;
      if(mode==='call'){
        // Inward helical flight, narrowing into a knot over the call point.
        const q=.5+.5*sin(t*.86+a),r=1.3+q*4.45+.5*sin(b+2*t);
        const angle=t*2.05+lane+q*5.4+.4*sin(a*2)+.27*sin(b);
        X=tx+r*cos(angle);Z=tz+r*sin(angle);
        Y=1.05+q*8.22+.6*sin(t*2.7+b);
      }else if(mode==='veil'){
        const angle=t*(1.75+.28*p.band)+a+lane;
        const r=2.35+.47*p.band+.45*sin(3*t+b);
        X=x+r*cos(angle);Z=z+r*sin(angle);
        Y=2.62+1.27*sin(2*angle+lane+t*.92)+.47*cos(b+t*2.1);
      }else{
        // Continuous outbound and returning filaments, joined at each end.
        const turn=a+t*.582, q=.5-.5*cos(turn);
        const slide=3+(length-3)*q+sin(b+2.6*t)*.55;
        const roll=lane+4.2*q-1.84*t+.33*cos(b);
        const side=sin(turn)*1.58+(1.14+q*1.8)*cos(roll)+.58*sin(2.54*t+b);
        X=x+ux*slide-uz*side;Z=z+uz*slide+ux*side;
        Y=2.36+q*2.42+(1.12+q*.92)*sin(roll)+.43*sin(3.16*t+b);
      }
      if(!ready){p.x=X;p.z=Z;p.y=height(X,Z)+Y;p.heading=Math.atan2(ux,uz)}
      const gain=4.35+.42*sin(b);
      let ix=(X-p.x)*gain,iz=(Z-p.z)*gain;
      const limit=min(1,(25+4*cos(b))/sqrt(ix*ix+iz*iz+.001));
      ix*=limit;iz*=limit;
      p.vx+=chop*(ix-p.vx);p.vz+=chop*(iz-p.vz);
      p.x+=dt*p.vx;p.z+=dt*p.vz;
      const floor=height(p.x,p.z),delta=floor+Y-p.y;
      p.vy+=chop*(max(-10,min(11,delta*5.6))-p.vy);
      p.y=max(floor+.39,p.y+dt*p.vy);
      if(mode==='call')p.y=min(p.y,floor+10);
      center.x+=p.x;center.y+=p.y;center.z+=p.z;
      const speed=sqrt(p.vx*p.vx+p.vz*p.vz);
      const angle=speed>.2?Math.atan2(p.vx,p.vz)-p.heading:0, turn=Math.atan2(sin(angle),cos(angle));
      p.heading+=turn*(1-Math.exp(-dt*10));
      p.bank+=chop*(max(-.87,min(.87,-turn*1.6))-p.bank);
      attitude.set(-Math.atan2(p.vy,speed+1),p.heading,p.bank,'YXZ');
      matrix.makeRotationFromEuler(attitude);
      const m=matrix.elements;
      for(let k=0;k<12;k++)m[k]*=p.s;
      matrix.setPosition(p.x,p.y,p.z);
      body.setMatrixAt(j,matrix);
      const wing=.16+.62*sin(t*(23.8+2.1*p.s)+a*4+b*.75);
      flap.makeRotationZ(-wing).premultiply(matrix);left.setMatrixAt(j,flap);
      flap.makeRotationZ(wing).premultiply(matrix);right.setMatrixAt(j,flap);
      matrix.makeRotationY(p.heading).setPosition(p.x,floor+.036,p.z);
      shadows.setMatrixAt(j,matrix);
    }
    center.multiplyScalar(1/N);
    body.instanceMatrix.needsUpdate=left.instanceMatrix.needsUpdate=right.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    ready=true;
  }
  return {update,center};
}
