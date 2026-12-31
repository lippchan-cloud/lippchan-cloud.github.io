// Cel ink costume passes over projected joint chains. Positive depth points toward the camera.
import {rig} from './motion.mjs'
const ink='#100f19',white='#fffbdc',gold='#ecba56',skin='#f3b682',bronze='#8e4a27'
const themes=[
 ['#fff5d9','#bfc6bf','#68757a','#d12620','#ff6741','#251e28'],
 ['#48505c','#282936','#161722','#7c2924','#db6a38','#151526'],
 ['#ab70cc','#713777','#301538','#ed567a','#ffbea5','#30172d'],
 ['#41b5ab','#237477','#133b46','#f1a557','#ffe8a3','#14232b'],
 ['#a45c3c','#61392d','#301f25','#cb4030','#f5bb72','#221b20'],
 ['#fc4b36','#bf1726','#6a1126','#ff9627','#fff398','#240f23'],
 ['#ffe585','#dc9136','#7b3f23','#b6231a','#ff6841','#231e20'],
 ['#e1ffff','#82cfff','#354e98','#aefaff','#ffffff','#dcf7ff'],
 ['#9660d0','#51287a','#200e42','#d14df8','#ffbeff','#201738']
]
const lerp=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const d=(p,x,y)=>[p[0]+x,p[1]+y]
const PI=Math.PI
function line(c,pts,col,w){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1])
 c.stroke()
}
function poly(c,pts,col,edge=ink,w=1.15){
 c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0],pts[0][1])
 for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1])
 c.closePath();c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function oval(c,p,x,y,col,edge='',w=1){
 c.fillStyle=col;c.beginPath();c.ellipse(p[0],p[1],x,y,0,0,2*PI);c.fill()
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function along(c,a,b,fn){
 c.save();c.translate(a[0],a[1]);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
 fn(Math.hypot(b[1]-a[1],b[0]-a[0]));c.restore()
}
function cloth(c,pts,size,base,shadow,shine,trim=false){
 const t=[],b=[],m=[]
 for(let i=0;i<pts.length;i++){
  const p=pts[i],q=pts[Math.min(pts.length-1,i+1)],r=pts[Math.max(0,i-1)]
  const ang=Math.atan2(q[1]-r[1],q[0]-r[0])
  const w=size*(1-.38*i/8)*(i===8?.03:1)*(.86+.14*Math.sin(i*1.4))
  t.push(d(p,Math.sin(ang)*w,-Math.cos(ang)*w))
  b.push(d(p,-Math.sin(ang)*w,Math.cos(ang)*w))
  m.push(lerp(t[i],b[i],.48+.21*Math.sin(i*2)))
 }
 poly(c,[...t,...b.slice().reverse()],shadow,ink,.85)
 poly(c,[...m,...b.slice().reverse()],base,null)
 line(c,b,shine,trim?1.3:.7)
 if(trim)line(c,t.slice(2),gold,1)
}
function leg(c,leg,tone,hero,far){
 const [hip,knee,ankle]=leg.bones
 const toe=d(ankle,leg.foot[0]-ankle[0],Math.min(4,leg.foot[1]-ankle[1]))
 line(c,[hip,knee],ink,16);line(c,[hip,knee],far?'#211f2e':'#373540',13)
 line(c,[d(hip,-2,0),d(knee,-1,-1)],'#737273',2)
 line(c,[knee,ankle,toe],ink,11)
 line(c,[knee,ankle,toe],far?'#282133':'#473334',8)
 line(c,[d(ankle,0,3),d(toe,1,3)],'#151523',3.2)
 line(c,[d(ankle,0,2),d(toe,1,2)],bronze,1)
 along(c,knee,ankle,l=>{
  poly(c,[[-3,-6],[l*.9,-3.5],[l*.64,3],[0,5]],far?tone[2]:tone[1])
  for(let i=0;i<3;i++)line(c,[[i*4,-4.4],[i*4+3,4]],i===0?gold:hero?'#e4d7ac':tone[0],1.3)
 })
}
function sleeve(c,bones,tone,big,back){
 const [a,e,h]=bones,[high,mid,low]=tone,w=big?1.28:1
 line(c,[a,e,h],ink,11*w)
 line(c,[e,h],'#41303a',8*w)
 along(c,e,h,l=>{
  poly(c,[[0,-5],[l-3,-3],[l-4,3],[0,5]],'#382f32')
  for(const x of [.12,.27,.72])line(c,[[x*l,-4],[x*l+1,4]],x===.27?bronze:gold,1.2)
 })
 const end=lerp(e,h,.24)
 along(c,a,end,l=>{
  const width=9*w
  poly(c,[[-5,-6],[2,-width],[l,-width*.83],[l+3,0],[l-1,width],[l-7,width*1.14],[-3,6]],back?low:mid)
  poly(c,[[-4,-5],[3,-width*.9],[l,-width*.74],[l-6,-1],[l-3,5],[2,1]],back?mid:high,null)
  poly(c,[[0,-3],[l-3,1],[l-7,2],[l-3,6]],low,null)
  line(c,[[l-2,-width*.82],[l+1,0],[l-3,width]],gold,1.2)
 })
 if(big){
  oval(c,a,11,9,bronze,ink,1.7);oval(c,d(a,0,-2),9,6,mid,gold,1.7)
  poly(c,[d(a,-11,-1),d(a,0,-13),d(a,12,-1),d(a,2,-4)],gold,ink,.75)
 }
 oval(c,h,4.3,4.5,back?'#935337':skin,ink,1.6)
}
function torso(c,p,tone){
 const [hi,mid,lo,accent]=tone,[x,y]=p.hips
 const n=p.neck,w=p.giant?17:13
 const front=Math.sin(p.torso)>-.28
 const left=d(n,-w,4),right=d(n,w,4)
 const r=[x+w*.69,y],l=[x-w*.69,y]
 poly(c,[l,d(left,-2,7),left,n,right,d(right,2,7),r],mid)
 poly(c,[l,left,d(n,0,1),d(n,w,5),[x+5,y-6]],hi,null)
 poly(c,[r,d(right,2,6),[x+2,y-8],[x+7,y-6],[x-7,y-1]],lo,null)
 if(front){
  line(c,[d(left,4,-2),[x+6,y-4]],lo,4)
  line(c,[d(right,-3,-2),[x-3,y-3]],lo,5)
  line(c,[d(right,-3,-3),[x-5,y-3]],gold,1.2)
 }else{
  line(c,[d(n,0,1),[x,y]],lo,2)
  poly(c,[d(n,0,7),d(n,5,13),d(n,0,19),d(n,-5,13)],mid,gold)
 }
 poly(c,[[x-11,y-7],[x+10,y-6],[x+10,y+1],[x-11,y+2]],'#2c2430')
 line(c,[[x-10,y],[x+10,y-2]],accent,2)
 oval(c,[x+4*Math.cos(p.face),y-3],3.6,3.6,bronze,gold,1.1)
}
function weapon(c,p,tone){
 const {pommel,bladeBase:h,tip}=p,[hi,mid,lo,accent]=tone
 if(p.bow){
  const a=p.arms[0].bones[2],b=p.arms[1].bones[2],x=Math.cos(p.face)*9
  const top=d(a,-x,-29),bottom=d(a,-x,29),arrow=d(a,17*Math.cos(p.face),8*Math.sin(p.face))
  const pts=[top,d(a,x*.15,-15),a,d(a,x*.15,15),bottom]
  line(c,pts,ink,4.8);line(c,pts,gold,2)
  line(c,[top,b,bottom],'#e4e2c8',1)
  if(!p.loose){line(c,[b,arrow],ink,2.7);line(c,[b,arrow],white,1)}
  return
 }
 line(c,[pommel,h],ink,5);line(c,[pommel,h],bronze,3)
 oval(c,pommel,2.8,2.8,gold,ink)
 along(c,h,tip,len=>{
  const l=Math.max(6,len),s=p.giant?5:p.hero?2.7:3.2
  poly(c,[[3,-s],[l*.86,-s*.84],[l,0],[l*.83,s],[3,s]],'#839eac',ink,1.2)
  poly(c,[[4,-s+.2],[l*.87,-s*.7],[l,0],[5,.2]],'#f6ffff',null)
  line(c,[[6,.5],[l*.83,0]],p.hero?'#b9fff6':hi,.8)
  if(p.giant)poly(c,[[l*.63,-3],[l*.75,-16],[l,-22],[l-4,-4],[l,9],[l*.66,13]],mid,gold,2)
  poly(c,[[3,-9],[7,-5],[6,5],[3,9],[2,0]],gold,ink,1)
 })
 oval(c,h,3.7,3.8,skin,ink,.8)
}
function head(c,p,tone){
 const [hi,mid,lo,accent,flame,hair]=tone
 const [x,y]=p.head,cos=Math.cos(p.face),sin=Math.sin(p.face),sign=cos<0?-1:1
 c.save();c.translate(x,y);c.rotate(p.tilt*sign)
 const mask=!p.hero&&!p.boss
 const crown=p.boss||p.kind===1
 oval(c,[0,0],11,12,hair,ink,1.5)
 if(crown){
  oval(c,[-cos*6,-11],6,6,hair,ink)
  line(c,[[-cos*6-5,-11],[-cos*6+6,-11]],gold,2)
 }
 if(sin>-.74){
  const dx=cos*4
  poly(c,[[dx-7,-5],[dx+7,-5],[dx+8,4],[dx+3+cos,10],[dx-3+cos,10],[dx-8,4]],mask?'#83605c':skin,ink)
  poly(c,[[dx-8,-5],[dx+8,-6],[dx+8,0],[dx-7,2]],'#733832',null)
  for(const s of [-1,1]){
   const eye=dx+s*4
   line(c,[[eye+s*2,.45],[eye-s*1.5,1.8]],ink,2.3)
   line(c,[[eye+s*1,1.9],[eye-s*.7,2.4]],mask?'#fd7256':white,.9)
  }
  if(mask)poly(c,[[dx-8,3],[dx+8,3],[dx+6,10],[dx-5,11]],lo)
  poly(c,[[-11,-6],[0,-12],[10,-6],[dx+8,0],[dx+4,-5],[dx-6,0],[dx-4,-5],[-10,4]],hair,null)
 }
 if(mask&&p.kind===0){
  poly(c,[[-11,8],[-13,-7],[-5,-14],[6,-13],[13,-4],[6,-6],[-6,-1],[-8,9]],mid)
  line(c,[[-12,-6],[-4,-12],[6,-12]],hi,2)
 }
 if(p.boss){
  if(p.kind===3){
   poly(c,[[-10,-2],[0,1],[10,-2],[7,8],[0,14],[-7,8]],lo,gold)
   for(const side of [-1,1])poly(c,[[side*7,-6],[side*16,-13],[side*19,-27],[side*21,-11],[side*13,1]],mid,ink)
  }
  if(p.kind===2||p.kind===0)for(let side of [-1,1]){
   line(c,[[side*7,-6],[side*9,3],[side*11,14],[side*15,22]],hair,4.5)
   line(c,[[side*8,-4],[side*11,12],[side*15,20]],hi,.7)
  }
  for(const s of [-1,1]){
   poly(c,[[0,-9],[s*11,-10],[s*16,-17],[s*11,-4],[s*4,-5]],p.kind===3?hi:gold)
   line(c,[[s*9,-2],[s*11,9]],flame,1)
  }
  poly(c,[[-4,-10],[0,-20],[4,-10],[0,-4]],gold,bronze)
  oval(c,[0,-9],2.2,3,accent)
 }
 if(p.hero){
  line(c,[[-cos*9,0],[-cos*9+2,8],[-cos*13,15]],ink,2.2)
  line(c,[[cos*8,0],[cos*7,7],[cos*10,11]],ink,1.2)
  const brim=sin*2-5
  oval(c,[0,brim+1],22,6,'#422725',ink,1.6)
  poly(c,[[-23,brim],[-6,-13],[0,-16],[7,-13],[23,brim],[14,brim+3],[0,brim+4],[-14,brim+3]],'#b87539',ink,1.6)
  poly(c,[[-22,brim],[-2,-15],[8,brim+3],[0,brim+4]],'#ebbb67',null)
  for(let i=-19;i<21;i+=3)line(c,[[i*.12,-13],[i,brim+3-i*i*.007]],'#784124',.68)
  line(c,[[-22,brim],[-9,brim+3],[0,brim+4],[9,brim+3],[21,brim]],'#ffe3a1',1.25)
  oval(c,[0,-14.7],4,1.7,'#653628',ink)
 }
 c.restore()
}
export function paint(c,state){
 const p=rig(state),tone=themes[p.hero?0:(p.boss?5:1)+p.kind]
 c.lineCap='round';c.lineJoin='round'
 const [first,last]=p.legs.sort((a,b)=>a.bones[1][2]-b.bones[1][2])
 const arms=p.arms.slice().sort((a,b)=>a.bones[1][2]-b.bones[1][2])
 const distant=arms[0],near=arms[1]
 const weaponBack=p.bow?distant.side===-1:p.tip[2]<p.chest[2]-6
 const hasTail=p.hero||p.boss||p.kind===1
 function ribbons(){
  cloth(c,p.hair,5,tone[5],ink,tone[2])
  cloth(c,p.scarf,5.1,tone[3],p.hero?'#881525':tone[2],tone[4])
 }
 if(hasTail&&Math.sin(p.face)>-.6)ribbons()
 if(weaponBack)weapon(c,p,tone)
 sleeve(c,distant.bones,tone,p.giant,true)
 leg(c,first,tone,p.hero,true)
 cloth(c,p.robes[0],11,tone[1],tone[2],tone[1])
 leg(c,last,tone,p.hero,false)
 cloth(c,p.robes[1],p.robe?15:10,tone[0],tone[1],tone[0],p.robe)
 const [x,y]=p.hips,knee=last.bones[1]
 const hem=lerp(p.hips,knee,.8)
 poly(c,[[x-10,y-3],[x+10,y-3],d(hem,12,4),d(hem,-4,8),d(hem,-13,4)],tone[1])
 poly(c,[[x-9,y],d(hem,-11,3),d(hem,1,7),[x+2,y]],tone[0],null)
 line(c,[d(hem,-12,3),d(hem,-1,7),d(hem,11,3)],p.robe?gold:tone[2],1.4)
 if(p.robe){
  line(c,[[x-6,y],d(hem,-7,1),d(hem,-1,4),d(hem,6,1)],bronze,.85)
  poly(c,[d(hem,-1,-7),d(hem,2,-3),d(hem,-1,1),d(hem,-4,-3)],tone[1],gold,.95)
 }
 torso(c,p,tone)
 if(p.boss||p.hero){
  const buckle=d(p.hips,4,-3)
  line(c,[buckle,d(buckle,-4,8),d(buckle,-9,14)],gold,1.65)
  oval(c,d(buckle,-9,14),2.2,2.6,'#35b8a1',bronze)
  line(c,[d(buckle,-9,16),d(buckle,-11,22)],tone[3],2.8)
 }
 oval(c,p.neck,12,5,tone[3],ink)
 line(c,[d(p.neck,-9,-1),d(p.neck,0,3),d(p.neck,8,1)],tone[4],1.4)
 head(c,p,tone)
 if(hasTail&&Math.sin(p.face)<=-.6)ribbons()
 sleeve(c,near.bones,tone,p.giant,false)
 if(!weaponBack)weapon(c,p,tone)
 return p
}
