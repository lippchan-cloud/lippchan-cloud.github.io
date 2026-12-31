// Exercises the real keyboard and pointer handlers. Never creates a ranked match.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:4207/qianshan/'
const skills=[['KeyQ','dash',2],['Space','jump',2],['KeyE','array',4],['KeyR','drain',4]]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[]
 try{
  for(const [width,height] of [[1280,720],[390,844],[844,390]]){
   const mobile=width<900
   const p=await browser.newPage({viewport:{width,height},hasTouch:mobile})
   p.setDefaultTimeout(12000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/v1\/(runs|settle)/.test(r.url()))errors.push('演武场请求了排位接口')})
   await p.goto(base+'#practice')
   await p.click('#practice')
   await p.waitForSelector('#field')
   assert.equal(await p.textContent('#points'),'演武场')
   if(!mobile)await p.keyboard.down('KeyD')
   for(const [i,[key,id,cd]] of skills.entries()){
    if(mobile)await p.tap('[data-cast="'+i+'"]')
    else await p.keyboard.press(key)
    const counter=p.locator('#cd'+id)
    await counter.waitFor({state:'visible',timeout:3000})
    assert.equal(await counter.innerText(),String(cd))
    if(!mobile&&i===0)await p.keyboard.up('KeyD')
    await p.waitForTimeout([350,1000,600,300][i])
   }
   await p.click('#pause');await p.click('#finish');await p.waitForSelector('#home')
   await p.close()
   console.log(width+'×'+height+' 试招与退出通过')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
