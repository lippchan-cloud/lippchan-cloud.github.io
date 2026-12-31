const root=location.hostname==='lippchan-cloud.github.io'?'https://150.158.83.85/qianshan/':'./'
const key='qianshan.session'
let token=sessionStorage.getItem(key)||''
export async function request(name,request={},requestId=crypto.randomUUID()){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),name==='settle'?18000:7500)
 try{
  const res=await fetch(new URL(root+'api/v1/'+name,location.href),{
   method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
   body:JSON.stringify({requestId,timestamp:Date.now(),request}),signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
  })
  if(res.status===401){token='';sessionStorage.removeItem(key)}
  if(!res.headers.get('content-type')?.includes('application/json'))throw new Error('江湖驿站暂时无法连接')
  const {code,msg,data}=await res.json()
  if(code!==200)throw new Error(msg)
  if(data.token){token=data.token;sessionStorage.setItem(key,token);delete data.token}
  if(name==='logout'){token='';sessionStorage.removeItem(key)}
  return data
 }catch(e){
  if(e.name==='AbortError'||e.name==='TypeError')throw new Error('连接超时，请检查网络后重试')
  throw e
 }finally{clearTimeout(timeout)}
}
export const hasSession=()=>!!token
