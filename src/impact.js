function makeImpacts(T,scene){
  const live=[],batches=[],dummy=new T.Object3D(),tint=new T.Color();
  const {sin,cos,PI,max,min,exp,sqrt}=Math;
  const sat=x=>min(1,max(0,x));
  let seed=73;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  function batch(geo,material,n,order){
    const obj=new T.InstancedMesh(geo,material,n);
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.setColorAt(0,tint);obj.instanceColor.setUsage(T.DynamicDrawUsage);
    obj.count=0;obj.frustumCulled=false;obj.renderOrder=order;
    scene.add(obj);batches.push(obj);
    return obj;
  }
  function stamp(obj,x,y,z,w,h,d,R,G,B,rx=0,ry=0,rz=0){
    if(obj.count>=obj.instanceMatrix.count)return;
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();
    obj.setMatrixAt(obj.count,dummy.matrix);
    obj.setColorAt(obj.count++,tint.setRGB(R,G,B));
  }
  // Billows occupy world-space slices. Only their inked faces turn to the lens.
  const smoke=batch(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{atlas:{value:smokeAtlas(T)}},
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 tc;
      varying vec3 shade;
      void main(){
        float age=instanceColor.x,k=instanceColor.y;
        float spin=(k-.5)*(.63+age*1.86);
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        vec4 mv=modelViewMatrix*instanceMatrix[3];
        mv.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy*size;
        vec2 u=position.xy*.934;
        u.x*=k>.5?1.:-1.;
        tc=(u+.5+vec2(floor(min(15.,(age*.81+k*.19)*16.)),2.))/vec2(16.,3.);
        shade=vec3(instanceColor.z,instanceMatrix[2].z,-position.y);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 tc;
      varying vec3 shade;
      void main(){
        vec4 cloud=texture2D(atlas,tc);
        float a=cloud.a*shade.x;
        if(a<.007)discard;
        float heat=shade.y*smoothstep(-.23,.34,shade.z+.64*cloud.r);
        vec3 bounce=vec3(.57,.145,.024)*heat;
        vec3 light=vec3(.16,.17,.19)*smoothstep(.19,.36,cloud.r)*max(.0,-shade.z);
        gl_FragColor=vec4(cloud.rgb+light+bounce,a);
      }`
  }),560,5);
  const flame=batch(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{atlas:{value:smokeAtlas(T)}},
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 tc,uv0;
      varying vec3 phase;
      void main(){
        float f=instanceColor.x,k=instanceColor.y;
        vec4 mv=modelViewMatrix*instanceMatrix[3];
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        vec2 v=position.xy;v.x+=v.y*.23*sin(k*16.+f*11.);
        mv.xy+=v*size;
        uv0=position.xy;
        tc=(position.xy*.93+.5+vec2(floor(mod(f*25.+k*44.,16.)),2.))/vec2(16.,3.);
        phase=instanceColor;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 tc,uv0;
      varying vec3 phase;
      void main(){
        vec4 p=texture2D(atlas,tc);
        vec2 v=uv0;
        float d=length(v*vec2(2.4,1.92)+vec2(.0,.12));
        float heat=clamp(.52-d*1.16+1.25*p.r+.58*p.a-.2*phase.x,.0,1.);
        float a=smoothstep(.03,.72,p.a+.52-d)*phase.z;
        if(a<.006)discard;
        vec3 col=mix(vec3(.64,.09,.025),vec3(1.,.31,.017),smoothstep(.1,.53,heat));
        col=mix(col,vec3(1.,.78,.095),smoothstep(.42,.82,heat));
        col=mix(col,vec3(1.,.98,.74),smoothstep(.76,.96,heat));
        gl_FragColor=vec4(col,a);
      }`
  }),174,6);
  const metal=new T.MeshLambertMaterial({flatShading:true});
  const plate=batch(new T.DodecahedronGeometry(1),metal,420,0);
  const chip=batch(new T.BoxGeometry(1,1,1),metal,610,0);
  const pit=batch(new T.CylinderGeometry(.78,1,1,13),metal,48,0);
  function strike(point,r,ground=false){
    r=max(4,min(r,224));
    if(r<27){
      for(let i=live.length-1;i>=0;i--){
        const o=live[i];
        if(o.time>.16)break;
        if((point.x-o.x)**2+(point.y-o.y)**2+(point.z-o.z)**2<32*32)return;
      }
    }
    if(live.length>=48){
      const stale=live.findIndex(a=>a.r<36||a.time>1.45);
      live.splice(stale<0?0:stale,1);
    }
    const plumes=[],bits=[],spin=random()*PI*2,lean=range(-.3,.3);
    const count=r<18?2:r<38?4:r<58?6:r<98?9:12;
    for(let i=0;i<count;i++){
      const a=i*2.399963+spin,spread=sqrt(i/count)*range(.51,.89);
      plumes.push({
        x:cos(a)*spread,z:sin(a)*spread,lift:i?range(.06,.58):.42,
        drift:range(.63,1.26)*(1.31-spread),size:range(.71,1.13)*(1.39-spread*.69),
        phase:random(),delay:i?range(.037,.32):0,life:range(1.9,3.57)
      });
    }
    for(let i=0;i<count*2;i++){
      const a=spin+2.399963*i,speed=range(.52,2.61);
      bits.push({x:cos(a)*speed,z:sin(a)*speed,y:range(ground?1:-.79,3.88),
        width:range(.016,.062),h:range(.36,1.17),roll:range(-13,15),life:range(.93,2.15)});
    }
    live.push({x:point.x,y:point.y,z:point.z,r,ground,plumes,bits,spin,lean,time:0,pace:r<18?3.8:r<38?2.37:r<58?1.82:r<98?1.38:1.03});
  }
  function update(dt){
    for(const b of batches)b.count=0;
    for(let i=live.length-1;i>=0;i--){
      const o=live[i],{x,y,z,r,ground,plumes,bits,spin,lean}=o;
      const t=o.time+=max(0,dt)*o.pace;
      if(t>(ground?4.8:3.58)){live.splice(i,1);continue}
      const quality=live.length-i<12||r>66?1:live.length-i<28?2:3;
      const base=y+(ground?r*.08:0);
      if(ground&&r>16){
        const size=r*sat((4.8-t)*1.3)*.71;
        stamp(pit,x,y,z,size,r*.057,size*.86,.022,.017,.016,0,spin);
      }
      const R=min(133,r),tiny=r<18;
      for(let j=0;j<plumes.length;j+=quality){
        const p=plumes[j],q=(t-p.delay)/p.life;
        if(q<0||q>=1)continue;
        const open=1-exp(-q*18),up=q*p.drift,roll=spin+q*6.7+j*4.61;
        const drift=up*up*(1.3+lean),curl=up*.37;
        const w=R*p.size*(.17+.94*open+.71*q);
        const px=x+R*(p.x*open+drift+curl*sin(roll));
        const py=base+R*(p.lift*open+up*1.62+curl*cos(roll));
        const pz=z+R*(p.z*open-drift*.46+curl*.5*cos(roll));
        const a=sat(q*20)*sat((1-q)*2.1)*(tiny?.58:.89);
        stamp(smoke,px,py,pz,w*(1+.48*q),w*(1.04-.13*q),sat(1-q*3.3)*.94,q,p.phase,a);
        if(j<max(1,plumes.length*.41)&&q<.39){
          const f=q/.39,u=1-f;
          const h=R*(.6+.42*open)*p.size*u*(.93+.24*cos(t*27+spin+j));
          stamp(flame,x+p.x*R*.65,base+R*(.18+f*.31+p.lift*.36),z+p.z*R*.64,
            h*(.9+.51*p.phase),h*(1.19+.44*f),1,f,p.phase,sat(u*1.47));
        }
      }
      if(t>2.16)continue;
      for(let j=0;j<bits.length;j+=quality){
        const p=bits[j],q=t/p.life;
        if(q>=1)continue;
        const height=t*(p.y-3.57*t);
        if(ground&&height<-.12)continue;
        const drift=(1-exp(-t*2.1))*.83;
        const px=x+p.x*drift*R,py=base+height*R,pz=z+p.z*drift*R;
        const w=R*p.width*sat((1-q)*2.7)*(r<38?1.72:1.24);
        const shade=j%4===1?.28:j%2?.115:.039;
        stamp(j%3===0?plate:chip,px,py,pz,w*2.14,w*p.h,w*1.29,
          shade,shade*.94,shade*.95,t*p.roll,spin+j+t*9.3,-t*p.roll*.71);
      }
    }
    for(const b of batches){
      b.visible=b.count>0;
      if(!b.count)continue;
      for(const buffer of [b.instanceMatrix,b.instanceColor]){
        buffer.clearUpdateRanges();buffer.addUpdateRange(0,buffer.itemSize*b.count);
        buffer.needsUpdate=true;
      }
    }
  }
  function reset(){
    live.length=0;
    for(const b of batches){b.count=0;b.visible=false}
  }
  return {strike,update,reset};
}
