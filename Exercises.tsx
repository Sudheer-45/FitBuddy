import {useState,useRef} from 'react'
import Demo from './Demo'
import {Heart,X,Search} from 'lucide-react'
import list from './exercises.json'
import './exercises.css'

type Move=typeof list[number]
const groups:Record<string,string>={Chest:'ఛాతీ',Arms:'చేతులు',Legs:'తొడలు',Calves:'పిక్కలు',Glutes:'పిరుదులు',Core:'పొట్ట',Back:'వీపు',Shoulders:'భుజాలు'}
const regions:Record<string,string>={
 Chest:'M32 35Q40 31 49 35V46Q39 50 32 44Z',
 Shoulders:'M30 42L25 40Q25 28 38 30L36 35Z',
 Arms:'M25 41L33 44L26 60L20 58Z',
 Back:'M33 33L49 36V62L39 58Z',
 Core:'M39 49H49V68L40 63Z',
 Glutes:'M35 70Q40 65 49 68V81Q39 86 34 78Z',
 Legs:'M34 80L48 83L45 108L37 106Z',
 Calves:'M37 112L45 113Q46 123 40 134H36Z'
}
function Anatomy({group}:{group:string}){
 const rear=['Back','Glutes','Calves'].includes(group)
 return <svg className="anatomy" viewBox="0 0 100 150" role="img" aria-label={group+' · '+(rear?'back':'front')+' view'}>
 <circle cx="50" cy="16" r="10" fill="#94b4aa"/>
 {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(100 0) scale(-1 1)':''}>
 <path fill="#b3cdc4" d="M50 22H45L43 27L29 31Q25 33 24 42L18 60L12 80L15 87L20 80L26 62L33 48L36 62L33 76L36 108L34 139L30 144H43L46 111L50 84Z"/>
 <path d={regions[group]} fill="#e15d32"/>
 </g>)}
 {rear?<path d="M50 32V65" stroke="#829f95"/>:<path d="M45 17Q50 21 55 17" fill="none" stroke="#47685d"/>}
 </svg>
}
type Props={ids:string[],toggle:(id:string)=>void,busy:boolean}
export default function Exercises({ids,toggle,busy}:Props){
 const [q,query]=useState(''),[fav,only]=useState(false),[te,language]=useState(false)
 const [filters,filter]=useState({muscle:'',level:'',equipment:'',place:''})
 const [move,select]=useState(list[0])
 const dialog=useRef<HTMLDialogElement>(null)
 const fields=Object.keys(filters) as (keyof typeof filters)[]
 const labels={muscle:'Muscle group',level:'Difficulty',equipment:'Equipment',place:'Location'}
 const matches=list.filter(m=>(!fav||ids.includes(m.id))&&fields.every(k=>!filters[k]||m[k].toLowerCase().includes(filters[k].toLowerCase())&&(k==='place'||m[k]===filters[k]))&&
 [m.name,m.te,m.muscle,groups[m.muscle]].join(' ').toLowerCase().replace(/[ -]/g,'').includes(q.trim().toLowerCase().replace(/[ -]/g,'')) )
 function heart(m:Move){
 const on=ids.includes(m.id)
 return <button className="heart" disabled={busy} aria-pressed={on} aria-label={'Favourite '+m.name} onClick={()=>toggle(m.id)}><Heart size={19} fill={on?'currentColor':'none'}/></button>
 }
 function reset(){filter({muscle:'',level:'',equipment:'',place:''});query('');only(false)}
 return <main className="library">
 <section><div><small>TRAINING</small><h1>Exercise library</h1></div>
 <button aria-pressed={te} onClick={()=>language(!te)}>{te?'English':'తెలుగు'}</button></section>
 <div className="tools">
 <div className="lookup"><Search size={18}/><input aria-label="Search exercises" placeholder="Search exercises · వ్యాయామాలు" value={q} onChange={e=>query(e.target.value)}/></div>
 <button onClick={()=>only(!fav)} aria-pressed={fav}><Heart size={17}/>Favourites ({ids.length})</button>
 {fields.map(k=><label key={k}>{labels[k]}<select value={filters[k]} onChange={e=>filter({...filters,[k]:e.target.value})}><option value="">All</option>
 {(k==='place'?['Home','Gym']:Array.from(new Set(list.map(m=>m[k])))).map(v=><option key={v} value={v}>{v==='None'?'No equipment':v}</option>)}</select></label>)}
 </div>
 <section><strong aria-live="polite">{matches.length} exercises</strong><button onClick={reset}>Clear filters</button></section>
 {!matches.length&&<center>{fav?'Tap a heart to save exercises, or clear your filters.':'Try another search or clear your filters.'}</center>}
 <div className="exerciseGrid">{matches.map(m=><div key={m.id} className="exercise">
 <button className="openMove" onClick={()=>{select(m);dialog.current?.showModal()}}>
 <Anatomy group={m.muscle}/><div><small>{te?groups[m.muscle]:m.muscle} · {m.level}</small><strong>{te?m.te:m.name}</strong><small>{m.equipment==='None'?'No equipment':m.equipment}</small></div></button>
 {heart(m)}</div>)}</div>
 <dialog ref={dialog} aria-label="Exercise instructions">
 <section>{heart(move)}<button onClick={()=>language(!te)}>{te?'English':'తెలుగు'}</button><button aria-label="Close instructions" onClick={()=>dialog.current?.close()}><X size={18}/></button></section>
 <h2>{te?move.te:move.name}</h2>
 <small>{move.level} · {move.place} · {move.equipment==='None'?'No equipment':move.equipment}</small>
 <div className="target"><Anatomy group={move.muscle}/><div>{te?'ప్రధాన కండరాలు':'Primary muscles'}<strong>{te?groups[move.muscle]:move.muscle}</strong></div></div>
 <Demo key={move.id} id={move.id}/>
 <ol lang={te?'te':'en'}>{(te?move.telugu:move.english).map((s,i)=><li key={i}>{s}</li>)}</ol>
 <small>{te?'శ్వాస ఆపకండి. నొప్పి వస్తే ఆపండి.':'Breathe steadily. Stop if you feel pain.'}</small>
 </dialog></main>
}
