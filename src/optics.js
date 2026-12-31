function makeOptics(T,renderer){
  const target=new T.WebGLRenderTarget(2,2,{depthTexture:new T.DepthTexture(2,2),samples:2});
  target.texture.colorSpace=T.SRGBColorSpace;
  const pass=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms={
    fronts:{value:new Float32Array(5*4)},frontCount:{value:0},
    plate:{value:target.texture},zbuf:{value:target.depthTexture},pixel:{value:new T.Vector2()},
    band:{value:3050},gain:{value:1},city:{value:false},atlas:{value:target.texture},
    toWorld:{value:new T.Matrix4()},toLight:{value:new T.Matrix4()},sunRise:{value:0},
    moonlit:{value:false},shadowTexel:{value:new T.Vector2()},nearFar:{value:new T.Vector2()}
  };
  const shader=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 screenUV; void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    #include <packing>
    varying vec2 screenUV;
    uniform sampler2D plate,zbuf,atlas;
    uniform vec2 pixel,shadowTexel,nearFar;
    uniform mat4 toWorld,toLight;
    uniform float band,gain,sunRise;
    uniform bool city,moonlit;
    uniform vec4 fronts[5];
    uniform int frontCount;
    // A pressure front displaces the colour and depth samples together. No light is added.
    vec2 refractScene(vec2 source){
      const vec2 frame=vec2(1600.,900.);
      vec2 displacement=vec2(0.);
      for(int i=0;i<5;i++){
        if(i>=frontCount)break;
        vec4 wave=fronts[i];
        vec2 delta=source*frame-wave.xy;
        float ratio=wave.w<0. ? .59 : 1.;
        delta.y/=ratio;
        float width=clamp(8.+wave.z*.086,9.,32.);
        float limit=wave.z+1.65*width;
        if(max(abs(delta.x),abs(delta.y))>limit)continue;
        float distancePx=length(delta);
        float crest=(distancePx-wave.z)/width;
        if(abs(crest)>1.65)continue;
        float push=1.-smoothstep(0.,1.,abs(crest));
        float pull=1.-smoothstep(0.,.84,abs(crest+.8));
        delta.y*=ratio;
        displacement+=delta/max(1.,distancePx)*abs(wave.w)*(push-.54*pull);
      }
      return clamp(source-displacement/frame,vec2(0.),vec2(1.));
    }
    // A light-space depth difference gives the height of the caster above this surface.
    float shade(vec3 p,float y,vec2 offset){
      float z=unpackRGBAToDepth(texture2D(atlas,p.xy+shadowTexel*offset));
      float height=(p.z-z)*sunRise;
      float large=smoothstep(113.,219.,height+y);
      return smoothstep(6.,14.,height)*(.16+.84*large);
    }
    void main(){
      vec2 tc=frontCount>0?refractScene(screenUV):screenUV;
      float z=texture2D(zbuf,tc).r;
      float range=z*nearFar.y+nearFar.x;
      float delta=abs(range-band);
      float t=smoothstep(520.,1850.,delta)*gain;
      vec4 base=texture2D(plate,tc);
      vec3 color=base.rgb;
      if(t>.003){
        vec2 v=pixel*t;
        vec3 opt=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          opt+=texture2D(plate,tc+vec2(cos(a),sin(a))*v).rgb;
        }
        color=mix(color,opt*.125,min(.84,t*1.8));
      }
      if(z<.99999){
        vec4 world=toWorld*vec4(vec3(tc,z)*2.-1.,1.);
        float light=max(color.r,max(color.g,color.b));
        float detail=1.-smoothstep(.31,.86,light);
        if(city&&world.y<250.){
          vec3 p=(toLight*world).xyz;
          float border=max(abs(p.x-.5),abs(p.y-.5));
          if(border<.498){
            float s=shade(p,world.y,vec2(0.))*.4;
            s+=.15*(shade(p,world.y,vec2(.9,.45))+shade(p,world.y,vec2(-.9,-.45))+
                    shade(p,world.y,vec2(.45,-.9))+shade(p,world.y,vec2(-.45,.9)));
            s*=1.-smoothstep(.458,.498,border);
            s*=1.-smoothstep(205.,250.,world.y);
            s*=1.-smoothstep(4250.,5840.,range);
            float mist=min(color.r,min(color.g,color.b));
            s*=1.-.36*smoothstep(.14,.43,mist);
            color=mix(color,color*vec3(.058,.081,.124)+vec3(.0012,.0019,.004),s*(.18+.82*detail));
          }
        }
        if(world.y>68.&&delta<880.){
          vec2 h=vec2(pixel.x*.72,0.),v=vec2(0.,pixel.y*.72);
          float jump=max(max(texture2D(zbuf,tc+h).r,texture2D(zbuf,tc-h).r),
                         max(texture2D(zbuf,tc+v).r,texture2D(zbuf,tc-v).r))-z;
          float outline=smoothstep(16.,68.,jump*nearFar.y)*smoothstep(68.,245.,world.y);
          float ink=outline*.73*detail*(1.-smoothstep(480.,880.,delta));
          color=mix(color,vec3(.003,.005,.016),ink);
          vec3 white=vec3(.0);
          for(int i=-2;i<=2;i++){
            vec3 q=texture2D(plate,tc+float(i)*h*2.8).rgb;
            white+=max(q-.66,vec3(0.));
          }
          color+=white*.14*(1.-ink);
        }
        if(city&&world.y<210.){
          float neutral=dot(color,vec3(.26,.61,.13));
          float stone=1.-smoothstep(84.,210.,world.y);
          float hot=smoothstep(.038,.27,color.r-color.b);
          float cool=smoothstep(.12,.34,color.b-color.r);
          if(moonlit){
            vec3 steel=vec3(.145,.294,.587)*neutral+vec3(.001,.002,.008);
            vec3 lit=mix(steel,color,clamp(hot+.65*cool+smoothstep(.283,.89,light),0.,1.));
            color=mix(color,lit,stone);
          }else{
            vec3 ash=vec3(.988,.997,1.)*neutral;
            color=mix(color,ash,.63*stone*(1.-hot));
          }
        }
      }
      float fringe=dot(tc-.5,tc-.5);
      gl_FragColor=vec4(color*(1.-.54*fringe*fringe),base.a);
      #include <colorspace_fragment>
    }`
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  let band=3050;
  const fromSun=new T.Vector3();
  return (scene,cam,point,dt,zoom,hero,sector,sun,pressure)=>{
    uniforms.frontCount.value=pressure?.count||0;
    if(pressure?.count)uniforms.fronts.value.set(pressure.values);
    const surf=renderer.domElement;
    target.setSize(surf.width,surf.height);
    const d=point?clamp(-point.clone().applyMatrix4(cam.matrixWorldInverse).z,2430,3670):3050;
    band+=(d-band)*(1-Math.exp(-dt*3.5));
    uniforms.band.value=band;
    uniforms.pixel.value.set(1.85/1600,1.85/900);
    uniforms.gain.value=clamp(zoom+.16,.36,1.23);
    renderer.setRenderTarget(target);
    renderer.render(scene,cam);
    const light=sun?.shadow;
    uniforms.nearFar.value.set(cam.near,cam.far-cam.near);
    uniforms.toWorld.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
    uniforms.city.value=sector===1&&!!light?.map;
    uniforms.moonlit.value=!!scene.userData.night;
    if(uniforms.city.value){
      uniforms.atlas.value=light.map.texture;
      uniforms.toLight.value.copy(light.matrix);
      uniforms.shadowTexel.value.set(1/light.map.width,1/light.map.height);
      uniforms.sunRise.value=fromSun.subVectors(sun.position,sun.target.position).normalize().y*(light.camera.far-light.camera.near);
    }
    renderer.setRenderTarget(null);
    renderer.render(pass,quadCam);
  };
}
