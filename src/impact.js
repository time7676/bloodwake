function makeImpacts(T,scene) {
  const live=[],batches=[],dummy=new T.Object3D(),tint=new T.Color();
  const axis=new T.Vector3(0,1,0),vector=new T.Vector3();
  const {sin,cos,PI,max,min,exp,sqrt}=Math;
  const unit=x=>min(1,max(0,x));
  let seed=73;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  function batch(geo,material,n,order){
    const obj=new T.InstancedMesh(geo,material,n);
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.setColorAt(0,tint);
    obj.instanceColor.setUsage(T.DynamicDrawUsage);
    obj.count=0;
    obj.frustumCulled=false;
    obj.renderOrder=order;
    scene.add(obj);batches.push(obj);
    return obj;
  }
  function stamp(obj,x,y,z,w,h,d,R,G,B,rx=0,ry=0,rz=0,align=false){
    if(obj.count>=obj.instanceMatrix.count)return;
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    if(align)dummy.quaternion.setFromUnitVectors(axis,vector.set(rx,ry,rz).normalize());
    else dummy.rotation.set(rx,ry,rz);
    dummy.updateMatrix();
    obj.setMatrixAt(obj.count,dummy.matrix);
    obj.setColorAt(obj.count++,tint.setRGB(R,G,B));
  }
  const fireMaterial=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,
    vertexShader:`
      varying vec3 p,phase;
      varying float incidence,up,sun;
      void main(){
        phase=instanceColor;
        p=position;
        float t=phase.x*4.5+phase.y*11.;
        float swell=1.+.115*sin(p.x*8.+t)*sin(p.y*9.-t)+.09*sin(p.z*11.-t)*cos(p.x*5.+t);
        mat3 basis=mat3(instanceMatrix);
        vec3 n=normalize(basis*(p/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
        up=n.y;
        sun=dot(n,vec3(-.48,.76,.42));
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(p*swell,1.);
        incidence=abs(dot(normalize(normalMatrix*n),isOrthographic?vec3(0.,0.,1.):normalize(-mv.xyz)));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 p,phase;
      varying float incidence,up,sun;
      float hash(vec3 q){
        q=fract(q*.1031);
        q+=dot(q,q.yxz+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float field(vec3 q){
        vec3 a=floor(q),u=fract(q);u=u*u*(3.-2.*u);
        vec3 ex=vec3(1.,0.,0.),ey=ex.yxz,ez=ex.zyx;
        float b=mix(mix(hash(a),hash(a+ex),u.x),mix(hash(a+ey),hash(a+ex+ey),u.x),u.y);
        float c=mix(mix(hash(a+ez),hash(a+ex+ez),u.x),mix(hash(a+ey+ez),hash(a+1.),u.x),u.y);
        return mix(b,c,u.z);
      }
      void main(){
        float age=phase.x;
        vec3 q=p*3.2+vec3(phase.y*7.,-age*3.9,phase.y*17.);
        float fine=1.-smoothstep(.10,.35,length(fwidth(q)));
        float n=field(q)*.61+field(q*2.31+4.)*.25+field(q*5.1)*.10;
        n+=.04*mix(.5,field(q*10.6),fine);
        float heat=1.21-age*2.41+(n-.5)*1.64+.27*incidence-.21*up;
        float edge=1.-smoothstep(.17,.49,incidence);
        heat-=edge*.23;
        float width=clamp(1.25*fwidth(heat),.055,.44);
        float ramp=heat*5.;
        float bands=floor(ramp)+smoothstep(.5-width,.5+width,fract(ramp));
        heat=mix(heat,bands*.2,.87);
        float a=smoothstep(.12,.58,n+.45*incidence-.18*age)*phase.z;
        if(a<.012)discard;
        vec3 ash=vec3(.031,.03,.054)*(.29+.82*n+.31*up);
        float silver=smoothstep(.39,.52,sun+.77*(n-.5));
        ash+=vec3(.042,.034,.045)*smoothstep(.34,.46,n+up*.19);
        ash+=vec3(.083,.071,.057)*silver*(.37+edge);
        vec3 rgb=mix(ash,vec3(.73,.037,.002),smoothstep(.1,.25,heat));
        rgb=mix(rgb,vec3(1.5,.245,.008),smoothstep(.46,.61,heat));
        rgb=mix(rgb,vec3(1.65,.82,.092),smoothstep(.74,.89,heat));
        rgb=mix(rgb,vec3(1.8,1.6,1.05),smoothstep(1.07,1.18,heat));
        float rim=edge*edge*(1.-smoothstep(.12,.74,age));
        rgb+=vec3(.72,.164,.013)*rim;
        rgb+=vec3(.41,.16,.043)*silver*rim;
        float edgeInk=(1.-smoothstep(.095,.174,incidence))*(1.-smoothstep(.23,.81,age));
        rgb=mix(rgb,vec3(.025,.012,.032),edgeInk*.89);
        gl_FragColor=vec4(rgb,a);
        #include <colorspace_fragment>
      }`
  });
  const haloMaterial=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 c;
      varying vec2 disc;
      void main(){
        c=instanceColor;
        mat4 basis=modelViewMatrix*instanceMatrix;
        vec4 mv=basis*vec4(position,1.);
        vec3 dx=normalize(vec3(basis[0].x,basis[1].x,basis[2].x));
        vec3 dy=normalize(vec3(basis[0].y,basis[1].y,basis[2].y));
        disc=vec2(dot(dx,position),dot(dy,position));
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 c;
      varying vec2 disc;
      void main(){
        gl_FragColor=vec4(c,pow(max(0.,1.-dot(disc,disc)),3.3));
        #include <colorspace_fragment>
      }`
  });
  const additive=new T.MeshBasicMaterial({transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false});
  const fire=batch(new T.IcosahedronGeometry(1,2),fireMaterial,520,4);
  const vapor=batch(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{atlas:{value:smokeAtlas(T)}},
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 tc;
      varying float fade;
      void main(){
        float age=instanceColor.x,k=instanceColor.y;
        float spin=(k-.5)*(.73+age*1.58);
        vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
        vec4 mv=modelViewMatrix*instanceMatrix[3];
        mv.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy*size;
        vec2 u=position.xy*.95;
        u.x*=k>.5?1.:-1.;
        tc=(u+.5+vec2(min(15.,floor(age*16.)),2.))/vec2(16.,3.);
        fade=instanceColor.z;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 tc;
      varying float fade;
      void main(){
        vec4 color=texture2D(atlas,tc);
        if(color.a<.01)discard;
        gl_FragColor=vec4(color.rgb,color.a*fade);
      }`
  }),520,3);
  const halo=batch(new T.IcosahedronGeometry(1,2),haloMaterial,94,5);
  const wave=batch(new T.TorusGeometry(1,.012,4,80),additive,112,6);
  const streak=batch(new T.OctahedronGeometry(1),additive,1650,7);
  const rubble=batch(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),460,0);
  const pit=batch(new T.CylinderGeometry(.78,1,1,13),new T.MeshLambertMaterial({flatShading:true}),48,0);
  function strike(point,r,ground=false){
    if(live.length>=48){
      const stale=live.findIndex(a=>a.r<42||a.time>1.05);
      live.splice(stale<0?0:stale,1);
    }
    r=max(4,min(r,256));
    const plumes=[],bits=[];
    const count=r<27?5:r<52?8:r<95?11:15;
    const spin=random()*PI*2;
    for(let i=0;i<count;i++){
      const a=i*2.399963+spin, spread=sqrt(i/count)*range(.51,.83);
      plumes.push({
        x:cos(a)*spread,z:sin(a)*spread,lift:i?range(.06,.68):.44,
        drift:range(.56,1.16)*(1.3-spread),size:range(.31,.53)*(1.45-spread),
        phase:random(),delay:i?range(.01,.13):0,life:range(1.16,1.92)
      });
    }
    for(let i=0;i<count*3;i++){
      const a=spin+2.399963*i,speed=range(.63,2.78);
      bits.push({x:cos(a)*speed,z:sin(a)*speed,y:range(ground?1:-1.8,4.52),
        length:range(.11,.46),width:range(.012,.037),roll:range(-18,18),life:range(.58,1.42)});
    }
    live.push({x:point.x,y:point.y,z:point.z,r,ground,plumes,bits,spin,time:0,pace:r<27?2.54:r<52?1.83:r<92?1.29:1});
  }
  function burst(blast,t,base){
    const {x,z,r,bits,spin,ground}=blast;
    const size=r<18?r*1.8:min(r,117);
    const q=t/.39,fade=(1-q)**2;
    const n=r<18?6:r<35?9:16;
    const progress=1-(1-q)**3;
    for(let i=0;i<n;i++){
      const a=spin+i*2.399963;
      const b=bits[i];
      const side=ground?.18+sin(2.4*a)**2:cos(1.7*a)*1.37;
      const dx=cos(a),dy=side,dz=sin(a);
      const speed=size*(.78+b.length*2.96);
      const distance=(.29+.91*progress)*speed;
      const length=speed*(.12+.43*fade);
      const w=size*(.025+.058*fade)*(1-q*.77);
      const px=x+distance*dx,py=base+size*.16+distance*dy,pz=z+distance*dz;
      stamp(streak,px,py,pz,w,length,w,2.5*fade,.77*fade*fade,.088*fade**3,dx,dy,dz,true);
      if(i%3===0){
        stamp(streak,px,py,pz,w*.38,length*1.52,w*.38,2*fade,1.57*fade,.87*fade,dx,dy,dz,true);
        const j=distance+length*1.74;
        stamp(streak,x+j*dx,base+size*.16+j*dy,z+j*dz,w*.73,length*.17,w*.73,2*fade,.86*fade,.21*fade,dx,dy,dz,true);
      }
    }
    if(t>.17||r<21)return;
    const power=(1-t/.17)**2;
    const width=size*(.01+.053*power);
    const dir=spin*.21;
    stamp(streak,x,base+size*.11,z,width,size*(1.7+power),width,2*power,1.49*power,.98*power,cos(dir),.15,sin(dir),true);
    stamp(streak,x,base+size*.11,z,width,size*1.8,width,2*power,.9*power,.3*power,.24,.92,.22,true);
  }
  function update(dt){
    for(const b of batches)b.count=0;
    for(let i=live.length-1;i>=0;i--){
      const blast=live[i],{x,y,z,r,ground,plumes,bits,spin}=blast;
      const t=blast.time+=max(0,dt)*blast.pace;
      if(t>(ground?3.6:2.09)){live.splice(i,1);continue;}
      const quality=live.length-i<10||r>66?1:live.length-i<24?2:3;
      const base=y+(ground?r*.08:0);
      if(ground){
        const scale=r*unit((3.6-t)*1.3)*.82;
        stamp(pit,x,base-r*.093,z,scale,r*.063,scale,.024,.015,.015,0,spin);
      }
      if(t>2.08)continue;
      if(t<.39&&(quality===1||r>48))burst(blast,t,base);
      if(t<.58){
        const q=t/.58,reach=r*(.1+1.56*(1-(1-q)**3)),power=(1-q)**2;
        stamp(wave,x,base+r*.1,z,reach,reach,reach,1.3*power**2,.56*power**2,.19*power**2,PI/2);
        if(r>=35)stamp(wave,x,base+r*.06,z,reach*1.053,reach*1.053,reach*.48,.66*power**3,.24*power**3,.065*power**3,ground?PI/2:PI*.24,spin);
        const k=r*(1.21+q*.74);
        stamp(halo,x,base+r*.17,z,k,k,k,1.6*power*power,.32*power**3,.045*power**4);
        if(t<.22)stamp(halo,x,base+r*.14,z,k*1.5,k*.19,k*1.5,1.8*power**3,.61*power**4,.11*power**5);
      }
      for(let j=0;j<plumes.length;j+=quality){
        const p=plumes[j],s=(t-p.delay)/p.life;
        if(s<0||s>=1)continue;
        const expand=1-exp(-s*11),u=unit((1-s)*1.85),rise=s*p.drift;
        const w=r*p.size*(.27+expand*.86+s*.37);
        const px=x+r*(p.x*expand+rise*.21),py=base+r*(p.lift*expand+rise),pz=z+r*(p.z*expand-rise*.15);
        if(s<.6)stamp(fire,px,py,pz,w,w*(.92+s*.42),w,s,p.phase,u*unit((.6-s)*6),s*1.8,p.phase*6+s,s*.71);
        if(s>.23&&(j%2===0||quality>1)){
          const f=(s-.23)/.77,drift=f*f*r*(.59+.47*p.phase),size=w*(2.15+.74*f);
          stamp(vapor,px+drift,py+.28*drift,pz-.43*drift,size*(1+.37*f),size*(1-.18*f),1,
            f,p.phase,.91*unit(f*6)*unit((1-f)*2.38));
        }
      }
      if(t>1.43)continue;
      for(let j=0;j<bits.length;j+=quality){
        const p=bits[j],u=t/p.life;
        if(u>=1)continue;
        const height=t*(p.y-3.25*t);
        if(ground&&height<-.12)continue;
        const px=x+p.x*t*r,py=base+height*r,pz=z+p.z*t*r,w=r*p.width*(1-u*.75)*(r<45?1.82:1.27);
        if(j%4===0){
          stamp(rubble,px,py,pz,w*2.5,w*1.69,w*2.14,.045,.036,.044,t*p.roll,spin,t*9);
        }else{
          const h=unit(1-u),len=r*(p.length*exp(-t*4.37)+.127*h);
          stamp(streak,px,py,pz,w*.75,len,w*.75,2.3*h,.89*h**3,.33*h**7,p.x,p.y-t*6.5,p.z,true);
        }
        if(t<.24&&j%2===0&&quality===1){
          const q=t/.24,a=r*(1.3-q)*q*.84;
          stamp(streak,x+p.x*a,base+p.y*a,z+p.z*a,w,r*p.length*(1-q),w,1.5*(1-q),.47*(1-q),.069*(1-q),p.x,p.y,p.z,true);
        }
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
    for(const b of batches){b.count=0;b.visible=false;}
  }
  return {strike,update,reset};
}
