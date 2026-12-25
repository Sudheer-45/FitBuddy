import {useState} from 'react'
import {Trophy,Flame,Moon,Droplet,Apple,Footprints,Check,ChevronRight} from 'lucide-react'
import type {Book} from './data'
import {milestones} from './milestones'
import {offset} from './sleep'
import './awards.css'

type Props={book:Book,today:string}
const stamp=(d:string)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const icons:Record<string,typeof Trophy>={Consistency:Flame,Nutrition:Apple,Hydration:Droplet,Movement:Footprints,Sleep:Moon}
export function StreakLink({book,today,show}:Props&{show:()=>void}){
 const {run,earned}=milestones(book,today)
 return <button className="streakLink" onClick={show} aria-label="View achievements"><Flame size={19}/>{run.current} day{run.current===1?'':'s'} in a row<span><Trophy size={16}/>{earned.length} badges</span><ChevronRight size={17}/></button>
}
export default function Achievements({book,today,close}:Props&{close:()=>void}){
 const [view,filter]=useState('All')
 const {run,sleep,logged,chain,best,badges,earned,next}=milestones(book,today)
 const shown=view==='All'?badges:view==='Earned'?earned:badges.filter(b=>!b.earned)
 return <main className="awards">
 <section><div><small>YOUR MILESTONES</small><h1>Achievements</h1></div><button onClick={close}>Back to progress</button></section>
 <div className="streakPanel">
 <strong><Flame size={22}/>Logging streak</strong>
 <h2>{run.current} day{run.current===1?'':'s'} in a row</h2>
 <small>Personal best · {run.best} {run.best===1?'day':'days'}</small>
 <div className="fortnight">{Array.from({length:14},(_,i)=>{
 const d=offset(today,i-13)
 return <div key={d} title={stamp(d)} aria-label={stamp(d)+(logged.has(d)?' logged':' no log')}>
 <span>{new Date(d).toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'})}</span>
 <b className={logged.has(d)?'marked':''}>{Number(d.slice(8))}</b></div>
 })}</div>
 <small>{logged.has(today)?'Today is logged.':run.current?'Your streak is active through yesterday. Log today to continue.':'A journal entry, confirmed main sleep or completed workout starts a streak.'}</small></div>
 <div className="otherRuns">{[['Scheduled workouts',chain,best],['Sleep logs',sleep.current,sleep.best]].map(([name,n,record])=>
 <div key={name}><strong>{name}</strong><b>{n} in a row</b><small>Best · {record}</small></div>)}</div>
 <p>Rest days don’t interrupt workout streaks. Only missed scheduled sessions break them. Sleep follows the wake-up date.</p>
 {next?<div className="nextBadge"><strong>Next up · {next.name}</strong><p>{next.rule}</p><small>{next.goal-next.value} more to go</small></div>:<strong>All badges earned</strong>}
 <h2>{earned.length} of {badges.length} badges earned</h2>
 <div className="foodTabs">{['All','Earned','In progress'].map(v=><button key={v} aria-pressed={v===view} onClick={()=>filter(v)}>{v}</button>)}</div>
 {!shown.length&&<p>{view==='Earned'?'Log your first day to earn a badge.':'All milestones complete.'}</p>}
 <div className="badgeGrid">{shown.map(b=>{
 const Icon=icons[b.category]
 return <div key={b.name} className={b.earned?'won':''}>
 <section><small><Icon size={19}/>{b.category}</small>{b.earned&&<Check size={19}/>}</section>
 <h3>{b.name}</h3><p>{b.rule}</p>
 {b.earned?<strong>Earned {stamp(b.earned)}</strong>:<><progress aria-label={b.name} value={b.value} max={b.goal}/><small>{b.value} of {b.goal}</small></>}
 </div>
 })}</div>
 <p>Badges are calculated from your saved records and current water goal. Edits, deletions and restored backups can change them. Planned meals, naps and unconfirmed timers don’t count.</p>
 </main>
}

