import type {Book,Entry} from './data'
import {duration,offset,pretty} from './sleep'

export const labels=['Nutrition','Hydration','Weight','Activity','Sleep'] as const
export type Metric=typeof labels[number]
export const units={Nutrition:'kcal',Hydration:'ml',Weight:'kg',Activity:'min',Sleep:'min'}
export function format(metric:Metric,n:number|null){
 if(n===null)return '—'
 return metric==='Sleep'?pretty(n):n.toLocaleString('en-IN',{maximumFractionDigits:1})+' '+units[metric]
}
export function period(book:Book,end:string,size:number){
 const start=offset(end,1-size)
 const groups=new Map<string,Entry[]>()
 for(const e of book.entries){
  if(e.day<start||e.day>end)continue
  if(!groups.has(e.day))groups.set(e.day,[])
  groups.get(e.day)!.push(e)
 }
 const days=Array.from({length:size},(_,i)=>{
  const date=offset(start,i)
  const entries=groups.get(date)||[]
  function sum(kind:string){
   const values=entries.filter(e=>e.kind===kind)
   return values.length?values.reduce((total,e)=>total+e.value,0):null
  }
  const night=book.sleep?.[date]
  const index=(new Date(date).getUTCDay()+6)%7
  const session=book.training?.[offset(date,-index)]?.days[index]
  return {date,entries,night,session:session?.items.length?session:null,
   Nutrition:sum('Meal'),Hydration:sum('Water'),Activity:sum('Activity'),
   Weight:entries.filter(e=>e.kind==='Weight').at(-1)?.value??null,
   Sleep:night?duration(night):null}
 })
 function stats(key:Metric){
  const values=days.map(d=>d[key]).filter((v):v is number=>v!==null)
  const count=values.length
  const sum=values.reduce((a,b)=>a+b,0)
  const average=count?sum/count:null
  const headline=key==='Weight'?values.at(-1)??null:key==='Activity'&&count?sum:average
  return {count,values,headline,average}
 }
 const workouts=days.filter(d=>d.session)
 const meals=days.flatMap(d=>d.entries).filter(e=>e.kind==='Meal')
 const known=meals.filter(e=>e.nutrients)
 const macros=(['protein','carbs','fat'] as const).map(name=>({name,grams:known.reduce((n,e)=>n+e.nutrients![name],0)}))
 return {days,stats,start,scheduled:workouts.length,done:workouts.filter(d=>d.session?.done).length,meals:meals.length,known:known.length,macros}
}

