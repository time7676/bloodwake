function makeMetro(THREE,scene,k=.45){
  const {cos,sin,sqrt,min,max,abs,floor,ceil,round,PI}=Math;
  const unit=Math.SQRT1_2, pitch=.55, step=250;
  const project=(x,z)=>[(x-z)*unit,(x+z)*unit*pitch];
  const unproject=(x,y)=>[(x+y/pitch)*unit,(y/pitch-x)*unit];
  const [ox,oz]=unproject(325,350);
  const group=new THREE.Group();
  group.scale.setScalar(k);group.position.set(ox*(1-k),0,oz*(1-k));
  group.name='Tokyo';scene.add(group);
  const places=[
    // Local signage, watercourse, skyline and neighborhood tints.
    ['TOKYO','電脳 夜光街 百貨店 ゲーム 空港 劇場','銀河鉄道 流星商会 東京市場 星雲百貨 月光通信 機動警備',11.4,1.18,1,0x234655,0x54867b,0x86c4ee,0x4a6586],
    ['SF','BAY PIER MUNI PORT JET BANK','PACIFIC PIER-7 SOLAR UNION TRANSIT BAYLINK',9.8,2.5,.86,0x384950,0x849074,0xffd9a1,0xc76c47],
    ['SEOUL','서울 야시장 공항 우주 극장 광장','은하철도 서울시장 한강공원 달빛통신 별빛은행 서울지하철',8.3,1.6,1.04,0x223c52,0x487977,0xc1d9ff,0x6491bc],
    ['JKT','JAYA KOTA BRT TUGU MALL MRT','LANGIT PASAR CAHAYA JAKARTA BUSWAY NUSANTARA',10.4,.66,.77,0x1f4041,0x4d8a59,0xffb16a,0xa44a32],
    ['HK','大廈 霓虹 海港 電車 商場 金融','港島電車 星光大道 九龍市場 霓虹百貨 月光銀行 維港渡輪',8.7,2.23,1.26,0x1f3948,0x477856,0x86fbff,0x548192],
    ['SG','BAY MRT HUB TECH QUAY PORT','MARINA TRANSIT ORBIT QUAY SOLAR GARDENS',10.6,1.75,1.04,0x1f4d4b,0x6da860,0x67ffce,0x548b92],
    ['BOM','BAY JET CST TAXI STAR RAIL','बाज़ार मुंबई इंडिया नगर समुद्र तारामंडल',9.4,1.02,.87,0x454842,0x898556,0xffb965,0x90584a],
    ['RIO','RIO SOL MAR LUZ VLT SOM','CARIOCA PRAIA GÁVEA CENTRAL BAÍA LAGOA',10.4,2.37,.74,0x1c4041,0x508558,0xffdf99,0xcf6745]
  ].map(([code,blades,panels,axis,width,skyline,dark,green,accent,roof])=>
    ({code,blades,panels,axis,width,skyline,dark,green,accent,roof}));
  let regionID=0,place=places[0],phase=0;
  function nearestRiver(i){
    return abs(i)<21?estuaries[i<0?1:0]:estuaries[2+(i<0?0:5)+min(4,max(0,round((abs(i)-35)/26)))];
  }
  const heights=new Float32Array(800*800).fill(-1);
  function rise(value,lo,hi){
    const t=min(1,max(0,(value-lo)/(hi-lo)));
    return t*t*(3-2*t);
  }
  // Cache half-block vertices. Lot foundations and the moving terrain mesh share these exact samples.
  function relief(i,j){
    const index=(400+j*2)*800+400+i*2;
    if(heights[index]>=0)return heights[index];
    const id=regionID;
    const raw=.52*terrainHeight(id,i,j)+.12*(
      terrainHeight(id,i-.37,j)+terrainHeight(id,i+.37,j)+
      terrainHeight(id,i,j-.37)+terrainHeight(id,i,j+.37)
    );
    const m=id===0?min(65,raw):id===3||id===5?min(93,raw):raw;
    if(m<=21)return heights[index]=0;
    const basin=nearestRiver(i);
    let bank=abs(i-basin.at(j))-basin.half(j);
    if(bank<2.4)bank=min(bank,abs(i-basin.at(j-.5))-basin.half(j-.5),abs(i-basin.at(j+.5))-basin.half(j+.5));
    const range=sqrt((i-3)*(i-3)+(j+1.5)*(j+1.5));
    const inland=rise(bank,.53,1.73),outskirts=.22+.78*rise(range,2.8,10.8);
    // Vertical compression compensates for fitting the 30 km elevation field into 40 blocks.
    const meters=(m-21)*(id===4||id===7?1.07:.83)/(1+m*.00076);
    return heights[index]=meters*inland*outskirts*rise(m,21,86);
  }
  function sequence(s){
    let n=s|0;
    return ()=>{
      n=(n+0x6d2b79f5)|0;
      let m=Math.imul(n^(n>>>15),1|n);
      m^=m+Math.imul(m^(m>>>7),61|m);
      return ((m^(m>>>14))>>>0)/4294967296;
    };
  }
  function texture(width,height,paint){
    const plate=document.createElement('canvas');
    plate.width=width;plate.height=height;
    paint(plate.getContext('2d'));
    const map=new THREE.CanvasTexture(plate);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=2;
    return map;
  }
  function blockSurface(c,i,j){
    c.scale(4,4);c.translate(125,125);
    const r=sequence(4729+i*73+j*91);
    c.fillStyle=['#494f57','#42484d','#484e58','#515861'][(i+3*j)%4];c.fillRect(-125,-125,250,250);
    c.fillStyle='#69758a';c.fillRect(-106,-106,212,212);
    c.fillStyle='#9ca2ae';c.fillRect(-104,-104,208,208);
    c.fillStyle='#484e57';c.fillRect(-100,-100,200,200);
    for(let k=0;k<4;k++){
      const line=(k%2?i:j);
      if(line===1||line===2){
        c.fillStyle=line===1?'#685d5b':'#465157';c.fillRect(-96,108,192,8);
        c.fillStyle='#c9e7da';c.fillRect(-80,111,13,.8);c.fillRect(-77,109,2,5);
      }
      c.fillStyle='#393e54';c.fillRect(-106,106,212,1.5);
      c.fillStyle='#a49779';c.fillRect(-101,109,202,.6);
      c.fillStyle=line%2?'#9a9385':'#7d878b';c.fillRect(-101,124.25,202,.8);
      for(let a=-94;a<95;a+=15){
        c.fillStyle='#bec0cc';c.fillRect(a,116.6,8,.64);
      }
      c.fillStyle='#e1ded9';
      for(let a=-123;a<-106;a+=2)c.fillRect(a,97,1.3,7);
      for(let a=107;a<125;a+=2)c.fillRect(a,97,1.3,7);
      c.fillRect(-124,94,17,1);
      c.fillRect(-87,113,7,.7);c.fillRect(-87,120,7,.7);
      c.fillRect(-88,112,2,2.7);c.fillRect(-88,119,2,2.7);
      c.fillStyle='#52596c';
      for(let a=-96;a<98;a+=7)c.fillRect(a,99,.27,5);
      c.rotate(PI/2);
    }
    for(let k=0;k<1600;k++){
      c.fillStyle=r()<.56?'#16203415':'#cadee914';
      c.fillRect(r()*250-125,r()*250-125,.65,.72);
    }
  }
  const road=texture(2048,2048,c=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      c.save();c.translate(i*512,j*512);c.scale(.512,.512);blockSurface(c,i,j);c.restore();
    }
  });
  road.offset.set(.125,.125);
  function defenseRoads(x,z){
    const i=round((x-ox)/(k*step)),j=round((z-oz)/(k*step));
    const roads=[];
    const candidates=[
      [-4,-2],[2,-4],[3,4],[-3,4],[-5,1],[1,5],[4,-1],[-1,-5],
      [-6,3],[6,-3],[3,-6],[-3,6],[-6,-3],[6,3],[-3,-6],[3,6],
      [-8,0],[8,0],[0,-8],[0,8]
    ];
    for(const [dx,dz] of candidates){
      const u=i+dx+.5,v=j+dz;
      if(arterials.includes(i+dx)||trainLines.includes(v)||trainLines.includes(v-1))continue;
      if(civicSites.some(([a,b])=>u===a+.5&&v>=b&&v<=b+1))continue;
      const basin=nearestRiver(u);
      if([v-.5,v,v+.5].some(h=>abs(u-basin.at(h))-basin.half(h)<.48))continue;
      if(abs(relief(u,v-.5)-relief(u,v+.5))>15)continue;
      roads.push({x:ox+k*step*u,z:oz+k*step*v,dir:dz>0?-1:1});
      if(roads.length===4)break;
    }
    return roads;
  }
  function elevation(x,z){
    return slopeHeight((x-ox)/(k*step),(z-oz)/(k*step))*k;
  }
  function slopeHeight(i,j){
    const a=floor(i*2)*.5,b=floor(j*2)*.5;
    const u=(i-a)*2,v=(j-b)*2;
    if(u+v<=1)return (1-u-v)*relief(a,b)+u*relief(a+.5,b)+v*relief(a,b+.5);
    return (u+v-1)*relief(a+.5,b+.5)+(1-u)*relief(a,b+.5)+(1-v)*relief(a+.5,b);
  }
  const divisions=248;
  const ground=new THREE.PlaneGeometry(1,1,divisions,divisions);
  const earthColor=new THREE.BufferAttribute(new Float32Array(ground.attributes.position.count*3),3);
  ground.setAttribute('color',earthColor);
  const land=new THREE.Mesh(ground,new THREE.MeshLambertMaterial({map:road,vertexColors:true,flatShading:false}));
  const canopy=texture(512,512,c=>{
    const r=sequence(70521);
    const layer=document.createElement('canvas');
    for(const [size,alpha] of [[8,1],[23,.52],[78,.36],[183,.39],[489,.36]]){
      layer.width=layer.height=size;
      const pen=layer.getContext('2d'),field=pen.createImageData(size,size);
      for(let n=0;n<field.data.length;n+=4){
        const v=round(r()*255);
        field.data[n]=field.data[n+1]=field.data[n+2]=v;field.data[n+3]=255;
      }
      pen.putImageData(field,0,0);c.globalAlpha=alpha;
      c.drawImage(layer,0,0,512,512);
    }
  });
  canopy.colorSpace=THREE.NoColorSpace;
  land.material.onBeforeCompile=s=>{
    s.uniforms.canopyNoise={value:canopy};
    s.vertexShader='varying float ridge; varying float slope;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridge=position.y; slope=1.0-normal.y;');
    s.fragmentShader='uniform sampler2D canopyNoise; varying float ridge; varying float slope;\n'+s.fragmentShader.replace('#include <color_fragment>','').replace('#include <map_fragment>',`
      vec4 tex=texture2D(map,vMapUv);
      vec2 p=vMapUv*.53;
      float undergrowth=texture2D(canopyNoise,p).r;
      float crown=texture2D(canopyNoise,p.yx*1.93+vec2(.8,.23)).r;
      float stone=smoothstep(.17,.43,slope+ridge*.00045+undergrowth*.26-.14);
      vec3 green=vColor.rgb*mix(.42,1.34,smoothstep(.24,.76,undergrowth));
      vec3 terrain=mix(green,vec3(.175,.177,.182),stone)*(.61+crown*.83);
      diffuseColor*=mix(tex,vec4(terrain,1.),smoothstep(4.,26.,ridge));
    `);
  };
  land.userData.weatherSurface=true;land.frustumCulled=false;land.receiveShadow=true;land.castShadow=true;
  group.add(land);
  let terrainI=1e5,terrainJ=1e5;
  function groundAt(ci,cj){
    if(abs(ci-terrainI)<7&&abs(cj-terrainJ)<7)return;
    terrainI=ci;terrainJ=cj;
    const {position,uv}=ground.attributes;
    const c=new THREE.Color(),dark=new THREE.Color(place.dark),green=new THREE.Color(place.green);
    const rock=new THREE.Color(regionID===7?0x878984:0x737982);
    dark.lerp(rock,.15);green.lerp(rock,.62);
    for(let a=0,t=0;a<=divisions;a++)for(let b=0;b<=divisions;b++,t++){
      const i=ci+(b-divisions*.5)*.5,j=cj+(a-divisions*.5)*.5;
      const z=oz+j*step,x=ox+i*step,h=relief(i,j);
      position.setXYZ(t,x,h,z);uv.setXY(t,i*.25,-j*.25);
      if(h<.35){earthColor.setXYZ(t,dark.r,dark.g,dark.b);continue}
      c.copy(dark).lerp(green,.44+.17*cos(i+j*3.2)+.26*sin(i*6.3+j*.5)).lerp(rock,min(.88,max(0,h/397-.48)*1.57));
      earthColor.setXYZ(t,c.r,c.g,c.b);
    }
    position.needsUpdate=uv.needsUpdate=earthColor.needsUpdate=true;
    ground.computeVertexNormals();
  }

  const all=[], box=new THREE.BoxGeometry(), crown=new THREE.OctahedronGeometry(.7);
  box.setIndex(Array.from(box.index.array).filter((v,n)=>n<18||n>=24));
  function batch(limit,geometry=box,params={},cast=false,unlit=false){
    const material=unlit?new THREE.MeshBasicMaterial(params):new THREE.MeshLambertMaterial(params);
    const mesh=new THREE.InstancedMesh(geometry,material,limit);
    mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=cast;mesh.receiveShadow=!unlit;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(limit*3),3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    const b={mesh,m:mesh.instanceMatrix.array,c:mesh.instanceColor.array};
    all.push(b);return b;
  }
  const blocks=batch(20000,box,{},true), details=batch(55000), foliage=batch(41500,crown);
  const lights=batch(46500,box,{},false,true), shards=batch(12000,crown);
  const cars=batch(7900),carLights=batch(9400,box,{},false,true);
  lights.mesh.material.color.setHex(0x8c8c8c);
  carLights.mesh.material.color.setHex(0xb8b5b4);
  const drums=batch(3600,new THREE.CylinderGeometry(.46,.5,1,10));
  const neonTime={value:0};
  function bloom(limit){
    const b=batch(limit,new THREE.PlaneGeometry(1,1),{},false,true);
    b.mesh.material=new THREE.ShaderMaterial({
      transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,uniforms:{time:neonTime},
      vertexShader:`
        uniform float time;
        varying vec3 tint;
        varying vec2 q;
        void main(){
          vec4 v=modelViewMatrix*instanceMatrix[3];
          vec2 span=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
          float glow=.23+.018*sin(instanceMatrix[3].x*.013+time*1.6);
          tint=instanceColor*glow*(1.-smoothstep(3150.,5040.,-v.z));
          q=position.xy*2.;
          v.xy+=position.xy*span*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*v;
        }
      `,
      fragmentShader:`
        varying vec3 tint;
        varying vec2 q;
        void main(){
          float d=dot(q,q);
          float halo=.44*exp(-5.9*d)+.48*exp(-62.*d)+.10*exp(-18.*abs(q.y)-3.*abs(q.x));
          gl_FragColor=vec4(tint,halo*(1.-smoothstep(.62,1.,d)));
        }
      `
    });
    return b;
  }
  const corona=bloom(11000),trail=bloom(3300);
  const neon=[0x94a9b4,0xac8680,0xc7af8b,0x7f849a,0x89a6a5,0xab7964];
  const throat=[0xc9d4d8,0xdac6bc,0xc8b598,0xcacbca,0xb7d5d2,0xdec6af];
  const arterials=[-17,-12,-3,2,17],avenues=[],trainLines=[];
  for(let n=-6;n<=6;n++){
    avenues.push(-5+n*27);
    trainLines.push(5+n*27);
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const center=side*(35+i*26);
    arterials.push(center-7,center+7);
  }
  const roofs=[false,true].map(helipad=>batch(8300,box,{map:texture(256,256,c=>{
    c.fillStyle='#d9dcea';c.fillRect(0,0,256,256);
    c.strokeStyle='#a3abc5';c.lineWidth=1;
    for(let n=0;n<256;n+=32){c.strokeRect(n,0,32,256);c.strokeRect(0,n,256,32);}
    c.strokeStyle='#f4f8ff';c.lineWidth=5;c.strokeRect(3,3,250,250);
    c.strokeStyle='#77849c';c.lineWidth=3;c.strokeRect(8,8,240,240);
    if(helipad){
      c.fillStyle='#7c8a95';c.fillRect(20,20,216,216);
      c.strokeStyle='#fff2b9';c.lineWidth=7;
      c.beginPath();c.arc(128,128,86,0,PI*2);c.stroke();
      c.fillStyle='#fff';c.fillRect(87,77,15,100);c.fillRect(154,77,15,100);c.fillRect(90,119,77,15);
    }else{
      c.fillStyle='#596983';c.fillRect(32,125,142,6);c.fillRect(161,40,9,84);
      c.fillStyle='#fafbfd';c.fillRect(32,124,142,3);c.fillRect(160,40,4,84);
      c.fillStyle='#677993';c.fillRect(185,43,32,53);
      c.fillStyle='#b9c5d7';for(let y=45;y<96;y+=8)c.fillRect(187,y,28,3);
    }
  })}));
  const walls=[];
  function facade(idx,rows,cols,style){
    const w=cols*20,h=rows*20;
    function paint(c,night){
      const r=sequence(idx*7321+9);
      c.fillStyle=night?'#000000':['#85919b','#707f89','#89939c','#687888','#80909b'][style];
      c.fillRect(0,0,w,h);
      for(let y=0;y<rows;y++){
        const rowLit=r()<.08;
        const wall=y*20;
        c.fillStyle=night?'#000000':(style===2?'#8498b0':'#354866');
        c.fillRect(0,wall,w,2);
        for(let x=0;x<cols;x++){
          const left=x*20;
          if((style===2&&x%4===0)||(style===4&&x>cols-3))continue;
          const warm=r()<(style===2?.73:.29), on=rowLit||r()<[.46,.29,.48,.4,.35][style];
          const inset=[2,1,4,1,3][style];
          const bar=[10,15,9,16,9][style];
          c.fillStyle=night?'#000000':'#333f59';c.fillRect(left+inset-1,wall+2,21-inset*2,bar+1);
          const lit=r();
          const cold=['#6ce2ff','#79bfff','#ef8fcc','#68dbf5','#b398ff'][style];
          c.fillStyle=on?(warm?(lit>.6?'#ffdfb0':'#f79556'):(lit>.7?'#aff3ff':cold)):
            night?'#000000':(lit<.47?'#394952':lit>.83?'#53616b':'#3d474f');
          c.fillRect(left+inset,wall+3,19-inset*2,bar);
          if(on){
            c.fillStyle=night?'#472d2580':'#54445c55';
            c.fillRect(left+inset,wall+3,19-inset*2,2+r()*4);
          }
          if(style===1||style===3){
            c.fillStyle=night?'#000000':'#26334b';c.fillRect(left,wall,1,20);
          }
        }
      }
      const falloff=c.createLinearGradient(0,0,0,h);
      falloff.addColorStop(0,night?'#00000000':'#d2dce352');
      falloff.addColorStop(.26,'#0e1a3300');
      falloff.addColorStop(1,night?'#08063044':'#1e22289c');
      c.fillStyle=falloff;c.fillRect(0,0,w,h);
    }
    const map=texture(w,h,c=>paint(c,false));
    const emissiveMap=texture(w,h,c=>paint(c,true));
    walls.push(batch(3200,box,{map,emissiveMap,emissive:0xfffaff,emissiveIntensity:.26},true));
  }
  [[5,8,0],[7,9,2],[9,10,4],[10,10,1],[12,11,0],[15,9,3],[18,10,4],[22,11,1],[27,11,3],[30,10,0]].forEach((a,i)=>facade(i,...a));
  const colors=new Map(),swatch=new THREE.Color(),axisY=new THREE.Vector3(0,1,0);
  function tint(code){
    if(!colors.has(code)){
      swatch.setHex(code);
      colors.set(code,[swatch.r,swatch.g,swatch.b]);
    }
    return colors.get(code);
  }
  // Retain warm pin lights while keeping the streets in the same slate-grey value range.
  const urbanColors=new Map();
  function cityColor(code){
    if(!urbanColors.has(code)){
      const [r,g,b]=tint(code),grey=.214*r+.712*g+.074*b;
      urbanColors.set(code,[.75*grey+.19*r,.78*grey+.19*g,.84*grey+.19*b]);
    }
    return urbanColors.get(code);
  }
  function part(parent,b,x,y,z,w,h,d,color,rotation){
    const m=new Float32Array(16);
    if(rotation) m.set(rotation);else {m[0]=w;m[5]=h;m[10]=d;}
    m[12]=x;m[13]=y;m[14]=z;m[15]=1;
    const light=scene.userData.night&&(b===lights||b===corona);
    parent.push({b,m,c:light?tint(color):cityColor(color),slot:-1});
  }
  function beam(p,x,y,z,X,Y,Z,r,color){
    const dir=new THREE.Vector3(X-x,Y-y,Z-z),len=dir.length();
    const q=new THREE.Quaternion().setFromUnitVectors(axisY,dir.normalize());
    const m=new THREE.Matrix4().makeRotationFromQuaternion(q).scale(new THREE.Vector3(r,len,r));
    part(p,details,(x+X)/2,(y+Y)/2,(z+Z)/2,0,0,0,color,m.elements);
  }
  function tokyoTower(p,x,z){
    const vermilion=0xff5120, chalk=0xfff6ea,beamRed=0xf83b13;
    const rings=[[0,49],[35,35],[72,24],[110,17],[143,12],[157,11],[201,8],[245,5],[262,4],[279,3]];
    for(let i=0;i<rings.length-1;i++){
      const [h,r]=rings[i],[H,R]=rings[i+1], color=i===6?chalk:vermilion;
      for(let a of [-1,1])for(let b of [-1,1]){
        beam(p,x+a*r,h,z+b*r,x+a*R,H,z+b*R,max(1.3,5-i*.45),color);
        const n=i<4?2:1;
        for(let j=0;j<n;j++){
          const ra=r+(R-r)*j/n, rb=r+(R-r)*(j+1)/n, ha=h+(H-h)*j/n,hb=h+(H-h)*(j+1)/n;
          beam(p,x+a*ra,ha,z+b*ra,x-a*rb,hb,z+b*rb,i<4?1.8:1.3,color);
          beam(p,x+a*ra,ha,z+b*ra,x+a*rb,hb,z-b*rb,i<4?1.8:1.3,color);
        }
      }
      for(const sign of [-1,1]){
        part(p,details,x,H,z+sign*R,2*R,2,2,color);
        part(p,details,x+sign*R,H,z,2,2,2*R,color);
      }
    }
    for(const [y,r] of [[147,54],[248,28]]){
      part(p,blocks,x,y,z,r,14,r,0x473a40);
      part(p,details,x,y-7,z,r+2,4,r+2,chalk);
      part(p,details,x,y+7,z,r+2,4,r+2,beamRed);
      part(p,lights,x,y,z,r+.5,5,r+.5,0xffcf72);
      for(const s of [-1,1])for(let j=-2;j<=2;j++){
        part(p,details,x+s*r/2,y,z+j*r/5,2,12,1.5,chalk);
        part(p,details,x+j*r/5,y,z+s*r/2,1.5,12,2,chalk);
      }
    }
    for(let i=0;i<7;i++){
      const w=7-i*.78;
      part(p,details,x,282+i*8,z,w,8.1,w,i%2?chalk:beamRed);
    }
    part(p,lights,x,335,z,3,3,3,0xff694d);
  }
  const districts=[
    [0x93efff,0x7dd8f3,0x3c8b9d,0xb6e0de,0x4dbfda],
    [0xffc190,0xff8979,0xad684c,0xf8dfad,0xffb55d],
    [0xe0efff,0xccccfa,0x414e68,0xc5d6ee,0xb3caf2],
    [0xffc9d4,0xbfa1da,0x794763,0xe2bdbe,0xff7196],
    [0xaad1fc,0x819eeb,0x2a4468,0x97baf0,0x7e95ed]
  ];
  function building(p,x,z,w,d,h,r,palette){
    const f=min(9,max(0,floor((h-12)/23+r()*.66)));
    const mat=walls[f], c=r()>.51?palette[0]:palette[1];
    const curb=0x49576b,trim=r()>.55?palette[3]:palette[2];
    const roof=r()>.55?palette[3]:palette[2];
    const ledge=h>115&&r()<.51;
    const aw=w*(ledge?.76:1),ad=d*(ledge?.8:1);
    if(ledge){
      part(p,walls[1],x,18,z,w,34,d,c);
      part(p,details,x,35,z,w+1,3,d+1,trim);
    }
    part(p,blocks,x,3,z,w+1,5,d+1,curb);
    part(p,mat,x,h*.5+2,z,aw,h-4,ad,c);
    part(p,details,x,h,z,aw+1.7,2.6,ad+1.7,trim);
    const pad=h>130&&w%4===1;
    part(p,roofs[+pad],x,h+1.4,z,aw-3,1.2,ad-3,pad?0xd8d9da:roof);
    const height=5+r()*9;
    const cx=x-aw*(w%2?.24:.1),cz=z-ad*(d%2?.24:.13),style=w%3;
    if(!pad){
      if(style===0){
        part(p,drums,cx,h+1.8+height*.5,cz,14,height,14,0x6e7d97);
        part(p,drums,cx,h+2+height,cz,15,1.8,15,0xb5bbca);
      }else{
        const sw=aw*(style===1?.35:.22);
        part(p,details,cx,h+1.8+height*.5,cz,sw,height,ad*.34,0x64728c);
        part(p,details,cx,h+2+height,cz,sw+1,1.2,ad*.34+1,0xaab4c4);
      }
    }
    const vents=1+floor(r()*3);
    for(let i=0;!pad&&i<vents;i++){
      const px=x+aw*(i*.19-.2),pz=z+ad*.22;
      part(p,details,px,h+3.7,pz,aw*.15,4,ad*.16,0x61708d);
      part(p,details,px,h+5.85,pz,aw*.1,.9,ad*.09,0x2e3e56);
    }
    if(r()<.43){
      for(const s of [-1,1]){
        part(p,details,x+aw*.49*s,h*.5+2,z+ad*.495,2.5,h-3,2,trim);
        part(p,details,x+aw*.499,h*.5+2,z+ad*.49*s,2,h-3,2,trim);
      }
    }else if(r()<.72){
      part(p,details,x+aw*.47,h*.5+2,z-ad*.23,aw*.14,h-2,ad*.26,trim);
    }
    const tintIndex=(w+d)%neon.length;
    if(h>275){
      const color=throat[tintIndex];
      const lamp=neon[tintIndex];
      const size=(h>320?135:104);
      part(p,corona,x,h+8,z,size,size*.70,1,lamp);
      if((w+d)%3){
        const side=w%2===0?1:-1;
        part(p,lights,x+side*aw*.50,h*.71,z+ad*.48,4.8,h*.49,4.7,lamp);
        part(p,lights,x-side*aw*.49,h*.79,z-ad*.49,4,h*.27,4,color);
      }
      for(const y of [h*.39,h*.79])part(p,blocks,x,y,z,aw+3,5,ad+3,0x68738f);
      part(p,lights,x,h-4,z,aw+2.7,4.0,ad+2.7,color);
      if(w%3===1){
        for(const a of [-1,1])part(p,blocks,x+a*aw*.445,h*.61,z,aw*.085,h*.86,ad+1.2,0xa1b8cc);
      }
    }
    if(h>83&&r()<.51&&!pad){
      const y=h+height+2;
      part(p,details,cx,y+12,cz,1.5,25,1.5,0x5b5666);
      part(p,lights,cx,y+25,cz,2.5,2.4,2.5,0xff5b49);
    }
    if(h>69&&w%5===1){
      const sign=bladeSigns[tintIndex],height=min(154,h*.89);
      const side=w%2===0?1:-1,px=x+aw*.29*side,pz=z+(ad*.5+3)*side;
      part(p,sign,px,h*.55,pz,height*.30,height,7,0xffffff);
      part(p,lights,x+aw*.5+1,11,z,4,7,ad*.77,throat[tintIndex]);
      part(p,corona,px,h*.55,pz+side*5,height*1.57,height*2.2,1,neon[tintIndex]);
    }
    if(h>90&&d%7===0){
      const side=w%2===1?1:-1,level=h>190?h*.66:h+17,width=ad*.96;
      part(p,blocks,x+aw*.5*side,level,z,8,width*.63,width+2,0x222343);
      part(p,panels[tintIndex],x+(aw*.5+5)*side,level,z,5,width*.57,width,0xffffff);
      part(p,corona,x+(aw*.5+9)*side,level,z,width*2,width*1.5,1,neon[tintIndex]);
    }
    if(r()<.18&&!pad){
      part(p,details,x+aw*.22,h+4,z-ad*.27,aw*.27,12,2,0x364261);
      part(p,lights,x+aw*.22,h+5,z-ad*.27+1.1,aw*.21,3,.4,r()<.52?0xff8349:0x82deff);
    }
  }
  const ring=batch(380,new THREE.CylinderGeometry(.5,.47,1,36),{},false);
  const cranes=batch(4900,box,{},true);
  const field=batch(16,new THREE.CylinderGeometry(.5,.5,1,48),{map:texture(640,512,c=>{
    c.fillStyle='#bb533d';c.fillRect(0,0,640,512);
    for(let n=0;n<7;n++){
      c.strokeStyle='#f1baa3';c.lineWidth=2;c.beginPath();
      c.ellipse(320,256,312-9*n,250-8*n,0,0,2*PI);c.stroke();
    }
    c.beginPath();c.ellipse(320,256,251,196,0,0,2*PI);c.clip();
    c.fillStyle='#378162';c.fillRect(0,0,640,512);
    for(let j=0;j<5;j++){
      c.fillStyle='#509560';c.fillRect(115+j*82,0,41,512);
    }
    c.lineWidth=4;c.strokeStyle='#fcffda';c.strokeRect(117,145,406,222);
    c.strokeRect(117,193,60,126);c.strokeRect(463,193,60,126);
    c.strokeRect(117,220,21,72);c.strokeRect(502,220,21,72);
    c.beginPath();c.moveTo(320,145);c.lineTo(320,367);c.stroke();
    c.beginPath();c.arc(320,256,39,0,2*PI);c.stroke();
  })});
  const houseRoof=batch(4400,new THREE.CylinderGeometry(.2,.71,1,4,1,false,PI*.25));
  const river=batch(1300,box,{map:texture(256,256,c=>{
    const r=sequence(324114);c.fillStyle='#44545f';c.fillRect(0,0,256,256);
    for(let n=0;n<600;n++){
      c.fillStyle=n%12?'#b7bbc61a':'#c6cad04d';
      c.fillRect(r()*256,r()*256,r()*19+1,1+r()*1.4);
    }
  })});
  // Regional river courses are separate from the elevation field. Streets use its bank test too.
  const waterTint=[0xc4cdd3,0xb5c9d4,0xaabbd3,0xd4c4a8,0x9cbec8,0x90bcb4,0xcac2b8,0xa6cfc4];
  const mainCourse=[
    z=>1.28*sin(z*.35)+.62*sin(z*.59-1.2),
    z=>1.37*sin(z*.26-.1)-.41*cos(z*.53),
    z=>1.4*sin(z*.27+1.46)-1.08*sin(.46*z),
    z=>1.8*sin(z*.53-1.4)+.36*sin(1.25*z),
    z=>.86*sin(z*.61)+1.16*cos(z*.37+.42),
    z=>1.44*sin(z*.37-.71)+.67*sin(.74*z+.42),
    z=>1.03*cos(z*.38)+.34*sin(z*.97)+.7*sin(z*.17),
    z=>2.03*sin(z*.29-.83)-.63*cos(.68*z)
  ];
  const estuaries=[
    {at:z=>place.axis+mainCourse[regionID](z),
     half:z=>place.width*max(.57,1+.24*sin(z*.24+phase)+.18*cos(z*.51-phase)),tint:0xc0cacf},
    {at:z=>-7.1+1.31*sin(z*.4+.5-phase)+.48*sin(z*.79-.4*phase),
     half:z=>.64+.17*sin(z*.48+phase),tint:0xbfccca}
  ];
  for(const dir of [-1,1])for(let k=0;k<5;k++){
    const center=dir*(35+k*26),width=k%2?.64:1.42;
    estuaries.push({
      at:j=>center+2.8*sin(j*.29+center)+.41*cos(j*.85),
      half:j=>width+.18*sin(j*.57+center),
      tint:dir===1?0xbbc4c8:0xb9c4c7
    });
  }
  for(const basin of estuaries){
    const indices=[];
    const bands=[[-55,1.2,0xb8b896],[-17,2.2,0xccdcdd],[-8,5.6,0xffffff],[-4,5.6,0xd5dfe0],[0,1.2,0xbec5c7],[12,1.2,0xafbdc0],[45,1.2,basin.tint]];
    const count=bands.length*2+1;
    const size=count*1601;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(size*3),3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(size*2),2));
    geo.setAttribute('bank',new THREE.BufferAttribute(new Float32Array(size*2),2));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(size*3),3));
    for(let a=0;a<size;a++){
      const n=a%count;
      const band=n<bands.length?n:count-n-1;
      geo.attributes.color.setXYZ(a,...tint(n===bands.length?basin.tint:bands[band][2]));
      if(a<size-count&&n<count-1)indices.push(a,a+count,a+1,a+1,a+count,a+count+1);
    }
    geo.setIndex(indices);
    const mat=river.mesh.material.clone();mat.vertexColors=true;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.waveTime=neonTime;
      shader.vertexShader='attribute vec2 bank; varying vec2 shore;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n shore=bank;');
      shader.fragmentShader='uniform float waveTime; varying vec2 shore;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float t=waveTime;
        float z=shore.y*15.708;
        float d=shore.x;
        float glint=cos(.79*d+z*.82+1.13*t)*.27+sin(z*.69-.57*d+2.*t)*.37;
        float line=smoothstep(.27,1.,cos(z*2.+glint*.79+sin(t+d*.31)*.32));
        float gate=smoothstep(-.82,.78,sin(z*.256+.73));
        vec3 tint=mix(vec3(.21,.26,.29),vec3(.38,.27,.20),smoothstep(-.57,.55,cos(z*.19)));
        float reflected=(.18+line+.24*glint)*exp(-max(0.,d)*.041)*smoothstep(-2.,8.,d)*(.32+gate*.68);
        outgoingLight+=tint*(.08*reflected+.12*smoothstep(-14.,-9.,d)*(1.-smoothstep(-8.,-6.,d)));
        #include <opaque_fragment>
      `);
    };
    const mesh=new THREE.Mesh(geo,mat);
    mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
    basin.mesh=mesh;
    basin.tris=(count-1)*6;
    basin.rebuild=()=>{
      mat.color.setHex(waterTint[regionID]);
      if(basin!==estuaries[0])mat.color.lerp(swatch.setHex(0xb7c4c4),.52);
      basin.center=basin.at(0);
      const {position,uv,bank}=geo.attributes;
      for(let n=-800,a=0;n<=800;n++){
        const j=n/4,z=oz+j*step,mid=ox+basin.at(j)*step,half=basin.half(j)*step;
        for(let col=0;col<count;col++,a++){
          const row=col<bands.length?col:count-col-1;
          const q=col===bands.length?half:bands[row][0];
          const x=mid+(half-q)*(col<bands.length?-1:1);
          position.setXYZ(a,x,col===bands.length?1.2:bands[row][1],z);
          uv.setXY(a,x/220,j);bank.setXY(a,q,j);
        }
      }
      position.needsUpdate=uv.needsUpdate=bank.needsUpdate=true;
      geo.computeVertexNormals();
    };
    basin.rebuild();
  }
  function arena(q,x,z){
    part(q,blocks,x,6,z,448,14,440,0x818a9c);
    part(q,ring,x,35,z,432,53,368,0xb4bcd2);
    part(q,ring,x,56,z,446,13,378,0xe5dfc9);
    part(q,ring,x,62,z,416,3,347,0x424f74);
    for(let tier=0;tier<4;tier++)part(q,ring,x,63.5+tier,z,395-14*tier,1.5,329-14*tier,tier%2?0x8e3838:0xca6354);
    part(q,field,x,68,z,322,2,255,0xf2f6ff);
    for(let n=0;n<48;n++){
      const a=n*PI/24,u=cos(a),v=sin(a);
      beam(q,x+201*u,12,z+169*v,x+225*u,62,z+190*v,7,n%3?0xf0e4c4:0x415476);
      if(n%2===0)part(q,lights,x+214*u,63,z+182*v,7,2,7,0xffd394);
    }
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+a*171,v=z+b*143;
      part(q,cranes,u,54,v,5,101,5,0x98a8be);
      part(q,cranes,u,102,v,30,15,5,0x364562);
      part(q,corona,u,103,v,138,112,1,0x95daff);
      for(let j=-1;j<=1;j++)part(q,lights,u+j*9,103,v,7,9,6,0xfff8dc);
    }
    for(const a of [-1,1]){
      part(q,cranes,x+a*95,72,z,3,9,28,0xe4f7ff);
      part(q,cranes,x+a*125,24,z+163,66,21,25,0x545d75);
    }
  }
  function fountain(q,x,z){
    part(q,ring,x,6,z,118,9,118,0xe0d8cf);
    part(q,ring,x,10.5,z,103,2,103,0x45aebd);
    part(q,ring,x,14,z,48,8,48,0xaab4c2);
    part(q,ring,x,18,z,42,1,42,0x4dacc6);
    part(q,lights,x,37,z,6,39,6,0xbcf8ff);
    for(let n=0;n<12;n++){
      const u=cos(n*PI/6),v=sin(n*PI/6);
      const h=(n%2?43:34);
      beam(q,x+14*u,18,z+14*v,x+25*u,h,z+25*v,2,0xbbecff);
      beam(q,x+25*u,h,z+25*v,x+42*u,12,z+42*v,2,0x85bdea);
      part(q,lights,x+25*u,h,z+25*v,3,4,3,0xeaffff);
    }
  }
  function quay(q,x,z,sign){
    const orange=0xff7035;
    for(const a of [-1,1])for(const b of [-1,1]){
      beam(q,x+a*22,3,z+b*20,x+a*12,86,z+b*13,6,orange);
    }
    part(q,blocks,x,81,z,46,11,48,0x2a3c5b);
    part(q,cranes,x+sign*40,93,z,202,9,14,orange);
    part(q,cranes,x,115,z,11,54,12,orange);
    part(q,blocks,x-sign*42,92,z,33,24,26,0xcdb9a9);
    beam(q,x-sign*55,98,z,x,143,z,3,0xddd6c4);
    beam(q,x,143,z,x+sign*131,98,z,3,0xddd6c4);
    for(const s of [-1,1])part(q,details,x+sign*103,66,z+s*6,1.3,48,1.3,0x253044);
    part(q,cranes,x+sign*103,41,z,14,12,34,0xe5923a);
    part(q,lights,x,143,z,4,4,4,0xff4646);
  }
  function bridge(p,x,z,width,arch){
    const spans=ceil(width/90),span=width/spans;
    for(let n=0;n<spans;n++){
      const px=x-width*.5+span*(n+.5);
      part(p,blocks,px,25,z,span+.7,7,39,0x495470);
      part(p,lights,px,29,z,span+.7,1.1,1.7,0xe9bf75);
      for(const a of [-1,1])part(p,details,px,30,z+19*a,span+.7,4,2,0xc5d5e3);
    }
    for(const a of [-1,1]){
      const slope=new THREE.Matrix4().makeRotationZ(-a*.278).scale(new THREE.Vector3(100,6,39));
      part(p,blocks,x+a*(width*.5+47),12,z,0,0,0,0x52647c,slope.elements);
      part(p,blocks,x+a*(width*.5-13),12,z,12,25,37,0x667488);
    }
    for(const a of [-1,1]){
      const vz=z+19*a;
      if(!arch)continue;
      const color=regionID===1?0xff370f:regionID===2?0x63e2fd:regionID===4?0xe9d991:0xff613e;
      for(let b=-1;b<=1;b+=2){
        part(p,blocks,x+b*width*.28,22,z,14,37,39,0x465268);
        part(p,cranes,x+b*width*.28,65,vz,10,125,10,color);
        part(p,lights,x+b*width*.28,129,vz,5,4,5,0xffda8d);
      }
      const prev=t=>32+97*Math.sin(t*PI)**2;
      for(let j=-12;j<12;j++){
        const from=x+width*j/24,to=from+width/24;
        const h=prev(j/14),h2=prev((j+1)/14);
        beam(p,from,h,vz,to,h2,vz,4,color);
        if(j%2===0)part(p,details,from,h/2+15,vz,2,h-30,2,0xe2bb97);
      }
    }
  }

  function drawBlade(c,i){
    c.shadowBlur=0;
    const name=place.blades.split(' ')[i];
    const tone='#'+neon[i].toString(16).padStart(6,'0');
    c.fillStyle='#100d28';c.fillRect(0,0,128,384);
    c.strokeStyle=tone;c.lineWidth=9;c.shadowBlur=12;c.shadowColor=tone;
    c.strokeRect(7,6,114,372);c.fillStyle=tone;
    c.fillRect(23,19,82,14);c.fillRect(23,352,82,14);
    c.fillStyle='#fff8ea';c.font='900 86px "Hiragino Kaku Gothic ProN",sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(let k=0;k<2;k++)[...name].forEach((letter,n)=>c.fillText(letter,64,(n+.5)*302/name.length+46,100));
  }
  const bladeSigns=neon.map((_,i)=>batch(660,box,{map:texture(128,384,c=>drawBlade(c,i))},false,true));
  function drawPanel(c,i){
    c.shadowBlur=0;
    const name=place.panels.split(' ')[i];
    const tone='#'+neon[i].toString(16).padStart(6,'0'),g=c.createLinearGradient(0,0,380,185);
    g.addColorStop(0,tone);g.addColorStop(.4,'#141536');g.addColorStop(1,'#05143b');
    c.fillStyle=g;c.fillRect(0,0,384,216);
    c.fillStyle=tone;
    for(let n=0;n<8;n++)c.fillRect(282+n*12,23,8,24);
    c.fillStyle='white';c.font='900 83px "Hiragino Kaku Gothic ProN",sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.shadowBlur=18;c.shadowColor=tone;
    c.fillText(name,192,110,341);
    c.font='700 23px monospace';c.fillText(place.code+'   •   0'+(i+1),274,181);
    c.strokeStyle=tone;c.lineWidth=7;c.strokeRect(5,5,374,206);
    c.fillStyle='#ffffff25';for(let n=0;n<216;n+=6)c.fillRect(0,n,384,1);
  }
  const panels=neon.map((_,i)=>batch(570,box,{map:texture(384,216,c=>drawPanel(c,i))},false,true));
  for(const sign of [...bladeSigns,...panels])sign.mesh.material.color.setHex(0x9aa0a2);
  const glass=batch(430,new THREE.CylinderGeometry(.46,.5,1,18),{
    map:texture(1024,512,c=>{
      const r=sequence(781);
      for(let i=0;i<64;i++)for(let j=0;j<32;j++){
        c.fillStyle='#192f4e';c.fillRect(i*16,j*16,16,16);
        c.fillStyle=r()<.11?'#ffde94':(i%9<4?'#599bb3':'#477896');
        c.fillRect(i*16,j*16,15,14);
      }
    })
  },true);
  function spire(q,x,z){
    part(q,drums,x,12,z,151,25,151,0xd5dee1);
    part(q,glass,x,34,z,131,31,131,0xaac6e8);
    part(q,drums,x,50,z,120,5,120,0x77ceff);
    part(q,drums,x,160,z,18,227,18,0xe0e6eb);
    const levels=[[34,60],[107,38],[195,26],[276,20],[346,13],[384,7]];
    for(let s=1;s<levels.length;s++){
      const [h,r]=levels[s-1],[H,R]=levels[s];
      for(let n=0;n<8;n++){
        const a=PI*n/4,b=a+PI/4;
        beam(q,x+r*cos(a),h,z+r*sin(a),x+R*cos(a),H,z+R*sin(a),5,0xd4e2ea);
        beam(q,x+r*cos(a),h,z+r*sin(a),x+R*cos(b),H,z+R*sin(b),3,0x69c6eb);
        beam(q,x+r*cos(b),h,z+r*sin(b),x+R*cos(a),H,z+R*sin(a),2,0xa1b1be);
      }
      part(q,drums,x,H,z,R*2.25,6,R*2.25,0xa4c5de);
    }
    for(const [y,w] of [[261,91],[346,55]]){
      part(q,ring,x,y-8,z,w-7,16,w-7,0xe0e8ef);
      part(q,glass,x,y+7,z,w,17,w,0x79e8ff);
      part(q,ring,x,y+17,z,w+1,3,w+1,0xe8edff);
      for(let n=0;n<24;n++){
        const a=PI*n/12;
        part(q,lights,x+w*.49*cos(a),y+1,z+w*.49*sin(a),6,3,6,0x72eaff);
      }
    }
    for(let n=0;n<5;n++)part(q,drums,x,391+14*n,z,12-2*n,16,12-2*n,n%2?0x7694c3:0xd2ecff);
    part(q,lights,x,457,z,5,6,5,0xff4034);
  }
  function observation(q,x,z){
    part(q,blocks,x,6,z,165,11,102,0xc1c6ce);
    part(q,walls[0],x,18,z+54,111,29,42,0xeea57b);
    part(q,roofs[0],x,34,z+54,115,4,46,0xdfc997);
    const point=(a,r,offset=0)=>[x+.8*r*cos(a)+offset*.6,128+r*sin(a),z-.6*r*cos(a)+.8*offset];
    for(const s of [-1,1])for(const dir of [-1,1]){
      beam(q,x+s*72,8,z+dir*56,...point(0,0,dir*12),8,0xefa84c);
    }
    q.wheelStart=q.length;
    for(let n=0;n<32;n++){
      const a=n*PI/16,b=(n+1)*PI/16;
      const tint=[0xff6968,0xffb854,0x59dded,0xa195fc][floor(n/4)%4];
      for(const s of [-1,1])beam(q,...point(a,99,s*6),...point(b,99,s*6),3,0xddd6bd);
      beam(q,...point(a,83),...point(b,83),2,tint);
      beam(q,...point(a,99),...point(b,83),2,0xcfc7bc);
      if(n%2===0)beam(q,x,128,z,...point(a,99),1.9,0xe1dde1);
      const [u,y,v]=point(a,104);
      part(q,cranes,u,y,v,11,14,11,tint);
      part(q,lights,u,y+1,v,11.4,5,11.4,n%3?tint:0xffeec0);
      part(q,lights,...point(a,87),6,7,6,tint);
      if(n%4===0)part(q,corona,...point(a,98),64,64,1,tint);
    }
    q.wheelEnd=q.length;
    part(q,shards,x,128,z,35,35,35,0xda4b2e);
    part(q,lights,x+8,128,z+11,9,12,9,0xffd86d);
    part(q,corona,x,128,z,211,210,1,0x912bff);
  }
  const wheels=[];
  function turnWheels(t){
    const c=cos(.172*t),s=sin(.172*t);
    for(const lot of wheels){
      if(lot.dead||lot.collapse)continue;
      const q=lot.pieces;
      for(let i=q.wheelStart;i<q.wheelEnd;i++){
        const part=q[i],a=part.m,b=part.b.m,slot=part.slot*16;
        if(slot<0)continue;
        for(let j=part.b===details?0:12;j<=12;j+=4){
          const x=a[j]-(j===12?lot.x:0),y=a[j+1]-(j===12?128+lot.base:0),z=a[j+2]-(j===12?lot.z:0);
          const u=.8*x-.6*z,offset=(c-1)*u-s*y;
          b[slot+j]=a[j]+.8*offset;
          b[slot+j+1]=a[j+1]+(c-1)*y+s*u;
          b[slot+j+2]=a[j+2]-.6*offset;
        }
        part.b.mesh.instanceMatrix.addUpdateRange(slot,16);part.b.mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  function shrine(q,x,z){
    part(q,blocks,x,6,z,114,12,107,0x807878);
    for(let level=0;level<5;level++){
      const y=level*31+23,w=92-level*12;
      part(q,blocks,x,y,z,w,25,w,0xd2381f);
      part(q,lights,x,y,z,w+2,10,w+2,0xffb353);
      for(let a=-2;a<=2;a++)for(const side of [-1,1]){
        part(q,details,x+w*.245*a,y,z+side*w*.51,4,21,4,0xbb2d25);
        part(q,details,x+side*w*.51,y,z+w*.245*a,4,21,4,0xbb2d25);
      }
      part(q,details,x,y+8,z,w+36,5,w+36,0xfbbd56);
      part(q,houseRoof,x,y+18,z,w+35,15,w+35,0x22636a);
      for(const a of [-1,1])for(const b of [-1,1]){
        beam(q,x+a*(w*.5+4),y+11,z+b*(w*.5+4),x+a*(w*.5+24),y+16,z+b*(w*.5+24),3,0xdaa348);
      }
    }
    part(q,drums,x,184,z,4,40,4,0xd2a343);
    for(let n=0;n<5;n++)part(q,drums,x,174+5*n,z,17-2*n,3,17-2*n,0xffb643);
    for(const a of [-1,1])part(q,cranes,x+24*a,21,z+83,6,42,6,0xeb3826);
    for(const [y,w,col] of [[31,66,0xdf3621],[42,75,0xe33417],[46,83,0x213c4b]])part(q,details,x,y,z+83,w,5,7,col);
    for(let n=0;n<5;n++)part(q,details,x,2*n+2,z+71-n*5,41,4,6,0xe1dac6);
  }
  function pair(q,x,z){
    part(q,walls[1],x,15,z,190,29,119,0xb8d4de);
    part(q,roofs[0],x,31,z,193,4,121,0xc2d2e5);
    for(const side of [-1,1]){
      const a=x+side*55,b=z-side*16,h=235+side*42;
      part(q,glass,a,h*.5+18,b,76,h-24,76,side===1?0x91dffa:0xbcf8cb);
      for(let n=0;n<6;n++){
        const y=h*n/6+19;
        part(q,drums,a,y,b,79-.9*n,4,79-.9*n,0xc0d7db);
        for(let v=0;v<6;v++){
          const t=v*PI/3+n*.38;
          beam(q,a+39*cos(t),y,b+39*sin(t),a+39*cos(t+.38),y+h/6,b+39*sin(t+.38),3,0xc0d9db);
        }
      }
      part(q,drums,a,h+10,b,73,10,73,0xcdeaf4);
      part(q,drums,a,h+19,b,59,14,59,0x346c8f);
      part(q,drums,a,h+26,b,53,3,53,0x72a8bb);
      part(q,lights,a,h+28,b,5,4,5,0xff463e);
    }
    for(const y of [90,158]){
      part(q,blocks,x,y,z,102,20,25,0xadc7dd);
      part(q,lights,x,y,z,94,8,26,0x8ee6ff);
      for(let a=-2;a<=2;a++)part(q,details,x+a*12,y,z,2,19,28,0x66879e);
    }
  }
  function citadel(q,x,z){
    const warm=x<ox||z<oz,trim=warm?0xe3b47b:0x8ad6e6;
    part(q,blocks,x,9,z,183,18,178,0x636e7c);
    for(let i=0;i<4;i++){
      const y=18+i*116,w=144-i*26,d=w*.8;
      part(q,walls[6+i],x,y+58,z,w,116,d,warm?0xffc787:0x96e8ff);
      part(q,cranes,x,y+115,z,w+4,6,d+4,0xd5d7dc);
      part(q,lights,x,y+111,z,w+3,2,d+3,trim);
      for(const side of [-1,1]){
        part(q,details,x+w*.5*side,y+58,z,6,120,d*.24,0x9caebb);
        for(const sign of [-1,1]){
          const a=x+side*w*.48,b=z+sign*d*.48;
          part(q,cranes,a,y+58,b,8,118,8,trim);
          beam(q,a,y,b,x+side*(w*.48-10),y+128,z+sign*(d*.48-8),6,0xdce2e4);
          beam(q,a,y,b,x-side*w*.48,y+116,b,4,0x8ba6bd);
        }
      }
    }
    for(let level=0;level<4;level++){
      const w=55-level*11;
      part(q,cranes,x,489+level*16,z,w,16,w*.8,level%2?trim:0x365c7c);
      part(q,lights,x,496+level*16,z,w+1,3,w*.8+1,0xffde8a);
    }
    part(q,cranes,x,568,z,5,74,5,0xffefda);
    part(q,lights,x,606,z,6,7,6,0xff513e);
    part(q,corona,x,559,z,183,139,1,warm?0xff8444:0x0affff);
    part(q,panels[warm?2:0],x,282,z+46,100,60,5,0xffffff);
    part(q,corona,x,282,z+50,185,121,1,warm?0xff8444:0x0affff);
    part(q,bladeSigns[warm?2:0],x+63,200,z,6,216,61,0xffffff);
    for(let side of [-1,1]){
      part(q,walls[8],x+side*64,116,z-64,49,221,37,0xa1d9dc);
      part(q,roofs[0],x+side*64,228,z-64,53,6,41,0xe8d5ac);
    }
  }
  function refinery(q,x,z){
    part(q,blocks,x,20,z,173,41,99,0xae8581);
    for(let n=-2;n<=2;n++){
      part(q,houseRoof,x+n*35,45,z,34,17,104,0x7c8e95);
      part(q,lights,x+n*35,20,z+50,23,8,2,0xf9c458);
    }
    for(let s=-1;s<=1;s++){
      const a=x+56*s,b=z-28;
      for(let n=0;n<7;n++){
        part(q,drums,a,50+20*n,b,31-2*n,20,31-2*n,n%2?0xe8dcce:0xcd3e21);
      }
      part(q,drums,a,181,b,15,2,15,0x29363d);
      part(q,lights,a+9,182,b,3,5,3,0xffce51);
      for(let n=0;n<2;n++){
        const u=a+(n?13:-13);
        part(q,drums,u,16,z+74,24,29,24,0x8ea0ad);
        part(q,drums,u,31,z+74,25,3,25,0xc7e5ea);
      }
    }
    for(let n=0;n<2;n++)part(q,details,x,36+n*4,z+62,176,3,4,n?0xcb4b1b:0xf1ad2e);
  }
  function skyGarden(p,x,z,height,style){
    const glass=style===0?0x95e7ff:style===1?0xc9cde2:0xdcb6a9;
    const top=style===2?0xffbe88:0x8de3fa;
    const floors=style===1?4:3;
    const dz=style===2?15:0;
    let base=0;
    for(let t=0;t<floors;t++){
      const h=height/floors,w=61-t*(style===2?6:4),d=56-t*4;
      const a=x+(style===1?sin(t*1.7)*9:0),b=z+(t-1)*dz*.58;
      part(p,walls[6+(t+style)%4],a,base+h*.5,b,w,h,d,glass);
      part(p,blocks,a,base+h-1,b,w+4,6,d+4,0xc0c9d8);
      part(p,lights,a,base+h-6,b,w+2,2,d+2,top);
      if(style===2&&t<floors-1)for(let n=-1;n<2;n++)part(p,foliage,a+n*19,base+h+6,b-d*.45,18,19,14,0x528e6f);
      if(style===0)for(const side of [-1,1]){
        part(p,details,a+w*.5*side,base+h*.5,b,4,h,8,0xe6e7ed);
        beam(p,a+side*w*.47,base,b+d*.5,a-side*w*.45,base+h,b+d*.5,3,0xc6d3d9);
      }
      base+=h;
    }
    const ad=abs(round(x+z))%6,lit=neon[ad];
    part(p,drums,x,height+6,z,34,13,34,0x8f9cad);
    part(p,lights,x,height+7,z,36,6,36,lit);
    part(p,corona,x,height+12,z,192,108,1,lit);
    const face=style===2?-1:1;
    if(style===1)part(p,bladeSigns[ad],x+11,height*.74,z+28*face,21,height*.25,4,0x9fa7ad);
    part(p,corona,x+16,height*.78,z+52*face,124,223,1,lit);
    if(style===2)part(p,panels[ad],x+29*face,height*.52,z,5,29,49,0x9fa7ad);
    part(p,corona,x+51*face,height*.52,z,151,112,1,lit);
    if(style===0)part(p,lights,x-27*face,height*.5,z,2,height*.81,3,lit);
    if(style!==1){
      part(p,blocks,x,height+23,z,6,37,6,0x435578);
      part(p,lights,x,height+42,z,5,5,5,0xff6759);
    }
  }
  function transitHall(p,x,z){
    part(p,walls[2],x,22,z,193,43,156,0x90beda);
    part(p,blocks,x,45,z,204,5,165,0xe5e1d5);
    for(let n=-3;n<=3;n++){
      const u=x+n*26;
      part(p,blocks,u,50,z,20,12,151,0xe2e2df);
      part(p,details,u,58,z,15,4,119,0x58809b);
      part(p,lights,u,25,z+80,20,16,4,0xffdea6);
      part(p,details,u+11,24,z+86,4,48,18,0xece9ea);
    }
    part(p,lights,x,42,z+84,202,3,3,0xff9e44);
    part(p,details,x,2,z+96,216,2,18,0x9eb0c5);
  }
  function regionalTower(q,x,z){
    const hue=place.accent;
    if(regionID===1){
      for(let l=0;l<13;l++){
        const w=127-l*8;
        part(q,walls[l%2?1:4],x,21+l*35,z,w,36,w,0xf0cfac);
        part(q,blocks,x,38+l*35,z,w+1,3,w+1,0xe5d6c4);
      }
      for(const side of [-1,1])part(q,blocks,x+side*35,221,z,16,229,27,0xd6d3c4);
      part(q,lights,x,470,z,6,36,6,0x91ffff);
    }else if(regionID===2){
      part(q,blocks,x,21,z,165,40,153,0x97b3c2);
      part(q,drums,x,163,z,48,257,48,0xe2e2e3);
      for(let i=0;i<5;i++)part(q,drums,x,272+i*16,z,99+i*6,17,99+i*6,i%2?0xb4445f:0xdadbe9);
      part(q,glass,x,354,z,120,27,120,0xddeeff);
      for(let n=0;n<8;n++)part(q,blocks,x,375+n*19,z,13-n,20,13-n,n%2?0xb63539:0xe5e8ee);
      part(q,corona,x,360,z,155,106,1,0x47ecff);
    }else if(regionID===3){
      for(let i=0;i<4;i++)part(q,blocks,x,7+i*9,z,178-18*i,11,178-18*i,0xf1dec0);
      part(q,blocks,x,51,z,154,19,154,0xf7dfb5);
      part(q,blocks,x,178,z,38,248,38,0xfff6e4);
      for(let i=0;i<3;i++)part(q,blocks,x,302+i*7,z,54+i*10,9,54+i*10,0xffefc6);
      part(q,fireTop,x,352,z,46,55,46,0xffb621);
      part(q,corona,x,358,z,120,139,1,0xff9741);
    }else if(regionID===4){
      for(const s of [-1,1])for(const b of [-1,1]){
        const height=390+57*s+56*b;
        part(q,walls[9],x+s*31,height*.5,z+b*31,62,height,62,0x82daff);
        part(q,blocks,x+s*61,height*.5,z+b*61,6,height,6,0xe3f6ff);
        for(let n=0;n<3;n++){
          const y=height*n/3,Y=height*(n+1)/3;
          beam(q,x+63*s,y,z+63*b,x-63*s,Y,z+63*b,5,0xb4ecff);
          beam(q,x+63*s,y,z+63*b,x+63*s,Y,z-63*b,5,0xc7e7ff);
        }
      }
      for(let a=0;a<2;a++)part(q,blocks,x+26,532,z+11+28*a,5,115,5,0xb7d5fa);
    }else if(regionID===5){
      for(const a of [-1,0,1]){
        part(q,walls[9],x+a*80,148,z,58,297,105,0x84cedd);
        for(const b of [-1,1])part(q,blocks,x+a*80+28*b,148,z,6,298,114,0xedebd8);
      }
      part(q,blocks,x,304,z,301,18,120,0xdcdac6);
      part(q,blocks,x,315,z,283,5,111,0x588c55);
      part(q,lights,x,319,z+23,226,3,37,0x57ebff);
      for(let n=-6;n<=6;n++)part(q,foliage,x+n*20,324,z-32,25,32,24,0x438255);
    }else if(regionID===6){
      const sandstone=0xe9af68;
      for(const a of [-1,1])for(const b of [-1,1]){
        const u=x+a*62,v=z+b*41;
        part(q,drums,u,79,v,43,157,43,sandstone);
        part(q,drums,u,142,v,51,9,51,0xffdfb0);
        part(q,dome,u,161,v,42,51,42,0xa05c50);
      }
      for(const a of [-1,1])part(q,blocks,x+a*60,58,z,40,115,84,sandstone);
      part(q,blocks,x,115,z,176,24,104,sandstone);
      part(q,blocks,x,129,z,113,20,100,0xffcf94);
      part(q,dome,x,147,z,91,89,91,0xb85c3d);
      part(q,lights,x,197,z,5,22,5,0xffdb56);
    }else if(regionID===7){
      part(q,ring,x,43,z,185,84,157,0xe8e0cf);
      part(q,ring,x,89,z,202,10,174,0xc8ecf5);
      part(q,ring,x,95,z,122,7,99,0x329056);
      for(let n=0;n<30;n++){
        const a=n*PI/15;
        beam(q,x+80*cos(a),1,z+69*sin(a),x+99*cos(a),103,z+83*sin(a),6,0xf8ede2);
        part(q,lights,x+99*cos(a),104,z+83*sin(a),7,5,7,0xffdc56);
      }
    }else tokyoTower(q,x,z);
    part(q,corona,x,86,z,183,80,1,hue);
  }
  const fireTop=batch(110,flameGeometry(),{vertexColors:true},false,true);
  const dome=batch(640,new THREE.SphereGeometry(.5,12,7));
  function estate(q,x,z,r){
    const southeast=regionID===3||regionID===7;
    const h=(southeast?19:regionID===2?97:regionID===4?164:57)*(.68+.46*r());
    const roofs=[place.roof,0xd9aa83,0x715650,0x7787a5,0xd88551,0xb86545];
    for(let n=-1;n<=1;n++){
      const a=x+n*69,b=z+(n%2)*16,y=h*(.71+r()*.52);
      const d=southeast?120:61+round(r()*58),w=southeast?51:29+round(r()*20);
      part(q,walls[h>150?7:2],a,y*.5,b,w,y,d,regionID===2?0xd0e1ff:place.accent);
      part(q,blocks,a,y,b,w+2,3,d+3,southeast?place.roof:0xb0c1cd);
      if(southeast){
        for(const u of [-1,1])part(q,houseRoof,a,y+10,b+u*34,52,21,72,roofs[floor(r()*roofs.length)]);
      }else{
        part(q,blocks,a,y+8,b+28,18,15,39,0x9aa7a9);
        if(y>125)part(q,lights,a,y+16,b+29,2,3,2,0xff9e6c);
      }
    }
  }
  // Wall and roof share one atlas so a small building is a single ten-triangle instance.
  const unitHouse=box.clone(),houseUV=unitHouse.attributes.uv;
  for(let n=0;n<houseUV.count;n++)houseUV.setX(n,(houseUV.getX(n)+(n>=8&&n<12?1:0))*.5);
  const tenements=batch(110000,unitHouse,{map:texture(256,128,c=>{
    const r=sequence(379);
    c.fillStyle='#b7bcc1';c.fillRect(0,0,128,128);
    for(let y=0;y<4;y++){
      c.fillStyle='#767f88';c.fillRect(0,y*32+29,128,3);
      for(let x=0;x<6;x++){
        c.fillStyle=r()<.07?'#eddec1':r()<.5?'#586576':'#445361';
        c.fillRect(x*21+5,y*32+5,14,19);
        c.fillStyle='#bcc3ca';c.fillRect(x*21+11,y*32+5,1,18);
      }
    }
    c.fillStyle='#d6d7d5';c.fillRect(128,0,128,128);
    c.fillStyle='#818b98';c.fillRect(133,5,118,118);
    c.fillStyle='#b6bdc1';c.fillRect(135,7,116,116);
    for(let a=0;a<6;a++){
      c.fillStyle='#98a1a8';c.fillRect(134,16+18*a,117,1);
      c.fillRect(145+a*18,7,1,116);
    }
    c.fillStyle='#818c98';c.fillRect(150,30,35,52);
    c.fillStyle='#e2e2de';c.fillRect(147,25,33,50);
    c.fillStyle='#858c97';c.fillRect(152,29,22,17);
    c.fillStyle='#7c8592';c.fillRect(199,80,41,31);
    for(let n=0;n<2;n++){
      c.fillStyle='#c9ced0';c.fillRect(197+n*20,76,18,26);
      c.fillStyle='#6c7782';c.fillRect(200+n*20,79,12,13);
    }
  })},true);
  const roofColors=[0xe4e3de,0xb0b6bb,0x929ca7,0xd1c9bc,0x8b959c,0x9fabb2,0xc9c7c5,0xb1b6b9,0xddd3c7,0x808b93];
  function rowHouses(q,x,z,w,d,r,urban,lowRise){
    const across=2+floor(r()*2),rows=lowRise?3:2;
    const dy=d/rows,dx=w/across;
    let top=0;
    for(let a=0;a<across;a++)for(let b=0;b<rows;b++){
      const u=x-w*.5+dx*(a+.5)+r()*3-1.5,v=z-d*.5+dy*(b+.5)+r()*3-1.5;
      const sx=dx*(.76+.17*r()),sz=dy*(.71+.20*r());
      const h=(lowRise?7:11)+floor((lowRise?12:urban?39:23)*r()**1.65);
      const c=r()<.17?place.roof:roofColors[floor(r()*roofColors.length)];
      part(q,tenements,u,h*.5,v,sx,h,sz,c);
      if(r()<.23)part(q,details,u-.2*sx,h+1.4,v+.13*sz,sx*.34,3.4,sz*.39,0x9ca8b1);
      top=max(h,top);
    }
    return top;
  }
  const slabs=batch(14500,box);
  // Keep multi-block sites together on low ground, away from river banks and expressways.
  function sites(){
    const plots=[[-2,-4],[5,1],[1,-8],[-2,-2],[3,1],[0,3],[3,-8],[-2,2],[1,-4],[-2,6],[3,6],[0,8],[3,-1],[-2,-7],[1,1],[0,-2]];
    const picks=[];
    for(let k=0;k<plots.length&&picks.length<3;k++){
      const [x,z]=plots[(k+regionID*5)%plots.length];
      if(picks.some(([u,v])=>abs(x-u)<2&&abs(z-v)<2))continue;
      let clear=true;
      for(let u=x;u<=x+1;u++){
        const water=nearestRiver(u);
        for(let v=z-.5;v<=z+1.5;v+=.5){
          if(abs(u-water.at(v))-water.half(v)<.7||relief(u,v)>8){clear=false;break}
        }
      }
      if(clear)picks.push([x,z]);
    }
    return picks;
  }
  let civicSites=sites();
  const grid=new Map(), fallen=new Set(), active=new Set(),ruinedScenery=new Set();
  let stamp=0, anchorX=1e8,anchorZ=1e8,angle=0,clock=0;
  function fillDistrict(i,j){
    const key=i*2048+j;
    if(grid.has(key))return grid.get(key);
    const d=buildDistrict(i,j,key);
    for(let a=d.groundStart;a<d.p.length;a++){
      const m=d.p[a].m;
      m[13]+=slopeHeight((m[12]-ox)/step,(m[14]-oz)/step);
    }
    for(const l of d.lots){
      const u=(l.x-ox)/step,v=(l.z-oz)/step,w=.48*l.w/step,z=.48*l.d/step;
      l.base=max(slopeHeight(u,v),slopeHeight(u-w,v-z),slopeHeight(u+w,v-z),slopeHeight(u-w,v+z),slopeHeight(u+w,v+z));
      if(l.base>.05){
        for(const p of l.pieces)p.m[13]+=l.base;
        part(l.pieces,slabs,l.x,l.base*.5,l.z,l.w,l.base+1,l.d,0x797e82);
      }
      if(l.dead)l.broken=wreck(l);
    }
    indexScenery(d,key);
    return d;
  }
  // Stable IDs survive district eviction. Keep these separate from the evacuation loss count.
  function indexScenery(d,key){
    const {x,z,p}=d;
    const props=d.props=[];
    function add(type,px,pz,w,depth,h,pieces){
      if(!pieces.length)return;
      const id=key*8+type;
      const base=type>=4?slopeHeight((px-ox)/step,(pz-oz)/step):0;
      const l={scenery:true,type,id,x:px,z:pz,w,d:depth,h,pieces,base,seed:id^0x7331,stamp:0};
      props.push(l);
      if(ruinedScenery.has(id))settleScenery(l,true);
    }
    if(d.roadEnd)add(0,x+125,z,36,250,38,p.slice(0,d.roadEnd));
    if(d.groundStart>d.roadEnd){
      const rail=trainLines.includes(d.j);
      add(rail?1:2,x,z+125,250,36,rail?56:25,p.slice(d.roadEnd,d.groundStart));
    }
    if(d.bridge){
      const b=d.bridge;
      add(3,b.x,z+125,b.w,40,b.h,p.slice(b.start,b.end));
    }
    const groves=[];
    for(let i=d.groundStart;i<p.length;i++){
      const leaf=p[i];
      if(leaf.b!==foliage)continue;
      const m=leaf.m,q=(m[12]>x?1:0)+(m[14]>z?2:0),trunk=p[i-1];
      const grove=groves[q]??=[];
      if(trunk?.b===details&&trunk.m[12]===m[12]&&trunk.m[14]===m[14]&&trunk.m[0]===2)grove.push(trunk);
      grove.push(leaf);
    }
    groves.forEach((g,i)=>{
      let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
      for(const {m} of g){left=min(left,m[12]);right=max(right,m[12]);near=min(near,m[14]);far=max(far,m[14])}
      add(4+i,(left+right)*.5,(near+far)*.5,right-left+17,far-near+17,17,g);
    });
  }
  function settleScenery(l,dead){
    l.dead=dead;l.collapse=null;
    for(const p of l.pieces)p.gone=dead;
    l.broken=dead?debris(l):null;
  }
  function debris(l){
    const r=sequence(l.seed),pieces=[],{x,z,w,d,type,h}=l;
    if(type>=4){
      for(let n=0;n<l.pieces.length;n+=2){
        const m=l.pieces[n].m,u=m[12],v=m[14];
        const y=slopeHeight((u-ox)/step,(v-oz)/step);
        part(pieces,shards,u,y+1,v,14+r()*7,3+r()*3,14,0x211c23);
        if(n%4===0)beam(pieces,u,y,v,u+8*r()-4,y+5+8*r(),v-r()*5,2.4,0x322932);
      }
      return pieces;
    }
    const along=type!==0,length=along?w:d,span=length/ceil(length/65);
    const wreckage=(u,y,v,a,b,c,tilt,code)=>{
      const m=new THREE.Matrix4();
      if(along)m.makeRotationZ(tilt);else m.makeRotationX(-tilt);
      m.scale(new THREE.Vector3(along?a:c,b,along?c:a));
      part(pieces,blocks,x+(along?u:v),y,z+(along?v:u),0,0,0,code,m.elements);
    };
    for(let i=0;i<round(length/span);i++){
      const u=(i+.5)*span-length*.5;
      const end=abs(u)>length*.5-span,tilt=end?Math.sign(u)*.43:(r()-.5)*.4;
      const y=end?min(h*.4,16):3+r()*4;
      wreckage(u,y,r()*10-5,span*.89,6,32,tilt,0x41414b);
      const car=type===1;
      wreckage(u+3,y+(car?8:5),i%2?11:-9,car?span*.75:14,car?11:5,car?12:6,tilt+r()*.29,i%2?0x332d35:0x655d56);
      for(const side of [-1,1]){
        const a=x+(along?u:side*13),b=z+(along?side*13:u);
        part(pieces,shards,a,y,b,12,8+r()*12,13,0x36343c);
        beam(pieces,a,y,b,a+22*r()-11,y+4+10*r(),b+23*r()-12,2.4,0x242632);
      }
    }
    return pieces;
  }
  function buildDistrict(i,j,key){
    const x=ox+i*step,z=oz+j*step, r=sequence((i*1245577)^(j*417793)^43581^(regionID*31923));
    const p=[],lots=[];
    const district={p,lots,x,z,i,j,last:stamp};
    grid.set(key,district);
    const greenTree=i===0&&j===0;
    const zone=abs(floor(sin(i*.57+j*.41)*4+cos(j*.42-i*.12)*2))%districts.length;
    const palette=districts[zone];
    function tree(a,b){
      const h=11+10*r(),s=13+10*r();
      if(greenTree)part(p,details,a,h*.37,b,2,h*.74,2,0x50454a);
      part(p,foliage,a,h,b,s,s*1.15,s,[0x365950,0x426b61,0x506d5a,0x365863][floor(r()*4)]);
    }
    function lot(a,b,w,d,h,isTower){
      const pieces=[];
      if(isTower)regionalTower(pieces,a,b); else building(pieces,a,b,w,d,h,r,palette);
      record({x:a,z:b,w,d,h,pieces,seed:floor(r()*1e9),stamp:0,dead:false});
    }
    function record(l){
      l.id=key*16+lots.length;
      if(fallen.has(l.id))l.dead=true;
      lots.push(l);return l;
    }
    function custom(a,b,w,d,h,draw){
      const pieces=[];draw(pieces,a,b);
      const l={x:a,z:b,w,d,h,pieces,seed:floor(r()*1e9),stamp:0,dead:false};
      return record(l);
    }
    if(arterials.includes(i)){
      const bx=x+125;
      if(scene.userData.night){
        for(const s of [-1,1]){
          part(p,lights,bx+s*10,38,z,2,2,250,0xc67748);
          for(let v=-3;v<=3;v++){
            const size=7+abs((j*11+v*7)%19);
            part(p,lights,bx+s*10,39,z+v*35,6,3,size,s<0?0xffde79:0xff923a);
          }
          for(let v=-2;v<=2;v++)part(p,corona,bx+s*10,40,z+v*50,136,94,s<0?0xff9128:0xf45517);
        }
      }
      const blue=i===2||i===17||i===-12||abs(i)>23&&i%2;
      for(const a of [-1,1]){
        part(p,blocks,bx,17,z+a*62.5,10,34,8,0x68758d);
        part(p,details,bx,29,z+a*62.5,29,6,8,0x8893a7);
        part(p,details,bx+a*17,37,z,2,4,250,0x96a5b8);
        part(p,lights,bx+a*15.3,38,z,2.9,1.8,250,blue?0x76d4ec:0xff9928);
        part(p,lights,bx+a*8,36.55,z,2,.8,250,blue?0x88a5c1:a>0?0xff6a24:0xffc474);
        for(let l=0;l<4;l++)part(p,lights,bx+a*16.4,40,z+l*64-96,4,5,5,0xffdf96);
      }
      part(p,blocks,bx,33.7,z,36,4,250,0x555c64);
      part(p,lights,bx,36,z,1.8,1.1,250,blue?0x9bb7db:0xff9933);
    }
    district.roadEnd=p.length;
    if(trainLines.includes(j)){
      const rz=z+125;
      part(p,blocks,x,52,rz,250,5,34,0x7f92a9);
      for(const a of [-1,1]){
        part(p,blocks,x+a*61,25,rz,11,50,10,0x737e95);
        part(p,details,x,55,rz+a*8,250,3,9,0x303b52);
        part(p,details,x,56,rz+a*17,250,4,2,0xd1ddea);
        part(p,lights,x+a*62,57,rz+a*17,16,2,2,0x8ae3fa);
      }
    }else if(avenues.includes(j)){
      const bz=z+125;
      if(scene.userData.night){
        for(const s of [-1,1]){
          part(p,lights,x,27,bz+s*11,250,2,2,0xc77743);
          for(let v=-3;v<=3;v++){
            const size=10+abs((i*17+v*5)%13);
            part(p,lights,x+v*35,28,bz+s*11,size,3,6,s<0?0xffeb96:0xff9638);
          }
          for(let v=-2;v<=2;v++)part(p,corona,x+v*50,28,bz+s*11,125,91,0xff8527);
        }
      }
      part(p,blocks,x,22,bz,250,6,36,0x535b61);
      part(p,lights,x,25.4,bz,250,1.2,2,0xffad35);
      for(const a of [-1,1]){
        part(p,details,x+57*a,9,bz,13,19,16,0x626f85);
        part(p,lights,x,26,bz+17*a,250,2,3,j===-5?0xff8b1c:0xc8d1dd);
        for(let l=0;l<5;l++)part(p,lights,x+l*52-96,28,bz+a*14,8,2.8,3,a===1?0xffdb8b:0xff7352);
      }
      if(arterials.includes(i)&&(i===2||abs(i+j)%5===1)){
        const bx=x+125;
        for(const s of [-1,1])for(const side of [-1,1]){
          for(let l=0;l<14;l++){
            const a=l*PI/28, b=(l+1)*PI/28;
            const x1=bx+s*(101-101*cos(a)),z1=bz+side*(101-101*sin(a));
            const x2=bx+s*(101-101*cos(b)),z2=bz+side*(101-101*sin(b));
            beam(p,x1,33-l*.8,z1,x2,33-(l+1)*.8,z2,10,0x51526a);
            part(p,lights,x1,38-l*.8,z1,5,2,5,0xffac33);
            if(scene.userData.night)part(p,lights,x1,39-l*.8,z1,8,3,8,0xffcd64);
          }
        }
      }
    }
    district.groundStart=p.length;
    const hill=relief(i,j);
    const edge=max(relief(i-.5,j-.5),relief(i+.5,j-.5),relief(i-.5,j+.5),relief(i+.5,j+.5));
    if(hill>25||edge>53){
      const terraces=hill<95&&r()<(regionID===7?.85:.36);
      if(terraces)for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const u=x+a*63+r()*13-6,v=z+b*65+r()*13-6;
        const h=slopeHeight((u-ox)/step,(v-oz)/step);
        if(r()<.37||h>117)continue;
        const height=11+r()*15,w=19+19*r(),d=22+23*r();
        custom(u,v,w,d,height,q=>{
          part(q,tenements,u,height*.5,v,w,height,d,r()<.51?place.roof:0xbdb9b1);
          part(q,details,u+w*.25,height+1.5,v,w*.31,3,d*.36,0xadb0ab);
        });
      }
      const clumps=terraces?5:8;
      for(let a=0;a<clumps;a++){
        const u=x+r()*step-125,v=z+r()*step-125;
        const h=slopeHeight((u-ox)/step,(v-oz)/step);
        if(h<4||h>317&&r()>.36)continue;
        for(let n=0;n<3;n++){
          const w=8+r()*17;
          part(p,foliage,u+r()*34-17,w*.18,v+r()*34-17,w,w*.67,w,r()>.47?place.dark:place.green);
        }
      }
      return district;
    }
    const site=civicSites.findIndex(([u,v])=>i>=u&&i<=u+1&&j>=v&&j<=v+1);
    const start=site>=0&&i===civicSites[site][0],front=site>=0&&j===civicSites[site][1];
    if(site===0){
      if(start&&front)custom(x+125,z+125,448,417,104,arena);
      return district;
    }
    if(site===1){
      part(p,details,x,1.2,z,250,2.6,250,0xa2a8b9);
      const cx=x+(start?125:-125),cz=z+(front?125:-125);
      if(start&&front)custom(cx,cz,115,115,56,fountain);
      const sx=start?-1:1,sz=front?-1:1;
      for(let n=0;n<2;n++){
        const px=cx+sx*90,pz=cz+sz*90;
        part(p,details,n?px:cx+sx*31,3,n?cz+sz*31:pz,n?87:42,1,n?42:87,0xbfc4cd);
        part(p,details,n?px:cx+sx*31,3.9,n?cz+sz*31:pz,n?81:36,1,n?36:81,0x49adcb);
      }
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){
        const px=cx+sx*(a?194:89),pz=cz+sz*(b?194:89);
        if(a+b===0)continue;
        part(p,details,px,3,pz,84,1,84,0x4f755d);
        for(let d=-1;d<=1;d++)for(let k=-1;k<=1;k++)tree(px+d*31,pz+k*31);
      }
      for(let n=1;n<8;n++){
        part(p,lights,cx+sx*140,6,cz+sz*n*29,3,6,3,0xffbf63);
        part(p,lights,cx+sx*n*29,6,cz+sz*140,3,6,3,0xffbf63);
      }
      return district;
    }
    if(site===2){
      const dx=start?1:-1,dz=front?1:-1;
      part(p,details,x,1,z,250,2,250,0x8095a9);
      const hub=custom(x,z,193,195,57,q=>{
        part(q,walls[0],x,20,z,192,41,192,0xa1bedf);
        part(q,cranes,x,43,z,201,7,199,0xdfd8c8);
        part(q,details,x,47,z,190,4,190,0x68788f);
        part(q,drums,x+dx*42,52,z+dz*42,73,15,73,0x93dbf4);
        for(const a of [-1,1]){
          part(q,lights,x+a*97,28,z,3,5,189,0xff995a);
          part(q,lights,x,28,z+a*97,189,5,3,0x68daff);
        }
        part(q,cranes,x+dx*82,29,z+dz*40,87,26,21,0x94b6cf);
        part(q,cranes,x+dx*40,29,z+dz*82,21,26,87,0x94b6cf);
      });
      const residence=custom(x-dx*35,z-dz*35,82,87,206,q=>{
        for(let tier=0;tier<3;tier++){
          const h=70+tier*60;
          part(q,walls[1],x-dx*35,h,z-dz*35,84-6*tier,61,86-6*tier,0x98c6ec);
          part(q,cranes,x-dx*35,h+30,z-dz*35,90-6*tier,5,92-6*tier,0xe0daca);
        }
        for(let t=0;t<8;t++)part(q,details,x-dx*35,56+t*21,z-dz*35,88-1.8*t,2,89-1.8*t,0xd8d3be);
        part(q,cranes,x-dx*35,225,z-dz*35,27,12,23,0xabbcd5);
        for(let n=0;n<2;n++){
          const px=n?x+dx*45:x-dx*35,pz=n?z-dz*35:z+dz*45;
          part(q,cranes,px,132,pz,n?160:19,16,n?19:160,0x78a7c3);
          part(q,lights,px,134,pz,n?160:20,3,n?20:160,0xffd890);
        }
      });
      hub.pieces.major=true;hub.dependent=residence;return district;
    }
    const basin=nearestRiver(i),middle=basin.at(j);
    const side=i<middle?1:-1;
    const gap=(abs(i-middle)-basin.half(j))*step;
    const bank=v=>ox+step*(basin.at(v)-side*basin.half(v));
    const clearance=min(...[j-.5,j,j+.5].map(v=>(bank(v)-x)*side));
    if(clearance<110){
      if(i===round(middle)){
        const cross=j+.5;
        const flagship=j%27===0;
        const local=(j%27+27)%27===(i>0?14:11);
        if(flagship||local||basin.half(cross)<1&&(j%27+27)%27===17){
          const b=district.bridge={x:ox+basin.at(cross)*step,w:2*step*basin.half(cross)+84,start:p.length,h:flagship?129:30};
          bridge(p,b.x,z+125,b.w,flagship);
          b.end=p.length;
        }
        for(const sign of [-1,1])for(let m=-2;m<=2;m++){
          const u=j+m/5;
          const edge=ox+step*(basin.at(u)+sign*basin.half(u));
          part(p,details,edge+sign*12,9,z+m*50,2,12,2,0x667584);
          const lamp=(i+j)%3===0?0x35dbfa:0xffae6e;
          part(p,lights,edge+sign*12,16,z+m*50,4.5,4,4.5,lamp);
          if(m%2===0)part(p,corona,edge+sign*10,16,z+m*50,58,44,1,lamp);
        }
        if(i>0&&abs(j)%7===2){
          const pier=ox+middle*step+(j%2?-66:66);
          custom(pier,z,73,170,43,(q,u,v)=>{
            part(q,blocks,u,9,v,72,16,170,0x203556);
            const ferry=j<0;
            part(q,cranes,u,17,v,65,5,163,ferry?0x879aa3:0x983c30);
            part(q,cranes,u,29,v-52,61,24,31,0xbcc0c0);
            part(q,lights,u,31,v-36,58,5,2,0xffdd9a);
            if(ferry){
              part(q,blocks,u,26,v+12,56,15,106,0xa9aca9);
              part(q,details,u,28,v+12,57,7,99,0x32476c);
              part(q,details,u,36,v+8,46,5,82,0xe7f5fd);
              for(const a of [-1,1])part(q,drums,u+a*14,44,v+23,14,16,14,0xc0452d);
            }else for(let k=0;k<4;k++)for(let n=0;n<3;n++)part(q,cranes,u+20*(n-1),24,v-20+26*k,17,13,24,[0x51728b,0xb86044,0xd9a057][(n+k)%3]);
          });
        }
      }
      if(gap>-140){
        part(p,details,x,.48,z,250,.85,250,i>0?0x6f8594:0x4a7558);
        for(let m=0;m<13;m++){
          const d=r()-.5,b=bank(j+d)-side*(31+r()*58);
          if(abs(b-x)<123)tree(b,z+d*step);
        }
        if(i>0&&clearance>-62){
          const u=x-83*side;
          for(let m=0;m<4;m++){
            const v=z-90+54*m;
            part(p,details,u,1.3,v,56,1,2,0xdcdcb1);
            if(r()<.5)part(p,details,u,6,v+18,36,11,17,[0x476fa5,0xe7a144,0xd76935][m%3]);
          }
        }
        if(clearance>8&&abs(j)%3!==0){
          const u=x-67*side;
          if(i>0&&j%4===0)custom(u,z,48,58,142,(q,a,b)=>quay(q,a,b,side));
          else for(const dir of [-1,1])lot(u,z+dir*47,43,65,45+floor(r()*44),false);
        }
      }
      return district;
    }
    const port=i>0&&clearance<345;
    if(port&&j%5!==0&&r()<.46){
      part(p,details,x,.7,z,209,1.6,211,0x444f6c);
      if(r()<.38)custom(x+side*65,z+27,48,58,142,(q,a,b)=>quay(q,a,b,side));
      else for(const n of [-1,0,1]){
        custom(x+side*57,z+61*n,42,42,43,(q,a,b)=>{
          part(q,drums,a,19,b,46,40,46,0xabb1bd);
          part(q,drums,a,34,b,48,7,48,0xc84d34);
          part(q,drums,a,40,b,45,6,45,0xc4d5d9);
          part(q,lights,a,44,b,3,2,3,0xff8846);
        });
      }
      custom(x-side*45,z-46,106,91,45,(q,a,b)=>{
        part(q,blocks,a,20,b,105,40,91,0x8ba0b5);
        part(q,roofs[0],a,42,b,110,5,96,0x8199ad);
        for(let n=0;n<4;n++)part(q,lights,a-38+24*n,12,b+46,15,11,2,0xffc778);
      });
      for(let n=0;n<4;n++)for(let l=0;l<3;l++)part(p,details,x-side*41+30*n-46,10,z+19+l*30,24,19,25,[0xb26346,0xd8a755,0x446d91,0x2f5762][floor(r()*4)]);
      return district;
    }
    const signatureHeight=[335,482,513,389,588,359,212,115][regionID];
    if(regionID&&((i===4&&j===-3)||(i===21&&j===-14))){
      custom(x,z,168,156,signatureHeight,regionalTower);return district;
    }
    const far=max(abs(i),abs(j))>18;
    const groupID=abs((i*41+j*71)^((i+j)*31));
    const remote=far&&groupID%68===4?[citadel,observation,shrine,spire,pair,refinery][(abs(i+3*j)+floor(groupID/68))%6]:null;
    const candidate=remote?remote:i===-4&&j===-4||i===15&&j===-9?citadel:
      i===5&&j===-1||i===-18&&j===14?observation:
      i===6&&j===0||i===-13&&j===12?shrine:
      i===3&&j===-2||i===-15&&j===8||i===8&&j===-13?spire:
      i===0&&j===-3||i===-15&&j===-11?pair:
      (i===9||i===14||i===-6)&&abs(j)%4===3?refinery:null;
    const landmark=candidate===shrine&&![0,2,4].includes(regionID)?pair:candidate;
    if(landmark){
      const pink=landmark===shrine;
      part(p,details,x,1,z,208,2,208,pink?0x416753:landmark===observation?0x748c93:0x81889e);
      if(pink){
        part(p,river,x-72,2,z-39,51,2,100,0x5dfeeb);
        part(p,details,x,2,z+67,42,2,67,0xb5ada6);
      }
      const [w,d,h]=landmark===citadel?[184,174,609]:landmark===shrine?[130,131,201]:landmark===observation?[177,127,237]:
        landmark===spire?[136,136,457]:landmark===pair?[185,113,303]:[177,133,181];
      const lot=custom(x,z,w,d,h,landmark);
      const scale=landmark===shrine?.68:landmark===observation?1:.44+r()*.31;
      lot.w*=scale;lot.d*=scale;lot.h*=scale;
      for(const {m} of lot.pieces){
        for(let a=0;a<12;a++)m[a]*=scale;
        m[12]=x+(m[12]-x)*scale;m[13]*=scale;m[14]=z+(m[14]-z)*scale;
      }
      for(let a=-1;a<=1;a+=2)for(let n=-3;n<=3;n++){
        const u=x+90*a,v=z+n*27;
        tree(u,v);
        if(pink){
          part(p,foliage,u,30,v,39,30,43,n%2?0xffb4c4:0xe5879e);
          part(p,foliage,u+9,34,v-8,24,22,23,0xffddcf);
        }
      }
      return district;
    }
    if(regionID&&(i||j)&&r()<[0,.035,.104,.069,.094,.062,.079,.072][regionID]){
      custom(x,z,184,159,[0,78,113,38,177,76,76,38][regionID],(q,a,b)=>estate(q,a,b,r));
      return district;
    }
    const suburb=sin(i*.5+j*.36+phase)*cos(j*.35)>.44||((i<-10||i>17)&&cos(j*.65+i*.36)>.23);
    const districtCore=!suburb&&(i>=1&&i<=4&&j>=-6&&j< -3||sin(i*.84+j*.23)>.53);
    part(p,details,x,.54,z,210,1.1,210,0x515962);
    if(trainLines.includes(j)&&i%7===0){
      custom(x,z,204,179,60,transitHall);return district;
    }
    const core=(i===5&&j===3)||(i===-3&&j===-6)||(i===7&&j===-6)||(i===3&&j===2)||
      (i===1&&j===-5)||(i===8&&j===-3)||(i===-2&&j===2)||(i===13&&j===-2)||
      (!suburb&&districtCore&&(abs(i*73+j*13)%17===4));
    if(core){
      const style=abs(i*7+j)%3;
      const h=round((244+93*r())*place.skyline);
      custom(x-49,z-43,83,83,h+42,(q,u,v)=>skyGarden(q,u,v,h,style));
      custom(x+48,z+45,83,83,h*.65+42,(q,u,v)=>skyGarden(q,u,v,h*.65,(style+1)%3));
      lot(x-48,z+50,65,56,round(65+r()*66),false);
      lot(x+48,z-51,62,59,round(61+r()*83),false);
      return district;
    }
    const tower=regionID===0&&i===0&&j===0;
    const plaza=i===9&&j===0;
    const green=(i===0&&j===0)||(!plaza&&r()<.034);
    if(green){
      part(p,details,x,1.15,z,200,.4,200,zone===1?0x618450:0x386948);
      for(const a of [-1,1]){
        part(p,details,x+a*62,1.44,z,8,.2,200,0x9c9892);
        part(p,details,x,1.44,z+a*62,200,.2,8,0x9c9892);
      }
      for(let a=0;a<32;a++){
        const u=186*r()-93,v=186*r()-93;
        if(tower&&abs(u)<60&&abs(v)<60)continue;
        tree(x+u,z+v);
        if(regionID===0&&(zone===1||zone===3))part(p,foliage,x+u,18,z+v,19,13,23,zone===1?0xbe8450:0xcaa2aa);
      }
      if(tower){
        part(p,details,x,1.6,z,109,1.3,109,0x81777f);
        lot(x,z,100,100,signatureHeight,true);
      }
    }else if(plaza){
      part(p,details,x,1.18,z,199,.3,199,0x667492);
      for(let a=-5;a<=5;a++){
        part(p,details,x+a*18,1.38,z,.6,.1,198,0x828595);
        part(p,details,x,1.38,z+a*18,198,.1,.6,0x828595);
      }
      for(let a=-5;a<=5;a++)tree(x-91,z+a*17);
    }else{
      const cutsX=(r()-.5)*35,cutsZ=(r()-.5)*30;
      const upmarket=!suburb&&r()<(districtCore?.63:.14)*place.skyline;
      for(const a of [-1,1])for(const b of [-1,1]){
        const width=103-a*cutsX,depth=103-b*cutsZ;
        const u=x+cutsX+a*(width+5)*.5,v=z+cutsZ+b*(depth+5)*.5;
        const tower=upmarket&&r()<(districtCore?.29:.095)*place.skyline;
        if(tower||!suburb&&r()<(upmarket?.47:.16)){
          const w=34+floor(r()*min(29,width-43)),d=31+floor(r()*min(34,depth-42));
          const h=round(place.skyline*(tower?145+150*r():34+(upmarket?75:46)*r()));
          lot(u,v,w,d,h,false);
          const side=width*.5-w*.5;
          if(side>16){
            for(const n of [-1,1]){
              const h=11+21*r();
              custom(u+a*(width+w)*.25,v+depth*n*.24,side*.72,depth*.37,h,(q,px,pz)=>{
                part(q,tenements,px,h*.5,pz,side*.72,h,depth*.37,roofColors[floor(r()*roofColors.length)]);
              });
            }
          }
        }else{
          const pieces=[],h=rowHouses(pieces,u,v,width-3,depth-3,r,upmarket,suburb);
          record({x:u,z:v,w:width-3,d:depth-3,h,pieces,seed:floor(r()*1e9),stamp:0,dead:false});
        }
      }
      if(r()<.35)for(let k=0;k<6;k++)tree(x+104,z-84+33*k);
    }
    for(const a of [-1,1]){
      const px=x+101*a,pz=z+94*a;
      part(p,details,px,7,pz,1,12,1,0x39485d);
      part(p,lights,px,13,pz,2.4,2,2.4,0xffce77);
      const u=x+74*(r()*2-1),v=z+114*a;
      part(p,details,u,1.8,v,9.4,3.6,4.4,[0x768aa5,0xbd6d65,0x8a989f,0xd2b47b][floor(4*r())]);
      part(p,details,u,3.8,v,5,1,4.2,0x37435a);
      part(p,lights,u+4.75*a,1.8,v,.4,.9,3.5,0xffdb85);
    }
    return district;
  }
  function wreck(lot){
    const r=sequence(lot.seed),p=[];
    const {x,z,w,d}=lot;
    part(p,details,x,2,z,w+3,3,d+3,0x262936);
    for(let i=0;i<(w>115?38:14);i++){
      const u=x+(r()-.5)*w,v=z+(r()-.5)*d,size=10+r()*21;
      part(p,shards,u,2+r()*4,v,size,8+r()*21,size*.86,i%2?0x3f4151:0x5a535a);
      if(i<3&&lot.h>104){
        const height=14+r()*min(47,lot.h*.12);
        part(p,blocks,u,height*.5,v,size*.6,height,size*.47,0x4d4e5a);
        beam(p,u,height,v,u+r()*18-9,height+8+r()*8,v+r()*18-9,2,0x242738);
      }
      if(i<3)beam(p,u,3,v,u+r()*24-12,13+r()*15,v+r()*24-12,1.4,0x1b1b28);
    }
    if(lot.base)for(const piece of p)piece.m[13]+=lot.base;
    return p;
  }
  function install(parts,far=false,level=0){
    for(let i=0;i<parts.length;i++){
      const a=parts[i],b=a.b,n=b.mesh.count;
      if(a.gone){a.slot=-1;continue}
      if(far&&b!==lights&&!b.mesh.castShadow){a.slot=-1;continue;}
      if(level&&b===details&&i>4&&!parts.major){a.slot=-1;continue;}
      if(level===2&&b===blocks&&i===0&&a.m[5]<7){a.slot=-1;continue;}
      if(level===2&&(b===drums||(i>3&&b===details))){a.slot=-1;continue;}
      if(n>=b.m.length/16){a.slot=-1;continue;}
      b.mesh.count++;a.slot=n;b.m.set(a.m,n*16);b.c.set(a.c,n*3);
    }
  }
  function send(b){
    const mesh=b.mesh;
    if(!mesh.count)return;
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true;
    }
  }
  // Beyond the combat strip, batch small roofs directly, retaining full districts
  // on rivers, transit corridors and any block touched by combat.
  function outskirts(i,j,key){
    if(arterials.includes(i)||trainLines.includes(j)||avenues.includes(j))return false;
    const basin=nearestRiver(i);
    if(abs(i-basin.at(j))<basin.half(j)+.93)return false;
    const old=grid.get(key);
    if(old&&old.lots.some(l=>l.dead||l.collapse))return false;
    if(!old&&fallen.size)for(let a=0;a<16;a++)if(fallen.has(key*16+a))return false;
    if(old&&old.props.some(l=>l.dead||l.collapse))return false;
    if(relief(i,j)>25)return true;
    const seed=(i*1245577)^(j*417793)^43581^(regionID*31923),r=sequence(seed);
    const rise=sin(i*.84+j*.23)>.53&&r()>.44;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const x=ox+i*step+a*69+r()*12-6,z=oz+j*step+b*69+r()*12-6;
      const tower=rise&&r()>.78;
      const h=tower?(82+158*r())*place.skyline:9+32*r()*r();
      const y=slopeHeight((x-ox)/step,(z-oz)/step);
      if(y>30)continue;
      const w=tower?32:48+9*r();
      vehicle(tenements,x,y+h*.47,z,w,h,w+6,roofColors[floor(r()*roofColors.length)]);
    }
    return true;
  }
  let view=.61;
  function refresh(){
    stamp++;wheels.length=0;
    for(const b of all)b.mesh.count=0;
    const ci=round((anchorX-ox)/step),cj=round((anchorZ-oz)/step);
    groundAt(ci,cj);
    const right=cos(angle+PI/4),forward=sin(angle+PI/4);
    const w=800/view+276,h=450/view+194;
    const radius=Math.hypot(w,(h+205)/pitch);
    const n=Math.ceil(radius/(k*step))+1;
    for(const b of estuaries){
      b.mesh.visible=abs(b.center-ci)<n+7;
      if(!b.mesh.visible)continue;
      const start=4*max(0,cj-n-1+200);
      b.mesh.geometry.setDrawRange(start*b.tris,(n+1)*8*b.tris);
    }
    for(let i=ci-n;i<=ci+n;i++)for(let j=cj-n;j<=cj+n;j++){
      const dx=(ox+i*step-anchorX)*k,dz=(oz+j*step-anchorZ)*k;
      if(dx*dx+dz*dz>radius*radius)continue;
      const u=abs(dx*right-dz*forward),v=(dx*forward+dz*right)*pitch;
      if(u>w||v<-h||v>h+205)continue;
      if((u>2190||abs(v)>1400)&&outskirts(i,j,i*2048+j))continue;
      const d=fillDistrict(i,j);
      const level=view>.92?0:view>.72?1:2;
      d.last=stamp;
      install(d.p,false,d.lots.length&&d.p.length<50&&view<.82&&!trainLines.includes(d.j)?1:0);
      for(const l of d.props){
        l.stamp=stamp;
        if(l.dead)install(l.broken);
      }
      for(const l of d.lots){
        l.stamp=stamp;
        if(l.pieces.wheelStart&&!l.dead)wheels.push(l);
        const pieces=l.dead?l.broken:l.pieces;
        install(pieces,false,(pieces.length>17||l.dead||l.w>90||l.h>325)?0:level);
      }
    }
    for(const b of all)send(b);
    if(grid.size>2580)for(const [key,d] of grid){
      if(d.last<stamp-1&&(abs(d.x-anchorX)>8010||abs(d.z-anchorZ)>8010||(grid.size>3900&&d.last<stamp-6))&&!d.lots.some(l=>l.collapse)&&!d.props.some(l=>l.collapse))grid.delete(key);
    }
  }
  function target(gx,gy,radius=350){
    const [px,pz]=unproject(325+(gx-325)/k,350+(gy-350)/k);
    const range=radius/k,reach=range+step*.5;
    let aim=null,best=Infinity;
    const i0=ceil((px-ox-reach)/step),i1=floor((px-ox+reach)/step);
    const j0=ceil((pz-oz-reach)/step),j1=floor((pz-oz+reach)/step);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      for(const l of fillDistrict(i,j).lots){
        if(l.dead||l.collapse)continue;
        const dist=Math.hypot(l.x-px,l.z-pz);
        if(dist>range)continue;
        const score=abs(dist-range*.64)-.24*min(l.h,360)-.08*(l.w+l.d);
        if(score>=best)continue;
        const [x,y]=project(l.x,l.z);
        aim=[325+(x-325)*k,350+(y-350)*k];best=score;
      }
    }
    return aim;
  }
  function destroy(x,y,r){
    x=325+(x-325)/k;y=350+(y-350)/k;r=(r||30)/k;
    const [px,pz]=unproject(x,y),hits=[];
    const radius=max(1,r||30);
    const reach=radius+364;
    const i0=ceil((px-ox-reach)/step),i1=floor((px-ox+reach)/step);
    const j0=ceil((pz-oz-reach)/step),j1=floor((pz-oz+reach)/step);
    for(const craft of craftPositions){
      const dx=craft.x-px,dz=craft.z-pz;
      if(dx*dx+dz*dz<=(radius+20)**2&&!sunk.has(craft.id))sunk.set(craft.id,clock);
    }
    function damageProps(d){
      for(const l of d.props){
        if(l.dead||l.collapse)continue;
        const dx=l.x-px,dz=l.z-pz;
        if(max(0,abs(dx)-l.w*.5)**2+max(0,abs(dz)-l.d*.5)**2<=radius*radius)fracture(l,dx,dz);
      }
    }
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const d=fillDistrict(i,j);
      damageProps(d);
      for(const l of d.lots){
        if(l.dead||l.collapse)continue;
        const dx=l.x-px,dz=l.z-pz;
        if(max(0,abs(dx)-l.w*.5)**2+max(0,abs(dz)-l.d*.5)**2>radius*radius)continue;
        fracture(l,dx,dz);
        if(l.dependent&&!l.dependent.collapse&&!l.dependent.dead)fracture(l.dependent,dx,dz);
        const [gx,gy]=project(l.x,l.z);
        hits.push([325+(gx-325)*k,350+(gy-350)*k,(l.base+l.h)*k,max(l.w,l.d)*k]);
      }
    }
    // A bridge's owning district can be several blocks from the approach ramp.
    for(let j=j0;j<=j1;j++){
      if(abs(oz+j*step+125-pz)>radius+24)continue;
      for(const basin of estuaries){
        const i=round(basin.at(j));
        if(i>=i0&&i<=i1||abs(ox+i*step-px)>radius+1160)continue;
        const d=fillDistrict(i,j);
        if(d.bridge)damageProps(d);
      }
    }
    if(hits.length)charcoal(px,pz,radius);
    return hits;
  }
  const craters=[],scarLimit=256;
  const scarPlane=new THREE.PlaneGeometry(2,2);
  scarPlane.rotateX(-PI/2);
  const scorch=new THREE.InstancedMesh(scarPlane,new THREE.ShaderMaterial({
    uniforms:{time:neonTime,noiseMap:{value:canopy}},
    transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
    vertexShader:`
      varying vec2 p,seed;
      varying float age;
      uniform float time;
      void main(){
        p=position.xz;
        seed=instanceMatrix[3].xz*.0023;
        age=max(0.,time-instanceColor.r);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p,seed;
      varying float age;
      uniform sampler2D noiseMap;
      void main(){
        float spread=.82+.18*smoothstep(0.,.26,age);
        vec2 q=p/spread;
        float rock=texture2D(noiseMap,q*.91+seed).r;
        float grit=texture2D(noiseMap,q.yx*2.21-seed).r;
        float r=length(q)+.44*(rock-.5)+.18*(grit-.5);
        if(r>=1.)discard;
        float ash=1.-smoothstep(.57,1.,r);
        float crest=abs(r-.655);
        float rim=1.-smoothstep(.01,.12,crest);
        float cracks=smoothstep(.48,.58,rock*.43+grit*.57);
        float glow=(.12+.91*cracks+.13*sin(age*7.+rock*42.))*(1.-smoothstep(4.,24.,age));
        float core=rim*glow+.62*smoothstep(.58,.67,grit)*ash*glow;
        vec3 tint=vec3(.006,.009,.014)*(.64+grit)+vec3(.084,.058,.044)*rim*rock;
        tint+=vec3(1.15,.22,.018)*core+vec3(1.,.62,.11)*smoothstep(.62,1.,core);
        gl_FragColor=vec4(tint,ash*min(1.,age*8.));
      }`
  }),scarLimit);
  scorch.setColorAt(0,swatch);scorch.count=0;scorch.renderOrder=-11;
  scorch.frustumCulled=false;group.add(scorch);
  const ashMatrix=new THREE.Matrix4();
  function charcoal(x,z,r){
    if(r<55)return;
    const basin=nearestRiver((x-ox)/step),v=(z-oz)/step;
    if(abs((x-ox)/step-basin.at(v))<basin.half(v))return;
    for(let i=craters.length-1;i>=0;i--){
      const [u,w,d]=craters[i];
      if((u-x)**2+(w-z)**2<(.57*max(r,d))**2&&r<1.4*d)return;
    }
    if(craters.length>=scarLimit)craters.shift();
    craters.push([x,z,min(830,r),clock]);
  }
  function scars(){
    scorch.count=0;
    for(const [x,z,r,t] of craters){
      if(max(abs(x-anchorX),abs(z-anchorZ))*k>1280/view+r*k)continue;
      const y=slopeHeight((x-ox)/step,(z-oz)/step);
      ashMatrix.makeScale(1.52*r,1,1.43*r);
      ashMatrix.setPosition(x,y+8.3,z);
      scorch.setMatrixAt(scorch.count,ashMatrix);
      scorch.setColorAt(scorch.count++,swatch.setRGB(t,0,0));
      // Slow fires follow the stored impact clock, even when a district streams back in.
      const age=clock-t,heat=rise(age,.15,1.3)*(1-rise(age,23,61));
      if(heat<=0)continue;
      const count=min(18,3+floor(r/31));
      for(let j=0;j<count;j++){
        const a=x+2.4*j,f=.54+.32*cos(j*5.8+z);
        const u=x+r*f*sin(a),v=z+r*f*cos(a);
        const h=(13+6*sin(clock*6+j)+4*sin(clock*9+j*.71))*heat;
        const ground=slopeHeight((u-ox)/step,(v-oz)/step);
        vehicle(fire,u,ground+6+h,v,h*1.34,h*2.3,h*1.45,0xffeb9a);
        if(j%3===0){
          const q=(age*.24+a)%1;
          const lift=q<0?q+1:q,w=heat*(27+53*lift)*(1-lift*lift);
          vehicle(dust,u+lift*109,ground+26+lift*168,v-lift*43,w,w*1.29,w,0x393342);
        }
      }
    }
    if(scorch.count)scorch.instanceMatrix.needsUpdate=scorch.instanceColor.needsUpdate=true;
  }
  const burns=[];
  const dust=batch(940,new THREE.IcosahedronGeometry(.5,0),{transparent:true,opacity:.48,depthWrite:false});
  function flameGeometry(){
    const geometry=new THREE.BufferGeometry(),pos=[],colors=[],index=[];
    const layers=[[0,.28,0,0xff5622],[.21,.56,0,0xffee7d],[.52,.32,.13,0xff8f09],[.78,.19,-.06,0xf13705],[1,.001,.21,0x992004]];
    for(let j=0;j<layers.length;j++){
      const [v,width,offset,color]=layers[j];
      for(let n=0;n<6;n++){
        const angle=n*PI/3+.27*j;
        pos.push(width*cos(angle)+offset,v-.5,width*sin(angle));
        colors.push(...tint(color));
        if(j===layers.length-1)continue;
        const a=j*6+n,b=j*6+(n+1)%6;
        index.push(a,a+6,b,b,a+6,b+6);
      }
    }
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(index);
    return geometry;
  }
  const fire=batch(1120,flameGeometry(),{vertexColors:true,transparent:true,opacity:.88,depthWrite:false},false,true);
  const embers=batch(990,crown,{},false,true);
  const fragments=batch(1150,crown);
  function fracture(l,dx,dz){
    const length=sqrt(dx*dx+dz*dz),phase=(l.seed%360)*PI/180;
    const sx=length>.05?dx/length:sin(phase),sz=length>.05?dz/length:cos(phase);
    const duration=.58+min(1.58,l.h*.00385);
    l.collapse={at:clock,duration,sx,sz};
    active.add(l);
    if(l.scenery){
      ruinedScenery.add(l.id);
      if(l.type>=4)return;
    }else fallen.add(l.id);
    burns.push({lot:l,at:clock,duration,phase,sx,sz,life:20+min(29,l.h*.082)+phase});
    if(burns.length>116)burns.shift();
  }
  function crumble(l,f){
    const {sx,sz}=l.collapse;
    const tall=min(1,l.h/max(145,max(l.w,l.d)*2.2));
    const tilt=(.22+1.02*tall)*f**1.8,jitter=2*sin(46*f)*sin(PI*f);
    const c=cos(tilt),s=sin(tilt),scale=1-(.85-.47*tall)*f*f;
    const sink=(l.h*.47+min(l.w,l.d)*.56)*f**4;
    for(const part of l.pieces){
      const a=part.m,d=part.b.m,n=part.slot*16;
      if(n<0)continue;
      if((part.b===corona||l.scenery&&part.b===lights)&&f>.15){
        d[n]=d[n+5]=d[n+10]=0;
        part.b.mesh.instanceMatrix.addUpdateRange(n,16);part.b.mesh.instanceMatrix.needsUpdate=true;
        continue;
      }
      for(let j=0;j<=12;j+=4){
        const pos=j===12,x=a[j]-(pos?l.x:0),y=(a[j+1]-(pos?l.base:0))*scale,z=a[j+2]-(pos?l.z:0);
        const lateral=x*sx+z*sz,offset=lateral*(c-1)+y*s;
        const split=pos?max(0,f-.42)**2*(19+43*tall):0;
        d[n+j]=a[j]+sx*offset+(pos?jitter+split*sin(a[j]*1.6):0);
        d[n+j+1]=y*c-lateral*s+(pos?l.base-sink:0);
        d[n+j+2]=a[j+2]+sz*offset-(pos?jitter+split*cos(a[j+2]):0);
      }
      part.b.mesh.instanceMatrix.addUpdateRange(n,16);part.b.mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function aftermath(t){
    for(let i=burns.length-1;i>=0;i--){
      const {lot,at,duration,sx,sz,life,phase}=burns[i],age=t-at;
      if(age>life){burns.splice(i,1);continue}
      if(lot.stamp!==stamp||age<0)continue;
      const {x,z,w,d,h,base}=lot,span=min(93,(w+d)*.38);
      const heat=min(1,age*3,(life-age)*.22)*(.47+min(.89,h*.0032));
      const sources=1+floor(phase*.4)+(h>99?2:0);
      for(let n=0;n<sources;n++){
        const a=phase+n*2.4,px=x+.54*span*sin(a),pz=z+.54*span*cos(a);
        const l=heat*(31+8*sin(a+15*t)+6*cos(11*t+n*1.9));
        const rise=(t*1.38+n*.39+phase)%1;
        vehicle(fire,px+sin(t*6+a)*2,base+8+l,pz,l,2*l,l,0xfffdef);
        vehicle(fire,px-6,base+10+l*.61,pz+4,l*.72,l*1.22,l*.8,n%2?0xffbe78:0xfff7bb);
        const size=(4.5-rise*2)*heat;
        vehicle(embers,px+rise*25,base+13+rise*76*heat,pz+6*cos(t*8+n),size,size*2,size,0xff8b2d);
      }
      if(h>170&&age<duration){
        const progress=age/duration,amount=sin(progress*PI);
        for(let j=0;j<9;j++){
          const f=(progress*1.68+j/9)%1;
          if(f>progress*1.68)continue;
          const a=j*2.4+phase,y=h*(.87-.73*f*f-.34*progress*progress);
          if(y<1)continue;
          const reach=span*(.65+2.8*f),out=h*progress*progress*.59;
          const dx=x+out*sx+reach*sin(a),dz=z+out*sz+reach*cos(a);
          vehicle(fragments,dx,base+y,dz,7+6*amount,8+6*amount,14,j%2?0xbebfc2:0x4f5261);
          vehicle(embers,dx+3,base+y+7,dz+3,5*amount,9*amount,4*amount,0xff9644);
        }
      }
      const smokeAge=age-duration*.56;
      for(let n=0;n<6;n++){
        const f=(age*.31+n/6+phase)%1;
        if(age<f*3.21)continue;
        const size=(32+73*f)*sqrt(max(0,heat))*(1-f*f);
        vehicle(dust,x+f*112+sin(phase+f*11)*14,base+28+f*236,z+cos(phase+f*8)*20-f*42,size,size*1.4,size,n%2?0x303441:0x494657);
      }
      if(smokeAge<=0||smokeAge>1.8)continue;
      const f=smokeAge/1.8,reach=(.46+1.38*sqrt(f))*span;
      const u=x+sx*h*.24,v=z+sz*h*.24;
      for(let n=0;n<8;n++){
        const a=phase+n*.7854,b=sin(a),c=cos(a),size=(21+46*sin(PI*f))*(1-f)*min(1,h/80);
        vehicle(dust,u+b*reach,base+12+33*f,v+c*reach,size*1.48,size,size*1.26,n%2?0x92857d:0x727072);
        const life=.69+.37*(sin(n*4+phase)+1),flight=smokeAge/life;
        if(flight>=1)continue;
        const chunk=6+4*cos(a);
        vehicle(fragments,u+b*span*flight*2,base+6+flight*(1-flight)*min(335,136+h*.6),v+c*span*flight*2,
          chunk,chunk*1.15,chunk,n%2?0x423c42:0x73768a);
      }
    }
    send(dust);send(fire);send(embers);send(fragments);
  }
  function vehicle(b,x,y,z,w,h,d,color){
    if(b.mesh.count>=b.m.length/16)return;
    const n=b.mesh.count++,a=n*16;
    const m=b.m;
    m[a]=w;m[a+2]=0;m[a+5]=h;m[a+8]=0;m[a+10]=d;m[a+12]=x;m[a+13]=y;m[a+14]=z;m[a+15]=1;
    b.c.set(tint(color),3*n);
  }
  const sunk=new Map(),craftPositions=[];
  function waterTraffic(cx,cz,t){
    craftPositions.length=0;
    for(const basin of estuaries){
      if(!basin.mesh.visible)continue;
      for(const dir of [-1,1]){
        const drift=t*dir*.29+dir*.93;
        const current=round(((cz-oz)/step-drift)/6.4);
        for(let n=current-4;n<=current+4;n++){
          const j=n*6.4+drift;
          const curve=u=>basin.at(u)+dir*basin.half(u)*.56;
          const id=estuaries.indexOf(basin)*20000+(dir===1?10000:0)+n+5000;
          const progress=sunk.has(id)?max(0,(t-sunk.get(id))/1.45):0;
          if(progress>=1)continue;
          const along=j-progress*dir*.385;
          const x=ox+curve(along)*step,z=oz+along*step;
          if(progress===0)craftPositions.push({id,x,z});
          if(abs(x-cx)>8670||abs(z-cz)>8670)continue;
          const a=Math.atan((curve(j+.04)-curve(j-.04))/.08);
          const c=cos(a)*dir,s=sin(a)*dir;
          const craft=(b,u,h,v,w,y,d,color)=>{
            if(b.mesh.count>=b.m.length/16)return;
            const m=b.m,idx=b.mesh.count*16;
            vehicle(b,x+c*u+s*v,h-progress*(23+v*.47),z+c*v-s*u,w,y,d,color);
            m[idx]=w*c;m[idx+2]=-w*s;m[idx+8]=d*s;m[idx+10]=d*c;
          };
          craft(cars,0,5,0,15,6,45,0x203250);
          craft(cars,0,9,0,15,4,43,0xd7e3ed);
          craft(cars,0,13,4,13,7,26,0x365279);
          craft(cars,0,18,4,13,2,26,0xb9c5de);
          craft(carLights,0,14,4,14,3,26,n%2===0?0x35ceff:0xffb775);
          craft(carLights,0,16,17,8,2,3,0xffffff);
          if(progress){
            vehicle(fire,x,13+progress*12,z,12,25*(1-progress),15,0xff9546);
            vehicle(embers,x,25+progress*41,z,5,9,5,0xffde6a);
            continue;
          }
          vehicle(trail,x,14,z,42,31,1,n%2===0?0x24c5ee:0xffac57);
          for(let i=0;i<4;i++){
            const q=i+((t%1)+1)%1;
            for(const sign of [-1,1])craft(carLights,sign*(5+3*q),1.7,-24-11*q,4.3-q*.78,.6,9,i<2?0x84c4e5:0x578caf);
          }
        }
      }
    }
  }
  function traffic(cx,cz,t){
    cars.mesh.count=carLights.mesh.count=trail.mesh.count=0;
    for(const i of arterials){
      const x=ox+i*step+125;
      const yaw=angle+PI/4,right=cos(yaw),forward=sin(yaw);
      const limitZ=(450/view+162)/pitch,limitX=800/view+240;
      if(abs(x-cx)*k>limitZ*abs(forward)+limitX*abs(right))continue;
      for(let index=-63;index<=63;index++)for(const sign of [-1,1]){
        const speed=sign>0?96:112,offset=t*speed*sign;
        const n=floor((cz-offset)/119)+index;
        const lane=6+6*(abs(n)%2),z=n*119+offset+sin(n*74.7)*29;
        if(abs((x-cx)*right-(z-cz)*forward)*k>limitX||abs((x-cx)*forward+(z-cz)*right)*k>limitZ)continue;
        if(ruinedScenery.has((i*2048+round((z-oz)/step))*8))continue;
        const px=x+sign*lane;
        const body=[0xbed3df,0x385376,0xbd675b,0xc1a26a,0x697492][abs(n)%5];
        vehicle(cars,px,37.8,z,4.4,3.5,9.4,body);
        vehicle(cars,px,39.7,z,3.9,1.7,5,0x5e7187);
        vehicle(carLights,px,39.8,z+4.75*sign,5.8,2,2.1,0xffe193);
        vehicle(carLights,px,39.8,z-6.75*sign,4.2,2,8.2,0xff395e);
        vehicle(trail,px,41,z+7.75*sign,29,25,1,sign<0?0xffad48:0x91dfff);
      }
    }
    for(const j of trainLines)for(const s of [-1,1]){
      const z=oz+j*step+125+s*8;
      if(abs(z-cz)>8300)continue;
      const offset=ox+s*(t*182+726)+(s<0?1750:0);
      for(let a=round((cx-offset)/3650)-2;a<=round((cx-offset)/3650)+2;a++){
        const lead=offset+a*3650;
        if(abs(lead-cx)>8350)continue;
        for(let n=0;n<7;n++){
          const x=lead-s*n*81;
          if(ruinedScenery.has((round((x-ox)/step)*2048+j)*8+1))continue;
          vehicle(cars,x,63,z,79,13,13,0xd0e7f4);
          vehicle(cars,x,70,z,55,2,9,0x7588a3);
          vehicle(cars,x,59,z,78,2,13.6,0x084fae);
          vehicle(carLights,x,64,z,72,4,13.7,n%2?0x93cbeb:0xffdb8e);
          vehicle(carLights,x,71,z+s*4,70,2.7,3.5,s>0?0x24e9ff:0xf82d98);
          vehicle(trail,x,72,z,77,54,1,s>0?0x12abed:0xde1678);
          if(n===0||n===6){
            const dir=n?s*-1:s;
            vehicle(cars,x+dir*45,62,z,14,10,13,0xe3edf8);
            vehicle(cars,x+dir*56,60,z,11,7,12,0xe3edf8);
            vehicle(carLights,x+dir*62,59,z,2,3,9,n?0xf15342:0xffffbf);
          }
        }
      }
    }
    for(const j of avenues){
      const lane=oz+j*step+125;
      const yaw=angle+PI/4,right=cos(yaw),forward=sin(yaw);
      const limitZ=(450/view+162)/pitch,limitX=800/view+240;
      if(abs(lane-cz)*k>limitZ*abs(right)+limitX*abs(forward))continue;
      for(const dir of [-1,1]){
        const offset=t*dir*(dir>0?93:77),index=floor((cx-offset)/181);
        for(let n=index-44;n<=index+44;n++){
          const x=n*181+offset+sin(77*n)*51;
          if(ruinedScenery.has((round((x-ox)/step)*2048+j)*8+2))continue;
          if(abs((x-cx)*right-(lane-cz)*forward)*k>limitX||abs((x-cx)*forward+(lane-cz)*right)*k>limitZ)continue;
          const z=lane+dir*(5+5*abs(n%2)),bus=n%7===0,d=bus?22:10;
          vehicle(cars,x,bus?29:27.6,z,d,bus?7:4,bus?6.5:5,bus?0xe9c677:0x85abcc);
          vehicle(carLights,x+d*.53*dir,28,z,2.3,2,6,0xffefb8);
          vehicle(carLights,x-d*.66*dir,28,z,6.3,2,4.5,0xff4f32);
          vehicle(trail,x+d*.55*dir,31,z,bus?46:32,27,1,dir>0?0xffcd6d:0x91e4ff);
        }
      }
    }
    waterTraffic(cx,cz,t);
    send(cars);send(carLights);send(trail);
  }
  function update(viewX,viewY,t,yaw=0,zoom=.61){
    clock=t;neonTime.value=t;river.mesh.material.map.offset.y=t*.051;
    const [cx,cz]=unproject(325+(viewX+800-325)/k,350+(viewY+450-350)/k);
    let dirty=abs(cx-anchorX)>111||abs(cz-anchorZ)>111||abs(yaw-angle)>.043||abs(view-zoom)>min(.017,zoom*.025);
    for(const l of active){
      if(t-l.collapse.at>=l.collapse.duration){
        if(l.scenery)settleScenery(l,true);
        else{l.dead=true;l.collapse=null;l.broken= wreck(l)}
        active.delete(l);dirty=true;
      }
    }
    if(dirty){
      anchorX=cx;anchorZ=cz;angle=yaw;view=zoom;refresh();
    }
    for(const l of active)if(l.stamp===stamp)crumble(l,max(0,(t-l.collapse.at)/l.collapse.duration));
    dust.mesh.count=fire.mesh.count=embers.mesh.count=fragments.mesh.count=0;
    turnWheels(t);traffic(cx,cz,t);scars();aftermath(t);
  }
  function snapshot(){
    return Array.from(fallen);
  }
  function scenerySave(){return [...ruinedScenery,...Array.from(sunk.keys(),i=>i+100000000),...craters.map(c=>c.slice())]}
  function sceneryLoad(saved){
    craters.length=0;
    if(Array.isArray(saved))for(const mark of saved){
      if(craters.length>=scarLimit)break;
      if(Array.isArray(mark)&&mark.length===4&&mark.every(Number.isFinite)&&
         max(abs(mark[0]),abs(mark[1]))<49000&&mark[2]>=55&&mark[2]<=830&&mark[3]>=0&&mark[3]<1e6)craters.push(mark.slice());
    }
    ruinedScenery.clear();craftPositions.length=0;sunk.clear();anchorX=anchorZ=1e8;
    if(Array.isArray(saved))for(const id of saved)if(Number.isSafeInteger(id)){
      if(id>=100000000)sunk.set(id-100000000,-10);
      else ruinedScenery.add(id);
    }
    for(const d of grid.values())for(const l of d.props){
      active.delete(l);settleScenery(l,ruinedScenery.has(l.id));
    }
  }
  function restore(saved){
    clock=0;burns.length=0;active.clear();fallen.clear();anchorX=anchorZ=1e8;
    sceneryLoad(null);
    if(Array.isArray(saved))for(const id of saved)if(Number.isSafeInteger(id))fallen.add(id);
    // Streamed districts consult fallen on creation. Loaded lots go directly to settled rubble.
    for(const d of grid.values())for(const l of d.lots){
      l.collapse=null;
      l.dead=fallen.has(l.id);
      l.broken=l.dead?wreck(l):null;
    }
  }
  function reset(){
    restore(null);
  }
  function region(index){
    const i=max(0,min(7,index|0));
    if(i===regionID)return;
    const night=i===2||i===4||i===5;
    scene.userData.night=night;
    if(scene.parent)scene.parent.userData.night=night;
    lights.mesh.material.color.setHex(night?0xffdb9f:0x8c8c8c);
    carLights.mesh.material.color.setHex(night?0xffdcac:0xb8b5b4);
    for(const wall of walls)wall.mesh.material.emissiveIntensity=night?1.16:.26;
    regionID=i;place=places[i];phase=i*1.73;group.name=i===0?'Tokyo':place.code;
    reset();grid.clear();heights.fill(-1);wheels.length=0;terrainI=terrainJ=1e5;
    for(const b of all)b.mesh.count=0;
    for(const basin of estuaries)basin.rebuild();
    civicSites=sites();
    for(const wall of walls)wall.mesh.material.emissive.setHex(0xfffaff).lerp(swatch.setHex(place.accent),i===0?0:.28);
    for(let j=0;j<6;j++){
      const blade=bladeSigns[j].mesh.material.map,panel=panels[j].mesh.material.map;
      drawBlade(blade.image.getContext('2d'),j);drawPanel(panel.image.getContext('2d'),j);
      blade.needsUpdate=panel.needsUpdate=true;
    }
  }
  return {region,elevation,defenseRoads,update,destroy,target,reset,snapshot,restore,scenerySave,sceneryLoad,project,unproject,group};
}
