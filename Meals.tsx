import {useState} from 'react'
import foods from './foods.json'
import type {Book,Entry} from './data'
import './meals.css'

type Food=typeof foods[number]
import {removePlan} from './groceries'
import {slots,macros,round,produce,components,daily,suggestions,combination,type Group} from './homeFood'
function summary(rows:Entry[]){
 return macros.map(k=>round(rows.reduce((n,e)=>n+(e.nutrients?.[k]||0),0)))
}
function nutrition(food:Food,n:number){
 return {protein:round(food.protein*n),carbs:round(food.carbs*n),fat:round(food.fat*n)}
}
type Props={group?:Group,b:Book,day:string,save:(b:Book)=>Promise<boolean|undefined>,busy:boolean,close:()=>void}
export function DailyMeals({b,day,save,busy,plan}:{b:Book,day:string,save:Props['save'],busy:boolean,plan:()=>void}){
 const [group,setGroup]=useState<Group>()
 const meals=b.entries.filter(e=>e.kind==='Meal'&&e.day===day)
 const pending=(b.plans||[]).filter(e=>e.day===day)
 const totals=summary(meals)
 return <div className="nutrition">
 <section><strong>Nutrition</strong><button onClick={plan}>Plan a meal</button></section>
 <div className="stats">{macros.map((k,i)=><div key={k}>{k}<b>{meals.some(e=>e.nutrients)?totals[i]+' g':'—'}</b></div>)}</div>
 <small>Estimates for catalogue foods only{meals.some(e=>!e.nutrients)?' · Some meals have calories only':''}</small>
 <div className="produce">{(['Fruits','Vegetables'] as const).map(category=>{
 const names=meals.flatMap(e=>e.customFruit&&category==='Fruits'?[e.customFruit]:components(e).filter(n=>produce[category].includes(n)))
 return <div key={category}><strong>{category}</strong><small>{names.join(', ')||'None logged'}</small>
 <button onClick={()=>setGroup(category)}>{category==='Fruits'?'Add fruit':'Add vegetable'}</button></div>
 })}</div>
 {group&&<MealForm group={group} planning={false} day={day} b={b} busy={busy} save={async next=>{const ok=await save(next);if(ok)setGroup(undefined);return ok}} close={()=>setGroup(undefined)}/>}
 {pending.length>0&&<><h4>Planned · {pending.reduce((s,e)=>s+e.value,0)} kcal remaining to log</h4>
 {pending.map((e,i)=><div className="planned" key={i}><small>{e.label} · {e.value} kcal</small>
 <section><button disabled={busy} onClick={()=>save(removePlan(b,e,true))}>Mark eaten</button>
 <button disabled={busy} onClick={()=>save(removePlan(b,e,false))}>Remove</button></section></div>)}</>}
 </div>
}
export function MealForm({b,day,save,busy,close,planning,group}:Props & {planning:boolean}){
 const [date,setDate]=useState(day),[slot,choose]=useState(group==='Fruits'?'Snack':group||planning?'Lunchbox':'Breakfast')
 const [query,search]=useState(''),[selected,pick]=useState<Food>(),[count,portion]=useState('1'),[custom,setCustom]=useState('')
 const [veg,filter]=useState(!!b.veg)
 const [category,categorySelect]=useState<Group|'All'>(group||'All')
 const available=foods.filter(f=>(!veg||f.veg)&&(category==='All'||produce[category].includes(f.name)))
 if(category!=='All')available.sort((a,b)=>a.name.localeCompare(b.name))
 const results=available.filter(f=>[f.name,f.te,f.aliases].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const n=Number(count),amount=selected?Math.round(n*selected.kcal):Number(custom)
 const remaining=daily(b,date).left
 const combos=planning?suggestions(b,date,slot,veg):[]
 function submit(combo?:Entry){
 const entry:Entry=combo??{day:date,kind:'Meal',
 label:slot+' · '+(selected?selected.name+' × '+count+' ('+selected.unit+')':query.trim()),
 customFruit:!selected&&category==='Fruits'&&!foods.some(f=>f.name.toLowerCase()===query.trim().toLowerCase()&&f.group!=='Fruits')?query.trim():undefined,
 value:amount,foods:selected?[selected.name]:undefined,servings:selected?n:undefined,nutrients:selected?nutrition(selected,n):undefined}
 save({...b,veg,...(planning?{plans:[...b.plans||[],entry]}:{entries:[...b.entries,entry]})})
 }
 return <div className="veil"><form role="dialog" aria-label="Meal" onSubmit={e=>{e.preventDefault();submit()}}>
 <h2>{planning?'Plan a meal':'Log meal'}</h2>
 <section>{planning&&<label>Date<input type="date" required max="9999-12-31" value={date} onChange={e=>setDate(e.target.value)}/></label>}
 <label>Meal type<select value={slot} onChange={e=>choose(e.target.value)}>{slots.map(s=><option key={s}>{s}</option>)}</select></label></section>
 <label><input type="checkbox" checked={veg} onChange={e=>{filter(e.target.checked);pick(undefined);search('');setCustom('')}}/> Vegetarian catalogue only</label>
 {planning&&<><p>{remaining} kcal available after logged and planned meals</p>
 {!query&&<div className="ideas"><strong>Suggested combinations</strong>
 {combos.slice(0,2).map(c=><button key={c.label} type="button" disabled={busy||!date} onClick={()=>submit(c)}>+ {c.foods?.join(' + ')} · {c.value} kcal</button>)}
 {!combos.length&&<small>No combination fits. Choose individual portions below.</small>}</div>}</>}
 {!planning&&slot==='Lunchbox'&&category==='All'&&!query&&<button type="button" disabled={busy} onClick={()=>submit(combination(date,slot,['Rice','Potato fry']))}>Log rice (1 cup) + potato fry (½ cup)</button>}
 <div className="foodTabs">{(['All','Fruits','Vegetables'] as const).map(v=><button type="button" aria-pressed={category===v} key={v} onClick={()=>{categorySelect(v);pick(undefined);search('');portion('1');setCustom('')}}>{v}</button>)}</div>
 {category!=='All'&&<small>{results.length} {category==='Fruits'?'fruit options':'raw vegetables'} · Search in English or Telugu</small>}
 <label>Meal name<input required maxLength={80} pattern=".*\S.*" placeholder="Search idli, ఇడ్లీ or a custom food" value={query} onChange={e=>{search(e.target.value);pick(undefined);setCustom('');portion('1')}}/></label>
 {!selected&&<div className="matches">{results.map(f=><button key={f.name} type="button" onClick={()=>{pick(f);search(f.name)}}><div>{f.name} · {f.te}<small>{f.unit} · {f.kcal} kcal</small></div></button>)}</div>}
 {selected?<><label>Servings ({selected.unit} each)<input type="number" min=".1" max="100" step=".05" required value={count} onChange={e=>portion(e.target.value)}/></label>
 <p>{amount} kcal · {macros.map(k=>nutrition(selected,n)[k]+' g '+k).join(' · ')}</p></>:<label>Total (kcal)<input type="number" required min="1" max="100000" value={custom} onChange={e=>setCustom(e.target.value)}/></label>}
 {category==='Fruits'&&!results.length&&<small>Missing a fruit? Enter its name and calories to log it here.</small>}
 <p>Choose a result for portion estimates or enter custom calories. Recipes vary.</p>
 <section><button type="button" onClick={close}>Cancel</button><button className="save" disabled={busy}>{planning?'Add to plan':'Save'}</button></section>
 </form></div>
}
