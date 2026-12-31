import {issueInputs,playerBlade,approach,advanceStrike,burst} from './combat.mjs'
// Fixed 30 Hz simulation shared by the view and the ranking verifier.
// Inputs are quantized before stepping. Wall time and visual effects never consume game RNG.
export const HZ=30, VERSION=2, MAX_TICKS=HZ*3600
export const bounds={x:706,top:-416,bottom:524}
const tau=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const round=x=>Math.round(x*1e6)/1e6
const cos=a=>round(Math.cos(a)), sin=a=>round(Math.sin(a))
const length=(x,y)=>Math.sqrt(x*x+y*y)||1
const dist=(a,b)=>length(a.x-b.x,a.y-b.y)
const point=(x,y)=>({x:clamp(x,-bounds.x,bounds.x),y:clamp(y,bounds.top,bounds.bottom)})
const stats={
 force:['破军','攻击力增加 18%','sword'],
 guard:['铁衣','防御增加 3 点，每次受伤至少扣 1 点','shield'],
 health:['洗髓','气血上限增加 30，立即回复 45 点','heart'],
 loot:['引气','拾取半径增加 48 步','magnet'],
 reach:['开山','所有招式攻击范围增加 18%','range'],
 haste:['疾风','自动出招频率增加 16%','bolt'],
 pace:['踏雪','移动速度增加 12%','wing'],
 focus:['会心','暴击率增加 9%，暴击造成双倍伤害','star']
}
const skills={
 blade:['流云剑','sword','挥出弧形剑气，横扫前方群敌','剑荡千山','剑气绕身一周，附加八道穿透剑芒'],
 dart:['落星镖','star','飞镖追打最近的敌人','天女散花','镖数翻倍，贯穿沿途敌人'],
 frost:['寒玉诀','snow','寒气向外扩散，减速周围敌人','冰封万里','冻结敌人，寒气范围扩大一半'],
 fire:['离火符','fire','在敌人脚下引爆火符','焚天劫','额外引爆三处火阵，伤害翻倍'],
 ring:['回风刃','ring','飞刃绕身旋斩，切割触碰的敌人','风卷残云','增加三枚飞刃，伤害翻倍'],
 thunder:['惊雷指','bolt','雷电在敌人之间跳跃','九霄雷动','雷击连锁九人并短暂定身']
}
const powers={
 dash:['移形步','wing','沿移动方向冲刺，无敌并斩伤沿途敌人','踏影无痕','冲刺伤害翻倍，冷却减半','Q',6],
 jump:['踏云纵','mountain','跃起避伤，落地震击周围敌人','天外飞仙','凌空斩击全场，落地伤害翻倍','空格',7],
 array:['乾坤阵','range','召唤法阵，重创全场敌人','万剑归宗','法阵伤害翻倍并清除所有飞弹','E',18],
 drain:['饮血刀','drop','重斩身边群敌，按伤害回复气血','血海潮生','吸血翻倍，刀气覆盖全场','R',13],
 double:['聚宝诀','gem','击杀时有几率掉落两倍经验丹','点石成金','每次击杀必掉双倍经验丹'],
 reroll:['观星术','star','升级时有几率获得一次免费刷新','斗转星移','每次选卡均可免费刷新两次'],
 extra:['博闻录','book','增加选卡数量','海纳百川','每次可选六张卡，选卡时回血 10 点']
}
export const active=['dash','jump','array','drain']
export const masters=[
 ['红莲剑姬','沈绯衣','drain','血焰爆裂'],['破阵将军','岳横山','dash','长驱突袭'],
 ['霜华剑仙','白鹤川','jump','凌空坠冰'],['玄冥教主','谢无明','array','玄冥飞阵']
]
export const labels=['属性','技能','神功','秘籍']
export const colors=['#76f4b5','#60bdff','#cd92ff','#ffc649']
export const exp=[2,5,12,30]
export const cards={}
for(const [id,[name,desc,icon]] of Object.entries(stats))
 cards[id]={id,name,desc,icon,kind:0,max:{guard:6,loot:6,reach:6,haste:9,pace:5,focus:10}[id]||Infinity}
