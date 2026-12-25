import {validate,type Book} from './data'
import {key,seal,unseal,authenticate,cached,type Session} from './accounts'
type Config={url:string,publishableKey:string}
type Token={access_token:string,refresh_token:string,expires_in:number,user:{id:string,email:string}}
type Remote={version:string,payload:string}
export class NeedsPhrase extends Error {}
export async function cloudAccess(mode:'create'|'login'|'recover'|'reset',email:string,password:string,phrase='',otp=''):Promise<Session|null>{
 const exists=mode==='login'&&await cached(email)
 const offline=async()=>{
  if(!exists)throw Error('Connect to the internet for your first cloud sign-in.')
  const s=await authenticate('login',email,password,'',false,true)
  s.reconnect=async()=>{
   const cfg=await configuration()
   if(!cfg)throw Error('Cloud sync unavailable.')
   return connect(cfg,s,password,s.phrase!,false)
  }
  return s
 }
 if(!navigator.onLine)return offline()
 const c=await configuration()
 if(!c)throw Error('Cloud sync unavailable.')
 const auth='/auth/v1/'
 if(mode==='recover'){
  await request(c,auth+'recover',{email})
  return null
 }
 if(mode==='reset'){
  const recovery=await request(c,auth+'verify',{email,token:otp.trim(),type:'recovery'})
  if(!recovery.access_token||recovery.user?.email?.toLowerCase()!==email)throw Error('Check your email code.')
  try{await request(c,auth+'user',{password},recovery.access_token,'PUT')}
  finally{await request(c,auth+'logout?scope=local',{},recovery.access_token).catch(()=>{})}
  return null
 }
 if(mode==='create'){
  const result=await request(c,auth+'signup',{email,password})
  if(result.access_token)await request(c,auth+'logout?scope=local',{},result.access_token).catch(()=>{})
  return null
 }
 let token:Token
 try{token=await request(c,auth+'token?grant_type=password',{email,password})}
 catch(err){
  if(exists&&(err instanceof TypeError||err instanceof DOMException))return offline()
  throw err
 }
 const owner=token.user.id,id=c.url+'/'+owner
 try{
  if(!/^[a-f0-9-]{36}$/.test(owner)||token.user.email.toLowerCase()!==email)throw Error('Account mismatch.')
  let s:Session
  if(exists){
   try{s=await authenticate('login',email,password,'',false,true)}
   catch{
    if(!phrase)throw new NeedsPhrase('Enter your previous password or original sync passphrase to unlock saved records.')
    s=await authenticate('reset',email,password,phrase,false,true)
   }
   const snap=s.snapshot!()
   if(snap.base&&snap.base.id!==id)throw Error('Account mismatch. Device records preserved.')
  }else{
   const [remote]:Remote[]=await request(c,'/rest/v1/fitbuddy_journals?owner=eq.'+owner+'&select=version,payload',undefined,token.access_token)
   const supplied=!!phrase
   phrase=phrase||password
   if(phrase.length<12)throw Error('Use at least 12 characters.')
   let seed
   if(remote){
    try{
     const bytes=decode(remote.payload)
     const cipher=await key(phrase,new TextEncoder().encode(id))
     const raw=await unseal(cipher,id+remote.version,{iv:bytes.slice(0,12),data:bytes.slice(12).buffer})
     seed={base:{id,version:remote.version},book:validate(JSON.parse(new TextDecoder().decode(raw)))}
    }catch{if(!supplied)throw new NeedsPhrase('This journal uses an earlier password or sync passphrase. Enter it once to restore your records.');throw Error('Could not restore your journal. Check the sync passphrase. No records were changed.')}
   }
   s=await authenticate('create',email,password,phrase,false,true,seed)
  }
  const client=await connect(c,s,password,s.phrase!,false,token)
  s.client=client
  s.refresh=token.refresh_token
  return s
 }catch(err){
  await request(c,auth+'logout?scope=local',{},token.access_token).catch(()=>{})
  throw err
 }
}
export async function configuration():Promise<Config|null>{
 const config=await (await fetch('./cloud.json')).json()
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!/^sb_publishable_[\w-]+$/.test(config.publishableKey))return null
 return config
}
const encode=(bytes:Uint8Array)=>{
 let value=''
 for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(value)
}
const decode=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
async function request(c:Config,path:string,body?:unknown,token?:string,method=body?'POST':'GET'){
 const res=await fetch(c.url+path,{method,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
 headers:{apikey:c.publishableKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),
 ...(path.startsWith('/rest')&&body?{Prefer:'return=representation'}:{})},
 body:body?JSON.stringify(body):undefined})
 if(!res.ok){
  const error=await res.json().catch(()=>({}))
  if(error.code==='invalid_credentials')throw Error('Check your cloud email and password. If you previously created only a local profile, choose This device.')
  if(error.code==='otp_expired')throw Error('The email code is incorrect or expired. Request another code.')
  if(error.code==='weak_password'||error.code==='same_password')throw Error('Choose a stronger password different from the previous one.')
  if(error.code==='email_address_not_authorized')throw Error('Email delivery is restricted. The app owner must configure an email provider.')
  if(error.code==='email_not_confirmed')throw Error('Confirm your email before connecting.')
  if(res.status>=500&&/recover|resend/.test(path))throw Error('Email delivery failed. Try again in a minute.')
  if(res.status>=500&&path.startsWith('/auth/v1/signup'))throw Error('Cloud signup failed on the server. Email delivery was not confirmed. Try again later.')
  if(res.status===429)throw Error('Too many attempts. Try again later.')
  throw Error(res.status===409?'Another device saved first. Sync again.':res.status===401?'Session expired. Reconnect to sync.':path.startsWith('/auth')?'Check your credentials, email confirmation or request limit.':'Cloud request failed. Check database setup and access policies.')
 }
 const text=await res.text()
 return text?JSON.parse(text):null
}
export async function connect(config:Config,session:Session,password:string,phrase:string,signup:boolean,authorization?:Token){
 const auth='/auth/v1/'
 const credentials={email:session.email,password}
 if(signup){
  const redirect=location.protocol==='https:'?'?redirect_to='+encodeURIComponent(new URL('./',location.href).href):''
  const result=await request(config,auth+'signup'+redirect,credentials)
  if(result.access_token)await request(config,auth+'logout?scope=local',{},result.access_token)
  return null
 }
 let token:Token=authorization??await request(config,auth+'token?grant_type=password',credentials)
 const owner=token.user.id
 if(!/^[a-f0-9-]{36}$/.test(owner)||token.user.email.toLowerCase()!==session.email)throw Error('Account mismatch.')
 const id=config.url+'/'+owner
 const cipher=await key(phrase,new TextEncoder().encode(id))
 let expires=Date.now()+token.expires_in*1000,closed=false
 const path='/rest/v1/fitbuddy_journals'
 const filter='?owner=eq.'+owner
 async function api(suffix:string,body?:unknown,method?:string){
  if(closed)throw Error('Disconnected')
  if(Date.now()>expires-60000){
   token=await request(config,auth+'token?grant_type=refresh_token',{refresh_token:token.refresh_token})
   if(token.user.id!==owner||closed)throw Error('Reconnect to sync.')
   if(session.cloud)await session.rotate?.(token.refresh_token)
   expires=Date.now()+token.expires_in*1000
  }
  return request(config,path+suffix,body,token.access_token,method)
 }
 return {
  close(){closed=true;request(config,auth+'logout?scope=local',{},token.access_token).catch(()=>{})},
  async sync(choice?:'local'|'cloud',expected?:string){
   const snap=session.snapshot!()
   if(snap.base&&snap.base.id!==id)throw Error('This profile is linked to another cloud account.')
   const [remote]:Remote[]=await api(filter+'&select=version,payload')
   const version=remote?.version||''
   if(closed||session.snapshot!().revision!==snap.revision)throw Error('Local changes pending. Sync again.')
   if(choice&&version!==expected)throw Error('Cloud changed. Sync again before choosing.')
   if(!remote&&snap.base)throw Error('Cloud record missing. Local data preserved.')
   if(remote){
    let incoming:Book
    try{
     const bytes=decode(remote.payload)
     const raw=await unseal(cipher,id+version,{iv:bytes.slice(0,12),data:bytes.slice(12).buffer})
     incoming=validate(JSON.parse(new TextDecoder().decode(raw)))
    }catch{throw Error('Cannot unlock cloud records. Check your sync passphrase.')}
    if(version===snap.base?.version&&!snap.dirty)return {}
    if(version!==snap.base?.version&&!choice)return {version,conflict:snap.dirty||!snap.base}
    if(choice==='cloud'){
     if(closed)throw Error('Disconnected')
     await session.accept!(snap.revision,{id,version},incoming)
     return {incoming}
    }
   }
   if(!snap.book.name)return {}
   const next=crypto.randomUUID()
   const box=await seal(cipher,id+next,new TextEncoder().encode(JSON.stringify(validate(snap.book))).buffer)
   const bytes=new Uint8Array(12+box.data.byteLength)
   bytes.set(box.iv);bytes.set(new Uint8Array(box.data),12)
   const data={version:next,payload:encode(bytes)}
   const rows=remote?await api(filter+'&version=eq.'+version,data,'PATCH'):await api('',{...data,owner})
   if(rows?.[0]?.version!==next)throw Error('Cloud changed. Sync again.')
   if(!closed)await session.accept!(snap.revision,{id,version:next})
   return {}
  }
 }
}


export async function resend(email:string){
 const c=await configuration()
 if(!c)throw Error('Email service unavailable.')
 await request(c,'/auth/v1/resend',{type:'signup',email})
}
export async function resume(s:Session){
 const c=await configuration()
 if(!c||!s.refresh)throw Error('Sign in to resume sync.')
 const token:Token=await request(c,'/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh})
 if(token.user.email.toLowerCase()!==s.email||s.snapshot!().base&&s.snapshot!().base!.id!==c.url+'/'+token.user.id)throw Error('Account mismatch.')
 s.refresh=token.refresh_token
 await s.rotate?.(s.refresh)
 return connect(c,s,'',s.phrase!,false,token)
}
