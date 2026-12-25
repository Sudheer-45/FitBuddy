import {useEffect,useState} from 'react'
import {Pause,Play,Check,SkipForward} from 'lucide-react'
import type {Book} from './data'
import {lookup,holds,perSide} from './training'
import {clock,sets,transition,type Action} from './session'
import './workout.css'
import Demo from './Demo'

function time(seconds:number){
 return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export default function Workout({book,save,busy,leave}:{book:Book,save:(b:Book)=>unknown,busy:boolean,leave:()=>void}){
 const r=book.live!
 const session=book.training![r.week].days[r.index]
 const sequence=sets(session)
 const [now,tick]=useState(Date.now)
 const [te,language]=useState(false)
 const {left,limit,spent}=clock(r,session,now)
 const running=r.started!==null&&left>0
 useEffect(()=>{
  tick(Date.now())
  if(!running)return
  const interval=setInterval(()=>tick(Date.now()),200)
  return ()=>clearInterval(interval)
 },[r,running])
 const act=(a:Action)=>save(transition(book,a))
 const summary=r.phase==='summary'
 const done=r.completed.length
 const total=time(Math.floor((r.total+spent)/1000))
 if(summary)return <main className="planner player">
 <div className="progressBox"><small>{session.title} · {r.day}</small>
 <h1>{done===sequence.length?'Workout complete':done?'Session saved':'No sets completed'}</h1>
 <progress max={sequence.length} value={done}/>
 <strong>{done} of {sequence.length} sets · {total} timed</strong></div>
 <div className="panel">{session.items.map((item,i)=><section key={item.id}><strong>{lookup.get(item.id)!.name}</strong>
 <span>{r.completed.filter(j=>sequence[j].exercise===i).length} / {item.sets} sets</span></section>)}
 <p>{done?'Logged '+Math.max(1,Math.round(r.total/60000))+' min in Activity. Minutes include timed rests and round to the nearest minute, with a one-minute minimum.':'No activity logged. Your plan is unchanged.'}</p>
 <button className="primary" disabled={busy} onClick={leave}>Return to planner</button></div></main>
 const item=sequence[r.cursor]
 const move=lookup.get(item.id)!
 const paused=r.started===null,rest=r.phase==='rest'
 const side=perSide(item.id)
 const next=sequence[r.cursor+1]
 const phase=paused?'Paused':rest?(left?'Rest':'Rest complete'):!left?'Time up':side?(left<=limit/2?'Switch sides':'First side'):'Work'
 return <main className="planner player">
 <section><strong>{session.title}</strong><button onClick={()=>language(!te)}>{te?'English':'తెలుగు'}</button></section>
 <div className="progressBox">
 <section><small>{done} / {sequence.length} sets completed</small><small>{total} timed</small></section>
 <progress value={done} max={sequence.length}/>
 <div className="dial" style={{background:'conic-gradient(#ceff85 '+(limit?100*spent/limit:100)+'%,#ffffff30 0)'}}>
 <div><small role="status">{phase}</small><b>{time(Math.ceil(left/1000))}</b></div></div>
 <small>{rest?'Up next':'Exercise '+(item.exercise+1)+' of '+session.items.length} · Set {item.number} of {item.sets}</small>
 <h2>{te?move.te:move.name}</h2>
 <strong>{item.reps} {holds.has(item.id)?'seconds':'reps'}{side?' per side':''} · {move.equipment==='None'?'Bodyweight':move.equipment}</strong>
 </div>
 <fieldset disabled={busy}>
 <div className="actions">
 {(paused||left>0)&&<button onClick={()=>act(paused?'resume':'pause')}>{paused?<Play size={17}/>:<Pause size={17}/>}{paused?'Resume':'Pause'}</button>}
 {!paused&&<button className="primary" onClick={()=>act(rest?'next':'complete')}>{rest?<SkipForward size={18}/>:<Check size={18}/>}{rest?(left?'Skip rest':'Start next set'):'Complete set'}</button>}
 {!rest&&!paused&&<button onClick={()=>act('skip')}>Skip set</button>}
 </div>
 <div className="panel"><strong>{te?'వ్యాయామ విధానం':'How to perform'}</strong>
 <Demo key={item.id} id={item.id}/>
 <ol lang={te?'te':'en'}>{(te?move.telugu:move.english).map(line=><li key={line}>{line}</li>)}</ol>
 {!rest&&next&&<small>Next · {lookup.get(next.id)!.name} · Set {next.number}</small>}
 </div>
 <p>Timers stop at zero. Confirm each completed set yourself. Pauses and time waiting at zero are excluded.</p>
 <button onClick={()=>{
 if(!confirm(done?'Finish now and log completed sets? Remaining sets will be skipped.':'End without logging this workout?'))return
 if(done)act('finish');else leave()
 }}>{done?'Finish early':'Cancel workout'}</button>
 </fieldset></main>
}

