import {useEffect,useState} from 'react'
import {Moon,Sun} from 'lucide-react'
import {localStamp,span,pretty,duration,ratings,overlap,bounds,type Pending,type Night} from './sleep'
import type {Book} from './data'
type Props={book:Book,busy:boolean,save:(book:Book)=>Promise<boolean|undefined>}
export function SleepTimer(props:Props){
 const {book,save,busy}=props
 const p=book.pendingSleep
 const [now,time]=useState(localStamp())
 useEffect(()=>{
  if(!p||p.end)return
  time(localStamp())
  const refresh=()=>time(localStamp())
  const timer=setInterval(refresh,15000)
  window.addEventListener('focus',refresh)
  return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}
 },[p])
 const store=(pendingSleep?:Pending)=>save({...book,pendingSleep})
 if(p?.end)return <Review key={p.start+p.end} {...props} pending={p}/>
 if(!p)return <div className="sleepClock"><strong><Moon size={19}/>Ready for bed?</strong>
 <div className="sleepButtons">
 <button disabled={busy} onClick={()=>store({start:localStamp(),nap:false})}>Going to sleep</button>
 <button disabled={busy} onClick={()=>store({start:localStamp(),nap:true})}>Start nap</button>
 </div></div>
 const elapsed=Math.max(0,span(p.start,now))
 return <div className="sleepClock"><div><strong><Moon size={18}/>{p.nap?'Nap':'Sleep'} in progress</strong>
 <small>Started {p.start.replace('T',' · ')} · {pretty(elapsed)} elapsed</small>
 {elapsed>=960&&<small>Long session. Check both dates before saving.</small>}</div>
 <div className="sleepButtons"><button disabled={busy} onClick={()=>store({...p,end:localStamp()})}><Sun size={17}/>I woke up</button>
 <button disabled={busy} onClick={()=>confirm('Discard this timer without logging sleep?')&&store()}>Cancel timer</button></div></div>
}
function Review({book,save,busy,pending,napIndex,close}:Props&{pending:Pending,napIndex?:number,close?:()=>void}){
 const [start,setStart]=useState(pending.start)
 const [end,setEnd]=useState(pending.end!)
 const original=napIndex===undefined?undefined:book.naps?.[napIndex]
 const [onset,delay]=useState(String(original?.onset??0))
 const [awake,waking]=useState(String(original?.awake??0))
 const [quality,rate]=useState(original?.quality||0)
 const [nap,setNap]=useState(pending.nap)
 const mins=span(start,end),net=mins-Number(onset)-Number(awake)
 const date=end.slice(0,10)
 const problem=!start||!end?'Enter both dates and times.':mins<=0?'Wake-up must be after bedtime. Adjust either time below.':mins>=1440?'Check both dates. Each entry must be shorter than 24 hours.':end>localStamp()?'Wake-up cannot be in the future.':net<=0?'Awake time must be shorter than time in bed.':''
 const night:Night={bed:start.slice(11),wake:end.slice(11),quality,awake:Number(awake),onset:Number(onset)}
 const naps=(book.naps||[]).filter((_,i)=>i!==napIndex)
 const sleep={...book.sleep}
 const replacing=!nap&&!!sleep[date]
 if(replacing)delete sleep[date]
 const conflict=!problem&&overlap(date,night,sleep,naps)
 async function commit(){
  if(problem||conflict)return
  if(replacing&&!confirm('Replace the existing main sleep record for '+date+'?'))return
  if(nap)naps.push({...night,date})
  else sleep[date]=night
  if(await save({...book,sleep,naps,pendingSleep:close?book.pendingSleep:undefined}))close?.()
 }
 return <form className="sleepReview" onSubmit={e=>{e.preventDefault();commit()}}>
 <h2>{close?'Nap details':'Confirm your sleep'}</h2>
 <p>Check both times. If you tapped late, enter the time you actually woke up.</p>
 <div className="reviewGrid">
 <label>Bedtime and date<input type="datetime-local" required value={start} onChange={e=>setStart(e.target.value)}/></label>
 <label>Wake-up date and time<input type="datetime-local" required value={end} onChange={e=>setEnd(e.target.value)}/></label>
 <label>Minutes to fall asleep<input type="number" min="0" max="1439" value={onset} onChange={e=>delay(e.target.value)}/></label>
 <label>Minutes awake after falling asleep<input type="number" min="0" max="1439" value={awake} onChange={e=>waking(e.target.value)}/></label>
 </div>
 <label>Sleep quality<select value={quality} onChange={e=>rate(Number(e.target.value))}><option value="0">Unrated</option>{ratings.map((s,i)=><option key={s} value={i+1}>{i+1} · {s}</option>)}</select></label>
 {!close&&<label><input type="checkbox" checked={nap} onChange={e=>setNap(e.target.checked)}/> Record as a nap</label>}
 <p role="status">{problem|| (conflict?'This overlaps another sleep record. Check the times.':pretty(mins)+' in bed · '+pretty(net)+' estimated asleep')}</p>
 {mins>=960&&<p>Unusually long entry. Double-check the dates.</p>}
 {replacing&&<p>A main sleep record already exists on {date}. Saving requires confirmation to replace it.</p>}
 <div className="sleepButtons">
 <button disabled={busy||!!problem||conflict}>{close?'Save nap':'Confirm and save'}</button>
 {close?<button type="button" onClick={close}>Cancel</button>:<>
 <button type="button" disabled={busy} onClick={()=>save({...book,pendingSleep:{start:pending.start,nap:pending.nap}})}>Still sleeping</button>
 <button type="button" disabled={busy} onClick={()=>confirm('Discard this session?')&&save({...book,pendingSleep:undefined})}>Discard</button></>}
 {original&&<button type="button" disabled={busy} onClick={async()=>{if(confirm('Delete this nap?')&&await save({...book,naps}))close?.()}}>Delete nap</button>}
 </div></form>
}
export function Naps(props:Props&{days:string[]}){
 const [idx,edit]=useState<number|null>(null)
 const naps=props.book.naps||[]
 const initial=idx===null?undefined:naps[idx]
 const [start,end]=initial?bounds(initial.date,initial):[localStamp(new Date(Date.now()-1800000)),localStamp()]
 const rows=naps.map((n,i)=>({n,i})).filter(({n})=>props.days.includes(n.date)).sort((a,b)=>(b.n.date+b.n.wake).localeCompare(a.n.date+a.n.wake))
 return <div className="panel"><section><strong>Naps · {rows.length}</strong><button onClick={()=>edit(-1)}>Add nap</button></section>
 {idx!==null&&<Review key={idx} {...props} pending={{start,end,nap:true}} napIndex={idx} close={()=>edit(null)}/>}
 {rows.map(({n,i})=><button key={i} className="napRow" onClick={()=>edit(i)}>{n.date} · {n.bed} – {n.wake} · {pretty(duration(n))}</button>)}
 <small>Naps are separate from nightly averages.</small></div>
}
