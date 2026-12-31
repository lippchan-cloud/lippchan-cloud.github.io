import {createServer} from 'node:http'
import {createHash,randomBytes,randomInt,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {promisify} from 'node:util'
import {Worker} from 'node:worker_threads'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {HZ,VERSION,MAX_TICKS} from '../../qianshan/rules.mjs'

const port=Number(process.env.PORT||4207),prod=process.env.PRODUCTION==='1'
const origins=new Set(prod?['https://lippchan-cloud.github.io','https://150.158.83.85']:['http://localhost:'+port,'http://127.0.0.1:'+port])
const prefix='/qianshan/api/v1/', day=86400000
const db=new DatabaseSync(process.env.DB_PATH||':memory:')
db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS players(
  id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE COLLATE NOCASE,salt TEXT NOT NULL,hash BLOB NOT NULL
 );
 CREATE TABLE IF NOT EXISTS sessions(
  hash TEXT PRIMARY KEY,player INTEGER NOT NULL REFERENCES players,expires INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS runs(
  id TEXT PRIMARY KEY,player INTEGER NOT NULL REFERENCES players,seed INTEGER NOT NULL,started INTEGER NOT NULL,
  version INTEGER NOT NULL,result TEXT
 );
 CREATE TABLE IF NOT EXISTS best(
  player INTEGER NOT NULL REFERENCES players,kind TEXT NOT NULL,score INTEGER NOT NULL,ticks INTEGER NOT NULL,
  achieved INTEGER NOT NULL,PRIMARY KEY (player,kind)
 );
 CREATE INDEX IF NOT EXISTS scores ON best(kind,score DESC,achieved,player);
 CREATE INDEX IF NOT EXISTS times ON best(kind,ticks DESC,achieved,player);
 CREATE INDEX IF NOT EXISTS run_date ON runs(started);
 CREATE INDEX IF NOT EXISTS session_date ON sessions(expires);
`)
const query=(sql,...params)=>db.prepare(sql).get(...params)
const exec=(sql,...params)=>db.prepare(sql).run(...params)
const digest=s=>createHash('sha256').update(s).digest('hex')
const stretch=(s,salt)=>promisify(scrypt)(s,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})
const random=()=>randomBytes(32).toString('base64url')
function check(ok,msg='请求参数不正确',code=400){
 if(!ok)throw Object.assign(new Error(msg),{publicCode:code})
}
const rates=new Map(),recent=new Map(),running=new Set()
let workers=0
function throttle(key,max){
 const now=Date.now(),record=rates.get(key)
 if(!record||record.until<now)rates.set(key,{until:now+60000,count:1})
 else check(++record.count<=max,'请求过于频繁，请稍后再试',429)
}
function clean(){
 const now=Date.now()
 for(const map of [rates,recent])for(const [k,v] of map)if(v.until<now)map.delete(k)
 exec('DELETE FROM sessions WHERE expires<?',now)
 exec('DELETE FROM runs WHERE started<?',now-day)
}
clean();setInterval(clean,60000).unref()
function profile(user){
 const row=query('SELECT max(score) score,max(ticks) ticks FROM best WHERE player=?',user.id)
 return {name:user.name,score:row.score||0,ticks:row.ticks||0}
}
function leaders(by,user){
 check(['score','time'].includes(by))
 const key=by==='score'?'score':'ticks'
 const rows=db.prepare('SELECT player,score,ticks FROM best WHERE kind=? ORDER BY '+key+' DESC, achieved, player LIMIT 50').all(by)
 const ids=rows.map(r=>r.player)
 const names=new Map(db.prepare('SELECT id,name FROM players WHERE id IN ('+ids.map(()=>'?').join(',')+')').all(...ids).map(x=>[x.id,x.name]))
 return {rows:rows.map((r,i)=>({rank:i+1,name:names.get(r.player),mine:r.player===user?.id,score:r.score,ticks:r.ticks})),mine:mine(by,user)}
}
function mine(by,user){
 if(!user)return null
 const key=by==='score'?'score':'ticks',r=query('SELECT score,ticks,achieved FROM best WHERE kind=? AND player=?',by,user.id)
 if(!r)return null
 const {rank}=query('SELECT 1+count(*) rank FROM best WHERE kind=? AND ('+key+'>? OR ('+key+'=? AND (achieved,player)<(?,?)))',by,r[key],r[key],r.achieved,user.id)
 return {name:user.name,score:r.score,ticks:r.ticks,rank,mine:true}
}
function verify(seed,ticks,events,version){
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./verify.mjs',import.meta.url),{workerData:{seed,ticks,events,version},resourceLimits:{maxOldGenerationSizeMb:96}})
  const timer=setTimeout(()=>{w.terminate();resolve(null)},12000)
  w.once('message',resolve);w.once('error',reject);w.once('exit',()=>{clearTimeout(timer);resolve(null)})
 })
}
async function settle(user,{id,ticks,events}){
 check(typeof id==='string'&&Number.isInteger(ticks)&&ticks>=1&&ticks<=MAX_TICKS&&Array.isArray(events)&&events.length<=ticks*2+64)
 const run=query('SELECT seed,started,version,result FROM runs WHERE id=? AND player=?',id,user.id)
 check(run&&[1,VERSION].includes(run.version),'对局已失效',10110)
 if(run.result)return JSON.parse(run.result)
 check(Date.now()-run.started+1500>=ticks*1000/HZ,'对局时长校验失败',10111)
 check(!running.has(id)&&workers<2,'战绩核验繁忙，请稍后重试',10112)
 running.add(id);workers++
 let result
 try{result=await verify(run.seed,ticks,events,run.version)}finally{running.delete(id);workers--}
 check(result,'操作记录未通过复核',10113)
 db.exec('BEGIN IMMEDIATE')
 try{
  const now=Date.now()
  for(const [kind,key] of [['score','score'],['time','ticks']]){
   exec('INSERT INTO best VALUES(?,?,?,?,?) ON CONFLICT(player,kind) DO UPDATE SET score=excluded.score,ticks=excluded.ticks,achieved=excluded.achieved WHERE excluded.'+key+'>best.'+key,user.id,kind,result.score,ticks,now)
  }
  const data={result,user:profile(user),scoreRank:mine('score',user).rank,timeRank:mine('time',user).rank}
  exec('UPDATE runs SET result=? WHERE id=?',JSON.stringify(data),id)
  db.exec('COMMIT');return data
 }catch(e){db.exec('ROLLBACK');throw e}
}
async function dispatch(action,req,ip,session,user){
 if(action==='register'||action==='login'){
  throttle('auth'+ip,12)
  const {name,password}=req
  check(typeof name==='string'&&/^[\p{Script=Han}a-zA-Z0-9_]{2,16}$/u.test(name),'侠名须为 2 至 16 位汉字、字母、数字或下划线',10001)
  check(typeof password==='string'&&password.length>=8&&password.length<=72,'密码长度须为 8 至 72 位',10002)
  const row=query('SELECT id,name,salt,hash FROM players WHERE name=?',name)
  const salt=row?.salt||random(),hash=await stretch(password,salt)
  let player=row
  if(action==='register'){
   const insert=exec('INSERT OR IGNORE INTO players(name,salt,hash) VALUES(?,?,?)',name,salt,hash)
   check(insert.changes===1,'侠名已有人使用',10003)
   player={id:insert.lastInsertRowid,name}
  }else check(row&&timingSafeEqual(hash,row.hash),'侠名或密码错误',10004)
  const token=random()
  exec('INSERT INTO sessions VALUES(?,?,?)',digest(token),player.id,Date.now()+day*7)
  return {...profile(player),token}
 }
 if(action==='leaders')return leaders(req.by,user)
 check(user,'请重新登录',401)
 if(action==='me')return profile(user)
 if(action==='logout'){exec('DELETE FROM sessions WHERE hash=?',session);return {}}
 if(action==='runs'){
  check(req.version===VERSION,'版本已更新，请刷新游戏',10101)
  throttle('start'+user.id,20)
  const id=randomUUID(),seed=randomInt(2**32)
  exec('INSERT INTO runs VALUES(?,?,?,?,?,NULL)',id,user.id,seed,Date.now(),VERSION)
  return {id,seed}
 }
 if(action==='settle'){throttle('end'+user.id,16);return settle(user,req)}
 check(false,'不存在的接口',404)
}
async function api(req,action,ip,trace){
 const limit=action==='settle'?3000000:4096
 check(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json'))
 check(Number(req.headers['content-length']||0)<=limit,'请求过大',413)
 const chunks=[];let size=0
 for await(const chunk of req){size+=chunk.length;check(size<=limit,'请求过大',413);chunks.push(chunk)}
 const raw=Buffer.concat(chunks).toString()
 let body
 try{body=JSON.parse(raw)}catch{check(false)}
 const {requestId,timestamp,request}=body||{}
 check(typeof requestId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId)&&Number.isSafeInteger(timestamp)&&request&&typeof request==='object'&&!Array.isArray(request))
 trace.id=requestId
 check(Math.abs(Date.now()-timestamp)<300000,'请校准设备时间后重试')
 console.info(trace.id,req.method,prefix+action,'received',size)
 const session=digest(req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1]||'')
 const owner=query('SELECT player FROM sessions WHERE hash=? AND expires>?',session,Date.now())
 const user=owner&&query('SELECT name,id FROM players WHERE id=?',owner.player)
 const key=session+':'+action+':'+requestId,previous=recent.get(key)
 if(previous){check(previous.fingerprint===digest(JSON.stringify(request)));return previous.response}
 const response=dispatch(action,request,ip,session,user)
 if(!['me','leaders'].includes(action)){
  recent.set(key,{until:Date.now()+300000,fingerprint:digest(JSON.stringify(request)),response})
  response.catch(()=>recent.delete(key))
 }
 return response
}
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.json':'application/json'}
createServer(async(req,res)=>{
 const start=Date.now(),trace={id:randomUUID()},ip=prod?req.headers['x-real-ip']:req.socket.remoteAddress
 const path=req.url.split('?')[0],action=path.slice(prefix.length)
 let code=200,msg='成功',data=null
 try{
  const origin=req.headers.origin
  if(origin){
   check(origins.has(origin),'请求来源不受支持',403)
   res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')
   res.setHeader('Access-Control-Allow-Headers','content-type,authorization');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  }
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
  if(!prod&&req.method==='GET'&&/^\/qianshan\/(?:assets\/)?[\w.\-]*$/.test(path)){
   const file=path.slice(10)||'index.html'
   check(Object.hasOwn(types,extname(file))&&!file.includes('..'),'文件不存在',404)
   const bytes=await readFile(new URL('../../qianshan/'+file,import.meta.url)).catch(()=>null)
   check(bytes,'文件不存在',404);res.writeHead(200,{'Content-Type':types[extname(file)]});res.end(bytes);return
  }
  check(path.startsWith(prefix)&&/^(login|register|logout|runs|me|leaders|settle)$/.test(action),'接口不存在',404)
  throttle(ip,150);data=await api(req,action,ip,trace)
 }catch(e){
  code=e.publicCode||500;msg=e.publicCode?e.message:'驿站繁忙，请稍后再试'
  if(!e.publicCode)console.error(trace.id,e.name)
 }
 res.writeHead(code>999?200:code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Request-ID':trace.id})
 res.end(JSON.stringify({code,msg,data}))
 console.info(trace.id,req.method,/^[a-z]+$/.test(action)?prefix+action:'unknown',Date.now()-start+'ms',code)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/qianshan/'))
