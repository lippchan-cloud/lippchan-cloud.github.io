import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,replay} from '../../../qianshan/rules.mjs'
import {Practice} from '../../../qianshan/practice.mjs'
import {rig,lifts} from '../../../qianshan/motion.mjs'

function duel(kind=0,d=92,boss=false){
 const log=[]
 const g=new Game(72,(kind,who,data)=>log.push({tick:g.t,kind,who,data}))
 g.units=[];g.nextBoss=g.nextWave=Infinity;g.stage=1
 const e=g.spawn(0,d,kind,boss);e.age=18;e.hp=e.max=5000
 return {g,e,log}
}
test('三段剑招按触发时刻命中，重劈可中断，挥空不造成伤害',()=>{
 const {g,e,log}=duel()
 g.step()
 assert.equal(e.hp,e.max)
 const hit=g.p.action.strike
 while(g.t<hit-1)g.step()
 assert.equal(e.hp,e.max);g.step()
 assert.equal(log.find(l=>l.kind==='hit').tick,hit)
 while(log.filter(l=>l.kind==='slash').length<3&&g.t<100)g.step()
 assert.deepEqual(log.filter(l=>l.kind==='slash').map(l=>l.data.style),[0,1,2])
 assert.ok(e.stun>0);assert.equal(e.action,null)
 const miss=duel(0,159)
 miss.g.step()
 miss.e.x=260
 for(let i=0;i<8;i++)miss.g.step()
 assert.equal(miss.e.hp,miss.e.max)
})
test('闪避取消起手、单次穿透、四帧输入缓存及过期清理',()=>{
 const {g,e,log}=duel()
 g.have.dash=g.have.jump=1;g.step();g.step(100,0,1)
 assert.equal(g.p.action,null)
 let last=0
 for(let i=0;i<7;i++){
  assert.ok(g.p.x>last);last=g.p.x
  g.step(100,0,i===5?2:0)
 }
 assert.equal(g.p.x,248)
 assert.equal(log.filter(x=>x.kind==='hit'&&x.who===e).length,1)
 assert.equal(log.filter(x=>x.kind==='slash').length,0)
 g.step();assert.equal(g.p.jump,26)
 g.cd.dash=19
 for(let i=0;i<29;i++)g.step(0,0,i===0?1:0)
 assert.equal(g.p.dash,0)
})
test('近战、弓箭、飞跃有前摇，离开预警区可躲开',()=>{
 const {g,e}=duel(0,59);g.cd.blade=500;g.step()
 assert.equal(g.p.hp,120)
 const release=e.action.strike
 while(g.t<release)g.step(0,100)
 assert.equal(g.p.hp,120)
 const archer=duel(2,330);archer.e.cd=1;archer.g.step()
 assert.ok(archer.e.action.ranged)
 assert.equal(archer.g.shots.length,0)
 for(let i=0;i<14;i++)archer.g.step(0,100)
 assert.equal(archer.g.shots.length,1)
 assert.equal(Math.abs(archer.g.shots[0].dy),0)
 const ice=duel(2,330,true);ice.e.cd=1;ice.g.cd.blade=500
 for(let i=0;i<20;i++)ice.g.step()
 assert.ok(ice.e.x>0&&ice.e.x<330)
 for(let i=0;i<12;i++)ice.g.step()
 assert.equal(ice.e.x,0);assert.ok(ice.g.p.hp<120)
})
test('演武场独立开放四种神功，普通局仍遵守宝箱限制',()=>{
 const g=new Practice(42),normal=new Game(42)
 g.step(1,0,1);normal.step(1,0,1)
 assert.equal(g.cd.dash,60);assert.equal(normal.p.dash,0)
 for(let i=0;i<500;i++)g.step(0,0,i%80===0?14:0)
 assert.equal(g.t,501);assert.equal(g.level,1);assert.equal(g.choice,null)
 assert.ok(g.stage>0)
 const boss=g.spawn(0,150,1,true)
 g.hit(boss,100000)
 assert.ok(!g.items.some(e=>e.type==='chest'))
})
test('八个朝向的骨架投影无无效值，手腕持剑，起落高度对称',()=>{
 assert.equal(lifts(0),0);assert.equal(lifts(27),0);assert.equal(lifts(13.5),116)
 for(let i=0;i<8;i++)for(let j=0;j<60;j++){
  const t=j/4,heading=i*Math.PI/4
  const p=rig({hero:true,kind:0,phase:t,motion:1,t,heading,attack:{start:0,strike:5,end:13,angle:heading,style:i%3}})
  for(const chain of [...p.arms,...p.legs])assert.ok(chain.bones.flat().every(Number.isFinite))
  assert.deepEqual(p.bladeBase,p.arms[1].bones[2])
  assert.ok(p.tip.every(Number.isFinite))
 }
})
test('维护前正在玩的第一版对局仍能复算，客户端无法覆盖签发版本',()=>{
 const g=new Game(72,undefined,1),events=[]
 let x=0,y=0
 while(g.t<1800&&!g.over){
  if(g.choice){events.push([g.t,0]);g.choose(0);continue}
  if(!(g.t%35)){x=Math.round(90*Math.cos(g.t/44));y=Math.round(90*Math.sin(g.t/44));events.push([g.t,x,y,0])}
  g.step(x,y)
 }
 assert.deepEqual(replay(72,1800,events,1),{score:3006,ticks:1800,kills:96,level:7,bosses:1})
})
test('闪避提示要求实际避伤，重复接触及普通无敌不重复触发',()=>{
 const {g,log}=duel(0,470)
 g.have.jump=1
 g.step(0,0,2)
 assert.equal(log.some(e=>e.kind==='evade'),false)
 g.hurt(50);g.hurt(50)
 assert.equal(g.p.hp,120)
 assert.equal(log.filter(e=>e.kind==='evade').length,1)
 for(let i=0;i<40;i++)g.step()
 g.hurt(10);g.hurt(10)
 assert.equal(g.p.hp,110)
 assert.equal(log.filter(e=>e.kind==='evade').length,1)
})
