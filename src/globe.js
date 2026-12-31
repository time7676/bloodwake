const heights=Uint8Array.from(atob('INLINE(earth.dem)'),c=>c.charCodeAt(0));
function makeGlobe(images) {
  const rad = Math.PI / 180;
  const tau = Math.PI * 2;
  function project(lng, lat, lon, viewLat, radius, cx, cy) {
    const d = (lng - lon) * rad, a = lat * rad, b = viewLat * rad;
    const side = Math.cos(a), front = side * Math.cos(d), pole = Math.sin(a);
    return [
      cx + radius * side * Math.sin(d),
      cy - radius * (pole * Math.cos(b) - front * Math.sin(b)),
      pole * Math.sin(b) + front * Math.cos(b)
    ];
  }

  function hardware() {
    const layer = document.createElement('canvas');
    const gl = layer.getContext('webgl', { alpha:true, depth:true, antialias:false, stencil:false, preserveDrawingBuffer:true });
    if (!gl) return null;
    const renderer = gl.getExtension('WEBGL_debug_renderer_info');
    const cpu = renderer && /swiftshader|llvmpipe|software raster/i.test(gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL));
    const program = gl.createProgram();
    function compile(type,src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,`
      attribute vec3 p;
      attribute vec2 tex;
      attribute float altitude;
      uniform vec4 rotation;
      uniform vec4 projection;
      uniform float radius;
      varying highp vec3 viewNormal;
      varying highp vec2 uv;
      void main(){
        float x=p.x*rotation.x-p.z*rotation.y;
        float z=p.z*rotation.x+p.x*rotation.y;
        viewNormal=vec3(x,p.y*rotation.z-z*rotation.w,z*rotation.z+p.y*rotation.w);
        uv=tex;
        vec3 view=viewNormal*(radius+(radius==1.?altitude:0.));
        gl_Position=vec4(projection.xy+view.xy*projection.zw,-view.z*.74,1.);
      }
    `);
    compile(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform vec4 frame;
      uniform float wind;
      uniform float radius;
      uniform float detail;
      uniform sampler2D earth, night, clouds, elevation;
      float reliefAt(vec2 xy){
        float h=texture2D(elevation,xy,-.45).r;
        return h*h;
      }
      varying highp vec3 viewNormal;
      varying highp vec2 uv;
      const vec3 sun=vec3(.769,.584,.261);
      const vec3 glint=vec3(.484,.368,.794);
      void main(){
        vec3 n=normalize(viewNormal);
        float diffuse=dot(n,sun);
        float day=smoothstep(-.16,.46,diffuse);
        float irradiance=sqrt(max(0.,diffuse));
        if(radius>1.1){
          vec2 xy=(gl_FragCoord.xy-frame.xy)*frame.zw;
          float edge=length(xy)-1.;
          float facing=clamp(.5+dot(xy,sun.xy)*.52,0.,1.);
          float rim=.18+.82*facing;
          float aa=max(frame.z,frame.w);
          float d=max(edge,0.);
          vec3 halo=vec3(.24,.32,.38)*(.38*exp(-d*22.)+.55*exp(-d*86.));
          halo+=vec3(.93,.94,.98)*exp(-d*300.)*.90;
          halo*=rim;
          float a=clamp(halo.b*.88,0.,1.);
          vec4 sky=vec4(min(halo,vec3(a)),a);
          float haze=1.-sqrt(max(0.,1.-dot(xy,xy)));
          float scattering=haze*haze*haze*rim*.92;
          vec3 blue=vec3(.15,.17,.2)*haze*rim*(1.-scattering);
          blue+=vec3(.32,.41,.54)*scattering;
          blue+=vec3(.8,1.,1.)*pow(haze,10.)*rim*1.18;
          gl_FragColor=mix(vec4(blue,scattering),sky,smoothstep(-aa,aa,edge));
          return;
        }
        if(radius>1.){
          float cloud=texture2D(clouds,uv,-.34).r;
          float lit=texture2D(clouds,uv+vec2(.0007,-.0013),-.22).r;
          if(detail>0.){
            float blurred=texture2D(clouds,uv,3.25).r;
            float curl=texture2D(clouds,fract(uv*7.+vec2(.23,.053)),.3).r;
            float whorl=texture2D(clouds,fract(uv*19.+curl*.009),.0).r;
            cloud+=.36*detail*(cloud-blurred)+(.41*(curl-.24)+.33*(whorl-.23))*detail*min(1.,cloud*4.);
          }
          float cap=smoothstep(0.,.019,min(uv.y,1.-uv.y));
          cloud=smoothstep(.065,.89,mix(.27,cloud,cap));
          vec3 vapor=vec3(.12,.22,.41)*(.28+.67*day)+vec3(.96,.92,.87)*irradiance;
          vapor*=1.+(cloud-lit)*.19*cap;
          float alpha=cloud*(.56+.21*day)*smoothstep(.02,.13,n.z);
          gl_FragColor=vec4(mix(vec3(dot(vapor,vec3(.21,.72,.07))),vapor,.12)*vec3(.74,.76,.81)*alpha,alpha);
          return;
        }
        vec3 surface=texture2D(earth,uv,-.45).rgb;
        float glow=texture2D(night,uv,-.38).r;
        if(detail>0.){
          vec3 blurred=texture2D(earth,uv,3.8).rgb;
          surface=clamp(surface+detail*(surface-blurred)*.37,0.,1.);
          glow=max(0.,glow+(glow-texture2D(night,uv,3.8).r)*.24*detail);
        }
        float ocean=smoothstep(.016,.15,surface.b-surface.r);
        vec2 pixel=vec2(.00048828125,.0009765625);
        float east=reliefAt(uv+vec2(pixel.x,0.))-reliefAt(uv-vec2(pixel.x,0.));
        float north=reliefAt(uv-vec2(0.,pixel.y))-reliefAt(uv+vec2(0.,pixel.y));
        float slope=clamp(-east*.97-north*.66,-.38,.29)*smoothstep(.01,.28,n.z);
        float ranges=reliefAt(uv);
        ocean*=1.-smoothstep(.0005,.019,ranges);
        float light=.12+day*.32+irradiance*.91;
        vec3 water=vec3(.019,.117,.255)+surface*vec3(.32,.67,.87);
        vec3 land=surface*vec3(.92,1.04,1.1)+vec3(.021,.066,.092);
        land+=(land+.19)*slope*1.2*day+vec3(.15,.15,.17)*smoothstep(.35,.65,ranges);
        vec3 color=mix(land,water,ocean)*light+vec3(.004,.012,.044);
        float spec=max(dot(glint,n),0.);
        color+=vec3(.42,.67,.95)*ocean*(.25*pow(spec,9.)+.4*pow(spec,88.));
        float shadow=texture2D(clouds,uv+vec2(.0007-wind,-.0013)).r;
        color*=1.-.44*shadow*day;
        color=mix(vec3(dot(color,vec3(.21,.72,.07))),color,.062)*vec3(.66,.68,.715);
        color+=vec3(1.,.55,.205)*pow(max(glow-.02,0.),.83)*(1.13-.99*day)*(1.-.58*shadow);
        gl_FragColor=vec4(color,1.);
      }
    `);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uniform = name => gl.getUniformLocation(program,name);
    const frame=uniform('frame'), rotation=uniform('rotation'), projection=uniform('projection');
    const radius=uniform('radius'), wind=uniform('wind'), detail=uniform('detail');
    // Duplicate the antimeridian so each triangle stays on one side of the texture seam.
    const cols=cpu?208:360, rows=cols/2;
    const vertices=new Float32Array((cols+1)*(rows+1)*6), indices=new Uint16Array(cols*rows*6);
    let k=0,n=0;
    for(let j=0;j<=rows;j++){
      const v=j/rows,b=(.5-v)*Math.PI,side=Math.cos(b);
      for(let i=0;i<=cols;i++){
        const u=i/cols,a=(u-.5)*tau;
        vertices[k++]=side*Math.sin(a);vertices[k++]=Math.sin(b);vertices[k++]=side*Math.cos(a);
        vertices[k++]=u;vertices[k++]=v;
        const height=heights[Math.min(1023,Math.floor(v*1024))*2048+Math.floor(u*2048)%2048]/255;
        vertices[k++]=height*height*(8/6371)*side**.125;
        if(i===cols||j===rows)continue;
        const top=j*(cols+1)+i, bottom=top+cols+1;
        indices[n++]=top;indices[n++]=bottom;indices[n++]=top+1;
        indices[n++]=bottom;indices[n++]=bottom+1;indices[n++]=top+1;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['p',3,0],['tex',2,12],['altitude',1,20]]){
      const v=gl.getAttribLocation(program,name);
      gl.vertexAttribPointer(v,size,gl.FLOAT,false,24,offset);
      gl.enableVertexAttribArray(v);
    }
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const maxDim=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const filter=gl.getExtension('EXT_texture_filter_anisotropic');
    const samples=filter&&!cpu?Math.min(4,gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
    for (const [i,name] of ['earth','night','clouds'].entries()) {
      let map=images[name];
      if(map.width>maxDim){
        const small=document.createElement('canvas');
        small.width=maxDim;
        small.height=maxDim/2;
        small.getContext('2d').drawImage(map,0,0,small.width,small.height);
        map=small;
      }
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if(samples>1)gl.texParameterf(gl.TEXTURE_2D,filter.TEXTURE_MAX_ANISOTROPY_EXT,samples);
      const format=i===0?gl.RGB:gl.LUMINANCE;
      gl.texImage2D(gl.TEXTURE_2D,0,format,format,gl.UNSIGNED_BYTE,map);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(uniform(name),i);
    }
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,2048,1024,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,heights);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(uniform('elevation'),3);
    if(gl.getError()!==gl.NO_ERROR)return null;
    function shell(r,lon,lat){
      gl.uniform4f(rotation,Math.cos(lon),Math.sin(lon),Math.cos(lat),Math.sin(lat));
      gl.uniform1f(radius,r);
      gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0);
    }
    let previous='';
    return (ctx,w,h,u,b,r,x,y,t)=>{
      if(gl.isContextLost())return false;
      const extent=1.24*r;
      if(x+extent<0||x-extent>w||y+extent<0||y-extent>h)return true;
      const stamp=[w,h,u,b,r,x,y,Math.floor(t*(cpu?9:18))].join('|');
      if(stamp===previous){ctx.drawImage(layer,0,0,w,h);return true;}
      previous=stamp;
      const budget=cpu?1100000:4200000;
      const scale=Math.min(1,Math.sqrt(budget/(w*h)),maxDim/Math.max(w,h));
      const sw=Math.max(1,Math.round(w*scale)), sh=Math.max(1,Math.round(h*scale));
      if(layer.width!==sw||layer.height!==sh){
        layer.width=sw;layer.height=sh;
        gl.viewport(0,0,sw,sh);
      }
      const longitude=(u-.5)*tau,drift=t*.00024%1;
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(frame,x*sw/w,(h-y)*sh/h,w/(sw*r),h/(sh*r));
      gl.uniform4f(projection,2*x/w-1,1-2*y/h,2*r/w,2*r/h);
      gl.uniform1f(wind,drift);
      gl.uniform1f(detail,Math.min(1,Math.max(0,(r*scale-760)/1600)));
      gl.disable(gl.BLEND);
      shell(1,longitude,b);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      shell(1.0036,longitude-drift*tau,b);
      // At city zoom the horizon is entirely outside the viewport.
      if(Math.hypot(Math.max(x,w-x),Math.max(y,h-y))>.18*r)shell(1.24,longitude,b);
      ctx.drawImage(layer,0,0,w,h);
      return true;
    };
  }

  function software() {
    const layer = document.createElement('canvas'), c = layer.getContext('2d');
    const src = document.createElement('canvas');
    const map = src.getContext('2d',{willReadFrequently:true});
    function pixels(name, width) {
      src.width = width;
      src.height = width/2;
      map.drawImage(images[name],0,0,width,width/2);
      return map.getImageData(0,0,width,width/2).data;
    }
    const air = pixels('clouds',2048);
    const terrain = pixels('earth',4096);
    {
      const lights = pixels('night',4096);
      for (let i = 0; i < lights.length; i += 4) terrain[i+3] = lights[i];
    }
    function sample(data, index, right, below, fx, fy) {
      const upper = data[index]*(1-fx)+data[right]*fx;
      const lower = data[index+below]*(1-fx)+data[right+below]*fx;
      return upper + fy*(lower-upper);
    }
    src.width = src.height = 1;
    let prev = '', last = '', moved = -Infinity, buffer;
    return (ctx,w,h,u,b,r,x,y,t) => {
      const stamp = [w,h,u,b,r,x,y].join('|');
      const close = r > 710;
      const wind = close ? Math.floor((t*.00024 % 1)*16384)/8 : Math.floor((t*.00024 % 1)*2048);
      if (prev && stamp !== prev) moved = t;
      prev = stamp;
      const active = t - moved < .12;
      const key = stamp + '/' + wind + '/' + active;
      if (key !== last) {
        last = key;
        const s = Math.min(1, Math.sqrt((active ? 142000 : 680000) / (w*h)), 3700/r + .19);
        const sw = Math.max(1,Math.round(w*s)), sh = Math.max(1,Math.round(h*s));
        if (!buffer || sw !== layer.width || sh !== layer.height) {
          layer.width = sw;
          layer.height = sh;
          buffer = c.createImageData(sw,sh);
        }
        const data = buffer.data, sb = Math.sin(b), cb = Math.cos(b);
        const dx = w/(r*sw), dy = h/(r*sh);
        data.fill(0);
        for (let j = 0; j < sh; j++) {
          const ny = y/r - (j+.5)*dy;
          if (Math.abs(ny) > 1.25) continue;
          for (let i = 0; i < sw; i++) {
            const nx = (i+.5)*dx - x/r, sq = nx*nx + ny*ny;
            if (sq > 1.56) continue;
            const k = (j*sw+i)*4, side = .769*nx+.584*ny;
            const rim = Math.min(1,Math.max(.18,.59+.426*side));
            if (sq > 1) {
              const d = Math.sqrt(sq)-1, glow = Math.exp(-22*d);
              data[k] = 20 + 93*glow*glow;
              data[k+1] = 116+100*glow;
              data[k+2] = 255;
              data[k+3] = rim*glow*(80+185*glow*glow);
              continue;
            }
            const nz = Math.sqrt(1-sq), diffuse = side + nz*.261;
            const sMap = (u+Math.atan2(nx,nz*cb-ny*sb)/tau)*4096;
            const vMap = 1024 - 2048*Math.asin(Math.min(1,Math.max(-1,ny*cb+nz*sb)))/Math.PI;
            const tx = Math.floor(sMap-.5)&4095, ty = Math.min(2047,Math.max(0,Math.floor(vMap-.5)));
            const sx = sMap*.5-wind-.5, sy = vMap*.5-.5;
            const ax = Math.floor(sx)&2047, ay = Math.min(1023,Math.max(0,Math.floor(sy)));
            const p = (ty*4096+tx)*4, q = (ay*2048+ax)*4;
            let red = terrain[p], green = terrain[p+1], blue = terrain[p+2], cities = terrain[p+3], cloud = air[q]/255;
            if (close || !active) {
              const right = p+(tx===4095?-16380:4), below = ty===2047?0:16384;
              const fx = sMap-.5-Math.floor(sMap-.5), fy = Math.max(0,vMap-.5-ty);
              red = sample(terrain,p,right,below,fx,fy);
              green = sample(terrain,p+1,right+1,below,fx,fy);
              blue = sample(terrain,p+2,right+2,below,fx,fy);
              cities = sample(terrain,p+3,right+3,below,fx,fy);
              cloud = sample(air,q,q+(ax===2047?-8188:4),ay===1023?0:8192,sx-Math.floor(sx),Math.max(0,sy-ay))/255;
            }
            const f = Math.min(1,Math.max(0,(diffuse+.16)/.62)), sun = Math.sqrt(Math.max(0,diffuse));
            const day = f*f*(3-2*f), light = .12 + day*.32 + sun*.91;
            const haze = 1-nz, halo = rim*haze*haze*haze, edge = halo*haze**7;
            const sea = Math.min(1,Math.max(0,(blue-red-4)/35));
            const spec = Math.max(0,nx*.484+ny*.368+nz*.794);
            const sheen = sea*(.25*spec**9+.4*spec**88);
            const city = cities*(1.13-.99*day);
            const a = Math.min(.76,cloud*cloud*(2.6-1.6*cloud)*(.55+.22*day));
            const diffuseLight = light*(1-a)*(1-.25*cloud*day);
            const fog = rim*haze;
            data[k] = (red*(.92-.6*sea)+5)*diffuseLight+1+107*sheen+city*(1-a)+a*(10+240*sun)+11*fog+230*edge;
            data[k+1] = (green*(1.04-.37*sea)+17+13*sea)*diffuseLight+3+170*sheen+city*.72*(1-a)+a*(22+239*sun)+45*fog+55*halo+260*edge;
            data[k+2] = (blue*(1.1-.23*sea)+24+41*sea)*diffuseLight+11+242*sheen+city*.35*(1-a)+a*(40+241*sun)+110*fog+112*halo+260*edge;
            const luminance=.21*data[k]+.72*data[k+1]+.07*data[k+2];
            data[k]=luminance*.70;data[k+1]=luminance*.73;data[k+2]=luminance*.78;
            data[k+3] = 255;
          }
        }
        c.putImageData(buffer,0,0);
      }
      ctx.drawImage(layer,0,0,w,h);
      return true;
    };
  }
  let render;
  function draw(ctx,width,height,lon,lat,radius,cx,cy,t=0) {
    if (!(radius > 0 && width > 0 && height > 0)) return;
    if (!render) {
      try { render = hardware(); } catch {}
      if (!render) render = software();
    }
    const u = .5+(lon % 360)/360, b = lat*rad;
    if (!render(ctx,width,height,u,b,radius,cx,cy,t)) {
      render = software();
      render(ctx,width,height,u,b,radius,cx,cy,t);
    }
  }
  return { draw, project };
}
