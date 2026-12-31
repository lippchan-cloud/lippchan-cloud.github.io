import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {replay,VERSION} from '../../../qianshan/rules.mjs'

test('注册、登录、跨域限制、本人对局、重放复核与两个独立榜单',async t=>{
 const port=41000+process.pid%15000,origin='http://127.0.0.1:'+port
 const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{PORT:String(port)}})
 t.after(()=>child.kill())
 await once(child.stdout,'data')
 const call=async(action,request={},token='',requestId=randomUUID(),site=origin)=>{
  const res=await fetch(origin+'/qianshan/api/v1/'+action,{method:'POST',headers:{Origin:site,'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({requestId,timestamp:Date.now(),request})})
  return res.json()
 }
 const creds={name:'山海_1',password:randomUUID()}
 assert.equal((await call('me')).code,401)
 assert.equal((await call('register',creds,'',randomUUID(),'https://invalid.example')).code,403)
 const {token}= (await call('register',creds)).data
 assert.ok(token)
 assert.equal((await call('register',creds)).code,10003)
 assert.equal((await call('login',{...creds,password:randomUUID()})).code,10004)
 const second=(await call('login',creds)).data.token
 const other=(await call('register',{...creds,name:'山海_2'})).data.token
 const reqId=randomUUID()
 const run=(await call('runs',{version:VERSION},token,reqId)).data
 assert.deepEqual((await call('runs',{version:VERSION},token,reqId)).data,run)
 const fake={id:run.id,ticks:8,events:[],score:999999}
 assert.equal((await call('settle',fake,other)).code,10110)
 assert.equal((await call('settle',{...fake,ticks:900},token)).code,10111)
 assert.equal((await call('settle',{...fake,events:[[0,3]]},token)).code,10113)
 const result=await call('settle',fake,token)
 assert.deepEqual(result.data.result,replay(run.seed,8,[]))
 assert.deepEqual(await call('settle',{...fake,ticks:15},token),result)
 const another=await call('runs',{version:VERSION},other)
 const out=await call('settle',{id:another.data.id,ticks:17,events:[]},other)
 assert.equal(out.data.timeRank,1)
 assert.equal((await call('leaders',{by:'score'},second)).data.mine.rank,1)
 assert.equal((await call('leaders',{by:'time'},second)).data.mine.rank,2)
 assert.equal((await call('logout',{},token)).code,200)
 assert.equal((await call('me',{},token)).code,401)
 assert.equal((await call('me',{},second)).data.ticks,8)
})
