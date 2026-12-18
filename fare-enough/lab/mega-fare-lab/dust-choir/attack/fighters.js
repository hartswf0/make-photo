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

  function update(dt,t,actor,defending){
    let i=-1
    for(const p of birds){
      const j=++i
      const a=p.a+t*(defending?3.25:1.18),b=p.b, target=p.foe
      let ox=sin(a),oz=cos(a),X,Y,Z
      if(target?.alive&&!defending){
        const reach=target.boss?1.22:.19
        X=target.x+reach*ox;Z=target.z+reach*oz;Y=target.y+reach*sin(b+t*4.3)
      }else{
        const r=defending?3.65+.45*sin(b):3.9+2.15*sin(a*2+b)
        X=actor.x+ox*r;Z=actor.z-2.25-abs(oz)*r
        Y=actor.y+(defending?2.08+2.95*sin(b+t*2):2.44+1.93*sin(b+t*1.54))
      }
      if(!ready){p.x=X;p.y=Y;p.z=Z}
      let ax=X-p.x,ay=Y-p.y,az=Z-p.z
      const dist=sqrt(ax*ax+ay*ay+az*az),rate=min(12,(31+7*sin(b))/max(.1,dist)),f=1-Math.exp(-dt*12)
      p.vx+=(ax*rate-p.vx)*f;p.vy+=(ay*rate-p.vy)*f;p.vz+=(az*rate-p.vz)*f
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz
      const floor=height(p.x,p.z);p.y=max(floor+.23,p.y)
      if(target?.alive&&!defending&&dist<.68+target.size*.42){p.foe=null;p.cool=.38+.65*abs(sin(b));target.stings++}
      const speed=sqrt(p.vx*p.vx+p.vz*p.vz)
      const angle=speed>.2?Math.atan2(p.vx,p.vz)-p.heading:0, turn=Math.atan2(sin(angle),cos(angle));
      p.heading+=turn*(1-Math.exp(-dt*10));
      p.bank+=f*(max(-.87,min(.87,-turn*1.6))-p.bank);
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
    
    body.instanceMatrix.needsUpdate=left.instanceMatrix.needsUpdate=right.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    ready=true;
  }
  return {update,birds};
}
