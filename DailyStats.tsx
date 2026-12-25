import {useState} from 'react'
import type {Book} from './data'
import {period} from './metrics'
import {offset,pretty,duration} from './sleep'
import './dailyStats.css'

const fmt=(d:string)=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})
const num=(n:number)=>n.toLocaleString('en-IN',{maximumFractionDigits:3})
export function summary(book:Book,day:string,today:string,week:boolean){
 const start=week?offset(day,-((new Date(day).getUTCDay()+6)%7)):day
 const end=week?offset(start,6):day
 const days=period(book,end,week?7:1).days.filter(d=>d.date<=today)
 const weights=days.flatMap(d=>d.Weight===null?[]:[d.Weight])
 const latest=weights.at(-1)
 const delta=weights.length>1?weights[weights.length-1]-weights[0]:null
 const mean=weights.length?weights.reduce((a,b)=>a+b,0)/weights.length:null
 const naps=(book.naps||[]).filter(n=>n.date>=start&&n.date<=end&&n.date<=today)
 const sleep=days.reduce((a,d)=>a+(d.Sleep??0),0)+naps.reduce((a,n)=>a+duration(n),0)
 const totals=[
 ['Water',num(days.reduce((a,d)=>a+(d.Hydration??0),0)/1000)+' L'],
 ['Meals',num(days.reduce((a,d)=>a+d.entries.filter(e=>e.kind==='Meal').length,0))],
 ['Sleep',sleep?pretty(sleep):'—'],
 ['Exercise',num(days.reduce((a,d)=>a+(d.Activity??0),0))+' min'],
 ['Steps',num(days.reduce((a,d)=>a+(book.routine?.steps[d.date]??0),0))],
 [week?'Latest weight':'Weight',latest===undefined?'—':num(latest)+' kg'],
 ['Bowel movements',num(days.reduce((a,d)=>a+(book.bathroom?.[d.date]?.bowel??0),0))],
 ['Urinations',num(days.reduce((a,d)=>a+(book.bathroom?.[d.date]?.urine??0),0))]
 ]
 return {start,end,totals,mean,delta,days,weights}
}
export default function DailyStats({book,day,today,busy,save,select}:{book:Book,day:string,today:string,busy:boolean,save:(b:Book)=>unknown,select:(d:string)=>void}){
 const [week,setWeek]=useState(false)
 const {start,end,totals,mean,delta,days,weights}=summary(book,day,today,week)
 const counts=book.bathroom?.[day]??{bowel:0,urine:0}
 function change(k:'bowel'|'urine',by:number){
  const bathroom={...book.bathroom,[day]:{...counts,[k]:counts[k]+by}}
  if(!bathroom[day].bowel&&!bathroom[day].urine)delete bathroom[day]
  save({...book,bathroom})
 }
 return <div className="dailyStats" role="region" aria-label="Health statistics">
 <div className="statTabs">{['Daily','Weekly'].map((v,i)=><button key={v} aria-pressed={week===!!i} onClick={()=>setWeek(!!i)}>{v}</button>)}</div>
 {week?<div className="statLine"><button aria-label="Previous week" onClick={()=>select(offset(start,-7))}>‹</button>
 <strong>{fmt(start)} – {fmt(end)} {end.slice(0,4)}</strong>
 <button aria-label="Next week" disabled={end>=today} onClick={()=>select(offset(end,1))}>›</button></div>:
 <strong>Bathroom log · {fmt(day)}</strong>}
 <div className="statGrid" aria-live="polite">{totals.map(([label,value],i)=>{
 const k=i===6?'bowel':'urine'
 return <div key={label} style={!week&&i>=6?{order:-1}:undefined}><span>{label}</span>
 {!week&&i>=6?<div className="statLine"><button disabled={busy||!counts[k]} aria-label={'Subtract '+label} onClick={()=>change(k,-1)}>−</button><b>{value}</b><button disabled={busy||counts[k]>=999} aria-label={'Add '+label} onClick={()=>change(k,1)}>+</button></div>:<b>{value}</b>}</div>
 })}</div>
 {week&&<><p><strong>Weekly weight</strong> · {weights.length} days logged</p>
 {mean!==null&&<p>Average {num(+mean.toFixed(2))} kg · {delta===null?'Log another day for change':(delta>0?'+':'')+num(+delta.toFixed(2))+' kg from first to last'}</p>}
 {days.map(d=><button className="statDay" key={d.date} onClick={()=>{select(d.date);setWeek(false)}}><span>{fmt(d.date)}</span><strong>{d.Weight===null?'—':num(d.Weight)+' kg'}</strong><span>View day ›</span></button>)}</>}
 <small>Logged totals only. Each meal entry counts once. Sleep includes naps. Weight uses the last reading each day.</small>
 </div>
}
