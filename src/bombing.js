const smokeSheets=[];
function smokeTexture(air=0){
  if(smokeSheets[air])return smokeSheets[air];
  const {sin,cos,floor,min,max}=Math;
  const sat=v=>min(1,max(0,v));
  const cel=v=>{v=sat(v);return v*v*(3-2*v)};
  let seed=59;
  const noise=Float32Array.from({length:16384},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5);
  function cloud(x,y){
    const a=floor(x),b=floor(y),u=cel(x-a),v=cel(y-b);
    const l=a&127,r=(a+1)&127,t=(b&127)<<7,h=((b+1)&127)<<7;
    return (noise[t+l]*(1-u)+noise[t+r]*u)*(1-v)+(noise[h+l]*(1-u)+noise[h+r]*u)*v;
  }
  const size=144,stride=size*16,image=[];
  for(let i=0;i<2;i++){
    const paper=document.createElement('canvas');paper.width=stride;paper.height=3*size;
    image[i]=paper.getContext('2d').createImageData(stride,3*size);
    smokeSheets.push(paper);
  }
  const fire=image[0].data,ash=image[1].data,depth=new Float32Array(size*size),grain=new Float32Array(size*size);
  // Advect the edges of nested lobes round the two centres of a rising vortex.
  // The height gradient supplies both the soft occlusion and the narrow cel rim.
  for(let j=0;j<16;j++){
    const phase=j/15,clock=phase*3.75;
    const balls=[];
    for(let k=0;k<8;k++){
      const a=k*2.4+clock*.35,r=k===0?0:.415+.087*sin(k*3.62+clock*.76);
      balls.push([r*cos(a),r*sin(a)*.87-.024,k===0?.225:.101+.038*sin(k*9.1-clock)]);
    }
    for(let iy=0;iy<size;iy++)for(let ix=0;ix<size;ix++){
      const i=iy*size+ix,x=(ix+.5)/72-1,y=(iy+.5)/72-1;
      const q=cloud(3.7*x+clock*.32,3.7*y+clock*.4),v=cloud(2.8*x+41,3.9*y+clock*.38);
      const u=x+.153*q+.102*sin(4.8*y+clock)*y,w=y+.124*v-.047*cos(x*7+clock);
      const a=u*6.6+clock*.18,b=w*6.6+clock*.41;
      const n=.63*cloud(a,b)+.32*cloud(2.3*a,2.3*b)+.16*cloud(4.1*a,4.1*b)+.063*cloud(a*8,b*8);
      let h=-1;
      for(let k=0;k<8;k++){
        const p=balls[k],dx=u-p[0],dy=w-p[1];
        const d=p[2]-dx*dx-dy*dy;
        const seam=max(0,.074-Math.abs(h-d));
        h=max(h,d)+seam*seam*3.2;
      }
      grain[i]=n;
      depth[i]=min(h+q*.053+.159*n,.919-x*x-y*y);
    }
    for(let iy=0;iy<size;iy++)for(let ix=0;ix<size;ix++){
      const i=iy*size+ix,x=(ix+.5)/72-1,y=(iy+.5)/72-1;
      const h=depth[i],n=grain[i];
      const index=((iy*stride)+(j*size+ix))*4;
      if(h>-.12&&ix>3&&iy>3&&ix<size-4&&iy<size-4){
        const grad=.71*(depth[i+size*3]-depth[i-size*3])+.29*(depth[i+3]-depth[i-3]);
        const a=cel((h+.12)*4.85)*cel((.98-x*x-y*y)*7);
        const l=.46-.42*y-.11*x+grad*1.64+.22*n;
        const shade=.58*sat(l)+.25*cel((l-.41)*8)+.17*cel((l-.72)*12);
        const lip=cel((grad+.014)*13)*cel((.19-h)*10);
        const core=9+shade*64+lip*24+10*n;
        const heat=cel((y+.44-h*.45)*1.65)*cel((h+.085)*9);
        for(let row=0;row<3;row++){
          const p=index+stride*size*4*row;
          if(row===0){
            ash[p]=core;ash[p+1]=core*1.025+2;ash[p+2]=core*1.09+6;
          }else if(row===1){
            ash[p]=core*1.08+28;ash[p+1]=core*1.07+25;ash[p+2]=core*1.05+24;
          }else{
            ash[p]=core*1.58+114;ash[p+1]=core*1.39+136;ash[p+2]=core*1.19+159;
          }
          ash[p+3]=a*251;
          const offset=row===0?0:row===1?5:10;
          const col=j+offset;
          if(col>=10&&col<16){
            const f=p+(col-j)*size*4,warm=(15-col)*.089*heat*heat;
            fire[f]=core+warm*103;fire[f+1]=core*1.01+2+warm*28;fire[f+2]=core*1.08+5+warm*5;
            fire[f+3]=a*248;
          }
        }
      }
      if(j>9)continue;
      const hot=cloud(x*7.4+clock,y*3.4+clock*2)+n*.52;
      for(let row=0;row<3;row++){
        const p=index+stride*size*4*row;
        const dx=x+.14*sin(5*y+row*4+clock*2)+.13*hot;
        const f=1.03-Math.abs(dx)*1.52-(y-.28)*(y-.28)*1.01+.63*hot-.24*phase;
        const heat=sat(.69*f+.31*cel((f-.44)*7));
        const a=cel((f+.19)*2.84)*cel((.97-x*x-y*y)*4.7);
        fire[p]=141+166*cel(heat*1.96);
        fire[p+1]=18+202*heat*heat+38*cel((f-.79)*14);
        fire[p+2]=4+26*heat+169*cel((f-.81)*4.2);
        fire[p+3]=227*a;
      }
    }
  }
  for(let i=0;i<2;i++)smokeSheets[i].getContext('2d').putImageData(image[i],0,0);
  return smokeSheets[air];
}
let plumeAtlas;
function smokeAtlas(T){
  if(!plumeAtlas){
    plumeAtlas=new T.CanvasTexture(smokeTexture(1));
    plumeAtlas.minFilter=T.LinearMipmapLinearFilter;
  }
  return plumeAtlas;
}
function smokeColumn(emit,obj,time,alpha){
  const {r,offset,point}=obj;
  const {sin,cos,min,max}=Math;
  obj.litAt??=time;
  const moving=!!obj.id||obj.attached;
  const speed=(moving?.4:.29)+.044*sin(offset),flow=time*speed+offset;
  const strength=.94+.06*sin(offset*6.7),sweep=1+.37*sin(offset*3.45);
  const born=min(1,(time-obj.litAt)*speed);
  // A moving breach leaves suspended smoke behind as the ship turns or falls.
  const trail=moving?(obj.drift??=[]):null;
  if(trail&&(!trail.length||time>trail[0].time+.075)){
    trail.unshift({time,x:point.x,y:point.y,z:point.z});
    if(trail.length>43)trail.pop();
  }
  for(let i=0;i<8;i++){
    const t=(flow+i/8)%1,k=offset+i*2.4;
    if(t>born)continue;
    const bend=t*t*(95+r*3.57)*sweep,roll=k+t*7.4;
    let x=bend+r*t*.87*sin(roll),z=-bend*.43+r*t*.81*cos(roll);
    let y=r*((moving?1.53:.82)+(5.53+1.41*cos(offset*3))*t+.33*sin(roll));
    if(trail?.length){
      let j=0;
      const when=time-t/speed;
      while(j+1<trail.length&&trail[j+1].time>when)j++;
      const a=trail[j],b=trail[j+1]||a;
      const q=min(1,max(0,(a.time-when)/max(.001,a.time-b.time)));
      x+=a.x+(b.x-a.x)*q-point.x;y+=a.y+(b.y-a.y)*q-point.y;z+=a.z+(b.z-a.z)*q-point.z;
    }
    const size=r*(moving?2.9+4.97*t:2.19+3.76*t)*(1+.26*sin(k));
    const opacity=(moving?min(1,1.72*alpha):alpha)*strength*min(1,14*t,(1-t)*2.51,max(0,(born-t)*14));
    emit(point,x,y,z,size*(1+t*t*.83),size*(1.02-.21*t),10+Math.floor(t*6),i,opacity);
  }
}
