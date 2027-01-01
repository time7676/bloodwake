function buildVessel(THREE,kind=0) {
  const T=THREE,root=new T.Group(),body=new T.Group(),guns=[],engines=[],mounts=[],exhausts=[];
  const aa=[],missiles=[],torpedoes=[],hardpoints={gun:[],aa:[],rail:[]};
  let rail;
  root.add(body);
  const vesper=kind===3,citadel=kind===4,eidolon=kind===5;
  const heavy=kind===1||citadel,carrier=kind===2||eidolon,pi=Math.PI,sides=[-1,1];
  const paint=[0x45536d,0x575967,0x4b627e,0x474e72,0x555665,0x426272][kind];
  const rim=heavy?0x9295a1:0x93a3b8,stripe=heavy?0x666977:0x253047;
  const glass=[0x5fecff,0xffba6e,0x9fcfff,0x93a8ff,0xff9164,0x78fbe1][kind];
  const steel=0x77869d,plate=0x343f57,ink=0x0c111c,dark=0x1e2637,white=0xe4eef4;
  const coral=[0xbd3637,0xe8a346,0xb34234,0xba82c7,0xc84a3c,0x58a99d][kind],silver=0xa6b4c2;
  const warn=0xff635b,lampWhite=0xe0f8ff,lit=[0x178cb5,0xbb5f37,0x406bd2,0x5656e6,0xc1392e,0x149f8a][kind];
  // Local orthographic UVs keep the panel grid locked to rotating armor.
  function armorMap(){
    if(typeof document==='undefined')return null;
    if(buildVessel.armorTexture)return buildVessel.armorTexture;
    let seed=417;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const page=document.createElement('canvas');
    page.width=page.height=1024;
    const c=page.getContext('2d');
    c.fillStyle='#fff';c.fillRect(0,0,1024,1024);
    const line=(a,b,w,h,tone)=>{c.fillStyle=tone;c.fillRect(a,b,w,h);};
    for(let x=0;x<1024;x+=128){
      let y=0;
      while(y<1024){
        const d=Math.min(1024-y,64*(1+Math.floor(rand()*4)));
        const value=232+Math.floor(rand()*24);
        line(x,y,128,d,'rgb('+value+','+value+','+value+')');
        line(x,y,128,3.2,'#342f3c');line(x,y,3,d,'#414451');
        line(x+3,y+3,125,3,'white');line(x+3,y+3,3,d-3,'white');
        if(rand()>.68){
          line(x+4,y+4,6,d-5,'#b7b8bd');
          line(x+10,y+4,22,5,'#787c87');
          line(x+26,y+4,6,11,'#787c87');
          line(x+4,y+d-12,15,8,'#696570');
        }
        if(rand()>.45){
          for(const v of [8,116])for(const h of [9,d-12])line(x+v,y+h,3.5,3.5,'#848484');
        }
        if(rand()>.58) {
          line(x+17,y+12,21,4,'#bababa');
          line(x+17,y+19,9,2,'#999');
          line(x+28,y+19,15,2,'#999');
        }
        if(rand()>.73){
          line(x+78,y+d-35,29,19,'#c3c3c3');line(x+81,y+d-33,23,15,'#fefefe');
          for(let k=0;k<3;k++)line(x+84,y+d-31+4*k,16,2,'#aaa');
        }
        y+=d;
      }
    }
    for(let i=0;i<82;i++){
      const x=Math.floor(rand()*32)*32,y=Math.floor(rand()*64)*16;
      const w=(1+Math.floor(rand()*5))*9;
      line(x,y,w,1.5,'#7d838b');
      line(x+w,y,1.5,11,'#7d838b');
      line(x+w,y+10,10,1.5,'#7d838b');
      line(x+1,y+1.5,w-1,1.5,'#fff');
    }
    for(let i=0;i<42;i++){
      const x=Math.floor(rand()*8)*128,y=Math.floor(rand()*16)*64;
      const w=rand()*34+8;
      c.fillStyle=rand()>.38?'#655e689c':'#9ea2ab88';
      c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w*.22,y+7);c.lineTo(x,y+23);
      c.closePath();c.fill();
      for(let k=0;k<6;k++)line(x+3+k*4,y+rand()*9,1+rand()*2,rand()*27,'#7678888c');
    }
    for(let i=0;i<7500;i++){
      const x=1024*rand(),y=1024*rand();
      line(x,y,rand()*2.3,rand()*2.6,rand()<.5?'#ffffff':'#cccbce');
    }
    const map=new T.CanvasTexture(page);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    map.colorSpace=T.SRGBColorSpace;
    buildVessel.armorTexture=map;
    return map;
  }
  const metal=new T.MeshStandardMaterial({vertexColors:true,map:armorMap(),roughness:.51,metalness:.065,flatShading:true,
    polygonOffset:true,polygonOffsetFactor:.9,polygonOffsetUnits:1});
  // Quantize the light after shadow sampling. The paint and panel seams stay continuous.
  metal.onBeforeCompile=shader=>{
    const varyings='varying vec3 platePos; varying vec2 plateUV;\n';
    // Wreck sections copy raw attributes into float buffers, so normalize packed edges here.
    shader.vertexShader='attribute vec2 edgeUV;\n'+varyings+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplatePos=position; plateUV=edgeUV/255.;');
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 enamel = diffuseColor.rgb;
      vec3 tint = reflectedLight.directDiffuse / max(enamel, vec3(0.001));
      vec3 N = inverseTransformDirection(normal, viewMatrix);
      float deck = N.y;
      float light = dot(tint, vec3(0.30, 0.5, 0.20)) + deck * 0.16;
      float fill = smoothstep(0.086, 0.116, light);
      float lit = smoothstep(0.257, 0.290, light);
      float sun = smoothstep(0.525, 0.566, light);
      vec3 shade = mix(vec3(.042,.061,.126), vec3(.163,.23,.412), fill);
      shade = mix(shade, vec3(.67,.789,.994), lit);
      shade = mix(shade, vec3(1.51,1.385,1.288), sun);
      vec3 inked = enamel * (shade * 0.90 + tint * 0.146);
      float facing = abs(dot(normal,geometryViewDir));
      float edge = 1.0 - smoothstep(0.135, 0.222, facing);
      vec3 sky = mix(vec3(0.29,0.50,0.82), vec3(1.0,0.90,0.76), sun);
      float gloss = max3(totalSpecular);
      float glint = smoothstep(0.046,0.062,gloss) * (1.0 - 0.78 * smoothstep(0.84,0.97,deck));
      float reflectance = 0.14 + 0.86 * sqrt(max3(enamel));
      float bevel = smoothstep(0.35,0.56,deck) * (1.0 - smoothstep(0.81,0.93,deck));
      outgoingLight = inked + totalSpecular * .137
        + reflectance * (sky * (edge * (.18 + lit * .29) + bevel * (.032 + lit * .074))
        + glint * vec3(.25,.30,.34));
      float slope = dot(platePos,vec3(.91,-.42,.64));
      float cut = abs(mod(slope+83.,177.)-88.5);
      float brush = clamp(fwidth(slope),.65,6.);
      float stripe = 1.-smoothstep(10.-brush,10.+brush,cut)
        + .76*(1.-smoothstep(0.,1.7+brush,abs(cut-15.)));
      float burnish = smoothstep(-.25,.73,N.y)*(.12+.88*lit);
      float counterLight = smoothstep(.33,.91,dot(N,normalize(vec3(-.66,.71,.15))));
      float blades = 1.-smoothstep(.09,.38,facing);
      float aft = smoothstep(166.,346.,-platePos.z);
      vec3 caps = vec3(1.,.705,.465)*counterLight*(.069+blades*.76);
      vec3 bounce = vec3(.25,.44,.81)*((1.-lit)*(.027+.31*blades)+aft*.105);
      vec3 polish = vec3(.78,.86,1.)*burnish*(.142*stripe+.019*(1.-smoothstep(6.,80.,cut)));
      vec3 flood = max(tint-vec3(1.,.85,.8),vec3(0.));
      outgoingLight += reflectance*(caps+bounce+polish+min(flood*.20,vec3(.98)));
      // Local coordinates keep cuts in the paint through a camera orbit. Fade under a pixel.
      float stroke = dot(platePos,vec3(.312,.192,.207));
      float resolvable = 1.-smoothstep(.19,.47,fwidth(stroke));
      float hatch = (1.-smoothstep(.033,.155,abs(fract(stroke)-.5)))*resolvable;
      float pooling = smoothstep(43.-brush,43.+brush,cut);
      // A cool, stepped shadow gives the underside the weight of a solid ink fill.
      float shadeBand = (1.-smoothstep(-.08,.02,deck))*(1.-.74*edge);
      outgoingLight = mix(outgoingLight,outgoingLight*vec3(.44,.56,.76),shadeBand);
      outgoingLight *= 1.-pooling*(.257+.42*hatch)-hatch*.23*(1.-sun);
      // Four distances per plate, independent of its tessellation. The diagonal stays unmarked.
      vec2 pixel = max(fwidth(plateUV),vec2(.00001));
      vec2 border = min(plateUV,1.-plateUV)/pixel;
      float dist = min(border.x,border.y);
      float weight = 1.-smoothstep(.105,.32,max(pixel.x,pixel.y));
      float seam = weight*(1.-smoothstep(.23,.93+.48*pooling,dist));
      float foil = (1.-smoothstep(.0,.89,abs(dist-1.16)))*weight;
      float key = smoothstep(.13,.89,dot(N,normalize(vec3(-.74,.59,.37))));
      vec3 catchLight = mix(vec3(.258,.43,.79),vec3(1.,.71,.48),key);
      outgoingLight += catchLight*foil*reflectance*(.147+.28*key+.36*stripe);
      outgoingLight = mix(outgoingLight,vec3(.002,.003,.009),.85*seam);
      #include <opaque_fragment>
    `);
  };
  const lamp=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const strokes=new T.LineBasicMaterial({color:0x070c17,opacity:.74,transparent:true,depthWrite:false});
  const colors=new Map();
  const color=id=>{
    if(!colors.has(id)) colors.set(id,new T.Color(id).toArray());
    return colors.get(id);
  };
  const at=(p,x=0,y=0,z=0)=>{
    const g=new T.Group();
    g.position.set(x,y,z);p.add(g);return g;
  };
  // Slice each sloped armor section into local collision boxes so open space between spars stays clear.
  const fittings=new Map();
  function skinBounds(rings){
    const limits=ring=>{
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
      for(const p of ring){
        x=Math.min(x,p[0]);y=Math.min(y,p[1]);z=Math.min(z,p[2]);
        X=Math.max(X,p[0]);Y=Math.max(Y,p[1]);Z=Math.max(Z,p[2]);
      }
      return [x,y,z,X,Y,Z];
    };
    let a=limits(rings[0]);
    for(let i=1;i<rings.length;i++){
      const b=limits(rings[i]);
      if(Math.max(a[4],b[4])>-32){
        const n=Math.max(1,Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[3]-b[3]),Math.abs(a[4]-b[4])*1.8)/12));
        for(let j=0;j<n;j++){
          const p=a.map((v,k)=>v+(b[k]-v)*(j+(k<3?b[k]<v:b[k]>v))/n);
          const key=Math.floor((p[0]+p[3])/112)+Math.floor((p[2]+p[5])/112)*32+Math.floor(p[4]/25)*1024;
          let chunk=fittings.get(key);
          if(!chunk){chunk={box:new T.Box3(),parts:[]};fittings.set(key,chunk)}
          const box=new T.Box3(new T.Vector3(p[0],p[1],p[2]),new T.Vector3(p[3],p[4],p[5]));
          chunk.box.union(box);chunk.parts.push(box);
        }
      }
      a=b;
    }
  }
  // Bake each rigid assembly into a single shaded mesh and a single emissive mesh.
  function assembly(group) {
    const batches=[{v:[],c:[]},{v:[],c:[]}],edges=[],edgeUV=[];
    function face(col,a,b,c,d) {
      const buf=batches[col===glass||col===warn||col===lit||col===lampWhite?1:0],rgb=color(col);
      buf.v.push(...a,...b,...c);buf.c.push(...rgb,...rgb,...rgb);
      if(d){buf.v.push(...a,...c,...d);buf.c.push(...rgb,...rgb,...rgb);}
      if(buf===batches[0]){
        if(d)edgeUV.push(0,0,255,0,255,255,0,0,255,255,0,255);
        else edgeUV.push(128,128,128,128,128,128);
      }
    }
    let detailing=false;
    function ornament(draw){
      detailing=true;draw();detailing=false;
    }
    function loft(col,rings,outline=true,bands) {
      if(group===body&&!detailing)skinBounds(rings);
      const a=rings[0],b=rings[rings.length-1];
      if(outline&&col!==glass&&group.scale.x>.45&&group.parent.scale.x>.45){
        for(let i=0;i<a.length;i++){
          const next=(i+1)%a.length;
          edges.push(...a[i],...a[next],...b[i],...b[next]);
          if(a.length<=8)for(let j=1;j<rings.length;j++)edges.push(...rings[j-1][i],...rings[j][i]);
        }
      }
      for(let i=1;i<a.length-1;i++){
        face(col,a[0],a[i],a[i+1]);face(col,b[0],b[i+1],b[i]);
      }
      for(let j=1;j<rings.length;j++){
        const u=rings[j-1],v=rings[j];
        for(let i=0;i<u.length;i++){
          const k=(i+1)%u.length;
          const marks=bands?.[j];
          if(!marks||i>2&&i<7){face(col,u[i],v[i],v[k],u[k]);continue}
          const cut=(n,z)=>{
            const a=u[n],b=v[n],dir=p=>p[2]+.28*(Math.abs(p[0])-60);
            const f=(z-dir(a))/(dir(b)-dir(a));
            return a.map((p,l)=>p+f*(b[l]-p));
          };
          let a=u[i],b=u[k],t=0;
          for(const z of marks){
            const A=cut(i,z),B=cut(k,z);
            face(t++%2?coral:col,a,A,B,b);a=A;b=B;
          }
          face(col,a,v[i],v[k],b);
        }
      }
    }
    function hull(col,stations) {
      loft(col,stations.map(([z,w,h,b,x=0,s=4])=>{
        const q=Math.min(s,w*.8,(h-b)*.42), l=x-w, r=x+w;
        return [[l+q,h,z],[r-q,h,z],[r,h-q,z],[r,b+q,z],[r-q,b,z],[l+q,b,z],[l,b+q,z],[l,h-q,z]];
      }));
    }
    function box(col,x,y,z,w,h,d) {
      const a=x-w/2,b=x+w/2,t=y+h/2,s=y-h/2;
      loft(col,[z-d/2,z+d/2].map(k=>[[a,t,k],[b,t,k],[b,s,k],[a,s,k]]),w*h*d>120);
    }
    function block(col,x,y,z,w,h,d,bevel=3,ratio=1) {
      loft(col,[0,1].map(t=>{
        const hw=w/2*(t?ratio:1),hd=d/2*(t?ratio:1),q=Math.min(hw*.8,hd*.8,bevel),v=y+t*h;
        return [[x-hw+q,v,z-hd],[x+hw-q,v,z-hd],[x+hw,v,z-hd+q],[x+hw,v,z+hd-q],
                [x+hw-q,v,z+hd],[x-hw+q,v,z+hd],[x-hw,v,z+hd-q],[x-hw,v,z-hd+q]];
      }),w*h*d>55);
    }
    function tube(col,x,y,z,r,len,up=false,r2=r,n=12){
      loft(col,[0,1].map(k=>Array.from({length:n},(_,i)=>{
        const a=2*pi*i/n,dx=(k?r2:r)*Math.sin(a),v=(k?r2:r)*Math.cos(a);
        return up?[x+dx,y+len*k,z-v]:[x+dx,y+v,z+len*k];
      })),r>3.4);
    }
    function strut(col,a,b,r){
      const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize();
      const u=new T.Vector3(0,Math.abs(dir.y)>.9?0:1,Math.abs(dir.y)>.9?1:0).cross(dir).normalize().multiplyScalar(r);
      const v=dir.clone().cross(u);
      loft(col,[a,b].map(p=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[
         p[0]+u.x*i+v.x*j,p[1]+u.y*i+v.y*j,p[2]+u.z*i+v.z*j
      ])),false);
    }
    function finish(){
      batches.forEach(({v,c},i)=>{
        if(!v.length)return;
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
        if(!i){
          geo.setAttribute('edgeUV',new T.Uint8BufferAttribute(edgeUV,2));
          geo.computeVertexNormals();
          const norms=geo.attributes.normal.array,uv=new Float32Array(v.length/3*2);
          for(let n=0,j=0;n<v.length;n+=3){
            const a=Math.abs(norms[n]),b=Math.abs(norms[n+1]),d=Math.abs(norms[n+2]);
            uv[j++]=v[n+(a>b&&a>d?2:0)]/113+.019;
            uv[j++]=v[n+(b>a&&b>d?2:1)]/113+.041;
          }
          geo.setAttribute('uv',new T.BufferAttribute(uv,2));
        }
        const obj=new T.Mesh(geo,i?lamp:metal);
        obj.castShadow=obj.receiveShadow=!i;
        group.add(obj);
      });
      if(edges.length){
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(edges,3));
        group.add(new T.LineSegments(geo,strokes));
      }
    }
    return {box,block,hull,tube,strut,loft,finish,ornament,face};
  }
  const {box,hull,block,tube,strut,loft,finish,ornament,face}=assembly(body);
  const engineX=[73,65,84,83,67,79][kind],engineY=carrier?9:heavy?-5:-9,engineZ=[-301,-315,-263,-278,-309,-253][kind];
  const railZ=[30,131,153,172,128,84][kind],railY=heavy?95:carrier?64:62;
  const auxiliary=[];
  // Each station gives longitudinal position, lateral center, half-span, altitude and half-depth.
  function blade(c,s,rows,draw=true,bands){
    const rings=rows.map(([z,x,w,y,h])=>{
      const m=x*s;
      return [[m-w*.31,y+h,z],[m+w*.31,y+h,z],[m+w*.83,y+h*.48,z],
        [m+w,y+.06*h,z],[m+w*.93,y-.36*h,z],[m+w*.48,y-h,z],
        [m-w*.48,y-h,z],[m-w*.93,y-.36*h,z],[m-w,y+.06*h,z],[m-w*.83,y+h*.48,z]];
    });
    loft(c,rings,draw,bands);
  }
  function line(c,s,r,p){
    for(let j=1;j<p.length;j++){
      const [a,b,d]=p[j-1],[e,f,g]=p[j];
      strut(c,[s*a,b,d],[s*e,f,g],r);
    }
  }
  function silhouette(s,rows,clad=paint,style=0){
    const offset=([z,x,w,y,h],d,e,l,k)=>[z,x+w*d,w*e,y+h*l,h*k];
    blade(ink,s,rows);
    blade(plate,s,rows.map(a=>offset(a,0,.99,-.38,.72)));
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],len=b[0]-a[0];
      const mid=t=>a.map((v,i)=>v+t*(b[i]-v));
      const panel=[mid(.4/len),mid(.95)].map(p=>offset(p,0,1.014,.37,.78));
      if(len>28)panel.splice(1,0,offset(mid(.16),0,1.052,.38,.85));
      blade(j%4===1?plate:clad,s,panel);
      if(Math.max(a[2],b[2])<8)continue;
      const ridge=[mid(.02),mid(.73),mid(.92)].map((p,i)=>offset(p,style*.21,i===2?.13:.35,1,.25));
      blade(j%3?clad:steel,s,ridge);
      for(const side of sides){
        const flip=side*s;
        const edge=(t,d=1,h=.08)=>{
          const [z,x,w,y,k]=mid(t);
          return [x+flip*w*d,y+k*h,z];
        };
        line(j%2?rim:steel,s,.91,[edge(.03,.84,.75),edge(.79,.84,.75),edge(.92,.64,.95)]);
        line(dark,s,1.5,[edge(.07,1.01,-.1),edge(.92,1.01,-.1)]);
        line(lit,s,1.02,[edge(.08,1.03,-.1),edge(.86,1.03,-.1)]);
        const n=Math.min(20,Math.floor(len/6));
        for(let k=0;k<n;k++){
          if(k%6===5)continue;
          const t=.12+.7*k/n;
          line(k%5===1?lampWhite:glass,s,.82,[edge(t,1.047,-.085),edge(t+.53/n,1.047,-.085)]);
        }
        if(len>40){
          line(j%3===2?coral:dark,s,1.51,[edge(.05,.48,1.07),edge(.42,.48,1.07),edge(.56,.26,1.18)]);
          for(let k=0;k<4;k++){
            const t=.18+.056*k;
            line(k===0?rim:ink,s,1.05,[edge(t,.55,1.03),edge(t+.065,.79,.79)]);
          }
          line(steel,s,1.6,[edge(.11,.93,-.5),edge(.83,.93,-.5)]);
        }
      }
    }
  }
  function fin(s,start,end,w=5,c=paint){
    const [x,y,z]=start,[a,b,d]=end,up=b>y?1:-1;
    const sheet=(k,h)=>[x+(a-x)*k,y+(b-y)*k,z+(d-z)*k+h];
    const pts=[[0,-36],[.84,-10],[1,0],[1,15],[.17,50],[0,54]];
    const strips=pts.map(([k,h])=>{
      const [u,v,l]=sheet(k,h),r=w*(1-.75*k);
      return [u*s,v,l,r];
    });
    // Lofts run from the port to starboard faces of a canted stabilizer.
    const prism=(col,base,j=1)=>{
      loft(col,sides.map(t=>base.map(([u,v,l,r])=>[u+t*r*j,v,l])).map(k=>up<0?k:k.reverse()));
    };
    const point=(k,h)=>[s*(x+(a-x)*k),y+(b-y)*k,z+(d-z)*k+h,w*(1-.75*k)];
    prism(c,strips);
    prism(steel,[point(.02,-31),point(.61,-15),point(.79,-5),point(.19,8)],1.18);
    line(silver,s,.88,[[x,y,z-36],[x+.84*(a-x),y+.84*(b-y),z+.84*(d-z)-10],[a,b,d]]);
    prism(coral,[point(.73,-11),point(.84,-10),point(.84,21),point(.73,26)],1.12);
    prism(silver,[point(.68,-13),point(.715,-12),point(.715,26),point(.68,28)],1.12);
    for(const t of sides){
      const tip=(k,h)=>{const [u,v,l,r]=point(k,h);return [u+t*(r+.3),v,l]};
      strut(ink,tip(.12,-17),tip(.61,-3),2.7);
      strut(glass,tip(.26,-12),tip(.58,-3),1.1);
    }
    line(silver,s,1.49,[[x+(a-x)*.17,y+(b-y)*.17,z+(d-z)*.17+50],[a,b,d+15]]);
    if(up>0&&x>60){
      // Hull numerals sit on the outboard face of the swept fin, above the optics.
      const xy=(u,v)=>{
        const [X,Y,Z,r]=point(.30+v*.30,17-s*(u-.5)*20);
        return [X+s*(r+.5),Y,Z];
      };
      const dash=(u,v,dx,dy)=>face(lampWhite,xy(u,v),xy(u+dx,v),xy(u+dx,v+dy),xy(u,v+dy));
      const digits=['','01346','01236','1256','02356','023456'][kind];
      const bars=[[0,.84,1,.16],[.8,.52,.2,.32],[.8,.16,.2,.32],[0,0,1,.16],[0,.16,.2,.32],[0,.52,.2,.32],[0,.42,1,.16]];
      if(!kind)dash(.4,0,.22,1);
      else for(const i of digits)dash(...bars[i]);
    }
    box(warn,s*a,b,d+6,2.6,2,6);
  }
  function turbine(s,x,y,z,r){
    const X=x*s;
    for(const [c,h,l,d,t] of [[ink,r,36,0,r*1.08],[steel,r,5,0,r],[plate,r*.9,4,-1,r*.95],[glass,r*.75,3,-1.6,r*.82],[lampWhite,r*.5,2,-2,r*.61],[lit,r*1.01,2,6,r*1.02]]){
      tube(c,X,y,z+d,h,l,false,t);
    }
    auxiliary.push([X,y,z-2,r]);
  }
  function nacelle(s,x,y,z,r=23){
    const w=r/23;
    const rows=[[-1,1,0],[31,1.26,1],[77,1.21,2],[130,.84,5],[163,.35,10]].map(([u,d,h])=>[z+u*w,x,d*r,y+h*w,d*r]);
    silhouette(s,rows,paint,1);
    for(const edge of sides){
      const k=x+edge*r*.64;
      blade(steel,s,[[z+7*w,k,3*w,y+15*w,5*w],[z+25*w,k,6*w,y+23*w,7*w],[z+71*w,k,5*w,y+21*w,6*w],[z+115*w,k,1*w,y+17*w,2*w]]);
      line(glass,s,1.25*w,[[k,y+27*w,z+24*w],[k,y+27*w,z+65*w],[k,y+22*w,z+85*w]]);
    }
    for(let j=0;j<5;j++)box(j===0?silver:dark,x*s,y+35*w,z+29*w+j*7*w,13*w,1.8*w,3.5*w);
  }
  silhouette(1,[[-310,0,23,0,21],[-250,0,39,2,35],[-166,0,52,2,42],[-90,0,58,0,43],[-22,0,53,0,37],[44,0,37,1,26],[65,0,18,4,15]],paint);
  for(const s of sides){
    nacelle(s,engineX,engineY,engineZ+13);
    blade(dark,s,[[-271,29,13,-7,9],[-184,45,34,-8,18],[-104,44,37,-4,27],[5,32,17,2,16]]);
    blade(steel,s,[[-249,40,5,7,7],[-161,45,24,9,22],[-118,43,16,14,15],[-58,31,9,12,12]]);
    fin(s,[35,-24,-159],[66,-122,-254],6,plate);
    blade(plate,s,[[-187,16,10,-26,11],[-129,18,17,-37,18],[-65,15,18,-33,25],[19,11,8,-26,12],[53,7,3,-11,5]]);
    line(lit,s,1.5,[[23,-53,-121],[19,-58,-65],[16,-51,-26]]);
  }
  // Wide glinting canopy sockets and backswept antennae, recessed in the fuselage.
  blade(dark,1,[[-218,0,7,29,6],[-169,0,19,49,20],[-103,0,32,50,25],[-57,0,26,51,18],[8,0,8,28,7]]);
  blade(steel,1,[[-220,0,4,29,6],[-158,0,14,63,16],[-110,0,18,64,15],[-71,0,11,64,9],[-15,0,2,43,2]]);
  for(const s of sides){
    blade(plate,s,[[-178,14,3,47,6],[-143,20,10,58,13],[-94,25,13,56,16],[-57,17,10,55,13],[-23,7,2,44,4]]);
    blade(ink,s,[[-164,21,4,56,5],[-98,29,13,57,11],[-53,17,10,54,10],[-28,8,3,48,5]]);
    blade(lit,s,[[-161,22,4,56,3],[-98,30,13,57,7],[-53,18,10,54,6],[-28,9,3,48,3]],false);
    blade(glass,s,[[-144,27,4,57,2],[-98,34,10,58,3],[-53,21,9,55,3],[-28,9,3,48,1]],false);
    blade(paint,s,[[-196,11,4,50,4],[-118,23,16,68,10],[-92,24,16,67,9],[-49,14,11,62,7],[-22,7,4,54,4]]);
    line(silver,s,1.3,[[13,62,-167],[23,78,-119],[25,76,-92],[15,69,-49],[9,59,-23]]);
    line(coral,s,2.1,[[16,70,-148],[17,77,-121],[18,76,-98]]);
    for(let j=0;j<6;j++){
      const u=42-2.5*j,z=-95+j*9;
      line(ink,s,1.12,[[u-2,46-j*.65,z-2],[u+2,64-j*.65,z+2]]);
    }
    if(!vesper&&!carrier)fin(s,[21,45,-124],[39,105,-226],4,plate);
  }
  // The split crest follows the bridge bevel. Each half is one paint pass in the hull mesh.
  for(const s of sides){
    const point=(u,v)=>[s*(u+.92),80.5-.105*v,-110+v];
    const stripe=(c,x,z,b,d,r)=>{
      const p=[point(x,z),point(b,d),point(b,d+r),point(x,z+r)];
      face(c,...(s>0?p.reverse():p));
    };
    stripe(white,0,21,10,6,5.2);
    stripe(coral,0,12,8,1,5.8);
    stripe(glass,0,6,4,.4,1.45);
  }
  function sword(s,rows){
    silhouette(s,rows,paint,1);
    const points=(f,h,w=0)=>rows.map(([z,x,d,y,k])=>[x+f*d,y+h*k+w,z]);
    line(glass,s,1.46,points(-.96,.36));
    line(dark,s,2.35,points(.02,1.18));
    line(lit,s,1.35,points(.02,1.21,1));
    line(silver,s,1.35,points(.82,-.7));
    const last=rows.slice(-3);
    blade(steel,s,last.map(([z,x,w,y,h])=>[z,x+.48*w,.48*w,y+.47*h,.55*h]));
    blade(coral,s,last.map(([z,x,w,y,h])=>[z,x+.56*w,.24*w,y+.8*h,.34*h]));
    line(silver,s,1.3,last.map(([z,x,w,y,h])=>[x-.64*w,y+.92*h,z]));
    line(glass,s,1.3,last.map(([z,x,w,y,h])=>[x+.92*w,y+.4*h,z]));
  }
  function sweep(s,x,y,z,tip,depth=115){
    const [X,Y,Z]=tip;
    const form=[[Z,X,2,Y,2],[Z+depth*.29,X*.91,12,Y,6],[z+depth*.25,x+25,39,y,13],[z+depth*.75,x,38,y,11],[z+depth,x-8,16,y,7]];
    blade(dark,s,form);
    blade(paint,s,form.map(([v,u,w,h,r])=>[v,u,.95*w,h+r*.5,r*.88]));
    const stroke=(d,l=1)=>form.map(([v,u,w,h,r])=>[u+w*d,h+r*l,v]);
    line(silver,s,1.4,stroke(.85,.9));
    line(coral,s,3.8,stroke(.55,1.09));
    line(glass,s,1.26,stroke(1,.5));
    line(steel,s,1.7,stroke(-.72,.94));
    for(let i=0;i<3;i++){
      const f=.23+i*.043;
      const edge=(d,h)=>[1,2].map(a=>stroke(d,h)[a]).reduce((p,q)=>p.map((k,j)=>k+f*(q[j]-k)));
      line(i===0?silver:coral,s,1.05,[edge(.72,.99),edge(-.5,1.19)]);
    }
  }
  if(kind===0)for(const s of sides){
    sword(s,[[-184,61,21,-1,13],[-92,66,36,2,24],[8,72,38,2,25],[87,79,32,-1,24],[156,81,32,-3,22],[219,78,31,-5,21],[282,74,29,-6,19],[354,70,26,-7,16],[391,68,19,-8,13],[414,67,9,-7,8],[418,67,6,-7,5]]);
    // Each blade carries an inset recoil track flanked by staggered armour shoes.
    blade(dark,s,[[179,78,14,16,2],[246,75,16,15,3],[333,71,14,12,3],[397,67,9,7,3]]);
    blade(ink,s,[[230,75,8,19,1],[290,73,9,16,2],[372,69,7,12,2],[405,67,5,6,2]]);
    for(const rail of [-1,1]){
      const x=rail*12;
      blade(paint,s,[[172,78+x,4,17,2],[230,76+x,8,17,5],[310,73+x,7,14,5],[376,69+x,6,10,4],[402,67+x*.7,3,4,2]]);
      line(rim,s,1.25,[[77+x,22,231],[73+x,19,310],[69+x,14,375],[67+x*.7,7,401]]);
    }
    for(let j=0;j<9;j++){
      const z=279+j*11,x=74-j*.57,y=17-j*.51;
      line(j===6?lit:steel,s,1.2,[[x-6,y,z],[x+4,y,z+2]]);
    }
    line(glass,s,.97,[[61,10,380],[61,6,400],[63,1,411]]);
    line(ink,s,2,[[53,1,223],[47,-2,324],[48,-3,375]]);
    sweep(s,81,-2,-111,[164,14,-297],132);
    fin(s,[87,9,-156],[127,112,-286],6);
    fin(s,[71,-11,70],[110,-99,-33],4);
    blade(steel,s,[[86,104,4,-2,9],[145,108,12,-4,14],[204,102,9,-4,12],[271,89,1,-7,2]]);
    line(coral,s,2,[[107,9,130],[108,11,144],[104,9,202],[89,-5,270]]);
  }
  function clutch(s,x,y,z,r){
    const X=s*x;
    for(let j=0;j<9;j++){
      const w=(1-j*.045)*r;
      tube(j%3===1?lit:j%2?steel:dark,X,y,z+j*4.8,w,4.8,false,w-1,16);
      if(j%3===1)tube(glass,X,y,z+j*4.8+1,w,.9,false,w,16);
    }
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      const at=(k,h)=>[X+Math.cos(a)*k*r,y+Math.sin(a)*k*r,z+h];
      strut(plate,at(1,0),at(.62,41),1.9);
    }
  }
  if(kind===1){
    silhouette(1,[[-96,0,43,-14,31],[51,0,57,-7,42],[145,0,56,0,47],[202,0,33,2,39],[243,0,19,14,22]],plate);
    for(const s of sides){
      silhouette(s,[[-262,70,24,2,19],[-180,78,43,4,35],[-90,88,46,0,34],[75,90,40,-7,36],[125,88,40,0,32],[179,84,27,0,22]]);
      sweep(s,88,-14,-185,[167,-4,-253],199);
      fin(s,[102,15,-171],[161,72,-230],7);
      fin(s,[78,-22,13],[115,-97,-145],7,plate);
      silhouette(s,[[-78,69,22,-33,15],[58,70,35,-42,26],[184,74,32,-30,31],[269,62,25,-6,23],[321,48,10,9,11]],steel);
      clutch(s,82,0,157,34);
      blade(paint,s,[[177,89,15,2,16],[213,77,32,9,28],[277,65,29,16,21],[296,60,17,23,12]]);
      blade(dark,s,[[173,112,7,-23,6],[209,109,16,-27,20],[282,89,11,-27,15],[316,76,3,-25,4]]);
      blade(coral,s,[[169,97,3,11,9],[220,93,16,21,13],[269,80,13,25,10],[293,71,2,27,5]]);
      line(silver,s,2,[[118,11,134],[113,2,188],[96,19,223],[79,28,292]]);
      line(glass,s,2,[[119,-19,190],[115,-20,211],[88,-17,291],[76,-21,315]]);
      for(let j=0;j<3;j++){
        const x=s*(59+(j-1)*10);
        tube(ink,x,22,286,6,16);tube(glass,x,22,302,3,1);
      }
      turbine(s,133,-13,-242,13);
      nacelle(s,133,-13,-228,15);
      blade(paint,s,[[-157,47,18,8,13],[-72,48,28,12,20],[4,49,27,7,30],[74,48,32,0,28],[141,71,12,4,17]]);
    }
  }
  function fighter(s,x,y,z,scale){
    const wing=(c,row)=>blade(c,s,row.map(([v,w,k,h])=>[z+v*scale,x,w*scale,y+k*scale,h*scale]));
    wing(silver,[[-9,9,2,1],[-5,11,2,1],[6,2,2,.7]]);
    wing(white,[[-14,.6,2,.6],[-8,4,3,2.5],[4,3,3,2],[15,.6,2,.5]]);
    wing(ink,[[-2,1,5,1],[3,2,5,2],[10,.5,3,.7]]);
    for(const j of sides){
      line(paint,s,1.2*scale,[[x+j*3*scale,y+3*scale,z-4*scale],[x+j*5*scale,y+8*scale,z-12*scale]]);
      box(glass,(x+j*2*scale)*s,y+2*scale,z-9*scale,2*scale,1.2*scale,1);
    }
  }
  function chute(s,x,y,z,end){
    const len=end-z;
    blade(plate,s,[[z-12,x,6,y-14,5],[z+8,x,25,y-12,10],[end-16,x,24,y-11,12],[end+7,x,13,y-11,4]]);
    hull(ink,[[z,13,y,y-5,s*x],[z+11,18,y,y-5,s*x],[end,18,y,y-5,s*x]]);
    for(let i=0;i<12;i++)box(i%4?rim:lampWhite,x*s,y+.4,z+12+i*(len-21)/12,1.15,1,(len-28)/20);
    for(const j of sides){
      const r=x+17*j;
      blade(steel,s,[[z-5,r,1,y-2,2],[z+22,r,4,y-2,6],[end-14,r,4,y-2,6],[end+15,r,1,y+4,1]]);
      line(glass,s,1.1,[[r,y+4,z+24],[r,y+4,end-14],[r,y+5,end+15]]);
      for(let i=0;i<15;i++)box(i%5?glass:lampWhite,(r-j*4.5)*s,y+.45,z+10+i*len/16,1,1,4);
      for(let i=0;i<3;i++)line(white,s,.85,[[x+j*11,y+.6,end-38+i*9],[x,y+.6,end-31+i*9]]);
    }
    for(let i=0;i<(eidolon?5:3);i++)fighter(s,x,y+.2,z+30+i*32,.86);
  }
  if(kind===2){
    sword(1,[[12,0,45,2,31],[74,0,56,6,32],[153,0,44,7,24],[229,0,31,-3,17],[278,0,18,-8,13],[401,0,1,-27,1]]);
    for(const s of sides){
      blade(steel,s,[[-211,57,15,-2,11],[-118,65,47,-6,25],[50,62,59,-9,22],[164,43,8,-9,11]]);
      silhouette(s,[[-238,88,15,2,18],[-177,93,29,2,25],[-55,101,34,0,27],[81,105,31,0,21],[146,104,22,-12,17],[216,98,2,-1,3]]);
      sweep(s,94,-12,-66,[184,-3,-205],185);
      fin(s,[119,4,-78],[172,96,-192],6);
      fin(s,[97,-21,-57],[124,-64,-166],4);
      chute(s,100,27,-178,126);
      blade(paint,s,[[-240,116,3,2,6],[-167,135,17,4,14],[-76,142,24,4,20],[42,132,17,3,17],[122,120,9,3,12],[186,105,2,2,3]]);
      line(glass,s,1.5,[[162,11,-104],[166,12,-76],[147,12,41],[127,9,115]]);
      turbine(s,136,0,-179,13);
    }
  }
  if(vesper){
    sword(1,[[-26,0,38,-6,34],[69,0,46,-6,30],[159,0,31,1,33],[210,0,23,3,19],[249,0,14,-1,10],[413,0,1,-34,1]]);
    for(const s of sides){
      sweep(s,48,-8,-52,[183,7,-295],185);
      silhouette(s,[[-250,81,16,-7,18],[-129,79,28,2,29],[11,68,33,3,28],[93,61,21,4,23],[186,41,8,-1,9],[238,29,1,-3,1]]);
      fin(s,[79,10,-117],[156,97,-274],4,steel);
      fin(s,[69,-23,-72],[127,-66,-219],5);
      fin(s,[12,45,-126],[18,134,-260],4,plate);
      blade(steel,s,[[-161,74,6,3,8],[-95,104,17,6,17],[-42,119,17,5,19],[19,103,16,3,10],[92,65,2,4,2]]);
      blade(dark,s,[[-244,103,3,-14,5],[-183,129,14,-9,16],[-39,118,18,-7,21],[27,105,2,0,2]]);
      line(glass,s,1.5,[[133,1,-213],[144,-5,-182],[137,2,-39],[107,2,26]]);
      for(let i=0;i<3;i++)line(silver,s,1.7,[[96+i*3,16,-99-i*12],[132+i*4,9,-173-i*13]]);
      turbine(s,127,-8,-189,14);
    }
  }
  if(citadel){
    silhouette(1,[[-226,0,38,-12,28],[-78,0,55,-17,44],[73,0,58,-11,46],[156,0,54,-7,40],[209,0,23,-9,15]]);
    for(const s of sides){
      silhouette(s,[[-258,64,26,-5,23],[-144,76,40,-8,32],[73,82,49,-5,35],[191,74,39,0,27],[258,63,18,9,17]]);
      silhouette(s,[[-265,89,15,-18,17],[-173,112,36,-19,34],[-22,126,34,-19,35],[96,123,35,-19,29],[173,102,26,-15,23],[249,71,3,4,4]],plate);
      for(let i=0;i<5;i++){
        const z=-182+i*64,x=129-4*Math.abs(i-2);
        blade(steel,s,[[z-18,x,11,-13,22],[z+14,x+12,27,-3,37],[z+39,x+9,25,6,32],[z+68,x-4,8,13,22]]);
        blade(paint,s,[[z-27,x+11,5,-25,22],[z+12,x+25,20,-6,32],[z+36,x+20,18,-2,30],[z+53,x+6,6,13,21]]);
        line(coral,s,3,[[x+38,-22,z+4],[x+47,-3,z+12],[x+35,16,z+40]]);
        for(let j=0;j<3;j++)line(j===1?glass:silver,s,1.1,[[x+44-j*2,-15+j*6,z+16],[x+38-j*2,-11+j*6,z+32]]);
      }
      fin(s,[101,6,-164],[158,104,-272],8,steel);
      fin(s,[98,-20,-140],[158,-109,-252],8);
      blade(dark,s,[[-273,119,9,-1,9],[-216,108,36,-5,33],[-97,119,23,-2,21]]);
      turbine(s,119,-2,-258,19);
      for(const j of sides){
        const y=j*39;
        blade(plate,s,[[108,89,11,0,8],[168,84,34,y*.44,34],[246,77,32,y,29],[319,65,17,1.2*y,17]]);
        blade(paint,s,[[138,98,7,y*.36,14],[225,92,32,y*.91,28],[281,83,29,y,27],[332,68,8,y,11]]);
        line(silver,s,2.5,[[121,y*.89,226],[111,y,281],[72,y,332]]);
        line(coral,s,3.6,[[109,1.24*y,213],[102,1.51*y,274],[81,y*1.32,319]]);
        line(glass,s,1.9,[[62,y,206],[51,y,247],[51,1.15*y,292],[60,y,324]]);
      }
      blade(steel,s,[[176,101,17,2,11],[207,109,17,0,22],[274,108,15,-2,18],[306,93,7,-1,12]]);
      line(glass,s,2,[[122,1,214],[123,0,273],[101,-2,304]]);
    }
    clutch(1,0,-5,164,34);
    tube(ink,0,-5,195,24,20);
    tube(glass,0,-5,215,21,2);tube(ink,0,-5,217,16,1);tube(lit,0,-5,218,12,2);
  }
  if(eidolon){
    sword(1,[[-42,0,40,4,27],[50,0,54,8,31],[114,0,41,8,24],[218,0,29,-5,19],[280,0,19,-9,15],[399,0,3,-26,3]]);
    for(const s of sides){
      silhouette(s,[[-282,44,12,-3,8],[-221,93,22,-5,17],[-123,142,23,-5,26],[-28,159,21,-6,23],[85,151,24,-4,23],[165,128,22,-1,21],[240,70,22,-5,18],[296,15,5,-8,8]],paint,1);
      blade(steel,s,[[-217,73,11,-6,9],[-122,93,47,-9,19],[-57,109,55,-9,24],[-9,101,58,-1,27],[48,100,47,-6,22],[155,71,8,-12,7]]);
      blade(plate,s,[[132,100,14,-14,11],[194,80,49,-18,17],[231,75,31,-13,13],[258,45,6,-12,7]]);
      chute(s,92,23,-160,177);
      fin(s,[130,5,-55],[174,83,-148],5);
      fin(s,[127,-23,66],[178,-71,-16],5);
      turbine(s,141,0,-144,18);
      blade(dark,s,[[-124,133,8,13,13],[-74,131,15,27,22],[-28,131,17,27,24],[24,127,10,16,13],[78,123,3,8,6]]);
      line(glass,s,2,[[144,31,-88],[147,34,-64],[149,33,-29],[135,19,19]]);
    }
  }
  const wingPivots=[];
  function wing(s){
    const pivot=at(body,s*99,-13,42),edge=assembly(pivot);
    pivot.name='Swing foil '+(s>0?'starboard':'port');
    const moving={pivot,s,boxes:[],inverse:new T.Matrix4(),ray:new T.Ray()};
    wingPivots.push(moving);
    const sheet=(c,p)=>edge.hull(c,p.map(([z,x,w,y,h])=>[z,w,y+h,y-h,s*x,Math.min(w*.7,h*.83)]));
    const path=(c,r,p)=>{
      for(let j=1;j<p.length;j++){
        const [x,y,z]=p[j-1],[u,v,w]=p[j];
        edge.strut(c,[x*s,y,z],[u*s,v,w],r);
      }
    };
    const red=0xa92338;
    sheet(dark,[[-114,108,1,-10,1],[-76,84,17,-10,4],[-40,49,36,-7,6],[5,19,31,0,11],[29,8,12,0,8]]);
    sheet(red,[[-122,117,1,-7,1],[-89,103,8,-6,3],[-70,87,17,-6,3],[-39,54,34,-4,6],[7,22,30,1,9],[33,8,17,0,6]]);
    sheet(rim,[[-92,92,1,-2,1],[-59,73,11,-1,2],[-27,39,19,2,3],[-14,24,20,5,4],[8,14,12,6,4]]);
    sheet(steel,[[-69,71,1,-2,1],[-36,41,15,2,3],[-21,24,18,5,3],[7,13,10,7,4]]);
    sheet(plate,[[-85,90,1,-5,1],[-56,71,12,-3,3],[-27,30,19,5,3],[-20,16,12,7,4]]);
    sheet(red,[[-97,118,2,-4,2],[-74,102,7,-3,3],[-32,75,8,-1,4],[-21,56,7,2,4]]);
    sheet(coral,[[-88,108,2,-2,1],[-53,89,3,1,2],[-17,66,5,3,2],[15,29,12,5,7],[31,17,7,3,3]]);
    path(ink,1.5,[[101,-3,-78],[68,1,-29],[30,10,8],[18,10,22]]);
    path(silver,1,[[113,-3,-92],[84,3,-47],[69,5,-26]]);
    path(glass,1,[[92,2,-62],[71,5,-33]]);
    for(let i=0;i<4;i++)path(i?ink:white,1,[[57+i*4,5-i*.45,-18-i*4],[43+i*4,5-i*.45,-21-i*4]]);
    sheet(silver,[[1,4,7,8,2],[19,6,13,10,4],[35,4,7,6,4]]);
    edge.tube(dark,0,-8,0,16,18,true,14,14);
    edge.tube(lit,0,10,0,12,2,true,11,14);
    edge.tube(silver,0,12,0,10,3,true,8,14);
    edge.finish();
    for(const [x,y,z,h,w,d] of [[17,-2,3,17,37,34],[58,-6,-49,13,36,22],[93,-8,-83,12,28,27],[114,-7,-114,6,9,9]]){
      moving.boxes.push(new T.Box3(new T.Vector3(x*s-w,y-h,z-d),new T.Vector3(x*s+w,y+h,z+d)));
    }
  }
  function deploy(t){
    const d=t<0?1:Math.min(1,(t+.25)/2.2),u=d*d*(3-2*d);
    for(const {pivot,s,inverse} of wingPivots){
      pivot.rotation.set(0,s*(.83-.83*u),s*(.035-.105*u+.19*Math.sin(pi*u)),'YXZ');
      pivot.updateMatrix();inverse.copy(pivot.matrix).invert();
    }
  }
  if(kind===0){
    for(const s of sides){
      wing(s);
      blade(steel,s,[[6,97,9,1,8],[34,101,18,-3,14],[61,99,16,-2,12],[94,96,5,2,4]]);
      line(coral,s,2.5,[[105,9,29],[111,9,48],[103,8,72]]);
      blade(silver,s,[[156,92,2,12,2],[221,83,15,9,7],[279,79,17,5,9],[353,74,8,-3,4],[390,73,1,-7,1]]);
      blade(steel,s,[[207,83,7,13,3],[274,78,7,9,4],[352,73,4,-1,2],[393,72,1,-7,1]]);
      line(ink,s,1,[[97,9,211],[91,6,273],[77,-2,358]]);
      line(coral,s,2,[[88,16,212],[82,14,267],[76,2,331]]);
      for(let j=0;j<6;j++){
        const z=255+j*6,x=88-j*.46;
        line(j===3?lit:ink,s,1.12,[[x,13-j*.22,z],[x+7,8-j*.2,z+4]]);
      }
      line(silver,s,.82,[[86,14.4,266],[80,11,281],[78,7,302]]);
    }
    // Recessed, chamfered identification plates along each forward spar.
    ornament(()=>{
      for(const side of sides){
        blade(dark,side,[[284,75,15,15,2],[299,73,21,16.5,4],[339,70,19,15,3],[353,69,12,11,2]],false);
        blade(steel,side,[[291,74,14,18,2],[301,73,20,18,4],[334,70,17,16,4],[353,69,11,12,2]],true);
        for(const [z,w,c] of [[301,5,white],[310,14,coral],[328,3,ink]]){
          const row=d=>[d,73-(d-301)*.087,19.5-(d-301)*.1,18.5-(d-301)*.058,4.13];
          blade(c,side,[row(z),row(z+w)],false);
        }
      }
    });
    deploy(-1);
  }
  if(kind===1||citadel)for(const s of sides){
    const y=citadel?46:22;
    const caution=[292,301,312,320];
    blade(steel,s,[[199,79,15,y+12,6],[239,73,25,y+19,16],[281,66,24,y+20,13],[329,54,22,y+19,10],[387,46,6,y+11,4]],true,{3:caution});
    blade(paint,s,[[223,80,7,y+13,8],[251,74,15,y+26,9],[308,59,12,y+28,9],[383,48,3,y+13,4]],true,{2:caution.slice(0,2),3:caution.slice(2)});
    line(ink,s,1.5,[[92,y+27,247],[80,y+29,280],[53,y+18,365]]);
    line(glass,s,1.4,[[82,y+14,297],[69,y+16,324],[54,y+10,379]]);
    for(let i=0;i<6;i++){
      const z=247+i*8,x=75-i*1.7;
      line(i===1?coral:ink,s,2.1,[[x,y+36,z],[x+14,y+29,z+2]]);
    }
    const low=citadel?-36:-19;
    blade(plate,s,[[233,79,18,low,14],[287,70,28,low,23],[345,53,16,low,14],[401,46,2,low+6,2]]);
    line(silver,s,2.4,[[95,low+11,279],[72,low+11,330],[46,low+7,400]]);
    line(coral,s,3.5,[[64,low+11,338],[45,low+7,385]]);
    line(glass,s,1.1,[[98,low,281],[72,low,329],[46,low+6,400]]);
    fin(s,[106,-21,-31],[133,-147,-117],7,dark);
    fin(s,[94,-27,-81],[119,-121,-156],6,plate);
  }
  if(eidolon)for(const s of sides){
    const x=80*s,z=-215,y=12;
    const point=(a,r,d)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+d];
    for(let j=0;j<36;j++){
      const a=pi*j/18,b=a+pi/18;
      const arc=(c,r,u,v,w)=>{
        const ring=t=>[point(t,r,v),point(t,r,w),point(t,u,w),point(t,u,v)];
        loft(c,[ring(a),ring(b)],false);
      };
      arc(dark,53,69,-9,11);
      arc(glass,51,54,-7,8);
      arc(lit,55,68,-6,8);
      arc(j%6===2?silver:j%6===5?plate:paint,56,71,-10,12);
      arc(j%6===2?glass:rim,62,64,-11,13);
      if(j%6===5){
        for(const d of [-10,11])strut(steel,point(a,54,d),point(a,73,d),3.5);
        strut(dark,point(a,72,-12),point(a,72,12),4);
      }
      if(j%9===0){
        strut(plate,point(a,25,0),point(a,58,0),6);
        strut(glass,point(a,29,-6),point(a,55,-6),1.3);
      }
    }
    fin(s,[138,22,-203],[164,114,-272],4,steel);
  }
  function cannon(x,y,z,scale=1,minor=false) {
    const mount=at(body,x,y,z);
    mount.scale.setScalar(scale);
    const cap=assembly(mount), recoil=at(mount,0,0,0), barrel=assembly(recoil);
    cap.tube(dark,0,0,0,23,5,true,21,12);
    const special=scale>.5;
    if(special){
      cap.tube(steel,0,1.5,0,22.9,1.2,true,22.9,16);
      for(let j=0;j<16;j++){
        const a=j*pi/8,px=Math.sin(a),pz=Math.cos(a);
        cap.strut(ink,[px*22.4,.3,pz*22.4],[px*21.5,4.5,pz*21.5],.8);
        if(j%2===0)cap.strut(lit,[px*22,3,pz*22],[px*22,4,pz*22],.56);
      }
    }
    cap.tube(heavy?glass:steel,0,5,0,20,1.6,true,20,12);
    cap.block(heavy?steel:paint,0,6.6,0,41,13,38,9,.81);
    cap.block(heavy?paint:steel,0,19.6,0,32.8,3,30,7,.86);
    cap.box(minor?steel:coral,0,22.7,0,7,1.4,25);
    if(special)cap.box(white,0,23.5,-7,7,.85,3);
    cap.box(ink,0,12,17,29,9,4);
    cap.box(ink,0,13,-17,20,6,5);
    for(const side of sides){
      cap.box(plate,side*19,10,0,2,5,14);
      cap.box(rim,side*19.4,11,0,2,2,12);
      if(special){
        cap.hull(heavy?stripe:rim,[[-11,2,15,8,side*18.2],[-6,3,18,8,side*18.1],[8,3,18,8,side*18.1],[12,1,14,10,side*17.5]]);
        cap.box(ink,21*side,12,0,.8,5,13);
        for(let j=-2;j<=2;j++)cap.box(steel,side*21.4,12,j*2.4,.65,4,1.46);
        cap.block(dark,side*9,22.3,-4,6,1,9,1);
        cap.block(heavy?stripe:paint,side*9,23.3,-4,5.4,1.75,8.3,1,.85);
        cap.box(plate,side*9,25,-1.3,3.6,.57,.8);
        cap.strut(heavy?rim:paint,[side*4.8,22.8,-10],[side*4.8,22.8,10],.6);
        cap.strut(steel,[side*12,20,8],[side*16,16,9],.4);
        cap.strut(heavy?dark:stripe,[side*4,20,12],[side*4,16,16],.67);
        cap.block(steel,side*14,10,-14,5,6,7,1,.9);
        cap.box(lit,side*14,14,-17.6,3,1.5,.8);
        cap.strut(rim,[side*12.7,22.25,5.5],[side*8.9,22.25,10.9],.66);
        cap.box(ink,side*8.3,21.1,12.87,5.6,2.7,1.85);
        cap.box(glass,side*8.3,21.5,13.86,4.3,.94,.49);
        cap.box(ink,side*8.5,22.8,3.4,6,.68,3.6);
        cap.box(silver,side*8.5,23.2,4,4.7,.24,.63);
      }
    }
    for(const side of sides)cap.box(glass,side*6,13,-19.65,7,2,1);
    for(const j of [-1,0,1]){
      const dx=j*9;
      barrel.tube(ink,dx,13,14,4,15,false,3.8,8);
      barrel.tube(special?plate:steel,dx,13,29,2.85,27,false,2.4,8);
      barrel.tube(dark,dx,13,53,3.1,6,false,3,8);
      barrel.tube(ink,dx,13,59,2,.5,false,2,8);
      if(special){
        barrel.tube(steel,dx,13,20,4.25,2.8,false,4.1,10);
        barrel.tube(plate,dx,13,25,4.15,2,false,4,10);
        barrel.tube(ink,dx,13,35,3.02,1.5,false,3,8);
        barrel.tube(rim,dx,13,36.5,2.95,.9,false,2.92,8);
        barrel.tube(dark,dx,13,50,2.84,2.2,false,3.16,8);
        barrel.tube(rim,dx,13,57.8,3.2,1.4,false,3.22,8);
        barrel.strut(silver,[dx-.33,15.89,29.1],[dx-.3,15.5,49.9],.42);
        barrel.strut(steel,[dx-.35,16.16,53.3],[dx-.26,16.06,57.8],.62);
        barrel.strut(ink,[dx,10.31,28.9],[dx,10.58,52.86],.7);
      }
    }
    cap.finish();barrel.finish();
    marker(minor?'aa':'gun',mount,recoil,minor,minor?.12:heavy?.21:.14,14.5,59.5);
  }
  function marker(kind,mount,recoil,minor,restPitch,boreHeight,length){
    const muzzle=at(recoil,0,13,length);
    const rack=hardpoints[kind],index=rack.length;
    const bore=mount.position.clone();
    bore.y+=boreHeight*mount.scale.y;
    const servo={mount,recoil,muzzle,kind,index,restPitch,boreHeight,pitch:restPitch,yaw:0,
      bore,tip:new T.Vector3(),radius:(kind==='rail'?16:12.5)*mount.scale.y,
      yawRate:0,pitchRate:0,travel:0,speed:0,goal:null,minor};
    rack.push(servo);mounts.push(servo);
    if(kind==='gun')guns.push(muzzle);
    if(kind==='aa')aa.push(muzzle);
    if(kind==='rail')rail=muzzle;
    mount.name=kind+' '+(index+1);
    muzzle.name=mount.name+' muzzle';
    pose(servo);
  }
  function launchCell(x,y,z){
    const cell=at(body,x,y,z);
    cell.rotation.x=-pi/2;
    cell.name='Launcher '+(missiles.length+1);
    missiles.push(cell);
  }
  function railCannon(){
    const z=railZ,y=railY;
    const scale=carrier?.93:heavy?1.08:.89;
    for(const s of sides){
      blade(plate,s,[[z-56,13,5,15,12],[z-23,19,8,y*.52,y*.44],[z+8,19,9,y*.48,y*.38],[z+35,15,3,16,11]]);
      line(steel,s,2.2,[[16,26,z-46],[23,y-15,z-20],[23,y-18,z+8],[17,22,z+27]]);
      line(lit,s,1.25,[[25,y-20,z-23],[27,y-23,z-7],[27,y-31,z+7]]);
    }
    hull(dark,[[z-38,9,y-12,0],[z-19,22,y-5,0],[z+14,23,y-5,0],[z+34,9,y-22,0]]);
    tube(steel,0,y-8,z,23,5,true,21);
    tube(ink,0,y-3,z,21,3,true,19);
    const mount=at(body,0,y,z),recoil=at(mount);
    mount.scale.setScalar(scale);
    const base=assembly(mount),b=assembly(recoil);
    base.tube(ink,0,0,0,21,5,true,19,14);
    base.tube(glass,0,4,0,19,2,true,18.5,14);
    base.block(steel,0,6,0,37,16,36,6,.91);
    base.block(paint,0,21,-5,34,8,28,6,.8);
    base.box(coral,0,29,-4,9,1,19);
    base.box(white,0,29.6,-9,9,.6,2);
    for(const s of sides){
      base.block(plate,s*17,8,1,8,13,26,3,.77);
      base.box(glass,s*19.8,17,3,1.3,2.2,13);
      b.hull(ink,[[-7,8,21,5,8*s],[19,7.2,22,4,8*s],[70,5.5,19,7,7*s],[91,3.3,16,10,7*s]]);
      b.hull(paint,[[17,6,23,15,s*9],[41,6,21,15,s*9],[76,4,19.4,15,s*8],[88,3,17,14,s*7]]);
      b.box(lit,s*10,11,46,4,3,54);
      for(let k=0;k<6;k++){
        const zz=29+k*9;
        b.box(plate,s*10,13,zz,11,15.8-(k*.93),3);
        b.box(glass,s*15.5,13,zz,1.8,7,2);
      }
      b.strut(silver,[s*11,22.9,18],[s*8,19.9,72],1);
      b.strut(ink,[s*7.8,23.1,21],[s*6,19.7,74],1.2);
      b.strut(rim,[s*7.8,24.29,21],[s*6,20.74,74],.44);
      b.strut(coral,[s*11.7,20.15,71],[s*7.7,17.88,87],1.42);
      b.strut(glass,[s*2.7,17,25],[s*4,15,87],.95);
      b.box(ink,s*7,13,88,7.5,8,7);
      b.box(lampWhite,s*7,13,91.6,4,3,1);
    }
    const length=vesper?116:92;
    if(vesper)for(const f of sides){
      b.hull(paint,[[57,5,18,7,f*10],[82,6,19,6,f*9],[108,3,17,9,f*7],[116,2,15,11,f*5]]);
      b.strut(silver,[f*14,18,57],[f*6,15,114],1);
      b.strut(glass,[f*5,14,73],[f*3,14,114],.88);
      for(const a of [73,81,89,97])b.box(lit,f*12,12,a,2,7,1.8);
    }
    b.tube(ink,0,13,0,3.2,length-2,false,2.8,8);
    b.tube(glass,0,13,length-4,2.4,4,false,2.4,8);
    base.finish();b.finish();marker('rail',mount,recoil,false,.06,16,length);
  }
  function rack(x,y,z,cols,rows){
    const w=cols*7.4+5,d=rows*7.4+5;
    block(plate,x,y-23,z,w+1,24,d+1,3,.91);
    block(ink,x,y,z,w,2.4,d,3);
    for(const s of sides)box(stripe,x+s*(w*.5-1.3),y+2,z,2.4,3,d-6);
    for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
      const u=x+(a-(cols-1)*.5)*7.4,v=z+(b-(rows-1)*.5)*7.4;
      tube(steel,u,y+2,v,3.2,1.5,true,3,8);
      tube(ink,u,y+3.5,v,2.25,.36,true,2.1,8);
      tube((a+b)%4===0?glass:rim,u,y+3.85,v,1.65,.74,true,1.35,8);
      launchCell(u,y+4.6,v);
    }
  }
  function station(x,y,z,k,minor=false){
    const r=k*23;
    blade(plate,1,[[z-r*1.52,x,.49*r,y*.45,y*.35],[z-r*.8,x,1.08*r,y*.5,y*.48],[z+r*.8,x,1.04*r,y*.5,y*.48],[z+r*1.42,x,.48*r,y*.4,y*.32]]);
    tube(dark,x,y-r*.39,z,r*1.09,r*.26,true,r,10);
    tube(steel,x,y-r*.13,z,r,r*.13,true,r,12);
    cannon(x,y,z,k,minor);
  }
  if(!carrier)station(0,58,-231,heavy?.95:.79);
  for(const s of sides)if(kind===0){
    for(const [x,y,z,k] of [[80,31,136,.68],[76,37,47,.84],[91,35,-82,.79]])station(x*s,y,z,k);
    for(const [x,y,z] of [[76,19,247],[80,26,197],[60,39,93],[106,28,88],[103,30,1],[97,29,-37],[111,27,-124],[61,39,-145],[79,36,-212],[11,49,-283],[69,29,-278]])station(x*s,y,z,.32,true);
    rack(71*s,34,-28,3,3);
    rack(53*s,40,-82,3,3);
  }
  else if(heavy){
    const x=citadel?117:109;
    for(const [u,y,z,k] of [[31,66,193,.83],[105,44,71,.98],[x,47,-8,.89],[x,47,-83,.9],[102,49,-160,.9]])station(u*s,y,z,k);
    const front=citadel?[[68,88,289],[79,63,165],[127,41,114]]:[[59,66,308],[79,52,165],[107,41,114]];
    for(const [u,y,z] of [...front,[137,42,38],[138,39,-48],[130,40,-121],[129,36,-212],[80,40,-211],[11,49,-283],[36,48,54],[40,50,164]])station(u*s,y,z,.36,true);
    for(let j=0;j<3;j++)rack(66*s,46,-143+j*70,5,4);
    rack(57*s,44,63,3,4);
  }else if(carrier){
    const x=eidolon?58:63;
    for(const [u,y,z] of [[x,31,108],[x,35,37],[x,38,-43],[x,60,-128]])station(u*s,y,z,.59);
    const side=eidolon?[[129,31,145],[148,30,87],[158,26,29],[158,28,-34],[152,26,-100]]:[[98,11,158],[126,24,86],[133,27,18],[139,31,-44],[145,32,-112]];
    for(const [u,y,z] of [...side,[17,23,228],[35,32,163],[80,46,-183],[11,49,-283],[62,36,-176]])station(s*u,y,z,.3,true);
    rack(20*s,48,40,2,5);
    rack(17*s,eidolon?52:45,-203,2,4);
  }else{
    for(const [x,y,z,k] of [[52,28,98,.71],[75,39,6,.83],[90,58,-100,.76]])station(x*s,y,z,k);
    for(const [x,y,z] of [[16,24,230],[32,35,139],[63,27,144],[79,33,56],[107,31,-24],[118,28,-68],[118,26,-139],[77,43,-173],[93,34,-217],[68,31,-237],[11,49,-283]])station(x*s,y,z,.34,true);
    rack(59*s,39,-64,3,3);
    rack(20*s,41,60,3,3);
  }
  railCannon();
  for(const j of [-1,0,1]){
    const x=j*23,y=43,z=-16;
    block(plate,x,y-22,z,14,24,15,3,.92);
    tube(rim,x,y+2,z,6,1.6,true,5.5,10);
    tube(ink,x,y+3.6,z,4.9,1,true,4.8,10);
    tube(glass,x,y+4.6,z,3.3,1,true,3,10);
    const door=at(body,x,y+5.6,z);
    door.rotation.x=-pi/2;door.name='Torpedo tube '+(j+2);torpedoes.push(door);
  }
  const conductor=-111;
  // Antenna wires and optical sights share the body batch but leave clear fire lanes.
  ornament(()=>{
    const z=conductor-33,h=heavy?110:carrier?105:100;
    block(dark,0,67,z,30,14,23,5,.67);
    block(ink,0,80,z,34,4,18,4);
    block(steel,0,84,z,26,5,15,3,.74);
    block(dark,0,89,z,15,h-91,13,3,.44);
    block(plate,0,h-3,z,26,3,8,2,.91);
    box(ink,0,h+1,z,39,1.9,3.3);
    box(steel,0,h+2,z,22,.85,3.1);
    tube(ink,0,h,z,1.85,19,true,.8,6);
    box(warn,0,h+19,z,1.8,1.8,1.8);
    for(const s of sides){
      box(lit,7*s,82,z+9.16,11,1.72,.8);
      box(glass,7*s,82.4,z+9.65,9,.85,.45);
      box(rim,10*s,85,z,1.54,1.48,12);
      strut(ink,[s*13,79,z-2],[s*21,h-11,z-7],1.4);
      strut(dark,[s*21,h-11,z-7],[s*24,h+6,z-8],.76);
      strut(rim,[s*6,90,z],[s*16,h,z],.67);
      box(lit,17*s,h+2,z,2,1.1,2);
      box(ink,10*s,h+5,z,1.4,9,1.4);
      box(steel,10*s,h+2,z,2.9,2,3.4);
      strut(ink,[s*17,68,-166],[s*17,80,z+6],1.6);
      strut(rim,[s*17,81,z+6],[s*13,77,-127],.8);
      if(carrier){
        line(0xd49b4e,s,1.15,[[100,27.86,-46],[100,27.86,107]]);
        line(ink,s,1.65,[[106,27.85,-122],[106,27.85,99]]);
      }
    }
  });
  tube(ink,0,72,conductor,6,13,true,4);
  for(const y of [81,85,89])tube(steel,0,y,conductor,6.5,2,true,5.6);
  tube(glass,0,82,conductor,3.7,12,true,2.6);
  tube(lampWhite,0,94,conductor,2.7,3,true,1.8);
  const arc=at(body,0,97,conductor);arc.name='Arc emitter';
  const fixed={missile:missiles,torpedo:torpedoes,arc:[arc]};
  const flameMaterial=new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  flameMaterial.forceSinglePass=true;
  function plume(radius,len,opacity,tint){
    const geo=new T.ConeGeometry(radius,len,16,10,true);
    const rgba=[],rgb=color(tint);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=.5-pos.getY(i)/len;
      rgba.push(...rgb,opacity*a*a);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    geo.rotateX(-pi/2);geo.translate(0,0,-len/2);
    return geo;
  }
  const layers=[[25,185,.11,kind===0?0xff4a11:heavy?0xe78842:0x499dea],[17,151,.4,kind===0?0xff6415:glass],[12,104,.72,kind===0?0xffac42:glass],[7,79,.98,0xfffdf1]].map(args=>plume(...args));
  for(const [x,y,z,r] of auxiliary){
    const port=at(body,x,y,z),jet=at(port);
    port.scale.set(r/21,r/21,r/25);
    exhausts.push(jet);
    for(const geo of layers.slice(1))jet.add(new T.Mesh(geo,flameMaterial));
  }
  for(const j of [-1,0,1]){
    const x=j*engineX,y=j?engineY:0,z=j?engineZ:-326;
    tube(ink,x,y,z+7,20,34,false,23,16);
    tube(steel,x,y,z+3,20.5,5,false,21,20);
    tube(plate,x,y,z+1,18.7,3,false,18.6,20);
    tube(glass,x,y,z+.7,16.8,1,false,16.8,24);
    tube(lit,x,y,z+.9,18.1,.7,false,18,24);
    tube(lampWhite,x,y,z+.45,10.1,.6,false,10,24);
    tube(plate,x,y,z+7,21.2,3,false,21.1,24);
    tube(lit,x,y,z+10,20.7,1.5,false,20.7,24);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      box(steel,x+19.4*Math.cos(a),y+19.4*Math.sin(a),z+17,4,4,14);
      const dx=Math.cos(a),dy=Math.sin(a);
      strut(steel,[x+19*dx,y+19*dy,z+2],[x+17*dx,y+17*dy,z+.15],.9);
      strut(ink,[x+21.2*dx,y+21.2*dy,z+7],[x+20.8*dx,y+20.8*dy,z+3],.64);
    }
    const marker=at(body,x,y,z);engines.push(marker);
    const jet=at(marker);
    exhausts.push(jet);
    for(const geo of layers)jet.add(new T.Mesh(geo,flameMaterial));
  }
  finish();
  const travel=heavy?10.4:carrier?6.6:8.8, spring=heavy?13.6:carrier?21:16;
  const point=new T.Vector3(),origin=new T.Vector3(),axis=new T.Vector3(),inverse=new T.Matrix4();
  const status={guns:[],aa:[],rail:false};
  let lastTime=-1,previousFire=0,signals=false,manual=false;
  function indexOf(list,i){
    const n=Math.trunc(i)||0;
    return (n%list.length+list.length)%list.length;
  }
  function select(type,index){
    const collection=hardpoints[type];
    return collection?.[indexOf(collection,index)];
  }
  function socket(type,index){
    const ports=fixed[type];
    return ports?ports[indexOf(ports,index)]:select(type,index).muzzle;
  }
  function muzzle(type='gun',index=0,barrel=0){
    const node=socket(type,index);
    return node.localToWorld(new T.Vector3(barrel*9,0,0));
  }
  function direction(type='gun',index=0){
    return socket(type,index).getWorldDirection(new T.Vector3());
  }
  function pivot(type='gun',index=0){
    if(fixed[type])return muzzle(type,index);
    const m=select(type,index);
    return m.mount.localToWorld(new T.Vector3(0,m.boreHeight,0));
  }
  // All occluders stay in deck coordinates, independent of ship attitude and scale.
  const cover=[],sight=new T.Ray(),contact=new T.Vector3();
  function bounds(x,z,w,d,top,bottom=-36,owner=null){
    cover.push({owner,box:new T.Box3(new T.Vector3(x-w,bottom,z-d),new T.Vector3(x+w,top,z+d))});
  }
  for(const m of mounts){
    const {x,y,z}=m.mount.position,k=m.mount.scale.y;
    bounds(x,z,21*k,21*k,y+(m.kind==='rail'?30:25)*k,0,m);
  }
  function clear(type='gun',index=0,target){
    if(fixed[type])return !!fixed[type].length;
    const m=select(type,index);
    target=target??m?.goal;
    if(!m||!target)return false;
    body.updateWorldMatrix(true,false);
    inverse.copy(body.matrixWorld).invert();
    sight.origin.copy(m.bore);
    sight.direction.copy(target).applyMatrix4(inverse).sub(sight.origin);
    const distance=sight.direction.length();
    if(distance<1e-5)return false;
    sight.direction.multiplyScalar(1/distance);
    if(!openBore(m,distance))return false;
    if(type!=='gun')return true;
    const d=9*m.mount.scale.y;
    const x=d*Math.cos(m.yaw),z=-d*Math.sin(m.yaw);
    sight.origin.x+=x;sight.origin.z+=z;
    if(!openBore(m,distance))return false;
    sight.origin.x-=2*x;sight.origin.z-=2*z;
    return openBore(m,distance);
  }
  function openBore(m,distance){
    for(const obstacle of cover){
      if(obstacle.owner===m)continue;
      if(sight.intersectBox(obstacle.box,contact)&&contact.distanceToSquared(sight.origin)<distance*distance)return false;
    }
    for(const wing of wingPivots){
      wing.ray.copy(sight).applyMatrix4(wing.inverse);
      for(const box of wing.boxes){
        if(wing.ray.intersectBox(box,contact)&&contact.distanceToSquared(wing.ray.origin)<distance*distance)return false;
      }
    }
    // The barrel clusters sweep beyond the turntables as they track and recoil.
    for(const other of mounts){
      if(other===m)continue;
      if(sight.distanceSqToSegment(other.bore,other.tip,contact)<other.radius*other.radius&&
        contact.distanceToSquared(sight.origin)<distance*distance)return false;
    }
    for(const chunk of fittings.values()){
      if(!sight.intersectsBox(chunk.box))continue;
      for(const box of chunk.parts){
        if(sight.intersectBox(box,contact)&&contact.distanceToSquared(sight.origin)<distance*distance)return false;
      }
    }
    return true;
  }
  function kick(index,type='gun'){
    signals=true;
    const list=hardpoints[type];
    if(!list)return;
    const which=index===undefined?-1:indexOf(list,index);
    for(const m of list){
      if(which!==-1&&m.index!==which)continue;
      const limit=m.minor?5:type==='rail'?6:travel, rate=m.minor?25:spring;
      m.speed=Math.E*rate*limit*Math.max(.15,1-m.travel/limit);
    }
  }
  function pose(m){
    // The trunnion and the recoiling muzzle stay on a common axis at all elevations.
    const sine=Math.sin(m.pitch),cosine=Math.cos(m.pitch);
    m.mount.rotation.y=m.yaw;m.recoil.rotation.x=-m.pitch;
    m.recoil.position.set(0,m.boreHeight-13*cosine-m.travel*sine,13*sine-m.travel*cosine);
    const reach=(m.muzzle.position.z-m.travel)*m.mount.scale.y;
    m.tip.set(Math.sin(m.yaw)*cosine,sine,Math.cos(m.yaw)*cosine).multiplyScalar(reach).add(m.bore);
  }
  function drive(m,name,rateField,goal,limit,dt){
    // Following a moving lock preserves the target's angular velocity across frames.
    const delta=goal-m[name];
    const change=name==='pitch'?delta:Math.atan2(Math.sin(delta),Math.cos(delta));
    if(dt>0&&Math.abs(change)<=limit*dt){
      m[name]+=change;
      m[rateField]=change/dt;
      return;
    }
    const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps,accel=limit*4.9;
    for(let n=0;n<steps;n++){
      const d=goal-m[name];
      const gap=name==='pitch'?d:Math.atan2(Math.sin(d),Math.cos(d));
      const braking=Math.sqrt(2*accel*Math.abs(gap)+.33*limit*limit);
      const velocity=Math.sign(gap)*Math.min(limit,braking);
      const next=m[rateField]+Math.max(-accel*h,Math.min(accel*h,velocity-m[rateField]));
      if(Math.abs(gap)<1e-8||next*gap>0&&Math.abs(gap)<=Math.abs(next*h)){
        m[name]+=gap;
        m[rateField]=0;
        return;
      }
      m[rateField]=next;m[name]+=next*h;
    }
  }
  function slew(m,yaw,pitch,dt){
    const rate=m.minor?3.85:m.kind==='rail'?2.03:heavy?1.56:carrier?2.26:1.82;
    drive(m,'yaw','yawRate',yaw,rate,dt);
    drive(m,'pitch','pitchRate',pitch,rate*.87,dt);
    pose(m);
  }
  function aligned(m,target){
    if(!target)return false;
    origin.setFromMatrixPosition(m.muzzle.matrixWorld);
    axis.setFromMatrixColumn(m.muzzle.matrixWorld,2).normalize();
    point.subVectors(target,origin);
    return point.lengthSq()>1e-8&&point.normalize().dot(axis)>.9999863;
  }
  function ready(type='gun',index=0,target){
    if(fixed[type])return !!fixed[type].length;
    const m=select(type,index);
    if(!m)return false;
    m.muzzle.updateWorldMatrix(true,false);
    return aligned(m,target||m.goal);
  }
  function aim(primaryTarget,aaTargets=[],dt=1/60,railTarget=primaryTarget){
    manual=true;
    const delta=Math.min(.125,Math.max(0,dt));
    body.updateWorldMatrix(true,false);inverse.copy(body.matrixWorld).invert();
    for(const m of mounts){
      const targets=m.kind==='rail'?railTarget:m.minor?aaTargets:primaryTarget;
      const target=Array.isArray(targets)?targets[m.index%targets.length]:targets;
      m.goal=target;
      if(target){
        point.copy(target).applyMatrix4(inverse).sub(m.mount.position);
        point.y-=m.boreHeight*m.mount.scale.y;
        const horizontal=Math.hypot(point.x,point.z);
        const yaw=horizontal<1e-6?m.yaw:Math.atan2(point.x,point.z);
        slew(m,yaw,Math.atan2(point.y,horizontal),delta);
      }else slew(m,m.yaw,m.restPitch,delta);
      m.mount.updateWorldMatrix(false,false);
      m.recoil.updateWorldMatrix(false,false);
      m.muzzle.updateWorldMatrix(false,false);
      const ok=aligned(m,target);
      if(m.kind==='rail')status.rail=ok;
      else (m.minor?status.aa:status.guns)[m.index]=ok;
    }
    return status;
  }
  function reset(){
    deploy(-1);lastTime=-1;previousFire=0;manual=signals=false;
    status.guns.length=status.aa.length=0;status.rail=false;
    for(const m of mounts){
      m.speed=m.travel=m.yaw=m.yawRate=m.pitchRate=0;
      m.pitch=m.restPitch;m.goal=null;pose(m);
    }
  }
  function animate(t,turn=0,fire=0,health=1,death=0,dt,driveDamage=0){
    if(t<lastTime)reset();
    const delta=Math.min(.125,Math.max(0,dt??(lastTime<0?0:t-lastTime)));
    if(!signals&&!manual&&fire>.05&&previousFire<=.05){kick();signals=false;}
    previousFire=fire;
    for(const m of mounts){
      const rate=m.minor?25:spring,decay=Math.exp(-rate*delta);
      const impulse=(m.speed+rate*m.travel)*delta;
      m.travel=(m.travel+impulse)*decay;
      m.speed=(m.speed-rate*impulse)*decay;
      if(!manual&&lastTime>=0)slew(m,turn,m.restPitch,delta);
      else pose(m);
    }
    lastTime=t;
    deploy(t);
    exhausts.forEach((g,i)=>{
      const main=kind===0&&i>=exhausts.length-3;
      const boost=main?(i===exhausts.length-2?.34:1.25):1;
      const power=boost*(1-death)*(.69+.31*health)*(driveDamage>=1?(i===exhausts.length-2?0:.19+.13*Math.cos(t*16+i)):1-.28*driveDamage);
      g.scale.set(1,1,Math.max(.01,power*(1+.045*Math.sin(12*t+i*4)+.024*Math.cos(21*t+i))));
      g.visible=power>.04;
    });
    body.rotation.x=death*.35;
    body.rotation.z=death*.57;
    body.position.y=-death*54;
    lamp.color.setScalar((1-death)*(.75+.25*health));
  }
  return {root,engines,guns,aa,rail,missiles,animate,aim,muzzle,direction,pivot,ready,clear,kick,reset};
}

const escortHull=[3,5,4];
function fitEscort(T,root,i){
  const body=root.children[0];
  const armor=body.children.find(o=>o.material?.isMeshStandardMaterial&&o.material.vertexColors).material;
  const lights=body.children.find(o=>o.material?.isMeshBasicMaterial&&o.material.vertexColors).material;
  const ink=0x121a2b,steel=0x586989,pearl=0xd5e3eb;
  const paint=[0x347fd5,0x39938b,0xc44f29][i],glow=[0x73e6ff,0x83ffd0,0xff9d4a][i];
  armor.color.setHex([0xc3ddff,0xbefff0,0xffdfbc][i]);
  const layers=[{p:[],c:[]},{p:[],c:[]}],uv=[],edge=[],rgb=new T.Color();
  // These are exterior fairings, outside the rig that calculates gun angles and clearances.
  function panel(c,rows){
    const layer=layers[+(c===glow)];
    rgb.setHex(c);
    const face=(a,b,d,e)=>{
      for(const v of [a,b,d,a,d,e]){
        layer.p.push(...v);
        layer.c.push(rgb.r,rgb.g,rgb.b);
        if(layer===layers[0])uv.push((v[0]+.35*v[1])/105,(v[2]-.7*v[1])/105);
      }
      if(layer===layers[0])edge.push(0,0,255,0,255,255,0,0,255,255,0,255);
    };
    const bevel=rows.some(p=>p[4]>7);
    const cuts=rows.map(([x,y,z,w,h])=>{
      if(!bevel)return [[x-w,y+h,z],[x+w,y+h,z],[x+w,y-h,z],[x-w,y-h,z]];
      const q=Math.min(h*.54,w*.5);
      return [[x-w+q,y+h,z],[x+w-q,y+h,z],[x+w,y+h-q,z],[x+w,y-h+q,z],
              [x+w-q,y-h,z],[x-w+q,y-h,z],[x-w,y-h+q,z],[x-w,y+h-q,z]];
    });
    const n=cuts[0].length;
    const cap=p=>{for(let j=1;j<n-2;j+=2)face(p[0],p[j],p[j+1],p[j+2])};
    cap(cuts[0]);
    for(let j=1;j<cuts.length;j++){
      const u=cuts[j-1],v=cuts[j];
      for(let k=0;k<n;k++)face(u[k],v[k],v[(k+1)%n],u[(k+1)%n]);
    }
    cap(cuts[cuts.length-1].reverse());
  }
  for(const s of [-1,1]){
    const plate=(c,rows)=>panel(c,rows.map(([z,x,y,w,h])=>[s*x,y,z,w,h]));
    if(i===0){
      plate(ink,[[-243,296,-30,2,2],[-131,215,-18,42,7],[-48,132,-11,59,19],[90,77,-14,12,4]]);
      plate(paint,[[-249,297,-26,1,1],[-137,215,-10,43,5],[-43,135,0,54,9],[74,82,-1,12,4]]);
      plate(pearl,[[-226,277,-21,4,2],[-147,233,-7,22,3],[-45,148,8,39,3],[28,104,6,5,1]]);
      plate(ink,[[-236,287,-22,1,1],[-114,211,0,11,3],[-32,145,9,11,3],[44,95,3,2,1]]);
      plate(glow,[[-228,282,-23,1,1],[-106,205,3,4,2],[-26,139,11,4,2],[32,99,4,1,1]]);
      plate(steel,[[-194,239,-32,3,2],[-126,188,-27,20,6],[-48,129,-25,31,7],[54,84,-17,6,1]]);
      plate(glow,[[-167,217,-33,3,2],[-110,176,-31,7,3],[-49,132,-32,11,2],[18,96,-25,3,1]]);
      plate(steel,[[-96,215,-15,4,3],[-62,191,-11,14,10],[3,166,-4,13,9],[96,139,1,1,1]]);
      plate(glow,[[-67,192,0,3,1],[0,167,6,3,2],[91,141,3,1,1]]);
    }else if(i===1){
      plate(steel,[[-97,116,-26,22,7],[-48,181,-37,77,16],[5,178,-37,78,16],[41,107,-24,11,5]]);
      plate(pearl,[[-86,115,-20,14,4],[-32,193,-18,35,10],[4,193,-18,35,10],[32,118,-20,11,3]]);
      plate(paint,[[-56,198,-15,8,4],[-32,201,-9,19,5],[-4,201,-9,19,5],[17,184,-18,4,3]]);
      plate(glow,[[-33,201,-4,2,2],[-17,201,-3,11,2],[-5,201,-4,2,2]]);
      for(let j=0;j<8;j++){
        const arc=(c,r,w,h,y)=>{
          const rows=[];
          for(let k=0;k<=3;k++){
            const a=(j+(k+.06)/3.13)*Math.PI/8;
            const v=Math.sin(a);
            rows.push([-48-Math.cos(a)*224,r*v,-36+y,Math.min(w/v,28),h]);
          }
          plate(c,rows);
        };
        arc(steel,248,21,12,0);
        arc(j%3?pearl:paint,248,18,7,9);
        arc(glow,233,3,3,14);
        arc(steel,255,7,4,15);
        arc(glow,254,2,2,19);
        arc(glow,248,4,2,-12);
      }
    }else{
      plate(ink,[[62,111,-24,31,7],[151,142,-29,58,38],[243,124,-38,59,37],[339,104,-37,45,31],[402,78,-33,11,17]]);
      plate(steel,[[77,126,-7,19,8],[148,145,-1,51,14],[242,136,-8,47,15],[333,115,-11,32,13],[402,78,-15,11,4]]);
      plate(paint,[[120,134,8,16,4],[168,158,15,38,8],[220,148,10,38,8],[277,138,0,31,5],[334,108,0,12,4]]);
      plate(pearl,[[160,171,22,19,3],[191,164,19,19,4],[212,158,16,19,3]]);
      plate(steel,[[135,184,-30,8,7],[157,190,-33,13,22],[245,175,-38,11,18],[339,140,-37,11,16],[400,85,-29,3,2]]);
      plate(glow,[[152,201,-30,2,3],[244,184,-38,4,5],[339,150,-37,3,4],[395,91,-30,1,1]]);
      plate(steel,[[146,144,-46,28,8],[225,127,-68,42,13],[287,124,-70,32,12],[374,87,-52,17,6]]);
      plate(paint,[[160,161,-58,6,5],[220,145,-79,11,5],[279,131,-80,17,6],[342,103,-63,7,3]]);
      for(let k=0;k<4;k++){
        const z=174+31*k,x=198-5.4*k;
        plate(k===1?pearl:steel,[[z,x,-42,6,19],[z+8,x,-38,10,27],[z+21,x-4,-32,9,22],[z+24,x-7,-29,5,12]]);
        plate(paint,[[z+3,x+8,-42,3,9],[z+9,x+10,-39,3,13],[z+19,x+6,-31,3,9]]);
      }
      for(let j=0;j<3;j++){
        const z=216+j*34,x=149-j*8;
        plate(ink,[[z,x,9-j*4,24,4],[z+17,x-4,7-j*4,24,4]]);
        plate(glow,[[z+4,x,13-j*4,15,2],[z+8,x-1,12-j*4,15,2]]);
      }
    }
  }
  for(const [index,{p,c}] of layers.entries()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    if(!index){
      g.setAttribute('edgeUV',new T.Uint8BufferAttribute(edge,2));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    }
    const mesh=new T.Mesh(g,index?lights:armor);
    mesh.name=['Shrike vanes','Lumen shield ring','Maul siege plates'][i];
    mesh.castShadow=mesh.receiveShadow=!index;
    body.add(mesh);
  }
}


function makeGallery(T,renderer,catalog,hostile){
  const stage=new T.Scene(),turn=new T.Group(),small=new T.Group();
  const camera=new T.PerspectiveCamera(25,16/9,.25,12);
  camera.position.z=4.3;
  const soft=new T.HemisphereLight(0xe0efff,0x697da1,1.42);
  const key=new T.DirectionalLight(0xffe7c9,2.32),sunset=new T.DirectionalLight(0xff9b63,2.04);
  const blue=new T.DirectionalLight(0x95c6ff,1.33);
  key.position.set(-3,6,4);sunset.position.set(-4,2,-5);blue.position.set(4,2,-3);
  stage.add(soft,key,sunset,blue,turn);
  const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),96);
  burst.frustumCulled=false;burst.visible=false;burst.count=0;
  burst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stage.add(burst);
  const glare=[new T.PointLight(0xff9647,0,.52,1),new T.PointLight(0xff9647,0,.52,1)];
  stage.add(...glare);
  const hulls=new Map(),matrix=new T.Matrix4(),point=new T.Vector3(),tmp=new T.Matrix4();
  const color=new T.Color(),angle=new T.Quaternion(),stretch=new T.Vector3();
  let rig,active,cloud,stamp='',fired=-9,down=false;
  function clone(source,id){
    const root=source.clone(true),guns=[],jets=new Set(),paints=new Map();
    root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.setScalar(1/398);root.visible=true;
    const hull=root.children[0],enemy=source===hostile.root,night=id==='kagero';
    hull.position.set(0,0,0);hull.rotation.set(0,0,0);
    root.traverse(o=>{
      if(o.name.startsWith('Swing foil'))o.rotation.set(0,0,-.07*Math.sign(o.position.x));
      if(/^(gun|aa|rail) \d+$/.test(o.name)){
        const rack=o.children.find(a=>a.isGroup);
        const tip=rack.children.find(x=>x.name.endsWith(' muzzle'));
        const rail=o.name.startsWith('rail');
        guns.push({mount:o,rack,tip,rail,aa:o.name.startsWith('aa')});
        o.rotation.y=0;
        rack.rotation.x=rail?-.09:-.16;
        rack.position.set(0,(rail?16:14.5)-13*Math.cos(rack.rotation.x),-13*Math.sin(rack.rotation.x));
      }
      const mat=o.material;
      if(!mat)return;
      if(mat.blending===T.AdditiveBlending){
        jets.add(o.parent);o.parent.visible=true;o.parent.scale.z=.53;
      }
      if(!o.isMesh)return;
      if(!paints.has(mat)){
        const m=mat.clone();
        m.onBeforeCompile=mat.onBeforeCompile;
        if(m.vertexColors){
          if(enemy&&m.userData.hostile)m.color.setHex(night?0x8eb8ef:0xda7798);
          else m.color.setHex(night&&m.isMeshStandardMaterial?0x9dbbdf:0xffffff);
        }
        paints.set(mat,m);
      }
      o.material=paints.get(mat);
    });
    if(enemy)hostile.variant?.(root,night);
    return {root,guns,jets};
  }
  // Approximate the support points once per pose. This keeps narrow, tilted hulls
  // centered without running a vertex pass every frame or zooming during a salvo.
  function silhouette(root){
    const samples=new Map();
    root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
      if(!o.isMesh||(!o.isInstancedMesh&&root===small))return;
      const attr=o.geometry.attributes.position;
      for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
        if(o.isInstancedMesh){
          o.getMatrixAt(j,tmp);matrix.multiplyMatrices(o.matrixWorld,tmp);
        }else matrix.copy(o.matrixWorld);
        for(let i=0;i<attr.count;i++){
          point.fromBufferAttribute(attr,i).applyMatrix4(matrix);
          const radius=point.length();
          if(radius<.00001)continue;
          const r=11/radius;
          const key=Math.round(point.x*r)+32*Math.round(point.y*r)+1024*Math.round(point.z*r);
          const sample=samples.get(key);
          if(!sample)samples.set(key,point.clone());
          else if(radius*radius>sample.lengthSq())sample.copy(point);
        }
      }
    });
    return [...samples.values()];
  }
  const sounders=new Map();
  let beast;
  function frame(w,h,id){
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
    for(const edge of cloud){
      point.copy(edge).applyMatrix4(turn.matrixWorld);
      const distance=camera.position.z-point.z,x=point.x/distance,y=point.y/distance;
      l=Math.min(x,l);r=Math.max(x,r);b=Math.min(y,b);t=Math.max(y,t);
    }
    const wings=id==='osprey'||id==='kite'||id==='devourer';
    const width=beast?.76:active?.9:wings?.76:.81,height=beast
      ? .72-.18*Math.sin(turn.rotation.x)**2
      : active?.825:wings?.71:.78;
    let span=Math.max((r-l)*h/(w*width),(t-b)/height,.16);
    let x=(r+l)*.5,y=(b+t)*.5;
    if(!active&&!beast){
      // Wings and gun effects can reach beyond the idle pose at steep angles.
      // Shift within the spare margin before changing magnification.
      small.traverseVisible(o=>{
        if(!o.isInstancedMesh)return;
        const attr=o.geometry.attributes.position;
        for(let j=0;j<o.count;j++){
          o.getMatrixAt(j,tmp);matrix.multiplyMatrices(o.matrixWorld,tmp);
          for(let i=0;i<attr.count;i++){
            point.fromBufferAttribute(attr,i).applyMatrix4(matrix);
            const d=camera.position.z-point.z,u=point.x/d,v=point.y/d;
            l=Math.min(l,u);r=Math.max(r,u);b=Math.min(b,v);t=Math.max(t,v);
          }
        }
      });
      span=Math.max(span,(r-l)*h/(w*.936),(t-b)/.89);
      x=Math.max(r-.468*span*w/h,Math.min(l+.468*span*w/h,x));
      y=Math.max(t-.445*span,Math.min(b+.445*span,y));
    }
    camera.fov=360/Math.PI*Math.atan(span*.5);
    camera.setViewOffset(w,h,x*h/span,-y*h/span,w,h);
  }
  function flare(tip,x,size,length,tint){
    if(burst.count>=burst.instanceMatrix.count)return;
    point.set(x,13,tip.position.z+length*.46).applyMatrix4(tip.parent.matrixWorld);
    tip.getWorldQuaternion(angle);
    const radius=size*tip.parent.parent.scale.x/398;
    stretch.set(radius,radius,length*.56*tip.parent.parent.scale.x/398);
    burst.setMatrixAt(burst.count,matrix.compose(point,angle,stretch));
    burst.setColorAt(burst.count++,color.setHex(tint));
  }
  function salute(t,age){
    let i=0;
    for(const jet of active.jets)jet.scale.z=.5+.032*Math.sin(t*14+i++*2);
    for(const {mount,rack,tip,rail,aa} of active.guns){
      const delay=rail?.24:aa?0:Math.min(.34,Math.abs(mount.position.z-145)*.0008);
      const u=Math.max(0,age-delay),power=aa||age<delay?0:Math.max(0,1-u/.17);
      const recoil=aa?0:(rail?8:10)*u*41*Math.exp(-15*u);
      const pitch=(rail?.09:.16)+.034*Math.sin(1.18*t+mount.position.z*.004)+.1*power;
      mount.rotation.y=(aa?.42:.21)*Math.sin(.73*t+mount.position.z*.002);
      rack.rotation.x=-pitch;
      rack.position.set(0,(rail?16:14.5)-13*Math.cos(pitch)-recoil*Math.sin(pitch),13*Math.sin(pitch)-recoil*Math.cos(pitch));
      if(!power)continue;
      rack.updateWorldMatrix(true,false);
      const lamp=glare[+(mount.position.x>0)];
      if(lamp.intensity<power){
        tip.getWorldPosition(lamp.position);lamp.intensity=power;
        lamp.color.setHex(rail?0x8ae2ff:0xff9a50);
      }
      for(let j=rail?0:-1;j<=(rail?0:1);j++){
        const len=(rail?108:64+6*j)*Math.sqrt(power);
        flare(tip,j*9,(rail?11:5.3)*power,len,rail?0x29ccff:0xff7124);
        flare(tip,j*9,(rail?13:7)*power,len*.81,rail?0xd6faff:0xfff6c8);
      }
    }
    burst.visible=burst.count>0;
    if(burst.visible){burst.instanceMatrix.needsUpdate=true;burst.instanceColor.needsUpdate=true}
  }
  return function preview(canvas,id,t=0,yaw=.92,tilt=.43,fire=false,space=false){
    const name=id+'-'+space;
    if(name!==stamp){
      stamp=name;down=false;fired=-9;
      turn.clear();turn.rotation.set(0,0,0);
      const escort=/^escort[0-2]$/.test(id)?Number(id[6]):-1;
      const index=escort>=0?escortHull[escort]:/^hull[0-5]$/.test(id)?Number(id[4]):-1;
      const source=index>=0?catalog[index]:id==='red'||id==='kagero'?hostile.root:null;
      beast=null;
      if(id.startsWith('sounder')){
        if(!sounders.has(id)){
          // Use an independent rig so preview poses can't move the battlefield actor.
          const actor=makeKaiju(T,Number(id.at(-1)));
          actor.root.scale.setScalar(1/370);
          actor.root.position.y=-.54;
          actor.cloud=silhouette(actor.root);
          sounders.set(id,actor);
        }
        beast=sounders.get(id);active=null;
        cloud=beast.cloud;turn.add(beast.root);
      }else if(source){
        if(!hulls.has(id)){
          const ship=clone(source,id);
          if(escort>=0)fitEscort(T,ship.root,escort);
          ship.cloud=silhouette(ship.root);hulls.set(id,ship);
        }
        active=hulls.get(id);cloud=active.cloud;
        turn.add(active.root);
      }else{
        active=null;
        rig??=makeSortiePreview(T,small);
        rig.show(id,t,false,space);cloud=silhouette(small);turn.add(small);
      }
      sunset.color.setHex(space?0xff8045:0xffbf86);
      blue.intensity=space?1.62:1.2;
    }
    if(fire&&(!down||t-fired>1.2))fired=t;
    down=fire;
    turn.rotation.set(tilt,id==='petrel'?1.84-yaw:-yaw,0);
    burst.count=0;burst.visible=false;
    for(const light of glare)light.intensity=0;
    if(beast){
      const swing=Math.max(0,1-Math.abs(t-fired-.57)/.57);
      beast.animate(t,t*1.56,.18,swing,0,0,0,0,1);
    }else if(active)salute(t,t-fired);else rig.show(id,t,fire,space);
    turn.updateMatrixWorld(true);
    frame(canvas.width,canvas.height,id);
    renderer.render(stage,camera);
    const ctx=canvas.getContext('2d');
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height);
    ctx.restore();
  };
}
