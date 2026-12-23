    /* Frogs sit, turn, gather, leap and land. Turtles row themselves along one corner at a time. */
    const mantle=find('mantle'),hop={s:0,t:0,d:1,fx:0,fz:0,tx:0,tz:0,y0:0,y1:0,hi:0,n:0},sm1=x=>{x=Math.min(1,max(0,x));return x*x*(3-2*x)};let stand=0,last=-1,beat=rnd()*9,lookY=0,lookT=0,wasYaw=0;
    const inPond=(x,z)=>Math.hypot((x-35)/11,(z+42)/8)<1.2,level=(x,z)=>{const f=ground(x,z);return inPond(x,z)?max(water-.03,f):f};
    const tilt=(k=1)=>{const x=g.position.x,z=g.position.z,swim=ground(x,z)<water-.04&&inPond(x,z),d=L*.43,ux=sin(a.yaw)*d,uz=cos(a.yaw)*d;g.rotation.order='YXZ';g.rotation.y=a.yaw;g.rotation.x=swim?0:-k*Math.atan2(ground(x+ux,z+uz)-ground(x-ux,z-uz),2*d);g.rotation.z=swim?0:k*Math.atan2(ground(x+uz,z-ux)-ground(x-uz,z+ux),2*d);return swim};
    a.go=(t,dt,alert)=>{const p=g.position,ax=a.tx-p.x,az=a.tz-p.z,dist=Math.hypot(ax,az);let turn=Math.atan2(ax,az)-a.yaw;turn=Math.atan2(sin(turn),cos(turn));
      if(turtle){const hide=a.fear>0,want=!hide&&dist>.12?a.run*.62*max(0,cos(turn)):0;a.speed+=(want-a.speed)*min(1,dt*3);if(!hide&&dist>.12)a.yaw+=Math.max(-1,Math.min(1,turn*2))*dt*.8;const cyc=.5+.5*sin(a.step*2+.6);
        p.x+=sin(a.yaw)*a.speed*dt*(.5+cyc);p.z+=cos(a.yaw)*a.speed*dt*(.5+cyc);a.step+=dt*(a.speed/L*7.4+(Math.abs(turn)>.3&&!hide&&dist>.12?1.6:0));p.y=level(p.x,p.z)+a.h;a.pose(t)}
      else{const h=hop,sw=ground(p.x,p.z)<water-.04&&inPond(p.x,p.z);
        if(h.s===0){a.speed=0;h.t-=dt*(alert?9:1);if(dist>.3&&h.t<=0){if(Math.abs(turn)>.5&&!alert){a.yaw+=Math.sign(turn)*Math.min(Math.abs(turn),.8);h.t=.22;h.n=.16}else{a.yaw+=turn;h.s=1;h.t=0}}p.y=level(p.x,p.z)+a.h}
        else if(h.s===1){h.t+=dt;if(h.t>(alert?.09:.2)){const len=Math.min(dist,(alert?1.5:.75)*(sw?.6:1)*(.75+.5*rnd()));h.s=2;h.t=0;h.fx=p.x;h.fz=p.z;h.tx=p.x+sin(a.yaw)*len;h.tz=p.z+cos(a.yaw)*len;if(api.clearBody){const q=api.clearBody(h.tx,h.tz,.1);h.tx=q[0];h.tz=q[1]}h.hi=(sw?.04:.13+.24*len);h.d=2*Math.sqrt(2*h.hi/9.8)*1.05+.05;h.y0=level(p.x,p.z);h.y1=level(h.tx,h.tz)}}
        else if(h.s===2){h.t+=dt;const u=Math.min(1,h.t/h.d);p.x=h.fx+(h.tx-h.fx)*u;p.z=h.fz+(h.tz-h.fz)*u;p.y=h.y0+(h.y1-h.y0)*u+4*h.hi*u*(1-u)+a.h;if(u>=1){h.s=3;h.t=0}}
        else{h.t+=dt;p.y=level(p.x,p.z)+a.h;if(h.t>.2){h.s=0;h.t=alert?0:rnd()<.45?.12:.8+rnd()*2.2}}
        a.pose(t)}};
    a.pose=t=>{const dt=last<0?0:min(.06,max(0,t-last));last=t;const air=a.airborne,p=g.position;lookT-=dt;if(lookT<0){lookT=1+rnd()*2.6;lookY=(rnd()*2-1)*.5}
      if(turtle){const hide=a.fear>0&&!air?1:0;stand+=(hide-stand)*min(1,dt*(hide?14:1.3));const swim=air?0:tilt(1-stand*.2),w=min(1,a.speed/(a.run*.3)),c=air?t*7:a.step;if(!air){p.y-=stand*L*.07;g.rotation.z+=.045*sin(c)*w;g.rotation.x+=.02*sin(2*c)*w}
        neck.position.z=-.17*stand+.028*sin(c*2)*w+(w<.2&&!stand?.03*sin(t*.8+a.phase):0);neck.rotation.y+=((stand?0:lookY*(1-.5*w))-neck.rotation.y)*min(1,dt*2.6);neck.rotation.x+=((stand?.12:-.16+.1*sin(t*.7+a.phase))-neck.rotation.x)*min(1,dt*3);
        for(const [l,s,f] of legs){const u=(((c/tau)+(s*f<0?.5:0)+(f<0?.06:0))%1+1)%1,on=u<.62,k=on?u/.62:(u-.62)/.38,sweep=(on?.5-k:-.5+sm1(k))*(air||swim?1.25:1),up=on?0:sin(pi*k),m=air?1:w;l.rotation.y=-s*f*0+s*(-1)*sweep*.95*m-s*f*stand*.5;l.rotation.z=s*(up*.42*m+stand*.35);l.rotation.x=0;l.scale.setScalar(1-.32*stand)}
      }else{const h=hop;let ex=0,front=0,squash=0,pit=0;const swim=air?0:tilt(h.s===2?0:1);beat+=dt;h.n=max(0,h.n-dt);
        if(air){ex=.5+.5*sin(t*9);front=.5}else if(h.s===1){squash=sm1(h.t/.12)*.16;pit=-.18*sm1(h.t/.12)}else if(h.s===2){const u=h.t/h.d;ex=sm1(u/.14)*(1-sm1((u-.55)/.4));front=sm1((u-.3)/.4);pit=-.62*(1-u*1.75)*(u<.86?1:(1-u)/.14)}else if(h.s===3){const u=h.t/.2;squash=.2*sin(pi*Math.min(1,u*1.1));pit=.16*(1-u);front=1-u}
        if(swim&&h.s===2)pit*=.15;g.rotation.x+=pit;if(h.n>0){p.y+=L*.12*sin(pi*h.n/.16)}
        const gulp=h.s?0:Math.pow(max(0,sin(beat*7.5)),2)*(sin(beat*.9)>-.3?1:.25);if(mantle){mantle.scale.set(1+squash*.45+gulp*.022,1-squash+gulp*.03,1-ex*0+.09*(h.s===2?ex:0))}
        for(const [l,s,f] of legs)if(f>0){l.rotation.set(-1.15*front+.5*ex*(1-front),s*.3*front,0);l.scale.z=1}else{l.rotation.set(.18*ex,-s*.28*ex,0);l.scale.set(1-.18*ex,1-.35*ex,1);l.position.z=(l.userData.z??=l.position.z)-0*ex;l.scale.z=1+ex*1.15;l.rotation.x=.34*ex-squash*.7}
      }};
