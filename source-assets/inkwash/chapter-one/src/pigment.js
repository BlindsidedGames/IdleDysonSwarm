// All distances are in paper pixels. A pixel carries a local resistance to water,
// sampled once, so the drying edge follows the grain instead of boiling in place.
const W=448, H=448, N=W*H;
const sat=x=>Math.max(0,Math.min(1,x));
function rng(seed){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296}}
function noise(dx,dy,r){
  const nx=Math.ceil(W/dx)+2,ny=Math.ceil(H/dy)+2,grid=Float32Array.from({length:nx*ny},()=>r()*2-1);
  const out=new Float32Array(N);
  for(let y=0,i=0;y<H;y++){
    const v=y/dy,iy=Math.floor(v)*nx;let ty=v%1;ty=ty*ty*(3-2*ty);
    for(let x=0;x<W;x++,i++){
      let u=x/dx,ix=iy+Math.floor(u),tx=u%1;tx=tx*tx*(3-2*tx);
      const a=grid[ix]+tx*(grid[ix+1]-grid[ix]);
      const b=grid[ix+nx]+tx*(grid[ix+nx+1]-grid[ix+nx]);
      out[i]=a+ty*(b-a)
    }
  }
  return out
}
function canvas(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function sample(img,rad=0){
  const c=canvas(),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  if(rad)ctx.filter='blur('+rad+'px)';
  ctx.drawImage(img,0,0,W,H);return ctx.getImageData(0,0,W,H).data
}
function paperMap(){
  const r=rng(424217);const g=new Uint8ClampedArray(4*N);
  const a=noise(147,152,r),b=noise(38,33,r),c=noise(9,8,r),d=noise(3,2.5,r),e=noise(1.8,5,r);
  for(let i=0;i<N;i++){
    g[4*i]=127+55*a[i]+49*b[i]+55*c[i]+31*d[i]+26*e[i]+(r()-.5)*54;
    g[4*i+1]=127+63*d[i]+38*e[i]+(r()-.5)*137;
    g[4*i+2]=127+65*c[i]+41*b[i]+50*e[i]+28*d[i];
    g[4*i+3]=255
  }
  // Thin, broken fibres of varying length and orientation.
  const sheet=canvas(),p=sheet.getContext('2d',{willReadFrequently:true});
  p.putImageData(new ImageData(g,W,H),0,0);
  for(let k=0;k<6550;k++){
    let x=r()*W,y=r()*H,theta=r()*Math.PI,len=2+14*r()**3,dx=Math.cos(theta)*len,dy=Math.sin(theta)*len;
    p.strokeStyle=r()<.5?'rgba(0,0,0,.24)':'rgba(255,255,255,.28)';
    p.lineWidth=.25+r()*.9;p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+dx*.55+2*r()-1,y+dy*.55+2*r()-1,x+dx,y+dy);p.stroke()
  }
  return p.getImageData(0,0,W,H).data
}
// Isotropic first arrival via upwind fast sweeping. Dark contours wick faster.
// Each tuple marks the position and start time of a touch of the brush.
function wick(cost,marks){
  const t=new Float32Array(N);t.fill(9);
  for(let [x,y,s] of marks)t[Math.round(y*H)*W+Math.round(x*W)]=s;
  for(let pass=0;pass<2;pass++) for(let [dx,dy] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
    for(let y=dy>0?1:H-2;y>0&&y<H-1;y+=dy){
      for(let x=dx>0?1:W-2;x>0&&x<W-1;x+=dx){
        const i=y*W+x,a=Math.min(t[i-1],t[i+1]),b=Math.min(t[i-W],t[i+W]),v=cost[i],d=Math.abs(a-b);
        const next=d>=v?Math.min(a,b)+v:.5*(a+b+Math.sqrt(2*v*v-d*d));
        if(next<t[i])t[i]=next
      }
    }
  }
  return t
}
function pigmentMaps(img,seed,paper,marks){
  const r=rng(732419+seed*98367),cost=new Float32Array(N),map=new Uint8ClampedArray(4*N),tone=new Uint8ClampedArray(4*N);
  const a=noise(60,50,r),b=noise(23,23,r),c=noise(8,8,r),d=noise(3,3,r),e=noise(90,94,r);
  const med=sample(img,4),wide=sample(img,18),src=sample(img);
  const lum=(m,j)=>(.27*m[j]+.62*m[j+1]+.11*m[j+2])/255;
  for(let i=0;i<N;i++){
    const j=4*i,mid=lum(med,j),broad=lum(wide,j),ink=sat((.79-mid)*1.58);
    const fibre=(paper[j+1]-127)/128;
    const resistance=.86*a[i]+.82*b[i]+.72*c[i]+.55*d[i]+.37*fibre;
    cost[i]=(.00565-.00145*ink)*Math.exp(resistance);
    tone[j]=255*mid;tone[j+1]=255*broad;
    tone[j+2]=127+68*b[i]+51*c[i]+39*d[i]+22*fibre;
    tone[j+3]=255
  }
  let t=wick(cost,marks);
  // Refract through capillary pockets at multiple scales, retaining a coherent front.
  const wx=noise(26,27,r),wy=noise(32,32,r),xx=noise(7,6,r),yy=noise(6,7,r);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const j=4*i,f=(paper[j+1]-127)/128;
    const warp=sat(t[i]*13);
    const sx=Math.max(1,Math.min(W-2,Math.round(x+warp*(wx[i]*7+xx[i]*2.7+d[i]*1.2+.78*f))));
    const sy=Math.max(1,Math.min(H-2,Math.round(y+warp*(wy[i]*6+yy[i]*2.8+c[i]*1.2+.8*f))));
    let time=t[sy*W+sx];
    // A few outlying fibres can remain dry until the last wash.
    time=Math.min(time,.73+.054*e[i]+.035*b[i]+.012*c[i]);
    const sketch=Math.max(0,(tone[j]/255-lum(src,j)));
    time+=warp*(.008*c[i]+.0039*d[i]+.004*f-Math.min(.025,sketch*.145));
    map[j]=255*(.021+time*.94);
    map[j+1]=Math.round(tone[j+1]*.72+tone[j]*.28);
    map[j+2]=0;map[j+3]=255
  }
  // Satellite droplets ahead of a stroke. A common local clock lets the main
  // wash catch up to each fleck and merge with it, without random flashing.
  for(let k=0;k<142;k++){
    const x=r()*W,y=r()*H,idx=Math.floor(x)+Math.floor(y)*W;
    if(tone[4*idx+1]>198 || r()>.83)continue;
    for(let b=0,count=3+r()*10;b<count;b++){
      let angle=r()*6.283,dist=r()**2*33,px=x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist;
      let rad=.32+1.6*r()**4+(b===0?1:0);
      for(let fy=Math.floor(py-rad-1);fy<=py+rad+1;fy++)for(let fx=Math.floor(px-rad-1);fx<=px+rad+1;fx++){
        if(fy<1||fx<1||fy>=H-1||fx>=W-1)continue;
        const j=(fy*W+fx)*4;
        map[j+2]=Math.max(map[j+2],sat((rad-Math.hypot(fx-px,fy-py)+r()*.58)*1.3)*255)
      }
    }
  }
  return map
}


