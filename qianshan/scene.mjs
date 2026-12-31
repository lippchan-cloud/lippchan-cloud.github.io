import {colors,masters} from './rules.mjs?v=2'
import {k,tau,clamp,oval as ellipse,glow,line,sword,effect,display} from './effects.mjs'
import {paint} from './actors.mjs'
import {lifts,rig} from './motion.mjs'

export async function loadArt(){
 const ground=new Image()
 ground.src='./assets/arena.webp'
 await ground.decode()
 return {ground}
}
function drawItem(c,it,t){
 const {type,grade,x}=it,y=it.y*k-8+Math.sin(t*.08+it.id)*2
 c.save();c.translate(x,y)
 const color=type==='xp'?colors[grade]:type==='food'?'#fb6838':type==='chest'?'#ffcd55':'#84f6ff'
 const radius=type==='xp'?6+grade*1.25:12
 ellipse(c,0,10,radius,3,'#06171977')
 glow(c,0,0,radius*2.5,color+'aa')
 if(type==='chest'){
  c.fillStyle='#6c3014';c.strokeStyle='#ffde79';c.lineWidth=2.4
  c.beginPath();c.roundRect(-17,-14,34,25,4);c.fill();c.stroke()
  c.fillStyle='#ffcf52';c.fillRect(-16,-4,32,3);c.fillRect(-4,-6,8,10)
  c.fillStyle='#fff2b6';c.font='bold 16px serif';c.textAlign='center';c.fillText('宝箱',0,-23)
 }else if(type==='food'){
  c.rotate(.69);c.fillStyle='#fff4cb';c.fillRect(-2,-1,5,15)
  for(const side of [-3,3])ellipse(c,side,14,3,3,'#fff4cb')
  ellipse(c,0,-5,10,12,'#ffde8d');ellipse(c,0,-5,9,11,'#bc3f14');ellipse(c,-3,-9,5,6,'#ff9e36')
 }else if(type==='vacuum'){
  ellipse(c,0,2,13,13,'#0b767e');ellipse(c,0,2,13,13,color,2)
  c.strokeStyle='#dfffff';c.beginPath()
  for(let i=0;i<10;i+=.15)c.lineTo(i*Math.cos(i),2+i*Math.sin(i))
  c.stroke();c.fillStyle='#f4c24d';c.fillRect(-6,-14,12,5)
 }else{
  ellipse(c,0,0,radius,radius,color);ellipse(c,0,0,radius,radius,'#fffde9',1.1)
  ellipse(c,-2,-2,radius*.35,radius*.32,'#fff')
 }
 c.restore()
}
const lerp=(a,b,t)=>a+(b-a)*t
const angle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
const size=e=>e.boss?1.24:e.kind===3?.94:e.kind===1?.73:.78
function marker(c,e,now,x,y){
 const a=e.action
 if(!a||a.strike<now||e.stun)return
 const q=clamp((now-a.start)/(a.strike-a.start))
 c.save();c.translate(x,y);c.scale(1,k);c.rotate(a.angle)
 if(a.ranged){
  c.setLineDash([9,5])
  line(c,27,0,a.r,0,'#f7654777',2);c.setLineDash([])
  line(c,30,0,a.r*q,0,'#ffe286',1.7)
 }else{
  const half=Math.acos(a.limit)
  c.fillStyle='#f22f2245';c.strokeStyle='#ff7654';c.lineWidth=1.4
  c.beginPath();c.moveTo(0,0);c.arc(0,0,a.r,-half,half);c.closePath();c.fill();c.stroke()
  c.lineWidth=3;c.strokeStyle='#ffe89c';c.beginPath();c.arc(0,0,a.r*q,-half,half);c.stroke()
 }
 c.restore()
}
function warning(c,a,now){
 const q=clamp((now-a.e.ultimate.start)/(a.total-1))
 c.save();c.scale(1,k)
 if(a.kind===1){
  c.lineCap='round'
  line(c,a.sx,a.sy,a.x,a.y,'#f6463259',94)
  line(c,a.sx,a.sy,lerp(a.sx,a.x,q),lerp(a.sy,a.y,q),'#ff98574a',89)
  const dx=a.x-a.sx,dy=a.y-a.sy,d=Math.hypot(dx,dy)||1
  for(const s of [-1,1]){
   const nx=-dy*47/d*s,ny=dx*47/d*s
   line(c,a.sx+nx,a.sy+ny,a.x+nx,a.y+ny,'#fe875a',2)
  }
  for(let j=0;j<4;j++){
   const f=(j/4+now*.025)%1,x=a.sx+dx*f,y=a.sy+dy*f
   sword(c,x,y,.85,Math.atan2(dy,dx),'#ffd679')
  }
 }else{
  const r=a.r
  c.translate(a.x,a.y)
  ellipse(c,0,0,r,r,'#ff322246');ellipse(c,0,0,r,r,'#ff6842',2)
  ellipse(c,0,0,r*q,r*q,'#ff583855');ellipse(c,0,0,r*q,r*q,'#fff0a7',3.4)
  c.rotate(now*.04)
  for(let i=0;i<8;i++){c.rotate(tau/8);line(c,r-10,0,r+5,0,'#ffe19c',2.2)}
 }
 c.restore()
}
function pose(e,m,now,alpha,hero){
 const {action,ultimate}=e
 const air=hero&&m.jump?Math.max(0,m.jump-alpha):hero?e.jump:0
 const dash=hero&&m.dash?Math.min(1,(m.dash-alpha)/1.45):0
 const landed=e.landed??-999
 const bossLeap=ultimate?.kind===2?clamp((now-ultimate.start-8)/(ultimate.strike-ultimate.start-8)):0
 const lift=air?lifts(air):4*bossLeap*(1-bossLeap)*124
 const land=hero?now-landed:ultimate?.kind===2?now-ultimate.strike:0
 const role={t:now,hero,kind:e.kind??0,boss:e.boss,phase:m.phase+m.delta*alpha,
  motion:lerp(m.oldMotion,m.motion,alpha),heading:dash?Math.atan2(e.vy,e.vx):angle(m.oldHeading,m.heading,alpha),
  hurt:clamp(1-(now-m.hurt)/6),attack:action,ultimate:ultimate&&now<=ultimate.end?ultimate:null,
  cast:e.gesture,offhand:e.offhand,dash,air,land,down:0}
 return {x:lerp(m.x,e.x,alpha),y:lerp(m.y,e.y,alpha)*k,s:hero?1.04:size(e),state:role,lift,e}
}
function bar(c,role){
 const {x,y,lift,e,s}=role
 if(!e.boss&&e.hp>=e.max)return
 const w=e.boss?107:35,top=y-100*s-lift-7
 c.fillStyle='#171321';c.fillRect(x-w/2-1,top-1,w+2,6)
 c.fillStyle=e.boss?'#ffb25a':'#ff7060';c.fillRect(x-w/2,top,w*Math.max(0,e.hp/e.max),4)
 if(e.boss){
  c.font='bold 17px serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#261610'
  c.fillStyle='#fff1ca';c.strokeText(masters[e.kind][1],x,top-6);c.fillText(masters[e.kind][1],x,top-6)
 }
}
function shadow(c,{x,y,lift,e,s,state}){
 const a=1-lift/270
 ellipse(c,x,y,36*s*a,11*s*a,'#07131b5c')
 ellipse(c,x,y,25*s*a,7*s*a,'#06101988')
 if(state.hero){
  ellipse(c,x,y,34,14,'#ffdb8d',1.6)
  ellipse(c,x,y,30,12,'#fff0b777',1)
  glow(c,x,y-25,55,'#ffdc7247')
 }else if(e.boss)ellipse(c,x,y,48,22,'#ff7157',2.2)
}
// Sweep the actual tip path in subframes; the larger crescent represents travelling qi.
function bladeRibbon(c,state){
 const a=state.attack
 if(!a||a.ranged||state.dash||state.t<a.strike-1.45||state.t>a.strike+3.5)return
 const age=state.t-a.strike
 const outer=[],inner=[]
 const color=state.hero?(a.style===2?'#ffca66':'#8effff'):'#ff7547'
 for(let i=0;i<=7;i++){
  const t=Math.max(a.strike-1.65,state.t-i*.23)
  const {tip,bladeBase}=rig({...state,t})
  outer.push(tip)
  const w=.6*(1-i/7)
  inner.push([lerp(tip[0],bladeBase[0],w),lerp(tip[1],bladeBase[1],w)])
 }
 c.save();c.globalCompositeOperation='lighter'
 c.globalAlpha=clamp((3.5-age)*.42)
 c.beginPath();for(const p of outer)c.lineTo(p[0],p[1])
 c.lineWidth=2.4;c.strokeStyle=color;c.stroke()
 for(const p of inner.reverse())c.lineTo(p[0],p[1])
 c.fillStyle=color+'7a';c.fill();c.restore()
}
function weaponStreak(c,p,state){
 const a=state.attack,now=state.t
 if(!a||a.ranged||Math.abs(a.strike-now)>3)return
 const [x,y]=p.tip,[bx,by]=p.bladeBase
 glow(c,x,y,14,state.hero?'#b4fff9':'#ff9259')
 line(c,bx,by,x,y,state.hero?'#fffbe3':'#ffbc68',2.8)
}
function trail(c,role){
 const {x,y,s,state,lift}=role
 c.save();c.translate(x,y-lift);c.scale(s,s)
 const length=state.dash?80:34
 const dx=Math.cos(state.heading),dy=Math.sin(state.heading)*k
 for(let i=0;i<4;i++)line(c,0,-27-i*11,-dx*(length+9*i),-27-i*11-dy*length,'#9dfff6a8',1+i%2)
 c.restore()
}
function body(c,role,crowd,player){
 const {x,y,s,state,lift,e}=role
 c.save();c.translate(x,y-lift);c.scale(s,s)
 // Fade an enemy that crosses in front of the swordsman, without changing depth order.
 if(!state.hero&&y>=player.y){
  const overlap=Math.hypot((x-player.x)/53,(y-lift-player.y+player.lift)/83)
  c.globalAlpha=.28+.72*clamp(overlap*1.42-.37)
 }
 if(state.hero&&e.inv>0&&!state.dash&&!state.air)c.globalAlpha=.78+.22*Math.cos(state.t*1.5)
 if(state.hero||state.boss)bladeRibbon(c,state)
 if(crowd&&!state.hero&&!e.boss){
  cachedRun(c,state,e)
 }else{
  weaponStreak(c,paint(c,state),state)
  if(state.hurt>.53||e.chill)glow(c,0,-46,48,state.hurt>.53?'#fff5e6b8':'#64e8ff70')
 }
 c.restore()
}
// Bake common poses in a bounded cache. Heroes and bosses always use the continuous rig.
const cache=new Map()
function cachedRun(c,state,e){
 const phase=(Math.round(state.phase*12/tau)%12+12)%12
 const a=state.attack
 const yaw=a?a.angle:state.heading
 const face=(Math.round(yaw*8/tau)%8+8)%8
 const stage=a?Math.max(-4,Math.min(5,Math.round(state.t-a.strike))):0
 const frame=a?stage+17:state.motion>.3?phase:12
 const key=(state.kind*8+face)*24+frame
 let tile=cache.get(key)
 if(!tile){
  if(cache.size>=256){
   const oldest=cache.keys().next().value
   tile=cache.get(oldest);cache.delete(oldest)
  }else{
   tile=document.createElement('canvas');tile.width=208;tile.height=202
  }
  const q=tile.getContext('2d');q.setTransform(1,0,0,1,104,154);q.clearRect(-104,-154,208,202)
  const heading=face*tau/8
  const attack=a?{...a,start:0,strike:5,end:12,angle:heading}:null
  paint(q,{...state,t:a?5+stage:frame*2,phase:phase*tau/12,motion:frame<12?1:0,heading,attack,hurt:0})
  cache.set(key,tile)
 }
 c.drawImage(tile,-104,-154)
 if(state.hurt>.53||e.chill)glow(c,0,-46,44,state.hurt>.53?'#ffebbdad':'#64e8ff70')
}
function apparition(c,f,now){
 const u=clamp((now-f.start)/f.duration),q=1-u
 if(!q)return
 c.save()
 const defeated=f.kind==='kill',dist=defeated?(1-q*q)*f.distance:0
 c.translate(f.x+Math.cos(f.angle)*dist,f.y+Math.sin(f.angle)*dist*k-32*u*q-f.lift)
 c.scale(f.s,f.s);c.globalAlpha=defeated?Math.min(1,1.55*q):.32*q
 if(!defeated){c.globalCompositeOperation='screen';trail(c,{x:0,y:0,s:1,state:f.state,lift:0})}
 if(defeated)c.rotate((Math.cos(f.angle)>0?1:-1)*u*1.17)
 paint(c,{...f.state,t:now,down:defeated?u:0,hurt:defeated?q:0})
 if(defeated)for(let i=0;i<10;i++){
  const a=i*2.4,l=(i+5)*5*u
  line(c,Math.cos(a)*l,-42+Math.sin(a)*l,Math.cos(a)*(l+7),-42+Math.sin(a)*(l+7),i%2?'#ffda88':'#14212b',2*q)
 }
 c.restore()
}
function follow(m,x,y,hero,p){
 const dx=x-m.x,dy=y-m.y,v=Math.hypot(dx,dy)
 const moving=v>.22&&(hero?p.moving:true)
 const dir=hero?Math.atan2(p.dy,p.dx):Math.atan2(p.y-y,p.x-x)
 m.oldHeading=m.heading
 m.heading=angle(m.heading,dir,hero?.63:.42)
 m.oldMotion=m.motion;m.motion=lerp(m.motion,moving?1:0,moving?.6:.48)
 m.phase=(m.phase+m.delta)%tau
 m.delta=moving?Math.min(.72,v*tau/(hero?96:72)):0
 if(moving&&Math.floor(m.phase/Math.PI)!==Math.floor((m.phase+m.delta)/Math.PI))return true
 return false
}
export class Scene{
 constructor(canvas,art){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.art=art
  this.fx=[];this.ghosts=[];this.motion=new WeakMap();this.shake=0;this.stop=0;this.lastImpact=-20
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 }
 track(e){
  if(!this.motion.has(e)){
   const yaw=e===this.game.p?Math.atan2(e.dy,e.dx):Math.atan2(this.game.p.y-e.y,this.game.p.x-e.x)
   this.motion.set(e,{heading:yaw,oldHeading:yaw,x:e.x,y:e.y,motion:0,oldMotion:0,
    phase:((e.id||0)*.55)%tau,delta:0,hurt:-99})
  }
  return this.motion.get(e)
 }
 tick(g){
  this.game=g;this.frame=g.t+1
  this.camera??={x:g.p.x,y:g.p.y}
  this.camera.prevX=this.camera.x;this.camera.prevY=this.camera.y
  this.fx=this.fx.filter(f=>this.frame-f.start<=f.life)
  this.ghosts=this.ghosts.filter(f=>this.frame-f.start<=f.duration)
  this.shake*=.61
  for(const e of [g.p,...g.units]){
   const m=this.track(e)
   m.x=e.x;m.y=e.y;m.jump=e.jump;m.dash=e.dash
  }
 }
 sync(g){
  // Keep the burst readable against the ground and ease back onto the player.
  const cam=this.camera,factor=this.reduced?1:g.p.dash?.215:.33
  cam.x=lerp(cam.x,g.p.x,factor);cam.y=lerp(cam.y,g.p.y,factor)
  for(const e of [g.p,...g.units]){
   const m=this.track(e)
   if(e===g.p){
    m.jump=e.jump?e.jump+1:m.jump
    m.dash=e.dash?e.dash+1:m.dash
   }
   const foot=follow(m,e.x,e.y,e===g.p,g.p)
   if(foot&&e===g.p&&!e.dash&&!e.jump)this.event('dust',e,{})
  }
 }
 event(kind,at,data={}){
  const g=this.game
  if(!g)return
  const now=g.t
  if(kind==='hit'||kind==='hurt'){
   this.track(at).hurt=now
   const strong=kind==='hurt'||data.knock>=30||data.crit||at.boss&&at.hp<=0
   if(!this.reduced){
    this.shake=Math.max(this.shake,kind==='hurt'?6:strong?3.8:1.35)
    if(kind==='hurt'||at.boss&&at.hp<=0||now-this.lastImpact>=8&&(strong||data.knock)){
     this.stop=Math.max(this.stop,at.boss&&at.hp<=0?72:strong?39:18)
     this.lastImpact=now
    }
   }
  }
  if(!this.reduced&&(kind==='land'||kind==='array'))this.shake=7
  if(kind==='kill'||kind==='ghost'){
   const dash=kind==='ghost',m=this.track(at),role=pose(at,m,now,1,at===g.p)
   if(dash&&now%2===0)return
   if(dash){role.state.dash=1;role.state.heading=data.angle??Math.atan2(at.vy,at.vx);role.state.attack=null}
   this.ghosts.push({...role,e:null,kind,start:now,duration:dash?7:at.boss?24:11,
    angle:Math.atan2(at.y-g.p.y,at.x-g.p.x),distance:at.boss?26:46})
   if(this.ghosts.length>28)this.ghosts.shift()
   return
  }
  if(kind==='cast'&&data.id==='drain'){
   for(const source of g.units.slice(0,20))if(g.have['+drain']||Math.hypot(source.x-at.x,source.y-at.y)<=325*g.range)this.event('spirit',source)
  }
  const fx=effect(kind,at,now,data,g)
  if(!fx)return
  if(this.fx.length>210){
   if(['pick','dust','hit'].includes(kind))return
   this.fx.shift()
  }
  this.fx.push(fx)
 }
 draw(g,alpha=1){
  this.game=g
  const c=this.c,el=this.canvas,w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2,devicePixelRatio)
  if(!w||!h)return
  if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)}
  const t=Math.max(0,g.t-1+alpha),p=g.p
  const z=Math.max(w/1586,h/992,Math.min(w/1010,h/705),Math.min(w/1220,h/565))
  const X=w/z/2,Y=h/z/2,player=pose(p,this.track(p),t,alpha,true)
  const dx=this.shake*Math.cos(t*2.9),dy=this.shake*Math.sin(t*2.15)
  const cam=this.camera
  const focusX=cam?clamp(lerp(cam.prevX,cam.x,alpha),player.x-X*.32,player.x+X*.32):player.x
  const focusY=cam?clamp(lerp(cam.prevY,cam.y,alpha)*k,player.y-Y*.28,player.y+Y*.28):player.y
  const cx=clamp(focusX+dx,X-793,793-X),cy=clamp(focusY-30-player.lift*.28+dy,Y-496,496-Y)
  c.imageSmoothingQuality='medium';c.setTransform(dpr*z,0,0,dpr*z,dpr*w/2,dpr*h/2)
  c.translate(-cx,-cy);c.drawImage(this.art.ground,-793,-496,1586,992)
  for(const it of g.items)if(Math.abs(it.x-cx)<X+35)drawItem(c,it,t)
  const actors=[player]
  for(const e of g.units){
   if(Math.abs(e.x-cx)>X+115||Math.abs(e.y*k-cy)>Y+245)continue
   const role=pose(e,this.track(e),t,alpha,false)
   actors.push(role);marker(c,e,t,role.x,role.y)
  }
  for(const a of g.attacks)warning(c,a,t)
  for(const role of actors)shadow(c,role)
  for(const f of this.fx)if(['array','land','dust','cast'].includes(f.kind))display(c,f,t,p)
  for(const f of this.ghosts)apparition(c,f,t)
  // Prioritize the player during an aerial move or when a pack would completely cover them.
  const foreground=actors.length>12||player.lift>10
  const depth=role=>foreground&&role===player?1e4:role.y+role.lift
  actors.sort((a,b)=>depth(a)-depth(b))
  for(const role of actors){
   if(role.state.dash)trail(c,role)
   body(c,role,actors.length>12,player)
  }
  for(const s of g.shots){
   if(s.delay)continue
   const y=(s.y-s.dy*(1-alpha))*k-32,x=s.x-s.dx*(1-alpha)
   const a=Math.atan2(s.dy*k,s.dx)
   if(s.enemy){
    line(c,x,y,x-s.dx*3,y-s.dy*3*k,'#ff674599',5)
    glow(c,x,y,25,'#ff3d12');sword(c,x,y,.72,a,'#ff4820')
   }else sword(c,x,y,.96,a,'#74f9fa')
  }
  if(g.have.ring)for(const o of g.orbits()){
   const a=o.a-(1-alpha)*.108*g.rate
   sword(c,player.x+Math.cos(a)*110*g.range,player.y+Math.sin(a)*110*g.range*k-27,1.35,a+1.57,'#ffcb67')
  }
  for(const f of this.fx)if(!['array','land','dust','cast','hit','hurt','heal'].includes(f.kind))display(c,f,t,p)
  const obscures=(x,y)=>Math.abs(x-player.x)<49&&Math.abs(y-player.y+player.lift+48)<62
  for(const role of actors){
   if(role.state.hero)continue
   if(!role.e.boss){
    if(obscures(role.x,role.y-role.s*100-7))continue
    if(actors.length>18&&t-this.track(role.e).hurt>13)continue
   }
   bar(c,role)
  }
  // Reserve the player's silhouette and one readable number per patch of screen in a crowd.
  const labels=new Set()
  for(let i=this.fx.length-1;i>=0;i--){
   const f=this.fx[i]
   if(f.kind!=='hit'||f.start>t)continue
   const busy=actors.length>12||this.fx.length>32
   if(busy){
    const cell=Math.round(f.x/64)+64*Math.round(f.y*k/48)
    if(labels.has(cell)||obscures(f.x,f.y*k-73)||obscures(f.x,f.y*k-39))continue
    labels.add(cell)
   }
   display(c,f,t,p)
  }
  for(const f of this.fx)if(f.kind==='hurt'||f.kind==='heal')display(c,f,t,p)
  for(const e of [...g.units.filter(e=>e.boss),...g.items.filter(i=>i.type==='chest')]){
   if(Math.abs(e.x-cx)<X-30&&Math.abs(e.y*k-cy)<Y-40)continue
   const a=Math.atan2(e.y*k-cy,e.x-cx)
   const m=Math.min((X-31)/Math.abs(Math.cos(a)),(Y-90)/Math.abs(Math.sin(a)))
   const x=cx+m*Math.cos(a),y=cy+m*Math.sin(a)
   sword(c,x,y,1.2,a,e.boss?'#ff5d44':'#ffce55')
   c.fillStyle='#fff8c7';c.font='bold 18px serif';c.textAlign='center';c.fillText(e.boss?'高手':'宝箱',x,y-17)
  }
 }
}
