import {useState} from 'react'
import {ChevronLeft,ChevronRight,Check,Plus,Trash2} from 'lucide-react'
import {allowed,defaults,duration,generate,goals,holds,levels,lookup,minutes,names,perSide,prescription,tools,type Profile,type Session,type Week} from './training'
import type {Book} from './data'
import './planner.css'
import Demo from './Demo'
import {begin} from './session'

function shift(date:string,n:number){
 const d=new Date(date)
 d.setUTCDate(d.getUTCDate()+n)
 return d.toISOString().slice(0,10)
}
const pretty=(key:string)=>new Date(key).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
type Props={book:Book,today:string,busy:boolean,save:(next:Book)=>Promise<boolean|undefined>}
export default function Planner({book,today,busy,save}:Props){
 const dow=(new Date(today).getUTCDay()+6)%7
 const monday=shift(today,-dow)
 const [key,changeWeek]=useState(monday)
 const weeks=book.training||{}
 const week=weeks[key]
 const recent=weeks[Object.keys(weeks).sort().at(-1)||'']
 const [index,day]=useState(dow)
 const [profile,configure]=useState<Profile|null>(null)
 const [draft,edit]=useState<Session|null>(null)
 const session=week?.days[index]
 const p=profile||week?.profile||recent?.profile||defaults
 const date=shift(key,index)
 const scheduled=week?.days.filter(s=>s.items.length)||[]
 const count=scheduled.filter(s=>s.done).length
 const pool=allowed(p)
 function navigate(n:number){
  const next=n?shift(key,n):monday
  changeWeek(next);configure(null);day(next===monday?dow:0)
 }
 async function commit(next:Week){
  if(await save({...book,training:{...weeks,[key]:next}})){
   configure(null);edit(null)
  }
 }
 function update(s:Session){
  if(week&&session.done&&!s.done){
   const entries=book.entries.filter(e=>e.workout!==key+'/'+index)
   if(entries.length!==book.entries.length&&!confirm('Undo completion and remove its linked activity?'))return
   save({...book,entries,training:{...weeks,[key]:{...week,days:week.days.map((old,i)=>i===index?s:old)}}})
   return
  }
  if(week)commit({...week,days:week.days.map((old,i)=>i===index?s:old)})
 }
 function create(blank=false){
  if(week?.days.some(s=>s.done))return
  if(week&&scheduled.length&&!confirm('Replace all workouts for this week, including custom edits?'))return
  const next=generate(p,(week?.seed??-1)+1,blank)
  day(blank?0:next.days.findIndex(s=>s.items.length))
  commit(next)
 }
 function field(label:string,k:keyof Profile,options:(number|string)[]){
  return <label>{label}<select value={p[k]} onChange={e=>{
   const value=e.target.value
   configure({...p,[k]:typeof p[k]==='number'?Number(value):value,...(k==='location'&&value==='Home'&&tools.indexOf(p.equipment)>1?{equipment:'None'}:{})})
  }}>{options.map(v=><option key={v}>{v}</option>)}</select></label>
 }
 const locked=busy||!!draft
 return <main className="planner">
 <section><div><small>WEEKLY TRAINING</small><h1>Workout planner</h1></div>
 <button disabled={locked} onClick={()=>navigate(0)}>This week</button></section>
 <section className="weekNav"><button aria-label="Previous week" disabled={locked} onClick={()=>navigate(-7)}><ChevronLeft/></button>
 <strong>Week of {pretty(key)}</strong><button aria-label="Next week" disabled={locked} onClick={()=>navigate(7)}><ChevronRight/></button></section>
 {profile||!week?<div className="panel">
 <h2>Plan your week</h2>
 <p>Choose a time limit per session. Generated plans use your equipment plus bodyweight exercises.</p>
 <div className="choices">
 {field('Fitness goal','goal',goals)}{field('Experience','level',levels)}
 {field('Workout location','location',['Home','Gym'])}{field('Available equipment','equipment',tools.slice(0,p.location==='Home'?2:4))}
 {field('Minutes per session','time',minutes)}{field('Days per week','frequency',[2,3,4,5,6])}
 </div>
 <p>{pool.length} compatible exercises · You can adjust every session.</p>
 <div className="actions"><button className="primary" disabled={busy} onClick={()=>create()}>Generate plan</button>
 <button disabled={busy} onClick={()=>create(true)}>Start blank</button>
 {week&&<button onClick={()=>configure(null)}>Cancel</button>}</div>
 </div>:<>
 <div className="progressBox"><small>{p.goal} · {p.level} · {p.location} · {p.equipment==='None'?'Bodyweight':p.equipment}</small>
 <h2>{count} of {scheduled.length} workouts complete</h2>
 <progress max={scheduled.length||1} value={count}/>
 <small>{p.time} min per session · Target {p.frequency} days</small></div>
 <div className="strip">{week.days.map((s,i)=><button key={i} disabled={locked} aria-label={names[i]} aria-pressed={index===i} onClick={()=>day(i)}>
 {names[i].slice(0,3)}<b>{Number(shift(key,i).slice(-2))}</b>{s.done?<Check size={16}/>:s.items.length?'Train':'Rest'}</button>)}</div>
 <div className="panel">
 <small>{names[index]} · {pretty(date)}</small>
 {draft?<form onSubmit={e=>{e.preventDefault();update({...draft,title:draft.items.length?draft.title.trim()||'Custom workout':'Rest'})}}>
 <label>Workout name<input maxLength={60} value={draft.title} onChange={e=>edit({...draft,title:e.target.value})}/></label>
 {draft.items.map((item,i)=>{
 const patch=(changes:Partial<typeof item>)=>edit({...draft,items:draft.items.map((v,j)=>i===j?{...v,...changes}:v)})
 return <div className="editMove" key={i}>
 <section><label>Exercise {i+1}<select value={item.id} onChange={e=>patch(prescription(e.target.value,p))}>
 {pool.filter(m=>m.id===item.id||!draft.items.some(v=>v.id===m.id)).map(m=><option value={m.id} key={m.id}>{m.name} · {m.muscle}</option>)}</select></label>
 <button type="button" aria-label={'Remove exercise '+(i+1)} onClick={()=>edit({...draft,items:draft.items.filter((_,j)=>j!==i)})}><Trash2 size={17}/></button></section>
 <div className="numbers">{(['sets','reps','rest'] as const).map((k,j)=><label key={k}>{['Sets',holds.has(item.id)?'Seconds':'Reps','Rest (s)'][j]}
 <input required type="number" min={j===2?0:1} max={[10,120,600][j]} value={Number.isNaN(item[k])?'':item[k]} onChange={e=>patch({[k]:e.target.valueAsNumber})}/></label>)}</div>
 </div>})}
 <label>Add exercise<select value="" onChange={e=>edit({...draft,items:[...draft.items,prescription(e.target.value,p)]})}>
 <option disabled value="">Choose an exercise</option>{pool.filter(m=>!draft.items.some(i=>i.id===m.id)).map(m=><option key={m.id} value={m.id}>{m.name} · {m.equipment}</option>)}</select></label>
 <p>{draft.items.length?Number.isFinite(duration(draft.items))?'Estimated '+duration(draft.items)+' min'+(duration(draft.items)>p.time?' · Over your time limit':''):'Complete all values':'Saving an empty session sets a rest day.'}</p>
 <div className="actions"><button className="primary" disabled={busy}>Save workout</button><button type="button" onClick={()=>edit(null)}>Cancel</button></div>
 </form>:<>
 <h2>{session.title}</h2>
 {!!session.items.length&&<p>About {duration(session.items)} min · Select an exercise to watch its demo.</p>}
 {session.items.map(item=>{
 const m=lookup.get(item.id)!
 return <details key={item.id}><summary>{m.name}<small>{item.sets} × {item.reps} {holds.has(item.id)?'sec':'reps'}{perSide(item.id)?' per side':''} · {item.rest}s rest</small></summary>
 <Demo id={item.id}/>
 <p>{m.muscle} · {m.equipment==='None'?'No equipment':m.equipment}</p><ol>{m.english.map(s=><li key={s}>{s}</li>)}</ol></details>
 })}
 <div className="actions">
 {!!session.items.length&&!session.done&&date<=today&&<button className="primary" disabled={busy} onClick={()=>save({...book,live:begin(key,index,today)})}>Start workout</button>}
 {!!session.items.length&&<button disabled={busy||date>today} onClick={()=>update({...session,done:!session.done})}>{session.done?'Undo completion':date>today?'Scheduled':'Mark complete'}</button>}
 {!session.done&&<button disabled={busy} onClick={()=>edit({...session,title:session.items.length?session.title:'Custom workout'})}>{!session.items.length&&<Plus size={16}/>}{session.items.length?'Edit workout':'Create workout'}</button>}
 </div></>}</div>
 {!draft&&(count?<p>Completed workouts are protected. Edit unfinished days individually or undo completion to regenerate.</p>:<div className="actions"><button disabled={busy} onClick={()=>configure(p)}>Edit preferences</button><button disabled={busy} onClick={()=>create()}>Regenerate week</button></div>)}
 </>}
 <p>Times are estimates. Warm up separately, use comfortable resistance and stop if you feel pain.</p>
 </main>
}

