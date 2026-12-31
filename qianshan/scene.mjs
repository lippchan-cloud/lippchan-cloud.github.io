import {colors,masters} from './rules.mjs'
const tau=Math.PI*2, k=.72, clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const image=async name=>{const i=new Image();i.src='./assets/'+name+'.webp';await i.decode();return i}
export async function loadArt(){
 const [ground,sheet]=await Promise.all([image('arena'),image('fighters')])
 const sprites=document.createElement('canvas')
 sprites.width=sheet.width;sprites.height=sheet.height
 const ctx=sprites.getContext('2d')
 ctx.drawImage(sheet,0,0)
 // Alpha test the translucent paper around the atlas sprites.
 const pixels=ctx.getImageData(0,0,sheet.width,sheet.height),a=pixels.data
 for(let i=3;i<a.length;i+=4)a[i]=(a[i]-170)*5
 ctx.putImageData(pixels,0,0)
 return {ground,sprites}
}
const frames=[
 [0,0,342,349],[363,0,348,350],[724,0,345,349],[1090,0,347,339],
 [0,355,343,344],[359,355,342,346],[727,352,342,346],[1090,348,355,354],
 [0,705,344,379],[344,705,354,379],[712,705,362,379],[1083,705,363,379]
]
const ellipse=(c,x,y,r,h,color,stroke=0)=>{
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau)
 if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function glow(c,x,y,r,color){
 const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
}
function sword(c,x,y,r,a,color){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 c.fillStyle=color;c.beginPath();c.moveTo(-19,0);c.lineTo(3,-4);c.lineTo(25,0);c.lineTo(3,4);c.fill()
 c.fillStyle='#ffffeb';c.fillRect(-11,-1,30,2);c.fillRect(-7,-6,2,12);c.restore()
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
function person(c,sprites,e,g,hero=false){
 const x=e.x,y=e.y*k, age=g.t, boss=e.boss
 const lift=hero?Math.sin(e.jump/27*Math.PI)*114:e.busy&&e.kind===2?37:0
 const s=hero?91:boss?121:[72,68,75,88][e.kind]
 const moving=hero?e.moving:!e.busy&&!e.stun
 const stride=Math.sin(age*.52+(e.id||0)*23)
 const frame=hero?(e.jump?3:e.swing?2:e.moving||e.dash?1:0):4+e.kind+(boss?4:0)
 const bob=moving?Math.abs(stride)*4:Math.sin(age*.12)*1.3
 ellipse(c,x,y,s*.34,s*.095,'#05141b99')
 if(hero){
  ellipse(c,x,y+1,35,16,'#ffe39a',2.3)
  ellipse(c,x,y+1,29,13,'#ffdf8460',1)
  glow(c,x,y-29,60,'#ffcd6740')
 }else if(boss)ellipse(c,x,y,48,23,'#ff6456',2.5)
 c.save();c.translate(x,y+5-lift-bob)
 if(hero&&e.inv&&age%4<2)c.globalAlpha=.56
 c.scale(e.face,1);c.rotate(moving?stride*.046:0)
 if(e.flash||e.chill)c.filter=e.flash?'brightness(2.3)':'saturate(.35) brightness(1.3)'
 c.drawImage(sprites,...frames[frame],-s*.5,-s,s,s)
 c.restore()
 if(boss||(!hero&&e.hp<e.max)){
  const w=boss?97:39,top=y-s-lift-5
  c.fillStyle='#12151c';c.fillRect(x-w/2-1,top-1,w+2,6)
  c.fillStyle=boss?'#ffb25a':'#ff7060';c.fillRect(x-w/2,top,w*e.hp/e.max,4)
  if(boss){
   c.font='bold 17px serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#261610'
   c.fillStyle='#fff1ca';c.strokeText(masters[e.kind][1],x,top-6);c.fillText(masters[e.kind][1],x,top-6)
  }
 }
}
function effect(c,fx){
 const {x,y,kind,r,angle,plus,value,crit}=fx,q=fx.life/fx.max,u=1-q
 c.save();c.translate(x,y*k);c.globalAlpha=Math.min(1,q*1.8)
 if(kind==='hit'||kind==='heal'||kind==='hurt'){
  const strong=crit||kind!=='hit'
  c.font='bold '+(strong?27:19)+'px Georgia';c.textAlign='center';c.lineWidth=3.5
  c.fillStyle=kind==='heal'?'#69ffb7':kind==='hurt'?'#ff8c7b':crit?'#ffce56':'#fffadc';c.strokeStyle='#291c16a0'
  const t=(kind==='heal'?'+':kind==='hurt'?'−':'')+value
  c.strokeText(t,fx.side,-70-u*54);c.fillText(t,fx.side,-70-u*54)
 }else if(kind==='slash'){
  c.translate(0,-26);c.scale(1,k);c.rotate(angle)
  const a=-1.96+u*.8,b=plus?4.25:1.65+u*.55,rad=r*(1-.27*q)
  for(const [off,col,width] of [[0,'#71ffeb4a',27],[0,'#98ffeb',9],[-3,'#fffce2',5],[10,'#ffedba',1.5]]){
   c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.arc(0,0,rad+off,a,b);c.stroke()
  }
  c.fillStyle='#b6fff72b';c.beginPath();c.arc(0,0,rad,a,b);c.arc(0,0,rad*.48,b,a,true);c.fill()
 }else if(kind==='bolt'){
  c.strokeStyle='#cbeeff';c.lineWidth=5*q;c.beginPath();c.moveTo(0,-40)
  for(let i=1;i<=7;i++)c.lineTo((fx.tx-x)*i/7+Math.sin(i*5)*9,(fx.ty-y)*k*i/7-40+Math.cos(i*7)*12)
  c.stroke()
 }else if(kind==='kill'||kind==='pick'){
  const col=kind==='kill'?'#ffb457':colors[fx.grade]||'#ffeeab'
  for(let i=0;i<8;i++){
   const a=i*tau/8,dist=u*(kind==='pick'?25:53)
   ellipse(c,Math.cos(a)*dist,-18+Math.sin(a)*dist*.75,3*q,3*q,col)
  }
 }else if(kind==='ghost'){
  ellipse(c,0,-33,24,38,'#affffa62')
 }else{
  const col=({array:'#ffe594',drain:'#ff6868',fire:'#ff9d30',land:'#ffdd8d',frost:'#9deaff',enemy:'#ff6449'})[kind]
  if(col){
   c.scale(1,k);const rad=r*(.5+.5*u)
   ellipse(c,0,0,rad,rad,col+'47');ellipse(c,0,0,rad,rad,col,6*q)
   ellipse(c,0,0,rad*.82,rad*.82,col,1.5)
   for(let i=0;i<16;i++){
    c.rotate(tau/16);sword(c,rad*.87,0,.75,0,col)
    if(kind==='array'){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(rad*.87,0);c.lineTo(-rad*.6,rad*.62);c.stroke()}
   }
  }
 }
 c.restore()
}
export class Scene{
 constructor(canvas,art){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.art=art
  this.fx=[];this.shake=0
 }
 event(kind,at,data={}){
  if(kind==='hurt'||kind==='land'||kind==='array')this.shake=8
  const life=({hit:19,heal:29,hurt:29,kill:10,pick:8,slash:8,ghost:6,bolt:10,array:25,fire:15,land:13,frost:17,enemy:12,drain:16})[kind]
  if(!life||this.fx.length>260)return
  this.fx.push({kind,x:at.x,y:at.y,life,max:life,side:Math.random()*42-21,...data})
 }
 tick(){
  this.fx=this.fx.filter(f=>--f.life>0);this.shake*=.71
 }
 draw(g){
  const c=this.c,el=this.canvas,w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2,devicePixelRatio)
  if(!w||!h)return
  if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)}
  const z=Math.max(w/1586,h/992,Math.min(w/1020,h/710))
  const X=w/z/2,Y=h/z/2,p=g.p
  const cx=clamp(p.x,X-793,793-X),cy=clamp(p.y*k-25,Y-496,496-Y)
  c.imageSmoothingQuality="medium";c.setTransform(dpr*z,0,0,dpr*z,dpr*w/2,dpr*h/2)
  c.translate(-cx+this.shake*Math.cos(g.t*5),-cy+this.shake*Math.sin(g.t*5))
  c.drawImage(this.art.ground,-793,-496,1586,992)
  for(const it of g.items)if(Math.abs(it.x-cx)<X+35)drawItem(c,it,g.t)
  for(const a of g.attacks){
   c.save();c.strokeStyle='#ff6d4b';c.lineWidth=3
   if(a.kind===1){
    c.beginPath();c.moveTo(a.sx,a.sy*k);c.lineTo(a.x,a.y*k);c.stroke()
    c.strokeStyle='#ff392956';c.lineWidth=74;c.stroke()
   }else{
    ellipse(c,a.x,a.y*k,a.r,a.r*k,'#e8302254')
    ellipse(c,a.x,a.y*k,a.r,a.r*k,'#ff6544',3)
    const rad=a.r*(1-a.delay/a.total)
    ellipse(c,a.x,a.y*k,rad,rad*k,'#ffde96',3)
   }
   c.restore()
  }
  const actors=[...g.units,p].sort((a,b)=>a.y-b.y)
  for(const e of actors)if(Math.abs(e.x-cx)<X+82)person(c,this.art.sprites,e,g,e===p)
  for(const s of g.shots){
   if(s.delay)continue
   const y=s.y*k-30
   if(s.enemy){glow(c,s.x,y,27,'#ff3714');ellipse(c,s.x,y,10,10,'#ff5330');ellipse(c,s.x,y,6,6,'#fff6af')}
   else sword(c,s.x,y,1,Math.atan2(s.dy*k,s.dx),'#74f9fa')
  }
  if(g.have.ring)for(const o of g.orbits())sword(c,o.x,o.y*k-27,1.4,o.a+1.57,'#ffcb67')
  for(const f of this.fx)effect(c,f)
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
