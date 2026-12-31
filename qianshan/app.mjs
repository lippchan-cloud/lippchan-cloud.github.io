import {Practice} from './practice.mjs'
import {combatSound} from './sound.mjs'
import {Game,active,HZ,VERSION,cards,describe,labels,masters} from './rules.mjs?v=2'
import {Scene,loadArt} from './scene.mjs?v=2'
import {request,hasSession} from './api.mjs'
import {icon} from './icons.mjs'

const $=s=>document.querySelector(s), el=id=>document.getElementById(id)
const fmt=t=>[Math.floor(t/1800),Math.floor(t/30)%60].map(v=>String(v).padStart(2,'0')).join(':')
const number=n=>n.toLocaleString('zh-CN')
const panel=el('panel'),veil=el('veil'),canvas=el('field')
const show=(id,b)=>el(id).hidden=!b
const tap=(id,fn)=>el(id).onclick=fn
const text=(id,s)=>{if(el(id).textContent!==s)el(id).textContent=s}
const button=(id,title,style='primary')=>'<button class="'+style+'" id="'+id+'">'+title+'</button>'
const escape=s=>String(s).replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';')
const err=e=>escape(e.message)
let g,scene,mode='home',account=null,run=null,log=[],modal='',lastFocus,toastTimer,noticeTimer
let sound=localStorage.getItem('qs.mute')!=='1',audioCtx
const music=new Audio('./assets/wind.mp3')
music.loop=true;music.volume=.32;music.preload='none'
const art=loadArt()
art.catch(()=>toast('场景加载失败，请刷新页面'))
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
for(let i=0;i<21;i++){
 const b=document.createElement('b')
 b.style.cssText='left:'+Math.random()*148+'%;opacity:'+(Math.random()*.45+.25)+';animation-duration:'+(11+Math.random()*15)+'s;animation-delay:-'+Math.random()*30+'s;scale:'+(Math.random()*.8+.35)
 el('wind').append(b)
}
function toast(msg){
 clearTimeout(toastTimer);text('toast',msg);el('toast').className='show'
 toastTimer=setTimeout(()=>el('toast').className='',3200)
}
function syncSound(){
 el('sound').innerHTML=icon(sound?'audio':'mute')
 el('sound').setAttribute('aria-pressed',sound)
 if(!sound||mode==='home'||document.hidden)music.pause()
 else{music.volume=mode==='play'?.32:.1;music.play().catch(()=>{})}
}
function toggleSound(){
 sound=!sound;localStorage.setItem('qs.mute',sound?'0':'1');syncSound()
 toast(sound?'声音已开启':'声音已关闭')
}
syncSound();tap('sound',toggleSound)
if(!document.fullscreenEnabled)show('screen',false)
tap('screen',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('当前浏览器不支持全屏')}
})
function dismiss(){
 modal='';show('veil',false);panel.innerHTML='';el('home').inert=false;el('play').inert=false
 lastFocus?.focus?.({preventScroll:true})
}
function dialog(name,title,body,style='',close=true){
 if(!modal)lastFocus=document.activeElement
 modal=name;panel.className=style
 panel.innerHTML=(close?'<button class="close" aria-label="关闭">'+icon('close')+'</button>':'')+
 '<h2 id="headline">'+title+'</h2>'+body
 show('veil',true);el('home').inert=true;el('play').inert=true;panel.scrollTop=0
 if(close)$('.close').onclick=dismiss
 panel.setAttribute('tabindex','-1');panel.focus({preventScroll:true})
}
veil.onclick=e=>{if(e.target===veil&&$('.close'))dismiss()}
function tabs(names,index,fn){
 const root=$('.tabs')
 names.forEach((s,i)=>{
  let b=document.createElement('button');b.textContent=s;b.className=index===i?'on':''
  b.onclick=()=>fn(i);root.append(b)
 })
}
function help(){
 dialog('help','初入江湖','<div class="panelCopy">'+
 '<p><b>走位与出招</b>　用 WASD、方向键或拖动屏幕移动。流云剑自动攻击最近的敌人，尽量让敌人聚在同一侧。流云剑会横斩、反撩、重劈，第三击可打断普通敌人。敌人抬手时，离开红色预警区域即可避开攻击。按 Esc 或 P 暂停。</p>'+
 '<p><b>拾取与修炼</b>　靠近拾取经验丹。绿、蓝、紫、金丹分别提供 2、5、12、30 点经验。鸡腿回复 34 点气血，乾坤袋收取全场掉落物。升级时点选一张卡，也可按数字键。</p>'+
 '<p><b>夺取神功</b>　首位高手在第 32 秒现身。击败后拾取宝箱，首次领悟神功。移形步 Q、踏云纵 空格、乾坤阵 E、饮血刀 R，也能点按右下角施放。满级武学可通过秘籍进阶。</p>'+
 '<p><b>计分与结算</b>　山匪 10、影刺 18、弓手 25、力士 40，高手每阶 800 分。升级 +80，新技能 +120，新神功 +300，秘籍 +500。战败或主动收剑结算，每局重新修炼。单局最长 60 分钟。</p>'+
 '<p>开局前登录可参加得分榜与存活榜，按每人各项最高纪录排名。暂停、选卡不累计时间。</p></div>'+button('ok','明白了'),'wide')
 tap('ok',dismiss)
}
tap('help',help)
function codex(index=0){
 let lines=''
 if(index===4){
  lines=masters.map(([title,name,id,action],i)=>'<div class="line">'+icon(cards[id].icon)+'<div><strong>'+title+' · '+name+'</strong><p>'+action+'　击败后解锁「'+cards[id].name+'」</p></div></div>').join('')
 }else{
  for(const c of Object.values(cards).filter(c=>c.kind===index)){
   const owner=masters.find(m=>m[2]===c.id)
   const note=c.key?'主动 · '+c.key+' · '+owner[0]:c.kind===2?'被动 · 高手宝箱':c.kind===1?'自动 · 五重':c.kind===3?'满级后出现':''
   lines+='<div class="line">'+icon(c.icon)+'<div><strong>'+c.name+'</strong><small>'+note+'</small><p>'+describe(c.id)+'</p></div></div>'
  }
 }
 dialog('codex','武学谱','<div class="tabs"></div><div class="list">'+lines+'</div><div class="buttons">'+button('practice','演武场 · 试招')+'</div>','wide')
 tap('practice',()=>start(true))
 tabs([...labels,'高手'],index,codex)
}
tap('codex',()=>codex(1))
function setAccount(user){account=user;text('username',user?.name||'侠客登录')}
const sessionReady=hasSession()?request('me').then(setAccount).catch(()=>toast('请重新登录以参加江湖榜')):Promise.resolve()
function login(register=false){
 const name=register?'注册':'登录'
 dialog('login','侠客'+name,'<form><label>侠名<input required name="name" autocomplete="username" maxlength="16" placeholder="2 至 16 位汉字、字母、数字或下划线"></label>'+
 '<label>密码<input required name="password" type="password" autocomplete="'+(register?'new':'current')+'-password" minlength="8" maxlength="72" placeholder="至少 8 位，请使用独立密码"></label>'+
 '<p class="error"></p><button class="primary">'+name+'</button></form><p class="hint">《一剑千山》独立账号，侠名会显示在江湖榜。</p>'+
 button('switch',register?'已有账号，去登录':'初入江湖，注册侠名','textlink'))
 tap('switch',()=>login(!register))
 const form=$('form')
 form.onsubmit=async e=>{
  e.preventDefault();const btn=form.querySelector('button');if(btn.disabled)return
  btn.disabled=true
  try{
   const data=await request(register?'register':'login',Object.fromEntries(new FormData(form)))
   setAccount(data);if(form.isConnected)dismiss();toast('欢迎，'+data.name)
  }catch(ex){form.querySelector('.error').textContent=ex.message}
  finally{btn.disabled=false}
 }
}
function best(){return JSON.parse(localStorage.getItem('qs.best')||'{"score":0,"ticks":0}')}
function records(r){return '<div class="statline"><p>最高得分<b>'+number(r.score)+'</b></p><p>最长存活<b>'+fmt(r.ticks)+'</b></p></div>'}
tap('account',async()=>{
 await sessionReady
 if(mode!=='home')return
 if(!account)return login()
 dialog('profile',escape(account.name),records(account)+'<p class="hint">账号纪录 · 双榜独立计算</p><div class="buttons">'+button('board','江湖榜')+button('logout','退出登录','secondary')+'</div>')
 tap('logout',async()=>{try{await request('logout');setAccount(null);dismiss()}catch(e){toast(e.message);if(!hasSession()){dismiss();setAccount(null)}}})
 tap('board',()=>ranking())
})
async function ranking(index=0){
 const local=best()
 dialog('rank','江湖榜','<div class="tabs"></div><div id="board" class="list"><p class="hint">正在查阅榜单…</p></div><p class="hint">'+
 (account?'每位侠客各取单局最佳，同成绩先达成者在前。':'游客最佳　'+number(local.score)+' 分 · '+fmt(local.ticks)+'　登录后可上榜')+'</p>')
 tabs(['得分榜','存活榜'],index,ranking)
 const box=el('board')
 try{
  const {rows,mine}=await request('leaders',{by:index?'time':'score'})
  const row=(pos,name,score,time,me=false)=>'<div class="record '+(me?'me':'')+'"><span>'+pos+'</span><span>'+escape(name)+'</span><span>'+score+'</span><span>'+time+'</span></div>'
  const format=r=>row(r.rank,r.name,number(r.score),fmt(r.ticks),r.mine)
  box.innerHTML=rows.length?row('名次','侠名','得分','存活')+rows.map(format).join('')+(mine&&mine.rank>rows.length?format(mine):''):'<p class="hint">榜上尚无留名，等你来战。</p>'
 }catch(e){box.innerHTML='<p class="error">'+err(e)+'</p>';if(!hasSession())setAccount(null)}
}
tap('rank',()=>ranking())
const keys=new Set(),controls=['KeyQ','Space','KeyE','KeyR']
let stick=null,pressed=0,dx=0,dy=0,prevX=0,prevY=0,last=0,acc=0,done=false
function resetControls(){
 keys.clear();stick=null;pressed=dx=dy=0;el('stick').style.display='none'
}
function notice(s){
 clearTimeout(noticeTimer);text('notice',s);noticeTimer=setTimeout(()=>text('notice',''),2150)
}
let sounds=new Set()
function event(kind,at,data={}){
 scene.event(kind,at,data)
 if(sound&&audioCtx&&!sounds.has(kind)){combatSound(audioCtx,kind,data);sounds.add(kind)}
 if(['boss','notice','cast','learn'].includes(kind))notice(data.name)
 if(kind==='hurt'&&!scene.reduced)el('flash').animate([{opacity:1},{opacity:0}],{duration:250})
}
function tray(){
 let left='',right=''
 for(const [id,n] of Object.entries(g.have)){
  const c=cards[id]
  if(c.kind!==1)continue
  left+='<div class="slot" title="'+c.name+'">'+icon(c.icon)+'<small>'+(g.have['+'+id]?'绝':n)+'</small></div>'
 }
 active.forEach((id,i)=>{
  if(!g.have[id])return
  const c=cards[id]
  right+='<button class="slot" data-cast="'+i+'" aria-label="'+c.name+'">'+icon(c.icon)+'<span id="cd'+id+'"></span><label>'+c.key+' · '+c.name+'</label></button>'
 })
 el('passives').innerHTML=left;el('actives').innerHTML=right
 document.querySelectorAll('[data-cast]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();if(mode==='play')pressed|=1<<Number(b.dataset.cast)})
}
function hud(){
 const p=g.p
 text('level',g.practice?'练':g.level);$('.hp s').style.transform='scaleX('+p.hp/p.max+')';$('.xp s').style.transform='scaleX('+g.xp/g.need+')'
 const health=p.hp+' / '+p.max
 if($('.hp em').textContent!==health)$('.hp em').textContent=health
 text('time',fmt(g.t));text('points',g.practice?'演武场':number(g.score)+' 分');text('kills','击杀 '+g.kills)
 const boss=g.units.find(e=>e.boss)
 text('stage',boss?masters[boss.kind][0]+' · '+Math.ceil(100*boss.hp/boss.max)+'%':'高手来袭　'+Math.ceil((g.nextBoss-g.t)/HZ)+' 秒')
 for(const id of active)if(g.have[id]){
  const cd=el('cd'+id);cd.hidden=!g.cd[id];text('cd'+id,Math.ceil(g.cd[id]/HZ))
 }
 if(g.t>165&&el('intro').textContent)text('intro','')
}
function resume(){
 dismiss();resetControls();mode='play';last=performance.now();acc=0;syncSound()
}
function deal(){
 mode='deal';resetControls();syncSound()
 const {options,source,refresh,level}=g.choice,treasure=source==='chest'
 const cardHTML=options.map((id,i)=>{
  const c=cards[id],n=(g.have[id]||0)+1
  const tag=c.kind===3?'进阶':c.kind===0?'提升':n===1?'新得':'第 '+n+' 重'
  return '<button class="card" data-kind="'+c.kind+'" data-index="'+i+'"><span class="num">'+(i+1)+'</span><i>'+icon(c.icon)+'</i><b>'+labels[c.kind]+' · '+tag+'</b><strong>'+c.name+'</strong><small>'+(c.key?'〔'+c.key+'〕':'')+describe(id,n)+'</small></button>'
 }).join('')
 dialog('deal',treasure?'高手宝箱':'突破 · '+level+' 级','<p>'+(treasure?'击败高手，择一传承':'择一修习，精进武学')+(g.queue.length?'（另有 '+g.queue.length+' 次）':'')+'</p><div class="deck '+(options.length>4?'many':'')+'">'+cardHTML+'</div>'+
 (refresh?button('reroll',icon('refresh')+'刷新 · '+refresh):''),'deal',false)
 document.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.index)))
 if(refresh)tap('reroll',()=>choose(-1))
}
function choose(i){
 if(mode!=='deal'||!g.choose(i))return
 log.push([g.t,i]);tray();hud()
 if(g.choice)deal();else resume()
}
function pause(){
 if(mode!=='play')return
 if(!g.t){scene.tick(g);g.step();scene.sync(g);scene.draw(g);hud()}
 mode='pause';resetControls();syncSound()
 const list=Object.keys(g.have).filter(id=>!id.startsWith('+')).map(id=>
  (g.have['+'+id]?cards['+'+id].name+'·绝':cards[id].name+' ×'+g.have[id])).join('　')
 dialog('pause',g.practice?'演武场':'暂歇片刻','<p class="hint">'+(g.practice?'试招不计入双榜 · 身法冷却 2 秒，其他神功 4 秒':fmt(g.t)+'　'+number(g.score)+' 分　击败高手 '+g.wins+' 位')+'</p><p class="panelCopy">'+list+'</p>'+
 '<p class="hint">攻击 ×'+g.power.toFixed(2)+'　防御 '+g.armor+'　暴击 '+Math.round(g.crit*100)+'%<br>经验 '+g.xp+' / '+g.need+'　拾取 '+g.radius+' 步</p>'+
 '<div class="buttons">'+button('resume','继续战斗')+button('finish',g.practice?'退出试招':'收剑结算','secondary')+'</div>'+button('mute',sound?'关闭声音':'开启声音','textlink'),'',false)
 tap('resume',resume);tap('finish',()=>g.practice?home():finish('收剑归隐'));tap('mute',()=>{toggleSound();text('mute',sound?'关闭声音':'开启声音')})
}
tap('pause',pause)
function home(){
 dismiss();resetControls();mode='home';show('home',true);show('play',false);syncSound();g=null;run=null
}
async function upload(current,summary){
 const save=el('save')
 try{
  const data=await request('settle',summary,current.submission)
  if(run!==current)return
  setAccount(data.user)
  const settled='得分榜第 '+data.scoreRank+' 名　·　存活榜第 '+data.timeRank+' 名'
  save.textContent=settled
 }catch(e){
  if(run!==current)return
  save.innerHTML=err(e)+'　'+button('retry','重新提交','textlink')
  save.querySelector('button').onclick=()=>{save.textContent='正在复核战绩…';upload(current,summary)}
 }
}
function finish(title){
 if(done)return
 done=true;mode='end';resetControls();syncSound()
 const result=g.result()
 if(g.practice){
  dialog('end','试招结束','<p class="hint">击败 '+g.wins+' 位高手 · 本场不计入双榜</p><div class="buttons">'+button('practice','再次试招')+button('back','返回首页','secondary')+'</div>','',false)
  tap('practice',()=>start(true));tap('back',home);return
 }
 if(!run){
  const b=best()
  localStorage.setItem('qs.best',JSON.stringify({score:Math.max(result.score,b.score),ticks:Math.max(result.ticks,b.ticks)}))
 }
 dialog('end',title,'<p class="hint">修至 '+result.level+' 级　击杀 '+result.kills+' 人　击败 '+result.bosses+' 位高手</p>'+
 '<div class="statline"><p>本局得分<b>'+number(result.score)+'</b></p><p>存活时间<b>'+fmt(result.ticks)+'</b></p></div>'+
 '<p class="hint" id="save">'+(run?'正在复核战绩…':'已记入本机游客纪录。开局前登录可参加江湖榜。')+'</p><div class="buttons">'+button('again','再战一局')+button('back','返回首页','secondary')+'</div>','',false)
 tap('again',start);tap('back',home)
 if(run)upload(run,{id:run.id,ticks:g.t,events:log})
}
async function start(practice=false){
 practice=practice===true
 if(mode!=='home'&&mode!=='end')return
 mode='loading';clearTimeout(toastTimer);el('toast').className=''
 if(!audioCtx&&window.AudioContext)audioCtx=new AudioContext()
 audioCtx?.resume();syncSound()
 try{
  await sessionReady
  const assets=await art
  if(account&&!practice){
   run=await request('runs',{version:VERSION})
   run.submission=crypto.randomUUID()
  }else run=null
  scene=new Scene(canvas,assets)
  const Simulation=practice?Practice:Game
  g=new Simulation(run?.seed??crypto.getRandomValues(new Uint32Array(1))[0],event)
  done=false;log=[];prevX=prevY=0
  text('notice','');text('intro',matchMedia('(pointer:coarse)').matches?'拖动移动 · 自动出招 · 靠近拾丹':'WASD 或方向键移动　·　自动出招　·　靠近拾丹')
  if(practice)text('intro',matchMedia('(pointer:coarse)').matches?'拖动移动 · 右下角试招 · 不计排名':'试招　Q 冲刺　空格跳跃　E 法阵　R 吸血　·　不计排名')
  el('play').classList.toggle('practice',practice)
  show('home',false);show('play',true);tray();hud();resume();scene.draw(g)
 }catch(e){home();if(!hasSession())setAccount(null);toast(e.message)}
}
tap('start',()=>start())
if(location.hash==='#practice')codex(2)
function frame(now){
 if(mode==='play'){
  let elapsed=Math.min(150,Math.max(0,now-last));last=now
  if(scene.stop>0){
   const hold=Math.min(elapsed,scene.stop)
   scene.stop-=hold;elapsed-=hold
   if(scene.stop>0){requestAnimationFrame(frame);return}
  }
  acc+=elapsed
  let stepped=false
  while(acc>=1000/HZ&&mode==='play'){
   acc-=1000/HZ;stepped=true
   const down=(a,b)=>Number(keys.has(a)||keys.has(b))
   const x=dx||100*(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'))
   const y=dy||100*(down('KeyS','ArrowDown')-down('KeyW','ArrowUp'))
   if(!g.practice&&(x!==prevX||y!==prevY||pressed))log.push([g.t,x,y,pressed])
   prevX=x;prevY=y;scene.tick(g);sounds.clear();g.step(x,y,pressed);scene.sync(g);pressed=0
   if(g.over)finish(g.reason)
   else if(g.choice)deal()
   if(scene.stop>0){scene.held=g.t;break}
  }
  if(scene.held!==g.t||stepped)scene.draw(g,mode!=='play'||scene.stop>0?1:Math.min(1,acc*HZ/1000))
  if(stepped)hud()
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.addEventListener('keydown',e=>{
 const key=e.code
 if(key==='Escape'&&$('.close')){dismiss();return}
 if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return
 if(modal&&mode!=='pause'&&mode!=='deal')return
 if(key==='Escape'||key==='KeyP'){
  if(e.repeat)return
  if(mode==='pause')resume();else pause()
 }else if(mode==='deal'&&!e.repeat&&/^Digit[1-6]$/.test(key))choose(+key.slice(-1)-1)
 else if(mode==='play'){
  e.preventDefault();keys.add(key)
  if(!e.repeat&&controls.includes(key))pressed|=1<<controls.indexOf(key)
 }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();syncSound()})
window.addEventListener('resize',()=>{if(g)scene.draw(g)})
canvas.onpointerdown=e=>{
 if(stick||mode!=='play')return
 stick={x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(stick.id)
 Object.assign(el('stick').style,{display:'grid',left:stick.x+'px',top:stick.y+'px'})
 $('#stick span').style.transform=''
}
canvas.onpointermove=e=>{
 if(e.pointerId!==stick?.id)return
 const x=e.clientX-stick.x,y=e.clientY-stick.y,m=Math.hypot(x,y),z=Math.min(1,35/(m||1))
 dx=m>6?Math.round(100*x/m):0;dy=m>6?Math.round(100*y/m):0
 $('#stick span').style.transform='translate('+x*z+'px,'+y*z+'px)'
}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
 if(e.pointerId===stick?.id){stick=null;dx=dy=0;el('stick').style.display='none'}
}
