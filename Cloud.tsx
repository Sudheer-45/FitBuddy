import {useEffect,useRef,useState} from 'react'
import {configuration,connect} from './cloudApi'
import type {Session} from './accounts'
import type {Book} from './data'

export function useCloud(session:Session,book:Book,apply:(b:Book)=>void){
 const [config,configure]=useState<Awaited<ReturnType<typeof configuration>>>()
 const [client,setClient]=useState<Awaited<ReturnType<typeof connect>>>(session.client??null)
 useEffect(()=>{
  if(!session.reconnect)return
  let disposed=false,trying=false
  const retry=async()=>{
   if(trying||!session.reconnect||!navigator.onLine)return
   trying=true
   try{
    const result=await session.reconnect()
    if(disposed)result?.close()
    else {session.reconnect=undefined;setClient(result??null)}
   }catch{say('Reconnect failed. Sign in again. Local records kept.')}
   finally{trying=false}
  }
  window.addEventListener('online',retry)
  if(navigator.onLine)void retry()
  return ()=>{disposed=true;window.removeEventListener('online',retry)}
 },[session])
 const [message,say]=useState(''),[working,setWorking]=useState(false)
 const [pending,review]=useState<{version:string,revision:number}>()
 const password=useRef<HTMLInputElement>(null),phrase=useRef<HTMLInputElement>(null)
 const active=useRef(true),running=useRef(false)
 useEffect(()=>{
  active.current=true
  if(session.email)configuration().then(configure).catch(()=>configure(null))
  return ()=>{active.current=false}
 },[session])
 async function run(task:()=>Promise<void>){
  if(running.current)return
  running.current=true;setWorking(true)
  try{await task()}catch(err){say((err instanceof Error?err.message:'Sync unavailable.')+' Local records kept.')}
  finally{running.current=false;setWorking(false)}
 }
 function login(signup:boolean){
  const pw=password.current!.value,secret=phrase.current!.value
  if(pw.length<12||(!signup&&(secret.length<12||pw===secret)))return say('Use 12 or more characters and a separate sync passphrase.')
  run(async()=>{
   const result=await connect(config!,session,pw,secret,signup)
   if(!active.current){result?.close();return}
   if(password.current)password.current.value=''
   if(phrase.current)phrase.current.value=''
   if(result){say('Connected');setClient(result)}
   else say('Check your email for confirmation, then connect.')
  })
 }
 function sync(choice?:'local'|'cloud'){
  if(!client||running.current)return
  if(!navigator.onLine){say('Offline. Changes will sync when connected.');return}
  if(choice){
   if(session.snapshot!().revision!==pending?.revision){review(undefined);say('Local records changed. Sync again.');return}
   if(!confirm(choice==='local'?'Replace the entire cloud journal with this device’s records?':'Replace this device’s entire journal with the cloud copy?'))return
  }
  const revision=session.snapshot!().revision
  run(async()=>{
   let result=await client.sync(choice,pending?.version)
   if(session.cloud&&!choice&&result.version&&!result.conflict&&active.current&&session.snapshot!().revision===revision)
    result=await client.sync('cloud',result.version)
   if(!active.current)return
   if(result.version){
    review({version:result.version,revision})
    say(result.conflict?'Different journals found. Export a backup before choosing which copy to keep.':'New cloud records available. Review before replacing this device’s records.')
   }else{
    review(undefined)
    if(result.incoming)apply(result.incoming)
    say('Synced at '+new Date().toLocaleTimeString())
   }
  })
 }
 useEffect(()=>{
  if(!client||!book.name)return
  const start=()=>sync()
  const timer=setTimeout(start,700)
  const interval=setInterval(()=>{if(!document.hidden)start()},120000)
  window.addEventListener('online',start)
  return ()=>{clearTimeout(timer);clearInterval(interval);window.removeEventListener('online',start)}
 },[client,book])
 useEffect(()=>()=>client?.close(),[client])
 if(!session.email)return {panel:null,notice:''}
 const notice=!client?(session.cloud?'Sync paused':''):pending?'Cloud records need review':message.endsWith('Local records kept.')?'Sync needs attention':''
 const panel=<details className="installation cloud"><summary>Cloud sync · {client?'Connected':config?'Optional':'Local only'}</summary>
 {!config?<p>Cloud service is not configured. Your records stay on this device.</p>:<>
 {!client&&session.cloud?<p>{session.reconnect?'Offline changes are saved here. Sync resumes when you reconnect.':'Sign out and sign in to resume cloud sync.'}</p>:!client?<div onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}>
 <p>Use {session.email} on each device. Create a cloud account once, then connect each session. Connecting uploads your encrypted journal if the cloud account is empty.</p>
 <label>Cloud password<input ref={password} type="password" autoComplete="off"/></label>
 <label>Sync passphrase<input ref={phrase} type="password" autoComplete="off"/></label>
 <p>Use a separate passphrase of at least 12 characters. Save it privately. You need it on every device to unlock your cloud records.</p>
 <section><button type="button" disabled={working} onClick={()=>login(true)}>Create cloud account</button>
 <button type="button" disabled={working} onClick={()=>login(false)}>Connect & sync</button></section></div>:<>
 <section><button type="button" disabled={working} onClick={()=>sync()}>Sync now</button>
 <button type="button" disabled={working} onClick={()=>{setClient(null);review(undefined);say('Disconnected')}}>Disconnect</button></section>
 {pending&&<section><button type="button" disabled={working} onClick={()=>sync('cloud')}>Use cloud copy</button>
 <button type="button" disabled={working} onClick={()=>sync('local')}>Keep this device</button></section>}</>}
 <p role="status">{working?'Working…':message}</p></>}
 </details>
 return {panel,notice}
}

