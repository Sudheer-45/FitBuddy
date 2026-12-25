import {useState,type CSSProperties} from 'react'
import {ChevronLeft,ChevronRight,Utensils,Droplet,Scale,Footprints,Moon} from 'lucide-react'
import type {Book} from './data'
import {offset,ratings} from './sleep'
import {labels,period,format,type Metric} from './metrics'
import './progress.css'
import Reports from './ReportView'
import Achievements from './Achievements'

const icons=[Utensils,Droplet,Scale,Footprints,Moon]
const colors=['#17705b','#216f9b','#92502a','#705098','#414b91']
const stamp=(day:string,year=false)=>new Date(day).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:year?'numeric':undefined,timeZone:'UTC'})
const caption=(m:Metric)=>m==='Weight'?'Latest':m==='Activity'?'Total':'Daily average'
export default function Progress({book,today,open}:{book:Book,today:string,open:(d:string)=>void}){
 const [reports,showReports]=useState(false)
 const [awards,showAwards]=useState(false)
 const [key,pick]=useState<Metric>('Nutrition')
 const [size,range]=useState(7)
 const [back,move]=useState(0)
 const [focus,inspect]=useState<number|null>(null)
 if(reports)return <Reports book={book} today={today} close={()=>showReports(false)}/>
 if(awards)return <Achievements book={book} today={today} close={()=>showAwards(false)}/>
 const end=offset(today,-back)
 const report=period(book,end,size)
 const prior=period(book,offset(end,-size),size)
 const {days,stats}=report
 const {headline,values,count}=stats(key)
 const prev=prior.stats(key)
 const index=focus??days.findLastIndex(d=>d[key]!==null||key==='Activity'&&d.session)
 const row=days[index<0?days.length-1:index]
 const goal=key==='Nutrition'?book.goal:key==='Hydration'?book.water:key==='Sleep'?book.sleepGoal:undefined
 const low=key==='Weight'&&count?Math.max(0,Math.floor(Math.min(...values)-1)):0
 const high=Math.max(low+1,goal||0,...values)+(key==='Weight'?1:0)
 const level=(n:number)=>100*(n-low)/(high-low)
 const delta=headline===null||prev.headline===null?null:Math.round((headline-prev.headline)*10)/10
 const change=(d:number)=>d===0?'Unchanged':(d>0?'+':'−')+format(key,Math.abs(d))
 const switchRange=(n:number,b:number)=>{range(n);move(b);inspect(null)}
 return <main className="trends" style={{'--accent':colors[labels.indexOf(key)]} as CSSProperties}>
 <section><div><small>YOUR TRENDS</small><h1>Progress</h1></div>
 <div className="periodButtons">{[7,30].map(n=><button key={n} aria-pressed={size===n} onClick={()=>switchRange(n,0)}>{n} days</button>)}</div></section>
 <section><button className="reportsLink" onClick={()=>showReports(true)}>Fitness reports <ChevronRight size={16}/></button>
 <button className="reportsLink" onClick={()=>showAwards(true)}>Achievements <ChevronRight size={16}/></button></section>
 <section className="dates"><button aria-label="Previous period" onClick={()=>switchRange(size,back+size)}><ChevronLeft/></button>
 <strong>{stamp(report.start,report.start.slice(0,4)!==end.slice(0,4))} – {stamp(end,true)}</strong>
 <button aria-label="Next period" disabled={!back} onClick={()=>switchRange(size,back-size)}><ChevronRight/></button></section>
 {back>0&&<button onClick={()=>switchRange(size,0)}>Back to today</button>}
 <div className="metrics">{labels.map((m,i)=>{
 const Icon=icons[i]
 return <button key={m} aria-label={m} aria-pressed={key===m} onClick={()=>{pick(m);inspect(null)}}>
 <strong><Icon size={18}/>{m}</strong><b>{format(m,stats(m).headline)}</b><small>{caption(m)} · {stats(m).count}/{size} days</small></button>
 })}</div>
 <div className="plotCard">
 <section><h2>{key}</h2><small>{count} of {size} days logged</small></section>
 <p>{!prev.count?'No entries in the previous '+size+' days.':(delta===null?'Previous ':change(delta)+' vs previous ')+size+' days · '+format(key,prev.headline)+' ('+prev.count+' logged)'}</p>
 {count>0?<><div className="graph">
 <div className="scale"><small>{format(key,high)}</small><small>{format(key,low)}</small></div>
 <div className="columns">
 {goal&&<i className="goalLine" style={{bottom:level(goal)+'%'}}/>}
 {days.map((day,i)=>{
 const val=day[key]
 return <button key={day.date} aria-label={stamp(day.date,true)+' · '+(val===null?'No entry':format(key,val))} aria-pressed={day===row} onClick={()=>inspect(i)}>
 {val===null?<i className="missing"/>:<i style={{height:level(val)+'%'}}/>}</button>
 })}</div></div>
 <section className="axis"><small>{stamp(report.start)}</small><small>{stamp(days[Math.floor(size/2)].date)}</small><small>{stamp(end)}</small></section>
 {goal&&<p className="legend">Current daily goal · {format(key,goal)}{key!=='Nutrition'?' · Met on '+values.filter(v=>v>=goal).length+' of '+count+' logged days':''}</p>}
 <small>Select a bar or move the slider. Grey marks indicate missing data.</small>
 <input aria-label="Inspect day" type="range" min="0" max={size-1} value={days.indexOf(row)} onChange={e=>inspect(Number(e.target.value))}/>
 </>:<p className="blank">No {key.toLowerCase()} entries in this period.</p>}
 <section className="readout" aria-live="polite"><div><small>{stamp(row.date,true)}</small>
 <strong>{row[key]===null?'No entry':format(key,row[key])}</strong>
 {key==='Sleep'&&row.night&&<small>{row.night.bed} – {row.night.wake} · {ratings[row.night.quality-1]||'Unrated'}</small>}
 {key==='Activity'&&row.session&&<small>{row.session.title} · {row.session.done?'Complete':'Scheduled'}</small>}</div>
 <button onClick={()=>open(row.date)}>View day</button></section>
 {key==='Weight'&&count>1&&<p>First to last recorded weight · {change(Math.round((values[count-1]-values[0])*10)/10)}</p>}
 {key==='Nutrition'&&report.meals>0&&<><h3>Recorded nutrients</h3>
 {report.known>0&&<div className="macroTotals">{report.macros.map(m=><div key={m.name}><small>{m.name}</small><strong>{Math.round(m.grams*10)/10} g</strong></div>)}</div>}
 <p>Period totals cover {report.known} of {report.meals} meals. Custom meals with calories only are excluded from nutrient totals.</p></>}
 </div>
 <div className="plotCard"><section><h3>Planned workouts</h3><strong>{report.done} of {report.scheduled} complete</strong></section>
 {report.scheduled>0&&<><progress value={report.done} max={report.scheduled}/>
 <details><summary>Workout history</summary>{days.filter(d=>d.session).map(d=><section className="workoutLine" key={d.date}>
 <div><small>{stamp(d.date)}</small>{d.session!.title}</div><strong>{d.session!.done?'Complete':'Not marked complete'}</strong></section>)}</details></>}
 <p>Completion follows the scheduled date. Activity minutes include manual logs and timed sessions on the day you exercised.</p></div>
 <small>Daily averages use logged days only. Weight uses the last reading each day. Sleep excludes naps and unconfirmed sessions.</small>
 </main>
}
