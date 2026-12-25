    /* THE BODY. Feet stay where they are put; hips and shoulders ride over them; the knees bend to fit.
       Every pose is (hip drop, shoulder drop, head, tail, paws), each on its own spring, so acts melt into each other. */
    const F0=new T.Matrix4(),F1=new T.Matrix4(),F2=new T.Matrix4(),q1=new V(),q2=new V(),q3=new V(),q4=new V(),q5=new V(),q6=new V(),ex=new V();
    const basis=(m,p,q,x)=>{q5.copy(q).sub(p).normalize();q4.copy(x).addScaledVector(q5,-x.dot(q5)).normalize();q6.copy(q4).cross(q5);return m.makeBasis(q4,q5,q6)};
    const bone=(i,p,q,P2,Q2)=>{basis(F1,p,q,ex.set(1,0,0));basis(F2,P2,Q2,ex.setFromMatrixColumn(mtx[0],0).normalize());F1.transpose();mtx[i].multiplyMatrices(F2,F1);const e=mtx[i].elements,{x,y,z}=p;e[12]=P2.x-x*e[0]-y*e[4]-z*e[8];e[13]=P2.y-x*e[1]-y*e[5]-z*e[9];e[14]=P2.z-x*e[2]-y*e[6]-z*e[10]};
    const S5=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},HIP=[0,.046,-.273],SH=limbs[0].A[2],LEN=SH+.273;
    for(const l of limbs){for(const k of 'ABCD')l[k+'v']=new V(...l[k]);l.ab=l.Av.distanceTo(l.Bv);l.bc=l.Bv.distanceTo(l.Cv);l.w=new V();l.from=new V();l.down=true;l.k=1;l.off=0;l.pitch=0;l.ready=true;l.hold=0}
    const Wn={hip:0,sh:0,hp:0,hy:0,hr:0,lift:0,side:0,fx:0,fz:0,hold:0,claw:0,shake:0,roll:0},Q={...Wn},dQ={...Wn};
    const K={hip:60,sh:60,hp:110,hy:70,hr:70,lift:60,side:90,fx:50,fz:50,hold:90,claw:80,shake:120,roll:50};
    const seat=dog?.2:cat?.17:coon?.19:.11,sitHip=legH+.046-seat,cruise=(dog?.1:cat?-.02:coon?.12:rat?.1:0);
    const acts=dog?{sniff:3,sit:3,scratch:2,shake:1,look:2,lie:1.5,bow:1}:cat?{sit:3,groom:3,stretch:1.6,look:2,crouch:1,lie:2}:coon?{forage:4,stand:2.4,look:1,sniff:2,wash:2}:rat?{sniff:3,stand:2.4,wash:3,look:1}:{nibble:4,stand:2,flick:2,look:1,sniff:2};
    let act='look',forced=0,far_=false,actT=0,actD=0,oldTime=-1,phase=rnd(),still=0,lastP=new V(),init=false,yawWas=0,tail=[0,0,0,0,0,0],vf=0,tick=0,panting=0,glance=0,glanceT=0,lastAct='';
    const choose=()=>{let sum=0;for(const k in acts)if(k!==lastAct)sum+=acts[k];let r=rnd()*sum;for(const k in acts)if(k!==lastAct&&(r-=acts[k])<=0){act=lastAct=k;break}
      actT=0;actD={sniff:3.5,sit:6,scratch:3.6,shake:1.3,look:2.5,lie:9,bow:2.2,groom:6.5,stretch:3,crouch:3,forage:6,stand:3.2,wash:5,nibble:5.5,flick:2.4}[act]*(.8+.5*rnd());a.wait=Math.max(a.wait,actD+.4)};
    a.quad=true;a.show=k=>{forced=k;act=lastAct=k;a.speed=vf=0;actT=0;actD=8;a.wait=8;a.tx=a.root.position.x;a.tz=a.root.position.z;still=1};
    /* limp: the skeleton hands over to the ragdoll and takes the pose back when it gets up */
    const LEGS=[[0,1],[0,-1],[1,1],[1,-1]].map(([f,d])=>limbs.find(l=>!!l.front===!!f&&Math.sign(l.side)===d)),NP=new V(0,dog?.105:0,.258),HB=new V(0,ey,ez-.1),NB=new V(0,ny,nz),TOP=new V(0,.17,-.03),tp=n=>{const o=profile[Math.round(n*tailEnd)];return new V(0,o[1],o[0])},TB=[tp(0),tp(.34),tp(.5),tp(1)];
    const RAD=[.1,.1,.1,.1,.05,.1,.045,.045,.045,.045,.045,.035,.035,.035,.035,.03,.02].map(x=>x*s),rI=new T.Matrix4(),rM=new T.Matrix4(),rS=new T.Matrix4().makeScale(s,s,s),old=mtx.map(()=>new T.Matrix4()),u1=new V(),u2=new V(),u3=new V(),u4=new V();let fade=0;
    a.ragStart=()=>{a.root.updateWorldMatrix(true,false);const W_=a.root.matrixWorld,at=(v,m)=>v.clone().applyMatrix4(mtx[m]).applyMatrix4(W_),b=v=>v.clone().multiplyScalar(s),now=[],rest=[];
      LEGS.forEach((l,i)=>{now[i]=at(l.Av,l.front?0:23);rest[i]=b(l.Av);now[7+i]=at(l.Bv,l.id);rest[7+i]=b(l.Bv);now[11+i]=at(l.Dv,l.id+3);rest[11+i]=b(l.Dv)});now[4]=at(TOP,0);rest[4]=b(TOP);now[5]=at(HB,1);rest[5]=b(HB);now[6]=at(NB,1);rest[6]=b(NB);now[15]=at(TB[2],21);rest[15]=b(TB[2]);now[16]=at(TB[3],22);rest[16]=b(TB[3]);return new Rag(now,rest,RAD)};
    const hang=(i,P,Q,P2,p,q)=>{bone(i,P,Q,u3.copy(p),u4.copy(q));const e=mtx[i].elements;u1.copy(P).applyMatrix4(mtx[i]);e[12]+=P2.x-u1.x;e[13]+=P2.y-u1.y;e[14]+=P2.z-u1.z};
    a.ragSkin=g_=>{a.root.updateWorldMatrix(true,false);rI.copy(a.root.matrixWorld).invert();const L=g_.l??=g_.p.map(v=>v&&new V());g_.p.forEach((v,i)=>v&&L[i].copy(v).applyMatrix4(rI));
      mtx[0].multiplyMatrices(rI,rM.copy(g_.body()).multiply(rS));mtx[23].copy(mtx[0]);hang(1,HB,NB,u2.copy(HB).applyMatrix4(mtx[0]),L[5],L[6]);{const e=mtx[1].elements;u1.copy(NP).applyMatrix4(mtx[1]);u2.copy(NP).applyMatrix4(mtx[0]);e[12]+=u2.x-u1.x;e[13]+=u2.y-u1.y;e[14]+=u2.z-u1.z}
      for(let n=3;n<=4;n++)mtx[n].copy(mtx[1]);LEGS.forEach((l,i)=>{const k=L[7+i],h_=u2.copy(l.Av).applyMatrix4(mtx[0]).clone();hang(l.id,l.Av,l.Bv,h_,L[i],k);const kn=u2.copy(l.Bv).applyMatrix4(mtx[l.id]).clone();hang(l.id+1,l.Bv,l.Dv,kn,k,L[11+i]);mtx[l.id+2].copy(mtx[l.id+1]);mtx[l.id+3].copy(mtx[l.id+1])});
      const b0=TB[0].clone().applyMatrix4(mtx[0]);hang(2,TB[0],TB[2],b0,b0,L[15]);const b1=TB[1].clone().applyMatrix4(mtx[2]);hang(21,TB[1],TB[3],b1,L[15],L[16]);mtx[22].copy(mtx[21]);hideParts();skin()};
    a.root.userData.partOf=i=>{const w=joint[i*3+2]>.5?joint[i*3+1]:joint[i*3];return w===23&&data[i*3+2]>-.2?0:w};
    let oldW=null;a.ragKeep=()=>{oldW=a.root.matrixWorld.clone();mtx.forEach((m,i)=>old[i].copy(m))};
    a.ragEnd=()=>{if(!oldW)return;a.root.updateWorldMatrix(true,false);rI.copy(a.root.matrixWorld).invert().multiply(oldW);old.forEach(m=>m.premultiply(rI));fade=1;init=false;act='look';actT=actD=0;for(const k in Q)Q[k]=dQ[k]=0};
    a.go=(t,dt,alert)=>{if(a.drive){a.drive.alive=true;alert=false;a.fear=0}const p=a.root.position,dr=a.drive;if(api.foot&&(a.gy===undefined||Math.abs(p.y-a.h-(a.leap?.y||0)-a.gy)>.9))a.gy=api.foot(p.x,p.z,p.y);if(dr){a.tx=p.x+sin(dr.h)*dr.s*6;a.tz=p.z+cos(dr.h)*dr.s*6;if(dr.s>.05)a.wait=3;else if(a.wait<2&&a.wait>0)a.wait=2}const ax=a.tx-p.x,az=a.tz-p.z,dist=Math.hypot(ax,az),run=a.fear>0;let turn=Math.atan2(ax,az)-a.yaw;turn=Math.atan2(sin(turn),cos(turn));const far=far_=dist>.22*s+.1;
      let up=1-cl((Q.hip+abs2(Q.sh))/(legH*.7)),want=dr?(far?dr.s*a.run*(a.skate?1.9:a.noLegs?1.3:1)*(mouse?1.15:1)*(.25+.75*max(0,cos(turn))):0):far?Math.min(dist*2.2,a.run*(a.skate?1.8:1)*(run?1:mouse?.3:.21))*Math.max(run?.25:.06,cos(turn))*(run?Math.max(.4,up):up*up):0;
      a.speed+=(want-a.speed)*min(1,dt*(run||dr?11:4.5));if(!far&&a.speed<.03)a.speed=0;
      if(far)a.yaw+=Math.max(-1,Math.min(1,turn*(run?3:1.6)))*dt*(run||dr?8:mouse?5:2.9)*(run||dr?1:up);
      if(a.speed>0){p.x+=sin(a.yaw)*a.speed*dt;p.z+=cos(a.yaw)*a.speed*dt}
      const J=a.leap;if(J?.clm){J.vx=J.vz=0;J.vy=3.3+11*dt}if(J){J.vy=a.wing?Math.max(-2.2,J.vy-(J.vy<0?3.4:6)*dt):J.vy-11*dt;J.y+=J.vy*dt;p.x+=J.vx*dt;p.z+=J.vz*dt;if(J.y<=0&&J.vy<0){a.leap=null;init=false}}
      if(api.clearBody&&!(J&&(J.y>.8||J.clm))&&!(a.gy>ground(p.x,p.z)+1.2)){const q=api.clearBody(p.x,p.z,.16*a.L);p.x=q[0];p.z=q[1]}
      if(api.foot&&!a.seat){const L=a.leap,g0=a.gy??ground(p.x,p.z),H=g0+(L?Math.max(L.y,0):0),g=api.foot(p.x,p.z,H-(L?.12:0));if(L){L.y+=g0-g;if(L.clm&&H>L.clm+.1){L.clm=0;L.vy=2.6;L.vx=sin(a.yaw)*3;L.vz=cos(a.yaw)*3}}else if(g<g0-.45)a.leap={y:g0-g,vy:0,vx:sin(a.yaw)*a.speed,vz:cos(a.yaw)*a.speed,done:true};a.gy=g}
      a.root.rotation.order=a.leap?.clm?'YXZ':'XYZ';a.root.rotation.set(a.leap?.clm?-1.2:0,a.yaw,0);a.pose(t)};
    const abs2=v=>v<0?-v:0;
    const norm2=v=>v-Math.floor(v);
    const gnd=(x,z)=>a.seat?a.seat.y:(()=>{if(!api.foot||a.gy===undefined)return ground(x,z);const y=api.foot(x,z,a.gy);return y<a.gy-.5?a.gy:y})()+(a.lift||0),hideParts=()=>{if(a.noLegs)for(const l of limbs)for(let k=0;k<4;k++){const m=mtx[l.id+k];u1.copy(l.Av).applyMatrix4(mtx[l.front?0:23]);m.makeScale(0,0,0).setPosition(u1)}if(a.noHead){u1.copy(NP).applyMatrix4(mtx[0]);for(const k of[1,3,4])mtx[k].makeScale(0,0,0).setPosition(u1)}};a.root.userData.bind=()=>({data,cols,idx,limbs,mat:pelts,neck:NP,nose:NB,tail0:TB[0],tail1:TB[3]});
    a.pose=(t)=>{
      let dt=oldTime<0?0:min(.05,max(0,t-oldTime));oldTime=t;tick++;
      const r=a.root,P=r.position,leap=a.leap?.y||0,off_=a.airborne||a.actor?.recover>0,air=off_||leap>.02,Y=off_?0:r.rotation.y,cy=cos(Y),sy=sin(Y),off=t+a.phase*3.27;
      const fresh=!init||P.distanceToSquared(lastP)>2.2;if(fresh){init=true;for(const l of limbs)l.down=null}lastP.copy(P);
      vf+=(a.speed/s-vf)*min(1,dt*14);const V_=air?0:vf,moving=!a.skate&&!a.seat&&V_>legH*.55,panic=a.fear>0||a.charging;still=moving||panic||air||far_?0:still+dt;
      let yr=dt?Math.atan2(sin(a.yaw-yawWas),cos(a.yaw-yawWas))/dt:0;yawWas=a.yaw;a.turnRate=yr;yr=Math.max(-6,Math.min(6,yr));
      /* gait: walk one foot at a time, trot in pairs, then a gallop off the hind legs */
      const lv=V_/Math.sqrt(9.8*legH/s)/Math.sqrt(s)*s**.5,n=V_/legH,trot=S5(2.7,3.9,n),fast=S5(mouse?6:8,mouse?9:12,n);
      const stride=legH*Math.min(9,1.45+.42*n),T_=stride/Math.max(.05,V_),duty=min(.66-.16*trot-.17*fast,1.3*legH/stride);
      if(moving)phase=norm2(phase+dt/T_);
      const walk=1-trot,W1=(1-fast),v=phase*tau;
      for(const l of limbs){const L=l.side<0,A=l.front?(L?.25:.75):(L?0:.5),B=l.front?(L?.52:.02):(L?0:.5),G=l.front?(L?.45:.45+(mouse?.05:.13)):(L?0:mouse?.04:.11);l.off=A*walk+(trot*W1)*B+(trot*fast)*G+(walk*fast?0:0)}
      /* what it is doing when it is not going anywhere */
      for(const k in Wn)Wn[k]=0;Wn.lift=dog?.28:cat?.1:nut?.05:0;Wn.hp=cruise;let kA=1,bob=0,lick=0,breath=sin(off*(dog?3.4:mouse?9:2.7)),gaze=0;
      if(clockGaze(dt)){}gaze=glance;
      if(still>.35){if(forced){act=forced;actT=0;actD=8;forced=0}else if(actT<=0&&actD<=0)choose();actT+=dt;const u=actT,out=u>actD;if(out){if(still>.4&&a.wait>.8)choose();else{act='look';actT=0;actD=.7}}
        Wn.hy=gaze;
        switch(act){
        case'sniff':Wn.hp=dog?.98:cat?.8:coon?.55:.42;Wn.sh=dog?.07:.03;Wn.hy=.42*sin(u*1.5)+.1*sin(u*4.1);bob=.05*Math.max(0,sin(u*17))*(sin(u*2.3)>-.4?1:0);Wn.lift+=.2;break;
        case'forage':Wn.hp=.5;Wn.sh=.06;Wn.hip=-.02;Wn.hold=.001;Wn.hy=.2*sin(u*1.1);break;
        case'look':Wn.hp=-.16;Wn.hy=gaze*1.25;Wn.hr=.16*sin(gaze*2);Wn.lift+=.12;break;
        case'sit':if(cat)Wn.sh=-.1;Wn.hip=sitHip;Wn.fz=-.02;Wn.hp=-.08;Wn.hy=gaze;Wn.hr=dog?.22*S5(.5,.8,sin(u*.9)):0;break;
        case'lie':Wn.hip=legH-.12;Wn.sh=legH-(dog?.17:.15);Wn.fz=.17;Wn.hp=u>4?.28:0;Wn.hy=u>4?.3:gaze*.8;Wn.lift=-.3;break;
        case'crouch':Wn.hip=legH*.42;Wn.sh=legH*.46;Wn.hp=.05;Wn.hr=0;Wn.hy=.1*sin(u);Wn.roll=u>1.4?.07*sin(u*11):0;Wn.lift=-.1;break;
        case'bow':Wn.sh=legH*.56;Wn.fz=.16;Wn.hp=-.12;Wn.lift=.75;Wn.hip=-.02;break;
        case'stretch':{const f=u<1.7;Wn.sh=f?legH*.5:-.05;Wn.fz=f?.2:-.04;Wn.hip=f?-.03:.03;Wn.hp=f?-.3:.15;Wn.lift=.8;break}
        case'shake':Wn.shake=S5(0,.18,u)*(1-S5(.95,1.25,u));Wn.hp=.2;break;
        case'scratch':Wn.hip=sitHip;Wn.claw=1;Wn.hp=.12;Wn.hr=.5;Wn.hy=.34;Wn.roll=-.1;break;
        case'groom':Wn.sh=-.1;Wn.hip=sitHip;Wn.hold=1;Wn.hp=.5+.13*sin(u*8);Wn.hy=.24;Wn.hr=.24*sin(u*1.3);lick=1;break;
        case'stand':Wn.hip=sitHip*.62;Wn.sh=-LEN*.88;Wn.hold=.6;Wn.hp=-.1+(rat?.12*sin(u*13):0);Wn.hy=gaze;break;
        case'wash':Wn.hip=sitHip;Wn.sh=-LEN*.45;Wn.hold=1;Wn.hp=.5+.12*sin(u*10);Wn.hr=.2*sin(u*2.6);lick=1;break;
        case'nibble':Wn.hip=sitHip;Wn.sh=-LEN*.62;Wn.hold=1;Wn.hp=.32+.035*sin(u*31)*(sin(u*2.1)>-.5?1:0);Wn.hy=.12*sin(u*.7);break;
        case'flick':Wn.hp=-.12;Wn.hip=.02;Wn.hy=gaze;break}
      }else{act='go';actT=actD=0;Wn.hy=moving?Math.max(-.5,Math.min(.5,yr*.16)):gaze*.6;if(panic)Wn.hp=dog||cat?.12:0;else if((coon||rat||dog)&&!trot)Wn.hp=cruise+.32*S5(-.2,.6,sin(off*.7))}
      if(air){Wn.hp=-.2;Wn.hy=.5*sin(off*2);Wn.lift=.2;Wn.hip=Wn.sh=0}
      for(const k in Wn){const w=Math.sqrt(K[k]);dQ[k]+=((Wn[k]-Q[k])*K[k]-1.75*w*dQ[k])*dt;Q[k]+=dQ[k]*dt}
      const act2=still>.35?act:'';
      const gy=gnd(P.x,P.z);if(!off_)P.y=gy+a.h+leap;
      /* the ground tilts the spine */
      let rise=0;if(!air){const d=.3*s;rise=(gnd(P.x+sy*d,P.z+cy*d)-gnd(P.x-sy*d,P.z-cy*d))/(2*d)}
      const gall=fast*cl(V_),tr=trot*(1-fast)*cl(V_*2);
      let up=.014*tr*cos(v*2+.6)*legH*4+gall*legH*.17*sin(v-1.1)+.006*breath*(1-cl(V_))-legH*(.05+.06*fast)*cl(V_*2)+.008*walk*cl(V_*2)*cos(v*2);
      let hip=Q.hip,sh=Q.sh,pit=Math.asin(Math.max(-.93,Math.min(.8,(sh-hip)/LEN)))-Math.atan(rise)*.9-gall*.15*sin(v+.55),shk=Q.shake*sin(actT*52);
      const roll=Q.roll+shk*.32+(walk*.045+tr*.02)*cl(V_*2)*sin(v)-Math.max(-.2,Math.min(.2,yr*V_*.012)),sway=(walk*.05+tr*.025)*cl(V_*2)*sin(v+.5);
      E.order='YXZ';mtx[0].makeRotationFromEuler(E.set(pit,sway,roll));{const e=mtx[0].elements,[x,y,z]=HIP;e[12]=-x*e[0]-y*e[4]-z*e[8]+x+(walk*.012*cl(V_*2))*sin(v);e[13]=y-x*e[1]-y*e[5]-z*e[9]-hip+up;e[14]=z-x*e[2]-y*e[6]-z*e[10]}E.order='XYZ';
      const tuck=act2==='sit'||act2==='groom'||act2==='scratch'||act2==='nibble'||act2==='wash'?-.22:0;
      rotate(23,0,.03,-.13,-.34*gall*cos(v+.1)+tuck*cl(hip/sitHip),sway*-1.5,-1.2*(walk*.05*sin(v))*cl(V_*2));mtx[23].premultiply(mtx[0]);
      /* head: held level by the neck while the body moves under it */
      const nod=walk*cl(V_*2)*.05*sin(v*2+.4)+tr*.02*sin(v*2);
      rotate(1,0,dog?.105:0,.258,Math.max(-.95,Math.min(1.15,Q.hp+bob+nod-pit*.86)),Q.hy-sway*1.2,Q.hr-roll*.7+Q.shake*.5*sin(actT*52-1.1));mtx[1].premultiply(mtx[0]);
      for(let n=3;n<=4;n++){const d=n===3?-1:1,tw=Math.pow(max(0,cos(off*(mouse?3.9:2.3)+n*2.1)),22),back=panic||gall>.3?-.55:0;rotate(n,d*.093,ey+.02,ez-.09,(back)-.1*V_*.06+.4*tw+shk*.5,d*(.05+.3*tw)+gaze*.2,shk*.7);mtx[n].premultiply(mtx[1])}
      /* tail: the root leads, the tip arrives late */
      const wag=dog?(panic?0:(act2==='sit'||act2==='bow'||act2==='look'?.62:act2==='lie'||act2==='scratch'?.12:.3)*sin(off*(act2==='bow'||act2==='sit'?13:8))):cat?(.24*sin(off*1.1)+(act2==='crouch'?.3*sin(off*6):0)):nut?.06*sin(off*2.2):coon?.16*sin(off*1.7+v*.5):.14*sin(off*1.3)+.2*sin(v)*cl(V_);
      const flick=nut&&(act2==='flick'||act2==='stand'||act2==='nibble')?(act2==='flick'?.5:.22)*Math.pow(max(0,sin(off*(act2==='flick'?9:3.1))),4):0;
      let tl=Q.lift+(dog&&panic?-.35:0)+gall*(.25+.2*sin(v+1))-(hip>.1?(cat?.0:.18)*cl(hip/sitHip):0)+flick,ts=wag-yr*.07;
      const T1=[ts,tl],R_=[24,13,8];for(let i=0;i<3;i++)for(let k=0;k<2;k++){const o=i?tail[(i-1)*2+k]:T1[k];tail[i*2+k]+=(o-tail[i*2+k])*min(1,dt*R_[i])}
      const pf=n=>profile[Math.round(n*tailEnd)],flop=(tail[1]-tail[5])*-.9;
      rotate(2,0,profile[0][1],profile[0][0],tail[1]-pit*(hip>.05?(nut?.95:.7):.25),tail[0],0);mtx[2].premultiply(mtx[23]);
      {const [z,y]=pf(.34);rotate(21,0,y,z,flop+flick*.7+(cat?.16*sin(off*1.1-.8):0),tail[2]*1.1+(rat?.18*sin(off*1.6-1):0),0);mtx[21].premultiply(mtx[2])}
      {const [z,y]=pf(.66);rotate(22,0,y,z,flop*1.2+flick+(cat?.3*sin(off*1.9-1.6):0),tail[4]*1.5+(rat?.24*sin(off*1.6-2):0),0);mtx[22].premultiply(mtx[21])}
      /* legs */
      const world=(x,z,o)=>o.set(P.x+s*(x*cy+z*sy),0,P.z+s*(z*cy-x*sy));
      let stepping=0;for(const l of limbs)if(!l.down)stepping++;
      for(const l of limbs){
        const {id,front,side,Av,Bv,Cv,Dv}=l,par=front?mtx[0]:mtx[23],lead=side<0;
        q1.copy(Av).applyMatrix4(par);
        /* neutral spot under the shoulder or the hip */
        const nx=Dv.x+(q1.x-Av.x)*.6,nz=Dv.z+(q1.z-Av.z)*(front?1:.8)+(front?Q.fz:cl(hip/sitHip)*(act2==='lie'?.2:.15))+(front&&act2==='forage'?.04:0);
        let ang=0,tx,ty,tz;const free=air||0,h1=front?(Q.hold>.02?1:0):(Q.claw>.02&&!lead?1:0);
        if(l.down===null){world(nx,nz,l.w);l.down=true;l.k=1}
        if(a.skate||a.seat){world(nx,nz,l.w);l.down=true;l.k=1;l.from.copy(l.w)}
        const u=norm2(phase-l.off),lead_=V_*duty*T_*.5;if(u<duty)l.ready=true;
        if(!air){
          world(nx,nz,q2);const miss=Math.hypot(q2.x-l.w.x,q2.z-l.w.z)/s;
          if(l.down){let go=0;if(moving){if(u>=duty&&l.ready||miss>legH*.95+.1)go=1}else if(miss>(still>.3&&stepping===0?.045:.13)&&stepping<2)go=2;
            if(go){l.down=false;l.k=0;l.from.copy(l.w);l.ready=false;l.dur=go===2?(mouse?.1:.2):Math.max(.05,Math.min(.34,(1-duty)*T_));l.hi=(go===2?.06:.085+.1*trot+.05*fast)*(dog?1.25:1);stepping++}}
          if(!l.down){l.k=Math.min(1,l.k+dt/l.dur);const rem=(1-l.k)*l.dur;world(nx,nz+(moving?lead_+V_*rem:0),q2);const e=l.k*l.k*(3-2*l.k);l.w.x=l.from.x+(q2.x-l.from.x)*e;l.w.z=l.from.z+(q2.z-l.from.z)*e;if(l.k>=1){l.down=true;stepping--}}
          const wx=(l.w.x-P.x)/s,wz=(l.w.z-P.z)/s,k=l.down?0:sin(pi*l.k);
          tx=wx*cy-wz*sy;tz=wx*sy+wz*cy;ty=(gnd(l.w.x,l.w.z)-P.y)/s+legH+Dv.y+(l.down?0:k*l.hi*(1+.3*sin(pi*2*l.k)));
          ang=l.down?0:(front?1.15:.8)*sin(pi*Math.min(1,l.k*1.25))*(moving?1:.6);
          if(!front)ang+=cl(hip/sitHip)*1.12;else if(act2==='lie')ang+=.2;
          if(front&&act2==='forage'){const f=(actT*1.5+(lead?.5:0))%1,g=max(0,sin(f*tau)),w=cl(Q.hold*1000);tx-=side*.055*g*w;tz+=.1*g*w;ty+=.035*max(0,sin(f*tau*2))*w;ang+=.3*g*w}
        }else{l.down=null;const w=off*(panic?11:6)+id*1.4;tx=Dv.x*1.05;tz=Dv.z+(front?.06:-.04)+.09*sin(w);ty=Dv.y+legH*.13+.05*cos(w);ang=.65+.3*sin(w)}
        if(h1){const w=front?cl(Q.hold):cl(Q.claw);
          if(front){const one=act2==='groom',use=one?(lead?1:0):1,k=w*use,c=actT*(act2==='wash'?9:7.5);
            q3.set(side*(act2==='stand'?.075:.038),act2==='stand'?-.13:-.075+(lick?.045*sin(c+(lead?0:.5)):0),act2==='stand'?SH+.13:act2==='nibble'?.5:.43+(lick?.05*cos(c):0));if(one)q3.set(side*.06,-.06+.06*sin(c),.52);if(coon&&act2==='wash')q3.y-=.08;
            let M_=mtx[0];if(act2==='nibble'||lick&&!coon){M_=mtx[1];q3.set(side*(one?.03:.042),ny-.085+(lick?.05*sin(c+(lead?0:.4)):.008*sin(actT*31)),nz-(one?.03:.05)-(lick?.05+.05*cos(c):0))}q3.applyMatrix4(M_);tx+=(q3.x-tx)*k;ty+=(q3.y-ty)*k;tz+=(q3.z-tz)*k;ang+=(1.05-ang)*k}
          else{const c=actT*44,b=S5(.7,1,actT)*(1-S5(actD-.5,actD-.2,actT));q3.set(side*.17,.06+.035*sin(c)*b,.17+.03*cos(c)*b).applyMatrix4(mtx[0]);tx+=(q3.x-tx)*w;ty+=(q3.y-ty)*w;tz+=(q3.z-tz)*w;ang+=(-.5-ang)*w}}
        /* heel over toe, then two bones from there to the hip */
        const cs=cos(ang),sn=sin(ang),hy=Cv.y-Dv.y,hz=Cv.z-Dv.z;q2.set(tx+(Cv.x-Dv.x),ty+hy*cs+hz*sn,tz+hz*cs-hy*sn);
        q3.copy(q2).sub(q1);let d=q3.length(),mx=(l.ab+l.bc)*.997;if(d>mx){q3.multiplyScalar(mx/d);d=mx;q2.copy(q1).add(q3);if(h1&&front&&Q.hold>.4&&act2!=='forage'&&(act2!=='groom'||lead)){tx=q2.x;ty=q2.y-hy*cs-hz*sn;tz=q2.z-hz*cs+hy*sn}else if(!l.down||V_>.1||air){ty=Math.max(ty,q2.y-Math.hypot(hy,hz)*.98)}}
        d=Math.max(d,abs3(l.ab-l.bc)+.01);const ca=(l.ab*l.ab+d*d-l.bc*l.bc)/(2*l.ab*d),along=l.ab*ca,side_=l.ab*Math.sqrt(max(0,1-ca*ca));
        q3.normalize();q6.set(0,.0,front?-1:1);ex.setFromMatrixColumn(mtx[0],2);q6.copy(ex).multiplyScalar(front?-1:1);if(!front&&hip>.1){q6.x+=side*.35}q6.addScaledVector(q3,-q6.dot(q3)).normalize();
        const kx=q1.x+q3.x*along+q6.x*side_,ky=q1.y+q3.y*along+q6.y*side_,kz=q1.z+q3.z*along+q6.z*side_;
        const N1=l.n1??=new V(),N2=l.n2??=new V(),N3=l.n3??=new V();N1.set(kx,ky,kz);N2.copy(q2);N3.set(tx,ty,tz);const H1=l.h1??=new V();H1.copy(q1);
        bone(id,Av,Bv,H1,N1);bone(id+1,Bv,Cv,N1,N2);bone(id+2,Cv,Dv,N2,N3);
        let toe=(front&&h1&&act2!=='groom'?1.1*cl(Q.hold):0)+(l.down===true?0:l.down===false?.75*sin(pi*Math.min(1,l.k*1.35))*(l.k<.74?1:0):.7);l.pitch+=(toe-l.pitch)*min(1,dt*26);
        rotate(id+3,Dv.x,Dv.y,Dv.z,l.pitch-(l.down===true?Math.atan(rise)*.9:0),0,0);const e=mtx[id+3].elements;e[12]+=tx-Dv.x;e[13]+=ty-Dv.y;e[14]+=tz-Dv.z;
      }
      if(fade>0){fade=max(0,fade-dt/.4);const k=fade*fade*(3-2*fade);for(let i=0;i<mtx.length;i++){const A=mtx[i].elements,B=old[i].elements;for(let j=0;j<16;j++)A[j]+=(B[j]-A[j])*k}}
      hideParts();if(!(a.lod>34&&tick%3))skin()
    };
    const abs3=Math.abs,clockGaze=dt=>{glanceT-=dt;if(glanceT<0){glanceT=.7+rnd()*2.2;glance=(rnd()*2-1)*.75}return 0};
    a.acts=Object.keys(acts);a.rig={Q,Wn,limbs,get act(){return act},get phase(){return phase}};
