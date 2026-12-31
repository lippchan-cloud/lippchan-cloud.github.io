import {Game,active,HZ} from './rules.mjs?v=2'

// Separate from signed runs. No upload, XP, record writes or unlocks.
export class Practice extends Game{
 constructor(seed,emit){
  super(seed,emit)
  this.practice=true
  this.units.length=0
  this.p.max=this.p.hp=250
  for(const id of active)this.have[id]=1
  this.have.blade=2
  this.nextWave=0;this.nextBoss=HZ*7
 }
 bossReward(e){
  this.emit('notice',e,{name:'切磋获胜 · 已击败 '+this.wins+' 位高手'})
 }
 collect(){this.items=[]}
 waves(){
  if(this.t%HZ===0)this.heal(8)
  if(this.t>=this.nextBoss&&!this.units.some(e=>e.boss)){
   this.stage=1
   this.lastMaster=(this.lastMaster+1)%4
   const boss=this.spawn(this.random()*Math.PI*2,355,this.lastMaster,true)
   boss.hp=boss.max=780
   this.nextBoss=this.t+HZ*13
  }
  if(this.t>=this.nextWave&&this.units.length<8){
   this.nextWave=this.t+32
   const kind=this.t<HZ*6?0:this.roll([0,0,1,2,3])
   const e=this.spawn(this.random()*Math.PI*2,this.t===1?139:270+this.random()*120,kind)
   e.hp=e.max=kind===3?172:82
   e.damage=7
  }
 }
 cast(id){
  if(this.cd[id])return
  super.cast(id)
  if(this.cd[id])this.cd[id]=(id==='dash'||id==='jump'?2:4)*HZ
 }
}
