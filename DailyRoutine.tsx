import {downloadFile} from './phone'
import {useEffect,useRef,useState} from 'react'
import {Footprints,AlarmClock,ListChecks} from 'lucide-react'
import type {Book} from './data'
import {defaults,detector,calendar,nextWake,type Item,type Routine} from './routine'
import './routine.css'
import {phone} from './phone'

const formatted=(at:number)=>new Date(at).toLocaleString('en-IN',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const local=(at:number)=>new Date(at-new Date(at).getTimezoneOffset()*60000).toISOString().slice(0,16)
function exportEvent(item:Item){
 const a=document.createElement('a')
 a.download='FitBuddy-reminder.ics'
 a.href=URL.createObjectURL(new Blob([calendar(item)],{type:'text/calendar;charset=utf-8'}))
 downloadFile(a)
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export function useRoutine(book:Book,day:string,today:string,busy:boolean,save:(next:Book)=>Promise<boolean|undefined>,deviceId?:string){
 const native=deviceId?phone:undefined
 const r=book.routine??defaults
 const update=(patch:Partial<Routine>)=>save({...book,routine:{...r,...patch}})
 const items=[...r.items].sort((a,b)=>Number(a.done)-Number(b.done)||(a.at||Infinity)-(b.at||Infinity))
 const [now,tick]=useState(Date.now),[sound,audible]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 const [tab,choose]=useState('Steps'),[expanded,expand]=useState(false)
 const [edit,setEdit]=useState<Item>(),[error,warn]=useState('')
 const [walking,track]=useState(false),[count,setCount]=useState(0),[walkDay,startDay]=useState('')
 const [hint,tell]=useState('')
 useEffect(()=>{
  if(!native||!deviceId)return
  native.bind(deviceId)
  const poll=()=>{
   const [running,date,total]=native.status().split('|')
   track(running==='1');startDay(date||'');setCount(Number(total)||0)
  }
  poll()
  const interval=setInterval(poll,1000)
  return ()=>clearInterval(interval)
 },[native,deviceId])
 useEffect(()=>{
  if(native)native.tasks(JSON.stringify(r.items.filter(i=>!i.alarm&&!i.done&&i.at>Date.now()).map(i=>i.at)))
 },[native,r.items])
 const due=items.find(i=>!i.done&&i.at&&i.at<=now)
 const revise=(item:Item)=>update({items:r.items.map(i=>i.id===item.id?item:i)})
 function tone(){
  const ctx=audio.current
  if(!ctx||ctx.state!=='running')return
  const oscillator=ctx.createOscillator(),gain=ctx.createGain()
  oscillator.frequency.value=740
  gain.gain.setValueAtTime(.18,ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.55)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start();oscillator.stop(ctx.currentTime+.6)
 }
 async function enable(){
  try{
   const ctx=audio.current??=new AudioContext()
   await ctx.resume();audible(ctx.state==='running');tone()
  }catch{warn('Audio unavailable. Visual reminders are still on.')}
 }
 useEffect(()=>()=>{audio.current?.close()},[])
 useEffect(()=>{
  if(!r.items.some(i=>!i.done&&i.at))return
  const check=()=>tick(Date.now())
  check()
  const id=setInterval(check,1000)
  document.addEventListener('visibilitychange',check)
  return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',check)}
 },[r.items])
 useEffect(()=>{
  if(!due)return
  if('Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker)
   navigator.serviceWorker.ready.then(reg=>reg.showNotification('FitBuddy',{body:due.alarm?'Wake-up alarm':'A task is due',tag:'fitbuddy-alert'})).catch(()=>{})
  if(!sound)return
  tone()
  if(due.alarm){
   const timer=setInterval(tone,1100)
   return ()=>clearInterval(timer)
  }
 },[due?.id,due?.at,sound])
 useEffect(()=>{
  if(!walking||native)return
  const step=detector()
  let received=false
  function sample(e:DeviceMotionEvent){
   const a=e.accelerationIncludingGravity
   if(!a||a.x==null||a.y==null||a.z==null)return
   received=true
   if(step(Math.hypot(a.x,a.y,a.z),e.timeStamp))setCount(n=>n+1)
  }
  const stop=()=>{if(document.hidden){track(false);tell('Walk paused. Save the steps counted so far.')}}
  const timer=setTimeout(()=>{if(!received){track(false);tell('No motion signal. Enter steps manually or try a supported phone.')}},6000)
  window.addEventListener('devicemotion',sample)
  document.addEventListener('visibilitychange',stop)
  return ()=>{clearTimeout(timer);window.removeEventListener('devicemotion',sample);document.removeEventListener('visibilitychange',stop)}
 },[walking])
 useEffect(()=>{if(walking&&today!==walkDay)track(false)},[today,walkDay,walking])
 async function start(){
  if(native){native.walk();return}
  try{
   const sensor=(window as any).DeviceMotionEvent
   if(!sensor||sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error()
   startDay(today);track(true);tell('Keep FitBuddy visible and carry your phone as you walk.')
  }catch{tell('Motion unavailable. Allow motion access or enter your total below.')}
 }
 const alarm=tab==='Wake up'
 const steps=r.steps[day]??0
 const panel=<div className="routine">
 <button className="routineHead" aria-expanded={expanded} onClick={()=>expand(!expanded)}><Footprints size={19}/>{steps.toLocaleString()} steps <span>{walking?'Walking +'+count:count?'Save walk':'Alarms & tasks'} {expanded?'−':'+'}</span></button>
 {expanded&&<>
 <div className="rTabs">{['Steps','Wake up','To-do'].map((t,i)=>{
  const Icon=[Footprints,AlarmClock,ListChecks][i]
  return <button key={t} aria-pressed={tab===t} onClick={()=>{choose(t);setEdit(undefined);warn('')}}><Icon size={16}/>{t}</button>
 })}</div>
 {tab==='Steps'?<>
 <strong>{steps.toLocaleString()} / {r.goal.toLocaleString()} steps</strong>
 <progress max={r.goal} value={steps}/>
 <p>{day} · {steps>=r.goal?'Goal reached':(r.goal-steps).toLocaleString()+' to go'}</p>
 {walking?<button onClick={()=>{if(native)native.stop();else track(false);tell('Review your estimate before saving.')}}>Stop walk · {count}</button>:count?<div className="rRow"><button disabled={busy} onClick={async()=>{
 if(await update({steps:{...r.steps,[walkDay]:(r.steps[walkDay]||0)+count}})){native?.clear();setCount(0);tell('Walk saved.')}
 }}>Save {count} steps · {walkDay}</button><button onClick={()=>{native?.clear();setCount(0);tell('')}}>Discard</button></div>:day===today&&<button onClick={start}>Start walk</button>}
 <p role="status">{native&&walking?'Counting in the background. Stop here or from your Android notification.':hint||(native?'Allow physical activity to count with the screen off. Stop and save your walk before midnight.':'Motion estimates work on supported phones with the screen on. Stop and save before leaving.')}</p>
 <form key={day+':'+steps+':'+r.goal} onSubmit={e=>{
 e.preventDefault();const data=new FormData(e.currentTarget)
 update({goal:Number(data.get('goal')),steps:{...r.steps,[day]:Number(data.get('steps'))}})
 }}>
 <div className="rRow"><label>Daily total<input type="number" name="steps" required min="0" max="200000" defaultValue={steps}/></label>
 <label>Step goal<input type="number" name="goal" required min="1" max="200000" defaultValue={r.goal}/></label></div>
 <button disabled={busy||walking||!!count}>Update steps</button></form>
 </>:<>
 <form key={tab+(edit?.id||'')} onSubmit={async e=>{
 e.preventDefault();const form=e.currentTarget,data=new FormData(form)
 const title=String(data.get('title')).trim(),time=String(data.get('when'))
 const at=alarm?nextWake(time):time?+new Date(time):0
 if(!title||time&&(!Number.isFinite(at)||at<=Date.now()))return warn('Enter a title and choose a future time for the alert.')
 const item={id:edit?.id??crypto.randomUUID(),alarm,at,title,done:false}
 if(at&&!sound)void enable()
 if(await (edit?revise(item):update({items:[...r.items,item]}))){form.reset();setEdit(undefined);warn('')}
 }}>
 <label>{alarm?'Alarm label':'Task'}<input name="title" required maxLength={100} placeholder={alarm?'Wake up':'What needs doing?'} defaultValue={edit?.title??(alarm?'Wake up':'')}/></label>
 <label>{alarm?'Wake-up time':'Remind me (optional)'}<input type={alarm?'time':'datetime-local'} required={alarm} name="when" defaultValue={edit?.at?(alarm?local(edit.at).slice(11):local(edit.at)):alarm?'07:00':''}/></label>
 <div className="rRow"><button className="rPrimary" disabled={busy}>{edit?'Save changes':alarm?'Set alarm':'Add task'}</button>
 {edit&&<button type="button" onClick={()=>setEdit(undefined)}>Cancel edit</button>}</div></form>
 {error&&<p role="alert">{error}</p>}
 <div className="rRow"><button onClick={enable}>{sound?'Test sound':'Enable sound'}</button>
 {native&&!alarm?<button onClick={()=>native.notifications()}>Enable Android reminders</button>:!native&&'Notification' in window&&<button onClick={async()=>{try{warn(await Notification.requestPermission()==='granted'?'Notifications enabled.':'Notifications unavailable.')}catch{warn('Notifications unavailable.')}}}>Notifications</button>}</div>
 {native&&!alarm?<p>Allow Android notifications for background task reminders. Battery saving can delay alerts. Signing out cancels them on this device.</p>:<p>Alerts need FitBuddy open and unlocked. Enable sound each session. {alarm?'Alarms ring once at the next chosen time. Always set a backup in your phone’s Clock.':'Import a calendar file for alerts outside FitBuddy. Calendar copies are separate.'}</p>}
 {items.filter(i=>i.alarm===alarm).map(i=><div key={i.id} className="rItem">
 <strong style={{textDecoration:i.done?'line-through':'none'}}>{i.title}</strong>
 {i.at>0&&<p>{formatted(i.at)} {i.done?'· Finished':''}</p>}
 <div className="rRow">
 {!alarm&&<button disabled={busy} onClick={()=>revise({...i,done:!i.done,at:i.done&&i.at<Date.now()?0:i.at})}>{i.done?'Reopen':'Done'}</button>}
 <button onClick={()=>{setEdit(i);warn('')}}>{alarm&&i.done?'Set again':'Edit'}</button>
 {i.at>now&&!i.done&&<button onClick={()=>exportEvent(i)}>Calendar</button>}
 <button disabled={busy} onClick={()=>{if(confirm('Remove this item?')){if(edit?.id===i.id)setEdit(undefined);update({items:r.items.filter(x=>x.id!==i.id)})}}}>Remove</button></div></div>)}
 </>}
 </>}
 </div>
 const alert=due?<div role="alertdialog" aria-label={due.alarm?'Wake-up alarm':'Task reminder'} className="routine rAlert">
 <small>{due.alarm?'Wake-up alarm':'Task reminder'} · {formatted(due.at)}</small><h2>{due.title}</h2>
 <div className="rRow"><button disabled={busy} onClick={()=>revise({...due,at:Date.now()+300000})}>Snooze 5 min</button>
 <button className="rPrimary" disabled={busy} onClick={()=>revise({...due,done:true})}>{due.alarm?'Dismiss alarm':'Complete task'}</button>
 {!due.alarm&&<button disabled={busy} onClick={()=>revise({...due,at:0})}>Dismiss reminder</button>}</div></div>:null
 return {panel,alert}
}

