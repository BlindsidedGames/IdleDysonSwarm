// Offline art packaging. Original PNGs and all language strings stay independent.
const fs=require('node:fs'), path=require('node:path')
const pw=require(process.env.PW || 'playwright')
process.chdir(__dirname)
const chapter=JSON.parse(fs.readFileSync('chapter.json','utf8'))
;(async()=>{
 const browser=await pw.chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--use-mock-keychain']:[]})
 try{
  const p=await browser.newPage()
  await p.addScriptTag({path:path.resolve('pigment.js')})
  const data={stock:await p.evaluate(()=>stock()),scenes:[]}
  for(let [i,s] of chapter.entries()){
   const src='data:image/png;base64,'+fs.readFileSync('../art/'+s.id+'.png','base64')
   const k=await p.evaluate(([src,i,marks])=>prepare(src,i,marks),[src,i,s.drops])
   console.log(s.id,k.art.length,k.map.length)
   data.scenes.push(k)
  }
  fs.writeFileSync('plates.json', JSON.stringify(data))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(-550));process.exitCode=1})
