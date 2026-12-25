import {useState} from 'react'
import {Moon,ChevronLeft,ChevronRight,Trash2} from 'lucide-react'
import {week,offset,pretty,duration,ratings,overlap,routine,type Night} from './sleep'
import {SleepTimer,Naps} from './SleepTimer'
import type {Book} from './data'
import './sleep.css'

const stamp=(day:string,weekday=false)=>new Date(day).toLocaleDateString('en-GB',weekday?
 {weekday:'short',timeZone:'UTC'}:{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
type Props={book:Book,today:string,busy:boolean,save:(book:Book)=>Promise<boolean|undefined>}
export default function Sleep({book,today,busy,save}:Props){
 const data=book.sleep||{}
 const [selectedEnd,show]=useState('')
 const end=selectedEnd||today
 const [date,select]=useState('')
 const current=week(data,end),previous=week(data,offset(end,-7))
 const diff=current.average!==null&&previous.average!==null?Math.round(current.average-previous.average):null
 const max=Math.max(600,...current.days.map(d=>data[d]?duration(data[d]):0))
 const existing=data[date]
 const nights=current.days.map(d=>data[d]).filter(Boolean)
 const bed=routine(nights,'bed'),wake=routine(nights,'wake')
 async function store(n?:Night){
  const sleep={...data}
  if(n){
   delete sleep[date]
   if(overlap(date,n,sleep,book.naps||[]))return alert('This overlaps another sleep record.')
   sleep[date]=n
  }
  else if(confirm('Delete sleep for '+stamp(date)+'?'))delete sleep[date]
  else return
  if(await save({...book,sleep})){
   if(!current.days.includes(date))show(date)
   select('')
  }
 }
 return <main className="planner sleep">
 <section><div><small>RECOVERY</small><h1>Sleep tracker</h1></div>
 <button className="primary" onClick={()=>select(end)}><Moon size={16}/>{data[end]?'Edit sleep':'Log sleep'}</button></section>
 <SleepTimer book={book} save={save} busy={busy}/>
 <section className="weekNav"><button aria-label="Earlier seven days" onClick={()=>show(offset(end,-7))}><ChevronLeft/></button>
 <strong>{stamp(current.days[0]).slice(0,-5)} – {stamp(end)}</strong>
 <button aria-label="Later seven days" disabled={end>=today} onClick={()=>{const next=offset(end,7);show(next>today?today:next)}}><ChevronRight/></button></section>
 {end!==today&&<button onClick={()=>show(today)}>Latest seven days</button>}
 <div className="progressBox"><small>Average sleep · {current.count} of 7 nights logged</small>
 <h2>{current.average===null?'No sleep logged':pretty(current.average)}</h2>
 <small>{current.quality===null?(current.count?'No quality ratings yet':'Log your first night to see a weekly trend.'):'Average quality '+current.quality.toFixed(1)+' / 5'}</small>
 {nights.length>=2&&bed&&wake&&<><small>Average bedtime {bed.time} · Wake-up {wake.time}</small><small>Average variation · Bedtime {bed.deviation} min · Wake-up {wake.deviation} min</small></>}
 {diff!==null&&<small>{diff===0?'Same average':Math.abs(diff)+' min '+(diff>0?'more':'less')} than the previous seven days ({previous.count} logged)</small>}</div>
 <div className="panel"><h3>Sleep by wake-up date</h3>
 <div className="nightBars">{current.days.map(d=>{
 const n=data[d]
 return <button key={d} aria-label={stamp(d)+(n?' '+pretty(duration(n)):' log sleep')} onClick={()=>select(d)}>
 <span>{n?(duration(n)/60).toFixed(1)+'h':'—'}</span>
 <i><em style={{height:n?duration(n)/max*100+'%':'0'}}/></i>
 {stamp(d,true)}<small>{Number(d.slice(-2))}</small></button>
 })}</div><p>Choose a day to log or edit sleep. Averages exclude missing nights.</p></div>
 {current.days.slice().reverse().map(d=>data[d]&&<button className="nightRow" key={d} onClick={()=>select(d)}>
 <div>{stamp(d)}<small>{data[d].bed} – {data[d].wake}</small></div>
 <div>{pretty(duration(data[d]))}<small>{ratings[data[d].quality-1]||'Unrated'}</small></div></button>)}
 <Naps days={current.days} book={book} save={save} busy={busy}/>
 <Trends book={book} today={end} save={save} busy={busy}/>
 {date&&<div className="veil"><form key={date} role="dialog" aria-label="Sleep entry" onSubmit={e=>{
 e.preventDefault()
 const f=new FormData(e.currentTarget)
 const n={bed:String(f.get('bed')),wake:String(f.get('wake')),onset:Number(f.get('onset')),awake:Number(f.get('awake')),quality:Number(f.get('quality'))}
 if(duration(n)<=0)return alert('Choose different times and fewer awake minutes than time in bed.')
 if(new Date(date+'T'+n.wake).getTime()>Date.now())return alert('Wake-up time cannot be in the future.')
 store(n)
 }}>
 <h2>{existing?'Edit sleep':'Log sleep'}</h2>
 <label>Wake-up date<input type="date" required min="1900-01-02" max={today} value={date} onChange={e=>{if(e.target.value&&e.target.validity.valid)select(e.target.value)}}/></label>
 <NightInputs initial={existing} date={date}/>
 <div className="actions">
 {existing&&<button type="button" aria-label="Delete sleep" disabled={busy} onClick={()=>store()}><Trash2 size={16}/></button>}
 <button type="button" disabled={busy} onClick={()=>select('')}>Cancel</button>
 <button className="primary" disabled={busy}>{existing?'Update sleep':'Save sleep'}</button></div>
 </form></div>}
 </main>
}
function Trends({book,today:end,busy,save}:Props){
 const rows=Object.entries(book.sleep||{}).filter(([d])=>d>=offset(end,-29)&&d<=end)
 const weekend=(day:string)=>[0,6].includes(new Date(day).getUTCDay())
 const average=(days:typeof rows)=>days.length?pretty(days.reduce((s,[,n])=>s+duration(n),0)/days.length):'—'
 const goal=book.sleepGoal
 return <div className="panel">
 <h3>30 days ending {stamp(end)}</h3>
 <p>{rows.length} logged · Average {average(rows)}</p>
 <section><strong>Weekdays</strong>{average(rows.filter(([d])=>!weekend(d)))}</section>
 <section><strong>Weekends</strong>{average(rows.filter(([d])=>weekend(d)))}</section>
 {goal&&<p>Reached {pretty(goal)} on {rows.filter(([,n])=>duration(n)>=goal).length} of {rows.length} logged days.</p>}
 <form key={goal||0} onSubmit={e=>{
  e.preventDefault()
  const value=Number(new FormData(e.currentTarget).get('goal'))
  save({...book,sleepGoal:value?Math.round(value*60):undefined})
 }}>
 <label>Personal sleep goal (hours)<input name="goal" type="number" min="0.25" max="23.75" step="0.25" placeholder="Optional" defaultValue={goal?goal/60:''}/></label>
 <div className="actions"><button disabled={busy}>Save goal</button>
 {goal&&<button type="button" disabled={busy} onClick={()=>save({...book,sleepGoal:undefined})}>Clear goal</button>}</div>
 </form></div>
}
function NightInputs({initial,date}:{initial?:Night,date:string}){
 const [bed,setBed]=useState(initial?.bed||'')
 const [wake,setWake]=useState(initial?.wake||'')
 const [awake,setAwake]=useState(String(initial?.awake??0))
 const [onset,delay]=useState(String(initial?.onset??0))
 const total=duration({bed,wake,awake:Number(awake),onset:Number(onset),quality:1})
 return <>
 <div className="nightTimes">
 <label>Bedtime<input type="time" name="bed" required value={bed} onChange={e=>setBed(e.target.value)}/></label>
 <label>Wake-up time<input type="time" name="wake" required value={wake} onChange={e=>setWake(e.target.value)}/></label>
 </div>
 <label>Minutes to fall asleep<input type="number" name="onset" min="0" max="1439" value={onset} onChange={e=>delay(e.target.value)}/></label>
 <label>Minutes awake in bed (after falling asleep)<input type="number" name="awake" min="0" max="1439" value={awake} onChange={e=>setAwake(e.target.value)}/></label>
 <label>Sleep quality<select name="quality" defaultValue={initial?.quality||0}><option value="0">Unrated</option>
 {ratings.map((v,i)=><option key={v} value={i+1}>{i+1} · {v}</option>)}</select></label>
 <p aria-live="polite">{bed&&wake?total>0?'Bedtime on '+stamp(offset(date,bed>wake?-1:0))+' · '+pretty(total)+' asleep':'Check times and awake minutes.':'One sleep record per wake-up date. Overnight bedtimes count from the evening before.'}</p>
 </>
}

