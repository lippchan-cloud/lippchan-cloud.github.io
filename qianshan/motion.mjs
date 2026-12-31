// The rig lives in world coordinates. Z is height. Y is depth, not screen height.
const {sin,cos,PI}=Math
const tau=2*PI
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,t)=>a+(b-a)*t
const turn=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t
const sum=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const length=a=>Math.sqrt(dot(a,a))
const unit=a=>mul(a,1/(length(a)||1))
const local=(root,a,f,s,h)=>[root[0]+cos(a)*f-sin(a)*s,root[1]+sin(a)*f+cos(a)*s,root[2]+h]
const blend=(a,b,t)=>sum(mul(a,1-t),mul(b,t))
const project=([x,y,z])=>[x,y*.65-z*.94,y*.94+z*.65]
const origin=[0,0,0]
function solve(root,target,pole,l1,l2){
 const ray=sub(target,root),dir=unit(ray)
 const d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,length(ray)))
 const along=(l1*l1-l2*l2+d*d)/(2*d)
 const normal=unit(sub(pole,mul(dir,dot(pole,dir))))
 const bend=Math.sqrt(Math.max(0,l1*l1-along*along))
 return [project(root),project(sum(root,sum(mul(dir,along),mul(normal,bend)))),project(sum(root,mul(dir,d)))]
}
export const lifts=(air)=>{const t=clamp((27-air)/27);return 4*t*(1-t)*116}
export function rig(state){
 const {t,phase,motion,heading,attack,hero,kind,boss,dash=0,air=0,land=0,hurt=0,ultimate,cast,offhand,down=0}=state
 const leap=clamp(air/27)
 const soar=ultimate?.kind===2?clamp((t-ultimate.start-8)/23):0
 const tuck=sin(PI*Math.max(leap,soar)),landed=land>0?sin(PI*Math.sqrt(clamp(land/8))):0
 const stride=sin(phase),jog=motion*(1-dash)*(1-tuck)
 let face=heading,turning=0,wind=0,follow=0,drive=0,cut=0,style=0,aim=0,loose=0,draw=0
 if(attack){
  const {start,strike,end,angle,ranged}=attack
  const age=t-strike
  style=attack.style%3
  wind=ease((t-start+.2)/Math.max(1,strike-start-1))
  follow=1-ease((age-2)/(end-strike-1))
  cut=ease((age+1.7)/3.4)
  drive=wind*follow
  draw=drive*(1-ease(age/1.5))
  loose=follow*ease(age/1.5)
  aim=angle
  face=turn(heading,aim,ease((t-start+1)/2.4)*follow)
  turning=ranged?-.96*drive:drive*(style===2?-.74+1.1*cut:(style===0?1:-1)*(-1.25+2.1*cut))
 }
 const charge=ultimate?ease((t-ultimate.start)/10)*(1-ease((t-ultimate.strike)/8)):0
 const chanting=cast?.id==='array'?1-ease((t-cast.start-3)/12):0
 const drain=cast?.id==='drain'?1-ease((t-cast.start-3)/11):0
 if(ultimate)face=turn(face,ultimate.angle,charge)
 const bow=!hero&&!boss&&kind===2
 const giant=!hero&&(boss?kind===1:kind===3)
 const robe=hero||boss||kind===2
 const plunge=drive*(.5-Math.abs(cut-.5))*2
 const lag=t*.22+phase*.18
 const sprint=dash||(!hero&&charge&&kind===1&&t>=ultimate.strike?1:0)
 const low=landed*14+sprint*16+tuck*6+hurt*5+drive*(bow?4:8)+charge*6+down*33
 const height=45-low+jog*(3.4*Math.abs(stride)-1)+sin(lag)*.65
 const shift=drive*(bow?1:-4+cut*12)+sprint*5+charge*(kind===1?-6:2)-hurt*6
 const hips=local(origin,face,shift,0,height)
 const lean=3+motion*6+sprint*11+plunge*7+landed*6+charge*4-hurt*14-down*20
 const torso=face+turning+stride*jog*.35+drain*(t-(cast?.start??t))*.56
 const neck=local(hips,face,lean,turning*1.4,29-Math.min(14,lean*lean*.025)-down*13)
 const chest=blend(hips,neck,.76)
 const head=local(neck,face,1.6,0,10)
 const legs=[],arms=[]
 const size=giant?1.26:1
 for(const side of [-1,1]){
  const phi=(phase/tau+(side===1?.5:0))%1
  // During stance the shoe travels backwards at ground speed. Swing returns it in an arc.
  const swing=clamp((phi-.42)/.58)
  let f=side*14*(1-jog)+(phi<.42?20-40*phi/.42:-20+40*ease(swing))*jog
  let h=4+sin(swing*PI)*17*jog
  let spread=8+4*(1-jog)
  f=mix(f,side===1?19:-24,tuck);h+=tuck*(side===1?28:12)
  f=mix(f,side===1?13:-33,sprint)
  h+=sprint*(side===1?1:9)
  f=mix(f,side*24,Math.max(landed,drive*(1-jog),charge*(1-sprint)*(1-tuck)))
  spread+=landed*4+wind*follow*4
  const hip=local(hips,face,0,side*6,0)
  const ankle=local(origin,heading,f,side*spread,h)
  const kneeDir=local(origin,heading,1,.34*side,0)
  const bones=solve(hip,ankle,kneeDir,24,23)
  legs.push({bones,side,foot:sum(bones[2],project(local(origin,heading+side*.17,9,0,-1)))})
 }
 let bladeAngle=face+.52,bladePitch=-.59
 if(hero){bladeAngle=face+2.88;bladePitch=-.42+jog*.32+stride*.12*jog}
 if(boss||giant){bladePitch=1.05;bladeAngle=face+.38}
 if(bow)bladePitch=.05
 if(hero&&air){
  const arc=ease((.83-leap)/.72)
  bladeAngle=turn(bladeAngle,face+.29,tuck*arc)
  bladePitch=mix(bladePitch,1.31-2.42*arc,tuck)
 }else bladePitch=mix(bladePitch,-.8,tuck)
 if(drive){
  const a=style===2?aim+.18:aim+(style===0?1:-1)*(-2.16+4.32*cut)
  bladeAngle=turn(bladeAngle,a,drive)
  bladePitch=mix(bladePitch,style===2?1.85-2.57*cut:style===0?.36-.69*cut:-.6+1.4*cut,drive)
 }
 if(charge){
  bladePitch=mix(bladePitch,kind===1?.03:1.42,charge)
  bladeAngle=turn(bladeAngle,face,charge)
 }
 bladeAngle=turn(bladeAngle,face,Math.max(sprint,landed))
 bladePitch=mix(bladePitch,-.04,sprint);bladePitch=mix(bladePitch,-.7,landed)
 bladePitch=mix(bladePitch,1.54,chanting)
 if(drain)bladeAngle=torso+.3
 for(const side of [-1,1]){
  const main=side===1
  const shoulder=local(chest,torso,0,side*12*size,2)
  const pendulum=side*stride*jog
  let grip=local(chest,face,(main?5:16)+pendulum*19,side*18,-18+Math.abs(pendulum)*9+(main?-4:0))
  if(giant||boss)grip=local(chest,face,16+pendulum*11,side*20,-9+pendulum*5)
  if(tuck)grip=blend(grip,local(chest,face,main?15:-17,side*23,main?14:2),tuck)
  if(drive){
   let target
   if(main){
    const elbowAngle=aim+(style===2?.23:(style===0?1:-1)*mix(-1.5,1.5,cut))
    target=local(chest,elbowAngle,29,4,style===2?22-37*cut:style===0?7-16*cut:-12+24*cut)
   }else target=local(chest,face,-14*cut+6,side*26,3-10*cut)
   grip=blend(grip,target,drive)
  }
  if(charge)grip=blend(grip,local(chest,face,main?17:-8,side*16,kind===1?-8:18),charge)
  if(sprint)grip=blend(grip,local(chest,face,main?30:-26,side*9,main?1:10),sprint)
  if(landed)grip=blend(grip,local(chest,face,main?24:-16,side*18,main?-17:8),landed)
  if(offhand&&!main&&!sprint){
   const release=clamp((t-offhand.start)/9)
   const arc=offhand.id==='frost'?side*.95:0
   const target=local(chest,offhand.angle+arc,30,-5,offhand.id==='thunder'?14:5)
   grip=blend(grip,target,1-ease(release))
  }
  if(chanting)grip=blend(grip,local(chest,face,main?3:10,side*15,main?28:6),chanting)
  if(drain)grip=blend(grip,local(chest,torso,main?28:-17,side*12,2),drain)
  if(bow){
   const arch=main?local(chest,face,6-9*draw+17*loose,7,-12+drive*16):local(chest,face,18+10*drive,-5,-10+drive*14)
   grip=arch
  }
  const bones=solve(shoulder,grip,local(origin,torso,-.68,side*.65,-1),17,16)
  arms.push({bones,side})
 }
 const bladeBase=arms[1].bones[2],bladeLength=hero?60:giant?54:boss?64:40
 const dir=project(local(origin,bladeAngle,cos(bladePitch),0,sin(bladePitch)))
 const tip=sum(bladeBase,mul(dir,bladeLength)),pommel=sum(bladeBase,mul(dir,-11))
 const tail=(root,len,drop,side,flow,front=0)=>{
  const pts=[]
  for(let i=0;i<=8;i++){
   const u=i/8,wave=sin(t*.38-u*6.2+side)+.52*sin(t*.19-u*9)
   const a=heading+turning*(1-u)+flow*u*.15*wave+Math.sin(lag*.8-u*2)*.16
   const w=side*(2+u*11)+wave*u*8
   const f=-len*u*(.55+motion*.38+sprint*.28)+front
   pts.push(project(local(root,a,f,w,u*(flow*wave*6-drop+motion*10+sprint*11+tuck*9))))
  }
  return pts
 }
 const robes=[-1,1].map(s=>tail(local(hips,face,0,s*7,0),robe?45:26,robe?30:19,s,.5))
 return {hero,boss,kind,legs,arms,face,torso,drive,draw,loose,giant,robe,bow,charge,
  chest:project(chest),hips:project(hips),neck:project(neck),head:project(head),
  bladeBase,tip,pommel,robes,scarf:tail(neck,hero?76:43,8,1,1.15),hair:tail(head,boss?60:45,20,-1,.72),
  tilt:lean*.012+turning*.04}
}
