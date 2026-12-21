// Render each wash from the reader at a fixed time. No simulated live game state.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const pw=require(process.env.PW||'playwright')
process.chdir(path.resolve(__dirname,'..'))
const fps=30,inFrames=72,holds=[168,240,111,108,132,120,108]
const names=JSON.parse(fs.readFileSync('src/chapter.json','utf8')).map(p=>p.id)
;(async()=>{
 const b=await pw.chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--use-mock-keychain']:[]})
 let enc
 try{
  const p=await b.newPage({viewport:{width:432,height:768},deviceScaleFactor:2.5,reducedMotion:'reduce'})
  p.on('pageerror',e=>console.error(e.message.slice(0,350)))
  await p.goto(require('node:url').pathToFileURL(path.resolve('IDS-Chapter-1.html')).toString())
  await p.evaluate(()=>begun)
  await p.addStyleTag({path:path.resolve('src/film.css')})
  await p.evaluate(()=>document.fonts.ready)
  fs.mkdirSync('stills',{recursive:true})
  enc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0',
     '-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
     '-c:v','libx264','-threads','6','-preset','fast','-crf','16','-an','-movflags','+faststart','-metadata','title=Idle Dyson Swarm · Chapter I','IDS-Chapter-1.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
  const finished=once(enc,'exit')
  let count=0
  async function push(buffer,n=1){
   for(let i=0;i<n;i++){if(!enc.stdin.write(buffer))await once(enc.stdin,'drain');count++}
  }
  const snap=()=>p.screenshot({type:'jpeg',quality:97})
  for(let k=0;k<names.length;k++){
   const checked=await p.evaluate(async i=>{
     await turnTo(i);return {text:$('story').textContent===chap[i].text,crop:$('viewport').scrollHeight-$('viewport').clientHeight}
   },k)
   console.log('Rendering',names[k],checked,'start',count/fps)
   if(checked.crop>0||!checked.text)throw Error('Inspect '+names[k]+' before rendering')
   for(let i=0;i<inFrames;i++){
    await p.evaluate(t=>paintFrame(t,false),i/inFrames)
    await push(await snap())
   }
   await p.evaluate(()=>settled())
   await p.screenshot({path:'stills/'+names[k]+'.png'})
   await push(await snap(),holds[k])
   const out=k===6?43:26
   for(let i=0;i<out;i++){
    await p.evaluate(t=>paintFrame(t,true),(i+1)/out)
    await push(await snap())
   }
  }
  enc.stdin.end();const [status]=await finished
  if(status)throw Error('Encoder returned '+status)
  console.log('Encoded',count,'frames',count/fps,'seconds')
 }finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1})
