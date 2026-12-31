const smokeSheets=[];
function smokeTexture(air=0){
  if(smokeSheets[air])return smokeSheets[air];
  const size=144,paper=document.createElement('canvas');
  paper.width=size*16;paper.height=size*3;
  const c=paper.getContext('2d'),{sin,cos}=Math;
  c.lineJoin='round';
  // Separate drawings for the contour, shade, rolled edges and reflected fire.
  const shell='M-89 18C-96 0 -89 -16 -70 -20C-77 -37 -62 -56 -41 -55C-24 -88 17 -83 29 -62C46 -69 66 -53 65 -34C80 -30 85 -14 77 -4C97 9 88 32 72 37C70 50 59 59 38 55C28 73 1 74 -12 61C-33 74 -50 60 -53 50C-70 57 -86 44 -82 30Q-90 28 -89 18Z';
  const shade='M-86 24Q-81 29 -72 25C-91 7 -68 -18 -48 -5Q-58 -22 -74 -15C-60 -28 -42 -23 -38 -9C-40 -29 -22 -35 -7 -26C2 -38 32 -32 31 -7Q22 -24 7 -15C19 -16 22 -8 23 2Q0 -16 -11 3C-8 -9 -1 -12 6 -12C-21 -17 -26 11 -10 15C14 26 35 2 32 -12Q43 3 33 17C45 7 47 -11 37 -19C55 -12 49 7 59 4Q75 0 70 -12Q85 -7 70 8C95 12 76 44 55 32Q70 35 70 22C53 39 36 19 32 38C23 21 3 35 -12 29C-29 25 -45 33 -47 19Q-48 39 -27 37C-46 46 -57 35 -66 39C-75 42 -80 33 -86 24Z';
  const mid='M-87 13C-95 -3 -83 -17 -66 -15C-72 -34 -62 -53 -38 -50C-27 -78 13 -79 26 -56C46 -64 66 -46 60 -29C79 -24 78 -11 73 -6Q67 -19 53 -15Q66 -8 56 1C57 -21 31 -23 32 -33Q31 -27 36 -20Q11 -44 -13 -30Q-1 -39 11 -37C-7 -52 -32 -35 -34 -22Q-50 -34 -52 -14C-39 -22 -27 -15 -24 -7Q-40 -12 -44 7C-46 -12 -66 -10 -69 7Q-65 -6 -82 3Z';
  const curl='M-66 -20Q-70 -52 -36 -48C-26 -77 11 -76 24 -55Q46 -62 56 -38Q40 -50 26 -40Q29 -47 37 -48Q20 -51 12 -41C-7 -66 -38 -49 -37 -31Q-48 -44 -57 -28Q-49 -31 -48 -26Q-61 -29 -66 -20M-86 4Q-81 -16 -65 -10Q-76 -10 -86 4M-13 -24C14 -38 33 -15 24 -1Q23 -20 8 -20Q19 -17 17 -10C8 -23 -8 -13 -13 -6Q-11 -21 2 -22Q-1 -26 -13 -24M51 11Q71 -7 81 11Q71 3 62 12Q71 9 72 17Q62 12 52 21Z';
  const light='M-54 -42Q-45 -51 -34 -45C-28 -71 1 -78 19 -58Q-1 -70 -21 -54Q-13 -57 -6 -53Q-21 -54 -30 -40Q-42 -46 -54 -42M25 -52Q39 -58 47 -46Q40 -52 25 -52M-70 -8Q-79 -8 -82 -1Q-80 -11 -70 -8M-7 -24Q5 -32 16 -22Q4 -26 -7 -19Z';
  const cut='M-76 34C-56 55 -33 24 -48 10C-52 2 -68 10 -58 17Q-69 13 -66 6Q-60 -3 -48 3C-37 9 -34 20 -41 28C-31 19 -17 16 -8 23Q-15 16 -21 17Q-9 7 7 22Q-15 15 -15 35Q-10 25 1 27C-9 34 0 44 8 36Q9 45 -4 45C13 51 24 32 18 22Q22 18 32 22Q43 24 48 14Q47 25 40 28Q67 18 66 36Q61 27 52 32Q61 33 54 41C45 29 33 42 29 48Q29 39 35 36C25 33 21 46 11 49Q21 48 27 54Q4 49 -8 55Q-18 42 -34 45Q-17 41 -29 36C-42 46 -63 50 -76 34Z';
  const rim='M-78 30Q-67 44 -53 40Q-67 49 -78 30M-49 45Q-32 57 -22 45Q-25 55 -39 53Q-26 59 -16 52Q-38 68 -49 45M-10 53C3 63 21 60 30 47Q26 59 17 60Q24 61 29 59C11 70 -1 66 -10 53M42 46Q59 51 68 35Q66 47 55 49Q62 49 65 46Q56 56 42 46M-29 7Q-18 15 -12 11Q-21 19 -29 7Z';
  const flare='M-18 82C-53 68 -67 36 -50 5Q-57 25 -41 25C-24 15 -57 -16 -22 -37Q-37 -26 -25 -12C-8 4 24 -43 5 -86C39 -51 14 -24 33 -13Q39 -10 38 -32Q63 -2 37 24Q27 34 39 41Q57 36 54 14C68 44 42 75 23 79L12 82Z M-50 -33Q-53 -50 -31 -65L-42 -48Z M46 -55L35 -74Q50 -64 46 -55';
  const blaze='M-10 72Q-41 41 -23 23Q-28 38 -15 37C-31 6 19 2 15 -39Q29 -14 13 23Q11 32 20 35Q32 30 34 12Q40 37 16 65L4 74Z';
  const anvil='M-82 -9Q-92 -23 -68 -35C-68 -61 -31 -65 -21 -53C-3 -87 45 -85 49 -52Q76 -53 75 -29Q87 -18 79 -5C91 13 88 32 64 35Q60 49 44 46C33 70 6 70 -3 57C-6 72 -33 69 -40 59Q-68 61 -67 42C-87 41 -99 7 -82 -9Z';
  const drift='M-93 -36Q-51 -77 -1 -49Q-27 -67 -59 -61C-34 -73 -17 -60 -4 -68Q16 -87 44 -75C20 -81 5 -62 -10 -60Q-44 -75 -93 -36 M49 -32Q72 -15 46 -2C54 -16 31 -18 21 -11Q34 -28 51 -17Q53 -24 49 -32 M-45 52C-32 51 -19 43 -16 30C-30 48 -45 32 -64 38Q-45 29 -41 27C-10 29 3 13 2 2Q8 21 -8 33C3 34 20 23 21 14Q18 36 -6 37Q-27 56 -45 52 M29 49Q67 50 86 11Q80 43 29 49 M32 62Q58 55 68 43Q59 59 32 62';
  const soot=['#140f21','#292435','#403844','#564f61','#8a7a84','#ddbaa4','#875364'];
  const furnace=['#321326','#542337','#903739','#c35232','#fb8531','#ffdb76','#ffb231'];
  const dust=['#30283c','#625663','#968685','#c8afa0','#e1cfc0','#fff4e0','#e6b07c'];
  const steam=['#24334e','#526580','#8199b1','#aabed1','#e0edfb','#ffffff','#e5e6fa'];
  for(let row=0;row<3;row++)for(let j=0;j<16;j++){
    const t=j/15,fire=!air&&j<10,phase=2.7*row+t*(fire?9:4.6);
    const palette=air?(row===1?dust:row===2?steam:j<3?furnace:soot):j<11?furnace:soot;
    const flip=row===1?-1:1;
    c.save();c.translate(size*(j+.5),size*(row+.5));
    c.scale(size/221*flip,size/221);
    if(!air&&!fire)c.rotate((row-1)*.43+.15*cos(phase));
    // Warp all painted layers through the same billow so every ink edge stays registered.
    function shape(data,paint,line=0){
      const path=new Path2D(data.replace(/(-?\d+) (-?\d+)/g,(_,a,b)=>{
        const x=+a,y=+b;
        const v=sin(x*.041+y*.054+phase),w=cos(x*.066-y*.026+phase*1.13);
        const u=fire?13:7;
        return Math.round(x+u*v-y*(fire?.19:.076)*cos(phase*.8))+' '+Math.round(y+u*w*.76-4*v);
      }));
      if(line){c.lineWidth=line;c.strokeStyle=palette[0];c.stroke(path)}
      c.fillStyle=paint;c.fill(path);
      return path;
    }
    if(fire){
      shape(flare,j<5?'#ffdc64':j<8?'#ee4a18':'#901f2b',3);
      c.scale(.86,.92);shape(flare,j<5?'#fffbd7':'#ff931a');
      shape(blaze,j<8?'#fffde4':'#ffef6f');
    }else{
      const broad=air?row===1:row===2;
      c.save();
      const edge=shape(broad?anvil:shell,palette[1],6);
      c.clip(edge);
      shape(shade,palette[2]);shape(mid,palette[3]);shape(curl,palette[4]);
      shape(cut,palette[0]);shape(rim,palette[6]);shape(light,palette[5]);
      c.restore();
      if(broad||t>.62){
        c.globalAlpha=broad?.75:Math.min(1,(t-.62)*3);
        shape(drift,palette[4]);
      }
    }
    c.restore();
  }
  smokeSheets[air]=paper;
  return paper;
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
  const speed=.33+.061*sin(offset),flow=time*speed+offset;
  const strength=.8+.21*sin(offset*6.7),sweep=1+.36*sin(offset*3.45);
  const born=min(1,(time-obj.litAt)*speed);
  for(let i=0;i<8;i++){
    const t=(flow+i/8)%1,k=offset+i*2.4;
    if(t>born)continue;
    const bend=t*t*(70+r*2.6)*sweep,roll=k+t*6;
    const x=bend+r*t*.95*sin(roll),z=-bend*.48+r*t*.78*cos(roll);
    const y=r*(.9+(4.8+1.66*cos(offset*3))*t+.26*sin(roll));
    const size=r*(1.57+2.86*t)*(1+.24*sin(k));
    const opacity=alpha*strength*min(1,11*t,(1-t)*2.43,max(0,(born-t)*9));
    emit(point,x,y,z,size*(1+t*t*.87),size*(.98-.24*t),10+Math.floor(t*6),i,opacity);
  }
}
