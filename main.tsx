import {downloadFile} from './phone'
import {createRoot} from 'react-dom/client'
import {useEffect,useState} from 'react'
import {SleepTimer} from './SleepTimer'
import {Utensils, Droplet, Footprints, Scale, Plus, ChevronLeft, ChevronRight, Settings2, Trash2, ShieldCheck} from 'lucide-react'
import Access from './Access'
import {useCloud} from './Cloud'
import {useRoutine} from './DailyRoutine'
import type {Session} from './accounts'
import {units,validate,type Book,type Entry} from './data'
import {MealForm,DailyMeals} from './Meals'
import Exercises from './Exercises'
import Planner from './Planner'
import Workout from './Workout'
import Sleep from './SleepTracker'
import {duration as sleepDuration,pretty as sleepTime} from './sleep'
import './style.css'
import DailyStats from './DailyStats'
import Progress from './Progress'
import Achievements,{StreakLink} from './Achievements'
import StudyView,{StudyLink} from './StudyView'
import {pause} from './studyPlan'
import './study.css'
import {House,Dumbbell,CalendarDays,Moon,ChartNoAxesCombined} from 'lucide-react'
import Installation from './Installation'
import './shell.css'
const tabs=['Dashboard','Exercises','Planner','Sleep','Progress']
const symbols=[House,Dumbbell,CalendarDays,Moon,ChartNoAxesCombined]

