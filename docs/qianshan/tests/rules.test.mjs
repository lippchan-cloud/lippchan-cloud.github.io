import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,active,cards,masters,replay,HZ,exp} from '../../../qianshan/rules.mjs'
function one(g,id){
 g.choice={source:'level',options:[id],refresh:0}
 assert.ok(g.choose(0))
}
test('全图收取、鸡腿、四品丹与连续升级不丢奖励',()=>{
 const g=new Game(555)
 g.p.hp=20
 g.items=exp.map((_,grade)=>({type:'xp',x:602,y:112,grade}))
 g.items.push({type:'food',x:603,y:17},{type:'chest',x:684,y:22,reward:'array'})
 g.unlocked.add('array')
 g.collect();assert.equal(g.xp,0)
 g.items.push({type:'vacuum',x:0,y:40})
 g.collect()
 assert.equal(g.p.hp,54);assert.equal(g.items.length,0)
 assert.equal(g.choice.source,'chest');assert.ok(g.choice.options.includes('array'))
 assert.equal(g.queue.length,g.level-1)
 const level=g.level
 for(let i=0;i<level;i++){assert.equal(g.step(),false);assert.ok(g.choose(0))}
 assert.equal(g.choice,null);assert.equal(g.t,0)
})
test('首次神功限宝箱，专属神功仅在对应高手被击败后出现',()=>{
 for(let i=0;i<4;i++){
  const g=new Game(i+1),id=masters[i][2]
  g.stage=1
  for(const source of ['level','chest']){
   for(let n=0;n<100;n++){
    g.choice={source};g.draw()
    assert.ok(g.choice.options.every(k=>source==='level'?cards[k].kind!==2:!active.includes(k)))
   }
  }
  g.hit(g.spawn(0,30,i,true),10000);g.choice=null;g.collect()
  assert.equal(g.wins,1);assert.equal(g.choice.source,'chest')
  assert.equal(g.choice.options[0],id)
  assert.equal([...g.unlocked].filter(k=>active.includes(k)).length,1)
  g.choose(0)
  let seen=false
  for(let n=0;n<100;n++){g.choice={source:'level'};g.draw();if(g.choice.options.includes(id))seen=true}
  assert.ok(seen)
 }
})
test('武学满级退出卡池、秘籍只进阶一次，刷新与额外选项独立',()=>{
 for(const c of Object.values(cards).filter(c=>c.kind===1||c.kind===2)){
  const g=new Game(222)
  g.have[c.id]=c.max-1;g.choice={source:'level'}
  for(let n=0;n<100;n++){g.draw();assert.ok(!g.choice.options.includes('+'+c.id))}
  one(g,c.id)
  let seen=false
  for(let n=0;n<100;n++){
   g.choice={source:'chest'};g.draw()
   assert.ok(!g.choice.options.includes(c.id))
   if(g.choice.options.includes('+'+c.id))seen=true
  }
  assert.ok(seen);const score=g.score
  one(g,'+'+c.id);assert.equal(g.score,score+500)
  g.choice={source:'level'}
  for(let n=0;n<50;n++){g.draw();assert.ok(!g.choice.options.includes('+'+c.id))}
 }
 const g=new Game(122);g.have.extra=3;g.have['+reroll']=1;g.queue.push({source:'level'});g.offer()
 assert.equal(new Set(g.choice.options).size,6);assert.ok(g.choose(-1));assert.ok(g.choose(-1));assert.ok(!g.choose(-1))
})
test('神功按键、跳跃避伤、冷却、落地与吸血',()=>{
 const g=new Game(14)
 g.units=[];g.cast('jump');assert.equal(g.p.jump,0)
 for(const id of active)one(g,id)
 g.step(100,0,2);assert.equal(g.p.jump,26);g.hurt(80);assert.equal(g.p.hp,120)
 const cd=g.cd.jump;g.cast('jump');assert.equal(g.cd.jump,cd)
 for(let i=0;i<26;i++)g.step()
 assert.equal(g.p.jump,0);g.step(100,0,1);assert.ok(g.p.dash)
 g.p.hp=12;g.spawn(1,101,3);g.cast('drain');assert.ok(g.p.hp>12)
 const e=g.spawn(1,600,0);g.cast('array');assert.ok(e.hp<=0)
})
test('同一种输入复算得到相同战绩，拒绝虚构选卡、时间和方向',()=>{
 for(let s=1;s<=5;s++){
  const seed=s*56789,g=new Game(seed),events=[]
  while(!g.over&&g.t<130*HZ){
   if(g.choice){
    const i=Math.max(0,g.choice.options.findIndex(id=>id.startsWith('+')||id==='blade'||active.includes(id)))
    events.push([g.t,i]);g.choose(i);continue
   }
   const x=Math.round(100*Math.cos(g.t/46)),y=Math.round(100*Math.sin(g.t/46)),mask=g.t%25===0?15:0
   events.push([g.t,x,y,mask]);g.step(x,y,mask)
  }
  assert.deepEqual(replay(seed,g.t,events),g.result())
 }
 for(const events of [[[0,1]],[[0,200,0,0]],[[0,0,0,16]],[[1,0,0,0]]])assert.throws(()=>replay(1,1,events))
 assert.throws(()=>replay(1,10000000,[]))
})