/* The shader reads R for capillary arrival, G for diffuse pigment and B for droplets.
   Each printed scene has its own brush coordinates in chapter.json. */
function packed(values,type='image/png',quality=.93){
 const out=canvas()
 out.getContext('2d').putImageData(new ImageData(values,W,H),0,0)
 return out.toDataURL(type,quality)
}
const paper=paperMap()
window.stock=function stock(){
 const a=new Uint8ClampedArray(paper.length)
 for(let i=0;i<a.length;i+=4){
   const v=.57*(paper[i]-127)+.59*(paper[i+1]-127)+.26*(paper[i+2]-127)
   a[i]=a[i+1]=a[i+2]=128+v
   a[i+3]=255
 }
 const tile=canvas(),ctx=tile.getContext('2d')
 ctx.putImageData(new ImageData(a,W,H),0,0)
 const mirror=canvas(2*W,2*H),d=mirror.getContext('2d')
 for(const x of [1,-1])for(const y of [1,-1]){
  d.setTransform(x,0,0,y,x>0?0:2*W,y>0?0:2*H);d.drawImage(tile,0,0)
 }
 return mirror.toDataURL('image/jpeg',.89)
}
window.prepare=async function prepare(url,k,drops){
 const img=new Image();img.src=url;await img.decode()
 const paint=canvas(img.width,img.height)
 paint.getContext('2d').drawImage(img,0,0)
 return {art:paint.toDataURL('image/webp',.933), map:packed(pigmentMaps(img,k,paper,drops))}
}
