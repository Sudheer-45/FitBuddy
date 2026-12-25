import {downloadFile} from './phone'
import {useState} from 'react'
import {ShoppingBasket,Trash2} from 'lucide-react'
import type {Book} from './data'
import {categories,groceries,type Line,type Shopping} from './groceries'
import './shopping.css'

type Props={b:Book,day:string,busy:boolean,save:(book:Book)=>Promise<boolean|undefined>}
export default function ShoppingList({b,day,busy,save}:Props){
 const [open,show]=useState(false)
 const [start,date]=useState(day)
 const [length,range]=useState(7)
 const [hide,filter]=useState(false)
 const shopping=b.shopping??{extras:[],checked:{}}
 const {plans,lines,checked,unknown,end}=groceries(b,start,length)
 const done=lines.filter(checked).length
 const update=(next:Shopping)=>save({...b,shopping:next})
 function mark(rows:Line[],value:boolean){
  const checks={...shopping.checked}
  for(const row of rows)for(const [key,n] of row.keys){
   if(value)checks[key]=n
   else delete checks[key]
  }
  update({...shopping,checked:checks})
 }
 function download(){
  const text=['FitBuddy groceries',start+' to '+end,'Estimated ingredients for pending meals. Check spices and staples at home.']
  for(const category of categories){
   const items=lines.filter(l=>l.category===category)
   if(items.length)text.push('',category,...items.map(l=>(checked(l)?'[x] ':'[ ] ')+l.name+' '+l.amount))
  }
  if(unknown.length)text.push('','Check ingredients manually',...unknown)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text.join('\r\n')],{type:'text/plain;charset=utf-8'}))
  link.download='FitBuddy-groceries-'+start+'-to-'+end+'.txt'
  downloadFile(link)
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 return <div className="basket">
 <button className="basketToggle" aria-expanded={open} onClick={()=>show(!open)}><ShoppingBasket size={19}/>Grocery list<span>{open?'Close':(lines.length-done)+' left'}</span></button>
 {open&&<>
 <section><label>Shopping from<input type="date" min="1900-01-01" max="9999-12-24" value={start} onChange={e=>{if(e.target.value&&e.target.validity.valid)date(e.target.value)}}/></label>
 <div className="foodTabs">{[1,7].map(n=><button key={n} aria-pressed={length===n} onClick={()=>range(n)}>{n===1?'1 day':'7 days'}</button>)}</div></section>
 <p>Through {end} · {plans.length} planned meals · {done} of {lines.length} items checked</p>
 <progress aria-label="Shopping progress" value={done} max={lines.length||1}/>
 <small>Estimated main ingredients. Grains and pulses use dry weights. Check your spices and pantry staples separately.</small>
 {!plans.length&&<p>Plan a meal or add a suggested dinner to generate ingredients for these dates.</p>}
 {!!unknown.length&&<div className="manualNotice"><strong>Add ingredients manually</strong>{unknown.map((s,i)=><p key={i}>{s}</p>)}</div>}
 {!!lines.length&&<section><label><input type="checkbox" checked={hide} onChange={e=>filter(e.target.checked)}/> Hide checked</label>
 <button disabled={busy||!done} onClick={()=>mark(lines,false)}>Reset checks</button></section>}
 {categories.map(category=>{
  const rows=lines.filter(l=>l.category===category&&(!hide||!checked(l)))
  return rows.length?<div className="aisle" key={category}><h4>{category}</h4>
  {rows.map(l=><div className="groceryRow" key={l.keys[0][0]}>
  <label><input type="checkbox" checked={checked(l)} disabled={busy} onChange={e=>mark([l],e.target.checked)}/><span>{l.name}</span><b>{l.amount}</b></label>
  {l.extra&&<button disabled={busy} aria-label={'Remove '+l.name} onClick={()=>{
   const checks={...shopping.checked}
   delete checks[l.keys[0][0]]
   update({checked:checks,extras:shopping.extras.filter(e=>e.id!==l.extra!.id)})
  }}><Trash2 size={16}/></button>}</div>)}</div>:null
 })}
 {lines.length>0&&done===lines.length&&<p>Everything on the checklist is checked.</p>}
 <form onSubmit={async e=>{
  e.preventDefault()
  const form=e.currentTarget,f=new FormData(form)
  const name=String(f.get('item')).trim(),amount=String(f.get('quantity')).trim()
  if(name&&await update({...shopping,extras:[...shopping.extras,{id:crypto.randomUUID(),day:start,name,amount}]}))form.reset()
 }}>
 <strong>Add an extra for {start}</strong>
 <div className="extraInputs"><label>Item<input name="item" required pattern=".*\S.*" maxLength={80} placeholder="Coriander"/></label>
 <label>Quantity<input name="quantity" maxLength={40} placeholder="1 bunch"/></label></div>
 <section><button disabled={busy}>Add item</button><button type="button" disabled={!lines.length&&!unknown.length} onClick={download}>Download list</button></section>
 </form>
 </>}
 </div>
}