for(const [group,kind] of [[skills,1],[powers,2]]){
 for(const [id,[name,icon,desc,book,upgrade,key,cd]] of Object.entries(group)){
  cards[id]={id,name,icon,kind,desc,key,cd,max:kind===1?5:3}
  cards['+'+id]={id:'+'+id,name:book,icon,kind:3,desc:upgrade,max:1,base:id}
 }
}
export const cooldown=(id,n,evo)=>Math.ceil(cards[id].cd*(1-.16*(n-1))*(id==='dash'&&evo?.5:1)*HZ)
export function describe(id,n=1,evo=false){
 const c=cards[id], k=c.base
 if(k)return '进阶「'+cards[k].name+'」 · '+c.desc
 if(c.key)return c.desc+'。冷却 '+(cooldown(id,n,evo)/HZ).toFixed(1)+' 秒'
 if(id==='double'||id==='reroll')return c.desc.replace('有几率','有 '+n*(id==='double'?20:25)+'% 几率')
 if(id==='extra')return '每次可从 '+(3+n)+' 张卡牌中选择一张'
 if(c.kind===1)return c.desc+'。'+({
  blade:'威力 '+(20+8*n)+'，半径 '+(151+13*n),
  dart:'齐发 '+(1+n)+' 枚，每枚 '+(12+4*n)+' 点',
  frost:'威力 '+(14*n+6)+'，减速 '+(1+.2*n).toFixed(1)+' 秒',
  fire:'引爆 '+Math.ceil(n/2)+' 处，每处 '+(35+12*n)+' 点',
  ring:(1+n)+' 枚飞刃，每击 '+(7+4*n)+' 点',
  thunder:'连锁 '+(n+1)+' 人，每击 '+(23+8*n)+' 点'
 })[id]
 return c.desc
}
export const enemies=[
 ['山匪',25,58,10,10],['影刺',30,111,12,18],['弓手',38,63,13,25],['力士',105,51,21,40]
]
export class Game {
 constructor(seed,emit=()=>{},version=VERSION){
  this.classic=version===1
  this.seed=seed>>>0; this.emit=emit
  this.t=0;this.score=0;this.level=1;this.kills=0;this.wins=0;this.xp=0;this.need=8
  this.p={x:0,y:40,hp:120,max:120,dx:1,dy:0,face:1,inv:0,jump:0,dash:0,swing:0}
  this.have={blade:1};this.unlocked=new Set(['double','reroll','extra'])
  this.cd={};this.units=[];this.items=[];this.shots=[];this.attacks=[]
  this.queue=[];this.choice=null;this.over=false;this.serial=0;this.lastMaster=-1
  this.nextWave=30;this.nextBoss=32*HZ;this.stage=0;this.reason=''
  this.refreshStats()
  for(let i=0;i<6;i++)this.spawn(i*tau/6,150+i*47,0)
 }
 random(){
  this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
  return this.seed/4294967296
 }
 roll(a){return a[Math.floor(this.random()*a.length)]}
 refreshStats(){
  const n=id=>this.have[id]||0
  this.power=1+n('force')*.18;this.armor=n('guard')*3
  this.range=1+n('reach')*.18;this.rate=1+n('haste')*.16
  this.speed=187*(1+n('pace')*.12)/HZ;this.radius=106+n('loot')*48;this.crit=.05+n('focus')*.09
 }
 award(value,type){this.score+=value;this.emit('points',this.p,{value,type})}
 draw(){
  const h=this.have, treasure=this.choice.source==='chest'
  const pool=Object.keys(cards).filter(id=>{
   const c=cards[id]
   if((h[id]||0)>=c.max)return false
   if(c.kind===3)return h[c.base]===cards[c.base].max
   if(c.kind===2)return !!h[id]||(treasure&&this.unlocked.has(id))
   return true
  })
  const out=[], add=id=>{if(pool.includes(id))out.push(...pool.splice(pool.indexOf(id),1))}
  const subset=fn=>pool.filter(id=>fn(cards[id],id))
  if(treasure){
   add(this.choice.reward)
   add(this.roll(subset((c,id)=>c.kind===2&&!h[id])))
  }
  if(this.random()<.58)add(this.roll(subset(c=>c.kind===3)))
  if(!treasure&&this.random()<.54)add(this.roll(subset((c,id)=>c.kind>0&&h[id])))
  if(this.level<=3)add(this.roll(subset((c,id)=>c.kind===1&&!h[id])))
  const count=3+(h.extra||0)
  while(out.length<count&&pool.length){
   const weighted=pool.flatMap(id=>Array(cards[id].kind===2?5:cards[id].kind===1||cards[id].kind===3?3:2).fill(id))
   add(this.roll(weighted))
  }
  this.choice.options=out
 }
 offer(){
  if(!this.queue.length||this.over)return
  this.choice=this.queue.shift()
  this.choice.refresh=this.have['+reroll']?2:Number(this.random()<(this.have.reroll||0)*.25)
  this.draw()
 }
 choose(index){
  if(!this.choice||!Number.isInteger(index))return false
  if(index===-1&&this.choice.refresh>0){this.choice.refresh--;this.draw();return true}
  const id=this.choice.options[index]
  if(!id)return false
  const c=cards[id],h=this.have
  h[id]=(h[id]||0)+1
  if(id==='health'){this.p.max+=30;this.heal(45)}
  if(h['+extra'])this.heal(10)
  if(c.kind===3)this.award(500,'秘籍')
  else if(c.kind&&h[id]===1)this.award(c.kind===2?300:120,c.kind===2?'新神功':'新技能')
  if(c.key)this.cd[id]=0
  this.refreshStats();this.emit('learn',this.p,{name:c.name})
  this.choice=null;this.offer();return true
 }
 heal(n){
  const p=this.p, amount=Math.min(n,p.max-p.hp)
  if(amount>0){p.hp+=amount;this.emit('heal',p,{value:amount})}
 }
 spawn(angle,r,kind,boss=false){
  const p=this.p, stage=this.stage, age=this.t/HZ
  let loc=point(p.x+cos(angle)*r,p.y+sin(angle)*r)
  if(dist(loc,p)<r*.63)loc=point(p.x-cos(angle)*r,p.y-sin(angle)*r)
  const [,hp,speed,damage,points]=enemies[kind]
  const max=boss?Math.round(425*Math.pow(stage,1.85)*(1+(age/280)**4)):Math.ceil(hp*(1+age/95+(age/135)**2+(age/174)**5))
  const e={...loc,id:++this.serial,kind,boss,max,hp:max,points:boss?800*stage:points,
    damage:boss?16+stage*3:damage+Math.floor(age/17)+(age>300?Math.floor((age-300)/3):0), speed:(boss?80+stage*4:speed+Math.min(105,age*.25))/HZ,
    chill:0,stun:0,flash:0,cd:boss?38:30+this.roll([0,10,20]),age:0,face:1}
  this.units.push(e)
  if(boss)this.emit('boss',e,{name:masters[kind][0]+' · '+masters[kind][1]})
  return e
 }
 waves(){
  if(this.t>=this.nextBoss&&!this.units.some(e=>e.boss&&e.hp>0)){
   this.stage++
   this.lastMaster=this.roll([0,1,2,3].filter(i=>i!==this.lastMaster))
   this.spawn(this.random()*tau,450,this.lastMaster,true)
   this.nextBoss=this.t+HZ*46
  }
  if(this.t<this.nextWave)return
  this.nextWave=this.t+Math.max(8,25-Math.floor(this.t/260))
  const age=this.t/HZ, size=1+Math.min(5,Math.floor(age/43))
  for(let i=0;i<size&&this.units.length<135;i++){
   const u=this.random()
   this.spawn(tau*this.random(),490+this.random()*210,age>21&&u<.13?3:age>13&&u<.29?2:age>6&&u<.49?1:0)
  }
 }
 hit(e,raw,knock=0){
  if(e.hp<=0)return 0
  const crit=this.random()<this.crit,value=Math.round(raw*this.power*(crit?2:1)),taken=Math.min(e.hp,value)
  e.hp-=value;e.flash=4
  if(knock&&!e.boss&&!this.classic){
   const k=knock/dist(e,this.p)
   e.pushX=(e.x-this.p.x)*k;e.pushY=(e.y-this.p.y)*k
  }else if(knock&&!e.boss){
   const k=knock/dist(e,this.p)
   Object.assign(e,point(e.x+(e.x-this.p.x)*k,e.y+(e.y-this.p.y)*k))
  }
  this.emit('hit',e,{value,crit,knock})
  if(e.hp>0)return taken
  this.kills++;this.score+=e.points
  this.emit('kill',e,{boss:e.boss})
  const drop=(type,grade=0,offset=0)=>this.items.push({...point(e.x+offset,e.y),type,grade,id:++this.serial})
  const u=this.random(),g=e.boss?3:u<.012?3:u<.065?2:u<.31?1:0
  drop('xp',g)
  if(this.have['+double']||this.random()<(this.have.double||0)*.2)drop('xp',g,-17)
  if(this.random()<.049)drop('food',0,22)
  if(this.random()<.016)drop('vacuum',0,-26)
  if(e.boss){
   this.wins++
   this.bossReward(e)
  }
  return taken
 }
 bossReward(e){
  const reward=masters[e.kind][2]
  this.unlocked.add(reward)
  this.items.push({x:e.x,y:e.y,type:'chest',reward,id:++this.serial})
  this.emit('notice',e,{name:'高手已败 · 拾取金色宝箱'})
 }
 hurt(n,source){
  const p=this.p
  if(this.over)return
  if(p.inv>0||p.jump>0||p.dash>0){
   // Only an actual collision in the first 200 ms of an evade earns the cue.
   if(this.t-p.evadeAt<6&&p.evadeCue!==p.evadeAt){
    p.evadeCue=p.evadeAt
    this.emit('evade',p)
   }
   return
  }
  const value=Math.max(1,n-this.armor)
  p.hp=Math.max(0,p.hp-value);p.inv=19;this.emit('hurt',p,{value,angle:source?Math.atan2(p.y-source.y,p.x-source.x):0})
  if(!p.hp){this.over=true;this.reason='力战而竭'}
 }
 collect(){
  const p=this.p
  const all=this.items.some(it=>it.type==='vacuum'&&dist(it,p)<=this.radius)
  if(all)this.emit('notice',p,{name:'乾坤袋 · 全场收取'})
  this.items=this.items.filter(it=>{
   if(!all&&dist(it,p)>this.radius)return true
   this.emit('pick',it,{kind:it.type,grade:it.grade})
   if(it.type==='xp')this.xp+=exp[it.grade]
   if(it.type==='food')this.heal(34)
   if(it.type==='chest')this.queue.push({source:'chest',reward:it.reward})
   return false
  })
  while(this.xp>=this.need){
   this.xp-=this.need;this.level++;this.need=Math.floor(8+this.level*4+this.level**2*.32)
   this.award(80,'升级');this.queue.push({source:'level',level:this.level})
  }
  this.offer()
 }
 near(center,r){return this.units.filter(e=>e.hp>0&&dist(center,e)<r+(e.boss?19:0))}
 cast(id){
  const h=this.have,n=h[id],plus=h['+'+id],p=this.p
  if(!n||this.cd[id]>0||(id==='dash'||id==='jump')&&(p.dash||p.jump))return
  this.cd[id]=cooldown(id,n,plus)
  this.emit('cast',p,{id,name:cards[plus?'+'+id:id].name})
  if(!this.classic){
   if(id==='dash'||id==='jump')p.evadeAt=this.t
   if(id==='array'||id==='drain')p.gesture={id,start:this.t}
  }
  if(id==='dash'){p.dash=8;p.inv=14;p.vx=p.dx;p.vy=p.dy;p.sliced=new Set()}
  if(id==='jump'){
   p.jump=27
   if(plus)for(const e of this.units)this.hit(e,140)
  }
  if(id==='array'){
   this.emit('array',p,{r:920})
   for(const e of this.units)this.hit(e,(100+65*n)*(plus?2:1))
   if(plus)this.shots=[]
  }
  if(id==='drain'){
   const r=plus?2000:325*this.range
   let damage=0
   for(const e of this.near(p,r))damage+=this.hit(e,110+60*n,40)
   this.heal(Math.ceil(damage*(plus?.24:.12)))
   this.emit('drain',p,{r:Math.min(r,850)})
  }
 }
 move(x,y,mask){
  const p=this.p,m=length(x,y)
  for(const id in this.cd)if(this.cd[id]>0)this.cd[id]--
  for(const k of ['inv','swing'])if(p[k])p[k]--
  p.moving=!!(x||y)
  if(p.moving){p.dx=x/m;p.dy=y/m;if(x)p.face=Math.sign(x)}
  if(!this.classic)issueInputs(this,mask,active)
  else for(let i=0;i<4;i++)if(mask&(1<<i))this.cast(active[i])
  const speed=this.speed*(p.jump?1.65:1)
  if(p.dash){
   this.emit('ghost',p,{face:p.face})
   const stride=this.classic?31:burst[8-p.dash]
   Object.assign(p,point(p.x+p.vx*stride,p.y+p.vy*stride))
   for(const e of this.near(p,81*this.range))if(!p.sliced.has(e.id)){
    p.sliced.add(e.id);this.hit(e,(68+this.have.dash*42)*(this.have['+dash']?2:1))
   }
   p.dash--
  }else if(p.moving)Object.assign(p,point(p.x+x/m*speed,p.y+y/m*speed))
  if(p.jump&&!--p.jump){
   const r=221*this.range
   for(const e of this.near(p,r))this.hit(e,(90+this.have.jump*40)*(this.have['+jump']?2:1),65)
   this.emit('land',p,{r});p.inv=8;p.landed=this.t
  }
 }
 orbits(){
  const count=(this.have.ring||0)+1+(this.have['+ring']?3:0)
  return Array.from({length:count},(_,i)=>{
   const a=tau*i/count+this.t*.108*this.rate
   return {x:this.p.x+cos(a)*110*this.range,y:this.p.y+sin(a)*110*this.range,a}
  })
 }
 auto(){
  const p=this.p,h=this.have
  if(h.ring&&this.t%3===0)for(const orb of this.orbits()){
   for(const e of this.near(orb,44*this.range))this.hit(e,(7+4*h.ring)*(h['+ring']?2:1))
  }
  const targets=this.near(p,640*this.range).sort((a,b)=>dist(p,a)-dist(p,b))
  if(!this.classic)playerBlade(this,targets)
  if(!targets.length)return
  const first=targets[0],angle=round(Math.atan2(first.y-p.y,first.x-p.x))
  for(const id of Object.keys(skills)){
   const n=h[id],plus=h['+'+id]
   if(!n||this.cd[id]||id==='ring')continue
   const ready=frames=>{
    this.cd[id]=Math.round(frames/this.rate)
    if(!this.classic&&(!p.offhand||this.t-p.offhand.start>6))p.offhand={id,start:this.t,angle}
   }
   if(id==='blade'){
    if(!this.classic)continue
    const r=(151+13*n)*this.range
    if(dist(first,p)>r)continue
    ready(22-n);p.swing=7;p.face=first.x<p.x?-1:1
    for(const e of this.near(p,r)){
     const dot=((e.x-p.x)*cos(angle)+(e.y-p.y)*sin(angle))/dist(p,e)
     if(plus||dot>-.32)this.hit(e,20+8*n,17)
    }
    this.emit('slash',p,{r,angle,plus})
    if(plus)for(let i=0;i<8;i++)this.missile(i*tau/8,54,true)
   }
   if(id==='dart'){
    ready(32)
    const count=(n+1)*(plus?2:1)
    for(let i=0;i<count;i++){
     const e=targets[i%targets.length]
     this.missile(round(Math.atan2(e.y-p.y,e.x-p.x)),12+4*n,plus,Math.floor(i/targets.length)*2)
    }
   }
   if(id==='frost'){
    const r=206*this.range*(plus?1.5:1)
    if(dist(first,p)>r)continue
    ready(69)
    for(const e of this.near(p,r)){
     this.hit(e,14*n+6)
     e.chill=30+6*n;if(plus)e.stun=e.boss?12:41
    }
    this.emit('frost',p,{r})
   }
   if(id==='fire'){
    ready(58)
    for(let j=0;j<Math.ceil(n/2)+(plus?3:0);j++){
     const at=targets[j%targets.length],r=92*this.range
     for(const e of this.near(at,r))this.hit(e,(35+12*n)*(plus?2:1))
     this.emit('fire',at,{r})
    }
   }
   if(id==='thunder'){
    ready(46)
    let at=p
    for(const e of targets.slice(0,plus?9:n+1)){
     this.emit('bolt',at,{tx:e.x,ty:e.y});this.hit(e,23+8*n)
     if(plus)e.stun=13
     at=e
    }
   }
  }
 }
 missile(a,value,pierce,delay=0){
  this.shots.push({x:this.p.x,y:this.p.y,dx:cos(a)*20,dy:sin(a)*20,value,pierce,life:33,delay,hits:new Set()})
 }
 hostileShot(e,a,speed){
  this.shots.push({x:e.x,y:e.y,dx:cos(a)*speed,dy:sin(a)*speed,value:e.damage,life:127,enemy:true})
 }
 enemyTurn(){
  const p=this.p
  for(const e of this.units){
   if(e.hp<=0)continue
   e.age++
   if(e.flash)e.flash--
   if(!this.classic&&e.pushX!==undefined){
    Object.assign(e,point(e.x+e.pushX*.44,e.y+e.pushY*.44))
    e.pushX*=.56;e.pushY*=.56
    if(Math.abs(e.pushX)+Math.abs(e.pushY)<.4)e.pushX=e.pushY=undefined
   }
   if(e.stun){
    if(e.action&&e.action.strike>=this.t){e.action.start++;e.action.strike++;e.action.end++}
    e.stun--;continue
   }
   const d=dist(e,p),nx=(p.x-e.x)/d,ny=(p.y-e.y)/d
   const ranged=!e.boss&&e.kind===2
   const speed=e.speed*(e.chill>0?.32:1)
   if(e.chill)e.chill--
   if(!this.classic){
    if(!e.busy){
     e.cd--
     advanceStrike(this,e,point)
     approach(this,e,d,nx,ny,speed,point)
    }
   }else if(!e.busy){
    e.face=nx<0?-1:1
    if(d>(ranged?310:25))Object.assign(e,point(e.x+nx*speed,e.y+ny*speed))
    if(e.age>12&&d<(e.boss?51:32))this.hurt(e.damage,e)
    if(--e.cd<=0){
     if(ranged&&d<590){this.hostileShot(e,round(Math.atan2(ny,nx)),7);e.cd=80}
     if(e.boss){
      const kind=e.kind,delay=kind===1?24:32
      e.busy=true
      const dest=kind===1?point(p.x+nx*90,p.y+ny*90):{x:p.x,y:p.y}
      this.attacks.push({e,kind,...dest,sx:e.x,sy:e.y,r:[144,47,120,66][kind],delay,total:delay})
      e.cd=Math.max(42,89-this.stage*4)
     }
    }
   }
  }
  // Local separation keeps packs legible and avoids quadratic crowd work.
  const grid=new Map()
  for(const e of this.units){
   if(e.hp<=0||e.busy)continue
   const index=Math.floor(e.x/49)+64*Math.floor(e.y/49)
   for(const offset of [-65,-64,-63,-1,0,1,63,64,65]){
    const other=grid.get(index+offset)
    if(!other)continue
    const d=dist(e,other),size=other.boss||e.boss?48:34
    if(d>=size)continue
    const m=(size-d)*.15/d
    Object.assign(e,point(e.x+(e.x-other.x)*m,e.y+(e.y-other.y)*m))
   }
   grid.set(index,e)
  }
  this.attacks=this.attacks.filter(a=>{
   const {e,kind,r}=a
   if(e.hp<=0)return false
   --a.delay
   if(!this.classic&&kind===2&&a.delay>0&&a.delay<23){
    const u=(23-a.delay)/23
    e.x=a.sx+(a.x-a.sx)*u;e.y=a.sy+(a.y-a.sy)*u
   }
   if(a.delay>0)return true
   if(kind===1){
    if(!this.classic)this.emit('ghost',e,{angle:e.ultimate.angle})
    Object.assign(e,point(e.x+(a.x-a.sx)/9,e.y+(a.y-a.sy)/9))
    if(dist(e,p)<r)this.hurt(e.damage,e)
    if(a.delay>-8)return true
   }else if(kind===3){
    for(let i=0;i<16;i++)this.hostileShot(e,tau*i/16,6)
    if(dist(a,p)<r)this.hurt(e.damage,e)
   }else{
    if(kind===2)Object.assign(e,point(a.x,a.y))
    if(dist(a,p)<r){this.hurt(e.damage,e);if(kind===0)e.hp=Math.min(e.max,e.hp+20)}
   }
   this.emit('enemy',a,{r,style:kind})
   e.busy=false;return false
  })
  this.shots=this.shots.filter(s=>{
   if(s.delay>0){s.delay--;return true}
   s.x+=s.dx;s.y+=s.dy
   if(s.enemy){
    if(dist(s,p)<24){this.hurt(s.value,s);return false}
   }else for(const e of this.near(s,27)){
    if(s.hits.has(e.id))continue
    this.hit(e,s.value);s.hits.add(e.id)
    if(!s.pierce)return false
   }
   return --s.life>0&&Math.abs(s.x)<795&&Math.abs(s.y)<600
  })
  this.units=this.units.filter(e=>e.hp>0)
 }
 step(x=0,y=0,mask=0){
  if(this.over||this.choice)return false
  this.t++;this.waves();this.move(x,y,mask);this.auto();this.enemyTurn()
  if(!this.over)this.collect()
  if(this.t>=MAX_TICKS){this.over=true;this.reason='一代宗师';this.choice=null}
  return true
 }
 result(){return {score:this.score,ticks:this.t,kills:this.kills,level:this.level,bosses:this.wins}}
}

// Event format [tick, x, y, pressedMask] or [tick, choiceIndex]. Missing direction repeats.
export function replay(seed,ticks,events,version=VERSION){
 const g=new Game(seed,undefined,version)
 if(!Number.isInteger(ticks)||ticks<1||ticks>MAX_TICKS||!Array.isArray(events)||events.length>ticks*2+64)
  throw new Error('无效对局')
 let x=0,y=0,i=0
 while(g.t<ticks){
  let pressed=0,moved=false
  while(i<events.length&&events[i]?.[0]===g.t){
   const a=events[i++]
   if(!Array.isArray(a)||!a.every(Number.isInteger))throw new Error('无效指令')
   if(a.length===2&&g.choose(a[1]))continue
   if(a.length!==4||moved||g.choice||Math.abs(a[1])>100||Math.abs(a[2])>100||a[3]<0||a[3]>15)throw new Error('非法操作')
   ;[,x,y,pressed]=a;moved=true
  }
  if(!g.step(x,y,pressed))throw new Error('对局已暂停或结束')
 }
 while(i<events.length){
  const a=events[i++]
  if(!Array.isArray(a)||a.length!==2||a[0]!==ticks||!g.choose(a[1]))throw new Error('错误的结算指令')
 }
 return g.result()
}
