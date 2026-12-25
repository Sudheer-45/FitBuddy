import {useState} from 'react'
import {Sparkles,ArrowRight} from 'lucide-react'
import type {Book} from './data'
import {guide,topics,topicFor,type Topic,type Destination} from './guidance'
import './coach.css'

type Props={book:Book,today:string,go:(target:Destination)=>void}
export function DailyCue({book,today,show}:{book:Book,today:string,show:()=>void}){
 const cue=guide(book,today).Today
 return <button className="dailyCue" onClick={show}><Sparkles size={19}/><span>{cue.title}</span>Open coach<ArrowRight size={16}/></button>
}
export default function Coach({book,today,go}:Props){
 const cards=guide(book,today)
 const [topic,choose]=useState<Topic|null>('Today')
 const [question,type]=useState('')
 const [asked,ask]=useState('')
 const card=topic&&cards[topic]
 function select(t:Topic){choose(t);ask('');type('')}
 return <main className="coach">
 <section><div><small>DAILY COACH</small><h1>Hi, {book.name}</h1></div><small>On this device</small></section>
 <p>Ask about today’s logs or your last seven days. Choose a topic or type a question.</p>
 <form onSubmit={e=>{e.preventDefault();if(!question.trim())return;choose(topicFor(question));ask(question.trim());type('')}}>
 <input aria-label="Ask FitBuddy" placeholder="How much water have I logged?" value={question} maxLength={180} onChange={e=>type(e.target.value)}/>
 <button disabled={!question.trim()}>Ask</button></form>
 <div className="topics">{topics.map(t=><button key={t} aria-pressed={topic===t} onClick={()=>select(t)}>{t}</button>)}</div>
 {asked&&<p className="asked">{asked}</p>}
 <div className="response" aria-live="polite">{card?<><small><Sparkles size={16}/> {topic==='Today'?'Suggested next step':topic}</small>
 <h2>{card.title}</h2><p>{card.detail}</p>
 <button onClick={()=>go(card.target)}>{card.action}<ArrowRight size={16}/></button></>:
 <><h2>Try a tracking question</h2><p>I can check meals, water, activity, sleep, weight and weekly progress. Try “What’s my workout today?”</p></>}</div>
 {book.ai&&card&&<Reminder key={today+card.title} title={card.title}/>}
 <h3>Today at a glance</h3>
 <div className="coachGrid">{topics.slice(1,-1).map(t=><div key={t}><strong>{t}</strong><p>{cards[t].detail}</p>
 <button onClick={()=>go(cards[t].target)}>{cards[t].action}</button></div>)}</div>
 <p>Suggestions use your saved goals and logs. Questions are matched by topic and aren’t saved. Missing records don’t mean you missed an activity.</p>
 </main>
}
function Reminder({title}:{title:string}){
 const [result,set]=useState('')
 const [busy,lock]=useState(false)
 async function rewrite(){
  const ai=(window as any).LanguageModel
  let model
  lock(true)
  try{
   if(await ai?.availability()!=='available')throw Error()
   model=await ai.create()
   const reply=await model.prompt('Rephrase this app reminder in one short friendly sentence without adding advice or numbers: '+title)
   set(reply)
  }catch{set('Local AI is unavailable. Your offline suggestions still work.')}
  finally{lock(false);model?.destroy()}
 }
 return <div className="localRewrite"><button disabled={busy} onClick={rewrite}>{busy?'Rephrasing…':'Rephrase with local AI'}</button>{result&&<p role="status">{result}</p>}</div>
}
