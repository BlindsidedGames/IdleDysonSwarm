(function(){
// Chapter 1 in the local storyboard. The reader loads once and keeps the reviewer's edits in this tab.
const panel=document.createElement('dialog')
panel.id='ink-window';panel.setAttribute('aria-label','Chapter 1 ink washes')
const fallback=document.createElement('button')
fallback.textContent='Skip';fallback.onclick=()=>panel.close()
const frame=document.createElement('iframe')
frame.title='Chapter 1 · Idle Dyson Swarm'
panel.append(fallback,frame);document.body.append(panel)
let loaded=false,pending=null,opener
function readInk(entry='',start=-1){
 opener=document.activeElement
 pending={kind:'ids-chapter-open',entry,start}
 panel.showModal()
 if(!frame.hasAttribute('srcdoc')){
  const firstPage=JSON.parse(document.getElementById('chapter-reader').textContent)
  const setup={"entry":entry,"start":start}
  frame.srcdoc=firstPage.replace('<head>',()=>'<head><script id="ink-open" type="application/json">'+JSON.stringify(setup).replaceAll('<','\\u003c')+'</scr'+'ipt>')
 }else if(loaded){
  frame.contentWindow.postMessage(pending,'*')
 }
 frame.focus()
}
window.addEventListener('message',event=>{
 if(event.source!==frame.contentWindow)return
 if(event.data?.kind==='ids-chapter-ready'){
  loaded=true;fallback.hidden=true
  if(panel.open)frame.focus()
 }else if(event.data?.kind==='ids-chapter-close'&&panel.open)panel.close()
})
panel.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true})})
document.getElementById('readAll').onclick=()=>readInk()
document.querySelectorAll('#chapter-1 .visual button').forEach(b=>{b.onclick=()=>readInk('',Number(b.dataset.still))})

window.readInk=readInk
})();
