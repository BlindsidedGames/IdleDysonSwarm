const fs=require('node:fs'),path=require('node:path'),url=require('node:url')
const pw=require(process.env.PW||'playwright')
process.chdir(__dirname)
const read=file=>fs.readFileSync(file,'utf8')
const html=read('../IDS-Chapter-1.html')
const scenes=JSON.parse(read('chapter.json'))
// Match the multi-line reader hook on both LF and Windows CRLF checkouts.
const base=read('../../storyboard.template.html').replaceAll('\r\n','\n')
let next=base.replace('</style>',()=>'\n'+read('host.css')+'</style>')
 .replace('<h2>Chapter 1</h2>','<div class="chapterBar"><h2>Chapter 1</h2><button class="preview" id="readAll" aria-haspopup="dialog">Read Chapter 1 · 7 stills</button></div>')
 .replace('Previews use still descriptions. Suggested passages appear where the milestones could fit.', 'Chapter 1 has seven illustrated stills. The later chapters use descriptions.')
 .replace(' selected=btn.dataset.open\n hideVeil()', " selected=btn.dataset.open\n if(['1.1','1.2','1.3'].includes(selected)){readInk(selected);return}\n hideVeil()")
 .replace('</script></body></html>',()=>'</script><script type="application/json" id="chapter-reader">'+JSON.stringify(html).replaceAll('<','\\u003c')+'</script><script>\n'+read('host.js')+'\n</script></body></html>')
if(!next.includes('readInk(selected)'))throw Error('Original button handler could not be located')
;(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--use-mock-keychain']:[]})
 try{
  const page=await browser.newPage({viewport:{width:400,height:800},reducedMotion:'reduce'})
  await page.goto(url.pathToFileURL(path.resolve('../IDS-Chapter-1.html')).href)
  await page.evaluate(()=>begun)
  const thumbs=await page.evaluate(async()=>{
   const small=cn(270),dc=small.getContext('2d')
   dc.imageSmoothingEnabled=true;dc.imageSmoothingQuality='high'
   const out=[]
   for(let k=0;k<chap.length;k++){
    await turnTo(k);dc.clearRect(0,0,270,270)
    dc.drawImage(document.querySelector('canvas'),0,0,270,270)
    out.push(small.toDataURL('image/webp',.91))
   }
   return out
  })
  const cut=next.indexOf('<section id="chapter-2">')
  let c=0
  const front=next.slice(0,cut).replaceAll('<div>Still description</div>','<div>Ink wash</div>').replace(/<div class="visual">(<div class="num">.*?<\/div>)<p>(.*?)<\/p><\/div>/g,(whole,number,desc)=>{
   const k=c++;return '<div class="visual"><button data-still="'+k+'" title="Read from this still" aria-label="Read from '+scenes[k].short+'" aria-haspopup="dialog"><img loading="lazy" src="'+thumbs[k]+'" alt=""></button><p>'+number.replace('<div','<span').replace('</div>','</span>')+desc+'</p></div>'
  })
  if(c!==7)throw Error('Expected seven paintings. Found '+c)
  next=front+next.slice(cut)
  fs.writeFileSync('../../IDS-Story-and-Ink-Plan.html',next)
  console.log('Storyboard with Chapter 1 reader',next.length,'characters')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,480));process.exitCode=1})
