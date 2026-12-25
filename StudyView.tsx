import {useEffect,useState} from 'react'
import {BookOpen,GraduationCap} from 'lucide-react'
import {agenda,breakMinutes,defaults,finishFocus,mmss,pause,presets,remaining,timer,untilBed,type Settings,type StudyData,type Timer} from './studyPlan'
import {localStamp,offset,pretty} from './sleep'
import {lookup} from './training'
import Demo from './Demo'
import type {Book} from './data'
import './study.css'

type Props={book:Book,busy:boolean,save:(b:Book)=>Promise<boolean|undefined>,go:(page:string)=>void}
function useClock(active:boolean){
 const [now,tick]=useState(Date.now)
 useEffect(()=>{
  const update=()=>tick(Date.now())
  update()
  const id=setInterval(update,active?500:10000)
  window.addEventListener('focus',update)
  return ()=>{clearInterval(id);window.removeEventListener('focus',update)}
 },[active])
 return now
}
export function StudyLink({book,show}:{book:Book,show:()=>void}){
 const t=book.study?.timer
 const now=useClock(!!t)
 const left=t?remaining(t,now):0
 const text=t?left?(t.started===null?'Paused':t.phase)+' '+mmss(left):t.phase+' done':'Study'
 useEffect(()=>{
  const title=document.title
  if(t)document.title=text+' | FitBuddy'
  return ()=>{document.title=title}
 },[text])
 return <button className="studyLink" aria-label="Study" onClick={show}><GraduationCap size={17}/>{text}</button>
}
const moves=['arm-circles','calf-raise','scapular-squeeze']
export default function StudyView({book,busy,save,go}:Props){
 const s:StudyData=book.study||{prefs:defaults,history:[]}
 const {prefs:p,timer:t}=s
 const now=useClock(!!t)
 const today=localStamp(new Date(now)).slice(0,10)
 const [editing,edit]=useState(!book.study)
 const [draft,set]=useState(p)
 const [water,amount]=useState('250')
 const [notice,hint]=useState('')
 const {done,minutes,available,fit,blocks}=agenda(s,now)
 const left=t?remaining(t,now):0
 const gap=p.exam?Math.round((Date.parse(p.exam)-Date.parse(today))/86400000):null
 const logged=book.entries.filter(e=>e.day===today&&e.kind==='Water').reduce((v,e)=>v+e.value,0)
 const blocked=!!book.pendingSleep
 const history=s.history.filter(b=>b.day>=offset(today,-6)&&b.day<=today)
 const moveIndex=Math.min(2,Math.floor((180000-left)/60000))
 const movement=lookup.get(moves[moveIndex])!
 async function store(study:StudyData){return save({...book,study})}
 function start(phase:Timer['phase'],length:number){
  const when=Date.now()
  if(phase!=='Break'&&(length*60000>untilBed(p,when)||blocked))return
  hint('')
  store({...s,timer:timer(phase,length,when)})
 }
 function complete(){
  if(!t||remaining(t,Date.now()))return
  if(t.phase==='Focus'){
   const next=finishFocus(s,Date.now())
   const rest=breakMinutes(next,t.day)
   if(t.day===today&&available>=rest*60000&&!blocked)next.timer=timer('Break',rest,Date.now())
   store(next)
  }else if(t.phase==='Movement'){
   save({...book,study:{...s,timer:undefined},entries:[...book.entries,{kind:'Activity',label:'Study movement break',day:t.day,value:3}]})
  }else store({...s,timer:undefined})
 }
 function discard(){
  if(!t)return
  if(t.phase!=='Break'&&!confirm('Discard this timer without logging it?'))return
  store({...s,timer:undefined})
 }
 const menu=(mode:Settings['mode'])=><button type="button" aria-pressed={draft.mode===mode} onClick={()=>set({...draft,mode,...presets[mode]})}>{mode} mode</button>
 return <main className="studyView planner">
 <section><div><small>FOCUS & RECOVERY</small><h1>Study and exams</h1></div>
 {!editing&&!t&&<button onClick={()=>{set(p);edit(true)}}>Edit schedule</button>}</section>
 {editing&&!t?<div className="panel"><form onSubmit={async e=>{
  e.preventDefault()
  const data=new FormData(e.currentTarget)
  const prefs={...draft,topic:String(data.get('topic')).trim(),exam:draft.mode==='Exam'?String(data.get('exam')):'',bed:String(data.get('bed')),wake:String(data.get('wake'))}
  if(prefs.bed===prefs.wake)return alert('Choose different bedtime and wake-up times.')
  if(await store({...s,prefs}))edit(false)
 }}>
 <div className="foodTabs">{menu('Study')}{menu('Exam')}</div>
 <p>Choose a preset, then adjust it. Every fourth block gets at least 15 minutes of break time.</p>
 <label>Subject or task<input name="topic" maxLength={64} defaultValue={p.topic} placeholder="e.g. Revise computer networks"/></label>
 {draft.mode==='Exam'&&<label>Exam date<input required name="exam" type="date" min={today} defaultValue={p.exam}/></label>}
 <div className="studyFields">
 {(['focus','rest','target'] as const).map((k,i)=><label key={k}>{['Focus (min)','Break (min)','Daily blocks'][i]}<input type="number" min={k==='rest'?3:1} max={[120,60,20][i]} required value={draft[k]||''} onChange={e=>set({...draft,[k]:Number(e.target.value)})}/></label>)}
 </div>
 <div className="nightTimes">
 <label>Stop by<input type="time" name="bed" required defaultValue={p.bed}/></label>
 <label>Resume after<input type="time" name="wake" required defaultValue={p.wake}/></label></div>
 <p>No new study blocks during this sleep window. Your regular workout plan stays unchanged.</p>
 <div className="actions"><button className="primary" disabled={busy}>Save schedule</button>{book.study&&<button type="button" onClick={()=>edit(false)}>Cancel</button>}</div>
 </form></div>:<>
 <div className="progressBox">
 <small>{p.mode} mode {gap!==null&&(gap===0?'· Exam today':gap<0?'· Exam date passed':'· '+gap+(gap===1?' day':' days')+' until exam')}</small>
 <h2>{p.topic||'Study session'}</h2>
 <strong>{done.length} of {p.target} blocks · {minutes} min today</strong>
 <progress max={p.target} value={Math.min(done.length,p.target)}/>
 <small>{p.focus} min focus · {p.rest} min break · Stop by {p.bed}</small>
 </div>
 <div className="panel">
 {blocked?<p>Finish or cancel your sleep session before starting another block.</p>:!available?<p>Sleep window until {p.wake}. Your next block can wait.</p>:!t&&<p>{done.length>=p.target?'Daily target complete. Extra blocks are optional.':fit?fit+' of your remaining blocks fit before '+p.bed+' if you start now.':'A full focus block would run past your cutoff.'}</p>}
 {(!available||blocked||(!t&&available<p.focus*60000))&&<button onClick={()=>go('Sleep')}>Open sleep tracker</button>}
 {!t&&!blocked&&fit>0&&<details><summary>Preview today’s schedule</summary>
 {blocks.map(block=><div key={block.number}>
 {block.breakBefore>0&&<small>{block.breakBefore} min break</small>}
 <section className="studyRow"><strong>Block {block.number}</strong><span>{block.start} – {block.end}</span></section></div>)}
 <small>Preview starts now. Each focus block needs your confirmation.</small></details>}
 {t?<><section><strong>{t.phase}</strong><small>{t.day}</small></section>
 <div className="studyTimer" role="timer">{mmss(left)}</div>
 <strong role="status">{!left?t.phase==='Focus'?'Time up. Confirm the block if you studied.':t.phase+' finished':t.started===null?'Paused':t.phase==='Break'?'Take a break from the screen.':t.phase==='Movement'?'Move at your own pace.':'Focus time'}</strong>
 {t.phase==='Movement'&&left>0&&<div><h3>{movement.name}</h3>
 <p>{left%60000>20000||left%60000===0?'Move gently for up to 40 seconds.':'Rest for the next move.'} Stop if uncomfortable.</p>
 <Demo key={movement.id} id={movement.id}/><ol>{movement.english.map(v=><li key={v}>{v}</li>)}</ol></div>}
 <div className="actions">
 {left>0?<button className="primary" disabled={busy||t.started===null&&(blocked||left>available)} onClick={()=>store({...s,timer:t.started===null?{...t,started:Date.now()}:pause(t,Date.now())})}>{t.started===null?'Resume timer':'Pause timer'}</button>:
 <button className="primary" disabled={busy} onClick={complete}>{t.phase==='Focus'?'Confirm focus block':t.phase==='Movement'?'Log 3 min activity':'Finish break'}</button>}
 <button disabled={busy} onClick={discard}>{t.phase==='Break'?'Skip break':'Discard timer'}</button>
 </div>
 {t.started===null&&left>available&&<p>Not enough time before your cutoff. Resume after {p.wake}.</p>}
 </>:<div className="actions">
 <button className="primary" disabled={busy||blocked||available<p.focus*60000} onClick={()=>start('Focus',p.focus)}>Start focus</button>
 <button disabled={busy||blocked||available<180000} onClick={()=>start('Movement',3)}>3-minute workout</button>
 </div>}
 {t?.phase==='Break'&&left>=180000&&<button disabled={busy||blocked||available<180000} onClick={()=>start('Movement',3)}>Replace break with 3-minute workout</button>}
 <p>Timers continue across FitBuddy screens and reloads. They stop at zero until you confirm. Reminders appear in FitBuddy while it’s open.</p>
 </div>
 {(!t||t.phase==='Break'||left===0)&&<div className="panel"><strong>{logged>=book.water?'Water goal reached':'Water check-in'}</strong>
 <p>{logged} of {book.water} ml logged today. Record only what you drank.</p>
 <form onSubmit={async e=>{
 e.preventDefault()
 if(await save({...book,entries:[...book.entries,{day:today,kind:'Water',label:'Study break water',value:Number(water)}]}))hint(water+' ml added to your water log.')
 }}><section><label>Water (ml)<input value={water} type="number" min="1" max="100000" required onChange={e=>amount(e.target.value)}/></label>
 <button disabled={busy}>Add water</button></section><small role="status">{notice}</small></form></div>}
 </>}
 <div className="panel"><strong><BookOpen size={18}/>Last seven days</strong>
 <p>{history.length} confirmed blocks · {pretty(history.reduce((n,v)=>n+v.minutes,0))} focused</p>
 {history.slice(-5).reverse().map((h,i)=><section key={i} className="studyRow"><small>{h.day} · {h.topic||'Study'}</small><strong>{h.minutes} min</strong></section>)}</div>
 </main>
}

