import {useEffect,useState} from 'react'
import {Download,CheckCircle2,RefreshCw} from 'lucide-react'
const publicApp=location.protocol==='https:'&&!['localhost','127.0.0.1','[::1]'].includes(location.hostname)
export const appAddress=new URL('./',location.href).href

type Prompt=Event&{prompt:()=>Promise<unknown>,userChoice:Promise<{outcome:string}>}
let install:Prompt|undefined
let installed=matchMedia('(display-mode: standalone)').matches||!!(navigator as any).standalone
let ready=false
let update:ServiceWorker|undefined
const announce=()=>window.dispatchEvent(new Event('fitbuddy-status'))
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 install=event as Prompt
 announce()
})
window.addEventListener('appinstalled',()=>{installed=true;install=undefined;announce()})
if(!window.FitBuddyPhone&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  function check(){
   update=reg.waiting||undefined
   announce()
  }
  check()
  reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',check))
  navigator.serviceWorker.ready.then(()=>{ready=true;announce()})
 }).catch(()=>{ready=false;announce()})
}
export default function Installation(){
 if(window.FitBuddyPhone)return <p>Android preview · App files are available offline. Use your existing cloud account to restore synced records.</p>
 const [,refresh]=useState(0)
 const [message,say]=useState('')
 useEffect(()=>{
  const notify=()=>refresh(n=>n+1)
  window.addEventListener('fitbuddy-status',notify)
  return ()=>window.removeEventListener('fitbuddy-status',notify)
 },[])
 async function promptUser(){
  const event=install
  if(!event)return
  install=undefined
  try{
   await event.prompt()
   if((await event.userChoice).outcome==='dismissed')say('Installation dismissed. You can try again from the browser menu.')
  }catch{say('Use the installation option in your browser menu.')}
 }
 return <details className="installation"><summary><Download size={17}/>Install & offline access</summary>
 <strong><CheckCircle2 size={15}/>{ready?'Offline files ready':'Offline files not confirmed'}</strong>
 {installed?<p>FitBuddy is installed on this device.</p>:install?<button type="button" onClick={promptUser}>Install FitBuddy</button>:<p>In Chrome or Edge, look for Install in the address bar or browser menu. On iPhone, use Safari’s Share menu and choose Add to Home Screen.</p>}
 {publicApp?<><p>Open this address on your phone to install FitBuddy. Friends create their own accounts. Only the link is shared.</p>
 <button type="button" onClick={async()=>{
  try{
   if(navigator.share)await navigator.share({title:'FitBuddy',url:appAddress})
   else {await navigator.clipboard.writeText(appAddress);say('FitBuddy link copied.')}
  }catch(e){if((e as Error).name!=='AbortError')say('Copy this address manually — '+appAddress)}
 }}>Share FitBuddy</button></>:<p>The Windows launcher serves only this computer. Use the public HTTPS address to share FitBuddy.</p>}
 {update&&<button type="button" onClick={()=>{
 if(!confirm('Reload FitBuddy to apply the update? Unsaved edits will close.'))return
 navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
 update?.postMessage('activate')
 }}><RefreshCw size={16}/>Apply update</button>}
 {message&&<p role="status">{message}</p>}</details>
}

