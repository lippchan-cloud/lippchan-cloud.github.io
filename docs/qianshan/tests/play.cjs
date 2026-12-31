const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const base='http://127.0.0.1:4207/qianshan/',name='游侠'+randomUUID().slice(0,8),pw=randomUUID()
;(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[]
 try{
  const session=async mobile=>{
   const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile})
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(base)
   return p
  }
  const a=await session(false)
  await a.click('#account');await a.click('#switch')
  for(const [p,first] of [[a,true],[null,false]]){
   const page=p||await session(true)
   if(!first)await page.click('#account')
   await page.fill('[name=name]',name);await page.fill('[name=password]',pw);await page.click('form button')
   await page.locator('#username',{hasText:name}).waitFor({timeout:3500})
   if(first){
    await page.click('#start');await page.waitForSelector('#field')
    let chosen=0,won=false,stop=Date.now()+72000
    while(Date.now()<stop){
     const phase=await page.evaluate(()=>({
      over:!!document.querySelector('#back'),deal:!!document.querySelector('.card'),
      title:document.querySelector('#headline')?.textContent,time:document.querySelector('#time').textContent,
      skills:Array.from(document.querySelectorAll('.card strong'),e=>e.textContent)
     }))
     if(phase.over)break
     if(phase.deal){
      chosen++
      if(phase.title.includes('宝箱'))won=true
      if(chosen===1||phase.title.includes('宝箱'))await page.waitForTimeout(280),await page.screenshot({path:won?'chest.jpg':'deal.jpg'})
      const picks=['剑荡千山','流云剑','惊雷指','落星镖','离火符','回风刃','引气','疾风','开山']
      const pick=phase.title.includes('宝箱')?0:Math.max(0,phase.skills.indexOf(picks.find(x=>phase.skills.includes(x))))
      await page.locator('.card').nth(pick).click({timeout:1800})
      continue
     }
     if(phase.time>'00:46'&&won)break
     const key=['KeyD','KeyS','KeyA','KeyW'][Math.floor(Date.now()/1550)%4]
     await page.keyboard.down(key);await page.waitForTimeout(160);await page.keyboard.up(key)
     if(won)for(const k of ['KeyQ','Space','KeyE','KeyR'])await page.keyboard.press(k)
    }
    console.log('selected',chosen,'boss chest',won)
    if(!await page.locator('#back').count()){
     await page.click('#pause');const old=await page.textContent('#time');await page.waitForTimeout(1100)
     assert.equal(await page.textContent('#time'),old)
     await page.click('#finish')
    }
    await page.locator('#save',{hasText:'得分榜第'}).waitFor({timeout:8000})
    console.log('settlement',await page.textContent('#save'));await page.click('#back')
    await page.click('#account');await page.click('#logout');await page.locator('#username',{hasText:'侠客登录'}).waitFor({timeout:2500})
    assert.equal(await page.textContent('#username'),'侠客登录')
   }else{
    await page.click('#rank');await page.locator('.me').waitFor()
    assert.ok((await page.textContent('.me')).includes(name))
    await page.getByText('存活榜',{exact:true}).click();await page.locator('.me').waitFor()
    await page.screenshot({path:'ranks.jpg'})
    await page.click('.close');await page.click('#start');await page.waitForSelector('#field')
    const client=await page.context().newCDPSession(page)
    for(const [type,touchPoints] of [['touchStart',[{x:104,y:511}]],['touchMove',[{x:170,y:480}]]])
      await client.send('Input.dispatchTouchEvent',{type,touchPoints})
    assert.equal(await page.isVisible('#stick'),true)
    await page.waitForTimeout(900);await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.equal(await page.isVisible('#stick'),false)
   }
  }
  assert.deepEqual(errors,[]);console.log('Browser OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
