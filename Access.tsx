import {useEffect,useState} from 'react'
import {restore,forget,authenticate,guest,endGuest,legacyAvailable,recoveryCode,type Session} from './accounts'
import './access.css'
import {phone} from './phone'
import {cloudAccess,NeedsPhrase,resend,resume} from './cloudApi'
const callback=new URLSearchParams(location.hash.slice(1))
const returned=callback.has('access_token')||callback.has('error')
const callbackFailed=callback.has('error')
if(returned){
 history.replaceState(null,'',location.pathname)
 for(const key of [...callback.keys()])callback.delete(key)
}

export default function Access({children}:{children:(session:Session,exit:()=>void)=>React.ReactNode}){
 const [session,set]=useState(()=>{try{return guest()}catch{return null}})
 const [loading,loadingSet]=useState(true)
 const [remember,rememberSet]=useState(true)
 const [more,expand]=useState(false)
 useEffect(()=>{
  if(session){loadingSet(false);return}
  restore().then(s=>{
   if(s?.cloud&&s.refresh)s.reconnect=()=>resume(s)
   set(s)
  }).catch(()=>warn('Please sign in again. Your saved records are still here.')).finally(()=>loadingSet(false))
 },[])
 const [mode,change]=useState<'login'|'create'|'reset'|'recover'>('login')
 const [cloud,online]=useState(true),[email,address]=useState('')
 const [info,note]=useState(returned?(callbackFailed?'Email link expired. Try again.':'Email verification returned. Sign in to continue.'):'')
 const [prompt,ask]=useState('')
 const [busy,lock]=useState(false),[error,warn]=useState(''),[legacy,offer]=useState(false)
 const [code,show]=useState('')
 const creating=mode==='create',reset=mode==='reset'
 const title=creating?'Create account':reset?'Reset password':mode==='recover'?'Send reset code':prompt?'Unlock journal':'Sign in'
 useEffect(()=>{
  if(!session)legacyAvailable().then(offer).catch(()=>warn('Enable browser storage to use accounts.'))
  if(!session?.email)return
  const channel=new BroadcastChannel('fitbuddy-lock')
  channel.onmessage=()=>set(null)
  return ()=>channel.close()
 },[session])
 function broadcast(){
  const channel=new BroadcastChannel('fitbuddy-lock')
  channel.postMessage('lock')
  channel.close()
 }
 function switchTo(next:typeof mode){
  warn('');note('');ask('');change(next);show(next==='create'?recoveryCode():'')
 }
 if(loading)return <main className="access">Opening FitBuddy…</main>
 if(session)return children(session,async()=>{
  if(session.email){
   try{await forget()}catch{alert('Unable to sign out. Please retry.');return}
  }
  if(!session.email){
   if(!confirm('End guest session and remove this tab’s guest records?'))return
   endGuest()
  }else {phone?.logout();broadcast()}
  address('');set(null);switchTo('login');online(true);expand(false)
 })
 return <main className="access">
 <strong><img src="./mark.svg" width="38" alt=""/>FitBuddy</strong>
 <form key={mode+String(cloud)} onSubmit={async e=>{
  e.preventDefault()
  if(busy)return
  const data=new FormData(e.currentTarget)
  const password=String(data.get('password'))
  if((creating||reset)&&password!==data.get('confirm'))return warn('Passwords do not match.')
  if(data.has('migrate')&&!confirm('Move the existing unprotected records into this account? Close other FitBuddy tabs first.'))return
  lock(true);warn('')
  try{
   const account=email.trim().toLowerCase()
   const result=cloud?await cloudAccess(mode,account,password,String(data.get('phrase')||''),String(data.get('code')||'')):await authenticate(mode==='recover'?'reset':mode,account,password,creating?code:String(data.get('code')),data.has('migrate'))
   if(!result){
    switchTo(mode==='recover'?'reset':'login')
    note(creating?'Check your email for a confirmation link, then sign in here. Already verified? Sign in now.':reset?'Password changed. Sign in with your new password.':'If your account exists, enter the code sent to your email.')
    return
   }
   if(remember)await result.keep?.(result.refresh)
   else await forget()
   broadcast();switchTo('login');address('');set(result)
  }catch(err){
   if(err instanceof NeedsPhrase){ask(err.message);warn('');note('')}
   else warn(err instanceof TypeError||err instanceof DOMException?'Could not reach FitBuddy. Check your connection and try again.':err instanceof Error?err.message:'Could not open local storage.')
  }
  finally{lock(false)}
 }}>
 <h1>{title}</h1>
 {(!cloud||prompt||mode!=='login')&&<p>{prompt||(!cloud?'Offline profile on this device only.':creating?'Verify your email once, then sign in on any device.':'We’ll send a code to your email. Restoring older encrypted records may require your previous password.')}</p>}
 {info&&<p className="recovery" role="status">{info}</p>}
 <fieldset disabled={busy}>
 <label hidden={!!prompt}>Email<input type="email" name="email" autoComplete="username" value={email} onChange={e=>address(e.target.value)} required/></label>
 {reset&&<label>{cloud?'Email code':'Recovery code'}<input name="code" autoComplete="one-time-code" required/></label>}
 {mode!=='recover'&&<label hidden={!!prompt}>{reset?'New password':'Password'}<input type="password" name="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={12} required placeholder="At least 12 characters"/></label>}
 {prompt&&<label>Sync passphrase<input autoFocus name="phrase" type="password" minLength={12} autoComplete="off" required/></label>}
 {(creating||reset)&&<label>Confirm password<input type="password" name="confirm" autoComplete="new-password" required/></label>}
 {creating&&!cloud&&<>
 <div className="recovery">Save this recovery code privately. It can reset your password on this browser. Clearing browser data also removes your account.<code>{code}</code>
 <label><input type="checkbox" required/> I saved my recovery code</label></div>
 {legacy&&<label><input type="checkbox" name="migrate"/> Move my existing pre-account records into this account</label>}
 </>}
 {error&&<p role="alert">{error}</p>}
 {(mode==='login'||!cloud)&&!prompt&&<label className="remember"><input type="checkbox" checked={remember} onChange={e=>rememberSet(e.target.checked)}/> Stay signed in</label>}
 <button className="unlock">{busy?'Please wait…':title}</button>
 {mode==='login'&&!prompt?<>
 <button type="button" onClick={()=>switchTo('create')}>Create account</button>
 <button type="button" className="subtle" onClick={()=>switchTo(cloud?'recover':'reset')}>Forgot password?</button>
 {cloud&&<button className="subtle" type="button" onClick={()=>expand(!more)} aria-expanded={more}>More options</button>}
 {cloud&&more&&<>
 <button type="button" onClick={async()=>{
  if(!email.trim())return warn('Enter your email first.')
  lock(true);warn('');note('')
  try{await resend(email.trim().toLowerCase());note('Check your inbox and spam folder for the confirmation link.')}
  catch(e){warn(e instanceof Error?e.message:'Could not resend email.')}finally{lock(false)}
 }}>Resend confirmation email</button>
 <button type="button" onClick={()=>{online(false);switchTo('login')}}>Offline profile</button></>}
 {!cloud&&<button type="button" onClick={()=>{online(true);expand(false);switchTo('login')}}>Back to sign in</button>}
 <button type="button" onClick={()=>{try{phone?.logout();set(guest(true))}catch{warn('Enable browser storage for guest mode.')}}}>Continue as guest</button>
 <small>Guest records are temporary and unencrypted.</small>
 </>:<button type="button" onClick={()=>switchTo('login')}>Back to sign in</button>}
 </fieldset></form></main>
}

