import {useState} from 'react'
import type {Book} from './data'
import {catalogue,daily,dinnerIdeas,macros,macroValues,round,vegetables} from './homeFood'

type Props={b:Book,day:string,busy:boolean,save:(b:Book)=>Promise<boolean|undefined>}
export default function Dinner(props:Props){
 const {b,day,save,busy}=props
 const {target,used,unknown,planned,left,dinner}=daily(b,day)
 const [editing,edit]=useState(false)
 const [open,show]=useState(false)
 return <div className="dinner">
 <section><strong>Home dinner planner</strong><button onClick={()=>edit(!editing)}>{editing?'Close':'Daily targets'}</button></section>
 {editing&&<form onSubmit={async e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  if(await save({...b,targets:macroValues(k=>Number(f.get(k)))}))edit(false)
 }}>
 <p>Set your own daily goals in grams. The example uses 20% protein, 50% carbs and 30% fat by calories.</p>
 <div className="goalFields">{macros.map(k=><label key={k}>{k} (g)<input type="number" min=".1" step=".1" max="5000" required name={k} defaultValue={target[k]}/></label>)}</div>
 <section><button className="save" disabled={busy}>Save targets</button>
 {b.targets&&<button type="button" disabled={busy} onClick={async()=>{if(await save({...b,targets:undefined}))edit(false)}}>Use examples</button>}</section>
 </form>}
 <p>{left>=0?left+' kcal left':-left+' kcal above goal'} after logged meals{planned.length?' and saved plans':''}. {b.targets?'Using your targets.':'Using example targets based on your calorie goal.'}</p>
 {unknown>0&&<p role="status">{unknown} meal(s) have calories only. Macro totals are partial. Dinner options use calories and food variety until all meals have macros.</p>}
 {dinner?<p>{planned.includes(dinner)?'Dinner already planned. Remove it below to choose another.':'Dinner already logged for this day.'}</p>:
 <button className="save" onClick={()=>show(!open)}>{open?'Close suggestions':'Suggest dinner'}</button>}
 {open&&!dinner&&<Choices key={JSON.stringify([b.veg,used,target,left,b.ai])} {...props}/>}
 </div>
}
function Choices({b,day,busy,save}:Props){
 const [veg,filter]=useState(!!b.veg)
 const [index,select]=useState(0)
 const [message,say]=useState('')
 const [loading,wait]=useState(false)
 const [vegetable,setVegetable]=useState('')
 const ideas=dinnerIdeas(b,day,veg,vegetable)
 const choice=ideas[index]||ideas[0]
 const {used,target,unknown,planned,left}=daily(b,day)
 const after=(k:typeof macros[number])=>round(used[k]+choice.nutrients![k])
 const leading=macros.slice().sort((a,c)=>used[c]/target[c]-used[a]/target[a])[0]
 async function ask(){
  wait(true)
  let model
  try{
   const ai=(window as any).LanguageModel
   if(await ai?.availability()!=='available')throw Error()
   model=await ai.create()
   const result=await model.prompt('Select one dinner from this list for variety and a close match to the remaining macro proportions. Reply only with its integer index starting at 1. Do not give medical advice. '+JSON.stringify({
    remaining:unknown?null:macroValues(k=>Math.max(0,target[k]-used[k])),left,
    options:ideas.map((e,i)=>({index:i+1,foods:e.foods,grams:e.nutrients,kcal:e.value}))
   }))
   if(!/^[1-4]$/.test(result.trim())||!ideas[Number(result)-1])throw Error()
   select(Number(result)-1);say('Local AI selected this option. Portion estimates come from the catalogue.')
  }catch{say('Local AI unavailable. The offline planner is still active.')}
  finally{wait(false);model?.destroy()}
 }
 return <>
 <label><input type="checkbox" checked={veg} disabled={loading} onChange={e=>{filter(e.target.checked);select(0);say('')}}/> Vegetarian dinners only</label>
 <label>Vegetable available at home<select value={vegetable} disabled={loading} onChange={e=>{setVegetable(e.target.value);select(0);say('')}}><option value="">Any available option</option>{vegetables.map(v=><option key={v}>{v}</option>)}</select></label>
 {!choice?<p>No preset fits the remaining calories. You can still log your actual dinner or choose portions in Plan a meal.</p>:<>
 {!unknown&&used[leading]>0&&<p>You’ve logged or planned {Math.round(used[leading]/target[leading]*100)}% of your {leading} target, the largest share of the three. Options account for the other nutrients too.</p>}
 <div className="foodTabs">{ideas.map((e,i)=><button key={e.label} disabled={loading} aria-pressed={index===i} onClick={()=>{select(i);say('')}}>{e.foods![0]}</button>)}</div>
 <div className="plate"><strong>{choice.value} kcal · Suggested portions</strong>
 {choice.foods!.map(name=><section key={name}><span>{name}</span><strong>{catalogue.get(name)!.unit}</strong></section>)}
 <table><thead><tr><th>Grams</th><th>Before</th><th>Dinner</th><th>After</th><th>Goal</th></tr></thead>
 <tbody>{macros.map(k=><tr key={k}><th>{k}</th><td>{used[k]}</td><td>+{choice.nutrients![k]}</td><td>{after(k)}</td><td>{target[k]}</td></tr>)}</tbody></table>
 <small>Before includes logged food{planned.length?' and planned meals':''}. {left-choice.value} kcal would remain. Recipes and oil amounts vary.</small>
 </div>
 <section><button className="save" disabled={busy||loading} onClick={()=>save({...b,veg,plans:[...b.plans||[],choice]})}>Add dinner to plan</button>
 {b.ai&&<button disabled={loading||busy} onClick={ask}>{loading?'Choosing…':'Ask local AI'}</button>}</section>
 <small>{message||'Portions are estimates, not exact dietary requirements.'}</small>
 {!b.ai&&<small>Optional AI selection is off. Enable local AI in Settings to use an installed browser model.</small>}
 </>}
 </>
}
