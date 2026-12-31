// Times are in 30 Hz combat ticks. The same windup, impact and recovery drive the rig and replay.
const TAU=2*Math.PI
const quant=x=>Math.round(x*1e6)/1e6
const unit=a=>[quant(Math.cos(a)),quant(Math.sin(a))]
const bearing=(from,to)=>quant(Math.atan2(to.y-from.y,to.x-from.x))
const dist=(a,b)=>Math.sqrt((b.x-a.x)**2+(b.y-a.y)**2)
export const burst=[32,44,46,40,33,25,17,11]
const strikes=[
 // windup, recovery, reach, contact cone, advance, next attack
 [11,10,68,.04,14,34],[7,9,72,.24,27,30],[14,10,600,0,0,80],[17,15,95,-.39,13,50]
]
export function issueInputs(g,mask,active){
 const p=g.p
 p.buffer??={}
 for(let i=0;i<active.length;i++){
  const id=active[i]
  if(mask&1<<i&&g.have[id])p.buffer[id]=g.t+4
  if((p.buffer[id]??-1)<g.t||g.cd[id])continue
  if((id==='dash'||id==='jump')&&(p.dash||p.jump))continue
  delete p.buffer[id]
  if(id==='dash'||id==='jump'){
   // An evade can interrupt recovery. An interrupted windup never deals damage.
   if(p.action?.strike>=g.t)g.cd.blade=0
   p.action=null
  }
  g.cast(id)
 }
}
export function playerBlade(g,targets){
 const p=g.p,n=g.have.blade,plus=g.have['+blade']
 if(p.dash||p.jump>22||p.jump>0&&p.jump<6&&!p.action)return
 if(p.action&&g.t>p.action.end)p.action=null
 if(!g.cd.blade&&!p.action&&targets.length){
  const e=targets[0],r=(151+13*n)*g.range
  if(dist(p,e)>r+9)return
  const style=(g.t-(p.lastCut??-99)>35?0:(p.style+1)%3)
  const period=Math.max(7,Math.round((22-n)/g.rate))
  const wind=Math.min(Math.floor(period*.4),style===2?5:3)
  p.action={start:g.t,strike:g.t+wind,end:g.t+Math.min(period-1,wind+8),style,angle:bearing(p,e),r,
   target:e.id,full:!!plus,air:!!p.jump}
  g.cd.blade=period
  g.emit('draw',p,{style})
 }
 const a=p.action
 if(!a||g.t>a.strike)return
 // Track the original target until the final windup frame. The player can keep moving.
 const target=targets.find(e=>e.id===a.target)
 if(target&&dist(target,p)>12)a.angle=bearing(p,target)
 if(g.t!==a.strike)return
 p.style=a.style;p.lastCut=g.t
 const [x,y]=unit(a.angle),heavy=a.style===2
 g.emit('slash',p,{r:a.r,angle:a.angle,style:a.style,plus:!!plus,air:p.jump})
 for(const e of g.near(p,a.r)){
  const dot=((e.x-p.x)*x+(e.y-p.y)*y)/(dist(p,e)||1)
  if(plus||dot>-.32){
   g.hit(e,(20+8*n)*(heavy?1.25:1),heavy?31:14)
   if(e.hp>0&&!e.boss&&heavy){
    e.action=null;e.stun=Math.max(e.stun,6);e.melee=10
   }
  }
 }
 if(plus)for(let i=0;i<8;i++)g.missile(i*TAU/8,54,true)
}
export function approach(g,e,d,dx,dy,speed,point){
 const p=g.p,ranged=!e.boss&&e.kind===2
 if(e.ultimate&&g.t<=e.ultimate.end)return
 const [wind,recovery,r,limit,advance,period]=e.boss?[12,11,94,-.2,16,42]:strikes[e.kind]
 if(e.melee>0)e.melee--
 if(e.action&&g.t>e.action.end)e.action=null
 if(e.action){
  const a=e.action
  if(g.t!==a.strike)return
  const [ux,uy]=unit(a.angle)
  if(ranged){
   g.hostileShot(e,a.angle,8.8)
   g.emit('arrow',e,{angle:a.angle})
  }else{
   const close=dist(e,p)
   const dot=((p.x-e.x)*ux+(p.y-e.y)*uy)/(close||1)
   g.emit('counter',e,{r,angle:a.angle,style:e.kind===3?2:e.kind,limit})
   if(close<=r&&(close<16||dot>limit))g.hurt(e.damage,e)
  }
  return
 }
 e.face=dx<0?-1:1
 if(e.boss&&e.cd<=0){
  const kind=e.kind,total=kind===1?24:32
  const dest=kind===1?point(p.x+dx*90,p.y+dy*90):{x:p.x,y:p.y}
  const a={e,kind,...dest,sx:e.x,sy:e.y,r:[144,47,120,66][kind],delay:total,total}
  g.attacks.push(a);e.busy=true;e.cd=Math.max(42,89-g.stage*4)
  e.ultimate={...dest,angle:bearing(e,p),start:g.t,strike:g.t+total-1,end:g.t+total+9,kind}
  g.emit('charge',e,{kind})
  return
 }
 if(e.age>10&&(ranged?e.cd<=0&&d<580:!e.melee&&d<r-5+advance)){
  const angle=bearing(e,p)
  e.action={start:g.t,strike:g.t+wind,end:g.t+wind+recovery,angle,r,limit,ranged,style:e.kind===3?2:e.kind}
  if(ranged)e.cd=period
  else e.melee=period
  return
 }
 if(d>(ranged?290:r*.74))Object.assign(e,point(e.x+dx*speed,e.y+dy*speed))
}
// Movement along a locked aim is distributed over the last three ticks. Never home after release.
export function advanceStrike(g,e,point){
 const a=e.action
 if(!a||a.ranged)return
 const left=a.strike-g.t
 if(left<0||left>2)return
 const [x,y]=unit(a.angle),stride=(e.boss?16:strikes[e.kind][4])*[.25,.45,.3][left]
 Object.assign(e,point(e.x+x*stride,e.y+y*stride))
}