const icons=[Utensils,Droplet,Footprints,Scale]
const kinds=Object.keys(units)
function dateKey(d=new Date()){return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const fmt=(day:string)=>new Date(day+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})
function App({session,exit}:{session:Session,exit:()=>void}){
 const initial=session.book
 const [page,switchPage]=useState('Dashboard')
 const library=page==='Exercises'
 useEffect(()=>{window.scrollTo(0,0)},[page])
 const [b,set]=useState(initial), [day,select]=useState(dateKey()), [modal,open]=useState(initial.name?'':'Profile')
 const [amount,input]=useState(''),[busy,lock]=useState(false)
 const cloud=useCloud(session,b,next=>{set(next);switchPage('Dashboard');open('')})
 const [today,setToday]=useState(dateKey())
 useEffect(()=>{
  function rollover(){
   const next=dateKey()
   if(next!==today){select(d=>d===today?next:d);setToday(next)}
  }
  const timer=setInterval(rollover,15000)
  window.addEventListener('focus',rollover)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',rollover)}
 },[today])
 const rows=b.entries.filter(e=>e.day===day)
 const totals=kinds.map(k=>rows.filter(e=>e.kind===k).reduce((s,e)=>k==='Weight'?e.value:s+e.value,0))
 const cal=totals[0]
 async function save(next:Book){
 if(busy)return
 lock(true)
 try{
  const t=next.study?.timer
  if(t&&t.started!==null&&(next.live||next.pendingSleep)){
   next={...next,study:{...next.study!,timer:pause(t,Date.now())}}
  }
  await session.save(next);set(next);open('');return true
 }
 catch{alert('Could not save. Check storage and values. If another tab changed this account, reload and sign in again.')}
 finally{lock(false)}
 }
 function add(kind:string,value:number,label=kind){
 save({...b,entries:[...b.entries,{day,kind,value,label}]})
 }
 function shift(n:number){const d=new Date(day+'T12:00');d.setDate(d.getDate()+n);select(dateKey(d))}
 async function restore(file?:File){
 if(!file)return
 try{
 const next=validate(JSON.parse(await file.text()))
 if(confirm('Replace this profile’s records with this backup?'))save(next)
 }catch{alert('Invalid FitBuddy backup. Nothing changed.')}
 }
 function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(b)],{type:'application/json'}))
 a.download='FitBuddy-'+dateKey()+'.json';downloadFile(a);setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 const profile=modal==='Profile'
 const routine=useRoutine(b,day,today,busy,save,session.deviceId)
 if(b.live)return <>{routine.alert}<button disabled={busy} onClick={exit}>Sign out</button><Workout book={b} busy={busy} save={save} leave={()=>{
  switchPage('Planner')
  save({...b,live:undefined})
 }}/></>
 return <><div className="appBar"><header><strong><img src="./mark.svg" width="36"/>FitBuddy</strong><small><ShieldCheck size={17}/> Saved on device</small><StudyLink book={b} show={()=>switchPage('Study')}/><button aria-label="Settings" className="settingsLink" onClick={()=>open('Profile')}><Settings2 size={18}/><span>Settings</span></button></header>
 <nav className="tabs" aria-label="Main navigation">{tabs.map((name,i)=>{
 const Icon=symbols[i]
 return <button key={name} aria-label={name} aria-pressed={page===name||name==='Progress'&&page==='Achievements'} onClick={()=>{switchPage(name);window.scrollTo(0,0)}}><Icon size={19}/><span>{name}</span><small>{['Home','Moves','Plan','Sleep','Trends'][i]}</small></button>
 })}</nav></div>
 {routine.alert}
 {cloud.notice&&!modal&&<button style={{margin:'12px auto'}} onClick={()=>open('Profile')}>{cloud.notice} · Open settings</button>}
 {page==='Study'?<StudyView book={b} busy={busy} save={save} go={switchPage}/>:
 page==='Achievements'?<Achievements book={b} today={today} close={()=>switchPage('Progress')}/>:
 page==='Progress'?<Progress book={b} today={today} open={d=>{select(d);switchPage('Dashboard');window.scrollTo(0,0)}}/>:
 page==='Sleep'?<Sleep book={b} today={dateKey()} busy={busy} save={save}/>:page==='Planner'?<Planner book={b} today={dateKey()} busy={busy} save={save}/>:library?<Exercises ids={b.favourites||[]} busy={busy} toggle={id=>save({...b,favourites:b.favourites?.includes(id)?b.favourites.filter(x=>x!==id):[...b.favourites||[],id]})}/>:
 <main className="overview"><section className="welcome"><div><small>DAILY OVERVIEW</small><h1>{day===dateKey()?'Today':'Daily log'}{b.name?', '+b.name:''}</h1></div>
 <nav><button aria-label="Previous day" onClick={()=>shift(-1)}><ChevronLeft/></button>{fmt(day)}<button aria-label="Next day" disabled={day>=dateKey()} onClick={()=>shift(1)}><ChevronRight/></button></nav></section>
 <div className="dashboardGrid"><div className="overviewLeft">
 <article><svg className="landscape" viewBox="0 0 270 220" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
 <circle cx="210" cy="65" r="35" fill="#e3f8ad"/><path fill="#427c66" d="M0 142 Q62 120 140 101 T270 87V220H0Z"/>
 <path fill="#60a27c" d="M0 185Q94 133 157 149T270 103V220H0Z"/>
 <path fill="#98c98a" d="M0 215 Q76 181 141 180T270 143V220H0Z"/>
 <path d="M270 182Q230 165 206 184T117 220H270Z" fill="#d0ee97"/>
 <path d="M140 76q6 -4 12 2q5 -8 12 -7M163 49q5 -3 9 2q3 -6 9 -5" stroke="#d6eeae" strokeWidth="2" fill="none"/></svg><div className="ring" style={{background:'conic-gradient(#ceff85 '+Math.min(100,cal/b.goal*100)+'%,#ffffff29 0)'}}><div><b>{Math.round(cal)}</b>kcal eaten</div></div>
 <div><span>Daily goal · {b.goal} kcal</span><h2>{Math.round(Math.abs(b.goal-cal))} kcal {cal>b.goal?'over goal':'left'}</h2><button onClick={()=>{input('');open('Meal')}}><Plus size={18}/>Log meal</button></div></article>
 <aside>{kinds.slice(1).map((k,i)=>{const Icon=icons[i+1];return <div key={k}><section><Icon/><button aria-label={'Log '+k} onClick={()=>{input(i===0?'250':'');open(k)}}><Plus size={18}/></button></section><p>{k}</p><b>{i===2&&!totals[3]?'—':totals[i+1]}</b> {i===0?'/ '+b.water+' ':''}{units[k]}</div>})}</aside>
 {b.sleep?.[day]&&<div className="nutrition"><section><strong>Sleep · {sleepTime(sleepDuration(b.sleep[day]))}</strong><small>{b.sleep[day].quality?'Quality '+b.sleep[day].quality+'/5':'Unrated'}</small></section></div>}
 <DailyStats book={b} day={day} today={today} busy={busy} save={save} select={select}/>
 {routine.panel}
 {(day===dateKey()||b.pendingSleep)&&<SleepTimer book={b} save={save} busy={busy}/>}
 {day===today&&<StreakLink book={b} today={today} show={()=>{switchPage('Achievements');window.scrollTo(0,0)}}/>}
 <section><h3>Daily timeline</h3><small>{rows.length} entries</small></section>
 {!rows.length&&<center>No entries yet. Use + to add one.</center>}
 {rows.slice().reverse().map((e,i)=>{const Icon=icons[kinds.indexOf(e.kind)];return <section className="row" key={i}><Icon/>{e.label}<strong>{e.value} {units[e.kind]}</strong><button aria-label="Delete entry" onClick={()=>confirm('Delete this entry?')&&save({...b,entries:b.entries.filter(r=>r!==e)})}><Trash2 size={16}/></button></section>})}
 </div><div className="overviewRight">
 <DailyMeals b={b} day={day} save={save} busy={busy} plan={()=>open('Plan')}/>
 {day===dateKey()&&[...new Set(b.plans?.filter(e=>e.day>day).map(e=>e.day))].sort().map(d=><div className="nutrition" key={d}><strong>Upcoming · {d}</strong>{b.plans?.filter(e=>e.day===d).map((e,i)=><div key={i} className="planned"><small>{e.label} · {e.value} kcal</small><button disabled={busy} onClick={()=>save({...b,plans:b.plans?.filter(p=>p!==e)})}>Remove</button></div>)}</div>)}
 </div></div></main>}
 {(modal==='Meal'||modal==='Plan')?<MealForm b={b} save={save} busy={busy} day={day} planning={modal==='Plan'} close={()=>open('')}/>:modal&&<div className="veil"><form role="dialog" aria-label={modal} onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget)
 if(profile)save({...b,name:String(f.get('name')).trim(),goal:Number(f.get('goal')),water:Number(f.get('water')),ai:b.ai})
 else add(modal,Number(amount),String(f.get('label')||'').trim()||modal)
 }}>
 {profile&&!b.name&&<img src="./mark.svg" width="48" alt=""/>}
 <h2>{profile?b.name?'Settings':'Welcome to FitBuddy':'Log '+modal.toLowerCase()}</h2>
 {profile?<><section className="accountExit"><small>{session.email||'Temporary guest'}</small><button type="button" disabled={busy} onClick={exit}>Sign out</button></section><p>Set your daily goals. Defaults are examples.</p>
 <label>First name<input required pattern=".*\S.*" maxLength={24} name="name" defaultValue={b.name}/></label>
 <label>Calories (kcal)<input type="number" min="1" max="100000" required name="goal" defaultValue={b.goal}/></label>
 <label>Water (ml)<input type="number" min="1" max="100000" required name="water" defaultValue={b.water}/></label>
 <Installation/>
 {cloud.panel}
 <p>Backups contain unencrypted records. Store them privately.</p>
 <section>{b.name&&<button type="button" onClick={backup}>Export backup</button>}<label className="restore">Restore backup<input hidden type="file" accept=".json" onChange={e=>restore(e.target.files?.[0])}/></label></section></>:<>
 {modal==='Activity'&&<label>Activity name<input required name="label" maxLength={80}/></label>}
 <label>Total ({units[modal]})<input required type="number" step={modal==='Weight'?0.1:1} min={modal==='Weight'?0.1:1} max="100000" value={amount} onChange={e=>input(e.target.value)}/></label></>}
 <section>{b.name&&<button type="button" onClick={()=>open('')}>Cancel</button>}<button disabled={busy} className="save">{b.name?'Save':'Get started'}</button></section>
 </form></div>}</>
}
const root=createRoot(document.getElementById('root')!)
root.render(<Access>{(session,exit)=><App session={session} exit={exit}/>}</Access>)


