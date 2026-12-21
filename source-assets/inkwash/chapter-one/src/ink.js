// Wash the paper, keeping the painted subjects still. At rest the reader draws no frames.
const bound=(n,min=0,max=1)=>Math.min(max,Math.max(min,n))
const ease=t=>{t=bound(t);return t*t*(3-2*t)}
function cn(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
async function picture(src){
 const i=new Image();i.src=src
 await i.decode();return i
}
const pictures=[]
window.artAt=function artAt(index){
 if(!pictures[index])pictures[index]=Promise.all([picture(plates[index].art),picture(plates[index].map)])
 return pictures[index]
}
function washValues(t,out){
 t=bound(t)
 return out ?
  [1.22,1.5*t-.15,1-ease(t*2.45),0]:
  [-.095+1.203*(.52*t+.48*t*t)+.055*(1-Math.exp(-t*13))*(1-ease((t-.16)/.48)), -.24, ease((t-.57)/.36)+.23*Math.exp(-(((t-.82)/.09)**2)),Number(t>=1)]
}
function webInk(canvas,paper,fragment){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:true,depth:false,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 if(!gl)return null
 const prog=gl.createProgram()
 function shader(kind,source){
  let sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(prog,sh);gl.deleteShader(sh)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;
 void main(){
  vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,fragment)
 gl.linkProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
 gl.useProgram(prog)
 const loc=n=>gl.getUniformLocation(prog,n)
 const params=['reach','lift','light','ready','direction','lamp'].map(loc)
 const textures=['art','field','fibres'].map((name,n)=>{
  const tex=gl.createTexture()
  gl.uniform1i(loc(name),n)
  gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,n===0?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  for(let dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,n===2?gl.REPEAT:gl.CLAMP_TO_EDGE)
  return image=>{
   gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   if(n===0)gl.generateMipmap(gl.TEXTURE_2D)
  }
 })
 textures[2](paper)
 let current=-1
 return {
  choose(k,images){if(current===k)return;current=k;textures[0](images[0]);textures[1](images[1])
    gl.uniform2fv(params[5],chap[k].glow);gl.uniform1f(params[4],k%2)},
  paint(t,out=false){
   const vals=washValues(t,out)
   for(let i=0;i<4;i++)gl.uniform1f(params[i],vals[i])
   gl.viewport(0,0,canvas.width,canvas.height)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
}
// Canvas rendering for readers without hardware graphics. Reuse the actual brush field.
function softInk(el){
 const paint=el.getContext('2d',{alpha:true}),W=504,m=cn(W),ctx=m.getContext('2d',{willReadFrequently:true})
 let src, map, mask, col, current=-1
 const read=i=>{ctx.drawImage(i,0,0,W,W);return ctx.getImageData(0,0,W,W)}
 const fade=cn(768),pen=fade.getContext('2d'),buf=pen.createImageData(768,768)
 let rolling=92493
 function rand(){rolling=(rolling*16807)%2147483647;return rolling/2147483647}
 for(let j=3;j<buf.data.length;j+=4){
   const x=(j>>2)%768/768,y=Math.floor(j/4/768)/768
   const u=Math.min(x,1-x,y,1-y)
   buf.data[j]=255*ease((u-.003+.008*Math.sin(121*x+13*y)+.006*Math.sin(32*x+97*y)+.012*(rand()-.5))/.054)
 }
 pen.putImageData(buf,0,0)
 const still=cn(el.width),ps=still.getContext('2d')
 return {
  choose(k,images){
   if(k===current)return
   current=k;src=read(images[0]).data;map=read(images[1]).data;mask=ctx.createImageData(W,W);col=mask.data
   ps.clearRect(0,0,still.width,still.height);ps.filter='saturate(75%)'
   ps.drawImage(images[0],0,0,still.width,still.height);ps.filter='none'
   ps.globalCompositeOperation='destination-in';ps.drawImage(fade,0,0,still.width,still.height);ps.globalCompositeOperation='source-over'
  },
  paint(t,out=false){
   const [reach,lift,,done]=washValues(t,out),w=el.width,h=el.height
   paint.clearRect(0,0,w,h)
   if(done){paint.drawImage(still,0,0,w,h);return}
   for(let j=0;j<map.length;j+=4){
    const x=(j>>2)%W/W,y=Math.floor((j>>2)/W)/W
    const shape=map[j]/255
    let age=out ? .05+.41*(current%2?x:1-x)+.3*(1-y)+.34*shape+.13*(map[j+1]/255-.5)-lift:reach-shape
    const soak=ease((age+.035)/.06),dry=ease((age-.016)/.127)
    const l=map[j+1]/255,d=bound((.92-l)*1.4)
    const grain=src[j+1]/255-l
    const bleed=bound(1-Math.abs(age+grain*.034)*36)
    const front=map[j+2]/255*ease((age+.115)/.055)
    col[j]=46+dry*(src[j]-46);col[j+1]=28+dry*(src[j+1]-28);col[j+2]=19+dry*(src[j+2]-19)
    col[j+3]=255*bound(Math.max(soak*(.2+.65*d),dry,.83*bleed*d,.65*front))
   }
   ctx.putImageData(mask,0,0);paint.drawImage(m,0,0,w,h)
   paint.globalCompositeOperation='destination-in';paint.drawImage(fade,0,0,w,h);paint.globalCompositeOperation='source-over'
   if(out&&t<.12){paint.globalAlpha=1-t/.12;paint.drawImage(still,0,0,w,h);paint.globalAlpha=1}
   if(!out&&t>.84){paint.globalAlpha=(t-.84)/.16;paint.drawImage(still,0,0,w,h);paint.globalAlpha=1}
  }
 }
}
window.startInk=async function startInk(stage,stock,shader){
 const paper=await picture(stock)
 let element=stage.querySelector('canvas')
 const cpu=()=>{
   let c=cn(element.width);element.replaceWith(c);element=c
   return softInk(c)
 }
 try{
   const gfx=webInk(element,paper,shader)
   if(!gfx)return cpu()
   element.addEventListener('webglcontextlost',e=>{e.preventDefault();painter=cpu();refreshPainting()},{once:true})
   return gfx
 }catch(err){console.warn('Using the canvas wash',err);return cpu()}
}
