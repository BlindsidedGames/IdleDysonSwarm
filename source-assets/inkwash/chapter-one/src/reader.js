const $=id=>document.getElementById(id)
// Keep a pristine shell for user-saved, portable reviews. Never save transient dialog state.
const saveShell=(()=>{
 const page=document.documentElement.cloneNode(true)
 page.querySelector('#ink-open')?.remove()
 const data=page.querySelector('#data')
 data.textContent=''
 return prefs=>{
  data.textContent=JSON.stringify({chapter:chap,stock,plates,review:prefs}).replaceAll('<','\\u003c')
  const html='<!doctype html>\n'+page.outerHTML
  data.textContent=''
  return html
 }
})()
document.documentElement.style.setProperty('--stock','url("'+stock+'")')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const embedded=window.parent!==window&&!!$('ink-open')
const source=chap.map(s=>s.text)
const notes=source.slice(),dots=[]
let index=0,first=0,last=chap.length-1,painter,actions=0,anim=0,speed=motion.matches?0:1
const paper=$('painting'),caption=$('story'), gallery=$('gallery'),editor=$('editor')
const assets=startInk(paper,stock,$('shader').textContent.trim())
const two=n=>String(n).padStart(2,'0')
function setLine(box,k,t=notes[k]){
 const tail='Huh it works...'
 if(k===1&&t===source[k]&&t.endsWith(tail)){
   const aside=document.createElement('span');aside.className='aside';aside.textContent=tail
   box.replaceChildren(t.slice(0,t.length-tail.length),aside)
 }else box.textContent=t
}
function group(id){
 let ids=chap.map((s,i)=>s.entry===id?i:-1).filter(i=>i!==-1)
 first=ids.length?ids[0]:0;last=ids.length?ids.at(-1):chap.length-1
}
function requestScene(entry,k){
 group(entry)
 return Number.isInteger(k)&&k>=first&&k<=last?k:first
}
for(let j=0;j<notes.length;j++){
 if(typeof review.text?.[j]==='string'&&review.text[j].trim())notes[j]=review.text[j].trim()
}
if(typeof review.scale==='number')$('size').value=String(bound(review.scale,85,150))
if(review.type==='game')$('type').value='game'
if(!motion.matches&&[0,.55,1,1.6].includes(review.speed))speed=review.speed
function locationIndex(){
 if(embedded&&$('ink-open')){
  const request=JSON.parse($('ink-open').textContent)
  return requestScene(request.entry,request.start)
 }
 const hash=location.hash.slice(1)
 if(hash.startsWith('entry-')){group(hash.slice(6));return first}
 group(null)
 return hash.startsWith('still-')?bound(Math.floor((Number(hash.slice(6))||1)-1),0,last):0
}
for(const [i,s] of chap.entries()){
 const dot=document.createElement('i')
 if(i>0&&s.entry!==chap[i-1].entry)dot.className='break'
 dots[i]=dot;$('progress').append(dot)
 const ghost=document.createElement('p');ghost.className='sizing';ghost.setAttribute('aria-hidden','true');setLine(ghost,i,source[i])
 $('verse').append(ghost)
 const tile=document.createElement('button');tile.className='tile';tile.setAttribute('aria-label',two(i+1)+' '+s.short)
 const img=document.createElement('img');img.loading='lazy';img.alt='';img.src=plates[i].art
 const title=document.createElement('span');title.textContent=s.short
 tile.append(img,title)
 tile.onclick=()=>{gallery.close();if(i<first||i>last)group(null);turnTo(i,true)}
 $('tiles').append(tile)
}
// A small set of masks gives the real, selectable text the same capillary edge as the art.
// Their only job is to vary opacity. Letterforms and line breaks never move.
const textMasks=[]
function setUpTypeWash(){
 const w=192,h=64,m=cn(w,h),ctx=m.getContext('2d'),pixels=ctx.createImageData(w,h),front=new Float32Array(w*h)
 let n=49627
 const rnd=()=>{n=n*16807%2147483647;return n/2147483647-.5}
 for(let y=0,i=0;y<h;y++){
  for(let x=0;x<w;x++,i++){
   front[i]=.16+.47*x/w+.21*y/h+.056*Math.sin(x*.25+2.7*Math.cos(y*.19))+.018*Math.sin(y*.8+x*.66)+.084*rnd()
  }
 }
 for(let t=0;t<=28;t++){
  for(let i=0;i<w*h;i++)pixels.data[i*4+3]=Math.round(ease((t/28-front[i]+.12)/.24)*255)
  ctx.putImageData(pixels,0,0);textMasks.push('url('+m.toDataURL()+')')
 }
}
let prevMask=-1
function printInk(t){
 const v=Math.round(bound(t)*28)
 if(v===prevMask)return
 prevMask=v;caption.style.opacity=v===0?'0':'1'
 caption.style.maskImage=v>0&&v<28&&textMasks[v]?textMasks[v]:'none'
}
function controls(k){
 $('prev').disabled=k===first
 if($('prev').disabled&&document.activeElement===$('prev'))$('next').focus()
 $('next').firstElementChild.textContent=k===last?'Done':'Next'
 $('next').lastElementChild.toggleAttribute('hidden',k===last)
 $('fraction').textContent=two(k-first+1)+' / '+two(last-first+1)
 $('measure').setAttribute('aria-label','Still '+(k-first+1)+' of '+(last-first+1)+'. Open chapter overview')
 for(let j=0;j<chap.length;j++){
  dots[j].hidden=j<first||j>last
  dots[j].classList.toggle('active',k===j);dots[j].classList.toggle('past',j<k)
  $('tiles').children[j].setAttribute('aria-current',String(k===j))
 }
}
function letter(k){
 setLine(caption,k)
 paper.setAttribute('aria-label',chap[k].description)
 $('viewport').scrollTop=0
}
function stop(){++actions;cancelAnimationFrame(anim);anim=0}
let displayed=-1
function expose(k,imgs){
 displayed=k;painter.choose(k,imgs);letter(k)
}
function paintFrame(t,out=false){
 painter.paint(t,out)
 printInk(out?1-ease(t/.78):ease((t-.11)/.62))
}
function settled(){painter.paint(1);printInk(1)}
function transitionTime(t,replace,hasOld){
 // Let the last pigment evaporate from the paper before the next drops land.
 const leaving=hasOld?475:0
 if(t<leaving){paintFrame(t/leaving,true);return false}
 replace()
 const enter=bound((t-leaving)/1660)
 paintFrame(enter)
 return enter>=1
}
async function turnTo(k,replay=false){
 stop()
 const ticket=actions
 const from=displayed
 index=k;controls(k)
 const [renderer,images]=await Promise.all([assets,artAt(k)])
 if(actions!==ticket)return
 if(!painter)painter=renderer
 let changed=false
 const change=()=>{if(!changed){expose(k,images);changed=true}}
 if(speed===0||document.hidden){change();settled();animatingOut=false}
 else{
  const haveOld=from!==-1&&!replay&&from!==k&&!animatingOut
  let start
  const tick=now=>{
   if(actions!==ticket)return
   if(start==null)start=now
   const done=transitionTime((now-start)/speed,change,haveOld)
   if(done){anim=0;animatingOut=false}
   else{animatingOut=haveOld&&!changed;anim=requestAnimationFrame(tick)}
  }
  anim=requestAnimationFrame(tick)
 }
 if(k+1<chap.length)artAt(k+1).catch(()=>{})
}
let animatingOut=false
async function refreshPainting(){
 stop();const ticket=actions
 const images=await artAt(index);if(ticket!==actions)return
 expose(index,images);settled();animatingOut=false
}
function overview(completed=false){
 if(painter)refreshPainting()
 if(!gallery.open){
  gallery.showModal();$('tiles').children[index].focus({preventScroll:true})
  if(completed)$('restart').focus({preventScroll:true})
 }
}
function dismiss(){
 if(embedded){stop();parent.postMessage({kind:'ids-chapter-close'},'*')}
 else overview(true)
}
function forward(){if(index===last)dismiss();else turnTo(index+1)}
function back(){if(index>first)turnTo(index-1)}
function modal(){return gallery.open||editor.open}
$('prev').onclick=back
$('next').onclick=forward
$('skip').onclick=dismiss
$('measure').onclick=$('showPages').onclick=()=>overview()
$('toPlan').textContent=embedded?'Back to storyboard':'Close overview'
$('toPlan').onclick=()=>{gallery.close();if(embedded)dismiss()}
$('restart').onclick=()=>{gallery.close();group(null);turnTo(0,true)}
for(const d of [gallery,editor]){
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{
  if(e.target!==d)return
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
}
let pointer,suppressClick=0
$('page').addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY,n:e.pointerId}})
$('page').addEventListener('pointerup',e=>{
 if(!pointer||e.pointerId!==pointer.n)return
 const x=e.clientX-pointer.x,y=e.clientY-pointer.y
 if(e.pointerType!=='mouse'&&Math.abs(x)>45&&Math.abs(x)>1.8*Math.abs(y)){
  suppressClick=performance.now()+550
  if(x<0)forward()
  else back()
 }
 pointer=null
})
$('page').addEventListener('pointercancel',()=>{pointer=null})
paper.onclick=()=>{if(performance.now()>=suppressClick)forward()}
$('viewport').addEventListener('keydown',e=>{if(e.key===' '&&e.target===$('viewport')){e.preventDefault();forward()}})
window.addEventListener('keydown',e=>{
 if(modal()||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return
 const shortcut={ArrowRight:forward,ArrowLeft:back,Home:()=>turnTo(first),End:()=>turnTo(last),Escape:dismiss,r:()=>turnTo(index,true)}
 if((e.key===' '||e.key==='Enter')&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)forward();return}
 if(Object.hasOwn(shortcut,e.key)){e.preventDefault();if(!e.repeat)shortcut[e.key]()}
})
function typeSize(){
 $('scale').value=$('size').value+'%'
 $('book').style.setProperty('--scale',Number($('size').value)/100)
}
function typeface(){
 $('book').classList.toggle('lexend',$('type').value==='game')
}
$('size').oninput=typeSize;$('type').onchange=typeface
$('speed').value=String(speed)
$('speed').onchange=()=>{speed=Number($('speed').value)}
motion.addEventListener('change',()=>{
 speed=motion.matches?0:1;$('speed').value=String(speed)
 if(painter)refreshPainting()
})
function setWords(){
 notes[index]=$('words').value.trim()||source[index]
 setLine(caption,index);$('restore').disabled=source[index]===notes[index]
}
$('words').oninput=setWords
$('restore').onclick=()=>{$('words').value=source[index];setWords()}
$('settings').onclick=()=>{
 if(painter)refreshPainting()
 $('editName').textContent=two(index+1)+' · '+chap[index].short
 $('words').value=notes[index];$('restore').disabled=source[index]===notes[index]
 editor.showModal();editor.scrollTop=0
}
$('adjust').onsubmit=e=>e.preventDefault()
$('again').onclick=()=>{editor.close();turnTo(index,true)}
function download(name,content,format){
 const anchor=document.createElement('a')
 anchor.href=URL.createObjectURL(new Blob([content],{type:format+';charset=utf-8'}))
 anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove()
 setTimeout(()=>URL.revokeObjectURL(anchor.href),30000)
}
$('saveReader').onclick=()=>{
 const doc=saveShell({text:notes,type:$('type').value,scale:Number($('size').value),speed})
 download('IDS-Chapter-1-review.html',doc,'text/html')
}
$('save').onclick=()=>{
 const lines=['Idle Dyson Swarm · Chapter 1','']
 chap.forEach((s,i)=>{if(!i||chap[i-1].entry!==s.entry)lines.push(s.entry+' · '+s.passage,'')
 lines.push(two(i+1)+' · '+s.short,notes[i],'')})
 download('IDS-Chapter-1-text.txt',lines.join('\r\n'),'text/plain')
}
window.addEventListener('message',e=>{
 if(!embedded||e.source!==parent||e.data?.kind!=='ids-chapter-open')return
 for(const d of [gallery,editor])if(d.open)d.close()
 turnTo(requestScene(e.data.entry,e.data.start),true)
})
window.addEventListener('hashchange',()=>{if(!modal())turnTo(locationIndex(),true)})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&painter)refreshPainting()})
async function init(){
 typeSize();typeface()
 const k=locationIndex()
 const boot=turnTo(k,true)
 setUpTypeWash()
 await Promise.all([boot,document.fonts.ready])
 if(embedded)parent.postMessage({kind:'ids-chapter-ready'},'*')
}
// The film and storyboard exporters wait for the reader and fonts.
window.begun=init()
