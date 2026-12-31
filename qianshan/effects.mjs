// Transient effects use fractional combat time and never touch the seeded simulation.
import {lifts} from './motion.mjs'
export const k=.72, tau=Math.PI*2, clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
export function oval(c,x,y,r,h,color,stroke=0){
 c.beginPath();c.ellipse(x,y,Math.max(.01,r),Math.max(.01,h),0,0,tau)
 if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}else{c.fillStyle=color;c.fill()}
}
const haloes=new Map()
export function glow(c,x,y,r,color){
 if(!haloes.has(color)){
  const el=document.createElement('canvas');el.width=el.height=96
  const ctx=el.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,color);grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
  haloes.set(color,el)
 }
 c.drawImage(haloes.get(color),x-r,y-r,r*2,r*2)
}
export function sword(c,x,y,r,a,color){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 c.fillStyle=color;c.beginPath();c.moveTo(-29,0);c.lineTo(3,-4);c.lineTo(25,0);c.lineTo(3,4);c.fill()
 c.fillStyle='#ffffeb';c.fillRect(-11,-1,30,2);c.fillRect(-7,-6,2,12);c.restore()
}
export function line(c,x,y,X,Y,col,size){
 c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function flare(c,x,y,w,h,col,angle=0){
 c.save();c.translate(x,y);c.rotate(angle)
 c.fillStyle=col;c.beginPath();c.moveTo(-w,0);c.lineTo(0,-h);c.lineTo(w*.26,0);c.lineTo(0,h);c.fill();c.restore()
}
// Up to three tapered bands mark the path of the cutting edge. Fade the tail before the tip.
function crescent(c,rad,start,span,width,col){
 const n=26
 c.beginPath()
 for(let i=0;i<=n;i++){
  const a=start+span*i/n
  c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad)
 }
 for(let i=n;i>=0;i--){
  const u=i/n,a=start+span*u,r=rad-width*Math.sin(Math.PI*u)*(.4+u)
  c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 c.closePath();c.fillStyle=col;c.fill()
}
function slice(c,f,u){
 const danger=f.kind==='counter',full=f.plus||f.kind==='drain'
 const half=full?Math.PI:danger?Math.acos(f.limit):1.9
 const dir=f.style===1?-1:1
 const span=2*half*dir
 const heavy=f.style===2&&!danger
 const r=f.r*(.85+.15*Math.min(1,u*4))
 const start=-half*dir+span*.72*u*u
 const size=span*(.61+.39*clamp(u*3)-.72*u*u)
 const core=danger?'#ffd38f':full?'#fff7d2':heavy?'#fffcde':'#edffff'
 const outer=danger?'#ff6740':f.kind==='drain'?'#ff334a':heavy?'#ffc256':'#43eedd'
 c.translate(0,-34-lifts(f.air||0));c.scale(1,k)
 c.rotate(f.angle||0)
 if(heavy)c.transform(1,0,0,.85,0,0)
 c.globalCompositeOperation='lighter'
 crescent(c,r+3,start,size,42,outer+'39')
 crescent(c,r,start,size,17,outer+'99')
 crescent(c,r-2,start,size,7,core)
 crescent(c,r*1.04,start+size*.29,size*.64,2.2,core)
 for(let i=0;i<4;i++)crescent(c,r*(.65+.085*i),start+size*.12*i,size*.44,3.1-i*.5,outer+'bb')
 if(heavy){
  c.rotate(-.22)
  flare(c,r*.73,0,r*.72,7,'#fff2ab');flare(c,r*.99,0,r*.51,2.3,'#ffffef')
 }
 for(let j=0;j<13;j++){
  const a=start+size*(j*.137%1),d=r*(.87+u*.42+(j%3)*.05)
  flare(c,Math.cos(a)*d,Math.sin(a)*d,5+j%5,1.4,core,a+dir*1.2)
 }
}
function eruption(c,f,u){
 const ice=f.kind==='frost'||f.style===2,fire=f.kind==='fire'||f.style===0,land=f.kind==='land'
 const r=f.r,rad=r*(1-(1-u)**4),q=1-u
 const col=ice?'#9beaff':fire?'#ff7829':land?'#ffe7a0':'#ee4e65'
 c.save();c.scale(1,k)
 c.globalCompositeOperation='lighter'
 oval(c,0,0,rad,rad,col+'24')
 oval(c,0,0,rad,rad,col,5*q)
 for(let i=0;i<5;i++)crescent(c,rad*(.95+.1*Math.sin(i*17)),i*1.28+u,1.2,10*q,col)
 if(land)for(let i=0;i<13;i++){
  c.rotate(tau/13);flare(c,rad*.8,0,rad*.68,2.6*q,'#ffeeb8')
 }
 c.restore()
 for(let i=0;i<14;i++){
  const a=tau*i/14,rr=rad*(.4+Math.sin(i*8)**2*.58)
  const x=Math.cos(a)*rr,y=Math.sin(a)*rr*k
  const h=(ice?53:fire?83:23)*Math.sin(Math.PI*Math.sqrt(u))*(.54+(i%5)*.16)
  if(ice||fire){
   flare(c,x,y,h,ice?7:11,col+'bb',1.57+Math.cos(a)*.32)
   flare(c,x,y,h*.86,3,'#fff9de',1.57+Math.cos(a)*.32)
  }else oval(c,x,y-h,4*q,2*q,col)
 }
 if(fire)glow(c,0,-24,rad,'#ff943c99')
}
function mandala(c,f,u){
 c.save();c.scale(1,k);c.globalCompositeOperation='lighter'
 const r=f.r*(.16+.84*Math.sqrt(u))
 c.rotate(u*1.28)
 for(const size of [.28,.56,.85,.9,1])oval(c,0,0,r*size,r*size,'#ffdb89',size===.9?3:1.5)
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  line(c,.85*r,0,-r*.425,r*.736,'#ffcb6270',1.8)
  crescent(c,r*.9,i*.02,.29,4,'#fff7cf')
  for(let j=-1;j<=1;j++)line(c,.92*r,j*12,.974*r,j*12,'#ffdb86',3)
 }
 c.restore()
}
function sparks(c,f,u){
 const col=f.crit?'#ffae4c':f.kind==='hurt'?'#ff6557':'#ffe093'
 c.translate(0,-37)
 const n=f.crit?15:9
 c.globalCompositeOperation='lighter'
 if(u<.46){
  glow(c,0,0,37*(1-u),col)
  flare(c,0,0,72*(1-u),5,'#fff4ce',f.side*.04)
  flare(c,0,0,37*(1-u),2,'#ffffff',f.side*.04+1.57)
 }
 for(let j=0;j<n;j++){
  const a=f.angle+Math.sin(j*4.12)*1.96,dist=(15+((j*29)%66))*Math.sqrt(u)
  const x=dist*Math.cos(a),y=dist*Math.sin(a)+u*u*26
  flare(c,x,y,19*(1-u),1.6*(1-u),j%2?'#fffde7':col,a)
 }
}
function bolt(c,f,age){
 const x=f.tx-f.x,y=(f.ty-f.y)*k
 c.translate(0,-37);c.globalCompositeOperation='lighter'
 for(let w of [11,4,1.5]){
  c.strokeStyle=w===11?'#9365ff4d':w===4?'#9694ff':'#efffff';c.lineWidth=w
  c.beginPath();c.moveTo(0,0)
  for(let i=1;i<=9;i++){
   const jitter=i===9?0:15
   c.lineTo(x*i/9+Math.sin(i*19+Math.floor(age)*5)*jitter,y*i/9+Math.cos(i*8+Math.floor(age)*2)*jitter)
  }
  c.stroke()
 }
 glow(c,x,y,36,'#b386ff')
}
const lifetimes={hit:19,hurt:22,heal:24,slash:8,land:15,enemy:16,array:24,drain:12,frost:16,fire:14,bolt:9,pick:8,evade:16,counter:6,dust:11,spirit:15,cast:10}
export function effect(kind,at,t,data,g){
 const life=lifetimes[kind]
 if(!life)return
 const side=Math.random()*34-17
 return {...data,x:at.x,y:at.y,start:t,side,life,angle:data.angle??Math.atan2(at.y-g.p.y,at.x-g.p.x),loot:data.kind,kind}
}
export function display(c,f,now,p){
 const age=now-f.start
 if(age<0||age>=f.life)return
 const u=age/f.life,q=1-u,{kind,crit,value}=f
 c.save();c.translate(f.x,f.y*k);c.globalAlpha=clamp(q*1.85)
 switch(kind){
 case 'hit':case 'heal':case 'hurt':{
  if(kind!=='heal'&&age<8)sparks(c,f,age/8)
  const strong=crit||kind!=='hit'
  c.translate(f.side*1.4,-59-(1-q**3)*46+u*u*12)
  const z=(1+.34*Math.sin(clamp(age/5)*Math.PI))*(strong?1.18:1)
  c.scale(z,z)
  c.font='bold '+(strong?23:17)+'px Georgia';c.textAlign='center';c.lineWidth=3
  c.fillStyle=kind==='heal'?'#66ffb1':kind==='hurt'?'#ff9b88':crit?'#ffcf54':'#fffbe4';c.strokeStyle='#170e1bc7'
  const str=(kind==='heal'?'+':kind==='hurt'?'−':'')+value
  c.strokeText(str,0,0);c.fillText(str,0,0)
  break
 }
 case 'pick':case 'spirit':{
  const x=(p.x-f.x)*u*u,y=((p.y-f.y)*k-38)*u*u-33*Math.sin(Math.PI*u),col=kind==='spirit'?'#ff455e':'#fff5aa'
  glow(c,x,y,16,col);oval(c,x,y,3,3,'#fffde1');break
 }
 case 'bolt':bolt(c,f,age);break
 case 'slash':case 'counter':case 'drain':slice(c,f,u);break
 case 'array':mandala(c,f,u);break
 case 'enemy':case 'land':case 'frost':case 'fire':eruption(c,f,u);break
 case 'dust':oval(c,0,-u*10,2+10*u,2+3*u,'#e5d6bc45');break
 case 'evade':
  c.font='bold italic 24px serif';c.lineWidth=3;c.strokeStyle='#0a2024';c.fillStyle='#bafffc'
  c.textAlign='center';c.strokeText('闪',0,-68-38*u);c.fillText('闪',0,-68-38*u)
  c.scale(1,k);oval(c,0,0,26+64*u,26+64*u,'#bfffff',3*q)
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3)
   flare(c,47*u,0,27,1.7,'#b9fff4')
  }
  break
 case 'cast':
  if(f.id==='jump'){oval(c,0,0,75*u,30*u,'#e0fbff',4*q);glow(c,0,-12,54*q,'#b5f8ff')}
  break
 }
 c.restore()
}
