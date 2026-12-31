function smokeTexture() {
  const {max,min,floor,sqrt}=Math;
  let seed = 1709;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const between = (a, b) => a + (b - a) * random();
  const unit = v => max(0, min(1, v));
  function canvas(w, h = w) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el.getContext('2d');
  }
  // Bake turbulent density once, then shade it across the fire-to-ash transition.
  const size = 104, steps = 16, variants = 3, sheet = canvas(size*steps, size*variants);
  const noise = Float32Array.from({length:64*64}, () => random()-.5);
  function field(x,y) {
    const a = floor(x), b = floor(y), fx = x-a, fy = y-b;
    const u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
    const l = a&63, r = (a+1)&63, top = (b&63)*64, bot = ((b+1)&63)*64;
    return (noise[l+top]*(1-u)+noise[r+top]*u)*(1-v) +
           (noise[l+bot]*(1-u)+noise[r+bot]*u)*v;
  }
  for (let variant=0; variant<variants; variant++) {
    const img = sheet.createImageData(size*steps,size), rgba = img.data;
    for (let iy=0; iy<size; iy++) for (let ix=0; ix<size; ix++) {
      const x = (ix+.5)*2/size-1, y = (iy+.5)*2/size-1;
      const d = sqrt(x*x+y*y);
      if (d>1) continue;
      const u = x+variant*8, v = y+variant*10;
      const n = field(u*3,v*3)*.79 + field(u*7,v*7)*.42 + field(u*15,v*15)*.22 +
                field(u*30,v*30)*.11 + field(u*55,v*55)*.065;
      const depth = .76-d+.53*n;
      const alpha = unit(depth*8.2)*unit((1-d)*8);
      if (!alpha) continue;
      const shade=56-16*y-9*x+58*n-18*depth;
      const ash=.37*shade+13*Math.round(shade/20)-16*unit(1-depth*7);
      for (let frame=0; frame<steps; frame++) {
        const age = frame/(steps-1), heat = unit(1.18-age*1.84+.87*n+.53*depth+.22*y);
        const t=.42*heat+.145*Math.round(heat*4);
        const p = ((iy*steps+frame)*size+ix)*4;
        rgba[p]   = ash+5 + 232*unit(t*2.53);
        rgba[p+1] = ash + 51*t + 193*t*t*t;
        rgba[p+2] = ash+2 - 33*t + 203*t**8;
        rgba[p+3] = 255*alpha*(.82+.18*t);
      }
    }
    sheet.putImageData(img,0,variant*size);
  }

  return sheet.canvas;
}
